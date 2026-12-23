"""Measures how long content that was started from the card is actually played."""

from __future__ import annotations

import asyncio
import logging
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import date, timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import (
    async_call_later,
    async_track_state_change_event,
    async_track_time_change,
    async_track_time_interval,
)
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import STATS_STORAGE_KEY, STORAGE_VERSION
from .stats import Stats

if TYPE_CHECKING:
    from .manager import Manager

_LOGGER = logging.getLogger(__name__)

TICK = timedelta(seconds=60)
QUEUE_LIMIT = 1000


@dataclass
class Listening:
    """Something the child started on one player."""

    uri: str
    name: str
    category: str
    queue_id: str
    ref: str = ""  # tile on the card
    nodes: list[str] = field(default_factory=list)  # entry and folders above, for the limits
    # tracks of the queue; None = unknown (then everything on this player counts)
    uris: list[str] | None = None
    since: float | None = None  # monotonic start of the running stretch
    stopped: bool = False  # paused once because a daily limit was used up
    day: date | None = None  # local day that stretch belongs to


class ListeningTracker:
    """Counts only while the player is playing and only content started from the card."""

    def __init__(self, hass: HomeAssistant, manager: Manager) -> None:
        self.hass = hass
        self._manager = manager
        self._store: Store = Store(hass, STORAGE_VERSION, STATS_STORAGE_KEY)
        self.stats = Stats()
        self._active: dict[str, Listening] = {}
        self._listeners: set[Callable[[], None]] = set()
        self._unsub_state: Callable[[], None] | None = None
        self._unsub_tick: Callable[[], None] | None = None
        self._unsub_midnight: Callable[[], None] | None = None
        self._unsub_limit: Callable[[], None] | None = None

    async def async_load(self) -> None:
        stored = await self._store.async_load() or {}
        self.stats = Stats(stored)
        self.stats.prune(dt_util.now().date())
        # a paused audiobook that is continued after a restart still counts
        for entity_id, item in (stored.get("active") or {}).items():
            self._active[entity_id] = Listening(**item)

    @callback
    def async_start(self) -> None:
        self._unsub_midnight = async_track_time_change(
            self.hass, self._on_midnight, hour=0, minute=0, second=0
        )
        self._resubscribe()
        for entity_id in list(self._active):
            self._update(entity_id)

    @callback
    def async_stop(self) -> None:
        for entity_id in self._active:
            self._settle(entity_id)
        for attr in ("_unsub_state", "_unsub_tick", "_unsub_midnight", "_unsub_limit"):
            unsub = getattr(self, attr)
            if unsub:
                unsub()
                setattr(self, attr, None)
        self._save(0)

    @callback
    def async_subscribe(self, listener: Callable[[], None]) -> Callable[[], None]:
        self._listeners.add(listener)
        return lambda: self._listeners.discard(listener)

    # ---- called by the manager

    @callback
    def async_started(
        self,
        entity_id: str,
        queue_id: str,
        uri: str,
        name: str,
        category: str,
        ref: str = "",
        nodes: list[str] | None = None,
    ) -> None:
        """The child started something on this player."""
        self._settle(entity_id)
        item = Listening(uri=uri, name=name, category=category, queue_id=queue_id, ref=ref, nodes=nodes or [])
        self._active[entity_id] = item
        now = dt_util.now()
        room = self._manager.lock_key(entity_id)
        self.stats.add_start(now.date(), uri, name, category, room)
        self.stats.last = {
            "name": name,
            "category": category,
            "room": room,
            "started": now.isoformat(timespec="seconds"),
        }
        self._resubscribe()
        self._update(entity_id)
        self.hass.async_create_background_task(
            self._read_queue(entity_id, item), f"{__name__}.read_queue"
        )

    @callback
    def async_moved(self, source: str, target: str, queue_id: str) -> None:
        """The music moved to another room together with the child."""
        self._settle(source)
        # whatever ran in the target room before has been replaced
        self._settle(target)
        self._active.pop(target, None)
        item = self._active.pop(source, None)
        if item is not None:
            item.queue_id = queue_id
            self._active[target] = item
            self._update(target)
        self._resubscribe()

    @callback
    def async_recheck(self) -> None:
        """Limits or categories were edited: look again at everything that is playing."""
        for entity_id in list(self._active):
            self._update(entity_id)

    def current_ref(self, entity_id: str) -> str | None:
        """Tile the child last started on this player (as long as nothing else replaced it)."""
        item = self._active.get(entity_id)
        return item.ref or None if item else None

    # ---- internals

    async def _read_queue(self, entity_id: str, item: Listening) -> None:
        """Remember the queue: other music started elsewhere later must not count."""
        await asyncio.sleep(5)
        if self._active.get(entity_id) is not item:
            return
        try:
            rows = await self._manager.get_mass().player_queues.get_queue_items(
                item.queue_id, limit=QUEUE_LIMIT
            )
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug("Queue of %s not readable: %s", entity_id, err)
            return
        uris = [u for u in (_uri(row) for row in rows) if u]
        if uris and len(rows) < QUEUE_LIMIT:
            item.uris = uris
            self._update(entity_id)

    def _is_playing(self, entity_id: str, item: Listening) -> bool | None:
        """True/False, or None if something else is playing on this player now."""
        state = self.hass.states.get(entity_id)
        if state is None or state.state != "playing":
            return False
        if item.uris is None:
            return True
        try:
            queue = self._manager.get_mass().player_queues.get(item.queue_id)
        except HomeAssistantError:
            return False
        uri = _uri(getattr(queue, "current_item", None))
        if not uri:
            return False
        return True if uri in item.uris else None

    @callback
    def _settle(self, entity_id: str) -> None:
        """Book the stretch that has been running since the last look."""
        item = self._active.get(entity_id)
        if item is None or item.since is None or item.day is None:
            return
        self.stats.add_time(
            item.day,
            item.uri,
            item.category,
            self._manager.lock_key(entity_id),
            time.monotonic() - item.since,
            item.nodes,
        )
        item.since = None

    @callback
    def _update(self, entity_id: str) -> None:
        item = self._active.get(entity_id)
        if item is None:
            return
        self._settle(entity_id)
        playing = self._is_playing(entity_id, item)
        if playing:
            item.since = time.monotonic()
            item.day = dt_util.now().date()
            self._check_limit(entity_id, item)
        elif playing is None:
            self._active.pop(entity_id)
            self._resubscribe()
        self._sync_tick()
        self._changed()

    @callback
    def _check_limit(self, entity_id: str, item: Listening) -> None:
        """Pause once when the time is used up; resuming from the Sonos app stays possible."""
        left = self._manager.limit_left(item.ref)
        if left is None or left > 0:
            item.stopped = False
        elif not item.stopped:
            item.stopped = True
            self._manager.async_limit_reached(entity_id, item.name)

    @callback
    def _sync_limit(self) -> None:
        """Wake up exactly when the first limit runs out."""
        if self._unsub_limit:
            self._unsub_limit()
            self._unsub_limit = None
        lefts = [
            self._manager.limit_left(item.ref)
            for item in self._active.values()
            if item.since is not None
        ]
        lefts = [left for left in lefts if left is not None and left > 0]
        # further away than the next tick: that one will look again
        if lefts and min(lefts) <= TICK.total_seconds():
            self._unsub_limit = async_call_later(self.hass, min(lefts) + 0.1, self._on_limit)

    @callback
    def _on_limit(self, _now: Any) -> None:
        self._unsub_limit = None
        self._on_tick(_now)

    @callback
    def _on_state(self, event: Event) -> None:
        old, new = event.data.get("old_state"), event.data.get("new_state")
        # volume, position … do not matter: only play/pause and a new track do
        if old is not None and new is not None and old.state == new.state:
            keys = ("media_content_id", "media_title")
            if all(old.attributes.get(k) == new.attributes.get(k) for k in keys):
                return
        self._update(event.data["entity_id"])

    @callback
    def _on_tick(self, _now: Any) -> None:
        for entity_id in list(self._active):
            if self._active[entity_id].since is not None:
                self._update(entity_id)

    @callback
    def _on_midnight(self, now: Any) -> None:
        for entity_id in list(self._active):
            self._update(entity_id)
        self.stats.prune(dt_util.as_local(now).date())
        self._manager.async_limits_reset()
        self._changed()

    @callback
    def _sync_tick(self) -> None:
        """The timer only runs while something is being listened to."""
        want = any(item.since is not None for item in self._active.values())
        if want and self._unsub_tick is None:
            self._unsub_tick = async_track_time_interval(self.hass, self._on_tick, TICK)
        elif not want and self._unsub_tick is not None:
            self._unsub_tick()
            self._unsub_tick = None
        self._sync_limit()

    @callback
    def _resubscribe(self) -> None:
        if self._unsub_state:
            self._unsub_state()
            self._unsub_state = None
        if self._active:
            self._unsub_state = async_track_state_change_event(
                self.hass, list(self._active), self._on_state
            )
        self._sync_tick()

    def _export(self) -> dict[str, Any]:
        return {
            **self.stats.export(),
            "active": {
                entity_id: {
                    "uri": item.uri,
                    "name": item.name,
                    "category": item.category,
                    "queue_id": item.queue_id,
                    "ref": item.ref,
                    "nodes": item.nodes,
                    "uris": item.uris,
                }
                for entity_id, item in self._active.items()
            },
        }

    def _save(self, delay: float = 60) -> None:
        self._store.async_delay_save(self._export, delay)

    @callback
    def _changed(self) -> None:
        self._save()
        for listener in list(self._listeners):
            listener()


def _uri(item: Any) -> str | None:
    return getattr(getattr(item, "media_item", None), "uri", None) or getattr(item, "uri", None)

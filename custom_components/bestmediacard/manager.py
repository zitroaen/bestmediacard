"""Core logic: configuration, Music Assistant access, playback, resume, volume."""

from __future__ import annotations

import asyncio
import copy
import hashlib
import logging
import random
import re
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import timedelta
from typing import Any
from urllib.parse import urlparse

import voluptuous as vol

from homeassistant.components.http.auth import async_sign_path
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import (
    async_track_point_in_time,
    async_track_state_change_event,
    async_track_time_interval,
)
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .schedule import MODES, SYMBOLS, is_locked, next_boundary, parse_time
from .tracker import ListeningTracker
from .const import (
    AFTER_MODES,
    DEFAULT_SETTINGS,
    IMAGE_URL,
    DOMAIN,
    LIMIT_ENDS,
    LOCKS_STORAGE_KEY,
    MA_DOMAIN,
    ORDER_MODES,
    SHUFFLE_STORAGE_KEY,
    NODE_FOLDER,
    NODE_MEDIA,
    REF_SEP,
    RESUME_MODES,
    RESUME_STORAGE_KEY,
    SORTS,
    SOURCE_ALBUM,
    SOURCE_ARTIST,
    SOURCE_MANUAL,
    SOURCE_PLAYLIST,
    SOURCES,
    STORAGE_KEY,
    STORAGE_VERSION,
)

try:  # music_assistant_models ships with the HA Music Assistant integration
    from music_assistant_models.enums import QueueOption

    QUEUE_REPLACE: Any = QueueOption.REPLACE
    QUEUE_ADD: Any = QueueOption.ADD
except ImportError:  # pragma: no cover
    QUEUE_REPLACE = "replace"
    QUEUE_ADD = "add"

# playing on: more would only make the queue slow
MAX_FOLLOWING_TRACKS = 300
MAX_FOLLOWING_ALBUMS = 15
ADD_BATCH = 10  # a new tap waits for the running batch

_LOGGER = logging.getLogger(__name__)

# names/covers of single items rarely change; "refresh now" in the panel clears this cache
ITEM_CACHE_SECONDS = 12 * 3600

_SPOTIFY_TYPES = {"track", "album", "playlist", "artist", "show", "episode", "audiobook", "chapter"}


def normalize_uri(uri: str) -> str:
    """Turn pasted links into clean Music Assistant URIs.

    https://open.spotify.com/intl-de/playlist/ID?si=…  -> spotify://playlist/ID
    spotify:playlist:ID / spotify:user:x:playlist:ID   -> spotify://playlist/ID
    Other http(s) links lose their tracking query string.
    """
    uri = (uri or "").strip()
    if not uri:
        return uri
    low = uri.lower()
    if low.startswith(("http://", "https://")):
        parsed = urlparse(uri)
        host = (parsed.hostname or "").lower()
        if host.endswith("spotify.com"):
            parts = [
                p
                for p in parsed.path.split("/")
                if p and not p.startswith("intl-") and p not in ("embed", "user")
            ]
            for i, part in enumerate(parts[:-1]):
                if part in _SPOTIFY_TYPES:
                    return f"spotify://{part}/{parts[i + 1]}"
        return uri.split("?", 1)[0].split("#", 1)[0]
    if low.startswith("spotify:") and not low.startswith("spotify://"):
        parts = uri.split(":")
        for i, part in enumerate(parts[:-1]):
            if part in _SPOTIFY_TYPES:
                return f"spotify://{part}/{parts[i + 1].split('?')[0]}"
    return uri


URI = vol.All(str, normalize_uri)


# --------------------------------------------------------------------------- #
# Schemas
# --------------------------------------------------------------------------- #

SOURCE_SCHEMA = vol.Schema(
    {
        vol.Optional("type", default=SOURCE_MANUAL): vol.In(SOURCES),
        vol.Optional("uri", default=""): URI,
        vol.Optional("sort", default="natural"): vol.In(SORTS),
    },
    extra=vol.REMOVE_EXTRA,
)

def _hhmm(value: Any) -> str:
    t = parse_time(str(value))
    return f"{t.hour:02d}:{t.minute:02d}"


WINDOW_SCHEMA = vol.Schema(
    {
        vol.Optional("days", default=list): [vol.All(vol.Coerce(int), vol.Range(min=0, max=6))],
        vol.Optional("from", default="19:00"): vol.All(str, _hhmm),
        vol.Optional("to", default="07:00"): vol.All(str, _hhmm),
    },
    extra=vol.REMOVE_EXTRA,
)

SCHEDULE_SCHEMA = vol.Schema(
    {
        vol.Optional("enabled", default=False): bool,
        vol.Optional("mode", default="lock"): vol.In(MODES),
        vol.Optional("symbol", default="moon"): vol.In(SYMBOLS),
        vol.Optional("stop", default=False): bool,
        vol.Optional("windows", default=list): [WINDOW_SCHEMA],
    },
    extra=vol.REMOVE_EXTRA,
)

LIMIT = vol.All(vol.Coerce(int), vol.Range(min=0, max=1440))

OVERRIDE_SCHEMA = vol.Schema(
    {
        # minutes per day, 0 = no limit
        vol.Optional("limit", default=0): LIMIT,
        vol.Optional("name", default=""): str,
        vol.Optional("image", default=""): str,
        vol.Optional("after", default="inherit"): vol.In(AFTER_MODES),
        vol.Optional("category", default=""): str,
        vol.Optional("schedule", default=dict): SCHEDULE_SCHEMA,
    },
    extra=vol.REMOVE_EXTRA,
)

CATEGORY_SCHEMA = vol.Schema(
    {
        # minutes per day, 0 = no limit
        vol.Optional("limit", default=0): LIMIT,
        vol.Required("id"): str,
        vol.Optional("name", default=""): str,
        vol.Optional("emoji", default=""): str,
        # "#rrggbb", "" = automatic
        vol.Optional("color", default=""): vol.All(str, vol.Match(r"^(#[0-9a-fA-F]{6})?$")),
    },
    extra=vol.REMOVE_EXTRA,
)

NODE_SCHEMA = vol.Schema(
    {
        # minutes per day, 0 = no limit
        vol.Optional("limit", default=0): LIMIT,
        vol.Required("id"): str,
        vol.Required("type"): vol.In([NODE_FOLDER, NODE_MEDIA]),
        vol.Optional("parent", default=None): vol.Any(None, str),
        vol.Optional("name", default=""): str,
        vol.Optional("image", default=""): str,
        vol.Optional("order", default=0): vol.Coerce(int),
        vol.Optional("hidden", default=False): bool,
        vol.Optional("resume", default="inherit"): vol.In(RESUME_MODES),
        vol.Optional("after", default="inherit"): vol.In(AFTER_MODES),
        vol.Optional("order_mode", default="auto"): vol.In(ORDER_MODES),
        vol.Optional("uri", default=""): URI,
        vol.Optional("source", default=dict): SOURCE_SCHEMA,
        # category id; "" = same as the folder above
        vol.Optional("category", default=""): str,
        vol.Optional("excluded", default=list): [str],
        vol.Optional("schedule", default=dict): SCHEDULE_SCHEMA,
        # per entry changes inside automatic folders, keyed by media uri
        vol.Optional("overrides", default=dict): {str: OVERRIDE_SCHEMA},
    },
    extra=vol.REMOVE_EXTRA,
)

SETTINGS_SCHEMA = vol.Schema(
    {
        vol.Optional("default_resume", default=False): bool,
        vol.Optional("_v", default=2): vol.Coerce(int),
        vol.Optional("limit_end", default="now"): vol.In(LIMIT_ENDS),
        # nothing else after the end (switches off "Don't stop the music" of Music Assistant)
        vol.Optional("no_autoplay", default=True): bool,
        # locking a category pauses what is playing from it
        vol.Optional("category_lock_stops", default=True): bool,
        # finishing the chapter / episode may take at most this many minutes longer
        vol.Optional("limit_extra", default=30): vol.All(
            vol.Coerce(int), vol.Range(min=1, max=180)
        ),
        # optional polling; by default sources are only checked when a folder is opened
        vol.Optional("playlist_refresh_seconds", default=0): vol.All(
            vol.Coerce(int), vol.Any(0, vol.Range(min=30, max=3600))
        ),
        vol.Optional("refresh_minutes", default=0): vol.All(
            vol.Coerce(int), vol.Range(min=0, max=1440)
        ),
    },
    extra=vol.REMOVE_EXTRA,
)

CONFIG_SCHEMA = vol.Schema(
    {
        vol.Optional("nodes", default=list): [NODE_SCHEMA],
        # list order = order of the groups on the card
        vol.Optional("categories", default=list): [CATEGORY_SCHEMA],
        vol.Optional("settings", default=dict): SETTINGS_SCHEMA,
    },
    extra=vol.REMOVE_EXTRA,
)




def _val(value: Any) -> Any:
    """Return the value of an enum (or the object itself)."""
    return getattr(value, "value", value)


def _artists(item: Any) -> str:
    """Comma separated artist names of a media item (or '')."""
    names = [
        getattr(a, "name", None) for a in (getattr(item, "artists", None) or [])
    ]
    if not names and getattr(item, "artist", None) is not None:
        names = [getattr(item.artist, "name", None)]
    return ", ".join(n for n in names if n)


def _natural_key(text: str | None) -> list[Any]:
    return [
        int(part) if part.isdigit() else part
        for part in re.split(r"(\d+)", (text or "").lower())
    ]


def _is_track(uri: str) -> bool:
    return bool(re.search(r"[:/]track[:/]", uri))


def _is_playlist(uri: str) -> bool:
    return bool(re.search(r"[:/]playlist[:/]", uri))


def _row_uri(row: Any) -> str | None:
    return getattr(getattr(row, "media_item", None), "uri", None) or getattr(row, "uri", None)


@dataclass
class Session:
    """A playback started from the card for an item with resume enabled."""

    key: str
    queue_id: str
    uris: list[str]
    offset: int = 0  # queue position of the first track (more than one tile in the queue)
    last_index: int | None = None
    last_pos: float = 0.0
    last_dur: float = 0.0


class Manager:
    """Holds configuration and implements all card / panel operations."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._resume_store: Store = Store(hass, STORAGE_VERSION, RESUME_STORAGE_KEY)
        self._locks_store: Store = Store(hass, STORAGE_VERSION, LOCKS_STORAGE_KEY)
        self._shuffle_store: Store = Store(hass, STORAGE_VERSION, SHUFFLE_STORAGE_KEY)
        # shuffle button of the children: entity registry id -> on
        self.shuffle: dict[str, bool] = {}
        # control lock ("Besuch da"): all = every room, players = entity registry id -> locked
        # categories = category id -> locked
        self.locks: dict[str, Any] = {"all": False, "players": {}, "categories": {}}
        self.config: dict[str, Any] = CONFIG_SCHEMA({})
        self.resume: dict[str, dict[str, Any]] = {}
        self._sessions: dict[str, Session] = {}
        self._generation: dict[str, int] = {}
        self._play_locks: dict[str, asyncio.Lock] = {}
        self._last_play: dict[str, tuple[str, float]] = {}
        self._cache: dict[str, tuple[float, Any]] = {}
        self._signed: dict[tuple[str, str | None], tuple[str, float]] = {}
        self._mass_sem = asyncio.Semaphore(4)  # be gentle with Music Assistant on cold caches
        self._event_nodes: set[str] = set()
        self._event_timer: Any = None
        self.images: dict[str, str] = {}
        self._unsub_state = None
        self._unsub_interval = None
        self._unsub_refresh = None
        self._unsub_refresh_pl = None
        self._unsub_mass_events = None
        self._bg_refresh: set[str] = set()
        self._unsub_boundary = None
        self._listeners: set[Callable[[dict[str, Any]], None]] = set()
        self._event_listeners: set[Callable[[str, dict[str, Any]], None]] = set()
        self._refreshing = False
        self.tracker = ListeningTracker(hass, self)

    # ------------------------------------------------------------------ #
    # Lifecycle / storage
    # ------------------------------------------------------------------ #

    async def async_load(self) -> None:
        """Load stored configuration and resume positions."""
        stored = await self._store.async_load()
        if stored:
            # v0.14: polling became opt-in; old default values are switched off once
            settings = stored.setdefault("settings", {})
            if int(settings.get("_v", 0)) < 2:
                if settings.get("refresh_minutes", 30) == 30:
                    settings["refresh_minutes"] = 0
                if settings.get("playlist_refresh_seconds", 60) == 60:
                    settings["playlist_refresh_seconds"] = 0
                settings["_v"] = 2
            try:
                self.config = CONFIG_SCHEMA(stored)
            except vol.Invalid as err:
                _LOGGER.error("Stored configuration invalid, starting empty: %s", err)
        self.resume = (await self._resume_store.async_load()) or {}
        stored_locks = await self._locks_store.async_load()
        if isinstance(stored_locks, dict):
            self.locks = {
                "all": bool(stored_locks.get("all")),
                "players": {
                    str(k): bool(v) for k, v in (stored_locks.get("players") or {}).items() if v
                },
                "categories": {
                    str(k): True for k, v in (stored_locks.get("categories") or {}).items() if v
                },
            }
        self.shuffle = {str(k): bool(v) for k, v in (await self._shuffle_store.async_load() or {}).items()}
        await self.tracker.async_load()

    @callback
    def async_start(self) -> None:
        """Start background work (only what is configured)."""
        self._schedule_refresh()
        self._schedule_boundary()
        self.tracker.async_start()

    @callback
    def async_stop(self) -> None:
        """Stop tracking players."""
        self.tracker.async_stop()
        if self._unsub_state:
            self._unsub_state()
            self._unsub_state = None
        if self._unsub_interval:
            self._unsub_interval()
            self._unsub_interval = None
        for attr in ("_unsub_refresh", "_unsub_refresh_pl", "_unsub_mass_events"):
            unsub = getattr(self, attr)
            if unsub:
                try:
                    unsub()
                except Exception:  # noqa: BLE001
                    pass
                setattr(self, attr, None)
        if self._unsub_boundary:
            self._unsub_boundary()
            self._unsub_boundary = None
        if self._event_timer is not None:
            self._event_timer.cancel()
            self._event_timer = None
        self._resume_store.async_delay_save(lambda: self.resume, 0)

    async def async_save_config(self, config: dict[str, Any]) -> dict[str, Any]:
        """Validate and persist a new configuration."""
        try:
            new = CONFIG_SCHEMA(config)
        except vol.Invalid as err:
            raise HomeAssistantError(f"Ungültige Konfiguration: {err}") from err
        ids = {n["id"] for n in new["nodes"]}
        for node in new["nodes"]:
            if node["parent"] is not None and node["parent"] not in ids:
                node["parent"] = None
        known = {c["id"] for c in new["categories"]}
        for item in new["nodes"]:
            for target in (item, *item["overrides"].values()):
                if target["category"] not in known:
                    target["category"] = ""
        self.config = new
        gone = [key for key in self.locks["categories"] if key not in known]
        for key in gone:
            del self.locks["categories"][key]
        if gone:
            self._locks_store.async_delay_save(lambda: self.locks, 0)
        # caches stay valid: they are keyed by source uri/type/sort, not by folder
        await self._store.async_save(self.config)
        self._schedule_refresh()
        self._schedule_boundary()
        self.tracker.async_recheck()
        self._notify("config")
        return self.config

    # ------------------------------------------------------------------ #
    # Change notifications (cards reload) and periodic source refresh
    # ------------------------------------------------------------------ #

    @callback
    def async_subscribe(
        self, listener: Callable[[dict[str, Any]], None]
    ) -> Callable[[], None]:
        self._listeners.add(listener)
        return lambda: self._listeners.discard(listener)

    @callback
    def _notify(self, reason: str) -> None:
        for listener in list(self._listeners):
            try:
                listener({"reason": reason})
            except Exception:  # noqa: BLE001
                _LOGGER.exception("Listener failed")

    @callback
    def _schedule_refresh(self) -> None:
        """Poll providers: playlists every N seconds, artists/albums every M minutes."""
        for attr in ("_unsub_refresh", "_unsub_refresh_pl"):
            unsub = getattr(self, attr)
            if unsub:
                unsub()
                setattr(self, attr, None)
        minutes = int(self.settings.get("refresh_minutes") or 0)
        if minutes > 0:
            self._unsub_refresh = async_track_time_interval(
                self.hass,
                callback(lambda _now: self._refresh_bg(None)),
                timedelta(minutes=minutes),
            )
        seconds = int(self.settings.get("playlist_refresh_seconds") or 0)
        if seconds > 0:
            self._unsub_refresh_pl = async_track_time_interval(
                self.hass,
                callback(lambda _now: self._refresh_bg({SOURCE_PLAYLIST})),
                timedelta(seconds=seconds),
            )
        self._subscribe_mass_events()

    @callback
    def _refresh_bg(self, types: set[str] | None) -> None:
        self.hass.async_create_background_task(
            self.async_refresh_sources(types), f"{__name__}.refresh"
        )

    @callback
    def _subscribe_mass_events(self) -> None:
        """Music Assistant tells us when a playlist/album/artist was updated there."""
        try:
            from music_assistant_models.enums import EventType  # noqa: PLC0415

            mass = self.get_mass()
            if self._unsub_mass_events and getattr(self, "_mass_ref", None) is mass:
                return
            if self._unsub_mass_events:
                try:
                    self._unsub_mass_events()
                except Exception:  # noqa: BLE001
                    pass
            self._mass_ref = mass
            self._unsub_mass_events = mass.subscribe(
                self._on_mass_event,
                (EventType.MEDIA_ITEM_UPDATED, EventType.MEDIA_ITEM_ADDED),
            )
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug("No Music Assistant event subscription (yet): %s", err)

    def _on_mass_event(self, event: Any) -> None:
        """Refresh every automatic folder whose source matches the updated item."""
        # Music Assistant sends many of these (e.g. during a library sync): leave fast
        data = getattr(event, "data", None)
        media_type = str(_val(getattr(data, "media_type", "")) or "")
        if media_type and media_type not in ("playlist", "album", "artist"):
            return
        if not any(
            n["type"] == NODE_FOLDER and n["source"]["type"] != SOURCE_MANUAL
            for n in self.config["nodes"]
        ):
            return
        ids = {str(getattr(event, "object_id", "") or "")}
        for attr in ("uri", "item_id"):
            if getattr(data, attr, None):
                ids.add(str(getattr(data, attr)))
        for mapping in getattr(data, "provider_mappings", None) or []:
            if getattr(mapping, "item_id", None):
                ids.add(str(mapping.item_id))
        ids.discard("")
        matches = []
        for node in self.config["nodes"]:
            if node["type"] != NODE_FOLDER or node["source"]["type"] == SOURCE_MANUAL:
                continue
            uri = normalize_uri(node["source"]["uri"])
            source_id = uri.rstrip("/").rsplit("/", 1)[-1]
            if uri in ids or source_id in ids or any(source_id in i for i in ids):
                matches.append(node["id"])
        if matches:
            _LOGGER.debug("Music Assistant updated %s, refreshing %s", ids, matches)
            self._event_nodes.update(matches)
            # several events for the same playlist arrive in a burst: refresh once
            if self._event_timer is None:
                self._event_timer = self.hass.loop.call_later(2, self._flush_mass_events)

    @callback
    def _flush_mass_events(self) -> None:
        self._event_timer = None
        nodes, self._event_nodes = self._event_nodes, set()
        if nodes:
            self.hass.async_create_background_task(
                self.async_refresh_sources(None, nodes), f"{__name__}.mass_event"
            )

    async def async_refresh_sources(
        self, types: set[str] | None = None, node_ids: set[str] | None = None
    ) -> int:
        """Re-read dynamic folders from the providers; notify cards on changes."""
        if self._refreshing and node_ids is None:
            return 0
        self._subscribe_mass_events()  # (re)connect if Music Assistant was not ready before
        self._refreshing = True
        changed = 0
        try:
            if types is None and node_ids is None:
                # covers/names of single items may have changed too
                for key in [k for k in self._cache if k.startswith("item:")]:
                    self._cache.pop(key, None)
                # forget image URLs nobody uses any more
                self._signed = {k: v for k, v in self._signed.items() if v[1] > time.monotonic()}
            for node in list(self.config["nodes"]):
                if node["type"] != NODE_FOLDER or node["source"]["type"] == SOURCE_MANUAL:
                    continue
                if types is not None and node["source"]["type"] not in types:
                    continue
                if node_ids is not None and node["id"] not in node_ids:
                    continue
                if await self._refresh_source(node["source"]):
                    changed += 1
        finally:
            self._refreshing = False
        if changed:
            self._notify("content")
        return changed

    async def _refresh_source(self, source: dict[str, Any]) -> bool:
        """Fetch one source again; True if its content changed."""
        key = self._source_key(source)
        old = self._cache.get(key, (0, None))[1]
        try:
            new = await self.list_source(source, force=True)
        except HomeAssistantError as err:
            _LOGGER.warning("Refresh of %s failed: %s", source.get("uri"), err)
            return False
        sig = lambda rows: [(c["uri"], c["name"], c["image"]) for c in rows or []]  # noqa: E731
        return old is None or sig(old) != sig(new)

    @callback
    def _revalidate(self, source: dict[str, Any]) -> None:
        """Stale-while-revalidate: refresh a source in the background when a card opens it."""
        key = self._source_key(source)
        if key in self._bg_refresh:
            return
        self._bg_refresh.add(key)

        async def run() -> None:
            try:
                if await self._refresh_source(source):
                    self._notify("content")
            finally:
                self._bg_refresh.discard(key)

        self.hass.async_create_background_task(run(), f"{__name__}.revalidate")

    def _save_resume(self, now: bool = False) -> None:
        # positions are kept in memory; the file is written at most once a minute
        self._resume_store.async_delay_save(lambda: self.resume, 0 if now else 60)

    # ------------------------------------------------------------------ #
    # Control lock (switch entities): lock single rooms or everything
    # ------------------------------------------------------------------ #

    def lock_key(self, entity_id: str) -> str:
        """Stable key for a player: entity registry id (survives renaming the entity id)."""
        ent = er.async_get(self.hass).async_get(entity_id)
        return ent.id if ent is not None else entity_id

    def is_locked(self, entity_id: str) -> bool:
        if self.locks["all"]:
            return True
        return bool(self.locks["players"].get(self.lock_key(entity_id)))

    def locks_for(self, entity_ids: list[str]) -> dict[str, Any]:
        """Lock state for the players of one card."""
        return {
            "all": bool(self.locks["all"]),
            "players": {
                eid: bool(self.locks["players"].get(self.lock_key(eid))) for eid in entity_ids
            },
        }

    @callback
    def async_set_lock(self, key: str | None, locked: bool) -> None:
        """Lock/unlock one player (registry id) or, with key None, everything."""
        if key is None:
            if self.locks["all"] == locked:
                return
            self.locks["all"] = locked
        else:
            if bool(self.locks["players"].get(key)) == locked:
                return
            if locked:
                self.locks["players"][key] = True
            else:
                self.locks["players"].pop(key, None)
        self._locks_store.async_delay_save(lambda: self.locks, 0)
        self._notify("locks")

    def category_locked(self, category_id: str) -> bool:
        return bool(category_id and self.locks["categories"].get(category_id))

    @callback
    def async_set_category_lock(self, category_id: str, locked: bool) -> None:
        """Lock/unlock everything of one category (switch entity)."""
        if self.category_locked(category_id) == locked:
            return
        if locked:
            self.locks["categories"][category_id] = True
        else:
            self.locks["categories"].pop(category_id, None)
        self._locks_store.async_delay_save(lambda: self.locks, 0)
        if locked:
            for entity_id in self.tracker.active_players():
                self._pause_if_category_locked(entity_id)
        self._notify("locks")  # switches
        self._notify("schedule")  # tiles on the cards

    def _ref_category_locked(self, ref: str) -> bool:
        node_id, _, uri = ref.partition(REF_SEP)
        return self.category_locked(self._category(node_id, uri or None))

    @callback
    def _pause_if_category_locked(self, entity_id: str) -> None:
        ref = self.tracker.current_ref(entity_id)
        state = self.hass.states.get(entity_id)
        if (
            not ref
            or not self.settings.get("category_lock_stops", True)
            or not self._ref_category_locked(ref)
            or state is None
            or state.state != "playing"
        ):
            return
        self.hass.async_create_task(
            self.hass.services.async_call("media_player", "media_pause", {"entity_id": entity_id})
        )
        self._fire("stopped", entity_id, self.tracker.current_name(entity_id))

    def _check_unlocked(self, *entity_ids: str) -> None:
        for entity_id in entity_ids:
            if self.is_locked(entity_id):
                state = self.hass.states.get(entity_id)
                name = state.attributes.get("friendly_name") if state else None
                raise HomeAssistantError(
                    f"Die Steuerung für {name or entity_id} ist gerade gesperrt"
                )

    # ------------------------------------------------------------------ #
    # Helpers
    # ------------------------------------------------------------------ #

    @property
    def settings(self) -> dict[str, Any]:
        return {**DEFAULT_SETTINGS, **self.config.get("settings", {})}

    def _node(self, node_id: str) -> dict[str, Any] | None:
        for node in self.config["nodes"]:
            if node["id"] == node_id:
                return node
        return None

    def category_name(self, category_id: str | None) -> str | None:
        for category in self.config["categories"]:
            if category["id"] == category_id:
                return category["name"] or category["emoji"] or "Ohne Namen"
        return None

    def _category(self, node_id: str | None, uri: str | None = None) -> str:
        """Category of an entry: its own, otherwise the one of the nearest folder above."""
        seen: set[str] = set()
        while node_id and node_id not in seen:
            seen.add(node_id)
            node = self._node(node_id)
            if node is None:
                break
            if uri and (own := node["overrides"].get(uri, {}).get("category")):
                return own
            uri = None
            if node["category"]:
                return node["category"]
            node_id = node["parent"]
        return ""

    def get_mass(self) -> Any:
        """Return the Music Assistant client of the HA integration."""
        for entry in self.hass.config_entries.async_entries(MA_DOMAIN):
            if entry.state is ConfigEntryState.LOADED:
                data = getattr(entry, "runtime_data", None)
                mass = getattr(data, "mass", None)
                if mass is not None:
                    return mass
        raise HomeAssistantError("Music Assistant ist nicht verfügbar")

    def player_id(self, entity_id: str) -> str:
        """Map a Music Assistant media_player entity to its MA player id."""
        ent = er.async_get(self.hass).async_get(entity_id)
        if ent is None or ent.platform != MA_DOMAIN:
            raise HomeAssistantError(
                f"{entity_id} ist kein Music-Assistant-Player"
            )
        if ent.device_id:
            device = dr.async_get(self.hass).async_get(ent.device_id)
            if device:
                for domain, ident in device.identifiers:
                    if domain == MA_DOMAIN and not str(ident).startswith("dashboard"):
                        return str(ident)
        return ent.unique_id

    def image_url(self, url: str | None, refresh_token_id: str | None) -> str | None:
        """Return a signed, HA-proxied URL for an image (avoids mixed content)."""
        if not url:
            return None
        if url.startswith("/") and not url.startswith("//"):
            return url  # local HA path such as /local/...
        key = hashlib.sha1(url.encode()).hexdigest()[:20]
        self.images[key] = url
        # Re-use the signed URL for days: a new signature on every browse would change the
        # URL each time and make the browser download every cover again.
        now = time.monotonic()
        cache_key = (key, refresh_token_id)
        hit = self._signed.get(cache_key)
        if hit and hit[1] > now:
            return hit[0]
        signed = async_sign_path(
            self.hass,
            f"{IMAGE_URL}/{key}",
            timedelta(days=7),
            refresh_token_id=refresh_token_id,
        )
        self._signed[cache_key] = (signed, now + 6 * 86400)  # renew one day before expiry
        return signed

    def _cached(self, key: str) -> Any:
        hit = self._cache.get(key)
        if hit and time.monotonic() - hit[0] < ITEM_CACHE_SECONDS:
            return hit[1]
        return None

    async def _item(self, uri: str) -> Any:
        """Resolve a URI (spotify:..., https://open.spotify.com/..., library://...)."""
        uri = normalize_uri(uri)
        key = f"item:{uri}"
        if (hit := self._cached(key)) is not None:
            return hit
        mass = self.get_mass()
        candidates = [uri]
        scheme, sep, rest = uri.partition("://")
        if sep and scheme != "library" and "--" not in scheme:
            # MA URIs carry the provider *instance* (e.g. spotify--2crbKRza://playlist/ID):
            # map a plain domain (spotify://) to the running instance first
            try:
                prov = mass.get_provider(scheme)
            except Exception:  # noqa: BLE001
                prov = None
            instance = getattr(prov, "instance_id", None)
            if instance and instance != scheme:
                candidates.insert(0, f"{instance}://{rest}")
        if scheme == "spotify" and sep:  # alternative spellings MA understands
            stype, _, sid = rest.partition("/")
            candidates += [f"https://open.spotify.com/{stype}/{sid}", f"spotify:{stype}:{sid}"]
        error: Exception | None = None
        for candidate in candidates:
            try:
                async with self._mass_sem:
                    item = await mass.music.get_item_by_uri(candidate)
            except Exception as err:  # noqa: BLE001
                error = error or err
                continue
            self._cache[key] = (time.monotonic(), item)
            return item
        _LOGGER.warning("Could not resolve %s: %s", uri, error)
        raise HomeAssistantError(f"Konnte {uri} nicht auflösen: {error}") from error

    def _raw_image(self, item: Any) -> str | None:
        mass = self.get_mass()
        try:
            return mass.get_media_item_image_url(item, size=500)
        except TypeError:
            return mass.get_media_item_image_url(item)
        except Exception:  # noqa: BLE001
            return None

    def _effective_resume(self, node_id: str | None) -> bool:
        seen: set[str] = set()
        while node_id and node_id not in seen:
            seen.add(node_id)
            node = self._node(node_id)
            if node is None:
                break
            if node["resume"] == "on":
                return True
            if node["resume"] == "off":
                return False
            node_id = node["parent"]
        return bool(self.settings["default_resume"])

    # ------------------------------------------------------------------ #
    # Dynamic folders
    # ------------------------------------------------------------------ #

    @staticmethod
    def _source_key(source: dict[str, Any]) -> str:
        return (
            f"src:{source.get('type')}:{normalize_uri(source.get('uri', ''))}:"
            f"{source.get('sort', 'natural')}"
        )

    async def list_source(
        self, source: dict[str, Any], force: bool = False, revalidate: bool = False
    ) -> list[dict[str, Any]]:
        """List the children of a dynamic folder source."""
        stype = source.get("type", SOURCE_MANUAL)
        uri = normalize_uri(source.get("uri", ""))
        sort = source.get("sort", "natural")
        if stype == SOURCE_MANUAL or not uri:
            return []
        key = self._source_key(source)
        if not force:
            hit = self._cache.get(key)
            if hit is not None:
                # answer immediately; when a folder is opened, look for changes in the background
                if revalidate and time.monotonic() - hit[0] > 5 and not self._refreshing:
                    self._revalidate(source)
                return hit[1]

        mass = self.get_mass()
        item = await self._item(uri)
        item_id, provider = item.item_id, item.provider
        try:
            if stype == SOURCE_PLAYLIST:
                try:
                    children = await mass.music.get_playlist_tracks(
                        item_id, provider, force_refresh=force
                    )
                except TypeError:  # older client without force_refresh
                    children = await mass.music.get_playlist_tracks(item_id, provider)
            elif stype == SOURCE_ARTIST:
                children = await mass.music.get_artist_albums(item_id, provider)
            elif stype == SOURCE_ALBUM:
                children = await mass.music.get_album_tracks(item_id, provider)
            else:
                children = []
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning(
                "Could not read source %s (item %s / %s): %s", uri, item_id, provider, err
            )
            raise HomeAssistantError(f"Quelle {uri} nicht lesbar: {err}") from err

        if not children:
            _LOGGER.warning(
                "Source %s (item %s / %s) returned no entries", uri, item_id, provider
            )
        result = [
            {
                "uri": child.uri,
                "name": child.name,
                "artist": _artists(child),
                "year": getattr(child, "year", None),
                "image": self._raw_image(child),
            }
            for child in children
            if getattr(child, "uri", None)
        ]
        if sort == "natural":
            result.sort(key=lambda c: _natural_key(c["name"]))
        elif sort in ("year", "year_desc"):
            result.sort(
                key=lambda c: (c["year"] or 0, _natural_key(c["name"])),
                reverse=sort == "year_desc",
            )
        self._cache[key] = (time.monotonic(), result)
        return result

    # ------------------------------------------------------------------ #
    # Card API
    # ------------------------------------------------------------------ #

    # ------------------------------------------------------------------ #
    # Time based locking
    # ------------------------------------------------------------------ #

    @staticmethod
    def _lock_info(schedule: dict[str, Any] | None, now: Any) -> dict[str, Any] | None:
        if schedule and is_locked(schedule, now):
            return {
                "mode": schedule.get("mode", "lock"),
                "symbol": schedule.get("symbol", "moon"),
                "stop": bool(schedule.get("stop")),
            }
        return None

    # ---- daily limits (minutes per entry, folder or category)

    def _limit_keys(self, ref: str) -> list[str]:
        """The entry itself and every folder above it."""
        keys = [ref] if REF_SEP in ref else []
        node_id: str | None = ref.split(REF_SEP, 1)[0]
        while node_id and node_id not in keys:
            node = self._node(node_id)
            if node is None:
                break
            keys.append(node_id)
            node_id = node["parent"]
        return keys

    def _limit_of(self, key: str) -> int:
        node_id, _, uri = key.partition(REF_SEP)
        node = self._node(node_id) or {}
        return int((node.get("overrides", {}).get(uri, {}) if uri else node).get("limit") or 0)

    def category_limit(self, category_id: str) -> int:
        return next(
            (int(c.get("limit") or 0) for c in self.config["categories"] if c["id"] == category_id), 0
        )

    def limit_state(self, ref: str, with_category: bool = True) -> tuple[float, float] | None:
        """(seconds left today, seconds allowed today) of the limit that runs out first."""
        tracker, today = self.tracker, dt_util.now().date()
        everything = tracker.stats.part("bonus", "*", today)
        found: list[tuple[float, float]] = []

        def add(kind: str, key: str, minutes: int, bonus_key: str) -> None:
            total = minutes * 60 + everything + tracker.stats.part("bonus", bonus_key, today)
            used = tracker.stats.part(kind, key, today) + tracker.pending(kind, key)
            left = total - used
            found.append((left if left > 0.5 else 0, total))

        for key in self._limit_keys(ref):
            if limit := self._limit_of(key):
                add("nodes", key, limit, key)
        node_id, _, uri = ref.partition(REF_SEP)
        category = self._category(node_id, uri or None) if with_category else ""
        if category and (limit := self.category_limit(category)):
            add("categories", category, limit, f"cat:{category}")
        return min(found) if found else None

    def limit_left(self, ref: str, with_category: bool = True) -> float | None:
        """Seconds left today (0 = used up), None without any limit."""
        state = self.limit_state(ref, with_category)
        return state[0] if state else None

    def limit_end(self, uri: str) -> str:
        """now / chapter / episode; a playlist has no episode, there the running song counts."""
        mode = self.settings.get("limit_end", "now")
        if mode == "episode" and re.search(r"[:/](playlist|artist|radio)[:/]", uri):
            return "chapter"
        return mode

    @property
    def limit_extra(self) -> float:
        return float(self.settings.get("limit_extra") or 30) * 60

    def time_left(self, entity_id: str, refs: list[str]) -> dict[str, Any]:
        """What the card shows: time left for the running item, the categories and the tiles."""
        current = None
        ref = self.tracker.current_ref(entity_id)
        if ref and not self.tracker.is_free(entity_id) and (state := self.limit_state(ref)):
            current = {
                "left": round(state[0]),
                "total": round(state[1]),
                "ending": self.tracker.is_ending(entity_id),
            }
        today, stats = dt_util.now().date(), self.tracker.stats
        everything = stats.part("bonus", "*", today)
        categories, totals = {}, {}
        for cat in self.config["categories"]:
            if limit := int(cat.get("limit") or 0):
                key = cat["id"]
                used = stats.part("categories", key, today) + self.tracker.pending("categories", key)
                total = limit * 60 + everything + stats.part("bonus", f"cat:{key}", today)
                categories[key] = max(0, round(total - used))
                totals[key] = round(total)
        tiles = {r: self.limit_left(r, False) for r in refs}
        return {
            "current": current,
            "categories": categories,
            "totals": totals,
            "tiles": {r: round(left) for r, left in tiles.items() if left is not None},
        }

    def _has_limits(self) -> bool:
        items = [*self.config["categories"], *self.config["nodes"]]
        items += [o for n in self.config["nodes"] for o in n["overrides"].values()]
        return any(i.get("limit") for i in items)

    @callback
    def async_time_changed(self) -> None:
        """Cards refresh the time left (at most once a minute while something plays)."""
        if self._has_limits():
            self._notify("time")

    @callback
    def async_extend_limit(self, seconds: float, content: str | None, category: str | None) -> None:
        """More time for today: for one entry/folder, one category or everything."""
        keys = []
        if content:
            keys.append(self._find_node(content)["id"])
        if category:
            keys.append(f"cat:{self._find_category(category)}")
        for key in keys or ["*"]:
            self.tracker.stats.add_bonus(dt_util.now().date(), key, seconds)
        self.tracker.async_recheck()
        self.tracker.async_changed()
        self._notify("schedule")

    def _limit_lock(self, ref: str) -> dict[str, Any] | None:
        """Category switched off by the parents, or the time for today is used up (hourglass)."""
        mixed = self._mixed_folder(ref)
        if not mixed and self._ref_category_locked(ref):
            stop = self.settings.get("category_lock_stops", True)
            return {"mode": "lock", "symbol": "lock", "stop": stop}
        if self.limit_left(ref, not mixed) == 0:
            return {"mode": "lock", "symbol": "hourglass", "stop": True}
        return None

    def _mixed_folder(self, ref: str) -> bool:
        """A folder that also holds other categories stays open when its own one is used up."""
        node = self._node(ref)
        if node is None or node["type"] != NODE_FOLDER:
            return False
        own = self._category(ref)
        below, todo = [], [ref]
        while todo:
            current = todo.pop()
            children = [
                n for n in self.config["nodes"] if n["parent"] == current and n["id"] not in below
            ]
            below += [n["id"] for n in children]
            todo += [n["id"] for n in children]
        found = {self._category(n) for n in below}
        for node_id in (ref, *below):
            for override in (self._node(node_id) or {}).get("overrides", {}).values():
                if override.get("category"):
                    found.add(override["category"])
        return bool(found - {own})

    @callback
    def async_limit_ending(self, entity_id: str, name: str, mode: str) -> None:
        """Time is up, but the running chapter / episode may finish; new content is locked."""
        self._fire("limit_reached", entity_id, name, finishing=mode)
        self._notify("schedule")

    @callback
    def async_limit_reached(self, entity_id: str, name: str, pause: bool = True) -> None:
        _LOGGER.info("Daily limit reached, stopping %s (%s)", entity_id, name)
        if not self.tracker.is_ending(entity_id) and pause and self.settings["limit_end"] == "now":
            self._fire("limit_reached", entity_id, name, finishing="now")
        if pause:
            self.hass.async_create_task(
                self.hass.services.async_call(
                    "media_player", "media_pause", {"entity_id": entity_id}
                )
            )
        self._fire("stopped", entity_id, name)
        self._notify("schedule")

    # ---- events for automations

    @callback
    def async_subscribe_events(
        self, listener: Callable[[str, dict[str, Any]], None]
    ) -> Callable[[], None]:
        self._event_listeners.add(listener)
        return lambda: self._event_listeners.discard(listener)

    @callback
    def _fire(self, kind: str, entity_id: str, name: str, **extra: Any) -> None:
        """Home Assistant event bestmediacard_<kind>, also shown by the event entity."""
        ref = self.tracker.current_ref(entity_id) or ""
        node_id, _, uri = ref.partition(REF_SEP)
        state = self.hass.states.get(entity_id)
        data = {
            "entity_id": entity_id,
            "room": state.name if state else entity_id,
            "content": name,
            "content_id": ref,
            "category": self.category_name(self._category(node_id, uri or None)),
            **extra,
        }
        self.hass.bus.async_fire(f"{DOMAIN}_{kind}", data)
        for listener in list(self._event_listeners):
            listener(kind, data)

    # ---- actions for automations

    def _name_of(self, node: dict[str, Any]) -> str:
        uri = node["uri"] or node["source"]["uri"]
        item = self._cached(f"item:{normalize_uri(uri)}") if uri and not node["name"] else None
        return node["name"] or getattr(item, "name", "") or ""

    def _find_category(self, text: str) -> str:
        wanted = text.strip().casefold()
        for cat in self.config["categories"]:
            if wanted in (cat["id"].casefold(), cat["name"].casefold()):
                return cat["id"]
        raise HomeAssistantError(f"Kategorie „{text}“ nicht gefunden")

    def _match(self, parts: list[str]) -> dict[str, Any] | None:
        """Entry by name or by path, e.g. "Hörspiele/Conni" (from the start page or any folder)."""
        wanted = [p.casefold() for p in parts]
        for node in sorted(self.config["nodes"], key=lambda n: (n["parent"] or "", n["order"])):
            current: dict[str, Any] | None = node
            for part in reversed(wanted):
                if current is None or self._name_of(current).casefold() != part:
                    break
                current = self._node(current["parent"]) if current["parent"] else None
            else:
                return node
        return None

    def _find_node(self, text: str) -> dict[str, Any]:
        text = text.strip()
        node = self._node(text) or self._match([text]) or self._match(
            [p.strip() for p in text.split("/") if p.strip()]
        )
        if node is None:
            raise HomeAssistantError(f"„{text}“ gibt es im Kinder-Player nicht")
        return node

    async def _find_ref(self, text: str, shuffle: bool, force: bool) -> str:
        """Tile for a name, path or id. A folder means its first (or a random) available tile."""
        text = text.strip()
        if REF_SEP in text and self._node(text.split(REF_SEP, 1)[0]):
            return text
        try:
            node = self._find_node(text)
        except HomeAssistantError:
            # the last part may be a tile inside an automatic folder
            path, _, child = text.rpartition("/")
            if not path:
                raise
            folder = self._find_node(path)
            for item in await self.list_source(folder["source"]):
                own = folder["overrides"].get(item["uri"], {}).get("name")
                if child.strip().casefold() in (item["name"].casefold(), (own or "").casefold()):
                    return f"{folder['id']}{REF_SEP}{item['uri']}"
            raise
        if node["type"] == NODE_MEDIA:
            return node["id"]
        if node["source"]["type"] != SOURCE_MANUAL:
            refs = [
                f"{node['id']}{REF_SEP}{item['uri']}"
                for item in await self.list_source(node["source"])
                if item["uri"] not in node["excluded"]
            ]
        else:
            refs = [
                n["id"]
                for n in sorted(self.config["nodes"], key=lambda n: n["order"])
                if n["parent"] == node["id"] and n["type"] == NODE_MEDIA and n["uri"] and not n["hidden"]
            ]
        now = dt_util.now()
        refs = [r for r in refs if force or not self._ref_lock(r, now)]
        if not refs:
            raise HomeAssistantError(f"In „{text}“ ist gerade nichts verfügbar")
        return random.choice(refs) if shuffle else refs[0]

    async def async_play_content(
        self, entity_id: str, content: str, max_volume: float, shuffle: bool, force: bool
    ) -> None:
        """Start a tile from an automation."""
        ref = await self._find_ref(content, shuffle, force)
        if not force:
            self._check_unlocked(entity_id)
        self._last_play.pop(entity_id, None)
        async with self._play_locks.setdefault(entity_id, asyncio.Lock()):
            await self._play(entity_id, ref, max_volume, source="automation", force=force)
            self._last_play[entity_id] = (ref, time.monotonic())

    @callback
    def async_limits_reset(self) -> None:
        """Midnight: everything is available again."""
        if self._has_limits():
            self._notify("schedule")

    def usage_today(self) -> dict[str, dict[str, float]]:
        """Seconds listened today, for the parent panel."""
        day = self.tracker.stats.days.get(dt_util.now().date().isoformat(), {})
        return {k: dict(day.get(k, {})) for k in ("categories", "nodes")}

    def _check_available(self, entity_id: str) -> None:
        """Paused because the time is up: the card must not simply continue it."""
        ref = self.tracker.current_ref(entity_id)
        state = self.hass.states.get(entity_id)
        if ref is None or (state is not None and state.state == "playing"):
            return
        locked = self._ref_category_locked(ref)
        if not locked and (self.tracker.is_free(entity_id) or self.tracker.is_ending(entity_id)):
            return
        lock = self._ref_lock(ref, dt_util.now())
        if lock and lock["stop"]:
            raise HomeAssistantError("Dieser Inhalt ist gerade nicht verfügbar")

    def _chain_lock(self, node_id: str | None, now: Any) -> dict[str, Any] | None:
        """Lock of a node or of any folder above it ("hide" wins over "lock")."""
        found: dict[str, Any] | None = None
        seen: set[str] = set()
        while node_id and node_id not in seen:
            seen.add(node_id)
            node = self._node(node_id)
            if node is None:
                break
            info = self._lock_info(node.get("schedule"), now)
            if info and (found is None or info["mode"] == "hide"):
                found = {**info, "stop": info["stop"] or bool(found and found["stop"])}
            node_id = node["parent"]
        return found

    def _ref_lock(self, ref: str, now: Any) -> dict[str, Any] | None:
        if REF_SEP in ref:
            folder_id, uri = ref.split(REF_SEP, 1)
            folder = self._node(folder_id)
            override = (folder or {}).get("overrides", {}).get(uri, {})
            return (
                self._lock_info(override.get("schedule"), now)
                or self._chain_lock(folder_id, now)
                or self._limit_lock(ref)
            )
        return self._chain_lock(ref, now) or self._limit_lock(ref)

    def _all_schedules(self) -> list[dict[str, Any]]:
        out = []
        for node in self.config["nodes"]:
            out.append(node.get("schedule") or {})
            out.extend((o.get("schedule") or {}) for o in node.get("overrides", {}).values())
        return out

    @callback
    def _schedule_boundary(self) -> None:
        """Wake up exactly when a lock starts or ends: reload cards, maybe pause playback."""
        if self._unsub_boundary:
            self._unsub_boundary()
            self._unsub_boundary = None
        when = next_boundary(self._all_schedules(), dt_util.now())
        if when is not None:
            self._unsub_boundary = async_track_point_in_time(
                self.hass, self._on_boundary, when + timedelta(seconds=1)
            )

    @callback
    def _on_boundary(self, _now: Any) -> None:
        self._unsub_boundary = None
        now = dt_util.now()
        self._notify("schedule")
        for entity_id, (ref, _ts) in list(self._last_play.items()):
            lock = self._ref_lock(ref, now)
            state = self.hass.states.get(entity_id)
            if lock and lock["stop"] and state is not None and state.state == "playing":
                _LOGGER.info("Pausing %s: %s is locked now", entity_id, ref)
                self.hass.async_create_task(
                    self.hass.services.async_call(
                        "media_player", "media_pause", {"entity_id": entity_id}
                    )
                )
        self._schedule_boundary()

    async def browse(
        self, folder_id: str | None, refresh_token_id: str | None
    ) -> dict[str, Any]:
        """Return tiles for a folder (None = start page)."""
        items: list[dict[str, Any]] = []
        folder = self._node(folder_id) if folder_id else None
        if folder_id and (folder is None or folder["type"] != NODE_FOLDER):
            raise HomeAssistantError("Ordner nicht gefunden")
        now = dt_util.now()
        folder_lock = self._ref_lock(folder_id, now) if folder_id else None
        if folder_lock:
            # the folder became unavailable while it was open: the card closes it
            return {"folder": {"id": folder_id}, "items": [], "locked": folder_lock}

        if folder and folder["source"]["type"] != SOURCE_MANUAL:
            excluded = set(folder["excluded"])
            overrides = folder.get("overrides", {})
            for child in await self.list_source(folder["source"], revalidate=True):
                if child["uri"] in excluded:
                    continue
                override = overrides.get(child["uri"], {})
                lock = self._lock_info(override.get("schedule"), now) or self._limit_lock(
                    f"{folder_id}{REF_SEP}{child['uri']}"
                )
                if lock and lock["mode"] == "hide":
                    continue
                items.append(
                    {
                        "id": f"{folder_id}{REF_SEP}{child['uri']}",
                        "kind": NODE_MEDIA,
                        "name": override.get("name") or child["name"],
                        "artist": child["artist"],
                        "uri": child["uri"],
                        "image": self.image_url(
                            override.get("image") or child["image"], refresh_token_id
                        ),
                        "category": self._category(folder_id, child["uri"]),
                        "locked": lock and {"symbol": lock["symbol"]},
                    }
                )
        else:
            nodes = []
            locks: dict[str, Any] = {}
            for n in sorted(
                (x for x in self.config["nodes"] if x["parent"] == folder_id and not x["hidden"]),
                key=lambda x: x["order"],
            ):
                lock = self._lock_info(n.get("schedule"), now) or self._limit_lock(n["id"])
                if lock and lock["mode"] == "hide":
                    continue
                locks[n["id"]] = lock
                nodes.append(n)

            async def tile(node: dict[str, Any]) -> dict[str, Any]:
                image = node["image"] or None
                name, artist = node["name"], ""
                uri = node["uri"] if node["type"] == NODE_MEDIA else node["source"]["uri"]
                if uri:
                    try:
                        item = await self._item(uri)
                    except HomeAssistantError:
                        item = None
                    if item is not None:
                        image = image or self._raw_image(item)
                        name = name or item.name
                        if node["type"] == NODE_MEDIA:
                            artist = _artists(item)
                stack: list[str] = []
                if node["type"] == NODE_FOLDER:
                    stack = await self._folder_preview(node)
                return {
                    "id": node["id"],
                    "kind": node["type"],
                    "name": name,
                    "artist": artist,
                    "uri": node["uri"] if node["type"] == NODE_MEDIA else None,
                    "image": self.image_url(image, refresh_token_id),
                    "stack": [
                        u for u in (self.image_url(x, refresh_token_id) for x in stack) if u
                    ],
                    "category": self._category(node["id"]),
                    "locked": locks.get(node["id"]) and {"symbol": locks[node["id"]]["symbol"]},
                }

            items = list(await asyncio.gather(*(tile(n) for n in nodes)))

        # shuffle button at the top of the folder: choose before starting the first song
        media = [i for i in items if i["kind"] == NODE_MEDIA and i["uri"]]
        choice = (
            folder is not None
            and len(media) > 1
            and any(self._after(i["id"]) for i in media)
            and self._order_mode(folder_id, all(_is_track(i["uri"]) for i in media), True) == "child"
        )
        return {
            "folder": {"id": folder_id, "parent": folder["parent"] if folder else None},
            "shuffle_choice": choice,
            "items": items,
            "categories": [
                {**c, "locked": self.category_locked(c["id"])} for c in self.config["categories"]
            ],
        }

    async def _folder_preview(
        self, folder: dict[str, Any], limit: int = 3, depth: int = 0
    ) -> list[str]:
        """Cover images of the first items in a folder (for the stacked folder tile)."""
        images: list[str] = []
        try:
            if folder["source"]["type"] != SOURCE_MANUAL:
                excluded = set(folder["excluded"])
                overrides = folder.get("overrides", {})
                for child in await self.list_source(folder["source"]):
                    override = overrides.get(child["uri"], {})
                    image = override.get("image") or child["image"]
                    if child["uri"] not in excluded and image:
                        images.append(image)
                    if len(images) >= limit:
                        break
                return images
            children = sorted(
                (
                    n
                    for n in self.config["nodes"]
                    if n["parent"] == folder["id"] and not n["hidden"]
                ),
                key=lambda n: n["order"],
            )
            for child in children:
                image = child["image"] or None
                uri = child["uri"] if child["type"] == NODE_MEDIA else child["source"]["uri"]
                if not image and uri:
                    try:
                        image = self._raw_image(await self._item(uri))
                    except HomeAssistantError:
                        image = None
                if not image and child["type"] == NODE_FOLDER and depth < 1:
                    sub = await self._folder_preview(child, 1, depth + 1)
                    image = sub[0] if sub else None
                if image:
                    images.append(image)
                if len(images) >= limit:
                    break
        except HomeAssistantError:
            pass
        return images

    def _resolve_ref(self, ref: str, force: bool = False) -> tuple[str, bool]:
        if not force and self._ref_lock(ref, dt_util.now()):
            raise HomeAssistantError("Dieser Inhalt ist gerade nicht verfügbar")
        if REF_SEP in ref:
            folder_id, uri = ref.split(REF_SEP, 1)
            folder = self._node(folder_id)
            if folder is None or folder["type"] != NODE_FOLDER:
                raise HomeAssistantError("Ordner nicht gefunden")
            if uri in folder["excluded"]:
                raise HomeAssistantError("Eintrag ist ausgeblendet")
            return uri, self._effective_resume(folder_id)
        node = self._node(ref)
        if node is None or node["type"] != NODE_MEDIA or not node["uri"]:
            raise HomeAssistantError("Eintrag nicht gefunden")
        return node["uri"], self._effective_resume(ref)

    async def _set_volume(self, entity_id: str, volume: float) -> None:
        await self.hass.services.async_call(
            "media_player",
            "volume_set",
            {"entity_id": entity_id, "volume_level": round(volume, 3)},
            blocking=True,
        )

    def _volume(self, entity_id: str) -> float:
        state = self.hass.states.get(entity_id)
        if state is None:
            raise HomeAssistantError(f"{entity_id} nicht gefunden")
        return float(state.attributes.get("volume_level") or 0)

    async def _clamp(self, entity_id: str, limit: float) -> None:
        """Lower the volume to the limit (only called on card interactions)."""
        try:
            current = self._volume(entity_id)
        except HomeAssistantError:
            return
        if current > limit + 0.005:
            await self._set_volume(entity_id, limit)

    async def play(self, entity_id: str, ref: str, max_volume: float) -> None:
        """Play an item from the card (repeated taps on the same item are ignored)."""
        self._check_unlocked(entity_id)
        last = self._last_play.get(entity_id)
        if last and last[0] == ref and time.monotonic() - last[1] < 8:
            return
        self._last_play[entity_id] = (ref, time.monotonic())
        lock = self._play_locks.setdefault(entity_id, asyncio.Lock())
        async with lock:
            # another tap (different item) arrived while we waited: newest wins
            if self._last_play.get(entity_id, ("", 0))[0] != ref:
                return
            await self._play(entity_id, ref, max_volume)

    async def _stop_autoplay(self, entity_id: str, queue_id: str) -> bool:
        """Music Assistant adds similar tracks at the end if "Don't stop the music" is on.

        Returns True if it was on, so it can come back when somebody else uses the player.
        """
        was_on = self.tracker.had_autoplay(entity_id)
        if not self.settings.get("no_autoplay", True):
            return was_on
        queues = self.get_mass().player_queues
        queue = queues.get(queue_id)
        # renamed in Music Assistant 2.11
        enabled = getattr(queue, "autoplay_enabled", getattr(queue, "dont_stop_the_music_enabled", False))
        if enabled is not True:
            return was_on
        try:
            await queues.dont_stop_the_music(queue_id, False)
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("Could not switch off autoplay of %s: %s", entity_id, err)
            return was_on
        return True

    @callback
    def async_restore_autoplay(self, queue_id: str) -> None:
        """Something else is playing on this player now: back to the parents' setting."""

        async def run() -> None:
            try:
                await self.get_mass().player_queues.dont_stop_the_music(queue_id, True)
            except Exception as err:  # noqa: BLE001
                _LOGGER.debug("Could not restore autoplay: %s", err)

        self.hass.async_create_background_task(run(), f"{__name__}.autoplay")

    async def _play(
        self, entity_id: str, ref: str, max_volume: float, source: str = "card", force: bool = False
    ) -> None:
        queue_id = self.player_id(entity_id)
        uri, resume = self._resolve_ref(ref, force)
        await self._clamp(entity_id, max_volume)

        mass = self.get_mass()
        self._sessions.pop(entity_id, None)
        gen = self._generation.get(entity_id, 0) + 1
        self._generation[entity_id] = gen

        plan = await self._plan(entity_id, ref, force)
        # an audiobook must never inherit the shuffle setting of the songs before it
        await self._set_queue_shuffle(queue_id, plan["shuffle"] and not plan["rest"])
        autoplay = await self._stop_autoplay(entity_id, queue_id)
        self.tracker.async_forget(entity_id)
        # resolve once so every link spelling works (falls back to the raw uri)
        try:
            media: Any = await self._item(uri)
        except HomeAssistantError:
            media = uri
        state = self.resume.get(uri) if resume else None
        start_item = None
        if state and state.get("track_uri") and state["track_uri"] != uri:
            start_item = state["track_uri"]
        try:
            await mass.player_queues.play_media(
                queue_id, media, option=QUEUE_REPLACE, start_item=start_item
            )
        except Exception as err:  # noqa: BLE001
            if start_item is None:
                raise HomeAssistantError(f"Wiedergabe fehlgeschlagen: {err}") from err
            _LOGGER.debug("start_item rejected (%s), retrying without", err)
            try:
                await mass.player_queues.play_media(queue_id, media, option=QUEUE_REPLACE)
            except Exception as err2:  # noqa: BLE001
                raise HomeAssistantError(f"Wiedergabe fehlgeschlagen: {err2}") from err2

        name, category = self._describe(ref, media)
        self.tracker.async_started(
            entity_id, queue_id, uri, name or uri, category, ref, self._limit_keys(ref), force, autoplay,
            choice=plan["choice"], building=bool(plan["rest"]),
        )
        self._fire("started", entity_id, name or uri, source=source)

        async def finish_start() -> None:
            if resume:
                await self._after_start(entity_id, queue_id, uri, state, gen)
            if plan["rest"]:
                await self._add_rest(entity_id, queue_id, ref, plan, gen, force)

        if resume or plan["rest"]:
            self.hass.async_create_background_task(finish_start(), f"{__name__}.after_start")
        self._notify("queue")

    # ---- playing on and shuffle

    def _after(self, ref: str) -> bool:
        """Play the other tiles of the folder afterwards? Own setting, then the folders above."""
        node_id, _, uri = ref.partition(REF_SEP)
        node = self._node(node_id)
        if node is not None and uri:
            own = node["overrides"].get(uri, {}).get("after", "inherit")
            if own != "inherit":
                return own == "continue"
        seen: set[str] = set()
        while node is not None and node["id"] not in seen:
            seen.add(node["id"])
            if node["after"] != "inherit":
                return node["after"] == "continue"
            node = self._node(node["parent"])
        return False

    def _order_mode(self, ref: str, songs: bool, playing_on: bool) -> str:
        """child / fixed / random for a tile or folder."""
        node = self._node(ref.split(REF_SEP, 1)[0])
        seen: set[str] = set()
        while node is not None and node["id"] not in seen:
            seen.add(node["id"])
            if node["order_mode"] != "auto":
                return node["order_mode"]
            if not playing_on:
                break  # a tile of its own only follows its own setting
            node = self._node(node["parent"])
        return "child" if songs else "fixed"

    async def _tiles_of(self, ref: str) -> list[dict[str, Any]]:
        """All tiles next to this one, in order: {ref, uri, name}. Same category only."""
        node_id, _, uri = ref.partition(REF_SEP)
        node = self._node(node_id)
        if node is None:
            return []
        if uri:
            return [
                {
                    "ref": f"{node_id}{REF_SEP}{item['uri']}",
                    "uri": item["uri"],
                    "name": item["name"],
                }
                for item in await self.list_source(node["source"])
                if item["uri"] not in node["excluded"]
            ]
        category = self._category(node_id)
        return [
            {"ref": n["id"], "uri": n["uri"], "name": self._name_of(n)}
            for n in sorted(self.config["nodes"], key=lambda n: n["order"])
            if n["parent"] == node["parent"]
            and n["type"] == NODE_MEDIA
            and n["uri"]
            and (not n["hidden"] or n["id"] == node_id)
            and self._category(n["id"]) == category
        ]

    async def _plan(self, entity_id: str, ref: str, force: bool) -> dict[str, Any]:
        """What comes after this tile, and in which order."""
        rest: list[dict[str, Any]] = []
        songs = False
        playing_on = self._after(ref)
        node = self._node(ref) or {}
        uri = ref.partition(REF_SEP)[2] or node.get("uri", "")
        if playing_on:
            try:
                tiles = await self._tiles_of(ref)
            except HomeAssistantError as err:
                _LOGGER.warning("Rest of the folder not available: %s", err)
                tiles = []
            at = next((i for i, t in enumerate(tiles) if t["ref"] == ref), None)
            if at is not None:
                now = dt_util.now()
                # from here to the end, then the ones before: every tile once
                rest = [
                    t
                    for t in tiles[at + 1 :] + tiles[:at]
                    if force or not self._ref_lock(t["ref"], now)
                ]
                songs = all(_is_track(t["uri"]) for t in tiles)
        playing_on = bool(rest)
        mode = self._order_mode(ref, songs if playing_on else _is_playlist(uri), playing_on)
        shuffle = mode == "random" or (mode == "child" and self.shuffle_on(entity_id))
        if playing_on and shuffle and not songs:
            random.shuffle(rest)  # whole episodes in random order, chapters stay in order
        return {
            "rest": rest,
            "songs": songs,
            "shuffle": shuffle,
            # the button in the player only makes sense where single songs get mixed
            "choice": mode == "child" and (songs or not playing_on),
        }

    async def _set_queue_shuffle(self, queue_id: str, enabled: bool) -> None:
        queues = self.get_mass().player_queues
        if bool(getattr(queues.get(queue_id), "shuffle_enabled", False)) is enabled:
            return
        try:
            await queues.shuffle(queue_id, enabled)
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("Could not change shuffle: %s", err)

    async def _queue_rows(self, queue_id: str) -> list[Any]:
        try:
            return list(await self.get_mass().player_queues.get_queue_items(queue_id, limit=1000))
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug("Queue not readable: %s", err)
            return []

    def _part(self, tile: dict[str, Any]) -> dict[str, Any]:
        """What the statistics and limits need to know about a tile."""
        name, category = self._describe(tile["ref"], None)
        return {
            "ref": tile["ref"],
            "uri": tile["uri"],
            "name": name or tile["name"] or tile["uri"],
            "category": category,
            "nodes": self._limit_keys(tile["ref"]),
        }

    async def _add_rest(
        self, entity_id: str, queue_id: str, ref: str, plan: dict[str, Any], gen: int, force: bool
    ) -> None:
        """Append the other tiles while the first one is already playing."""
        queues = self.get_mass().player_queues
        rest, songs = plan["rest"], plan["songs"]
        rows = await self._queue_rows(queue_id)
        node_id, _, uri = ref.partition(REF_SEP)
        first = {"ref": ref, "uri": uri or (self._node(node_id) or {}).get("uri", ""), "name": ""}
        # track uri -> tile it belongs to
        parts = {u: self._part(first) for u in map(_row_uri, rows) if u}
        rest = rest[: MAX_FOLLOWING_TRACKS if songs else MAX_FOLLOWING_ALBUMS]
        size = ADD_BATCH if songs else 1
        for start in range(0, len(rest), size):
            batch = rest[start : start + size]
            # same lock as starting something: a late addition must not end up in the next queue
            async with self._play_locks.setdefault(entity_id, asyncio.Lock()):
                if self._generation.get(entity_id) != gen:
                    return  # something else was started meanwhile
                try:
                    await queues.play_media(queue_id, [t["uri"] for t in batch], option=QUEUE_ADD)
                except Exception as err:  # noqa: BLE001
                    _LOGGER.warning("Could not add %s to the queue: %s", batch[0]["uri"], err)
                    continue
            if not songs:
                known = len(rows)
                rows = await self._queue_rows(queue_id)
                part = self._part(batch[0])
                for u in map(_row_uri, rows[known:]):
                    if u:
                        parts.setdefault(u, part)
        if songs:
            rows = await self._queue_rows(queue_id)
            by_uri = {t["uri"]: t for t in rest}
            by_name = {t["name"]: t for t in rest}
            for row in rows:
                u = _row_uri(row)
                name = getattr(getattr(row, "media_item", None), "name", None)
                tile = by_uri.get(u) or by_name.get(name)
                if u and tile and u not in parts:
                    parts[u] = self._part(tile)
        if self._generation.get(entity_id) != gen:
            return
        if songs:
            # the child may have pressed the button while the songs were still being added
            choice = self.shuffle_on(entity_id) if plan["choice"] else plan["shuffle"]
            await self._set_queue_shuffle(queue_id, choice)
        self.tracker.async_queue_ready(entity_id, parts, [u for u in map(_row_uri, rows) if u])
        self._notify("queue")

    @callback
    def async_part_changed(self, entity_id: str, part: dict[str, Any], tracks: list[str]) -> None:
        """The next tile of the folder is playing now."""
        self._update_session(entity_id)  # the tile before has finished: close its resume position
        lock = self._play_locks.get(entity_id)
        if lock is None or not lock.locked():  # a new tap that is waiting must not get lost
            self._last_play[entity_id] = (part["ref"], 0.0)  # time control looks at the current tile
        node_id = part["ref"].split(REF_SEP, 1)[0]
        if len(tracks) > 1 and self._effective_resume(node_id):
            queue = self.get_mass().player_queues.get(self.player_id(entity_id))
            index = getattr(queue, "current_index", None)
            current = _row_uri(getattr(queue, "current_item", None))
            if index is not None and current in tracks:
                self._sessions[entity_id] = Session(
                    key=part["uri"],
                    queue_id=self.player_id(entity_id),
                    uris=tracks,
                    offset=index - tracks.index(current),
                )
                self._resubscribe()
        self._pause_if_category_locked(entity_id)  # playing on into a locked category
        self._notify("queue")

    def shuffle_on(self, entity_id: str) -> bool:
        return self.shuffle.get(self.lock_key(entity_id), False)

    async def async_set_shuffle(self, entity_id: str, enabled: bool) -> None:
        """Shuffle button on the card: remembered per player, applied to running songs at once."""
        self._check_unlocked(entity_id)
        self.shuffle[self.lock_key(entity_id)] = enabled
        self._shuffle_store.async_delay_save(lambda: self.shuffle, 5)
        if self.tracker.shuffle_choice(entity_id) and not self.tracker.is_building(entity_id):
            await self._set_queue_shuffle(self.player_id(entity_id), enabled)
        self._notify("queue")

    def playback(self, entity_id: str) -> dict[str, Any]:
        """For the card: which tile is playing and whether the shuffle button applies to it."""
        return {
            "ref": self.tracker.current_ref(entity_id),
            "choice": self.tracker.shuffle_choice(entity_id),
            "shuffle": self.shuffle_on(entity_id),
        }

    def _describe(self, ref: str, media: Any) -> tuple[str, str]:
        """Name and category of a tile for the statistics."""
        folder_id, _, uri = ref.partition(REF_SEP)
        node = self._node(folder_id) or {}
        own = node.get("overrides", {}).get(uri, {}).get("name") if uri else node.get("name")
        return own or getattr(media, "name", None) or "", self._category(folder_id, uri or None)

    async def _after_start(
        self,
        entity_id: str,
        queue_id: str,
        uri: str,
        state: dict[str, Any] | None,
        gen: int,
    ) -> None:
        """Wait for the queue, restore the position and start tracking."""
        mass = self.get_mass()
        queue = None
        for _ in range(20):
            await asyncio.sleep(0.5)
            if self._generation.get(entity_id) != gen:
                return
            queue = mass.player_queues.get(queue_id)
            if queue and queue.current_item and _val(queue.state) == "playing":
                break
        if queue is None:
            return
        try:
            q_items = await mass.player_queues.get_queue_items(queue_id, limit=1000)
        except Exception:  # noqa: BLE001
            q_items = []
        uris = [
            getattr(getattr(it, "media_item", None), "uri", None) or getattr(it, "uri", None)
            for it in q_items
        ]
        uris = [u for u in uris if u] or [uri]
        if self._generation.get(entity_id) != gen:
            return
        self._sessions[entity_id] = Session(key=uri, queue_id=queue_id, uris=uris)
        self._resubscribe()

        if not state:
            return
        position = int(state.get("position") or 0)
        target = None
        if state.get("track_uri") in uris:
            target = uris.index(state["track_uri"])
        elif isinstance(state.get("index"), int) and state["index"] < len(uris):
            target = state["index"]
        try:
            current = mass.player_queues.get(queue_id)
            if target is not None and current and current.current_index != target:
                await mass.player_queues.play_index(
                    queue_id, target, seek_position=position
                )
            elif position > 3:
                await mass.player_queues.seek(queue_id, position)
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug("Could not restore position: %s", err)

    async def transfer(self, source: str, target: str, max_volume: float) -> bool:
        """Move the current queue from one player to another (music follows the child)."""
        if source == target:
            return False
        # never pull music out of a locked room (or into one)
        self._check_unlocked(source, target)
        source_queue = self.player_id(source)
        target_queue = self.player_id(target)
        state = self.hass.states.get(source)
        if state is None or state.state not in ("playing", "paused"):
            return False
        await self._clamp(target, max_volume)
        try:
            await self.get_mass().player_queues.transfer(
                source_queue, target_queue, auto_play=state.state == "playing"
            )
        except Exception as err:  # noqa: BLE001
            raise HomeAssistantError(f"Umziehen fehlgeschlagen: {err}") from err
        session = self._sessions.pop(source, None)
        if session is not None:
            session.queue_id = target_queue
            self._sessions[target] = session
        self.tracker.async_moved(source, target, target_queue)
        self._generation[source] = self._generation.get(source, 0) + 1
        self._resubscribe()
        return True

    async def chapters(
        self, entity_id: str, refresh_token_id: str | None
    ) -> dict[str, Any]:
        """Tracks in the current queue (chapters of an audiobook album)."""
        queue_id = self.player_id(entity_id)
        mass = self.get_mass()
        queue = mass.player_queues.get(queue_id)
        try:
            items = await mass.player_queues.get_queue_items(queue_id, limit=500)
        except Exception as err:  # noqa: BLE001
            raise HomeAssistantError(f"Warteschlange nicht lesbar: {err}") from err
        return {
            "index": getattr(queue, "current_index", None),
            "items": [
                {
                    "index": i,
                    "name": getattr(getattr(it, "media_item", None), "name", None)
                    or getattr(it, "name", ""),
                    "duration": getattr(it, "duration", None),
                }
                for i, it in enumerate(items)
            ],
        }

    async def jump(self, entity_id: str, index: int, max_volume: float) -> None:
        """Jump to a chapter (queue index)."""
        self._check_unlocked(entity_id)
        self._check_available(entity_id)
        queue_id = self.player_id(entity_id)
        await self._clamp(entity_id, max_volume)
        try:
            await self.get_mass().player_queues.play_index(queue_id, index)
        except Exception as err:  # noqa: BLE001
            raise HomeAssistantError(f"Sprung fehlgeschlagen: {err}") from err

    async def control(self, entity_id: str, action: str, max_volume: float) -> None:
        """Transport controls from the card."""
        self._check_unlocked(entity_id)
        if action not in ("stop", "pause"):
            self._check_available(entity_id)
        self.player_id(entity_id)
        await self._clamp(entity_id, max_volume)
        service = {
            "play_pause": "media_play_pause",
            "play": "media_play",
            "pause": "media_pause",
            "next": "media_next_track",
            "previous": "media_previous_track",
            "stop": "media_stop",
        }[action]
        await self.hass.services.async_call(
            "media_player", service, {"entity_id": entity_id}, blocking=True
        )

    async def volume(
        self, entity_id: str, direction: str, max_volume: float, step: float
    ) -> float:
        """Step the volume, never above the limit configured in the card."""
        self._check_unlocked(entity_id)
        self.player_id(entity_id)
        limit = max_volume
        current = min(self._volume(entity_id), limit)
        if direction == "up":
            new = min(current + step, limit)
        else:
            new = max(current - step, 0.0)
        await self._set_volume(entity_id, new)
        return new

    # ------------------------------------------------------------------ #
    # Resume tracking
    # ------------------------------------------------------------------ #

    @callback
    def _resubscribe(self) -> None:
        """Listen to players / run the position timer only while resume sessions exist."""
        if self._unsub_state:
            self._unsub_state()
            self._unsub_state = None
        entity_ids = list(self._sessions)
        if entity_ids:
            self._unsub_state = async_track_state_change_event(
                self.hass, entity_ids, self._on_state
            )
            if self._unsub_interval is None:
                self._unsub_interval = async_track_time_interval(
                    self.hass, self._on_interval, timedelta(seconds=30)
                )
        elif self._unsub_interval is not None:
            self._unsub_interval()
            self._unsub_interval = None

    @callback
    def _on_state(self, event: Event) -> None:
        self._update_session(event.data["entity_id"])

    @callback
    def _on_interval(self, _now: Any) -> None:
        for entity_id in list(self._sessions):
            self._update_session(entity_id)

    @callback
    def _finish(self, entity_id: str, session: Session) -> None:
        self.resume.pop(session.key, None)
        self._sessions.pop(entity_id, None)
        self._save_resume()
        self._resubscribe()

    @callback
    def _update_session(self, entity_id: str) -> None:
        session = self._sessions.get(entity_id)
        if session is None:
            return
        try:
            queue = self.get_mass().player_queues.get(session.queue_id)
        except HomeAssistantError:
            return
        if queue is None:
            return

        last = len(session.uris) - 1
        near_end = session.last_dur > 0 and session.last_pos >= session.last_dur - 30
        state = _val(queue.state)
        current = queue.current_item
        cur_uri = getattr(getattr(current, "media_item", None), "uri", None) or getattr(
            current, "uri", None
        )

        if not cur_uri or cur_uri not in session.uris:
            # Something else is playing now (or the queue was cleared).
            if session.last_index == last and near_end:
                self._finish(entity_id, session)
            else:
                self._sessions.pop(entity_id, None)
                self._save_resume(now=True)
                self._resubscribe()
            return

        index = queue.current_index
        if index is not None:
            index -= session.offset
        if state == "idle":
            if index == last and session.last_index == last and near_end:
                self._finish(entity_id, session)
            return

        position = float(queue.elapsed_time or 0)
        updated = getattr(queue, "elapsed_time_last_updated", None)
        if state == "playing" and updated:
            position += max(0.0, time.time() - float(updated))

        session.last_index = index
        session.last_pos = position
        session.last_dur = float(getattr(current, "duration", 0) or 0)
        previous = self.resume.get(session.key) or {}
        if (
            previous.get("track_uri") == cur_uri
            and abs(int(previous.get("position", 0)) - int(position)) < 10
        ):
            return  # nothing worth remembering changed
        self.resume[session.key] = {
            "track_uri": cur_uri,
            "index": index,
            "position": int(position),
            "updated": int(time.time()),
        }
        self._save_resume(now=state == "paused")

    # ------------------------------------------------------------------ #
    # Panel API
    # ------------------------------------------------------------------ #

    async def search(
        self, query: str, refresh_token_id: str | None
    ) -> list[dict[str, Any]]:
        mass = self.get_mass()
        try:
            res = await mass.music.search(query, limit=10)
        except Exception as err:  # noqa: BLE001
            raise HomeAssistantError(f"Suche fehlgeschlagen: {err}") from err
        out = []
        for attr in ("playlists", "artists", "albums", "tracks", "audiobooks", "podcasts"):
            for item in getattr(res, attr, None) or []:
                out.append(
                    {
                        "name": item.name,
                        "uri": item.uri,
                        "media_type": str(_val(item.media_type)),
                        "subtitle": _artists(item),
                        "provider": getattr(item, "provider", ""),
                        "image": self.image_url(self._raw_image(item), refresh_token_id),
                    }
                )
        return out

    async def covers(self, refresh_token_id: str | None) -> dict[str, dict[str, Any]]:
        """Cover, name and kind of everything in the list of the parent panel."""

        async def one(node: dict[str, Any]) -> tuple[str, dict[str, Any]] | None:
            uri = node["uri"] if node["type"] == NODE_MEDIA else node["source"]["uri"]
            if not uri:
                return None
            try:
                item = await self._item(uri)
            except HomeAssistantError:
                return node["id"], {"missing": True}
            return node["id"], {
                "image": self.image_url(self._raw_image(item), refresh_token_id),
                "name": getattr(item, "name", ""),
                "subtitle": _artists(item),
            }

        found = await asyncio.gather(*(one(n) for n in self.config["nodes"]))
        return dict(row for row in found if row)

    async def preview(
        self, source: dict[str, Any], refresh_token_id: str | None
    ) -> list[dict[str, Any]]:
        children = await self.list_source(SOURCE_SCHEMA(source))
        return [
            {**c, "image": self.image_url(c["image"], refresh_token_id)} for c in children
        ]

    def export_config(self) -> dict[str, Any]:
        return copy.deepcopy(self.config)

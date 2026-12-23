"""Listening statistics as sensors (only what the child started from the card)."""

from __future__ import annotations

from datetime import date
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import UnitOfTime
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .manager import Manager

CATEGORY_PREFIX = f"{DOMAIN}_listen_category_"
TOP_DAYS = 30


def _minutes(seconds: float) -> float:
    return round(seconds / 60, 1)


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    """Fixed sensors, plus one per category and one per room that was used."""
    manager: Manager = hass.data[DOMAIN]["manager"]
    device = DeviceInfo(
        identifiers={(DOMAIN, entry.entry_id)},
        name="Kinder-Player",
        manufacturer="Best Media Card",
        entry_type=DeviceEntryType.SERVICE,
    )
    registry = er.async_get(hass)
    categories: set[str] = set()
    rooms: set[str] = set()

    @callback
    def sync() -> None:
        new: list[SensorEntity] = []
        wanted = {c["id"] for c in manager.config["categories"]}
        # sensors of deleted categories disappear (also those deleted while HA was off)
        for ent in er.async_entries_for_config_entry(registry, entry.entry_id):
            if (
                ent.unique_id.startswith(CATEGORY_PREFIX)
                and ent.unique_id.removeprefix(CATEGORY_PREFIX) not in wanted
            ):
                registry.async_remove(ent.entity_id)
        for category in wanted - categories:
            new.append(CategoryToday(manager, device, category))
        categories.clear()
        categories.update(wanted)
        for room in manager.tracker.stats.rooms() - rooms:
            player = registry.async_get(room)  # by registry id, survives renaming
            if player is not None:
                rooms.add(room)
                new.append(RoomToday(manager, device, player))
        if new:
            async_add_entities(new)

    @callback
    def on_config(event: dict[str, Any]) -> None:
        if event.get("reason") == "config":
            sync()

    async_add_entities(
        cls(manager, device)
        for cls in (ListenedToday, ListenedWeek, ListenedTotal, StartsToday, LastPlayed, Favourite)
    )
    sync()
    entry.async_on_unload(manager.async_subscribe(on_config))
    entry.async_on_unload(manager.tracker.async_subscribe(sync))


class _StatsSensor(SensorEntity):
    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, manager: Manager, device: DeviceInfo, key: str) -> None:
        self._manager = manager
        self._attr_device_info = device
        self._attr_unique_id = f"{DOMAIN}_{key}"

    async def async_added_to_hass(self) -> None:
        @callback
        def on_config(event: dict[str, Any]) -> None:
            if event.get("reason") == "config":
                self._refresh()

        self.async_on_remove(self._manager.tracker.async_subscribe(self._refresh))
        self.async_on_remove(self._manager.async_subscribe(on_config))

    @callback
    def _refresh(self) -> None:
        self.async_write_ha_state()

    @property
    def _stats(self) -> Any:
        return self._manager.tracker.stats

    @property
    def _today(self) -> date:
        return dt_util.now().date()

    def _room_name(self, room: str) -> str | None:
        ent = er.async_get(self.hass).async_get(room)
        if ent is None:
            return None
        state = self.hass.states.get(ent.entity_id)
        return state.name if state else ent.name or ent.original_name or ent.entity_id


class _Duration(_StatsSensor):
    _attr_device_class = SensorDeviceClass.DURATION
    _attr_native_unit_of_measurement = UnitOfTime.MINUTES
    # restarts at 0 every midnight: Home Assistant builds weekly/monthly statistics from it
    _attr_state_class = SensorStateClass.TOTAL_INCREASING
    _attr_suggested_display_precision = 0
    _attr_icon = "mdi:headphones"


class ListenedToday(_Duration):
    _attr_translation_key = "listened_today"

    def __init__(self, manager: Manager, device: DeviceInfo) -> None:
        super().__init__(manager, device, "listened_today")

    @property
    def native_value(self) -> float:
        return _minutes(self._stats.seconds(self._today))


class ListenedWeek(_Duration):
    """Rolling window, so it can also go down."""

    _attr_translation_key = "listened_week"
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_icon = "mdi:calendar-week"
    _unrecorded_attributes = frozenset({"days"})

    def __init__(self, manager: Manager, device: DeviceInfo) -> None:
        super().__init__(manager, device, "listened_week")

    @property
    def native_value(self) -> float:
        return _minutes(sum(self._stats.per_day(self._today, 7).values()))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"days": {d: _minutes(s) for d, s in self._stats.per_day(self._today, 7).items()}}


class ListenedTotal(_Duration):
    """Everything since the statistics were introduced; never reset."""

    _attr_translation_key = "listened_total"
    _attr_suggested_unit_of_measurement = UnitOfTime.HOURS
    _attr_suggested_display_precision = 1
    _attr_icon = "mdi:trophy-outline"
    _unrecorded_attributes = frozenset({"categories"})

    def __init__(self, manager: Manager, device: DeviceInfo) -> None:
        super().__init__(manager, device, "listened_total")

    @property
    def native_value(self) -> float:
        return _minutes(self._stats.total["s"])

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        total = self._stats.total
        return {
            "since": total["since"],
            "starts": total["n"],
            "categories": {
                name: _minutes(secs)
                for key, secs in total["categories"].items()
                if (name := self._manager.category_name(key))
            },
        }


class CategoryToday(_Duration):
    _attr_icon = "mdi:shape-outline"

    def __init__(self, manager: Manager, device: DeviceInfo, category: str) -> None:
        super().__init__(manager, device, f"listen_category_{category}")
        self._category = category
        self._attr_name = self._label()

    def _label(self) -> str:
        return f"Hörzeit heute {self._manager.category_name(self._category) or 'Kategorie'}"

    @callback
    def _refresh(self) -> None:
        if not self._manager.category_name(self._category):
            return  # just deleted
        self._attr_name = self._label()
        super()._refresh()

    @property
    def native_value(self) -> float:
        return _minutes(self._stats.part("categories", self._category, self._today))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        limit = self._manager.category_limit(self._category)
        if not limit:
            return {}
        return {"limit": limit, "remaining": max(0, round(limit - self.native_value, 1))}


class RoomToday(_Duration):
    _attr_icon = "mdi:speaker"

    def __init__(self, manager: Manager, device: DeviceInfo, player: Any) -> None:
        super().__init__(manager, device, f"listen_room_{player.unique_id}")
        self._room = player.id
        room = player.name or player.original_name or player.entity_id.split(".", 1)[-1]
        self._attr_name = f"Hörzeit heute {room}"

    @property
    def native_value(self) -> float:
        return _minutes(self._stats.part("rooms", self._room, self._today))


class StartsToday(_StatsSensor):
    _attr_translation_key = "starts_today"
    _attr_icon = "mdi:play-circle-outline"
    _attr_state_class = SensorStateClass.TOTAL_INCREASING

    def __init__(self, manager: Manager, device: DeviceInfo) -> None:
        super().__init__(manager, device, "starts_today")

    @property
    def native_value(self) -> int:
        return self._stats.starts(self._today)


class LastPlayed(_StatsSensor):
    _attr_translation_key = "last_played"
    _attr_icon = "mdi:history"

    def __init__(self, manager: Manager, device: DeviceInfo) -> None:
        super().__init__(manager, device, "last_played")

    @property
    def native_value(self) -> str | None:
        last = self._stats.last
        return last["name"][:255] if last else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        last = self._stats.last
        if not last:
            return {}
        return {
            "category": self._manager.category_name(last["category"]),
            "room": self._room_name(last["room"]),
            "started": last["started"],
        }


class Favourite(_StatsSensor):
    _attr_translation_key = "favourite"
    _attr_icon = "mdi:heart"
    _unrecorded_attributes = frozenset({"top"})

    def __init__(self, manager: Manager, device: DeviceInfo) -> None:
        super().__init__(manager, device, "favourite")

    @property
    def native_value(self) -> str | None:
        top = self._stats.top(self._today, TOP_DAYS, 1)
        return top[0]["name"][:255] if top else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {
            "top": [
                {
                    "name": t["name"],
                    "category": self._manager.category_name(t["category"]),
                    "minutes": _minutes(t["seconds"]),
                    "starts": t["starts"],
                }
                for t in self._stats.top(self._today, TOP_DAYS)
            ]
        }

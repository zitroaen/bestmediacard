"""Event entity: started, limit reached, stopped (easy triggers for automations)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.event import EventEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN
from .manager import Manager


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    """Create the event entity."""
    async_add_entities([PlaybackEvent(hass.data[DOMAIN]["manager"], entry)])


class PlaybackEvent(EventEntity):
    """Last thing that happened in the kids player."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_translation_key = "playback"
    _attr_icon = "mdi:teddy-bear"
    _attr_event_types = ["started", "limit_reached", "stopped"]
    _attr_unique_id = f"{DOMAIN}_playback"

    def __init__(self, manager: Manager, entry: ConfigEntry) -> None:
        self._manager = manager
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)},
            name="Kinder-Player",
            manufacturer="Best Media Card",
            entry_type=DeviceEntryType.SERVICE,
        )

    async def async_added_to_hass(self) -> None:
        @callback
        def on_event(kind: str, data: dict[str, Any]) -> None:
            data = dict(data)
            data["media_player"] = data.pop("entity_id")  # "entity_id" would mean a group
            self._trigger_event(kind, data)
            self.async_write_ha_state()

        self.async_on_remove(self._manager.async_subscribe_events(on_event))

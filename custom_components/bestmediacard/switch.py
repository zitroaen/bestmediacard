"""Lock switches: temporarily lock the card for single rooms or for all of them.

One switch locks everything, plus one switch per Music Assistant player. On = locked:
the card can no longer start, pause, skip, change the volume or move music in that room.
Playback that is already running keeps going. The state survives restarts.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN, MA_DOMAIN
from .manager import Manager


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    """Create the global lock and one lock per Music Assistant player."""
    manager: Manager = hass.data[DOMAIN]["manager"]
    device = DeviceInfo(
        identifiers={(DOMAIN, entry.entry_id)},
        name="Kinder-Player",
        manufacturer="Best Media Card",
        entry_type=DeviceEntryType.SERVICE,
    )
    known: set[str] = set()

    def player_switches(entries: list[Any]) -> list[SwitchEntity]:
        new = []
        for ent in entries:
            if (
                ent is None
                or ent.domain != "media_player"
                or ent.platform != MA_DOMAIN
                or ent.id in known
            ):
                continue
            known.add(ent.id)
            new.append(PlayerLockSwitch(manager, device, ent))
        return new

    registry = er.async_get(hass)
    async_add_entities(
        [AllLockSwitch(manager, device), *player_switches(list(registry.entities.values()))]
    )

    @callback
    def on_registry(event: Event) -> None:
        # players added to Music Assistant later get their switch right away
        if event.data.get("action") != "create":
            return
        new = player_switches([registry.async_get(event.data.get("entity_id", ""))])
        if new:
            async_add_entities(new)

    entry.async_on_unload(
        hass.bus.async_listen(er.EVENT_ENTITY_REGISTRY_UPDATED, on_registry)
    )


class _LockSwitch(SwitchEntity):
    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, manager: Manager, device: DeviceInfo) -> None:
        self._manager = manager
        self._attr_device_info = device

    async def async_added_to_hass(self) -> None:
        @callback
        def changed(event: dict[str, Any]) -> None:
            if event.get("reason") == "locks":
                self.async_write_ha_state()

        self.async_on_remove(self._manager.async_subscribe(changed))

    @property
    def icon(self) -> str:
        return "mdi:lock" if self.is_on else "mdi:lock-open-variant-outline"


class AllLockSwitch(_LockSwitch):
    """Locks the card in every room."""

    _attr_translation_key = "lock_all"

    def __init__(self, manager: Manager, device: DeviceInfo) -> None:
        super().__init__(manager, device)
        self._attr_unique_id = f"{DOMAIN}_lock_all"

    @property
    def is_on(self) -> bool:
        return bool(self._manager.locks["all"])

    async def async_turn_on(self, **kwargs: Any) -> None:
        self._manager.async_set_lock(None, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        self._manager.async_set_lock(None, False)


class PlayerLockSwitch(_LockSwitch):
    """Locks the card for one room (Music Assistant player)."""

    def __init__(self, manager: Manager, device: DeviceInfo, player: Any) -> None:
        super().__init__(manager, device)
        self._key = player.id
        self._player_entity = player.entity_id
        room = player.name or player.original_name or player.entity_id.split(".", 1)[-1]
        self._attr_name = f"Sperre {room}"
        self._attr_unique_id = f"{DOMAIN}_lock_{player.unique_id}"

    @property
    def is_on(self) -> bool:
        return bool(self._manager.locks["players"].get(self._key))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        # follow renames of the player's entity id (registry lookup by its stable id)
        ent = er.async_get(self.hass).async_get(self._key)
        return {"media_player": ent.entity_id if ent else self._player_entity}

    async def async_turn_on(self, **kwargs: Any) -> None:
        self._manager.async_set_lock(self._key, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        self._manager.async_set_lock(self._key, False)

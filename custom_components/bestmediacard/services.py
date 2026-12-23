"""Actions for automations and scripts."""

from __future__ import annotations

import voluptuous as vol

from homeassistant.core import HomeAssistant, ServiceCall, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv

from .const import DOMAIN
from .manager import Manager

PLAY_SCHEMA = vol.Schema(
    {
        vol.Required("entity_id"): cv.entity_id,
        vol.Required("content"): cv.string,
        vol.Optional("shuffle", default=False): cv.boolean,
        vol.Optional("max_volume", default=100): vol.All(vol.Coerce(int), vol.Range(min=0, max=100)),
        vol.Optional("ignore_locks", default=False): cv.boolean,
    }
)
EXTEND_SCHEMA = vol.Schema(
    {
        vol.Required("minutes"): vol.All(vol.Coerce(int), vol.Range(min=1, max=600)),
        vol.Optional("content"): cv.string,
        vol.Optional("category"): cv.string,
    }
)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the actions."""

    def manager() -> Manager:
        found = hass.data.get(DOMAIN, {}).get("manager")
        if found is None:
            raise HomeAssistantError("Best Media Card ist nicht eingerichtet")
        return found

    async def play(call: ServiceCall) -> None:
        await manager().async_play_content(
            call.data["entity_id"],
            call.data["content"],
            call.data["max_volume"] / 100,
            call.data["shuffle"],
            call.data["ignore_locks"],
        )

    async def extend(call: ServiceCall) -> None:
        manager().async_extend_limit(
            call.data["minutes"] * 60, call.data.get("content"), call.data.get("category")
        )

    hass.services.async_register(DOMAIN, "play", play, schema=PLAY_SCHEMA)
    hass.services.async_register(DOMAIN, "extend_limit", extend, schema=EXTEND_SCHEMA)

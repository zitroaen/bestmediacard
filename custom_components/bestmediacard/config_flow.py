"""Config flow for Best Media Card."""

from __future__ import annotations

from typing import Any

from homeassistant import config_entries

from .const import DOMAIN, MA_DOMAIN


class BestMediaCardConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Single-step config flow."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.ConfigFlowResult:
        """Create the (single) entry."""
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()

        if not self.hass.config_entries.async_entries(MA_DOMAIN):
            return self.async_abort(reason="no_music_assistant")

        if user_input is not None:
            return self.async_create_entry(title="Best Media Card", data={})

        return self.async_show_form(step_id="user")

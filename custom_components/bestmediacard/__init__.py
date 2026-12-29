"""Best Media Card – a kid friendly Sonos/Music Assistant player for Home Assistant."""

from __future__ import annotations

import inspect
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from . import services, websocket
from .const import (
    CARD_URL,
    DOMAIN,
    PANEL_ICON,
    PANEL_PATH,
    PANEL_TITLE,
    PANEL_URL,
    STATIC_URL,
    VERSION,
)
from .image import ImageProxyView
from .local import LocalPlayerView
from .manager import Manager

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS = [Platform.EVENT, Platform.SENSOR, Platform.SWITCH]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register static files, the card, the image proxy and websocket API."""
    hass.data.setdefault(DOMAIN, {})
    frontend_dir = Path(__file__).parent / "frontend"
    await hass.http.async_register_static_paths(
        [StaticPathConfig(STATIC_URL, str(frontend_dir), cache_headers=True)]
    )
    frontend.add_extra_js_url(hass, f"{CARD_URL}?v={VERSION}")
    hass.http.register_view(ImageProxyView())
    hass.http.register_view(LocalPlayerView())
    websocket.async_register(hass)
    services.async_register(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up the manager and the parent panel."""
    manager = Manager(hass)
    await manager.async_load()
    manager.async_start()
    hass.data[DOMAIN]["manager"] = manager

    # Since 2026.8 Home Assistant pads custom panels around notch and home indicator. Ours fills the
    # whole screen and keeps that distance itself; both together would push it off the screen.
    extra = {}
    if "handle_safe_area" in inspect.signature(panel_custom.async_register_panel).parameters:
        extra["handle_safe_area"] = True

    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_PATH,
        webcomponent_name="bestmediacard-panel",
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        module_url=f"{PANEL_URL}?v={VERSION}",
        require_admin=True,
        config={},
        **extra,
    )
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload the integration."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    frontend.async_remove_panel(hass, PANEL_PATH)
    manager: Manager | None = hass.data[DOMAIN].pop("manager", None)
    if manager:
        manager.async_stop()
    return True

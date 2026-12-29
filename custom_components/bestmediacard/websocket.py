"""Websocket API used by the card and the parent panel."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError

from . import local
from .const import DOMAIN
from .manager import Manager


def _manager(hass: HomeAssistant) -> Manager:
    manager = hass.data.get(DOMAIN, {}).get("manager")
    if manager is None:
        raise HomeAssistantError("Best Media Card ist nicht eingerichtet")
    return manager


async def _run(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    func: Callable[[Manager], Awaitable[Any]],
) -> None:
    try:
        result = await func(_manager(hass))
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "bestmediacard_error", str(err))
        return
    connection.send_result(msg["id"], result)


# --------------------------------------------------------------------------- #
# Card (any authenticated user, e.g. a non-admin user for the kids' iPad)
# --------------------------------------------------------------------------- #


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/browse",
        vol.Optional("folder_id"): vol.Any(None, str),
    }
)
@websocket_api.async_response
async def ws_browse(hass, connection, msg) -> None:
    await _run(
        hass,
        connection,
        msg,
        lambda m: m.browse(msg.get("folder_id"), connection.refresh_token_id),
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/play",
        vol.Required("entity_id"): str,
        vol.Required("ref"): str,
        vol.Optional("max_volume", default=0.3): vol.All(
            vol.Coerce(float), vol.Range(min=0, max=1)
        ),
    }
)
@websocket_api.async_response
async def ws_play(hass, connection, msg) -> None:
    await _run(hass, connection, msg, lambda m: m.play(msg["entity_id"], msg["ref"], msg["max_volume"]))


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/control",
        vol.Required("entity_id"): str,
        vol.Required("action"): vol.In(
            ["play_pause", "play", "pause", "next", "previous", "stop"]
        ),
        vol.Optional("max_volume", default=0.3): vol.All(
            vol.Coerce(float), vol.Range(min=0, max=1)
        ),
    }
)
@websocket_api.async_response
async def ws_control(hass, connection, msg) -> None:
    await _run(
        hass, connection, msg, lambda m: m.control(msg["entity_id"], msg["action"], msg["max_volume"])
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/volume",
        vol.Required("entity_id"): str,
        vol.Required("direction"): vol.In(["up", "down"]),
        vol.Optional("max_volume", default=0.3): vol.All(
            vol.Coerce(float), vol.Range(min=0, max=1)
        ),
        vol.Optional("step", default=0.05): vol.All(
            vol.Coerce(float), vol.Range(min=0.01, max=0.5)
        ),
    }
)
@websocket_api.async_response
async def ws_volume(hass, connection, msg) -> None:
    await _run(
        hass, connection, msg, lambda m: m.volume(
            msg["entity_id"], msg["direction"], msg["max_volume"], msg["step"]
        ),
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/transfer",
        vol.Required("source"): str,
        vol.Required("target"): str,
        vol.Optional("max_volume", default=0.3): vol.All(
            vol.Coerce(float), vol.Range(min=0, max=1)
        ),
    }
)
@websocket_api.async_response
async def ws_transfer(hass, connection, msg) -> None:
    await _run(
        hass,
        connection,
        msg,
        lambda m: m.transfer(msg["source"], msg["target"], msg["max_volume"]),
    )


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/chapters", vol.Required("entity_id"): str}
)
@websocket_api.async_response
async def ws_chapters(hass, connection, msg) -> None:
    await _run(
        hass,
        connection,
        msg,
        lambda m: m.chapters(msg["entity_id"], connection.refresh_token_id),
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/jump",
        vol.Required("entity_id"): str,
        vol.Required("index"): vol.All(vol.Coerce(int), vol.Range(min=0)),
        vol.Optional("max_volume", default=0.3): vol.All(
            vol.Coerce(float), vol.Range(min=0, max=1)
        ),
    }
)
@websocket_api.async_response
async def ws_jump(hass, connection, msg) -> None:
    await _run(
        hass,
        connection,
        msg,
        lambda m: m.jump(msg["entity_id"], msg["index"], msg["max_volume"]),
    )


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/locks", vol.Required("entity_ids"): [str]}
)
@websocket_api.async_response
async def ws_locks(hass, connection, msg) -> None:
    """Which of the card's players are locked right now (lock switches)."""

    async def get(m: Manager) -> dict[str, Any]:
        return m.locks_for(msg["entity_ids"])

    await _run(hass, connection, msg, get)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/time_left",
        vol.Required("entity_id"): str,
        vol.Optional("refs", default=list): [str],
    }
)
@websocket_api.async_response
async def ws_time_left(hass, connection, msg) -> None:
    """Time left today for the running item, the categories and the visible tiles."""

    async def get(m: Manager) -> dict[str, Any]:
        return m.time_left(msg["entity_id"], msg["refs"])

    await _run(hass, connection, msg, get)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/playback",
        vol.Required("entity_id"): str,
        vol.Optional("shuffle"): bool,
    }
)
@websocket_api.async_response
async def ws_playback(hass, connection, msg) -> None:
    """Running tile and shuffle button; with "shuffle" the button is switched."""

    async def run(m: Manager) -> dict[str, Any]:
        if "shuffle" in msg:
            await m.async_set_shuffle(msg["entity_id"], msg["shuffle"])
        return m.playback(msg["entity_id"])

    await _run(hass, connection, msg, run)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
def ws_subscribe(hass, connection, msg) -> None:
    """Push a message whenever the configuration or the content of sources changes."""
    try:
        manager = _manager(hass)
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "bestmediacard_error", str(err))
        return

    @callback
    def forward(event: dict[str, Any]) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], event))

    connection.subscriptions[msg["id"]] = manager.async_subscribe(forward)
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/local/url",
        vol.Required("client_id"): vol.All(str, vol.Length(min=8, max=100)),
    }
)
@websocket_api.async_response
async def ws_local_url(hass, connection, msg) -> None:
    """Signed address for the audio connection of this device."""

    async def get(m: Manager) -> dict[str, Any]:
        return {"path": local.signed_path(hass, connection.refresh_token_id, msg["client_id"])}

    await _run(hass, connection, msg, get)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/local/register",
        vol.Required("client_id"): vol.All(str, vol.Length(min=8, max=100)),
        vol.Required("pairing_token"): vol.All(str, vol.Length(max=500)),
    }
)
@websocket_api.async_response
async def ws_local_register(hass, connection, msg) -> None:
    """Make the connected device a player in Home Assistant."""

    async def run(m: Manager) -> dict[str, Any]:
        entity_id = await local.register(hass, m.get_mass(), msg["client_id"], msg["pairing_token"])
        return {"entity_id": entity_id}

    await _run(hass, connection, msg, run)


# --------------------------------------------------------------------------- #
# Parent panel (admin only)
# --------------------------------------------------------------------------- #


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/config/get"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_config_get(hass, connection, msg) -> None:
    async def get(m: Manager) -> dict[str, Any]:
        return {"config": m.export_config(), "usage": m.usage_today(), "locked": sorted(m.locks["categories"])}

    await _run(hass, connection, msg, get)


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/config/save", vol.Required("config"): dict}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_config_save(hass, connection, msg) -> None:
    await _run(hass, connection, msg, lambda m: m.async_save_config(msg["config"]))


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/search", vol.Required("query"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_search(hass, connection, msg) -> None:
    await _run(
        hass,
        connection,
        msg,
        lambda m: m.search(msg["query"], connection.refresh_token_id),
    )


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/preview", vol.Required("source"): dict}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_preview(hass, connection, msg) -> None:
    await _run(
        hass,
        connection,
        msg,
        lambda m: m.preview(msg["source"], connection.refresh_token_id),
    )


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/covers"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_covers(hass, connection, msg) -> None:
    await _run(hass, connection, msg, lambda m: m.covers(connection.refresh_token_id))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/refresh"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_refresh(hass, connection, msg) -> None:
    async def run(m: Manager) -> dict[str, Any]:
        changed = await m.async_refresh_sources()
        m._notify("refresh")  # noqa: SLF001 - reload cards even if nothing changed
        return {"changed": changed}

    await _run(hass, connection, msg, run)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register all websocket commands."""
    for handler in (
        ws_browse,
        ws_play,
        ws_control,
        ws_volume,
        ws_transfer,
        ws_chapters,
        ws_jump,
        ws_locks,
        ws_time_left,
        ws_playback,
        ws_local_url,
        ws_local_register,
        ws_subscribe,
        ws_refresh,
        ws_config_get,
        ws_config_save,
        ws_search,
        ws_preview,
        ws_covers,
    ):
        websocket_api.async_register_command(hass, handler)

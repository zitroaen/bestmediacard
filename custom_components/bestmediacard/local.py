"""Play on the phone or tablet that shows the card ("this device"), also away from home.

The browser becomes a player of Music Assistant (Sendspin protocol). Away from home it only reaches
Home Assistant, so this view forwards its connection to the web server of Music Assistant. Queue,
limits, locks, statistics and resume work like for every other room.
"""

from __future__ import annotations

import asyncio
import json
import logging
import time
from datetime import timedelta
from typing import Any
from urllib.parse import urlencode

from aiohttp import ClientError, ClientWebSocketResponse, ClientWSTimeout, WSMsgType, web

from homeassistant.components.http import HomeAssistantView
from homeassistant.components.http.auth import async_sign_path
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.aiohttp_client import async_get_clientsession

try:
    from homeassistant.helpers.http import KEY_HASS
except ImportError:  # pragma: no cover
    KEY_HASS = "hass"  # type: ignore[assignment]

from .const import DOMAIN, LOCAL_URL, MA_DOMAIN

_LOGGER = logging.getLogger(__name__)

# only used once, right after the card asked for it
_SIGNED_FOR = timedelta(seconds=60)
_CONNECT_TIMEOUT = 10
_ENTITY_TIMEOUT = 15
_EXPOSE = "expose_player_to_ha"
# a device without a network still plays what it has loaded (up to 30 s); pause only after that
_PAUSE_AFTER = 25
_LEFT = (1000, 1001, 1005)  # page closed or player switched off on purpose


def _ma_entry(hass: HomeAssistant) -> ConfigEntry:
    for entry in hass.config_entries.async_entries(MA_DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            return entry
    raise HomeAssistantError("Music Assistant ist nicht verfügbar")


def signed_path(hass: HomeAssistant, refresh_token_id: str | None, client_id: str) -> str:
    """Address for one connection; a browser cannot send a login header with a WebSocket."""
    _ma_entry(hass)
    return async_sign_path(
        hass,
        f"{LOCAL_URL}?{urlencode({'client': client_id})}",
        _SIGNED_FOR,
        refresh_token_id=refresh_token_id,
    )


async def register(hass: HomeAssistant, mass: Any, client_id: str, pairing_token: str) -> str:
    """Pair the connected browser with Music Assistant and return its media_player entity."""
    try:
        await mass.send_command("sendspin/pair_web_player", pairing_token=pairing_token)
    except Exception as err:  # noqa: BLE001 - never log the token
        _LOGGER.warning("Music Assistant refused this device as a player: %s", err)
        raise HomeAssistantError(
            "Music Assistant hat dieses Gerät nicht als Player angenommen (nötig ist Version 2.11 oder neuer)"
        ) from err

    end = time.monotonic() + _ENTITY_TIMEOUT
    asked = False
    while time.monotonic() < end:
        player = mass.players.get(client_id)
        if player is not None and not asked and not player.expose_to_ha:
            # players in a browser are not passed on to Home Assistant by default
            asked = True
            try:
                await mass.config.save_player_config(client_id, {_EXPOSE: True})
            except Exception as err:  # noqa: BLE001
                raise HomeAssistantError(f"Player ließ sich nicht freigeben: {err}") from err
        entity_id = _entity(hass, client_id)
        if entity_id:
            state = hass.states.get(entity_id)
            if state is not None and state.state != "unavailable":
                return entity_id
        await asyncio.sleep(0.2)
    raise HomeAssistantError("Dieses Gerät ist in Home Assistant nicht als Player aufgetaucht")


def _entity(hass: HomeAssistant, player_id: str) -> str | None:
    devices = dr.async_get(hass)
    if hasattr(devices, "async_get_device_by_identifier"):  # Home Assistant 2026.x
        device = devices.async_get_device_by_identifier(
            (MA_DOMAIN, player_id), _ma_entry(hass).entry_id
        )
    else:
        device = devices.async_get_device(identifiers={(MA_DOMAIN, player_id)})
    if device is None:
        return None
    for ent in er.async_entries_for_device(er.async_get(hass), device.id):
        if ent.domain == "media_player" and ent.platform == MA_DOMAIN:
            return ent.entity_id
    return None


class LocalPlayerView(HomeAssistantView):
    """Forward the audio connection of a browser to Music Assistant."""

    url = LOCAL_URL
    name = f"api:{DOMAIN}:local"
    requires_auth = True

    def __init__(self) -> None:
        self._current: dict[str, object] = {}  # device -> its newest connection

    async def get(self, request: web.Request) -> web.StreamResponse:
        hass: HomeAssistant = request.app[KEY_HASS]
        try:
            entry = _ma_entry(hass)
        except HomeAssistantError:
            return web.Response(status=503)

        try:
            upstream = await self._connect(hass, entry)
        except (ClientError, TimeoutError, OSError, ValueError) as err:
            _LOGGER.warning("No audio connection to Music Assistant: %s", err)
            return web.Response(status=502)

        device = request.query.get("client", "")
        me = self._current[device] = object()
        # audio is compressed and encrypted already
        client = web.WebSocketResponse(heartbeat=10, compress=False)
        try:
            await client.prepare(request)
            await self._forward(client, upstream)
        finally:
            await upstream.close()
            hass.async_create_background_task(
                self._pause_later(hass, device, me, 0 if client.close_code in _LEFT else _PAUSE_AFTER),
                f"{__name__}.pause",
            )
        return client

    async def _pause_later(self, hass: HomeAssistant, device: str, me: object, delay: float) -> None:
        """Without this Music Assistant plays on unheard, and a story continues too far ahead."""
        await asyncio.sleep(delay)
        if self._current.get(device) is not me:
            return  # connected again
        self._current.pop(device)
        try:
            queues = _ma_entry(hass).runtime_data.mass.player_queues
            queue = queues.get(device)
            if queue is not None and getattr(queue.state, "value", queue.state) == "playing":
                await queues.pause(device)
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug("Could not pause %s: %s", device, err)

    @staticmethod
    async def _connect(hass: HomeAssistant, entry: ConfigEntry) -> ClientWebSocketResponse:
        url = f"{str(entry.data['url']).rstrip('/').removesuffix('/ws')}/sendspin"
        # like the Music Assistant integration: the server often has its own certificate
        session = async_get_clientsession(hass, verify_ssl=False)
        async with asyncio.timeout(_CONNECT_TIMEOUT):
            upstream = await session.ws_connect(
                url, max_msg_size=0, timeout=ClientWSTimeout(ws_close=5), heartbeat=25
            )
            try:
                await upstream.send_json({"type": "auth", "token": entry.data.get("token") or ""})
                answer = await upstream.receive()
                if answer.type is not WSMsgType.TEXT or json.loads(answer.data).get("type") != "auth_ok":
                    raise ValueError("login refused")
            except BaseException:
                await upstream.close()
                raise
        return upstream

    @staticmethod
    async def _forward(client: web.WebSocketResponse, upstream: ClientWebSocketResponse) -> None:
        async def pump(source: Any, target: Any) -> None:
            try:
                async for msg in source:
                    if msg.type is WSMsgType.BINARY:
                        await target.send_bytes(msg.data)
                    elif msg.type is WSMsgType.TEXT:
                        await target.send_str(msg.data)
                    else:
                        break
            except (ConnectionError, ClientError):
                pass  # tunnel, lift, screen off: the card connects again

        tasks = [
            asyncio.create_task(pump(client, upstream)),
            asyncio.create_task(pump(upstream, client)),
        ]
        try:
            await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        finally:
            for task in tasks:
                task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
            await client.close()


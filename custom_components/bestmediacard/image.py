"""Image proxy so covers load over HA (no mixed content, works remotely).

Efficiency:
- URLs are stable for days (see Manager.image_url) and answered with a long
  Cache-Control, so devices keep covers in their own cache and do not ask again.
- A small in-memory cache (limited by size) serves several devices without asking
  Music Assistant again; identical requests that arrive at the same time share one fetch.
"""

from __future__ import annotations

import asyncio
from collections import OrderedDict

from aiohttp import ClientError, ClientTimeout, web

from homeassistant.components.http import HomeAssistantView
from homeassistant.helpers.aiohttp_client import async_get_clientsession

try:
    from homeassistant.helpers.http import KEY_HASS
except ImportError:  # pragma: no cover
    KEY_HASS = "hass"  # type: ignore[assignment]

from .const import DOMAIN, IMAGE_URL

_MAX_BYTES = 24 * 1024 * 1024  # in-memory cover cache in Home Assistant
_TIMEOUT = ClientTimeout(total=15)
# the key is a hash of the source URL, so the content behind a URL never changes
_CACHE_HEADERS = {"Cache-Control": "private, max-age=604800, immutable"}


class ImageProxyView(HomeAssistantView):
    """Serve images registered by the manager (URLs are signed)."""

    url = IMAGE_URL + "/{key}"
    name = f"api:{DOMAIN}:image"
    requires_auth = True

    def __init__(self) -> None:
        self._cache: OrderedDict[str, tuple[bytes, str]] = OrderedDict()
        self._bytes = 0
        self._inflight: dict[str, asyncio.Future] = {}

    async def get(self, request: web.Request, key: str) -> web.Response:
        hass = request.app[KEY_HASS]
        manager = hass.data.get(DOMAIN, {}).get("manager")
        if manager is None or key not in manager.images:
            return web.Response(status=404)

        hit = self._cache.get(key)
        if hit is not None:
            self._cache.move_to_end(key)
        else:
            future = self._inflight.get(key)
            if future is None:
                # first request for this cover: fetch it once, others wait for the result
                future = hass.loop.create_future()
                self._inflight[key] = future
                try:
                    result = await self._fetch(hass, manager.images[key])
                except Exception:  # noqa: BLE001
                    result = None
                finally:
                    self._inflight.pop(key, None)
                future.set_result(result)
                if result is not None:
                    self._store(key, result)
            hit = await asyncio.shield(future)
            if hit is None:
                return web.Response(status=502)

        body, ctype = hit
        return web.Response(body=body, content_type=ctype, headers=_CACHE_HEADERS)

    @staticmethod
    async def _fetch(hass, url: str) -> tuple[bytes, str] | None:
        session = async_get_clientsession(hass)
        try:
            async with session.get(url, timeout=_TIMEOUT) as resp:
                if resp.status != 200:
                    return None
                body = await resp.read()
                ctype = resp.headers.get("Content-Type", "image/jpeg").split(";")[0]
        except (ClientError, TimeoutError):
            return None
        return body, ctype

    def _store(self, key: str, entry: tuple[bytes, str]) -> None:
        if key in self._cache:
            return
        size = len(entry[0])
        if size > _MAX_BYTES // 8:
            return  # unusually large image: serve it, but do not keep it
        self._cache[key] = entry
        self._bytes += size
        while self._bytes > _MAX_BYTES and self._cache:
            _, (old, _) = self._cache.popitem(last=False)
            self._bytes -= len(old)

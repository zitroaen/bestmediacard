"""Image proxy so covers load over HA (no mixed content, works remotely)."""

from __future__ import annotations

from collections import OrderedDict

from aiohttp import ClientError, web

from homeassistant.components.http import HomeAssistantView
from homeassistant.helpers.aiohttp_client import async_get_clientsession

try:
    from homeassistant.helpers.http import KEY_HASS
except ImportError:  # pragma: no cover
    KEY_HASS = "hass"  # type: ignore[assignment]

from .const import DOMAIN, IMAGE_URL

_MAX_CACHE = 300


class ImageProxyView(HomeAssistantView):
    """Serve images registered by the manager (URLs are signed)."""

    url = IMAGE_URL + "/{key}"
    name = f"api:{DOMAIN}:image"
    requires_auth = True

    def __init__(self) -> None:
        self._cache: OrderedDict[str, tuple[bytes, str]] = OrderedDict()

    async def get(self, request: web.Request, key: str) -> web.Response:
        hass = request.app[KEY_HASS]
        manager = hass.data.get(DOMAIN, {}).get("manager")
        if manager is None or key not in manager.images:
            return web.Response(status=404)

        if key in self._cache:
            self._cache.move_to_end(key)
            body, ctype = self._cache[key]
        else:
            session = async_get_clientsession(hass)
            try:
                async with session.get(manager.images[key], timeout=15) as resp:
                    if resp.status != 200:
                        return web.Response(status=502)
                    body = await resp.read()
                    ctype = resp.headers.get("Content-Type", "image/jpeg")
            except (ClientError, TimeoutError):
                return web.Response(status=502)
            self._cache[key] = (body, ctype)
            while len(self._cache) > _MAX_CACHE:
                self._cache.popitem(last=False)

        return web.Response(
            body=body,
            content_type=ctype.split(";")[0],
            headers={"Cache-Control": "private, max-age=86400"},
        )

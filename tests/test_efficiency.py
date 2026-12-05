"""Efficiency checks with stubbed Home Assistant (run: python tests/test_efficiency.py)."""
import asyncio
import pathlib
import runpy
import sys
from unittest.mock import MagicMock

ROOT = pathlib.Path(__file__).parents[1]
sys.argv = ["check_import", str(ROOT / "custom_components")]
runpy.run_path(str(ROOT / "scripts/check_import.py"))

import bestmediacard.image as image  # noqa: E402
import bestmediacard.manager as manager_mod  # noqa: E402


def test_signed_image_urls_are_stable():
    """Same cover -> same URL across browses, so devices can use their own cache."""
    signer = MagicMock(side_effect=lambda hass, path, exp, refresh_token_id=None: f"{path}?authSig={signer.call_count}")
    manager_mod.async_sign_path = signer
    m = manager_mod.Manager.__new__(manager_mod.Manager)
    m.hass, m.images, m._signed = MagicMock(), {}, {}
    first = m.image_url("http://ma/imageproxy?path=a", "token")
    again = m.image_url("http://ma/imageproxy?path=a", "token")
    other = m.image_url("http://ma/imageproxy?path=b", "token")
    assert first == again and first != other and signer.call_count == 2


def test_image_proxy_fetches_once_and_limits_memory():
    async def run():
        view = image.ImageProxyView()
        calls = 0

        async def fake_fetch(hass, url):
            nonlocal calls
            calls += 1
            await asyncio.sleep(0.02)
            return (b"x" * 1000, "image/jpeg")

        view._fetch = fake_fetch
        hass = MagicMock()
        hass.loop = asyncio.get_running_loop()
        mgr = MagicMock()
        mgr.images = {"k1": "http://a", "k2": "http://b"}
        hass.data = {"bestmediacard": {"manager": mgr}}
        req = MagicMock()
        req.app = {image.KEY_HASS: hass}
        await asyncio.gather(*(view.get(req, "k1") for _ in range(6)))
        assert calls == 1, calls  # parallel requests share one fetch
        await view.get(req, "k1")
        assert calls == 1  # served from memory
        await view.get(req, "k2")
        assert calls == 2
        image._MAX_BYTES = 2050
        view._store("k3", (b"y" * 100, "image/png"))
        assert view._bytes <= 2050 and "k1" not in view._cache

    asyncio.run(run())


if __name__ == "__main__":
    test_signed_image_urls_are_stable()
    test_image_proxy_fetches_once_and_limits_memory()
    print("efficiency tests ok")

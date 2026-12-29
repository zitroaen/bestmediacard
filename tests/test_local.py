"""This device as a player: pause after a lost connection, no autoplay (run: python tests/test_local.py)."""
import asyncio
import pathlib
import runpy
import sys
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

ROOT = pathlib.Path(__file__).parents[1]
sys.argv = ["check_import", str(ROOT / "custom_components")]
runpy.run_path(str(ROOT / "scripts/check_import.py"))

import bestmediacard.local as local  # noqa: E402
import bestmediacard.manager as manager_mod  # noqa: E402


def make(state="playing"):
    queues = SimpleNamespace(get=lambda _id: SimpleNamespace(state=state), pause=AsyncMock())
    mass = SimpleNamespace(player_queues=queues)
    local._ma_entry = lambda hass: SimpleNamespace(runtime_data=SimpleNamespace(mass=mass))
    return local.LocalPlayerView(), queues


def test_pause_after_lost_connection():
    view, queues = make()
    me = view._current["phone"] = object()
    asyncio.run(view._pause_later(None, "phone", me, 0))
    queues.pause.assert_awaited_once_with("phone")
    assert not view._current


def test_reconnected_in_time():
    view, queues = make()
    old = object()
    view._current["phone"] = object()  # newer connection
    asyncio.run(view._pause_later(None, "phone", old, 0))
    queues.pause.assert_not_awaited()
    assert "phone" in view._current


def test_nothing_playing():
    view, queues = make("paused")
    me = view._current["phone"] = object()
    asyncio.run(view._pause_later(None, "phone", me, 0))
    queues.pause.assert_not_awaited()


def test_autoplay_is_switched_off():
    for field in ("autoplay_enabled", "dont_stop_the_music_enabled"):  # Music Assistant 2.11 / before
        m = manager_mod.Manager.__new__(manager_mod.Manager)
        m.config = {"settings": {}}
        m.tracker = MagicMock()
        m.tracker.had_autoplay.return_value = False
        queues = SimpleNamespace(
            get=lambda _id, f=field: SimpleNamespace(**{f: True}), dont_stop_the_music=AsyncMock()
        )
        m.get_mass = lambda q=queues: SimpleNamespace(player_queues=q)
        assert asyncio.run(m._stop_autoplay("media_player.x", "q")) is True
        queues.dont_stop_the_music.assert_awaited_once_with("q", False)


if __name__ == "__main__":
    test_pause_after_lost_connection()
    test_reconnected_in_time()
    test_nothing_playing()
    test_autoplay_is_switched_off()
    print("local tests ok")

"""Lock switches: locked rooms cannot be controlled (run: python tests/test_locks.py)."""
import asyncio
import pathlib
import runpy
import sys
from types import SimpleNamespace
from unittest.mock import MagicMock

ROOT = pathlib.Path(__file__).parents[1]
sys.argv = ["check_import", str(ROOT / "custom_components")]
runpy.run_path(str(ROOT / "scripts/check_import.py"))

import bestmediacard.manager as manager_mod  # noqa: E402
from homeassistant.exceptions import HomeAssistantError  # noqa: E402

REG = {
    "media_player.kinderzimmer": SimpleNamespace(id="reg-kinder"),
    "media_player.wohnzimmer": SimpleNamespace(id="reg-wohn"),
}


def make_manager():
    manager_mod.er.async_get = lambda hass: SimpleNamespace(async_get=REG.get)
    m = manager_mod.Manager.__new__(manager_mod.Manager)
    m.hass = MagicMock()
    m.hass.states.get.return_value = None
    m.locks = {"all": False, "players": {}}
    m._locks_store = MagicMock()
    m._listeners = set()
    m._last_play = {}
    return m


def expect_locked(coro):
    try:
        asyncio.run(coro)
    except HomeAssistantError as err:
        assert "gesperrt" in str(err)
        return
    raise AssertionError("not locked")


def test_room_lock():
    m = make_manager()
    events = []
    m.async_subscribe(events.append)
    m.async_set_lock("reg-wohn", True)
    assert events == [{"reason": "locks"}]
    assert m.is_locked("media_player.wohnzimmer")
    assert not m.is_locked("media_player.kinderzimmer")
    assert m.locks_for(list(REG)) == {
        "all": False,
        "players": {"media_player.kinderzimmer": False, "media_player.wohnzimmer": True},
    }
    expect_locked(m.play("media_player.wohnzimmer", "x", 0.3))
    expect_locked(m.control("media_player.wohnzimmer", "next", 0.3))
    expect_locked(m.volume("media_player.wohnzimmer", "up", 0.3, 0.05))
    expect_locked(m.jump("media_player.wohnzimmer", 1, 0.3))
    # music must not be pulled out of the locked living room, nor pushed into it
    expect_locked(m.transfer("media_player.wohnzimmer", "media_player.kinderzimmer", 0.3))
    expect_locked(m.transfer("media_player.kinderzimmer", "media_player.wohnzimmer", 0.3))
    m.async_set_lock("reg-wohn", True)  # unchanged: no event, no save
    assert len(events) == 1
    m.async_set_lock("reg-wohn", False)
    assert not m.is_locked("media_player.wohnzimmer") and m.locks["players"] == {}


def test_lock_all():
    m = make_manager()
    m.async_set_lock(None, True)
    assert all(m.is_locked(e) for e in REG)
    expect_locked(m.play("media_player.kinderzimmer", "x", 0.3))
    m.async_set_lock(None, False)
    assert not any(m.is_locked(e) for e in REG)


if __name__ == "__main__":
    test_room_lock()
    test_lock_all()
    print("lock tests ok")

"""Statistics and categories (run: python tests/test_stats.py)."""
import pathlib
import runpy
import sys
from datetime import date, datetime, timedelta
from types import SimpleNamespace
from unittest.mock import MagicMock

ROOT = pathlib.Path(__file__).parents[1]
sys.argv = ["check_import", str(ROOT / "custom_components")]
runpy.run_path(str(ROOT / "scripts/check_import.py"))

import bestmediacard.manager as manager_mod  # noqa: E402
import bestmediacard.tracker as tracker_mod  # noqa: E402
from bestmediacard.stats import DAYS_KEPT, Stats  # noqa: E402

TODAY = date(2026, 12, 23)


def test_day_buckets_and_ranking():
    s = Stats()
    s.add_start(TODAY, "a", "Bibi", "hoer", "kinder")
    s.add_time(TODAY, "a", "hoer", "kinder", 600)
    s.add_start(TODAY - timedelta(days=1), "b", "Lied", "", "wohn")
    s.add_time(TODAY - timedelta(days=1), "b", "", "wohn", 900)
    assert s.seconds(TODAY) == 600 and s.starts(TODAY) == 1
    assert s.part("categories", "hoer", TODAY) == 600
    assert s.part("rooms", "wohn", TODAY) == 0
    week = s.per_day(TODAY, 7)
    assert len(week) == 7 and sum(week.values()) == 1500 and list(week)[-1] == "2026-12-23"
    assert [t["name"] for t in s.top(TODAY)] == ["Lied", "Bibi"]
    assert s.rooms() == {"kinder", "wohn"}


def test_prune():
    s = Stats()
    s.add_start(TODAY - timedelta(days=DAYS_KEPT), "old", "Alt", "", "r")
    s.add_start(TODAY, "new", "Neu", "", "r")
    s.prune(TODAY)
    assert list(s.days) == ["2026-12-23"] and list(s.titles) == ["new"]


class World:
    """One player, a fake clock and a fake Music Assistant queue."""

    def __init__(self):
        self.mono, self.now, self.state, self.uri = 0.0, datetime(2026, 12, 23, 18, 0), "playing", "t1"
        tracker_mod.time = SimpleNamespace(monotonic=lambda: self.mono)
        tracker_mod.dt_util = SimpleNamespace(now=lambda: self.now, as_local=lambda d: d)
        manager = MagicMock()
        manager.lock_key = lambda e: f"reg-{e}"
        manager.limit_left = lambda ref: self.limit and self.limit - self.t.stats.seconds(self.now.date())
        manager.limit_end = lambda uri: self.mode
        manager.limit_extra = 600
        self.limit, self.manager, self.mode = None, manager, "now"
        manager.get_mass().player_queues.get = lambda q: SimpleNamespace(
            current_item=SimpleNamespace(uri=self.uri, media_item=None)
        )
        hass = MagicMock()
        hass.states.get = lambda e: SimpleNamespace(state=self.state)
        self.t = tracker_mod.ListeningTracker(hass, manager)
        self.t._read_queue = MagicMock()

    def start(self):
        self.t.async_started("p", "q", "album", "Album", "hoer")
        self.t._active["p"].uris = ["t1", "t2"]

    def wait(self, seconds):
        self.mono += seconds
        self.now += timedelta(seconds=seconds)


def test_only_playing_time_counts():
    w = World()
    w.start()
    w.wait(60)
    w.state = "paused"
    w.t._update("p")
    w.wait(500)  # paused
    w.state, w.uri = "playing", "t2"
    w.t._update("p")
    w.wait(30)
    w.t._update("p")
    assert w.t.stats.seconds(TODAY) == 90
    w.uri = "something-else"  # started from the Sonos app
    w.wait(10)
    w.t._update("p")
    w.wait(500)
    w.t._update("p")
    assert w.t.stats.seconds(TODAY) == 100 and w.t._active == {}


def test_midnight_and_room_change():
    w = World()
    w.now = datetime(2026, 12, 23, 23, 59, 0)
    w.start()
    w.wait(60)
    w.t._on_midnight(w.now)
    w.wait(40)
    w.t.async_moved("p", "p2", "q2")
    w.wait(20)
    w.t._update("p2")
    s, tomorrow = w.t.stats, TODAY + timedelta(days=1)
    assert s.seconds(TODAY) == 60 and s.seconds(tomorrow) == 60
    assert s.part("rooms", "reg-p", tomorrow) == 40 and s.part("rooms", "reg-p2", tomorrow) == 20


def test_total_survives_pruning():
    s = Stats()
    old = TODAY - timedelta(days=DAYS_KEPT + 5)
    s.add_start(old, "a", "Alt", "hoer", "r")
    s.add_time(old, "a", "hoer", "r", 600, ["n1"])
    s.add_time(TODAY, "b", "", "r", 60, ["n2"])
    s.prune(TODAY)
    assert list(s.days) == [TODAY.isoformat()] and s.part("nodes", "n2", TODAY) == 60
    assert Stats(s.export()).total == {
        "s": 660, "n": 1, "categories": {"hoer": 600}, "since": old.isoformat()
    }


def test_limit_pauses_once():
    w = World()
    w.limit = 100
    w.start()
    w.wait(60)
    w.t._on_tick(None)
    assert not w.manager.async_limit_reached.called
    w.wait(40)
    w.t._on_limit(None)
    w.manager.async_limit_reached.assert_called_once_with("p", "Album")
    w.wait(60)  # parents continued it in the Sonos app
    w.t._on_tick(None)
    assert w.manager.async_limit_reached.call_count == 1


def test_limit_lets_chapter_finish():
    w = World()
    w.limit, w.mode = 100, "chapter"
    w.start()
    w.wait(101)
    w.t._on_limit(None)
    w.manager.async_limit_ending.assert_called_once_with("p", "Album", "chapter")
    assert w.t.is_ending("p") and not w.manager.async_limit_reached.called
    w.wait(200)
    w.t._on_tick(None)  # still the same chapter
    assert not w.manager.async_limit_reached.called
    w.uri = "t2"
    w.t._update("p")
    w.manager.async_limit_reached.assert_called_once_with("p", "Album")
    assert not w.t.is_ending("p")


def test_limit_episode_has_a_cap():
    w = World()
    w.limit, w.mode = 100, "episode"
    w.start()
    w.wait(101)
    w.t._on_limit(None)
    w.uri = "t2"
    w.wait(590)
    w.t._update("p")
    assert not w.manager.async_limit_reached.called  # next chapter of the same episode
    w.wait(20)
    w.t._on_tick(None)
    assert w.manager.async_limit_reached.called  # 10 minutes longer at most
    w = World()
    w.limit, w.mode = 100, "episode"
    w.start()
    w.wait(101)
    w.t._on_limit(None)
    w.state = "idle"  # episode is over
    w.t._update("p")
    w.manager.async_limit_reached.assert_called_once_with("p", "Album", pause=False)


def test_limits_lock_content():
    m = manager_mod.Manager.__new__(manager_mod.Manager)
    manager_mod.dt_util = SimpleNamespace(now=lambda: datetime(2026, 12, 23, 18, 0))
    node = lambda i, kind, parent, cat="", limit=0, ov=None: {  # noqa: E731
        "id": i, "type": kind, "order": 0, "parent": parent, "category": cat, "limit": limit, "overrides": ov or {}
    }
    m.config = {
        "categories": [{"id": "hoer", "limit": 30}, {"id": "musik", "limit": 0}],
        "nodes": [
            node("f", "folder", None, "hoer", ov={"u": {"limit": 10}}),
            node("mix", "folder", None, "hoer"),
            node("a", "media", "mix"),
            node("song", "media", "mix", "musik"),
            node("dir", "folder", None, "", 5),
            node("x", "media", "dir"),
        ],
    }
    m.locks = {"categories": {}}
    s = Stats()
    m.tracker = SimpleNamespace(stats=s, pending=lambda kind, key: 0)
    assert m.limit_left("song") is None and m.limit_left("f::u") == 600 and m.limit_left("a") == 1800
    s.add_time(TODAY, "u", "hoer", "r", 600, m._limit_keys("f::u"))
    assert m._limit_lock("f::u")["symbol"] == "hourglass"  # only this entry
    assert m._limit_lock("f") is None and m._limit_lock("f::v") is None and m.limit_left("a") == 1200
    s.add_time(TODAY, "v", "hoer", "r", 1200, m._limit_keys("f::v"))
    assert m._limit_lock("f") and m._limit_lock("a")  # the whole category
    assert m._limit_lock("mix") is None and m._limit_lock("song") is None  # music stays reachable
    m.locks["categories"]["musik"] = True  # switched off by the parents
    assert m._limit_lock("song")["symbol"] == "lock" and m._limit_lock("mix") is None
    m.locks["categories"].clear()
    assert m._limit_lock("song") is None
    s.add_time(TODAY, "x", "", "r", 300, m._limit_keys("x"))
    assert m._limit_lock("dir") and m._limit_lock("x")  # the whole folder
    s.add_bonus(TODAY, "dir", 120)
    assert m._limit_lock("x") is None and m.limit_state("x") == (120, 420)
    s.add_bonus(TODAY, "*", 60)
    assert m.limit_left("a") == 60  # more time for everything also opens the category
    m._cache = {}
    m._name_of = lambda n: n["id"]
    assert m._find_node("mix/a")["id"] == "a" and m._find_node("SONG")["id"] == "song"


def test_plan_for_playing_on():
    import asyncio

    m = manager_mod.Manager.__new__(manager_mod.Manager)
    node = lambda i, kind, order, cat="", after="inherit", mode="auto", parent=None, **k: {  # noqa: E731
        "id": i, "type": kind, "order": order, "category": cat, "after": after, "order_mode": mode, "parent": parent,
        "overrides": {}, "excluded": [], "hidden": False, "uri": "", "source": {"type": "manual"}, "name": i, **k,
    }
    songs = [f"spotify://track/{i}" for i in range(4)]
    lst = node("list", "folder", 0, after="continue", excluded=[songs[1]], source={"type": "playlist"},
               overrides={songs[3]: {"after": "stop"}})
    m.config = {"categories": [], "nodes": [
        lst,
        node("x", "media", 1, "a", "continue", uri="spotify://album/1"),
        node("y", "media", 2, "a", uri="spotify://album/2"),
        node("z", "media", 3, "b", uri="spotify://album/3"),
        node("p", "media", 4, "b", uri="spotify://playlist/1"),
    ]}

    async def source(_src):
        return [{"uri": u, "name": u} for u in songs]

    m.list_source = source
    m._ref_lock = lambda ref, now: {"stop": True} if ref.endswith("/2") and "list" in ref else None
    m.shuffle_on = lambda e: True
    m._name_of = lambda n: n["id"]
    manager_mod.dt_util = SimpleNamespace(now=lambda: datetime(2026, 12, 24, 18, 0))
    plan = lambda ref, force=False: asyncio.run(m._plan("e", ref, force))  # noqa: E731
    p = plan(f"list::{songs[0]}")
    assert [t["uri"] for t in p["rest"]] == [songs[3]]  # hidden and locked ones are skipped
    assert p["choice"] and p["shuffle"] and p["songs"]
    assert [t["uri"] for t in plan(f"list::{songs[2]}", True)["rest"]] == [songs[3], songs[0]]
    assert plan(f"list::{songs[3]}")["rest"] == []  # own setting of a single tile
    p = plan("x")
    assert [t["ref"] for t in p["rest"]] == ["y"] and not p["shuffle"] and not p["choice"]
    assert plan("y")["rest"] == [] and plan("p")["choice"]  # a whole playlist as one tile can be mixed
    lst["order_mode"] = "fixed"
    p = plan(f"list::{songs[0]}")
    assert not p["shuffle"] and not p["choice"]


def test_playing_on_counts_for_the_running_tile():
    w = World()
    w.start()
    part = lambda r, n: {"ref": r, "uri": r, "name": n, "category": "", "nodes": [r]}  # noqa: E731
    w.t.async_queue_ready("p", {"t1": part("", "Album"), "t2": part("two", "Zwei")}, ["t1", "t2"])
    w.wait(30)
    w.uri = "t2"
    w.t._update("p")
    w.wait(20)
    w.t._update("p")
    s = w.t.stats
    assert s.part("nodes", "two", TODAY) == 20 and s.seconds(TODAY) == 50
    assert s.last["name"] == "Zwei" and s.starts(TODAY) == 1 and w.t.current_ref("p") == "two"


def test_category_is_inherited():
    m = manager_mod.Manager.__new__(manager_mod.Manager)
    node = lambda i, parent, cat, ov=None: {  # noqa: E731
        "id": i, "parent": parent, "category": cat, "overrides": ov or {}, "name": i
    }
    m.config = {
        "categories": [],
        "nodes": [
            node("top", None, "hoer"),
            node("sub", "top", "", {"u1": {"category": "nacht", "name": "Eigen"}}),
            node("own", "top", "musik"),
            node("root", None, ""),
        ],
    }
    assert m._category("sub") == "hoer" and m._category("own") == "musik" and m._category("root") == ""
    assert m._category("sub", "u1") == "nacht" and m._category("sub", "u2") == "hoer"
    media = SimpleNamespace(name="Quelle")
    assert m._describe("sub::u1", media) == ("Eigen", "nacht")
    assert m._describe("sub::u2", media) == ("Quelle", "hoer")
    assert m._describe("own", "raw-uri") == ("own", "musik")


if __name__ == "__main__":
    test_day_buckets_and_ranking()
    test_prune()
    test_only_playing_time_counts()
    test_midnight_and_room_change()
    test_total_survives_pruning()
    test_limit_pauses_once()
    test_limit_lets_chapter_finish()
    test_limit_episode_has_a_cap()
    test_limits_lock_content()
    test_plan_for_playing_on()
    test_playing_on_counts_for_the_running_tile()
    test_category_is_inherited()
    print("stats tests ok")

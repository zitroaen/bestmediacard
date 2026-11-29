"""Tests for the pure schedule logic (run: python -m pytest tests or python tests/test_schedule.py)."""
import importlib.util
import pathlib
from datetime import datetime, timedelta, timezone

_spec = importlib.util.spec_from_file_location(
    "schedule", pathlib.Path(__file__).parents[1] / "custom_components/bestmediacard/schedule.py"
)
schedule = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(schedule)

TZ = timezone(timedelta(hours=1))
NIGHT = {"enabled": True, "windows": [{"days": [], "from": "19:00", "to": "07:00"}]}
WEEKDAY_SCHOOL = {"enabled": True, "windows": [{"days": [0, 1, 2, 3, 4], "from": "08:00", "to": "12:00"}]}


def at(y, m, d, hh, mm):
    return datetime(y, m, d, hh, mm, tzinfo=TZ)


def test_overnight():
    assert schedule.is_locked(NIGHT, at(2026, 11, 29, 20, 0))
    assert schedule.is_locked(NIGHT, at(2026, 11, 30, 6, 59))  # after midnight
    assert not schedule.is_locked(NIGHT, at(2026, 11, 30, 7, 0))
    assert not schedule.is_locked(NIGHT, at(2026, 11, 30, 18, 59))


def test_weekdays():
    assert schedule.is_locked(WEEKDAY_SCHOOL, at(2026, 11, 30, 9, 0))  # Monday
    assert not schedule.is_locked(WEEKDAY_SCHOOL, at(2026, 11, 29, 9, 0))  # Sunday


def test_overnight_weekday_only_spills_into_next_day():
    fri_night = {"enabled": True, "windows": [{"days": [4], "from": "20:00", "to": "08:00"}]}
    assert schedule.is_locked(fri_night, at(2026, 11, 28, 7, 0))  # Saturday 7:00 belongs to Friday's window
    assert not schedule.is_locked(fri_night, at(2026, 11, 29, 7, 0))  # Sunday


def test_disabled_and_empty():
    assert not schedule.is_locked({"enabled": False, "windows": NIGHT["windows"]}, at(2026, 11, 29, 20, 0))
    assert not schedule.is_locked({"enabled": True, "windows": []}, at(2026, 11, 29, 20, 0))
    assert not schedule.is_locked(None, at(2026, 11, 29, 20, 0))


def test_next_boundary():
    assert schedule.next_boundary([NIGHT], at(2026, 11, 29, 18, 42)) == at(2026, 11, 29, 19, 0)
    assert schedule.next_boundary([NIGHT], at(2026, 11, 29, 20, 0)) == at(2026, 11, 30, 7, 0)
    assert schedule.next_boundary([NIGHT, WEEKDAY_SCHOOL], at(2026, 11, 30, 7, 30)) == at(2026, 11, 30, 8, 0)
    assert schedule.next_boundary([], at(2026, 11, 30, 7, 30)) is None


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
    print("schedule tests ok")

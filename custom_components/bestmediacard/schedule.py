"""Time based locking of content (pure functions, no Home Assistant imports).

A schedule describes *locked* time windows:

    {
        "enabled": True,
        "mode": "lock",          # "lock" = show greyed out with a symbol, "hide" = not shown
        "symbol": "moon",        # moon | lock | hourglass
        "stop": False,           # pause running playback when the lock starts
        "windows": [
            {"days": [0, 1, 2, 3, 4], "from": "19:00", "to": "07:00"},
        ],
    }

Days are 0 = Monday … 6 = Sunday; an empty list means every day. A window whose
end is not after its start runs over midnight into the next day (19:00 → 07:00).
"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta
from typing import Any

MODES = ["lock", "hide"]
SYMBOLS = ["moon", "lock", "hourglass"]


def parse_time(value: str) -> time:
    """'7:05' / '07:05' / '07:05:00' -> time(7, 5)."""
    parts = [int(p) for p in str(value).strip().split(":")[:2]]
    hour = parts[0] if parts else 0
    minute = parts[1] if len(parts) > 1 else 0
    if hour == 24 and minute == 0:
        return time(23, 59, 59)
    return time(max(0, min(hour, 23)), max(0, min(minute, 59)))


def _window_spans(window: dict[str, Any], around: datetime) -> list[tuple[datetime, datetime]]:
    """Concrete (start, end) intervals of a window from yesterday until 8 days ahead."""
    start_t = parse_time(window.get("from", "00:00"))
    end_t = parse_time(window.get("to", "00:00"))
    days = set(window.get("days") or range(7))
    spans = []
    tz = around.tzinfo
    for offset in range(-1, 9):
        day: date = (around + timedelta(days=offset)).date()
        if day.weekday() not in days:
            continue
        start = datetime.combine(day, start_t, tzinfo=tz)
        end = datetime.combine(day, end_t, tzinfo=tz)
        if end <= start:  # over midnight
            end += timedelta(days=1)
        spans.append((start, end))
    return spans


def is_locked(schedule: dict[str, Any] | None, now: datetime) -> bool:
    """True if `now` lies in one of the locked windows of an enabled schedule."""
    if not schedule or not schedule.get("enabled") or not schedule.get("windows"):
        return False
    for window in schedule["windows"]:
        for start, end in _window_spans(window, now):
            if start <= now < end:
                return True
    return False


def next_boundary(schedules: list[dict[str, Any]], now: datetime) -> datetime | None:
    """Earliest moment after `now` at which any of the schedules starts or ends a window."""
    best: datetime | None = None
    for schedule in schedules:
        if not schedule or not schedule.get("enabled"):
            continue
        for window in schedule.get("windows") or []:
            for start, end in _window_spans(window, now):
                for moment in (start, end):
                    if moment > now and (best is None or moment < best):
                        best = moment
    return best

"""Listening statistics (pure data handling, no Home Assistant imports).

Per day we keep seconds and starts per title, plus seconds per room and category:

    {
        "days": {"2026-12-23": {"titles": {uri: {"s": 610, "n": 2}}, "rooms": {id: 610}, "categories": {id: 610}}},
        "titles": {uri: {"name": "Folge 1", "category": "abc"}},
        "last": {"name": …, "category": …, "room": …, "started": …},
        "total": {"s": 610, "n": 2, "categories": {id: 610}, "since": "2026-12-23"},
    }

A day also has "nodes" (seconds per entry and per folder above it) for the daily limits and
"bonus" (extra seconds granted for that day); only today's are kept. "total" is never pruned.
"""

from __future__ import annotations

from collections.abc import Iterable
from datetime import date, timedelta
from typing import Any

DAYS_KEPT = 90


class Stats:
    """Day buckets with a few read helpers."""

    def __init__(self, data: dict[str, Any] | None = None) -> None:
        data = data if isinstance(data, dict) else {}
        self.days: dict[str, dict[str, Any]] = dict(data.get("days") or {})
        self.titles: dict[str, dict[str, Any]] = dict(data.get("titles") or {})
        self.last: dict[str, Any] | None = data.get("last")
        self.total: dict[str, Any] = {
            "s": 0, "n": 0, "categories": {}, "since": None, **(data.get("total") or {})
        }

    def export(self) -> dict[str, Any]:
        return {"days": self.days, "titles": self.titles, "last": self.last, "total": self.total}

    def _day(self, day: date) -> dict[str, Any]:
        return self.days.setdefault(
            day.isoformat(), {"titles": {}, "rooms": {}, "categories": {}, "nodes": {}, "bonus": {}}
        )

    def add_start(self, day: date, uri: str, name: str, category: str, room: str) -> None:
        bucket = self._day(day)
        bucket["titles"].setdefault(uri, {"s": 0, "n": 0})["n"] += 1
        bucket["rooms"].setdefault(room, 0)
        self.titles[uri] = {"name": name, "category": category}
        self.total["n"] += 1
        self.total["since"] = self.total["since"] or day.isoformat()

    def note_title(self, uri: str, name: str, category: str) -> None:
        """Name of a title that was reached by playing on, not started by a tap."""
        self.titles[uri] = {"name": name, "category": category}

    def add_time(
        self,
        day: date,
        uri: str,
        category: str,
        room: str,
        seconds: float,
        nodes: Iterable[str] = (),
    ) -> None:
        if seconds <= 0:
            return
        bucket = self._day(day)
        entry = bucket["titles"].setdefault(uri, {"s": 0, "n": 0})
        entry["s"] = round(entry["s"] + seconds, 1)
        bucket["rooms"][room] = round(bucket["rooms"].get(room, 0) + seconds, 1)
        if category:
            bucket["categories"][category] = round(
                bucket["categories"].get(category, 0) + seconds, 1
            )
            cats = self.total["categories"]
            cats[category] = round(cats.get(category, 0) + seconds, 1)
        for node in nodes:
            bucket["nodes"][node] = round(bucket["nodes"].get(node, 0) + seconds, 1)
        self.total["s"] = round(self.total["s"] + seconds, 1)

    def add_bonus(self, day: date, key: str, seconds: float) -> None:
        """Extra time for one day; key = node, "cat:<id>" or "*" for everything."""
        bonus = self._day(day).setdefault("bonus", {})
        bonus[key] = bonus.get(key, 0) + seconds

    def prune(self, today: date) -> None:
        """Drop days older than DAYS_KEPT and names nobody refers to any more."""
        oldest = (today - timedelta(days=DAYS_KEPT - 1)).isoformat()
        self.days = {k: v for k, v in self.days.items() if k >= oldest}
        for key, bucket in self.days.items():
            if key != today.isoformat():
                bucket["nodes"] = {}
                bucket["bonus"] = {}
        used = {uri for d in self.days.values() for uri in d["titles"]}
        self.titles = {k: v for k, v in self.titles.items() if k in used}

    # ---- reading

    def seconds(self, day: date) -> float:
        bucket = self.days.get(day.isoformat())
        return sum(t["s"] for t in bucket["titles"].values()) if bucket else 0

    def starts(self, day: date) -> int:
        bucket = self.days.get(day.isoformat())
        return sum(t["n"] for t in bucket["titles"].values()) if bucket else 0

    def part(self, kind: str, key: str, day: date) -> float:
        """Seconds of one room / category / node (kind = "rooms" | "categories" | "nodes")."""
        return self.days.get(day.isoformat(), {}).get(kind, {}).get(key, 0)

    def per_day(self, today: date, days: int) -> dict[str, float]:
        """Seconds per day, oldest first, including days without playback."""
        span = [today - timedelta(days=i) for i in reversed(range(days))]
        return {d.isoformat(): self.seconds(d) for d in span}

    def rooms(self) -> set[str]:
        return {room for d in self.days.values() for room in d["rooms"]}

    def top(self, today: date, days: int = 30, limit: int = 10) -> list[dict[str, Any]]:
        """Titles with the longest listening time."""
        oldest = (today - timedelta(days=days - 1)).isoformat()
        total: dict[str, list[float]] = {}
        for key, bucket in self.days.items():
            if key < oldest:
                continue
            for uri, entry in bucket["titles"].items():
                row = total.setdefault(uri, [0, 0])
                row[0] += entry["s"]
                row[1] += entry["n"]
        ranked = sorted(total.items(), key=lambda kv: (-kv[1][0], -kv[1][1]))
        return [
            {
                "uri": uri,
                "name": self.titles.get(uri, {}).get("name") or uri,
                "category": self.titles.get(uri, {}).get("category", ""),
                "seconds": secs,
                "starts": int(starts),
            }
            for uri, (secs, starts) in ranked[:limit]
            if secs > 0
        ]

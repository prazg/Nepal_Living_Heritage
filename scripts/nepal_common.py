#!/usr/bin/env python3
"""Shared helpers for the Dharohar Nepal sync scripts (Python 3.12 stdlib only).

Kept in one place so every pipeline agrees on:
  - what "inside Nepal" means (the national outline polygon, not a rectangle that
    also covers parts of India and Tibet);
  - how requests are retried, and how a snapshot is written.

The geography part is shared with prazg/Nepal_Open_Observatory.
"""

from __future__ import annotations

import functools
import json
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
USER_AGENT = "DharoharNepalObservatory/1.1 (+https://github.com/prazg/Nepal_Living_Heritage)"

# Coarse pre-filter only. Use in_nepal() for the real test.
NEPAL_WEST, NEPAL_EAST = 80.058, 88.201
NEPAL_SOUTH, NEPAL_NORTH = 26.347, 30.447

# ---------------------------------------------------------------------------
# Geography
# ---------------------------------------------------------------------------

Ring = list[list[float]]


def _rings(geometry: dict[str, Any]) -> list[list[Ring]]:
    """Return a geometry as a list of polygons, each a list of rings."""
    if geometry["type"] == "Polygon":
        return [geometry["coordinates"]]
    if geometry["type"] == "MultiPolygon":
        return geometry["coordinates"]
    return []


def _in_ring(lon: float, lat: float, ring: Ring) -> bool:
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def point_in_geometry(lat: float, lon: float, geometry: dict[str, Any]) -> bool:
    for polygon in _rings(geometry):
        if polygon and _in_ring(lon, lat, polygon[0]):
            if not any(_in_ring(lon, lat, hole) for hole in polygon[1:]):
                return True
    return False


@functools.lru_cache(maxsize=1)
def _outline_geometries() -> tuple[dict[str, Any], ...]:
    data = json.loads((REPO_ROOT / "data" / "geo" / "nepal_outline.json").read_text(encoding="utf-8"))
    return tuple(f["geometry"] for f in data["features"])


@functools.lru_cache(maxsize=1)
def _districts() -> tuple[tuple[str, str, dict[str, Any], tuple[float, float, float, float]], ...]:
    data = json.loads((REPO_ROOT / "data" / "geo" / "districts.json").read_text(encoding="utf-8"))
    out = []
    for feature in data["features"]:
        geometry = feature["geometry"]
        lons = [pt[0] for poly in _rings(geometry) for pt in poly[0]]
        lats = [pt[1] for poly in _rings(geometry) for pt in poly[0]]
        props = feature["properties"]
        out.append((props["name"], props["province"], geometry, (min(lons), min(lats), max(lons), max(lats))))
    return tuple(out)


def _as_lat_lon(lat: Any, lon: Any) -> tuple[float, float] | None:
    try:
        return float(lat), float(lon)
    except (TypeError, ValueError):
        return None


def in_nepal(lat: Any, lon: Any) -> bool:
    """True if the point is inside Nepal's national outline."""
    point = _as_lat_lon(lat, lon)
    if point is None:
        return False
    la, lo = point
    if not (NEPAL_SOUTH <= la <= NEPAL_NORTH and NEPAL_WEST <= lo <= NEPAL_EAST):
        return False
    return any(point_in_geometry(la, lo, g) for g in _outline_geometries())


def _distance_to_geometry(lat: float, lon: float, geometry: dict[str, Any]) -> float:
    """Smallest squared distance, in degrees, from a point to a district's border."""
    best = float("inf")
    for polygon in _rings(geometry):
        for (x1, y1, *_), (x2, y2, *_) in zip(polygon[0], polygon[0][1:]):
            dx, dy = x2 - x1, y2 - y1
            length = dx * dx + dy * dy
            along = max(0.0, min(1.0, ((lon - x1) * dx + (lat - y1) * dy) / length)) if length else 0.0
            best = min(best, (x1 + along * dx - lon) ** 2 + (y1 + along * dy - lat) ** 2)
    return best


def district_of(lat: Any, lon: Any) -> tuple[str, str] | None:
    """Return (district, province) for a point in Nepal, or None outside it.

    The district shapes are simplified and leave thin gaps along shared borders, such as the
    river between Kathmandu and Patan. A point in a gap gets the nearest district.
    """
    point = _as_lat_lon(lat, lon)
    if point is None:
        return None
    la, lo = point
    for name, province, geometry, (w, s, e, n) in _districts():
        if w <= lo <= e and s <= la <= n and point_in_geometry(la, lo, geometry):
            return name, province
    if not in_nepal(la, lo):
        return None
    name, province, _, _ = min(_districts(), key=lambda d: _distance_to_geometry(la, lo, d[2]))
    return name, province


def _unpack_ring(steps: list[int]) -> Ring:
    """Undo the step encoding described in local_unit_shapes.json."""
    x, y = steps[0], steps[1]
    ring = [[x / 1e4, y / 1e4]]
    for i in range(2, len(steps), 2):
        x, y = x + steps[i], y + steps[i + 1]
        ring.append([x / 1e4, y / 1e4])
    return ring


@functools.lru_cache(maxsize=1)
def _local_units() -> tuple[tuple[str, dict[str, Any], tuple[float, float, float, float]], ...]:
    path = REPO_ROOT / "scripts" / "reference" / "local_unit_shapes.json"
    out = []
    for pcode, polygons in json.loads(path.read_text(encoding="utf-8"))["shapes"].items():
        geometry = {"type": "MultiPolygon", "coordinates": [[_unpack_ring(r) for r in p] for p in polygons]}
        points = [pt for polygon in geometry["coordinates"] for pt in polygon[0]]
        lons, lats = [pt[0] for pt in points], [pt[1] for pt in points]
        out.append((pcode, geometry, (min(lons), min(lats), max(lons), max(lats))))
    return tuple(out)


def local_unit_of(lat: Any, lon: Any) -> str | None:
    """P-code of the municipality or protected area a point lies in, or None outside Nepal.

    The shapes are simplified to about 200 m, so a point that close to a boundary can be
    given the neighbouring municipality.
    """
    if not in_nepal(lat, lon):
        return None
    la, lo = float(lat), float(lon)
    for pcode, geometry, (w, s, e, n) in _local_units():
        if w <= lo <= e and s <= la <= n and point_in_geometry(la, lo, geometry):
            return pcode
    near = [u for u in _local_units() if u[2][0] - 0.02 <= lo <= u[2][2] + 0.02 and u[2][1] - 0.02 <= la <= u[2][3] + 0.02]
    return min(near, key=lambda u: _distance_to_geometry(la, lo, u[1]))[0] if near else None


# ---------------------------------------------------------------------------
# Snapshots
# ---------------------------------------------------------------------------


def read_json(path: Path) -> dict[str, Any]:
    """Read a JSON object, or return {} if the file is missing or damaged."""
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return data if isinstance(data, dict) else {}


def write_text_atomic(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    tmp.replace(path)


def dumps_rows(obj: Any, level: int = 0) -> str:
    """Indented JSON, but with each record in a list on one line.

    Snapshots are committed every week, so this keeps files about half the size of
    fully indented JSON and makes each diff one line per changed record.
    """
    pad, inner = "  " * level, "  " * (level + 1)
    if isinstance(obj, dict) and obj:
        body = ",\n".join(
            f"{inner}{json.dumps(str(k), ensure_ascii=False)}: {dumps_rows(v, level + 1)}" for k, v in obj.items()
        )
        return "{\n" + body + "\n" + pad + "}"
    if isinstance(obj, list) and obj and isinstance(obj[0], (dict, list)):
        body = ",\n".join(inner + json.dumps(item, ensure_ascii=False) for item in obj)
        return "[\n" + body + "\n" + pad + "]"
    return json.dumps(obj, ensure_ascii=False)


def write_json_atomic(path: Path, payload: Any) -> None:
    write_text_atomic(path, dumps_rows(payload) + "\n")


def fetch_json(
    url: str,
    form: dict[str, str] | None = None,
    accept: str = "application/json",
    timeout: int = 60,
    tries: int = 3,
    wait: float = 5,
) -> Any:
    """GET, or POST when `form` is given, and decode JSON. Retries, then raises the last error.

    When a server says how long to wait ("Retry-After"), it waits that long, up to 3 minutes.
    """
    body = urllib.parse.urlencode(form).encode("utf-8") if form else None
    request = urllib.request.Request(url, data=body, headers={"Accept": accept, "User-Agent": USER_AGENT})
    last: Exception | None = None
    for attempt in range(tries):
        if attempt:
            asked = str(getattr(last, "headers", None) and last.headers.get("Retry-After") or "")  # type: ignore[union-attr]
            time.sleep(max(wait * attempt, min(int(asked) + 5, 180) if asked.isdigit() else 0))
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return json.loads(response.read().decode("utf-8"))
        except (OSError, ValueError) as exc:  # URLError, HTTPError, timeouts, bad JSON
            last = exc
    raise last or RuntimeError("no attempt was made")


def write_if_changed(path: Path, metadata: dict[str, Any], key: str, records: list[Any]) -> None:
    """Write a snapshot, with the time it was collected.

    `content_changed_utc` moves only when a record does, so a reader can tell "checked this
    week" from "changed this week".
    """
    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    old = read_json(path)
    same = old.get(key) == records
    changed = (old.get("metadata") or {}).get("content_changed_utc") if same else now
    write_json_atomic(
        path,
        {"metadata": {"synced_at_utc": now, **metadata, "content_changed_utc": changed or now, "record_count": len(records)}, key: records},
    )

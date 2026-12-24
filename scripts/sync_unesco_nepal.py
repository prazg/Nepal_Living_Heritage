#!/usr/bin/env python3
"""Weekly snapshot of Nepal's inscribed World Heritage properties (UNESCO Open Data).

    python scripts/sync_unesco_nepal.py [--dry-run]

Written to data/architecture/live_unesco_snapshot.json. The dataset holds inscribed
properties only; the Tentative List is kept by hand in monuments_unesco.json. If the
request fails, the previous snapshot is left as it was and the script exits 1.
"""

from __future__ import annotations

import argparse
import sys
import urllib.parse
from typing import Any

from nepal_common import REPO_ROOT, fetch_json, in_nepal, write_if_changed

DATASET = "https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records"
OUTPUT = REPO_ROOT / "data" / "architecture" / "live_unesco_snapshot.json"
URL = f"{DATASET}?{urllib.parse.urlencode({'where': 'states_names=\"Nepal\"', 'limit': 50})}"


def points_of(coordinates: Any) -> list[dict[str, float]]:
    """Every component point inside Nepal.

    UNESCO changed this field in 2026 from {"lat", "lon"} to a GeoJSON feature with one
    point per component (the Kathmandu Valley has seven). Both forms are read.
    """
    if not isinstance(coordinates, dict):
        return []
    if "lat" in coordinates and "lon" in coordinates:
        pairs = [(coordinates["lon"], coordinates["lat"])]
    else:
        geometry = coordinates.get("geometry") or coordinates
        raw = geometry.get("coordinates") or []
        pairs = [raw] if geometry.get("type") == "Point" else raw
    return [{"lat": round(float(la), 5), "lon": round(float(lo), 5)} for lo, la in pairs if in_nepal(la, lo)]


def normalize(raw: dict[str, Any]) -> list[dict[str, Any]]:
    records = [
        {
            "id_no": str(r.get("id_no", "")),
            "name": r.get("name_en"),
            "category": r.get("category"),
            "inscribed": r.get("date_inscribed"),
            "in_danger": str(r.get("danger")).lower() == "true",
            "criteria": r.get("criteria_txt"),
            "area_hectares": r.get("area_hectares"),
            "points": points_of(r.get("coordinates")),
        }
        for r in raw.get("results", [])
    ]
    return sorted(records, key=lambda r: int(r["id_no"]))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Sync Nepal's World Heritage properties from UNESCO Open Data.")
    parser.add_argument("--dry-run", action="store_true", help="Print the address without requesting it")
    args = parser.parse_args(argv)
    if args.dry_run:
        print(f"[DRY RUN] {URL}")
        return 0
    try:
        records = normalize(fetch_json(URL))
        if len(records) < 4 or not all(r["name"] and r["points"] for r in records):
            raise ValueError(f"unexpected answer: {len(records)} records, or some without a name or position")
    except (OSError, ValueError, TypeError) as exc:
        print(f"[ERROR] UNESCO: {exc}. The previous snapshot is unchanged.", file=sys.stderr)
        return 1
    write_if_changed(
        OUTPUT,
        {"source": "UNESCO World Heritage Centre, Open Data (whc001)", "source_url": URL, "license": "CC BY-SA 3.0 IGO"},
        "properties",
        records,
    )
    print(f"[OK] UNESCO: {len(records)} World Heritage properties.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

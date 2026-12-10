#!/usr/bin/env python3
"""
Dharohar Nepal · OpenStreetMap Overpass Hiti & Historic Heritage Sync (Python 3.12 stdlib only)

Executes a bounded Overpass QL query for Nepal historic=*, heritage=*, and traditional
Hiti / Dhunge Dhara water spout nodes & ways, validates all coordinates strictly inside
Nepal's bounding box, and writes data/architecture/live_osm_hiti_snapshot.json.

Recommended for scheduled GitHub Actions CI runs rather than direct browser polling
so Overpass public servers remain unburdened.

Usage:
    python scripts/sync_osm_hiti.py --dry-run
    python scripts/sync_osm_hiti.py --limit 1500
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUTPUT = REPO_ROOT / "data" / "architecture" / "live_osm_hiti_snapshot.json"
OVERPASS_ENDPOINT = "https://overpass-api.de/api/interpreter"
USER_AGENT = "DharoharNepalObservatory/1.0 (+https://github.com/prazg/Nepal_Living_Heritage)"

NEPAL_LAT_MIN = 26.25
NEPAL_LAT_MAX = 30.55
NEPAL_LON_MIN = 79.95
NEPAL_LON_MAX = 88.32
DEFAULT_BBOX = "26.347,80.058,30.447,88.201"


def build_overpass_ql(bbox: str = DEFAULT_BBOX, timeout: int = 55) -> str:
    """Build Overpass QL querying Nepal hiti/dhunge dhara, heritage=*, and historic=* elements."""
    return f"""
[out:json][timeout:{int(timeout)}];
(
  node["heritage"]({bbox});
  way["heritage"]({bbox});
  node["historic"~"monument|archaeological_site|palace|fort|ruins|wayside_shrine|memorial"]({bbox});
  way["historic"~"monument|archaeological_site|palace|fort|ruins"]({bbox});
  node["amenity"="drinking_water"]["name"~"hiti|dhara|हिति|धारा",i]({bbox});
  way["amenity"="drinking_water"]["name"~"hiti|dhara|हिति|धारा",i]({bbox});
  node["historic"~"hiti|dhunge_dhara|waterspout",i]({bbox});
  node["water_source"~"dhunge_dhara|hiti",i]({bbox});
);
out center qt;
""".strip()


def is_inside_nepal(lat: float, lon: float) -> bool:
    return NEPAL_LAT_MIN <= lat <= NEPAL_LAT_MAX and NEPAL_LON_MIN <= lon <= NEPAL_LON_MAX


def classify_element(tags: dict) -> str:
    name = str(tags.get("name", "") or "").lower()
    historic = str(tags.get("historic", "") or "").lower()
    water_src = str(tags.get("water_source", "") or "").lower()
    if (
        "hiti" in name
        or "dhara" in name
        or "हिति" in name
        or "धारा" in name
        or historic in {"hiti", "dhunge_dhara", "waterspout"}
        or water_src in {"hiti", "dhunge_dhara"}
    ):
        return "hiti_water"
    if tags.get("heritage"):
        return "heritage_designated"
    return "historic_monument"


def fetch_overpass(ql: str, timeout: int = 60) -> dict:
    payload = urllib.parse.urlencode({"data": ql}).encode("utf-8")
    req = urllib.request.Request(
        OVERPASS_ENDPOINT,
        data=payload,
        method="POST",
        headers={
            "Accept": "application/json",
            "Content-Type": "application/x-www-form-urlencoded; charset=utf-8",
            "User-Agent": USER_AGENT,
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def normalize_elements(raw_json: dict, limit: int = 1500) -> tuple[list[dict], dict[str, int], int]:
    elements = raw_json.get("elements", [])
    records: list[dict] = []
    counts = {"hiti_water": 0, "heritage_designated": 0, "historic_monument": 0}
    dropped = 0
    seen: set[str] = set()

    for el in elements:
        osm_key = f"{el.get('type', 'node')}/{el.get('id')}"
        if osm_key in seen:
            continue
        seen.add(osm_key)

        lat = el.get("lat")
        lon = el.get("lon")
        if (lat is None or lon is None) and isinstance(el.get("center"), dict):
            lat = el["center"].get("lat")
            lon = el["center"].get("lon")
        if not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)):
            continue
        if not is_inside_nepal(float(lat), float(lon)):
            dropped += 1
            continue

        tags = el.get("tags") or {}
        cat = classify_element(tags)
        counts[cat] = counts.get(cat, 0) + 1
        records.append({
            "osm_id": osm_key,
            "category": cat,
            "name": tags.get("name:en") or tags.get("name") or f"Unnamed {cat}",
            "name_ne": tags.get("name:ne") or None,
            "historic": tags.get("historic") or None,
            "heritage": tags.get("heritage") or None,
            "wikidata": tags.get("wikidata") or None,
            "lat": round(float(lat), 6),
            "lon": round(float(lon), 6),
        })
        if len(records) >= limit:
            break

    return records, counts, dropped


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Sync Nepal Hiti and historic heritage features from OpenStreetMap Overpass API (ODbL)."
    )
    parser.add_argument("--bbox", default=DEFAULT_BBOX, help="Overpass south,west,north,east bbox")
    parser.add_argument("--limit", type=int, default=1500, help="Maximum features to retain in snapshot")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="Output JSON snapshot path")
    parser.add_argument("--timeout", type=int, default=60, help="HTTP request timeout in seconds")
    parser.add_argument("--dry-run", action="store_true", help="Print Overpass QL query without hitting Overpass API")
    args = parser.parse_args(argv)

    ql = build_overpass_ql(bbox=args.bbox, timeout=max(15, args.timeout - 5))
    if args.dry_run:
        print(f"[DRY RUN] Overpass Endpoint: {OVERPASS_ENDPOINT}")
        print(f"[DRY RUN] Target output: {args.output}")
        print(f"[DRY RUN] BBox: {args.bbox}")
        print("[DRY RUN] Overpass QL:\n" + ql)
        return 0

    try:
        raw_json = fetch_overpass(ql, timeout=args.timeout)
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
        print(f"[ERROR] Failed to query Overpass API: {exc}", file=sys.stderr)
        return 1

    records, counts, dropped = normalize_elements(raw_json, limit=args.limit)
    snapshot = {
        "metadata": {
            "source": "OpenStreetMap Contributors via Overpass API",
            "endpoint": OVERPASS_ENDPOINT,
            "license": "ODbL 1.0 (© OpenStreetMap contributors)",
            "synced_at_utc": datetime.now(timezone.utc).isoformat(),
            "record_count": len(records),
            "category_counts": counts,
            "dropped_outside_nepal_bbox": dropped,
        },
        "features": records,
    }

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(snapshot, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"[OK] Wrote {len(records)} OSM Nepal historic/hiti records to {args.output} ({counts}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

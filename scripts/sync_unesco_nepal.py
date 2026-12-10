#!/usr/bin/env python3
"""
Dharohar Nepal · UNESCO Open Data v2.1 Nepal World Heritage Sync (Python 3.12 stdlib only)

Queries UNESCO's OpenDataSoft v2.1 API (dataset whc001) for Nepal's inscribed World
Heritage properties, validates coordinates against Nepal's bounding box, and writes
a structured snapshot to data/architecture/live_unesco_snapshot.json.

Usage:
    python scripts/sync_unesco_nepal.py --dry-run
    python scripts/sync_unesco_nepal.py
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
DEFAULT_OUTPUT = REPO_ROOT / "data" / "architecture" / "live_unesco_snapshot.json"
UNESCO_API_BASE = "https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records"
USER_AGENT = "DharoharNepalObservatory/1.0 (+https://github.com/prazg/Nepal_Living_Heritage)"

NEPAL_LAT_MIN = 26.25
NEPAL_LAT_MAX = 30.55
NEPAL_LON_MIN = 79.95
NEPAL_LON_MAX = 88.32


def build_unesco_url(limit: int = 20) -> str:
    params = urllib.parse.urlencode({
        "where": 'states_names="Nepal"',
        "limit": max(1, min(int(limit), 100)),
    })
    return f"{UNESCO_API_BASE}?{params}"


def is_inside_nepal(lat: float, lon: float) -> bool:
    return NEPAL_LAT_MIN <= lat <= NEPAL_LAT_MAX and NEPAL_LON_MIN <= lon <= NEPAL_LON_MAX


def fetch_unesco_json(url: str, timeout: int = 25) -> dict:
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/json",
            "User-Agent": USER_AGENT,
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def normalize_records(raw_json: dict) -> list[dict]:
    results = raw_json.get("results", [])
    properties: list[dict] = []
    for rec in results:
        coords = rec.get("coordinates") or {}
        lat = coords.get("lat") if isinstance(coords, dict) else rec.get("latitude")
        lon = coords.get("lon") if isinstance(coords, dict) else rec.get("longitude")
        valid_coords = (
            isinstance(lat, (int, float))
            and isinstance(lon, (int, float))
            and is_inside_nepal(float(lat), float(lon))
        )
        entry = {
            "id_no": str(rec.get("id_no", "")),
            "name_en": rec.get("name_en") or rec.get("name") or "Unknown Property",
            "category": rec.get("category"),
            "date_inscribed": rec.get("date_inscribed"),
            "secondary_dates": rec.get("secondary_dates"),
            "danger": bool(rec.get("danger")),
            "area_hectares": rec.get("area_hectares"),
            "criteria_txt": rec.get("criteria_txt"),
            "short_description_en": rec.get("short_description_en"),
        }
        if valid_coords:
            entry["lat"] = round(float(lat), 6)
            entry["lon"] = round(float(lon), 6)
        properties.append(entry)

    properties.sort(key=lambda r: (str(r.get("date_inscribed") or ""), r["name_en"]))
    return properties


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Sync Nepal World Heritage Site records from UNESCO Open Data API v2.1."
    )
    parser.add_argument("--limit", type=int, default=20, help="Maximum records to fetch (default: 20)")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="Output JSON snapshot path")
    parser.add_argument("--timeout", type=int, default=25, help="HTTP request timeout in seconds")
    parser.add_argument("--dry-run", action="store_true", help="Print API URL and exit 0 without making network calls")
    args = parser.parse_args(argv)

    url = build_unesco_url(limit=args.limit)
    if args.dry_run:
        print(f"[DRY RUN] UNESCO API v2.1 URL: {url}")
        print(f"[DRY RUN] Target output: {args.output}")
        print("[DRY RUN] Note: Tentative sites (15 total, including Tilaurakot deferred Jul 2025 Decision 47 COM 8B.19) are maintained in data/architecture/monuments_unesco.json.")
        return 0

    try:
        raw_json = fetch_unesco_json(url, timeout=args.timeout)
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
        print(f"[ERROR] Failed to query UNESCO Open Data API: {exc}", file=sys.stderr)
        return 1

    properties = normalize_records(raw_json)
    snapshot = {
        "metadata": {
            "source": "UNESCO Open Data Portal (whc001 v2.1)",
            "api_url": url,
            "license": "CC BY-SA 3.0 IGO",
            "synced_at_utc": datetime.now(timezone.utc).isoformat(),
            "inscribed_count": len(properties),
            "tentative_list_note": (
                "UNESCO whc001 contains inscribed properties only (4 for Nepal). "
                "Nepal's 15 Tentative List sites—including Tilaurakot-Kapilavastu, deferred in July 2025 "
                "via World Heritage Committee Decision 47 COM 8B.19—are tracked in data/architecture/monuments_unesco.json."
            ),
        },
        "properties": properties,
    }

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(snapshot, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"[OK] Wrote {len(properties)} UNESCO Nepal WHS records to {args.output}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""
Dharohar Nepal · Wikidata SPARQL Heritage Sync Pipeline (Python 3.12 stdlib only)

Queries the Wikidata Query Service (CC0) for temples, stupas, palaces, monasteries,
and designated heritage monuments inside Nepal (wdt:P17 wd:Q837) with WGS 84
coordinates and optional Wikimedia Commons imagery, then writes a curated snapshot
to data/archives/live_wikidata_snapshot.json.

Usage:
    python scripts/sync_wikidata_heritage.py --dry-run
    python scripts/sync_wikidata_heritage.py --limit 250
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUTPUT = REPO_ROOT / "data" / "archives" / "live_wikidata_snapshot.json"
SPARQL_ENDPOINT = "https://query.wikidata.org/sparql"
USER_AGENT = "DharoharNepalObservatory/1.0 (+https://github.com/prazg/Nepal_Living_Heritage)"

NEPAL_LAT_MIN = 26.25
NEPAL_LAT_MAX = 30.55
NEPAL_LON_MIN = 79.95
NEPAL_LON_MAX = 88.32

WKT_POINT_RE = re.compile(r"Point\(\s*([-0-9.]+)\s+([-0-9.]+)\s*\)", re.IGNORECASE)


def build_sparql_query(limit: int = 250) -> str:
    """Build a bounded SPARQL query for Nepal cultural heritage sites with coordinates."""
    safe_limit = max(1, min(int(limit), 1000))
    return f"""
SELECT ?item ?itemLabel ?typeLabel ?adminLabel ?coord ?image WHERE {{
  ?item wdt:P17 wd:Q837 .
  {{
    ?item wdt:P1435 ?heritageStatus .
  }} UNION {{
    ?item wdt:P31/wdt:P279* wd:Q44539 .
  }} UNION {{
    ?item wdt:P31/wdt:P279* wd:Q180987 .
  }} UNION {{
    ?item wdt:P31/wdt:P279* wd:Q16560 .
  }}
  ?item wdt:P625 ?coord .
  OPTIONAL {{ ?item wdt:P31 ?type . }}
  OPTIONAL {{ ?item wdt:P131 ?admin . }}
  OPTIONAL {{ ?item wdt:P18 ?image . }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,ne". }}
}}
LIMIT {safe_limit}
""".strip()


def is_inside_nepal(lat: float, lon: float) -> bool:
    return NEPAL_LAT_MIN <= lat <= NEPAL_LAT_MAX and NEPAL_LON_MIN <= lon <= NEPAL_LON_MAX


def parse_wkt_point(wkt: str) -> tuple[float, float] | None:
    match = WKT_POINT_RE.search(wkt or "")
    if not match:
        return None
    lon = float(match.group(1))
    lat = float(match.group(2))
    return (lat, lon)


def fetch_sparql(query: str, timeout: int = 30) -> dict:
    payload = urllib.parse.urlencode({"query": query}).encode("utf-8")
    req = urllib.request.Request(
        SPARQL_ENDPOINT,
        data=payload,
        method="POST",
        headers={
            "Accept": "application/sparql-results+json",
            "Content-Type": "application/x-www-form-urlencoded; charset=utf-8",
            "User-Agent": USER_AGENT,
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8")
    return json.loads(raw)


def normalize_bindings(raw_json: dict) -> tuple[list[dict], int]:
    bindings = raw_json.get("results", {}).get("bindings", [])
    by_qid: dict[str, dict] = {}
    dropped_bbox = 0

    for row in bindings:
        uri = row.get("item", {}).get("value", "")
        if not uri:
            continue
        qid = uri.rsplit("/", 1)[-1]
        if qid in by_qid:
            continue
        coords = parse_wkt_point(row.get("coord", {}).get("value", ""))
        if not coords:
            continue
        lat, lon = coords
        if not is_inside_nepal(lat, lon):
            dropped_bbox += 1
            continue

        by_qid[qid] = {
            "qid": qid,
            "wikidata_uri": uri,
            "label": row.get("itemLabel", {}).get("value", qid),
            "type": row.get("typeLabel", {}).get("value") or "Heritage Site",
            "admin_area": row.get("adminLabel", {}).get("value") or None,
            "lat": round(lat, 6),
            "lon": round(lon, 6),
            "commons_image": row.get("image", {}).get("value") or None,
        }

    records = sorted(by_qid.values(), key=lambda r: (r["label"].lower(), r["qid"]))
    return records, dropped_bbox


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Sync Nepal cultural heritage monuments from Wikidata SPARQL (CC0)."
    )
    parser.add_argument("--limit", type=int, default=250, help="Maximum SPARQL rows to fetch (default: 250)")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="Output JSON snapshot path")
    parser.add_argument("--timeout", type=int, default=30, help="HTTP request timeout in seconds")
    parser.add_argument("--dry-run", action="store_true", help="Print SPARQL query & config without making HTTP requests")
    args = parser.parse_args(argv)

    query = build_sparql_query(limit=args.limit)
    if args.dry_run:
        print(f"[DRY RUN] Endpoint: {SPARQL_ENDPOINT}")
        print(f"[DRY RUN] Target output: {args.output}")
        print(f"[DRY RUN] Nepal bbox: lat [{NEPAL_LAT_MIN}, {NEPAL_LAT_MAX}], lon [{NEPAL_LON_MIN}, {NEPAL_LON_MAX}]")
        print("[DRY RUN] SPARQL query:\n" + query)
        return 0

    try:
        raw_json = fetch_sparql(query, timeout=args.timeout)
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
        print(f"[ERROR] Failed to query Wikidata SPARQL: {exc}", file=sys.stderr)
        return 1

    records, dropped = normalize_bindings(raw_json)
    snapshot = {
        "metadata": {
            "source": "Wikidata Query Service (SPARQL)",
            "endpoint": SPARQL_ENDPOINT,
            "license": "CC0 1.0 Public Domain",
            "synced_at_utc": datetime.now(timezone.utc).isoformat(),
            "record_count": len(records),
            "dropped_outside_nepal_bbox": dropped,
            "nepal_bbox": {
                "south": NEPAL_LAT_MIN,
                "north": NEPAL_LAT_MAX,
                "west": NEPAL_LON_MIN,
                "east": NEPAL_LON_MAX,
            },
        },
        "items": records,
    }

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(snapshot, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"[OK] Wrote {len(records)} Wikidata Nepal heritage records to {args.output} (dropped {dropped} outside bbox).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

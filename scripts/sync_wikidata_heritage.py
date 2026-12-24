#!/usr/bin/env python3
"""Weekly snapshot of Nepal's heritage sites in Wikidata (CC0).

    python scripts/sync_wikidata_heritage.py [--dry-run]

Collects items in Nepal that have a heritage designation or are a temple, stupa, palace,
monastery, archaeological site, monument, fort or museum, and that have coordinates inside
the national outline. Written to data/archives/live_wikidata_snapshot.json.

It asks in small steps (one kind of site at a time, then the details), because one query
for everything runs past the public endpoint's time limit. If a step fails, the previous
snapshot is left as it was and the script exits 1.
"""

from __future__ import annotations

import argparse
import re
import sys
import time
from typing import Any

from nepal_common import REPO_ROOT, district_of, fetch_json, write_if_changed

ENDPOINT = "https://query.wikidata.org/sparql"
OUTPUT = REPO_ROOT / "data" / "archives" / "live_wikidata_snapshot.json"

# "P279*" follows every level of subclass. The two broadest classes only go one level down,
# as following them all takes close to the endpoint's 60-second limit.
KINDS = {
    "heritage designation": "?item wdt:P1435 [] .",
    "temple": "?item wdt:P31/wdt:P279* wd:Q44539 .",
    "stupa": "?item wdt:P31/wdt:P279* wd:Q180987 .",
    "palace": "?item wdt:P31/wdt:P279* wd:Q16560 .",
    "monastery": "?item wdt:P31/wdt:P279* wd:Q44613 .",
    "fort": "?item wdt:P31/wdt:P279* wd:Q57821 .",
    "museum": "?item wdt:P31/wdt:P279* wd:Q33506 .",
    "archaeological site": "?item wdt:P31/wdt:P279? wd:Q839954 .",
    "monument": "?item wdt:P31/wdt:P279? wd:Q4989906 .",
}
DETAILS = """
SELECT ?item (SAMPLE(?en) AS ?labelEn) (SAMPLE(?ne) AS ?labelNe) (SAMPLE(?c) AS ?coord)
  (SAMPLE(?img) AS ?image) (SAMPLE(?art) AS ?article) (GROUP_CONCAT(DISTINCT ?tl; separator="|") AS ?types)
WHERE {
  VALUES ?item { %s }
  ?item wdt:P625 ?c .
  OPTIONAL { ?item rdfs:label ?en FILTER(LANG(?en) = "en") }
  OPTIONAL { ?item rdfs:label ?ne FILTER(LANG(?ne) = "ne") }
  OPTIONAL { ?item wdt:P31 ?t . ?t rdfs:label ?tl FILTER(LANG(?tl) = "en") }
  OPTIONAL { ?item wdt:P18 ?img }
  OPTIONAL { ?art schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
} GROUP BY ?item
"""
POINT = re.compile(r"Point\(\s*([-0-9.]+)\s+([-0-9.]+)\s*\)", re.IGNORECASE)


def kind_query(pattern: str) -> str:
    return f"SELECT DISTINCT ?item WHERE {{ ?item wdt:P17 wd:Q837 ; wdt:P625 [] . {pattern} }}"


def parse_wkt_point(wkt: str) -> tuple[float, float] | None:
    """'Point(lon lat)' to (lat, lon)."""
    match = POINT.search(wkt or "")
    return (float(match.group(2)), float(match.group(1))) if match else None


def ask(query: str) -> list[dict[str, Any]]:
    data = fetch_json(ENDPOINT, form={"query": query}, accept="application/sparql-results+json", timeout=90, wait=15)
    return data["results"]["bindings"]


def normalize(rows: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], int]:
    """Turn query rows into records, dropping points outside Nepal."""
    records, outside = {}, 0
    for row in rows:
        value = lambda key: row.get(key, {}).get("value") or None  # noqa: E731
        qid = (value("item") or "").rsplit("/", 1)[-1]
        point = parse_wkt_point(value("coord") or "")
        label = value("labelEn") or value("labelNe")
        if not qid or not point or not label:
            continue
        place = district_of(*point)
        if place is None:
            outside += 1
            continue
        records[qid] = {
            "qid": qid,
            "label": label,
            "label_ne": value("labelNe"),
            "types": sorted(t for t in (value("types") or "").split("|") if t),
            "district": place[0],
            "province": place[1],
            "lat": round(point[0], 5),
            "lon": round(point[1], 5),
            "article": value("article"),
            "image": value("image"),
        }
    return sorted(records.values(), key=lambda r: int(r["qid"][1:])), outside


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Sync Nepal heritage sites from Wikidata (CC0).")
    parser.add_argument("--dry-run", action="store_true", help="Print the queries without sending them")
    args = parser.parse_args(argv)
    if args.dry_run:
        for name, pattern in KINDS.items():
            print(f"[DRY RUN] {name}: {kind_query(pattern)}")
        print(f"[DRY RUN] then, for the items found:{DETAILS % '…'}")
        return 0

    try:
        found: set[str] = set()
        for pattern in KINDS.values():
            found.update(row["item"]["value"].rsplit("/", 1)[-1] for row in ask(kind_query(pattern)))
            time.sleep(1)
        items = sorted(found)
        rows: list[dict[str, Any]] = []
        for i in range(0, len(items), 200):
            rows += ask(DETAILS % " ".join(f"wd:{qid}" for qid in items[i : i + 200]))
    except (OSError, ValueError, KeyError) as exc:
        print(f"[ERROR] Wikidata: {exc}. The previous snapshot is unchanged.", file=sys.stderr)
        return 1

    records, outside = normalize(rows)
    if len(records) < 50:
        print(f"[ERROR] Wikidata: only {len(records)} records, which looks wrong. Nothing written.", file=sys.stderr)
        return 1
    write_if_changed(
        OUTPUT,
        {"source": "Wikidata", "source_url": "https://www.wikidata.org/", "endpoint": ENDPOINT, "license": "CC0 1.0", "dropped_outside_nepal": outside},
        "records",
        records,
    )
    print(f"[OK] Wikidata: {len(records)} heritage sites ({outside} outside Nepal dropped).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

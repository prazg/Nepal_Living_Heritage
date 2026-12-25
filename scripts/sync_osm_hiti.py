#!/usr/bin/env python3
"""Weekly snapshot of hitis and historic sites mapped in OpenStreetMap (ODbL 1.0).

    python scripts/sync_osm_hiti.py [--dry-run]

Written to data/architecture/live_osm_hiti_snapshot.json. Run once a week in GitHub Actions
so visitors' browsers never query the public Overpass servers. Those servers are often
busy, so the request is split into small parts and several servers are tried for each. A part
that fails keeps its records from the last time it worked, and the script then exits 1.

Volunteers also use the "historic" tags for their own homes, for people and for road junctions.
Those are nobody's heritage and may be private, so a historic site is listed only when its name
or its kind says that it is one: see is_listed().
"""

from __future__ import annotations

import argparse
import re
import sys
import time
from datetime import datetime, timezone
from typing import Any

import sacred_sites
from nepal_common import (
    NEPAL_EAST, NEPAL_NORTH, NEPAL_SOUTH, NEPAL_WEST, REPO_ROOT, district_of, fetch_json, read_json,
    write_if_changed,
)

ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
]
ROUNDS = 4
OUTPUT = REPO_ROOT / "data" / "architecture" / "live_osm_hiti_snapshot.json"

WATER_NAME = "hiti|dhunge ?dhara|dhara|हिति|हिटी|धारा|धारो"
BOX = f"{NEPAL_SOUTH},{NEPAL_WEST},{NEPAL_NORTH},{NEPAL_EAST}"
# One small query each. A busy server refuses one large query long before it refuses these,
# and a refusal then costs one part, not the whole answer.
PARTS = {
    "named water taps and fountains": f'nwr["amenity"~"^(drinking_water|fountain|water_point)$"]["name"~"{WATER_NAME}",i]',
    "named springs": f'nwr["natural"="spring"]["name"~"{WATER_NAME}",i]',
    "hitis tagged historic": 'nwr["historic"~"^(hiti|dhunge_dhara|waterspout)$"]',
    "listed heritage": 'nwr["heritage"]["name"]',
    "historic sites": (
        'nwr["historic"~"^(monument|archaeological_site|palace|castle|fort|ruins|temple|monastery|city_gate|building|manor)$"]'
        '["name"]'
    ),
}
_WATER = re.compile(WATER_NAME, re.IGNORECASE)
COORDINATE_DECIMALS = 2  # about 1 km for historic places, as CONTRIBUTING.md asks; water points keep theirs

# Images, inscriptions and bells can be carried off. Where they stand is not for a public list.
_MOVABLE = re.compile(r"statue|sh?aa?lik|murti|idol|icon|inscription|image|linga|\bbell\b|मूर्ति|सालिक|शालिक|शिलालेख|लिङ्ग|घण्ट", re.IGNORECASE)
_PRIVATE_OR_MODERN = re.compile(
    r"\b(?:house|home|residence|niwas|nivas|hotel|banquet|building|centre|center|garden|office|school|campus|entrance|gate|cho[wu]?k|chwok|marg|marga|basti|tower|udhyog|shed|sir)\b|घर|निवास|चोक",
    re.IGNORECASE,
)
_OLD_PLACE = re.compile(
    r"d[ua]rbar|dzon|palace|mahal|\bfort\b|castle|ga?dh?i\b|gadhi|killa|\bkot\b|stamb|obel|\bspout|hiti|dhara|pokhari|pukhu|\bpati\b|patti\b|sattal|thati|\bdabu\b|dabali|dobar|"
    r"(?:old|ruined) village|world heritage|दरबार|गढी|कोट|किल्ला|महल|स्तम्भ|धारा|पोखरी|पाटी|सत्तल",
    re.IGNORECASE,
)


def classify(tags: dict[str, str]) -> str:
    is_water = tags.get("amenity") in {"drinking_water", "fountain", "water_point"} or tags.get("natural") == "spring"
    names = " ".join(tags.get(k, "") for k in ("name", "name:en", "name:ne"))
    if re.search("hiti|dhunge_dhara|waterspout", tags.get("historic", ""), re.IGNORECASE) or (is_water and _WATER.search(names)):
        return "hiti"
    return "heritage" if tags.get("heritage") else "historic"


def is_listed(category: str, names: str, historic: str | None, wikidata: str | None) -> bool:
    """Whether a record belongs in a public list of historic places."""
    if category == "hiti":
        return True
    if _MOVABLE.search(names):
        return False
    if category == "heritage" or wikidata:
        return True
    if sacred_sites.kind_from_name(names) or _PRIVATE_OR_MODERN.search(names):
        return False  # temples, stupas and monasteries have a register of their own
    return historic == "archaeological_site" or bool(_OLD_PLACE.search(names))


def build_query(part: str) -> str:
    return f"[out:json][timeout:90][maxsize:268435456][bbox:{BOX}];{part};out center tags;"


def normalize(raw: dict[str, Any], part: str = "") -> tuple[list[dict[str, Any]], int]:
    records, outside = {}, 0
    for el in raw.get("elements", []):
        tags = el.get("tags") or {}
        centre = el.get("center") or el
        lat, lon = centre.get("lat"), centre.get("lon")
        if lat is None or lon is None:
            continue
        place = district_of(lat, lon)
        if place is None:
            outside += 1
            continue
        osm_id = f"{el['type']}/{el['id']}"
        category = classify(tags)
        names = " | ".join(tags[k] for k in ("name", "name:en", "name:ne") if tags.get(k))
        if not is_listed(category, names, tags.get("historic"), tags.get("wikidata")):
            continue
        decimals = 5 if category == "hiti" else COORDINATE_DECIMALS
        records[osm_id] = {
            "osm_id": osm_id,
            "part": part,
            "category": category,
            "name": tags.get("name:en") or tags.get("name") or "Unnamed hiti",
            "name_ne": tags.get("name:ne") or None,
            "historic": tags.get("historic"),
            "wikidata": tags.get("wikidata"),
            "district": place[0],
            "province": place[1],
            "lat": round(float(lat), decimals),
            "lon": round(float(lon), decimals),
        }
    return list(records.values()), outside


def fetch(query: str) -> tuple[dict[str, Any], str]:
    """Try each server in turn, a few rounds, waiting longer each time."""
    errors = []
    for attempt in range(ROUNDS):
        for endpoint in ENDPOINTS:
            try:
                data = fetch_json(endpoint, form={"data": query}, timeout=120, tries=1)
                if data.get("remark"):  # Overpass reports its own time-outs here, with a partial answer
                    raise ValueError(data["remark"])
                return data, endpoint
            except (OSError, ValueError) as exc:
                errors.append(f"{endpoint.split('/')[2]}: {exc}")
        if attempt < ROUNDS - 1:
            time.sleep(30 * (attempt + 1))
    raise OSError("; ".join(errors[-len(ENDPOINTS):]))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Sync hitis and historic sites from OpenStreetMap (ODbL).")
    parser.add_argument("--dry-run", action="store_true", help="Print the query without sending it")
    args = parser.parse_args(argv)
    if args.dry_run:
        print("[DRY RUN] Servers: " + ", ".join(ENDPOINTS))
        for name, part in PARTS.items():
            print(f"[DRY RUN] {name}: {build_query(part)}")
        return 0

    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    previous = read_json(OUTPUT)
    collected: dict[str, str] = dict((previous.get("metadata") or {}).get("parts_collected_utc") or {})
    found: dict[str, dict[str, Any]] = {}
    outside, failed = 0, []
    for part, selector in PARTS.items():
        try:
            data, endpoint = fetch(build_query(selector))
        except OSError as exc:
            failed.append(part)
            print(f"[ERROR] OpenStreetMap, {part}: {exc}", file=sys.stderr, flush=True)
            rows = [r for r in previous.get("features", []) if r.get("part") == part]
        else:
            rows, dropped = normalize(data, part)
            outside += dropped
            collected[part] = now
            print(f"{part}: {len(rows)} from {endpoint.split('/')[2]}", flush=True)
        for row in rows:
            found.setdefault(row["osm_id"], row)

    if len(failed) == len(PARTS):
        print("[ERROR] OpenStreetMap: nothing could be collected. The previous snapshot is unchanged.", file=sys.stderr)
        return 1
    records = sorted(found.values(), key=lambda r: (r["category"], r["osm_id"]))
    if len(records) < 50:
        print(f"[ERROR] OpenStreetMap: only {len(records)} records, which looks wrong. Nothing written.", file=sys.stderr)
        return 1
    counts = {c: sum(r["category"] == c for r in records) for c in ("hiti", "heritage", "historic")}
    write_if_changed(
        OUTPUT,
        {
            "source": "OpenStreetMap contributors, via Overpass",
            "source_url": "https://www.openstreetmap.org/copyright",
            "license": "ODbL 1.0",
            "synced_at_utc": min(collected.values()),  # the oldest part, so the age shown is honest
            "parts_collected_utc": collected,
            "category_counts": counts,
            "dropped_outside_nepal": outside,
        },
        "features",
        records,
    )
    print(f"[OK] OpenStreetMap: {len(records)} sites {counts} ({outside} outside Nepal dropped).")
    if failed:
        print(f"[ERROR] OpenStreetMap: could not refresh {', '.join(failed)}.", file=sys.stderr)
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())

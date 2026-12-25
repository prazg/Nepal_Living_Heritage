#!/usr/bin/env python3
"""Weekly register of temples, monasteries, stupas and shrines mapped by volunteers.

    python scripts/sync_sacred_sites.py [--dry-run]

From OpenStreetMap (ODbL 1.0), completed with the temples and monasteries in the Wikidata
snapshot (CC0), which sync_wikidata_heritage.py collects just before. Written to
data/sacred/live_sacred_sites_snapshot.json, one short row per site.

Positions are rounded to about 1 km. CONTRIBUTING.md forbids publishing the exact place of
unguarded shrines, and a list of the whole country would do that for thousands of them.

Runs in GitHub Actions once a week, in small parts, like sync_osm_hiti.py. A part that fails
keeps its rows from the last time it worked, and the script then exits 1.
"""

from __future__ import annotations

import argparse
import math
import re
import sys
import time
import unicodedata
from collections import Counter
from datetime import datetime, timezone
from difflib import SequenceMatcher
from typing import Any

import sacred_sites as rules
from nepal_common import REPO_ROOT, local_unit_of, read_json, write_if_changed
from sync_osm_hiti import ENDPOINTS, build_query, fetch

OUTPUT = REPO_ROOT / "data" / "sacred" / "live_sacred_sites_snapshot.json"
WIKIDATA = REPO_ROOT / "data" / "archives" / "live_wikidata_snapshot.json"
CORRECTIONS = REPO_ROOT / "scripts" / "reference" / "sacred_site_corrections.json"
FIELDS = ["id", "kind", "religion", "religion_from_name", "name", "name_ne", "local_unit", "lat", "lon", "wikidata", "part"]
MINIMUM = 5000  # fewer means something went wrong; December 2026 had about 10,000
COORDINATE_DECIMALS = 2  # about 1 km
BUDGET_S = 45 * 60  # on a day when every server is busy, stop asking and save what there is
SAME_PLACE_M = 50
SAME_WIKIDATA_M = 400  # Wikidata positions are often those of the neighbourhood
SAME_RARE_NAME_M = 3000  # for a name that hardly any other site has

NOT_WORSHIP = '["amenity"!="place_of_worship"]'


def _any_of(key: str, values: str, rest: str = NOT_WORSHIP) -> str:
    """One exact lookup per value. A pattern over a common key such as building times out."""
    return "(" + "".join(f'nwr["{key}"="{value}"]{rest};' for value in values.split()) + ")"


PARTS = {
    "hindu": 'nwr["amenity"="place_of_worship"]["religion"="hindu"]',
    "buddhist": 'nwr["amenity"="place_of_worship"]["religion"="buddhist"]',
    "no_or_other_religion": 'nwr["amenity"="place_of_worship"]["religion"!~"^(hindu|buddhist|christian|muslim)$"]',
    "monastery": 'nwr["amenity"="monastery"]',
    "building": _any_of("building", "temple monastery stupa shrine pagoda gompa chorten"),
    "historic": _any_of("historic", "temple monastery stupa shrine wayside_shrine chorten mani_wall"),
    "man_made": _any_of("man_made", "stupa chorten"),
    "religion_only": 'nwr["religion"~"hindu|buddhist|bon|kirat|jain"]["name"][!"amenity"]',
    # Every named one; describe() then keeps those whose name says temple, gumba and so on.
    "historic_by_name": f'nwr["historic"]["name"]{NOT_WORSHIP}',
    "attraction": f'nwr["tourism"="attraction"]["name"]{NOT_WORSHIP}',
}
# The count of what was left out is for these: everything mapped as a place of worship.
WORSHIP_PARTS = {"hindu", "buddhist", "no_or_other_religion", "monastery"}

KIND_TAGS = {
    "temple": {"temple", "pagoda"},
    "monastery": {"monastery", "gompa"},
    "stupa": {"stupa", "chorten"},
    "shrine": {"shrine", "wayside_shrine", "mani_wall", "mani", "lhatho"},
}
# With one of these, the feature is a shop, a road, a hill or a school that has a religion or a holy name.
SOMETHING_ELSE = ("shop", "office", "highway", "natural", "place", "waterway", "boundary", "public_transport", "leisure", "barrier", "water", "craft", "club", "healthcare")
LODGING = {"hotel", "guest_house", "hostel", "motel", "apartment", "information", "viewpoint", "camp_site", "museum", "picnic_site"}
GENERIC_NAME = re.compile(
    r"^(?:(?:the|a|small|big|old|new|stone|hindu|buddhist?|local|roadside|\d+|"
    r"temple|temples|mandir|tample|tempal|templ|mandhir|stupa|stupas|chorten|chortens|gumba|gompa|gonpa|gomba|monastery|shrine|vihar|chaitya|"
    r"mani|wall|area|wheel|wheels|prayer|than|and|gumbaa|gumpa|math|kuti|ashram|kani|gate|place|of|worship|group|buddhist|monast[eè]re|"
    r"मन्दिर|मंदिर|गुम्बा|स्तूप|स्तुप|चैत्य|थान|विहार|बिहार)[\s,/&.-]*)+$",
    re.IGNORECASE,
)
_DEVANAGARI = re.compile(r"[\u0900-\u097F]")
_LATIN = re.compile(r"[A-Za-z]")


def names_of(tags: dict[str, str]) -> tuple[str | None, str | None]:
    """(English or romanised name, Nepali name); None where a name only says "temple"."""
    plain = tags.get("name", "")
    # The first that is a real name: "name:en" is sometimes only "Temple".
    latin = [n for n in (tags.get("name:en", ""), plain if _LATIN.search(plain) else "") if n]
    english = next((n for n in latin if not GENERIC_NAME.match(n.strip())), "")
    nepali = tags.get("name:ne") or (plain if _DEVANAGARI.search(plain) else "")
    if not _DEVANAGARI.search(nepali):
        nepali = ""
    if english == nepali and _DEVANAGARI.search(english) and not re.search(r"[A-Za-z]{3}", english):
        english = ""
    clean = [re.sub(r"\s+", " ", n).strip() for n in (english, nepali)]
    return tuple(n if n and not GENERIC_NAME.match(n) else None for n in clean)  # type: ignore[return-value]


def _kind_from_tags(tags: dict[str, str]) -> str | None:
    values = [tags.get(k, "") for k in ("wayside_shrine", "man_made", "tower:type", "place_of_worship", "building", "historic")]
    if tags.get("amenity") == "monastery":
        values.append("monastery")
    for value in values:
        for kind, known in KIND_TAGS.items():
            if value in known and not (kind == "shrine" and value == "wayside_shrine" and tags.get("wayside_shrine") in KIND_TAGS["stupa"]):
                return kind
    return None


def describe(tags: dict[str, str]) -> tuple[dict[str, Any] | None, str]:
    """(kind, religion and where the religion came from) or (None, why it was left out)."""
    text = " | ".join(dict.fromkeys(tags[k] for k in ("name", "name:en", "name:ne", "alt_name") if tags.get(k)))
    worship = tags.get("amenity") in {"place_of_worship", "monastery"}
    if not worship and (tags.get("amenity") or tags.get("tourism") in LODGING or tags.get("landuse") == "cemetery" or any(tags.get(k) for k in SOMETHING_ELSE)):
        return None, "something_else"
    faith = rules.religion_from_tags(tags)
    named = rules.kind_from_name(text)
    if rules.OTHER_FAITH.search(text):
        return None, "other_faith"
    if rules.NEVER.search(text):
        return None, "name_says_something_else"
    if faith == "other":
        return None, "tags_and_name_disagree" if named else "other_faith"
    tagged = _kind_from_tags(tags)
    if named is None and tagged != "monastery" and rules.NOT_A_SITE.search(text):
        return None, "name_says_something_else"

    if named == "shrine" and not worship and tagged is None and not rules.THAN.search(text):
        return None, "kind_unknown"  # a king's statue or a show cave, not a place of worship

    kind = named or tagged
    if named in ("temple", "shrine") and tagged in ("stupa", "monastery"):
        kind = tagged
    from_name = rules.religion_from_name(text, kind)  # a stupa or gumba is Buddhist even without a name
    if kind is None and worship:
        if faith in ("hindu", "jain", "kirat") or (faith is None and from_name == "hindu"):
            kind = "temple"
        elif faith or from_name:
            kind = "unspecified"
    if kind is None:
        return None, "kind_unknown"
    if faith == "buddhist" and kind == "math":
        kind = "monastery"
    if faith == "hindu" and kind == "monastery" and not text:
        kind = "math"
    # A gumba or stupa tagged Hindu is a slip of the hand. So is a Shiva temple tagged Buddhist, or a Bon gompa.
    corrected = (
        (faith == "hindu" and from_name == "buddhist" and (named in ("monastery", "stupa") or kind == "stupa"))
        or (faith == "buddhist" and from_name == "bon")
        or (faith == "buddhist" and kind in ("temple", "shrine") and from_name == "hindu" and bool(rules.HINDU_CORE.search(text)))
    )
    religion = from_name if corrected or faith is None else faith
    return {"kind": kind, "religion": religion, "religion_from_name": int(bool(religion) and religion != faith)}, ""


def _key(name: str | None) -> str:
    """Spelling-tolerant form, so "Shiva Mandir" and "Shiv Temple" on one spot are the same place."""
    s = unicodedata.normalize("NFKD", (name or "").lower())
    s = re.sub(r"[\u0300-\u036f]", "", s)  # "Boudhanāth" is "Boudhanath"
    s = re.sub(r"\b(?:shree|shri|sri|mandir|temple|tample|mandhir|gumba|gompa|gonpa|monastery|stupa|the)\b|श्री|मन्दिर|मंदिर|गुम्बा", " ", s)
    s = re.sub(r"[^a-z\u0900-\u097f]", "", s)
    for a, b in (("sh", "s"), ("w", "b"), ("v", "b"), ("aa", "a"), ("ee", "i"), ("oo", "u")):
        s = s.replace(a, b)
    return re.sub(r"a+$", "", s)


def _metres(a: dict[str, Any], b: dict[str, Any]) -> float:
    dy = (a["_lat"] - b["_lat"]) * 111_320
    dx = (a["_lon"] - b["_lon"]) * 111_320 * math.cos(math.radians(a["_lat"]))
    return math.hypot(dx, dy)


def apply_corrections(
    rows: list[dict[str, Any]], corrections: dict[str, dict[str, Any]], elsewhere: set[str] = frozenset()  # type: ignore[assignment]
) -> tuple[list[dict[str, Any]], Counter[str], list[str]]:
    """Make the corrections that came from reading the records one by one.

    A correction holds only while the record has the name that was read; once somebody changes it on
    the map, the record speaks for itself again. "elsewhere" has the ids of records kept from the last
    run, so that a second copy of one of them stays out.
    """
    by_id = {r["id"]: r for r in rows}
    read_now = {r["id"]: r["name"] or r["name_ne"] for r in rows}  # before a merge below fills in a missing name
    done: Counter[str] = Counter()
    outdated = []
    gone = set()
    for key, fix in corrections.items():
        row = by_id.get(key)
        if row is None:
            continue
        if read_now[key] != fix["read_as"]:
            outdated.append(key)
            continue
        if "leave_out" in fix:
            gone.add(key)
            done["left_out"] += 1
        elif "same_as" in fix:
            twin = by_id.get(fix["same_as"])
            if twin is None and fix["same_as"] not in elsewhere:
                continue  # the other record is no longer there, so this one stands for the place
            gone.add(key)
            done["merged"] += 1
            for field in ("name", "name_ne", "wikidata") if twin else ():
                twin[field] = twin[field] or row[field]
        else:
            row.update({k: fix[k] for k in ("kind", "religion", "name", "name_ne") if k in fix})
            if "religion" in fix:
                row["religion_from_name"] = 1  # not what the map says
            done["changed"] += 1
    return [r for r in rows if r["id"] not in gone], done, outdated


def merge_duplicates(rows: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], int]:
    """Drop second copies: the same name within 50 m, or an unnamed building on a named site."""
    # The fullest record of a place comes first and is the one kept.
    rows = sorted(rows, key=lambda r: (not (r["name"] or r["name_ne"]), not r["wikidata"], not (r["name"] and r["name_ne"]), r["id"]))
    grid: dict[tuple[int, int], list[dict[str, Any]]] = {}
    kept, dropped = [], 0
    for row in rows:
        cell = (int(row["_lat"] * 1000), int(row["_lon"] * 1000))
        near = [o for i in (-1, 0, 1) for j in (-1, 0, 1) for o in grid.get((cell[0] + i, cell[1] + j), []) if _metres(row, o) <= SAME_PLACE_M]
        keys = {k for k in (_key(row["name"]), _key(row["name_ne"])) if k}
        twin = None
        for other in near:
            if keys and keys & {_key(other["name"]), _key(other["name_ne"])}:
                twin = other
            elif not keys and row["part"] == "building" and (other["name"] or other["name_ne"]) and other["kind"] == row["kind"] and _metres(row, other) <= 25:
                twin = other
            if twin:
                break
        if twin:
            dropped += 1
            for field in ("name", "name_ne", "wikidata"):
                twin[field] = twin[field] or row[field]
            continue
        grid.setdefault(cell, []).append(row)
        kept.append(row)
    return kept, dropped


def normalize(elements: list[dict[str, Any]], part: str, left_out: Counter[str]) -> list[dict[str, Any]]:
    rows = []
    for el in elements:
        tags, centre = el.get("tags") or {}, el.get("center") or el
        lat, lon = centre.get("lat"), centre.get("lon")
        if lat is None or lon is None:
            continue
        unit = local_unit_of(lat, lon)
        if unit is None:
            left_out["outside_nepal"] += 1
            continue
        found, reason = describe(tags)
        if found is None:
            left_out[reason] += 1
            continue
        name, name_ne = names_of(tags)
        wikidata = tags.get("wikidata", "")
        rows.append({
            "id": f"{el['type'][0]}{el['id']}", **found, "name": name, "name_ne": name_ne, "local_unit": unit,
            "wikidata": wikidata if re.fullmatch(r"Q\d+", wikidata) else None, "part": part,
            "_lat": float(lat), "_lon": float(lon),
        })
    return rows


def wikidata_sites(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The temples, monasteries and stupas among the heritage sites in the Wikidata snapshot."""
    rows = []
    for r in records:
        types = " | ".join(r.get("types") or []).lower()
        if not re.search(r"temple|monaster|gompa|stupa|pagoda|ashram|shikhara", types) or rules.OTHER_FAITH.search(r["label"]):
            continue
        text = " | ".join(n for n in (r["label"], r.get("label_ne")) if n)
        kind = rules.kind_from_name(text)
        if kind is None:
            kind = "stupa" if re.search("stupa|peace pagoda", types) else "monastery" if re.search("monaster|gompa", types) else "math" if "ashram" in types else "temple"
        faith = "hindu" if "hindu" in types else "buddhist" if "buddhist" in types else None
        religion = faith or rules.religion_from_name(text, kind)
        unit = local_unit_of(r["lat"], r["lon"])
        if unit is None:
            continue
        rows.append({
            "id": r["qid"], "kind": kind, "religion": religion, "religion_from_name": int(bool(religion) and not faith),
            "name": r["label"], "name_ne": r.get("label_ne"), "local_unit": unit, "wikidata": r["qid"], "part": "wikidata",
            "_lat": r["lat"], "_lon": r["lon"],
        })
    return rows


def add_wikidata(
    records: list[dict[str, Any]], extra: list[dict[str, Any]], linked_before: set[str] = frozenset()  # type: ignore[assignment]
) -> tuple[list[dict[str, Any]], int]:
    """Link Wikidata's sites to the mapped ones, and add those that nobody has mapped."""
    known = {r["wikidata"] for r in records if r["wikidata"]} | linked_before
    keyed = [(r, {k for k in (_key(r["name"]), _key(r["name_ne"])) if k}) for r in records]
    uses = Counter(k for _, keys in keyed for k in keys)
    added, linked = [], 0

    def same(site: dict[str, Any], keys: set[str], other: dict[str, Any], other_keys: set[str]) -> bool:
        if keys & other_keys:
            rare = any(uses[k] <= 2 and len(k) >= 6 for k in keys & other_keys)
            return _metres(site, other) <= (SAME_RARE_NAME_M if rare else SAME_WIKIDATA_M)
        # "Doleshwor" and "Doleshwor Mahadeva"; "Guhyeshwari" and "Guheshowari"
        alike = any(
            len(min(a, b, key=len)) >= 7 and (a.startswith(b) or b.startswith(a) or SequenceMatcher(None, a, b).ratio() >= 0.75)
            for a in keys for b in other_keys
        )
        return alike and _metres(site, other) <= SAME_WIKIDATA_M

    for site in extra:
        if site["wikidata"] in known:
            linked += 1
            continue
        keys = {k for k in (_key(site["name"]), _key(site["name_ne"])) if k}
        near = [r for r, other in keyed if abs(r["_lat"] - site["_lat"]) < 0.03 and abs(r["_lon"] - site["_lon"]) < 0.035 and same(site, keys, r, other)]
        if near:
            twin = min(near, key=lambda r: _metres(r, site))
            twin["wikidata"] = twin["wikidata"] or site["wikidata"]
            twin["name_ne"] = twin["name_ne"] or site["name_ne"]
            linked += 1
        else:
            added.append(site)
    return records + added, linked


def to_row(record: dict[str, Any]) -> list[Any]:
    record = {**record, "lat": round(record["_lat"], COORDINATE_DECIMALS), "lon": round(record["_lon"], COORDINATE_DECIMALS)}
    return [record[f] for f in FIELDS]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Sync temples, monasteries and stupas from OpenStreetMap and Wikidata.")
    parser.add_argument("--dry-run", action="store_true", help="Print the queries without sending them")
    args = parser.parse_args(argv)
    if args.dry_run:
        print("[DRY RUN] Servers: " + ", ".join(ENDPOINTS))
        for name, part in PARTS.items():
            print(f"[DRY RUN] {name}: {build_query(part)}")
        return 0

    started = time.monotonic()
    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    previous = read_json(OUTPUT)
    old_meta = previous.get("metadata") or {}
    collected: dict[str, str] = dict(old_meta.get("parts_collected_utc") or {})
    part_at = FIELDS.index("part")
    fresh: dict[str, dict[str, Any]] = {}
    kept_rows: list[list[Any]] = []
    left_out: Counter[str] = Counter()
    failed = []
    for part, selector in PARTS.items():
        try:
            if time.monotonic() - started > BUDGET_S:
                raise OSError("no time left for this part")
            data, endpoint = fetch(build_query(selector))
        except OSError as exc:
            failed.append(part)
            print(f"[ERROR] OpenStreetMap, {part}: {exc}", file=sys.stderr, flush=True)
            kept_rows += [r for r in previous.get("sites", []) if r[part_at] == part]
            continue
        elements = [e for e in data.get("elements", []) if f"{e['type'][0]}{e['id']}" not in fresh]
        rows = normalize(elements, part, left_out if part in WORSHIP_PARTS else Counter())
        fresh.update((r["id"], r) for r in rows)
        collected[part] = now
        print(f"{part}: {len(rows)} of {len(elements)} from {endpoint.split('/')[2]}", flush=True)

    if len(failed) == len(PARTS):
        print("[ERROR] OpenStreetMap: nothing could be collected. The previous register is unchanged.", file=sys.stderr)
        return 1
    everything = list(fresh.values()) + wikidata_sites(read_json(WIKIDATA).get("records", []))
    corrected, by_hand, outdated = apply_corrections(everything, read_json(CORRECTIONS).get("sites", {}), {r[0] for r in kept_rows})
    if outdated:
        print(f"Changed on the map since they were read, so no longer corrected: {', '.join(outdated)}", flush=True)
    records, merged = merge_duplicates([r for r in corrected if r["part"] != "wikidata"])
    # The rows kept for a failed part may already be linked to Wikidata; do not add those sites again.
    linked_before = {r[FIELDS.index("wikidata")] for r in kept_rows} - {None}
    records, linked = add_wikidata(records, [r for r in corrected if r["part"] == "wikidata"], linked_before)
    ids = {r["id"] for r in records}
    rows = [to_row(r) for r in records] + [r for r in kept_rows if r[0] not in ids]
    rows.sort(key=lambda r: (r[FIELDS.index("local_unit")], r[1], r[0]))
    if len(rows) < max(MINIMUM, 0.8 * old_meta.get("record_count", 0)):
        print(f"[ERROR] OpenStreetMap: only {len(rows)} sites, which looks wrong. Nothing written.", file=sys.stderr)
        return 1
    kinds = Counter(r[1] for r in rows)
    write_if_changed(
        OUTPUT,
        {
            "source": "OpenStreetMap contributors, via Overpass; Wikidata (CC0) for sites not mapped there",
            "source_url": "https://www.openstreetmap.org/copyright",
            "license": "ODbL 1.0",
            "synced_at_utc": min(collected[p] for p in PARTS if p in collected),  # the oldest part, so the age shown is honest
            "parts_collected_utc": collected,
            "note": "Positions are rounded to 0.01 degree (about 1 km). Kinds come from map tags and names, not from a visit. Records were read one by one on 25 December 2026, not since. Not a complete list.",
            "kind_counts": {k: kinds[k] for k in rules.KINDS},
            "left_out": dict(sorted(left_out.items())) if not failed else old_meta.get("left_out", {}),
            "duplicates_merged": merged if not failed else old_meta.get("duplicates_merged", 0),
            "corrected_by_hand": {k: by_hand[k] for k in ("changed", "merged", "left_out")} if not failed else old_meta.get("corrected_by_hand", {}),
            "linked_to_wikidata": linked,
            "fields": FIELDS,
        },
        "sites",
        rows,
    )
    print(f"[OK] {len(rows)} sacred sites {dict(kinds)}; {merged} duplicates merged; left out {dict(left_out)}.")
    if failed:
        print(f"[ERROR] OpenStreetMap: could not refresh {', '.join(failed)}.", file=sys.stderr)
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())

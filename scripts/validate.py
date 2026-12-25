#!/usr/bin/env python3
"""
Dharohar Nepal · Automated Heritage Observatory QA Gate (Python 3.12 stdlib only)

Validates:
  1. Geographic boundaries: 77 districts (data/geo/districts.json) and
     753 local levels + 22 protected/special areas = 775 admin3 units (data/geo/local_units.json).
  2. Strict UTF-8 JSON parsing & non-empty integrity across all data/**/*.json files.
  3. Nepal WGS 84 bounding box compliance (26.25 <= lat <= 30.55, 79.95 <= lon <= 88.32)
     on every coordinate pair & GeoJSON geometry under data/.
  4. NSO Census 2021 reconciliation: 6 language families sum exactly to 29,164,578 & 124 mother tongues.
  5. KVWSMB 2019 Hiti & Pokhari survey reconciliation: 224 + 255 + 94 == 573 hitis; 193 + 40 == 233 pokharis.
  6. Open Archives directory schema (>= 36 entries across 6 categories, unique IDs, https URLs).
  7. ES modules under js/ exist and expose required browser-native exports.
  8. All 3 GitHub Actions workflows and 6 Citizen-Science Issue Forms exist and are non-empty.
  9. Every point in a record that names a district lies in that district.
 10. Every repatriation case has a known status and at least one dated source.
 11. Links to the issue forms only use field ids and options that the form has.
 12. Weekly snapshots (when present) have the expected shape, and the offline file list in
     sw.js matches the files the site loads.
 13. The register of temples, stupas and monasteries: known kinds, municipalities that exist,
     positions no finer than about 1 km, and monastery totals that add up.

Usage:
    python scripts/validate.py
    python scripts/validate.py --max-age-days 21

With --max-age-days N it checks only how old each source's snapshot is, and exits 1 if any
is older or missing. The weekly workflow runs this last, so that a dead source is noticed.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import build_sw
import sacred_sites
import sync_osm_hiti
import sync_sacred_sites
from nepal_common import district_of

REPO_ROOT = Path(__file__).resolve().parent.parent

NEPAL_LAT_MIN = 26.25
NEPAL_LAT_MAX = 30.55
NEPAL_LON_MIN = 79.95
NEPAL_LON_MAX = 88.32

EXPECTED_DISTRICTS = 77
EXPECTED_LOCAL_LEVELS = 753
EXPECTED_PROTECTED_SPECIAL = 22
EXPECTED_TOTAL_UNITS = 775
EXPECTED_CENSUS_2021_POP = 29_164_578
EXPECTED_CENSUS_2021_LANGS = 124
EXPECTED_KVWSMB_HITIS = (224, 255, 94, 573)
EXPECTED_KVWSMB_POKHARIS = (193, 40, 233)

REQUIRED_JS_EXPORTS: dict[str, list[str]] = {
    "js/app.js": ["navigate"],
    "js/core/heritageCore.js": [
        "REPO_SLUG",
        "adToBs",
        "adToNs",
        "isInsideNepal",
        "escapeHtml",
        "generateGitHubIssueUrl",
        "fetchWikidataNepalHeritage",
        "fetchWikipediaSummary",
        "fetchWikimediaCommonsImages",
        "fetchUnescoNepal",
    ],
    "js/core/mapEngine.js": ["projectPoint", "loadNepalGeo", "createNepalMap"],
    "js/core/charts.js": [
        "renderBarChart",
        "renderStackedBar",
        "renderChronoTimeline",
        "renderHitiCrossSection",
        "renderCalendarMatrix",
    ],
    "js/core/lunarCalendar.js": ["lunarDate", "nextLunarDate"],
    "js/core/festivalCalendar.js": ["upcomingFestivals", "toIcs"],
    "js/core/sacredSites.js": ["fold", "readSites", "readMonuments", "matches", "toDots", "coverage"],
    "js/modules/sacred.js": ["renderSacredHub"],
    "js/modules/openSites.js": ["renderOpenSites"],
    "js/modules/overview.js": ["renderOverviewHub"],
    "js/modules/architecture.js": ["renderArchitectureHub"],
    "js/modules/epigraphy.js": ["renderEpigraphyHub"],
    "js/modules/living.js": ["renderLivingHub"],
    "js/modules/commons.js": ["renderCommonsHub"],
    "js/modules/archives.js": ["renderArchivesHub"],
}

REQUIRED_WORKFLOWS = [
    ".github/workflows/deploy-pages.yml",
    ".github/workflows/sync-heritage-data.yml",
    ".github/workflows/validate-pr.yml",
]

REQUIRED_ISSUE_FORMS = [
    ".github/ISSUE_TEMPLATE/hiti-condition-log.yml",
    ".github/ISSUE_TEMPLATE/monument-hazard-report.yml",
    ".github/ISSUE_TEMPLATE/inscription-epigraphy.yml",
    ".github/ISSUE_TEMPLATE/festival-craft-record.yml",
    ".github/ISSUE_TEMPLATE/language-oral-record.yml",
    ".github/ISSUE_TEMPLATE/repatriation-pedestal-link.yml",
]

SNAPSHOTS = {
    "Wikidata": ("data/archives/live_wikidata_snapshot.json", "records", {"qid", "label", "district", "lat", "lon"}),
    "UNESCO": ("data/architecture/live_unesco_snapshot.json", "properties", {"id_no", "name", "points"}),
    "OpenStreetMap": ("data/architecture/live_osm_hiti_snapshot.json", "features", {"osm_id", "category", "name", "lat", "lon"}),
    # These two are rows of values; metadata.fields names the columns.
    "Sacred sites": ("data/sacred/live_sacred_sites_snapshot.json", "sites", {"id", "kind", "religion", "name", "name_ne", "local_unit", "lat", "lon"}),
    "Monument lists": ("data/sacred/live_monument_lists_snapshot.json", "monuments", {"number", "kind", "name", "district", "page"}),
}
# The sources that are collected in parts, each of which can fail on its own.
PARTS_OF = {"OpenStreetMap": sync_osm_hiti.PARTS, "Sacred sites": sync_sacred_sites.PARTS}
SITE_CORRECTIONS = "scripts/reference/sacred_site_corrections.json"
MONASTERY_COUNTS = "data/sacred/monastery_register_counts.json"

REPATRIATION_STATUSES = {
    "Reinstalled In-Situ",
    "Returned (Museum / Vihara)",
    "With Community (Reinstatement Pending)",
    "Pending / Active Campaign",
}

# Datasets whose records carry one district and one point, and are checked against each other.
LOCATED_RECORDS = {
    "data/architecture/monuments_unesco.json",
    "data/architecture/hiti_water_commons.json",
    "data/epigraphy/inscriptions.json",
    "data/commons/repatriation_insitu.json",
}

REQUIRED_SHELL_FILES = [
    "index.html",
    "css/style.css",
    "sw.js",
    "manifest.webmanifest",
]


def is_inside_nepal(lat: float, lon: float) -> bool:
    if not (math.isfinite(lat) and math.isfinite(lon)):
        return False
    return NEPAL_LAT_MIN <= lat <= NEPAL_LAT_MAX and NEPAL_LON_MIN <= lon <= NEPAL_LON_MAX


def _walk_geojson_coords(coords: Any, path_label: str, errors: list[str], checked: list[int]) -> None:
    if not isinstance(coords, list) or not coords:
        return
    if isinstance(coords[0], (int, float)) and len(coords) >= 2 and isinstance(coords[1], (int, float)):
        lon, lat = float(coords[0]), float(coords[1])
        checked[0] += 1
        if not is_inside_nepal(lat, lon):
            errors.append(f"GeoJSON coordinate out of Nepal bbox in {path_label}: lat={lat}, lon={lon}")
    else:
        for item in coords:
            _walk_geojson_coords(item, path_label, errors, checked)


def _walk_object_coords(obj: Any, path_label: str, errors: list[str], checked: list[int]) -> None:
    if isinstance(obj, dict):
        if (
            "lat" in obj
            and "lon" in obj
            and isinstance(obj["lat"], (int, float))
            and isinstance(obj["lon"], (int, float))
            and not isinstance(obj["lat"], bool)
            and not isinstance(obj["lon"], bool)
        ):
            lat, lon = float(obj["lat"]), float(obj["lon"])
            checked[0] += 1
            if not is_inside_nepal(lat, lon):
                errors.append(f"Coordinate out of Nepal bbox at {path_label}: lat={lat}, lon={lon}")
        if obj.get("type") in {"Point", "MultiPoint", "LineString", "MultiLineString", "Polygon", "MultiPolygon"} and "coordinates" in obj:
            _walk_geojson_coords(obj["coordinates"], path_label, errors, checked)
        for key, val in obj.items():
            if key == "coordinates":
                continue
            _walk_object_coords(val, f"{path_label}.{key}", errors, checked)
    elif isinstance(obj, list):
        for idx, item in enumerate(obj):
            _walk_object_coords(item, f"{path_label}[{idx}]", errors, checked)


def _reject_nan(constant: str) -> None:
    raise ValueError(f"Non-standard JSON constant not allowed: {constant}")


def _district_name(value: str) -> str:
    """First word of a district label, folding the spellings in use ('Kavre', 'Kabhrepalanchok')."""
    name = re.split(r"[ (,/&]", value.strip().lower())[0]
    return {"kavrepalanchok": "kavre", "kabhrepalanchok": "kavre", "kapilvastu": "kapilbastu", "makawanpur": "makwanpur"}.get(name, name)


def check_districts(parsed: dict[str, Any]) -> tuple[int, list[str]]:
    """Compare each record's stated district with the one its point falls in."""
    checked, errors = 0, []

    def walk(obj: Any, rel: str) -> None:
        nonlocal checked
        if isinstance(obj, list):
            for item in obj:
                walk(item, rel)
        elif isinstance(obj, dict):
            place = obj if "lat" in obj else obj.get("coordinates") if isinstance(obj.get("coordinates"), dict) else None
            if isinstance(obj.get("district"), str) and place and isinstance(place.get("lat"), (int, float)):
                found = district_of(place["lat"], place["lon"])
                checked += 1
                # "Palpa (Palpa-Gulmi-Syangja confluence)" is right in any district it names.
                if not found or _district_name(found[0]) not in obj["district"].lower().replace("kabhre", "kavre").replace("kapilvastu", "kapilbastu"):
                    errors.append(f"{rel}: {obj.get('id') or obj.get('name')} says {obj['district']} but its point is in {found}")
            for value in obj.values():
                walk(value, rel)

    for rel in sorted(LOCATED_RECORDS):
        walk(parsed.get(rel), rel)
    return checked, errors


def check_repatriation(ledger: dict[str, Any]) -> list[str]:
    errors = []
    for case in ledger.get("cases", []):
        if case.get("status") not in REPATRIATION_STATUSES:
            errors.append(f"repatriation {case.get('id')}: unknown status {case.get('status')!r}")
        sources = case.get("sources") or []
        if not sources or not all(str(s.get("url", "")).startswith("https://") and s.get("title") and s.get("date") for s in sources):
            errors.append(f"repatriation {case.get('id')}: every case needs a source with title, https url and date")
        day = case.get("reinstalledOn")
        if day is not None and not (
            case.get("status") == "Reinstalled In-Situ" and re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(day))
        ):
            errors.append(f"repatriation {case.get('id')}: reinstalledOn needs a YYYY-MM-DD date and status Reinstalled In-Situ")
    return errors


def check_readme_counts(ledger: dict[str, Any], readme: str) -> list[str]:
    """The README repeats the ledger's totals, so they must agree with it."""
    count = Counter(case.get("status") for case in ledger.get("cases", []))
    expected = (
        f"({count['Reinstalled In-Situ']} back in place, "
        f"{count['With Community (Reinstatement Pending)']} with its community, "
        f"{count['Returned (Museum / Vihara)']} held in Nepal, "
        f"{count['Pending / Active Campaign']} not yet returned"
    )
    return [] if expected in readme else [f"README.md: repatriation totals should read {expected}"]


def form_fields(text: str) -> dict[str, list[str]]:
    """{field id: its options, or []} for one GitHub issue form (no YAML library needed)."""
    fields = {}
    for block in re.split(r"\n\s*- type: ", text)[1:]:
        field = re.search(r"^\s*id:\s*(\w+)", block, re.MULTILINE)
        if field:
            options = re.search(r"options:\n((?:\s+- (?!label:).*\n?)+)", block)
            lines = options.group(1).strip().splitlines() if options else []
            fields[field.group(1)] = [line.strip()[2:].strip("\"'") for line in lines]
    return fields


def check_issue_links(repo_root: Path) -> list[str]:
    """GitHub silently drops a value whose field id or option the form does not have."""
    errors = []
    forms = {Path(rel).name: form_fields((repo_root / rel).read_text(encoding="utf-8")) for rel in REQUIRED_ISSUE_FORMS}
    call = re.compile(r"generateGitHubIssueUrl\(\s*'([\w.-]+\.yml)',\s*(?:`[^`]*`|'[^']*'),?\s*(\{.*?\n?\s*\})?\s*\)", re.DOTALL)
    for path in sorted((repo_root / "js").rglob("*.js")):
        for form, params in call.findall(path.read_text(encoding="utf-8")):
            if form not in forms:
                errors.append(f"{path.name}: link to a form that does not exist: {form}")
                continue
            for key, literal in re.findall(r"(\w+):\s*(?:'([^']*)')?", params):
                if key not in forms[form]:
                    errors.append(f"{path.name}: {form} has no field {key!r}")
                elif literal and forms[form][key] and literal not in forms[form][key]:
                    errors.append(f"{path.name}: {form} field {key} has no option {literal!r}")
    return errors


def check_snapshots(parsed: dict[str, Any]) -> tuple[list[str], list[str]]:
    present, errors = [], []
    for name, (rel, key, required) in SNAPSHOTS.items():
        if rel not in parsed:
            continue
        rows = parsed[rel].get(key) or []
        when = (parsed[rel].get("metadata") or {}).get("synced_at_utc")
        if rows and isinstance(rows[0], list):
            fields = parsed[rel]["metadata"].get("fields", [])
            rows = [dict(zip(fields, row)) if len(row) == len(fields) else {} for row in rows]
        if not rows or not when:
            errors.append(f"{rel}: no records or no collection time")
        elif missing := [r for r in rows if not required <= set(r)]:
            errors.append(f"{rel}: {len(missing)} records lack one of {sorted(required)}")
        else:
            present.append(f"{name} {len(rows)}")
    return present, errors


def check_historic_places(parsed: dict[str, Any]) -> list[str]:
    """No private homes, people, statues or exact positions among the historic places from OpenStreetMap."""
    rel, key, _ = SNAPSHOTS["OpenStreetMap"]
    rows = [r for r in (parsed.get(rel) or {}).get(key, []) if r["category"] != "hiti"]
    errors = []
    if odd := [r["osm_id"] for r in rows if not sync_osm_hiti.is_listed(r["category"], " | ".join(n for n in (r["name"], r.get("name_ne")) if n), r.get("historic"), r.get("wikidata"))]:
        errors.append(f"{rel}: {len(odd)} records are not historic places by the rules in sync_osm_hiti.py, such as {odd[0]}")
    if fine := [r["osm_id"] for r in rows if any(round(r[c], 2) != r[c] for c in ("lat", "lon"))]:
        errors.append(f"{rel}: {len(fine)} positions are finer than 0.01 degree, such as {fine[0]}")
    return errors


def check_site_corrections(parsed: dict[str, Any]) -> list[str]:
    """Each hand correction says one thing, and it shows in the register while the record has the name that was read."""
    path = REPO_ROOT / SITE_CORRECTIONS
    snapshot = parsed.get(SNAPSHOTS["Sacred sites"][0])
    if not path.is_file() or not snapshot:
        return []
    fixes = json.loads(path.read_text(encoding="utf-8"))["sites"]
    fields = snapshot["metadata"]["fields"]
    rows = {row[0]: dict(zip(fields, row)) for row in snapshot[SNAPSHOTS["Sacred sites"][1]]}
    errors = []
    for key, fix in fixes.items():
        what = set(fix) - {"read_as", "why"}
        if "read_as" not in fix or not (what in ({"leave_out"}, {"same_as"}) or (what and what <= {"kind", "religion", "name", "name_ne"})):
            errors.append(f"{SITE_CORRECTIONS}: {key} must have read_as, and leave_out, same_as or the corrected values")
        elif fix.get("kind", "temple") not in sacred_sites.KINDS or fix.get("religion") not in {None, *sacred_sites.RELIGIONS}:
            errors.append(f"{SITE_CORRECTIONS}: {key} has an unknown kind or religion")
        elif "same_as" in fix and ("same_as" in fixes.get(fix["same_as"], {}) or "leave_out" in fixes.get(fix["same_as"], {})):
            errors.append(f"{SITE_CORRECTIONS}: {key} points to {fix['same_as']}, which is itself taken out")
        elif key in rows and what & {"leave_out", "same_as"} and (rows[key]["name"] or rows[key]["name_ne"]) == fix["read_as"]:
            if "leave_out" in what or fix["same_as"] in rows:
                errors.append(f"{SITE_CORRECTIONS}: {key} is still in the register; run scripts/sync_sacred_sites.py")
    return errors


def check_sacred_sites(parsed: dict[str, Any]) -> list[str]:
    """The rows of the two registers under data/sacred/, and the monastery totals."""
    errors = []
    units = parsed.get("data/geo/local_units.json", {}).get("units", {})
    districts = {f["properties"]["name"] for f in parsed.get("data/geo/districts.json", {}).get("features", [])}
    for name in ("Sacred sites", "Monument lists"):
        rel, key, _ = SNAPSHOTS[name]
        snapshot = parsed.get(rel)
        if not snapshot:
            continue
        meta = snapshot["metadata"]
        rows = [dict(zip(meta["fields"], row)) for row in snapshot[key]]
        kinds = Counter(r["kind"] for r in rows)
        if odd := set(kinds) - set(sacred_sites.KINDS):
            errors.append(f"{rel}: unknown kinds {sorted(odd)}")
        if odd := {r["religion"] for r in rows} - {None, *sacred_sites.RELIGIONS}:
            errors.append(f"{rel}: unknown religions {sorted(odd)}")
        if {k: n for k, n in meta["kind_counts"].items() if n} != dict(kinds) or meta["record_count"] != len(rows):
            errors.append(f"{rel}: the totals in the metadata do not match the rows")
        if name == "Monument lists":
            continue
        if len({r["id"] for r in rows}) != len(rows):
            errors.append(f"{rel}: the same id appears twice")
        if lost := {r["local_unit"] for r in rows} - set(units):
            errors.append(f"{rel}: {len(lost)} unknown municipality codes, such as {sorted(lost)[0]}")
        # CONTRIBUTING.md: never publish the exact place of an unguarded shrine.
        if fine := [r["id"] for r in rows if any(round(r[c], 2) != r[c] for c in ("lat", "lon"))]:
            errors.append(f"{rel}: {len(fine)} positions are finer than 0.01 degree, such as {fine[0]}")
    errors += check_site_corrections(parsed) + check_historic_places(parsed)
    register = parsed.get(MONASTERY_COUNTS)
    if register:
        counts, meta = register["registered"], register["metadata"]
        if set(counts) != districts:
            errors.append(f"{MONASTERY_COUNTS}: the districts are not the 77 on the map")
        if sum(counts.values()) + meta["without_district"] != meta["total_registered"]:
            errors.append(f"{MONASTERY_COUNTS}: the districts do not add up to the total")
    return errors


def stale_sources(repo_root: Path, max_age_days: float) -> list[str]:
    now, late = datetime.now(timezone.utc), []
    for name, (rel, _, _) in SNAPSHOTS.items():
        path = repo_root / rel
        if not path.is_file():
            late.append(f"{name}: no snapshot has ever been collected")
            continue
        metadata = json.loads(path.read_text(encoding="utf-8"))["metadata"]
        parts = PARTS_OF.get(name, {})
        if missing := set(parts) - set(metadata.get("parts_collected_utc") or parts):
            late.append(f"{name}: never collected {', '.join(sorted(missing))}")
        when = datetime.fromisoformat(metadata["synced_at_utc"])
        age = (now - when).total_seconds() / 86400
        if age > max_age_days:
            late.append(f"{name}: last collected {age:.0f} days ago ({when:%Y-%m-%d})")
    return late


def run_validation(repo_root: Path = REPO_ROOT) -> tuple[list[str], list[str]]:
    """Run all QA checks and return (passed_checks, errors)."""
    passed: list[str] = []
    errors: list[str] = []

    data_dir = repo_root / "data"
    if not data_dir.is_dir():
        errors.append(f"Missing data/ directory at {data_dir}")
        return passed, errors

    # 1. Parse every JSON file under data/ strictly as UTF-8 & check Nepal bounding box
    json_files = sorted(data_dir.rglob("*.json"))
    if not json_files:
        errors.append("No JSON files found under data/")
        return passed, errors

    parsed_cache: dict[str, Any] = {}
    coord_counter = [0]
    for path in json_files:
        rel = path.relative_to(repo_root).as_posix()
        try:
            raw_text = path.read_text(encoding="utf-8")
            if not raw_text.strip():
                errors.append(f"Empty JSON file: {rel}")
                continue
            payload = json.loads(raw_text, parse_constant=_reject_nan)
            if not payload:
                errors.append(f"Empty JSON payload: {rel}")
                continue
            parsed_cache[rel] = payload
            _walk_object_coords(payload, rel, errors, coord_counter)
        except Exception as exc:  # noqa: BLE001
            errors.append(f"Invalid UTF-8 JSON in {rel}: {exc}")

    passed.append(f"Parsed {len(parsed_cache)}/{len(json_files)} UTF-8 JSON files under data/ cleanly")
    passed.append(f"Checked {coord_counter[0]} coordinate points against Nepal bbox [{NEPAL_LAT_MIN}..{NEPAL_LAT_MAX}°N, {NEPAL_LON_MIN}..{NEPAL_LON_MAX}°E]")

    # 2. Districts GeoJSON (EXACTLY 77 districts)
    dist_key = "data/geo/districts.json"
    if dist_key not in parsed_cache:
        errors.append(f"Missing required boundary file: {dist_key}")
    else:
        feats = parsed_cache[dist_key].get("features", [])
        if len(feats) != EXPECTED_DISTRICTS:
            errors.append(f"{dist_key}: expected exactly {EXPECTED_DISTRICTS} districts, found {len(feats)}")
        else:
            provs = {f.get("properties", {}).get("province") for f in feats}
            if len(provs) != 7:
                errors.append(f"{dist_key}: expected 7 provinces, found {len(provs)} ({sorted(map(str, provs))})")
            else:
                passed.append(f"{dist_key}: exactly 77 districts across 7 provinces verified")

    # 3. Local units JSON (EXACTLY 753 local levels + 22 protected/special areas = 775 total)
    lu_key = "data/geo/local_units.json"
    if lu_key not in parsed_cache:
        errors.append(f"Missing required local unit file: {lu_key}")
    else:
        lu_data = parsed_cache[lu_key]
        units = lu_data.get("units", {})
        if isinstance(units, dict):
            unit_vals = list(units.values())
        elif isinstance(units, list):
            unit_vals = units
        else:
            unit_vals = []

        ll_count = sum(1 for u in unit_vals if u.get("is_local_level") is True)
        pa_count = sum(1 for u in unit_vals if u.get("is_local_level") is False)
        total_count = len(unit_vals)

        if ll_count != EXPECTED_LOCAL_LEVELS or pa_count != EXPECTED_PROTECTED_SPECIAL or total_count != EXPECTED_TOTAL_UNITS:
            errors.append(
                f"{lu_key}: expected {EXPECTED_LOCAL_LEVELS} local levels + {EXPECTED_PROTECTED_SPECIAL} protected/special areas "
                f"({EXPECTED_TOTAL_UNITS} total), found {ll_count} + {pa_count} ({total_count} total)"
            )
        else:
            counts_meta = lu_data.get("counts", {})
            if (
                counts_meta.get("local_levels") != EXPECTED_LOCAL_LEVELS
                or counts_meta.get("other") != EXPECTED_PROTECTED_SPECIAL
                or counts_meta.get("units") != EXPECTED_TOTAL_UNITS
            ):
                errors.append(f"{lu_key}: counts metadata mismatch: {counts_meta}")
            else:
                passed.append(f"{lu_key}: exactly 753 local levels + 22 protected/special areas (775 total) verified")

    # 4. NSO Census 2021 Language Families reconciliation == 29,164,578 and 124 mother tongues
    lang_key = "data/epigraphy/languages_census2021.json"
    if lang_key not in parsed_cache:
        errors.append(f"Missing required language dataset: {lang_key}")
    else:
        lang_data = parsed_cache[lang_key]
        families = lang_data.get("families", [])
        meta = lang_data.get("metadata", {})
        fam_speakers = sum(int(f.get("speakers", 0)) for f in families)
        fam_langs = sum(int(f.get("languagesCount", 0)) for f in families)
        meta_pop = int(meta.get("totalPopulation", -1))
        meta_langs = int(meta.get("totalLanguages", -1))
        if fam_speakers != EXPECTED_CENSUS_2021_POP or meta_pop != EXPECTED_CENSUS_2021_POP:
            errors.append(
                f"{lang_key}: Census 2021 speakers sum={fam_speakers}, metadata={meta_pop}, expected {EXPECTED_CENSUS_2021_POP}"
            )
        elif fam_langs != EXPECTED_CENSUS_2021_LANGS or meta_langs != EXPECTED_CENSUS_2021_LANGS:
            errors.append(
                f"{lang_key}: Census 2021 languages sum={fam_langs}, metadata={meta_langs}, expected {EXPECTED_CENSUS_2021_LANGS}"
            )
        else:
            passed.append(f"{lang_key}: 6 language families reconcile exactly to 29,164,578 speakers & 124 mother tongues")

    # 5. KVWSMB 2019 Hiti (224 + 255 + 94 == 573) & Pokhari (193 + 40 == 233) reconciliation
    hiti_key = "data/architecture/hiti_water_commons.json"
    if hiti_key not in parsed_cache:
        errors.append(f"Missing required water commons dataset: {hiti_key}")
    else:
        kvw = parsed_cache[hiti_key].get("kvwsmb2019", {})
        h = kvw.get("hitis", {})
        p = kvw.get("pokharis", {})
        h_tuple = (
            int(h.get("activelyFlowing", -1)),
            int(h.get("seasonalDryNonFunctional", -1)),
            int(h.get("vanishedPerished", -1)),
            int(h.get("total", -1)),
        )
        p_tuple = (
            int(p.get("remaining", -1)),
            int(p.get("perished", -1)),
            int(p.get("total", -1)),
        )
        if h_tuple != EXPECTED_KVWSMB_HITIS or sum(h_tuple[:3]) != h_tuple[3]:
            errors.append(f"{hiti_key}: KVWSMB 2019 Hiti breakdown mismatch: {h_tuple}, expected {EXPECTED_KVWSMB_HITIS}")
        elif p_tuple != EXPECTED_KVWSMB_POKHARIS or sum(p_tuple[:2]) != p_tuple[2]:
            errors.append(f"{hiti_key}: KVWSMB 2019 Pokhari breakdown mismatch: {p_tuple}, expected {EXPECTED_KVWSMB_POKHARIS}")
        else:
            passed.append(f"{hiti_key}: KVWSMB 2019 Hiti (224+255+94=573) & Pokhari (193+40=233) reconciled")

    # 6. Open Archives directory verification
    arch_key = "data/archives/open_archives_apis.json"
    if arch_key not in parsed_cache:
        errors.append(f"Missing required archives directory: {arch_key}")
    else:
        entries = parsed_cache[arch_key].get("entries", [])
        ids = [e.get("id") for e in entries]
        cats = {e.get("category") for e in entries}
        bad_urls = [e.get("id") for e in entries if not str(e.get("url", "")).startswith("https://")]
        if len(entries) < 36:
            errors.append(f"{arch_key}: expected >= 36 open heritage archive entries, found {len(entries)}")
        elif len(set(ids)) != len(ids):
            errors.append(f"{arch_key}: duplicate entry IDs detected")
        elif len(cats) != 6:
            errors.append(f"{arch_key}: expected 6 archive categories, found {len(cats)}")
        elif bad_urls:
            errors.append(f"{arch_key}: entries without https:// URL: {bad_urls}")
        else:
            passed.append(f"{arch_key}: {len(entries)} verified archive/API entries across 6 categories")

    # 7. ES modules exist & expose required exports
    export_re = re.compile(r"export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z0-9_]+)")
    for rel_js, req_exports in REQUIRED_JS_EXPORTS.items():
        js_path = repo_root / rel_js
        if not js_path.is_file():
            errors.append(f"Missing ES module: {rel_js}")
            continue
        text = js_path.read_text(encoding="utf-8")
        found = set(export_re.findall(text))
        missing = [sym for sym in req_exports if sym not in found]
        if missing:
            errors.append(f"{rel_js}: missing required exports: {missing}")
    passed.append(f"Verified all {len(REQUIRED_JS_EXPORTS)} browser-native ES modules and required exports")

    # 8. GitHub Workflows, 6 Issue Forms & Static Shell files
    for rel_file in REQUIRED_WORKFLOWS + REQUIRED_ISSUE_FORMS + REQUIRED_SHELL_FILES:
        p = repo_root / rel_file
        if not p.is_file() or not p.read_text(encoding="utf-8").strip():
            errors.append(f"Missing or empty required file: {rel_file}")
    passed.append(
        f"Verified {len(REQUIRED_WORKFLOWS)} GitHub workflows, {len(REQUIRED_ISSUE_FORMS)} Citizen-Science Issue Forms, and {len(REQUIRED_SHELL_FILES)} static shell files"
    )

    # 9-12. Places, sources, issue links, snapshots and the offline list
    checked, found = check_districts(parsed_cache)
    errors += found
    passed.append(f"Compared {checked} record positions with the district each record names")
    ledger = parsed_cache.get("data/commons/repatriation_insitu.json", {})
    errors += check_repatriation(ledger)
    errors += check_readme_counts(ledger, (repo_root / "README.md").read_text(encoding="utf-8"))
    passed.append(f"Checked status and sources of {len(ledger.get('cases', []))} repatriation cases")
    errors += check_issue_links(repo_root)
    passed.append("Checked issue-form links against the fields each form has")
    present, found = check_snapshots(parsed_cache)
    errors += found
    passed.append(f"Weekly snapshots: {', '.join(present) or 'none collected yet'}")
    if not found:
        errors += check_sacred_sites(parsed_cache)
        passed.append("Checked kinds, municipalities, rounding and totals of the sacred-site registers")
    worker = (repo_root / "sw.js").read_text(encoding="utf-8")
    if build_sw.render(worker, repo_root) != worker:
        errors.append("sw.js: the offline file list is out of date. Run: python scripts/build_sw.py")
    passed.append("Compared the offline file list in sw.js with the files on disk")

    return passed, errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate the Dharohar Nepal repository.")
    parser.add_argument("--max-age-days", type=float, help="Only check that no source is older than this.")
    args = parser.parse_args(argv)
    if args.max_age_days is not None:
        late = stale_sources(REPO_ROOT, args.max_age_days)
        for line in late:
            print(f"  [LATE] {line}", file=sys.stderr)
        if not late:
            print(f"Every source was collected within the last {args.max_age_days:g} days.")
        return 1 if late else 0

    print("=== Dharohar Nepal · Living Heritage Observatory QA Gate ===")
    passed, errors = run_validation(REPO_ROOT)
    for msg in passed:
        print(f"  [PASS] {msg}")
    if errors:
        print(f"\nQA FAILED with {len(errors)} error(s):", file=sys.stderr)
        for err in errors:
            print(f"  [FAIL] {err}", file=sys.stderr)
        return 1
    print("\nALL QA CHECKS PASSED (exit 0).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

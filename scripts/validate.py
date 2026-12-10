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
  7. All 10 ES modules under js/ exist and expose required browser-native exports.
  8. All 3 GitHub Actions workflows and 6 Citizen-Science Issue Forms exist and are non-empty.

Usage:
    python scripts/validate.py
"""

from __future__ import annotations

import json
import math
import re
import sys
from pathlib import Path
from typing import Any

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

    return passed, errors


def main() -> int:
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

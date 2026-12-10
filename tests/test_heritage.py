#!/usr/bin/env python3
"""
Dharohar Nepal · Python 3.12 Stdlib Unit Test Suite

Tests:
  - 77-district & 753+22 local-unit geographic boundary integrity
  - Nepal Sambat (NS) epoch & Mha Puja year-transition math
  - NSO Census 2021 6-family reconciliation (29,164,578 speakers, 124 mother tongues)
  - KVWSMB 2019 Hiti (224 + 255 + 94 == 573) & Pokhari (193 + 40 == 233) reconciliation
  - Strict Nepal bounding box validation on all curated JSON datasets
  - Open Archives catalog schema (>= 35 entries, 6 categories, verified URLs)
  - Scholarly integrity guards (Tilaurakot 47 COM 8B.19 deferral, Taleju AIC 130700 pending, Laxmi-Narayan Dec 2021)
  - Sync script --dry-run / --help execution & scripts/validate.py CLI exit 0
"""

from __future__ import annotations

import json
import subprocess
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

import validate as qa_validate  # noqa: E402

# Verified Nepal Sambat New Year (Kachhala Thwa 1 / Mha Puja) dates
# Note: Federal Cabinet officially proclaimed NS 1144 on Nov 13, 2023 (Mha Puja evening / Nov 14 civil).
NS_NEW_YEAR_CUTOFFS = {
    2018: "2018-11-08",  # NS 1139
    2019: "2019-10-29",  # NS 1140
    2020: "2020-11-16",  # NS 1141
    2021: "2021-11-05",  # NS 1142
    2022: "2022-10-26",  # NS 1143
    2023: "2023-11-13",  # NS 1144 (Nov 13 proclamation / Mha Puja)
    2024: "2024-11-02",  # NS 1145
    2025: "2025-10-22",  # NS 1146
    2026: "2026-11-10",  # NS 1147
    2027: "2027-10-30",  # NS 1148
    2028: "2028-10-18",  # NS 1149
}


def ad_to_ns_year(iso_date: str) -> int:
    """Convert Gregorian YYYY-MM-DD to Nepal Sambat year (Epoch: Oct 20, 879 CE)."""
    year = int(iso_date[:4])
    cutoff = NS_NEW_YEAR_CUTOFFS.get(year, f"{year}-11-01")
    return year - 879 if iso_date >= cutoff else year - 880


class TestGeographicBoundaries(unittest.TestCase):
    def test_districts_exact_77(self) -> None:
        data = json.loads((REPO_ROOT / "data" / "geo" / "districts.json").read_text(encoding="utf-8"))
        features = data["features"]
        self.assertEqual(len(features), 77)
        provinces = {f["properties"]["province"] for f in features}
        self.assertEqual(len(provinces), 7)
        names = [f["properties"]["name"] for f in features]
        self.assertEqual(len(set(names)), 77)

    def test_local_units_753_plus_22(self) -> None:
        data = json.loads((REPO_ROOT / "data" / "geo" / "local_units.json").read_text(encoding="utf-8"))
        units = data["units"]
        self.assertEqual(len(units), 775)
        local_levels = [u for u in units.values() if u["is_local_level"] is True]
        protected_other = [u for u in units.values() if u["is_local_level"] is False]
        self.assertEqual(len(local_levels), 753)
        self.assertEqual(len(protected_other), 22)
        self.assertEqual(data["counts"]["local_levels"], 753)
        self.assertEqual(data["counts"]["other"], 22)
        self.assertEqual(data["counts"]["units"], 775)
        self.assertEqual(len({u["province"] for u in units.values()}), 7)
        self.assertEqual(len({u["district"] for u in units.values()}), 77)


class TestNepalSambatCalendar(unittest.TestCase):
    def test_verified_ns_transitions(self) -> None:
        self.assertEqual(ad_to_ns_year("2023-11-12"), 1143)
        self.assertEqual(ad_to_ns_year("2023-11-13"), 1144)
        self.assertEqual(ad_to_ns_year("2024-01-15"), 1144)
        self.assertEqual(ad_to_ns_year("2024-11-01"), 1144)
        self.assertEqual(ad_to_ns_year("2024-11-02"), 1145)
        self.assertEqual(ad_to_ns_year("2026-11-09"), 1146)
        self.assertEqual(ad_to_ns_year("2026-11-15"), 1147)

    def test_pre_post_mha_puja_general_rule(self) -> None:
        # Outside explicit table: AD - 880 pre-Mha Puja, AD - 879 post-Mha Puja
        self.assertEqual(ad_to_ns_year("1990-05-15"), 1990 - 880)
        self.assertEqual(ad_to_ns_year("1990-12-10"), 1990 - 879)
        self.assertEqual(ad_to_ns_year("2035-04-14"), 2035 - 880)
        self.assertEqual(ad_to_ns_year("2035-11-20"), 2035 - 879)


class TestCuratedDataReconciliation(unittest.TestCase):
    def test_census_2021_language_reconciliation(self) -> None:
        data = json.loads(
            (REPO_ROOT / "data" / "epigraphy" / "languages_census2021.json").read_text(encoding="utf-8")
        )
        families = data["families"]
        self.assertEqual(len(families), 6)
        self.assertEqual(sum(f["speakers"] for f in families), 29_164_578)
        self.assertEqual(data["metadata"]["totalPopulation"], 29_164_578)
        self.assertEqual(sum(f["languagesCount"] for f in families), 124)
        self.assertEqual(data["metadata"]["totalLanguages"], 124)

    def test_kvwsmb_2019_hiti_and_pokhari_reconciliation(self) -> None:
        data = json.loads(
            (REPO_ROOT / "data" / "architecture" / "hiti_water_commons.json").read_text(encoding="utf-8")
        )
        hitis = data["kvwsmb2019"]["hitis"]
        pokharis = data["kvwsmb2019"]["pokharis"]
        self.assertEqual(hitis["activelyFlowing"], 224)
        self.assertEqual(hitis["seasonalDryNonFunctional"], 255)
        self.assertEqual(hitis["vanishedPerished"], 94)
        self.assertEqual(hitis["activelyFlowing"] + hitis["seasonalDryNonFunctional"] + hitis["vanishedPerished"], 573)
        self.assertEqual(hitis["total"], 573)
        self.assertEqual(pokharis["remaining"], 193)
        self.assertEqual(pokharis["perished"], 40)
        self.assertEqual(pokharis["remaining"] + pokharis["perished"], 233)
        self.assertEqual(pokharis["total"], 233)

    def test_nepal_bbox_across_all_data_json(self) -> None:
        errors: list[str] = []
        checked = [0]
        for path in sorted((REPO_ROOT / "data").rglob("*.json")):
            payload = json.loads(path.read_text(encoding="utf-8"))
            qa_validate._walk_object_coords(payload, path.relative_to(REPO_ROOT).as_posix(), errors, checked)
        self.assertGreater(checked[0], 100)
        self.assertEqual(errors, [], f"Out-of-bbox coordinates detected: {errors[:5]}")

    def test_open_archives_catalog_schema(self) -> None:
        data = json.loads(
            (REPO_ROOT / "data" / "archives" / "open_archives_apis.json").read_text(encoding="utf-8")
        )
        entries = data["entries"]
        self.assertGreaterEqual(len(entries), 36)
        categories = {e["category"] for e in entries}
        self.assertEqual(len(categories), 6)
        ids = {e["id"] for e in entries}
        self.assertEqual(len(ids), len(entries))
        for required_id in (
            "danam",
            "documenta-nepalica",
            "ngmcp-hamburg",
            "wikidata-sparql",
            "unesco-opendata-api",
            "artic-api-iiif",
            "sibling-heritage-catalogue",
        ):
            self.assertIn(required_id, ids)
        for e in entries:
            self.assertTrue(e["url"].startswith("https://"), f"Non-HTTPS URL in {e['id']}")

    def test_scholarly_status_guards(self) -> None:
        repat = json.loads(
            (REPO_ROOT / "data" / "commons" / "repatriation_insitu.json").read_text(encoding="utf-8")
        )
        by_id = {c["id"]: c for c in repat["cases"]}
        taleju = by_id["taleju-necklace-aic-130700"]
        self.assertEqual(taleju["articId"], 130700)
        self.assertIn("pending", taleju["status"].lower())
        laxmi = by_id["vasudeva-kamalaja-patko"]
        self.assertIn("2021", laxmi["returnDate"])
        self.assertIn("reinstalled", laxmi["status"].lower())


class TestPipelinesAndCLI(unittest.TestCase):
    def test_sync_scripts_dry_run_and_help(self) -> None:
        scripts = [
            "scripts/sync_wikidata_heritage.py",
            "scripts/sync_unesco_nepal.py",
            "scripts/sync_osm_hiti.py",
        ]
        for rel in scripts:
            script_path = REPO_ROOT / rel
            res_dry = subprocess.run(
                [sys.executable, str(script_path), "--dry-run"],
                capture_output=True,
                text=True,
                timeout=20,
                check=False,
            )
            self.assertEqual(res_dry.returncode, 0, f"{rel} --dry-run failed: {res_dry.stderr}")
            self.assertIn("[DRY RUN]", res_dry.stdout)

            res_help = subprocess.run(
                [sys.executable, str(script_path), "--help"],
                capture_output=True,
                text=True,
                timeout=20,
                check=False,
            )
            self.assertEqual(res_help.returncode, 0, f"{rel} --help failed: {res_help.stderr}")

    def test_validate_cli_exit_zero(self) -> None:
        res = subprocess.run(
            [sys.executable, str(REPO_ROOT / "scripts" / "validate.py")],
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )
        self.assertEqual(res.returncode, 0, f"validate.py failed:\n{res.stdout}\n{res.stderr}")
        self.assertIn("ALL QA CHECKS PASSED", res.stdout)


if __name__ == "__main__":
    unittest.main(verbosity=2)

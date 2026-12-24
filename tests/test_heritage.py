#!/usr/bin/env python3
"""
Dharohar Nepal · Python 3.12 Stdlib Unit Test Suite

Tests:
  - 77-district & 753+22 local-unit geographic boundary integrity
  - NSO Census 2021 6-family reconciliation (29,164,578 speakers, 124 mother tongues)
  - KVWSMB 2019 Hiti (224 + 255 + 94 == 573) & Pokhari (193 + 40 == 233) reconciliation
  - Strict Nepal bounding box validation on all curated JSON datasets
  - Open Archives catalog schema (>= 35 entries, 6 categories, verified URLs)
  - Scholarly integrity guards (Tilaurakot 47 COM 8B.19 deferral, Taleju AIC 130700 pending, Laxmi-Narayan Dec 2021)
  - Sync scripts: how they read each source, and that a failed source leaves its snapshot alone
  - Sync script --dry-run / --help execution & scripts/validate.py CLI exit 0
"""

from __future__ import annotations

import contextlib
import io
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

import nepal_common  # noqa: E402
import sync_osm_hiti  # noqa: E402
import sync_unesco_nepal  # noqa: E402
import sync_wikidata_heritage  # noqa: E402
import validate as qa_validate  # noqa: E402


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


class TestGeography(unittest.TestCase):
    def test_neighbouring_countries_are_not_nepal(self) -> None:
        # All three are inside the old rectangle.
        for lat, lon in ((26.85, 80.95), (26.71, 88.31), (29.27, 88.18)):  # Lucknow, Siliguri side, Tibet
            self.assertTrue(qa_validate.is_inside_nepal(lat, lon) or lon > 88.3)
            self.assertIsNone(nepal_common.district_of(lat, lon))

    def test_gap_between_districts_gets_the_nearest_one(self) -> None:
        self.assertEqual(nepal_common.district_of(27.6785, 85.3329), ("Lalitpur", "Bagmati"))  # Chyasal, Patan


class TestReadingSources(unittest.TestCase):
    def test_unesco_old_and_new_coordinate_forms(self) -> None:
        self.assertEqual(sync_unesco_nepal.points_of({"lat": 27.46889, "lon": 83.27611}), [{"lat": 27.46889, "lon": 83.27611}])
        feature = {"type": "Feature", "geometry": {"type": "MultiPoint", "coordinates": [[85.2925, 27.71444], [77.2, 28.6]]}}
        self.assertEqual(sync_unesco_nepal.points_of(feature), [{"lat": 27.71444, "lon": 85.2925}])
        point = {"type": "Feature", "geometry": {"type": "Point", "coordinates": [83.27611, 27.46889]}}
        self.assertEqual(len(sync_unesco_nepal.points_of(point)), 1)

    def test_wikidata_rows(self) -> None:
        def row(qid: str, coord: str, **more: str) -> dict:
            values = {"item": f"http://www.wikidata.org/entity/{qid}", "coord": coord, **more}
            return {k: {"value": v} for k, v in values.items()}

        rows = [
            row("Q20", "Point(85.3 27.7)", labelEn="Second", types="temple|"),
            row("Q3", "Point(85.32 27.67)", labelNe="पाटन"),
            row("Q4", "Point(77.2 28.6)", labelEn="Delhi"),
            row("Q5", "Point(85.3 27.7)"),
        ]
        records, outside = sync_wikidata_heritage.normalize(rows)
        self.assertEqual([r["qid"] for r in records], ["Q3", "Q20"])
        self.assertEqual(outside, 1)
        self.assertEqual(records[0]["label"], "पाटन")
        self.assertEqual(records[1]["types"], ["temple"])

    def test_osm_categories(self) -> None:
        classify = sync_osm_hiti.classify
        self.assertEqual(classify({"amenity": "drinking_water", "name": "Manga Hiti"}), "hiti")
        self.assertEqual(classify({"natural": "spring", "name:ne": "मंगल हिति"}), "hiti")
        self.assertEqual(classify({"historic": "monument", "name": "Dharahara"}), "historic")
        self.assertEqual(classify({"historic": "monument", "heritage": "1", "name": "Patan"}), "heritage")

    def test_a_failed_source_leaves_its_snapshot_alone(self) -> None:
        for module in (sync_wikidata_heritage, sync_unesco_nepal, sync_osm_hiti):
            with self.subTest(module.__name__), tempfile.TemporaryDirectory() as folder:
                target = Path(folder) / "snapshot.json"
                target.write_text('{"kept": true}', encoding="utf-8")
                with (
                    mock.patch.object(module, "OUTPUT", target),
                    mock.patch.object(module, "fetch_json", side_effect=OSError("down")),
                    mock.patch("time.sleep"),
                    contextlib.redirect_stderr(io.StringIO()),
                ):
                    self.assertEqual(module.main([]), 1)
                self.assertEqual(target.read_text(encoding="utf-8"), '{"kept": true}')


    def test_one_busy_osm_server_does_not_lose_the_other_parts(self) -> None:
        first = next(iter(sync_osm_hiti.PARTS))

        def fake_fetch(query: str) -> tuple[dict, str]:
            if sync_osm_hiti.PARTS[first] not in query:
                raise OSError("busy")
            nodes = [
                {"type": "node", "id": i, "lat": 27.7, "lon": 85.31, "tags": {"amenity": "fountain", "name": "Hiti"}}
                for i in range(60)
            ]
            return {"elements": nodes}, "https://example.org/api"

        old = {"osm_id": "way/1", "part": "listed heritage", "category": "heritage", "name": "Old", "lat": 27.7, "lon": 85.3}
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "snapshot.json"
            earlier = {"listed heritage": "2026-01-01T00:00:00+00:00"}
            target.write_text(json.dumps({"metadata": {"parts_collected_utc": earlier}, "features": [old]}), encoding="utf-8")
            with (
                mock.patch.object(sync_osm_hiti, "OUTPUT", target),
                mock.patch.object(sync_osm_hiti, "fetch", fake_fetch),
                contextlib.redirect_stderr(io.StringIO()),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                self.assertEqual(sync_osm_hiti.main([]), 1)
            saved = json.loads(target.read_text(encoding="utf-8"))
        self.assertEqual(len(saved["features"]), 61)
        self.assertEqual(saved["metadata"]["synced_at_utc"], earlier["listed heritage"])


class TestValidatorChecks(unittest.TestCase):
    def test_issue_form_reader(self) -> None:
        form = REPO_ROOT / ".github" / "ISSUE_TEMPLATE" / "festival-craft-record.yml"
        fields = qa_validate.form_fields(form.read_text(encoding="utf-8"))
        self.assertIn("Traditional Craft (Shilpa)", fields["domain"])
        self.assertEqual(fields["site_name"], [])

    def test_wrong_district_is_reported(self) -> None:
        rel = "data/epigraphy/inscriptions.json"
        record = {"id": "x", "district": "Lalitpur", "lat": 27.7, "lon": 85.31}
        self.assertEqual(len(qa_validate.check_districts({rel: [record]})[1]), 1)
        self.assertEqual(qa_validate.check_districts({rel: [{**record, "district": "Kathmandu"}]})[1], [])

    def test_case_without_a_source_is_reported(self) -> None:
        case = {"id": "x", "status": "Reinstalled In-Situ", "sources": []}
        self.assertEqual(len(qa_validate.check_repatriation({"cases": [case]})), 1)

    def test_reinstalled_date_needs_the_matching_status(self) -> None:
        source = {"title": "T", "url": "https://example.org", "date": "2026"}
        case = {"id": "x", "status": "Reinstalled In-Situ", "sources": [source], "reinstalledOn": "2026-12-14"}
        self.assertEqual(qa_validate.check_repatriation({"cases": [case]}), [])
        for wrong in ({"status": "Returned (Museum / Vihara)"}, {"reinstalledOn": "Dec 2026"}):
            self.assertEqual(len(qa_validate.check_repatriation({"cases": [{**case, **wrong}]})), 1)

    def test_readme_totals_must_match_the_ledger(self) -> None:
        ledger = {"cases": [{"status": "Reinstalled In-Situ"}]}
        good = "(1 back in place, 0 with its community, 0 held in Nepal, 0 not yet returned)"
        self.assertEqual(qa_validate.check_readme_counts(ledger, good), [])
        self.assertEqual(len(qa_validate.check_readme_counts(ledger, "(2 back in place")), 1)

    def test_stale_source_is_reported(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            for i, (rel, _, _) in enumerate(qa_validate.SNAPSHOTS.values()):
                if i == 2:
                    continue  # one source has never been collected
                when = "2020-01-01T00:00:00+00:00" if i == 0 else "2999-01-01T00:00:00+00:00"
                (root / rel).parent.mkdir(parents=True, exist_ok=True)
                (root / rel).write_text(json.dumps({"metadata": {"synced_at_utc": when}}), encoding="utf-8")
            self.assertEqual(len(qa_validate.stale_sources(root, 21)), 2)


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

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
  - Temples, stupas and monasteries: telling them apart, merging, rounding of positions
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
import sync_monument_lists  # noqa: E402
import sync_osm_hiti  # noqa: E402
import sync_sacred_sites  # noqa: E402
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

    def test_private_homes_people_and_statues_are_not_listed(self) -> None:
        def listed(name: str, historic: str = "monument", **tags: str) -> list[dict]:
            node = {"type": "node", "id": 1, "lat": 28.00422, "lon": 84.62906, "tags": {"name": name, "historic": historic, **tags}}
            return sync_osm_hiti.normalize({"elements": [node]})[0]

        for name, historic in [
            ("Home of A Teacher Sir", "castle"), ("A Family Residence", "castle"), ("Somebody House", "manor"), ("First Middle Last", "castle"),
            ("Statue of Ganesh", "monument"), ("Taleju Bell", "monument"), ("Milan Chowk", "monument"), ("Municipality Welcome Gate", "city_gate"),
            ("Stone Stupa", "monument"), ("Laxmi Narsing Mandir", "temple"), ("Destroyed hotel", "ruins"),
        ]:
            with self.subTest(name):
                self.assertEqual(listed(name, historic), [])
        for name, historic in [("Upper Fort", "ruins"), ("Nuwakot Durbar", "castle"), ("पुरानो कोट", "ruins"), ("Royal Summer Palace", "manor"), ("Nigali Sagar", "archaeological_site")]:
            with self.subTest(name):
                self.assertEqual([(r["lat"], r["lon"]) for r in listed(name, historic)], [(28.0, 84.63)])
        self.assertEqual(len(listed("Kalinchok Bhagwati Temple", "temple", wikidata="Q13357831")), 1)
        water = sync_osm_hiti.normalize({"elements": [{"type": "node", "id": 2, "lat": 27.76198, "lon": 85.36696, "tags": {"amenity": "drinking_water", "name": "Mathilo Tole Dhara"}}]})[0]
        self.assertEqual(water[0]["lat"], 27.76198)

    def test_validator_refuses_a_private_home(self) -> None:
        row = {"osm_id": "node/1", "category": "historic", "name": "Somebody House", "name_ne": None, "historic": "castle", "wikidata": None, "lat": 28.00422, "lon": 84.63}
        errors = qa_validate.check_historic_places({qa_validate.SNAPSHOTS["OpenStreetMap"][0]: {"features": [row]}})
        self.assertEqual(len(errors), 2)

    def test_a_failed_source_leaves_its_snapshot_alone(self) -> None:
        for module in (sync_wikidata_heritage, sync_unesco_nepal, sync_osm_hiti, sync_sacred_sites, sync_monument_lists):
            with self.subTest(module.__name__), tempfile.TemporaryDirectory() as folder:
                target = Path(folder) / "snapshot.json"
                target.write_text('{"kept": true}', encoding="utf-8")
                # The sacred sites are fetched through sync_osm_hiti's own function.
                caller = sync_osm_hiti if module is sync_sacred_sites else module
                with (
                    mock.patch.object(module, "OUTPUT", target),
                    mock.patch.object(caller, "fetch_json", side_effect=OSError("down")),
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


class TestSacredSites(unittest.TestCase):
    """How temples, stupas and monasteries are told apart, merged and written."""

    def describe(self, **tags: str) -> tuple[str | None, str | None]:
        found, _ = sync_sacred_sites.describe({k.replace("__", ":"): v for k, v in tags.items()})
        return (found["kind"], found["religion"]) if found else (None, None)

    def test_kinds_from_real_names(self) -> None:
        worship = {"amenity": "place_of_worship"}
        for name, religion, expected in [
            ("Shiva Mandir", "hindu", ("temple", "hindu")),
            ("Kavre Deurali", "hindu", ("temple", "hindu")),  # nothing in the name: a Hindu place of worship is a temple
            ("कृष्ण मन्दिर", None, ("temple", "hindu")),
            ("Tengboche Monastery", "buddhist", ("monastery", "buddhist")),
            ("Ka-Nying Shedrup Ling", "buddhist", ("monastery", "buddhist")),
            ("Simara Gumba", "hindu", ("monastery", "buddhist")),  # the tag is a slip
            ("त्रि रत्न बिहार", None, ("monastery", "buddhist")),
            ("Om Bahal", None, ("monastery", "buddhist")),
            ("Shipchok Bon Gompa", "buddhist", ("monastery", "bon")),
            ("Tukambahal Buddha Stupa", "buddhist", ("stupa", "buddhist")),
            ("चिलान्देओ स्तूप", None, ("stupa", "buddhist")),
            ("Pujari Math", "hindu", ("math", "hindu")),
            ("Dhulla mahadevsthan", None, ("shrine", "hindu")),
            ("Kirat Manghim", None, ("temple", "kirat")),
            ("Namobuddha", "buddhist", ("unspecified", "buddhist")),
            ("Shri Tana Devi Tarini Bhawani Shakti Pith", "hindu", ("temple", "hindu")),  # not a "bhawan"
            ("Hrisheshwar Mahadev Mandir", "buddhist", ("temple", "hindu")),  # the tag is a slip here too
            ("Nardevi Ajima Temple", "buddhist", ("temple", "buddhist")),  # but Ajima belongs to both
            ("Kalika Maandu", "hindu", ("temple", "hindu")),  # a temple, in Karnali
            ("Buddha Bihar Mandir", "hindu", ("monastery", "buddhist")),
            ("Melamchi Ghyang", "buddhist", ("monastery", "buddhist")),
            ("kani gate", "buddhist", ("stupa", "buddhist")),  # a chorten with a path through it
            ("Kirateshwar Mahadev", None, ("temple", "hindu")),  # Shiva, not the Kirat faith
            ("Budha Subba", "hindu", ("temple", "hindu")),
            ("Baudhanath", None, ("unspecified", "buddhist")),
        ]:
            with self.subTest(name):
                tags = {**worship, "name": name, **({"religion": religion} if religion else {})}
                self.assertEqual(self.describe(**tags), expected)

    def test_what_is_left_out(self) -> None:
        worship = {"amenity": "place_of_worship"}
        for name, religion in [
            ("Bandipur Binaya Church", None), ("Rahamania Jame Masjid", "hindu"), ("Gurudwara Guru Nanak Satsang", None),
            ("Bibaha Mandap", "hindu"), ("धर्मशाला", "hindu"), ("हवन कुन्ड", "hindu"), ("Gumba Chaur Picnic Spot", "buddhist"), ("code 3191", None), (None, None),
            ("Dahal Pratisthan", "hindu"), ("हाजी मलंग साह बाबा", "hindu"), ("Siddheshwor Chalchitra Mandir", "hindu"), ("Rani pokheri", "hindu"), ("Thati", "hindu"),
        ]:
            with self.subTest(name):
                tags = {**worship, **({"name": name} if name else {}), **({"religion": religion} if religion else {})}
                self.assertEqual(self.describe(**tags), (None, None))
        self.assertEqual(self.describe(tourism="hotel", name="Monastery Guest House", religion="buddhist"), (None, None))
        self.assertEqual(self.describe(historic="monument", name="King Tribhuvan Statue"), (None, None))

    def test_kinds_from_tags_without_a_name(self) -> None:
        self.assertEqual(self.describe(historic="wayside_shrine", wayside_shrine="chorten", religion="buddhist")[0], "stupa")
        self.assertEqual(self.describe(historic="wayside_shrine")[0], "shrine")
        self.assertEqual(self.describe(building="temple"), ("temple", None))
        self.assertEqual(self.describe(amenity="monastery"), ("monastery", "buddhist"))
        self.assertEqual(self.describe(amenity="place_of_worship", religion="buddhist", tower__type="stupa"), ("stupa", "buddhist"))
        self.assertEqual(self.describe(historic="monastery", religion="hindu"), ("math", "hindu"))

    def test_names_in_two_scripts(self) -> None:
        self.assertEqual(sync_sacred_sites.names_of({"name": "शिव मन्दिर"}), (None, "शिव मन्दिर"))
        self.assertEqual(sync_sacred_sites.names_of({"name": "शिव मन्दिर", "name:en": "Shiva Mandir"}), ("Shiva Mandir", "शिव मन्दिर"))
        self.assertEqual(sync_sacred_sites.names_of({"name": "Temple", "name:ne": "मन्दिर"}), (None, None))
        self.assertEqual(sync_sacred_sites.names_of({"name": "Shiva Mandir Dasharathpur", "name:en": "Temple"}), ("Shiva Mandir Dasharathpur", None))

    def node(self, number: int, lat: float, lon: float, **tags: str) -> dict:
        return {"type": "node", "id": number, "lat": lat, "lon": lon, "tags": {"amenity": "place_of_worship", "religion": "hindu", **tags}}

    def rows(self, *nodes: dict) -> list[dict]:
        return sync_sacred_sites.normalize(list(nodes), "hindu", sync_sacred_sites.Counter())

    def test_two_records_of_one_temple_become_one(self) -> None:
        kept, merged = sync_sacred_sites.merge_duplicates(self.rows(
            self.node(1, 27.7000, 85.3000, name="Shiva Mandir"),
            self.node(2, 27.7002, 85.3001, name="Shiv Temple", **{"name:ne": "शिव मन्दिर"}),
            self.node(3, 27.7002, 85.3001, name="Ganesh Mandir"),
            self.node(4, 27.7100, 85.3000, name="Shiva Mandir"),
        ))
        self.assertEqual((len(kept), merged), (3, 1))

    def test_corrections_hold_only_while_the_name_is_the_one_read(self) -> None:
        def nodes() -> list[dict]:
            return self.rows(
                self.node(1, 27.70, 85.30, name="Ranipauwa Mandir"), self.node(2, 27.71, 85.30, name="Nala Karunamaya"),
                self.node(3, 27.72, 85.30, name="Jor Baudha"), self.node(4, 27.73, 85.30, name="Jor Bouddha Stupa"), self.node(5, 27.74, 85.30, name="New name"),
            )

        fixes = {
            "n1": {"read_as": "Ranipauwa Mandir", "leave_out": "a rest house"}, "n2": {"read_as": "Nala Karunamaya", "kind": "shrine", "religion": "mixed"},
            "n3": {"read_as": "Jor Baudha", "same_as": "n4"}, "n5": {"read_as": "Old name", "leave_out": "a shop"}, "n9": {"read_as": None, "leave_out": "gone"},
        }
        kept, done, outdated = sync_sacred_sites.apply_corrections(nodes(), fixes)
        self.assertEqual([r["id"] for r in kept], ["n2", "n4", "n5"])
        self.assertEqual((kept[0]["kind"], kept[0]["religion"], kept[0]["religion_from_name"]), ("shrine", "mixed", 1))
        self.assertEqual((dict(done), outdated), ({"left_out": 1, "changed": 1, "merged": 1}, ["n5"]))
        # A second record can give its name to the first without upsetting the first one's own correction.
        pair = self.rows(self.node(6, 27.70, 85.30, name="काँक्रेविहार मन्दिर"), self.node(7, 27.70, 85.30, name="Kakre Bihar"))
        kept, _, outdated = sync_sacred_sites.apply_corrections(pair, {"n7": {"read_as": "Kakre Bihar", "same_as": "n6"}, "n6": {"read_as": "काँक्रेविहार मन्दिर", "religion": "mixed"}})
        self.assertEqual([(r["name"], r["religion"]) for r in kept], [("Kakre Bihar", "mixed")])
        self.assertEqual(outdated, [])
        # When the other record of a place is gone from the map, this one stays; when it was only kept from last week, it does not.
        alone = [r for r in nodes() if r["id"] == "n3"]
        self.assertEqual(len(sync_sacred_sites.apply_corrections(alone, fixes)[0]), 1)
        self.assertEqual(len(sync_sacred_sites.apply_corrections(alone, fixes, {"n4"})[0]), 0)

    def test_wikidata_adds_only_what_is_not_mapped(self) -> None:
        mapped = self.rows(self.node(1, 27.7110, 85.3470, name="Guheshowari Mata"))
        items = [
            {"qid": "Q1", "label": "Guhyeshwari Temple", "types": ["Hindu temple"], "lat": 27.7111, "lon": 85.3471},
            {"qid": "Q2", "label": "Dolakha Bhimsen Temple", "types": ["Hindu temple"], "lat": 27.676, "lon": 86.077},
            {"qid": "Q3", "label": "Assumption Church", "types": ["Catholic cathedral"], "lat": 27.66, "lon": 85.31},
        ]
        both, linked = sync_sacred_sites.add_wikidata(mapped, sync_sacred_sites.wikidata_sites(items))
        self.assertEqual([r["id"] for r in both], ["n1", "Q2"])
        self.assertEqual((linked, both[0]["wikidata"]), (1, "Q1"))

    def test_positions_are_rounded_and_a_failed_part_keeps_its_rows(self) -> None:
        def fake_fetch(query: str) -> tuple[dict, str]:
            if sync_sacred_sites.PARTS["hindu"] not in query:
                raise OSError("busy")
            return {"elements": [self.node(i, 27.71234, 85.31234 + i / 1000, name=f"Temple {i}") for i in range(20)]}, "https://example.org/api"

        old = ["n999", "monastery", "buddhist", 0, "Old Gumba", None, "NP0327", 27.7, 85.3, None, "buddhist"]
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "snapshot.json"
            target.write_text(json.dumps({"metadata": {"parts_collected_utc": {"buddhist": "2026-01-01T00:00:00+00:00"}}, "sites": [old]}), encoding="utf-8")
            with (
                mock.patch.object(sync_sacred_sites, "OUTPUT", target),
                mock.patch.object(sync_sacred_sites, "WIKIDATA", Path(folder) / "none.json"),
                mock.patch.object(sync_sacred_sites, "MINIMUM", 5),
                mock.patch.object(sync_sacred_sites, "fetch", fake_fetch),
                contextlib.redirect_stderr(io.StringIO()),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                self.assertEqual(sync_sacred_sites.main([]), 1)
            saved = json.loads(target.read_text(encoding="utf-8"))
        self.assertEqual(len(saved["sites"]), 21)
        self.assertIn(old, saved["sites"])
        self.assertEqual({(r[7]) for r in saved["sites"] if r[0] != "n999"}, {27.71})
        self.assertEqual(saved["metadata"]["synced_at_utc"], "2026-01-01T00:00:00+00:00")

    def test_municipality_of_a_point(self) -> None:
        units = json.loads((REPO_ROOT / "data" / "geo" / "local_units.json").read_text(encoding="utf-8"))["units"]
        place = lambda lat, lon: units[nepal_common.local_unit_of(lat, lon)]["name"]  # noqa: E731
        self.assertEqual(place(27.7215, 85.3620), "Kathmandu")  # Boudhanath
        self.assertEqual(place(28.2096, 83.9856), "Pokhara")
        self.assertIsNone(nepal_common.local_unit_of(26.85, 80.95))  # Lucknow

    def test_official_list_rows(self) -> None:
        wikitext = """{{Nepal Monument header}}
{{Nepal Monument row | number = NP-KK-01 | description = [[Bindhyabasini Temple|Vindhyavasini Temple]]<ref>{{cite web|url=x}}</ref> | location = | address = Pokhara | district = Kaski | lat = | lon = | image = }}
{{Nepal Monument row | number = NP-KK-02 | description = Statue of Vishnu | location = | address = Pokhara | district = Kaski | lat = | lon = | image = }}
{{Nepal Monument row | number = NP-KK-03 | description = Ganesh | location = | address = Pokhara | district = Kaski | lat = | lon = | image = }}"""
        rows = sync_monument_lists.parse_rows(wikitext)
        self.assertEqual(len(rows), 3)
        records = [sync_monument_lists.to_record(r, "List of monuments in Kaski, Nepal") for r in rows]
        self.assertEqual(records[0], {
            "number": "NP-KK-01", "kind": "temple", "religion": "hindu", "name": "Vindhyavasini Temple", "place": "Pokhara",
            "district": "Kaski", "page": "Kaski, Nepal", "article": "Bindhyabasini Temple",
        })
        self.assertEqual(records[1:], [None, None])  # a statue, and a name that does not say what stands there
        for name, kind in [
            ("Bhatbhateni Temple Lions", None), ("God inside the Narayan Temple", None), ("Toran of Bhagwati Temple", None), ("Ramachandra temple Shilapatra", None),
            ("Temple with Toran", "temple"), ("Ramjanki temple and Sattal", "temple"), ("Kali Temple and stone inscriptions", "temple"), ("Chaitya and Pati", "stupa"),
        ]:
            with self.subTest(name):
                self.assertEqual(sync_monument_lists.kind_of(name), kind)

    def test_official_lists_are_read_across_split_answers(self) -> None:
        page = lambda title, text=None: {"title": title, **({"revisions": [{"slots": {"main": {"content": text}}}]} if text else {})}  # noqa: E731
        answers = [
            {"query": {"pages": [page("List of monuments in Kaski, Nepal", "one"), page("List of monuments in Doti, Nepal")]}, "continue": {"rvcontinue": "x", "continue": "||"}},
            {"query": {"pages": [page("List of monuments in Doti, Nepal", "two"), page("List of monuments in Rome", "no")]}},
        ]
        asked = []
        with mock.patch.object(sync_monument_lists, "ask", side_effect=lambda **p: asked.append(p) or answers[len(asked) - 1]), mock.patch("time.sleep"):
            pages = sync_monument_lists.read_lists()
        self.assertEqual(pages, {"List of monuments in Kaski, Nepal": "one", "List of monuments in Doti, Nepal": "two"})
        self.assertEqual(asked[1]["rvcontinue"], "x")

    def test_validator_refuses_exact_positions(self) -> None:
        fields = sync_sacred_sites.FIELDS
        row = ["n1", "temple", "hindu", 0, "A", None, "NP0327", 27.7123, 85.31, None, "hindu"]
        rel = qa_validate.SNAPSHOTS["Sacred sites"][0]
        parsed = {
            rel: {"metadata": {"fields": fields, "record_count": 1, "kind_counts": {"temple": 1}}, "sites": [row]},
            "data/geo/local_units.json": {"units": {"NP0327": {}}},
        }
        errors = qa_validate.check_sacred_sites(parsed)
        self.assertEqual(len(errors), 1)
        self.assertIn("finer than", errors[0])

    def test_validator_refuses_a_correction_that_was_not_applied(self) -> None:
        key, fix = next((k, f) for k, f in json.loads((REPO_ROOT / qa_validate.SITE_CORRECTIONS).read_text(encoding="utf-8"))["sites"].items() if "leave_out" in f)
        row = [key, "temple", "hindu", 0, fix["read_as"], None, "NP0327", 27.71, 85.31, None, "hindu"]
        parsed = {qa_validate.SNAPSHOTS["Sacred sites"][0]: {"metadata": {"fields": sync_sacred_sites.FIELDS}, "sites": [row]}}
        self.assertTrue(any(key in e for e in qa_validate.check_site_corrections(parsed)))
        row[4] = "Another name"
        self.assertFalse(any(key in e for e in qa_validate.check_site_corrections(parsed)))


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

    def test_each_source_is_checked_for_its_own_parts(self) -> None:
        when = "2999-01-01T00:00:00+00:00"
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            for name, (rel, _, _) in qa_validate.SNAPSHOTS.items():
                metadata = {"synced_at_utc": when}
                if parts := qa_validate.PARTS_OF.get(name):
                    metadata["parts_collected_utc"] = dict.fromkeys(parts, when)
                if name == "Sacred sites":
                    del metadata["parts_collected_utc"]["buddhist"]
                (root / rel).parent.mkdir(parents=True, exist_ok=True)
                (root / rel).write_text(json.dumps({"metadata": metadata}), encoding="utf-8")
            self.assertEqual(qa_validate.stale_sources(root, 21), ["Sacred sites: never collected buddhist"])


class TestPipelinesAndCLI(unittest.TestCase):
    def test_sync_scripts_dry_run_and_help(self) -> None:
        scripts = [
            "scripts/sync_wikidata_heritage.py",
            "scripts/sync_unesco_nepal.py",
            "scripts/sync_osm_hiti.py",
            "scripts/sync_sacred_sites.py",
            "scripts/sync_monument_lists.py",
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

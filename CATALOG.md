# Dharohar Nepal · Curated Data Catalog & Schema Reference

All curated datasets under `data/` are UTF-8 JSON files validated on every commit and Pull Request by [`scripts/validate.py`](./scripts/validate.py) and [`tests/test_heritage.py`](./tests/test_heritage.py). Every spatial coordinate is checked against Nepal's WGS 84 bounding box (`26.25°–30.55°N`, `79.95°–88.32°E`), and the monuments, hitis, inscriptions and repatriation cases are also checked against the district they name.

Curated compilations are licensed under [`LICENSE-DATA`](./LICENSE-DATA) (**CC-BY-4.0**) with upstream attributions documented in [`DATA_SOURCES.md`](./DATA_SOURCES.md).

---

## 1. Geographic Administrative Backbone (`data/geo/`)

| File | Records | Schema Highlights | Source & Alignment |
|---|---|---|---|
| `data/geo/nepal_outline.json` | 1 MultiPolygon/Polygon feature | RFC 7946 GeoJSON `FeatureCollection` national outline | OCHA COD-AB / Survey Dept. Nepal (EPSG:4326) |
| `data/geo/districts.json` | **77** district features | `properties`: `name`, `province` (7 provinces), `pcode`, `pop`, `u5`, `o65` | OCHA COD-AB 77 Districts |
| `data/geo/local_units.json` | **775** units (**753** local levels + **22** protected/special areas) | `counts`, `source`, `join`, `units` keyed by admin3 P-code (`province`, `district`, `name`, `name_codab`, `type`, `is_local_level`) | GoN National Geoportal joined to OCHA COD-AB P-codes (174 renamed vs COD-AB) |

---

## 2. Architecture, Hiti Water Commons & Hazards (`data/architecture/`)

| File | Records / Keys | Schema Highlights | Verification Metric |
|---|---|---|---|
| `data/architecture/hiti_water_commons.json` | `kvwsmb2019`, `ngofuws5Muni`, `crossSectionStages` (5), `rajkuloNetworks` (3), `landmarkHitis` (7), `urbanCommons` | KVWSMB 2019 Valley survey, 5-stage engineering cross-section, Tikabhairab/Bageshwori/Budhanilkantha Rajkulo canals, Manga Hiti (570 CE), Sundhara, Alko Hiti, etc. | `224 + 255 + 94 == 573` Hitis; `193 + 40 == 233` Pokharis |
| `data/architecture/monuments_unesco.json` | `monuments` (**38**), `archives` | 4 inscribed UNESCO WHS (including Kathmandu Valley 7 monument zones), 15 Tentative List sites (Tilaurakot-Kapilavastu deferred July 2025 Decision `47 COM 8B.19`), and pan-Nepal regional monuments | All 38 coordinates verified inside Nepal bbox |
| `data/architecture/typology_hazards.json` | `typologies` (**8**), `quake2015`, `thameGlof2024` | Newar tiered temple, Shikhara, Bahal/Bahi, Khasa Deval, Himalayan rammed-earth Gompa, Tharu/Mithila vernacular, plus 2015 seismic recovery & 2024 Thame GLOF hazard telemetry | Cross-linked to Nepal Quake Watch |

---

## 3. Epigraphy, Scripts & 124 Languages (`data/epigraphy/`)

| File | Records / Keys | Schema Highlights | Verification Metric |
|---|---|---|---|
| `data/epigraphy/inscriptions.json` | `inscriptions` (**13**) | Canonical dated inscriptions from 249 BCE (Lumbini Ashokan Pillar) through Changu Narayan (464 CE), Khasa Malla Sinja, Malla Nepal Sambat & Shah charters with coordinates, scripts & translations | All coordinates inside Nepal bbox |
| `data/epigraphy/scripts_unicode.json` | `scripts` (**14**) | Brahmi, Licchavi, Bhujimol (`L2/14-283`), Ranjana (`L2/23-028`), Prachalit Nepal Lipi (`U+11400–U+1147F`), Devanagari, Tirhuta, Limbu/Sirijunga, Tibetan, Lepcha, Kirat Rai, Gurung Khema, Sunuwar, Takri | Explicit Unicode encoded vs pipeline status |
| `data/epigraphy/languages_census2021.json` | `families` (**6**), `top15MotherTongues` (**15**), `endangeredLanguages` (**11**), `provincialRecommendations` (**7**), `openArchives` (**5**) | NSO Census 2021 official counts paired with fluent-L1 vitality caveats (Dura last fluent speaker 2008; Kusunda ~1–2 fluent elders) | Exact sum == `29,164,578` population & `124` mother tongues |

---

## 4. Living Festivals, Crafts & Musical Instruments (`data/living/`)

| File | Records / Keys | Schema Highlights | Verification Metric |
|---|---|---|---|
| `data/living/festivals_ns.json` | `nepalSambat`, `officialHolidayNotices`, `festivals` (**18**, each with `dateRules` or a `dateNote`) | Pan-Nepal festivals across all 7 provinces aligned to Nepal Sambat (*Kachhala–Kaula*) & Bikram Sambat calendars | Bilingual EN / नेपाली metadata |
| `data/living/crafts_shilpa.json` | `crafts` (**12**) | Living craft clusters (*Paubha*, *Mithila*, *Lost-wax bronze*, *Thimi pottery*, *Lokta*, *Allo*, *Dhaka*, woodcarving, stone carving, etc.) with district hubs & vitality metrics | All coordinates inside Nepal bbox |
| `data/living/instruments_baja.json` | `instruments` (**10**), `archivalPartners` (**4**), `pedagogyDisclaimer` | Organology, material acoustics, communities & synthetic Web Audio educational parameters (with explicit archival disclaimer) | Clear synthetic vs field-recording boundary |

---

## 5. Repatriation, Indigenous Governance, Chronology & Sacred Landscapes (`data/commons/`)

| File | Records / Keys | Schema Highlights | Verification Metric |
|---|---|---|---|
| `data/commons/chronology.json` | `milestones` (**14**) | 2,300-year living heritage timeline from 249 BCE Ashokan pillars to 2023 Nepal Sambat Cabinet decree & 2025–2026 conservation | Verified historical epochs |
| `data/commons/repatriation_insitu.json` | `metadata.totals`, `cases` (**25**) | In-situ pedestal coordinates, stolen dates, foreign holders, return and reinstallation dates, one of four `status` values, and `sources` (title, url, date) | Every case has a known status and at least one dated source |
| `data/commons/indigenous_governance.json` | `institutions` (**7**) | *Guthi*, *Kipat*, *Badghar/Bhalmansa*, *Mukhiya/Dhewa*, *Nawa*, *Choho*, and community commons institutions across ecological belts | Pan-Nepal ethnic & legal context |
| `data/commons/sacred_landscapes.json` | `landscapes` (**14**) | Sacred groves, high-altitude pilgrimage valleys (Mustang, Dolpo, Muktinath, Gosainkunda, Pathibhara, Khaptad, Barahakshetra, Janakpurdham, Lumbini) | All 14 coordinates inside Nepal bbox |

---

## 6. Temples, Stupas & Monasteries (`data/sacred/`)

The two snapshots are rows of values, to keep them small; `metadata.fields` names the columns. They are not under CC-BY-4.0: see the licence of each.

| File | Records | Columns | Source, licence & update |
|---|---|---|---|
| `data/sacred/live_sacred_sites_snapshot.json` *(generated by CI)* | `sites` (about 9,300 in December 2026) | `id` (`n`, `w` or `r` and the OpenStreetMap number, or a Wikidata `Q` number), `kind` (temple, monastery, stupa, math, shrine, unspecified), `religion`, `religion_from_name` (1 when the map did not record it), `name`, `name_ne`, `local_unit` (P-code in `local_units.json`), `lat`, `lon` (rounded to 0.01°), `wikidata`, `part` | OpenStreetMap (`ODbL 1.0`), Wikidata (`CC0`). Weekly via `sync_sacred_sites.py`, with the corrections in `scripts/reference/sacred_site_corrections.json` |
| `data/sacred/live_monument_lists_snapshot.json` *(generated by CI)* | `monuments` (about 940) | `number`, `kind`, `religion`, `name`, `place`, `district` (as on the list, before Nawalparasi and Rukum were divided), `page`, `article` | Department of Archaeology lists on English Wikipedia (`CC BY-SA 4.0`). Weekly via `sync_monument_lists.py` |
| `data/sacred/monastery_register_counts.json` | `registered` (77 districts) | Number of monasteries registered with the Government in each district | Buddhist Philosophy Promotion and Monastery Development Committee, collected by hand on 25 December 2026 |

---

## 7. Open Archives Directory & Scheduled Live Snapshots (`data/archives/`)

| File | Records / Keys | Schema Highlights | Update Cadence |
|---|---|---|---|
| `data/archives/open_archives_apis.json` | `entries` (**39**) across **6** categories | DANAM, NHDP, Documenta Nepalica, DoA, UNESCO, NGMCP, Digital Himalaya, Archive Nepal, British Library EAP, BDRC, ELAR, CNRS Pangloss, Language Commission, Callijatra, Music Museum, KU Music, EMKP, NHRC, Lost Arts, Museums, Wikidata/Wikipedia/Commons/AIC/Met/OSM/HDX APIs, and 4 `@prazg` sibling observatories | Curated + PR-updated |
| `data/archives/live_wikidata_snapshot.json` *(generated by CI)* | `records` (185 in December 2026) | Temples, stupas, palaces, monasteries, forts, museums, archaeological sites, monuments and listed heritage in Nepal: name (EN/NE), types, district, coordinates, article, photo (`CC0`) | Weekly via `sync_wikidata_heritage.py` |
| `data/architecture/live_unesco_snapshot.json` *(generated by CI)* | `properties` (4) | UNESCO Open Data v2.1 (`whc001`): name, category, year, criteria, danger-list flag, one point per component (`CC BY-SA 3.0 IGO`) | Weekly via `sync_unesco_nepal.py` |
| `data/architecture/live_osm_hiti_snapshot.json` *(generated by CI)* | `features` | Water points named hiti or dhara (some are modern taps), listed heritage and historic places in Nepal, with district. No private homes, statues or temples; historic places rounded to 0.01° (`ODbL 1.0`) | Weekly via `sync_osm_hiti.py` |

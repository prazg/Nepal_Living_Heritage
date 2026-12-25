# Dharohar Nepal · Nepal Living Heritage Observatory (नेपाल जीवन्त सम्पदा वेधशाला)

[![Deploy Pages](https://github.com/prazg/Nepal_Living_Heritage/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/prazg/Nepal_Living_Heritage/actions/workflows/deploy-pages.yml)
[![Validate PR](https://github.com/prazg/Nepal_Living_Heritage/actions/workflows/validate-pr.yml/badge.svg)](https://github.com/prazg/Nepal_Living_Heritage/actions/workflows/validate-pr.yml)
[![Code License: MIT](https://img.shields.io/badge/Code_License-MIT-9e3528.svg)](./LICENSE)
[![Data License: CC-BY-4.0](https://img.shields.io/badge/Data_License-CC--BY--4.0-1e5f4b.svg)](./LICENSE-DATA)
[![Zero Build · ES Modules](https://img.shields.io/badge/Build-Zero--Build_ES_Modules-243c7a.svg)](./js/app.js)

> **Live Observatory:** [https://prazg.github.io/Nepal_Living_Heritage/](https://prazg.github.io/Nepal_Living_Heritage/)  
> **Repository:** [https://github.com/prazg/Nepal_Living_Heritage](https://github.com/prazg/Nepal_Living_Heritage)

**Dharohar Nepal** is a flagship, zero-build, open-access digital humanities observatory documenting **living cultural heritage inside Nepal** across all **7 provinces, 77 districts, 753 local levels (Palikas), and 22 protected/special areas**—spanning 2,300 years from the 249 BCE Lumbini Ashokan Pillar to 2026 CE community conservation.

It serves as the **in-Nepal living counterpart** to [**Nepal Heritage Catalogue**](https://prazg.github.io/Nepal_Heritage_Catalogue/) (diaspora museum collections & provenance), and cross-links seamlessly with [**Nepal Quake Watch**](https://prazg.github.io/Nepal_Quake_Watch/), [**Nepal TRAYA**](https://prazg.github.io/Nepal_TRAYA/), and [**Nepal Open Observatory**](https://prazg.github.io/Nepal_Open_Observatory/).

---

## Seven Integrated Observatory Hubs

| # | Hub | Route | Highlights & Curated Scope |
|---|---|---|---|
| 1 | **Overview & Chronology** | `#overview` | Interactive 77-district SVG heritage map, 2,300-year chronology (249 BCE – 2026 CE), today's date in **Bikram Sambat (BS)** and **Nepal Sambat (NS)**, to the lunar day, and 6 audience lenses |
| 2 | **Architecture, Hiti & Hazards** | `#architecture` | KVWSMB 2019 Valley baseline (**573 Hitis**: 224 flowing, 255 dry/seasonal, 94 vanished; **233 Pokharis**), interactive Hiti hydrological cross-section, **38 UNESCO & regional monuments** (4 inscribed + 15 Tentative including Tilaurakot deferred Jul 2025 Decision `47 COM 8B.19`), 8 regional typologies, 2015 quake (825 of 920 monuments rebuilt by August 2026) & 2024 Thame GLOF hazards, and an **Open Sites Register** refreshed every week from Wikidata, OpenStreetMap and UNESCO |
| 3 | **Temples, Stupas & Monasteries** | `#sacred` | The temples, gumbas, viharas, stupas, chortens and thans that volunteers have put on the open map of Nepal: about **9,300 sites in all 77 districts** (December 2026), refreshed every week from OpenStreetMap and Wikidata, with a map, a search that copes with spellings and both scripts, and CSV and GeoJSON downloads. Also about 940 entries from the **Department of Archaeology's monument lists**, and a page on **what is still missing**, measured against the 3,312 monasteries registered with the Government. Every record was read once, on 25 December 2026, and plain mistakes were corrected; nobody visited the places. It is not a complete list, and positions are rounded to about 1 km |
| 4 | **Epigraphy, Scripts & 124 Languages** | `#epigraphy` | **13 landmark inscriptions**, **14 scripts** (Unicode encoded blocks + Ranjana `L2/23-028` & Bhujimol `L2/14-283`, both still unencoded), **NSO Census 2021** 6-family exact reconciliation (`29,164,578` population, `124` mother tongues), fluent-vs-heritage endangerment analysis |
| 5 | **Festivals, Crafts & Baja** | `#living` | **18 pan-Nepal festivals** on a 12-month Nepal Sambat (*Kachhala–Kaula*) & Bikram Sambat matrix, a **Coming Festivals** list with real dates (from Government holiday lists where published, otherwise calculated and marked so) and an `.ics` calendar export, **12 living craft (*shilpa*) lineages**, and **10 traditional instruments (*baja*)** with educational Web Audio synthesis demos |
| 6 | **Repatriation, Guthi & Sacred Sites** | `#commons` | **25 repatriation & empty-pedestal cases**, each with its sources (11 back in place, 1 with its community, 9 held in Nepal, 4 not yet returned, among them the Taleju Necklace in Chicago), **7 indigenous commons institutions** (*Guthi*, *Kipat*, *Badghar*, *Mukhiya*, *Nawa*, etc.), and **14 sacred landscapes** |
| 7 | **Palika Register & Open Archives** | `#archives` | Zero-backend **753-Palika (+22 PA) Heritage Register Builder** (checks each point against the national outline and the chosen district, adds BS/NS dates, rounds coordinates to about 1 km in public GitHub issues unless told otherwise, `localStorage` persistence, **RFC 7946 GeoJSON & CSV** export, 1-click GitHub Issue handoff), searchable **39-source Open Archives & APIs Directory**, and **Live Browser CORS Heritage API Workbench** |

---

## Key Architectural & Scholarly Principles

- **Zero-Build Static Architecture:** Pure browser-native ES Modules (`js/app.js`, `js/core/*.js`, `js/modules/*.js`), custom CSS3 design system inspired by Newar *Dachi-Appa* terracotta, gilded temple brass, *Paubha* lapis, sacred malachite, and handmade *Lokta* parchment, with full light/dark themes and offline-first PWA (`sw.js`).
- **Bilingual EN / नेपाली & Dual Calendar Engine:** Real-time English / Nepali toggle with Devanagari numerals, **Bikram Sambat (2075–2085 BS)**, and **Nepal Sambat (NS, Epoch Oct 20, 879 CE)** worked out from the sun and moon at sunrise in Kathmandu and tested against the published dates of nine festivals from 2018 to 2027 (see [`DATA_SOURCES.md`](./DATA_SOURCES.md) 1.8).
- **Zero External Python Dependencies:** All scheduled API sync pipelines (`scripts/sync_*.py`), automated QA gates (`scripts/validate.py`), and `unittest` suites (`tests/test_heritage.py`) use **Python 3.12+ standard library only**.
- **Scholarly Honesty:** Clearly distinguishes curated scholarly baselines from live browser CORS API lookups and educational synthetic Web Audio demos; transparently documents Census 2021 self-reported heritage counts vs fluent L1 counts, UNESCO deferral decisions, pending repatriation claims, and Unicode script encoding status (see [`DATA_SOURCES.md`](./DATA_SOURCES.md)).

---

## Local Quick Start

No bundler or `pip install` is needed. Node.js 20+ is only used to run the calendar and map tests.

```bash
# 1. Clone the repository
git clone https://github.com/prazg/Nepal_Living_Heritage.git
cd Nepal_Living_Heritage

# 2. Run automated QA validation & unit tests (Python 3.12+ stdlib only)
python scripts/validate.py
python -m unittest discover -s tests -p "test_*.py" -v
node --test tests/core.test.mjs

# 3. Serve locally on http://localhost:8000
python -m http.server 8000
```

### Optional Open-API Snapshot Pipelines (CI-Ready)

```bash
# Inspect queries safely with --dry-run (no network calls or writes)
python scripts/sync_wikidata_heritage.py --dry-run
python scripts/sync_unesco_nepal.py --dry-run
python scripts/sync_osm_hiti.py --dry-run
python scripts/sync_sacred_sites.py --dry-run
python scripts/sync_monument_lists.py --dry-run
```

Automated weekly snapshots run via [`.github/workflows/sync-heritage-data.yml`](./.github/workflows/sync-heritage-data.yml), which then triggers a new deployment. The run ends red when a source has not been collected for more than three weeks.

After adding or removing a script, stylesheet or data file, run `python scripts/build_sw.py` so the offline copy includes it. The validator checks this.

---

## Repository Structure

```text
Nepal_Living_Heritage/
├── index.html                        # Static PWA shell
├── css/style.css                     # Terracotta/Paubha/Lokta design tokens (light/dark)
├── js/
│   ├── app.js                        # Hash router & bilingual chrome
│   ├── core/                         # heritageCore, lunarCalendar, festivalCalendar, sacredSites, mapEngine, charts
│   └── modules/                      # overview, architecture, openSites, sacred, epigraphy, living, commons, archives
├── data/
│   ├── geo/                          # nepal_outline.json, districts.json (77), local_units.json (753+22)
│   ├── architecture/                 # hiti_water_commons, monuments_unesco, typology_hazards
│   ├── sacred/                       # weekly registers of temples, stupas and monasteries; monastery totals
│   ├── epigraphy/                    # inscriptions, scripts_unicode, languages_census2021
│   ├── living/                       # festivals_ns, crafts_shilpa, instruments_baja
│   ├── commons/                      # chronology, repatriation_insitu, indigenous_governance, sacred_landscapes
│   └── archives/                     # open_archives_apis.json (39 verified sources)
├── scripts/                          # Python 3.12 stdlib sync pipelines & validate.py QA gate
├── tests/                            # test_heritage.py (unittest), core.test.mjs (node --test), fixtures
├── icons/                            # App icons and the link preview image
├── .github/
│   ├── workflows/                    # deploy-pages.yml, sync-heritage-data.yml, validate-pr.yml
│   └── ISSUE_TEMPLATE/               # 6 structured Citizen-Science GitHub Issue Forms
├── DATA_SOURCES.md                   # Scholarly sources, methodology & critical caveats
├── CATALOG.md                        # Complete dataset inventory & JSON schema reference
├── CHANGELOG.md                      # What changed, and why
├── CONTRIBUTING.md                   # Citizen-science, PR & CARE data ethics guide
├── CITATION.cff / .zenodo.json       # Machine-readable citation & Zenodo archive metadata
└── LICENSE / LICENSE-DATA            # Dual MIT (code) + CC-BY-4.0 (curated datasets)
```

---

## Citizen Science & Contributions

You do not need to write code to contribute! Use our **753-Palika Heritage Register** (`#archives/register`) or submit directly through our **6 structured GitHub Issue Forms**:

1. [Hiti & Pokhari Condition Log](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=hiti-condition-log.yml)
2. [Monument Seismic / Urban Hazard Report](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=monument-hazard-report.yml)
3. [Inscription & Epigraphy Record](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=inscription-epigraphy.yml)
4. [Festival, Ritual & Living Craft Record](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=festival-craft-record.yml)
5. [Language & Oral Tradition Record](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=language-oral-record.yml)
6. [Repatriation & Empty Pedestal Link](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=repatriation-pedestal-link.yml)

Please read [`CONTRIBUTING.md`](./CONTRIBUTING.md), [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md), and [`SECURITY.md`](./SECURITY.md) before publishing site coordinates (never publish exact GPS locations for isolated, unguarded shrines vulnerable to antiquity theft).

---

## Citation & Licensing

- **Code:** [MIT License](./LICENSE)
- **Curated Datasets (`data/`):** [CC-BY-4.0](./LICENSE-DATA) (with upstream ODbL / CC BY-SA / IGO / CC0 attributions preserved in [`DATA_SOURCES.md`](./DATA_SOURCES.md))
- **Cite:** See [`CITATION.cff`](./CITATION.cff) or use the 1-click BibTeX / APA copy tool under `#archives/contribute`.

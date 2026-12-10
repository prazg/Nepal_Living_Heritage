# Data Sources, Provenance & Methodological Caveats

This document records the authoritative sources, open licenses, update workflows, and **critical scholarly caveats** underlying **Dharohar Nepal · Nepal Living Heritage Observatory** (`https://github.com/prazg/Nepal_Living_Heritage`).

---

## 1. Critical Scholarly & Methodological Caveats

To uphold scholarly honesty, users and downstream researchers **must** note the following distinctions:

### 1.1 Census 2021 Self-Reported Heritage Mother Tongues vs. Fluent L1 Speakers
- `data/epigraphy/languages_census2021.json` reconciles **exactly** to the official **National Statistics Office (NSO) Nepal Census 2021 (2078 BS)** totals: **29,164,578** enumerated residents across **124 mother tongues** grouped into **6 language families** (Indo-European 47 / `24,227,411`; Sino-Tibetan 72 / `4,837,808`; Austroasiatic 3 / `55,916`; Dravidian 1 / `38,873`; Language Isolate 1 / `23`; Sign Language, Others & Not Stated / `4,547`).
- **Crucial linguistic distinction:** Census mother-tongue enumeration reflects **self-reported ancestral / ethnic heritage affiliation**, NOT necessarily fluent active first-language (L1) competence:
  - **Dura:** Although Census tables report hundreds of ethnic/heritage affiliates, linguistic documentation confirms the **last fluent native speaker (Soma Devi Dura) passed away in 2008**.
  - **Kusunda (Language Isolate):** Census 2021 lists **23** self-reported mother-tongue speakers, whereas Language Commission of Nepal & ELAR field linguists record only **~1–2 fluent elders** (e.g., Kamala Khatri/Sen) actively sustaining the isolate.
  - Similar heritage-vs-fluent gaps affect **Tilung, Bankariya, Raute, Baram, and Hayu**. Dharohar Nepal explicitly annotates both the official Census 2021 figure and linguistic vitality status.

### 1.2 UNESCO World Heritage Status — Tilaurakot-Kapilavastu Deferred (July 2025)
- Nepal currently holds **4 inscribed UNESCO World Heritage Properties** (Kathmandu Valley [7 Monument Zones, 1979], Sagarmatha National Park [1979], Chitwan National Park [1984], and Lumbini [1997]) plus **15 sites on the Tentative List**.
- **Tilaurakot-Kapilavastu (Archaeological Remains of Ancient Shakya Kingdom):** Nominated by Nepal for inscription, the 47th Session of the World Heritage Committee (Paris, **July 2025**) formally **deferred** the nomination via **Decision `47 COM 8B.19`**, requesting further archaeological and boundary/management documentation. It is therefore categorized accurately as **Tentative / Deferred (`47 COM 8B.19`)** — **NOT** inscribed.

### 1.3 Repatriation Verification — Taleju Necklace (AIC 130700) Still Pending (2026)
- **Vasudeva-Kamalaja / Laxmi-Narayan of Patko Tole, Patan:** Stolen in 1984, relinquished by the Dallas Museum of Art / US authorities in March 2021, and **reinstalled in-situ at its original Patko Tole temple on December 4–5, 2021** with local Guthi and Nepal Heritage Recovery Campaign (NHRC) leadership.
- **17th-Century Taleju Necklace (Art Institute of Chicago, Accession / API ID `130700`):** Documented via live AIC API (`https://api.artic.edu/api/v1/artworks/130700/manifest.json`), the repatriation claim led by NHRC and Nepalese stakeholders remains **PENDING (NOT YET RETURNED) as of 2026**. Any observatory claiming it has already returned is erroneous.

### 1.4 Script Encoding & Unicode Pipeline Status
- **Encoded in Unicode:** Devanagari (`U+0900–U+097F`), Tibetan (`U+0F00–U+0FFF`), Limbu / Sirijunga (`U+1900–U+194F`), Lepcha (`U+1C00–U+1C4F`), Tirhuta / Mithilakshar (`U+11480–U+114DF`), Prachalit Nepal Lipi / Newa (`U+11400–U+1147F`, Unicode 9.0, 2016), Gurung Khema (`U+16100–U+1613F`), Kirat Rai (`U+16D40–U+16D7F`), and Sunuwar (`U+11BC0–U+11BFF`).
- **Unencoded / Unicode Pipeline Candidates (as of 2026):**
  - **Ranjana (Lantsa):** Active Unicode Technical Committee proposal **`L2/23-028`** (not yet assigned a finalized Unicode code block; rendered via open SIL OFL fonts such as Callijatra / Nithya Ranjana or vector specimens).
  - **Bhujimol:** Preliminary Unicode candidate proposal **`L2/14-283`** (unencoded; oldest epigraphic script lineage of Kathmandu Valley, e.g., Chabahil Stupa / Licchavi variants).

### 1.5 Administrative Boundaries — OCHA COD-AB 753+22 & GoN 2020 Alignment
- `data/geo/districts.json` (77 districts) and `data/geo/nepal_outline.json` derive from **UN OCHA Common Operational Dataset — Administrative Boundaries (COD-AB)** aligned with **Survey Department of Nepal** WGS 84 (EPSG:4326) geometry (`26.3478°–30.4458°N`, `80.0585°–88.2011°E`).
- `data/geo/local_units.json` integrates **753 federal local levels** (*6 Mahanagarpalika, 11 Upamahanagarpalika, 276 Nagarpalika, 460 Gaunpalika*) plus **22 protected & special areas** (national parks, wildlife reserves, hunting reserve, development areas) = **775 admin3 units**, joining the Government of Nepal National Geoportal shapefile (`local_unit_nameupdated_wgs.shp`, reconciling **174** renamed local units against legacy COD-AB labels) to OCHA COD-AB P-codes via centroid containment.
- *Boundary alignment note:* OCHA COD-AB geometry reflects widely interoperable UN humanitarian P-codes and does not adjudicate bilateral diplomatic border representations; users requiring the Government of Nepal's May 2020 official administrative map (including Kalapani/Lipulekh/Limpiyadhura) should consult the Survey Department of Nepal (`dos.gov.np`) directly.

### 1.6 OpenStreetMap Overpass API — CI-Only Batch Policy
- Public OpenStreetMap Overpass servers (`overpass-api.de`) enforce strict fair-use rate limits. Dharohar Nepal therefore **does not** poll Overpass from individual visitor browsers; instead, `scripts/sync_osm_hiti.py` executes bounded queries in weekly GitHub Actions CI snapshots under **ODbL 1.0** (`© OpenStreetMap contributors`).

### 1.7 Curated Baselines vs. Live Browser CORS APIs vs. Synthetic Acoustic Demos
- **Curated Baselines (`data/**/*.json`):** Versioned, QA-validated offline JSON compilations guaranteed to work without network access.
- **Live Browser CORS APIs:** Explicitly triggered on user click in the Live CORS Workbench (`#archives/archives`) and Repatriation IIIF inspector (`#commons`) against zero-key CORS endpoints (`query.wikidata.org`, `data.unesco.org`, `en.wikipedia.org`, `commons.wikimedia.org`, `api.artic.edu`).
- **Baja Acoustic Demonstrations (`#living`):** Interactive Web Audio API harmonic/percussive synthesis is **strictly synthetic educational demonstration** illustrating rhythm/timbre relationships—never represented as archival field recordings. For authentic ethnomusicological recordings, consult the **Music Museum of Nepal**, **KU Department of Music**, **ELAR**, and **CNRS Pangloss**.

---

## 2. Primary Source Register

| Domain | Authoritative Primary Sources | License / Terms |
|---|---|---|
| **Hiti, Pokhari & Urban Commons** | Kathmandu Valley Water Supply Management Board (**KVWSMB 2019**, *Stone Spouts and Ponds of Kathmandu Valley*: 573 hitis, 233 pokharis across 10 valley municipalities); NGOFUWS (2006/2008 5-municipality survey); Padma Sunder Joshi; Sudarshan Raj Tiwari; **DANAM** (`danam.cats.uni-heidelberg.de`) | Public reports / DANAM `CC BY-SA 4.0` |
| **Monuments, UNESCO & Hazards** | **UNESCO World Heritage Centre** (`whc.unesco.org/en/statesparties/np`) & Open Data v2.1 (`whc001`); **Department of Archaeology Nepal** (`doa.gov.np`); **KVPT** (`kvptnepal.org`); **NHDP / DANAM** (>2,067 monuments); National Reconstruction Authority (NRA) post-2015 ledger; ICIMOD / DHM 2024 Thame GLOF documentation | `CC BY-SA 3.0 IGO` / `CC BY-SA 4.0` / Public Gov |
| **Epigraphy & Manuscripts** | **Documenta Nepalica** (`nepalica.hadw-bw.de`, TEI-XML); **NGMCP** Universität Hamburg (`ngmcp.fdm.uni-hamburg.de`, 180,000+ MSS); **British Library EAP** (`EAP1023`, `EAP790`, `EAP676`, `EAP272`, `EAP166`); **BDRC** (`library.bdrc.io`); Dhanavajra Vajrācārya (*Licchavikālakā Abhilekha*); D.R. Regmi; Raniero Gnoli | `CC BY-SA 4.0` / `CC0` (BDRC metadata) / IIIF Open |
| **Scripts & Typography** | Unicode Consortium Code Charts & UTC Proposals (`L2/23-028` Ranjana, `L2/14-283` Bhujimol); **Callijatra / Nithya Ranjana** (`callijatra.org.np`, SIL OFL) | Unicode / SIL OFL 1.1 |
| **124 Languages & Oral Heritage** | **National Statistics Office (NSO) Nepal Census 2021** (*National Report on Caste/Ethnicity, Language & Religion*, 2023); **Language Commission of Nepal** (`languagecommission.gov.np`); **ELAR** (`elararchive.org`); **CNRS Pangloss** (`pangloss.cnrs.fr`) | Public National Census / Open Academic |
| **Festivals, Crafts & Baja** | Nepal Panchanga Nirnayak Samiti & Federal Cabinet Nov 13, 2023 Nepal Sambat proclamation; **Music Museum of Nepal** (`musicmuseumnepal.org`, ~1,350 styles); **KU Dept. of Music** (`kumusic.edu.np`); **British Museum EMKP** (`emkp.org`) | Public Cultural / `CC BY-NC` (EMKP) |
| **Repatriation & Museums** | **Nepal Heritage Recovery Campaign** (`nepalheritagerecoverycampaign.org`); **Lost Arts of Nepal**; Lain Singh Bangdel (*Stolen Images of Nepal*, 1989); **Itumbaha Museum**; **National Museum Chhauni**; **Patan Museum**; **Art Institute of Chicago Open API** (`CC0`); **The Met Open Access API** (`CC0`); sibling [**Nepal Heritage Catalogue**](https://prazg.github.io/Nepal_Heritage_Catalogue/) | Public Advocacy / `CC0` Museum APIs |
| **Geographic Boundaries & APIs** | **UN OCHA COD-AB** (`data.humdata.org/dataset/cod-ab-npl`); **National Geoportal, Government of Nepal** (`nationalgeoportal.gov.np`); **Open Knowledge Nepal LocalBoundaries** (`CC BY 4.0`); **Wikidata SPARQL** (`CC0`); **Wikipedia REST v1** (`CC BY-SA 4.0`); **Wikimedia Commons**; **OpenStreetMap Overpass** (`ODbL 1.0`) | `CC BY-IGO` / `CC0` / `CC BY-SA 4.0` / `ODbL 1.0` |

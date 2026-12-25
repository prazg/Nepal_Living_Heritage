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
- **Tilaurakot-Kapilavastu (Archaeological Remains of Ancient Shakya Kingdom):** Nominated by Nepal for inscription, the 47th Session of the World Heritage Committee (Paris, **July 2025**) formally **deferred** the nomination via **Decision `47 COM 8B.19`**. It asked Nepal to complete the investigation and dating of the apsidal temple, to research its religious architecture further, and to resubmit the site as a significant boundary modification of Lumbini (Ref 666). It is therefore categorized accurately as **Tentative / Deferred (`47 COM 8B.19`)** — **NOT** inscribed.

### 1.3 Repatriation Ledger
- Each of the 25 cases in `data/commons/repatriation_insitu.json` lists the reports it rests on. A case counts as **Reinstalled In-Situ** only when a source says the object is back at its shrine or monastery. Objects that reached Nepal but are held in a museum, or whose return to the shrine no source confirms, are **Returned (Museum / Vihara)**.
- The totals (127 objects from the United States, 203 from all countries, to July 2026) are figures reported in the press from the Department of Archaeology, not a count of this ledger.
- Where sources disagree on a date of theft or of making, the record says so. The map positions of the Basuki Nagaraja (Naxal) and the Nhuchhe Bahal Buddha are approximate.
- **Vasudeva-Kamalaja / Laxmi-Narayan of Patko Tole, Patan:** Stolen in 1984, relinquished by the Dallas Museum of Art / US authorities in March 2021, and **reinstalled in-situ at its original Patko Tole temple on December 4–5, 2021** with local Guthi and Nepal Heritage Recovery Campaign (NHRC) leadership.
- **17th-Century Taleju Necklace (Art Institute of Chicago, accession 2010.575, API ID `130700`):** Documented via live AIC API (`https://api.artic.edu/api/v1/artworks/130700/manifest.json`), the repatriation claim led by NHRC and Nepalese stakeholders remains **PENDING (NOT YET RETURNED) as of 2026**. Any observatory claiming it has already returned is erroneous.

### 1.4 Script Encoding & Unicode Pipeline Status
- **Encoded in Unicode:** Devanagari (`U+0900–U+097F`), Tibetan (`U+0F00–U+0FFF`), Limbu / Sirijunga (`U+1900–U+194F`), Lepcha (`U+1C00–U+1C4F`), Tirhuta / Mithilakshar (`U+11480–U+114DF`), Prachalit Nepal Lipi / Newa (`U+11400–U+1147F`, Unicode 9.0, 2016), Gurung Khema (`U+16100–U+1613F`), Kirat Rai (`U+16D40–U+16D7F`), and Sunuwar (`U+11BC0–U+11BFF`).
- **Unencoded / Unicode Pipeline Candidates (as of 2026):**
  - **Ranjana (Lantsa):** Preliminary proposal **`L2/23-028`** by Anshuman Pandey, 2023 (not in Unicode 18.0, and not assigned a finalized Unicode code block; rendered via open SIL OFL fonts such as Callijatra / Nithya Ranjana or vector specimens).
  - **Bhujimol:** Preliminary Unicode candidate proposal **`L2/14-283`** (unencoded; oldest epigraphic script lineage of Kathmandu Valley, e.g., Chabahil Stupa / Licchavi variants).

### 1.5 Administrative Boundaries — OCHA COD-AB 753+22 & GoN 2020 Alignment
- `data/geo/districts.json` (77 districts) and `data/geo/nepal_outline.json` derive from **UN OCHA Common Operational Dataset — Administrative Boundaries (COD-AB)** aligned with **Survey Department of Nepal** WGS 84 (EPSG:4326) geometry (`26.3478°–30.4458°N`, `80.0585°–88.2011°E`).
- `data/geo/local_units.json` integrates **753 federal local levels** (*6 Mahanagarpalika, 11 Upamahanagarpalika, 276 Nagarpalika, 460 Gaunpalika*) plus **22 protected & special areas** (national parks, wildlife reserves, hunting reserve, development areas) = **775 admin3 units**, joining the Government of Nepal National Geoportal shapefile (`local_unit_nameupdated_wgs.shp`, reconciling **174** renamed local units against legacy COD-AB labels) to OCHA COD-AB P-codes via centroid containment.
- *Boundary alignment note:* OCHA COD-AB geometry reflects widely interoperable UN humanitarian P-codes and does not adjudicate bilateral diplomatic border representations; users requiring the Government of Nepal's May 2020 official administrative map (including Kalapani/Lipulekh/Limpiyadhura) should consult the Survey Department of Nepal (`dos.gov.np`) directly.

### 1.6 OpenStreetMap Overpass API — CI-Only Batch Policy
- Public OpenStreetMap Overpass servers enforce strict fair-use limits and are often overloaded. Dharohar Nepal therefore **does not** poll Overpass from individual visitor browsers; instead, `scripts/sync_osm_hiti.py` and `scripts/sync_sacred_sites.py` run once a week in GitHub Actions, in small parts, trying several servers for each, under **ODbL 1.0** (`© OpenStreetMap contributors`).

### 1.7 Curated Baselines vs. Live Browser CORS APIs vs. Synthetic Acoustic Demos
- **Curated Baselines (`data/**/*.json`):** Versioned, QA-validated offline JSON compilations guaranteed to work without network access.
- **Live Browser CORS APIs:** Explicitly triggered on user click in the Live CORS Workbench (`#archives/archives`) and Repatriation IIIF inspector (`#commons`) against zero-key CORS endpoints (`query.wikidata.org`, `data.unesco.org`, `en.wikipedia.org`, `commons.wikimedia.org`, `api.artic.edu`).
- **Baja Acoustic Demonstrations (`#living`):** Interactive Web Audio API harmonic/percussive synthesis is **strictly synthetic educational demonstration** illustrating rhythm/timbre relationships—never represented as archival field recordings. For authentic ethnomusicological recordings, consult the **Music Museum of Nepal**, **KU Department of Music**, **ELAR**, and **CNRS Pangloss**.

### 1.8 Nepal Sambat dates are calculated
- `js/core/lunarCalendar.js` works out the lunar month and day from the positions of the sun and moon at sunrise in Kathmandu (Meeus series, Lahiri ayanamsa, amanta months, leap months included).
- `tests/fixtures/published_festival_dates.json` holds the dates nine festivals were kept between 2018 and 2027; the calculation matches all of them. One published date differs: Jitiya 2082 (calculated 14 September 2025, holiday list 15 September). A panchang can differ by a day when a tithi changes near sunrise.
- For that reason the Coming Festivals list uses the Government of Nepal holiday lists for 2082 and 2083 BS where they cover a festival, and marks every other date **Calculated**. Add each new year's list under `officialHolidayNotices` in `data/living/festivals_ns.json`.
- Bikram Sambat month lengths for 2084 and 2085 are provisional.

### 1.9 Weekly snapshots are not curated
- The Open Sites Register and the register of temples, stupas and monasteries (1.10) show what volunteers have entered in Wikidata and OpenStreetMap. This project filters them to places inside Nepal and adds the district. The entries of the Open Sites Register are not checked one by one; those of the other register were read once, as 1.10 explains.
- **Historic places from OpenStreetMap** are listed only when their name or kind says what they are: a fort, a palace, a kot, a ruin, a pati, a World Heritage site. Volunteers also use the "historic" tags for their own homes, for people, for road junctions and for new welcome gates, and none of that belongs in a public list. Statues, bells and inscriptions are left out because they can be stolen, and positions are rounded to 0.01 degree (about 1 km). The validator refuses a snapshot that breaks these rules.

### 1.10 Temples, stupas and monasteries: what the register is, and is not
- **It is not every temple in Nepal.** No complete list exists. The register (`data/sacred/live_sacred_sites_snapshot.json`) holds what volunteers have mapped in OpenStreetMap, plus the temples and monasteries in Wikidata that are not mapped there. A district with few entries has had few mappers, not few temples: Rolpa had 1 and Kathmandu more than 1,000 in December 2026.
- **The yardstick.** The Buddhist Philosophy Promotion and Monastery Development Committee had registered **3,312** monasteries on 25 December 2026, about six times as many as are mapped. `data/sacred/monastery_register_counts.json` holds only its totals for each district, as shown by its [search page](https://monastery.gov.np/en/monastery), with the date. The entries themselves are not copied, because the site says "All rights reserved". No such figure exists for temples.
- **Kinds are read, not seen.** `scripts/sacred_sites.py` decides between temple, monastery, stupa, math, shrine and "kind not recorded" from the map tags and the words in the name (mandir, gumba, vihar, baha, chaitya, than and so on, in both scripts). A Hindu place of worship whose name says nothing else counts as a temple. Buddhist places whose kind nobody recorded are shown as such.
- **Read one by one, once.** On 25 December 2026 the name and map tags of all 9,523 records first collected were read. Mistakes that follow a pattern became rules in `scripts/sacred_sites.py` ("maandu" is a temple in Karnali; a Shiva temple tagged Buddhist is Hindu). The rest are in `scripts/reference/sacred_site_corrections.json`: 57 records with a corrected kind, religion or name, 158 that repeat another record of the same place, and 27 left out, each with the reason. Every weekly update applies them again, but only while the record still has the name that was read, so a later edit on the map wins. This was reading, not a survey: nobody visited the places, names that looked odd but possible were left alone, and **records added after that date have not been read**. To correct something, edit it on OpenStreetMap or Wikidata; that helps everybody who uses them.
- **What is left out:** places of other faiths; places of worship with no religion and no telling name; and those whose name says they are something else, such as a rest house, a wedding hall or a meditation centre. The file's `left_out` gives the numbers.
- **Duplicates:** two records with the same name within 50 m are merged, and so are the pairs found by reading. Some places mapped twice will remain: ten points within about 650 m of each other in Banepa all say "Chandeshwori temple", for example, and only a visit can tell how many temples there are.
- **Positions are rounded to 0.01 degree (about 1 km)** in the file, on the map and in the downloads, following CONTRIBUTING.md on unguarded shrines. The validator refuses anything finer. Each entry links to its own OpenStreetMap or Wikidata record, which is public and exact.
- **Municipalities** come from the exact position and OCHA COD-AB shapes simplified to about 200 m (`scripts/reference/local_unit_shapes.json`), so a site next to a boundary can be given the neighbouring municipality.
- **Official lists.** `data/sacred/live_monument_lists_snapshot.json` holds the entries of the Department of Archaeology's monument lists whose name says temple, monastery, stupa, math or than, as typed up on English Wikipedia. Most have no position. All 962 entries first kept were read one by one, and 22 were dropped because they are a part of a temple (its lions, its toran, its inscription) or an image in it. Statues, inscriptions and other movable things are left out on purpose, as are entries named only after a deity, which are often images. Many of these monuments are also on the map, so the two totals must not be added.

### 1.11 Figures that could not be confirmed
- An earlier version gave a combined flow of about 2.4 million litres a day for the 224 working hitis. No source for it was found (published estimates differ widely), so it was removed.

---

## 2. Primary Source Register

| Domain | Authoritative Primary Sources | License / Terms |
|---|---|---|
| **Hiti, Pokhari & Urban Commons** | Kathmandu Valley Water Supply Management Board (**KVWSMB 2019**, *Stone Spouts and Ponds of Kathmandu Valley*: 573 hitis, 233 pokharis across 10 valley municipalities); NGOFUWS (2006/2008 5-municipality survey); Padma Sunder Joshi; Sudarshan Raj Tiwari; **DANAM** (`danam.cats.uni-heidelberg.de`) | Public reports / DANAM `CC BY-SA 4.0` |
| **Monuments, UNESCO & Hazards** | **UNESCO World Heritage Centre** (`whc.unesco.org/en/statesparties/np`) & Open Data v2.1 (`whc001`); **Department of Archaeology Nepal** (`doa.gov.np`); **KVPT** (`kvptnepal.org`); **NHDP / DANAM** (>2,067 monuments); National Reconstruction Authority (NRA) post-2015 ledger; ICIMOD / DHM 2024 Thame GLOF documentation | `CC BY-SA 3.0 IGO` / `CC BY-SA 4.0` / Public Gov |
| **Temples, stupas & monasteries** | **OpenStreetMap** contributors; **Wikidata**; **Department of Archaeology** monument lists as typed up on [English Wikipedia](https://en.wikipedia.org/wiki/List_of_monuments_in_Nepal); district totals from the **Buddhist Philosophy Promotion and Monastery Development Committee** (`monastery.gov.np`) | `ODbL 1.0` / `CC0` / `CC BY-SA 4.0` / totals only, cited |
| **Epigraphy & Manuscripts** | **Documenta Nepalica** (`nepalica.hadw-bw.de`, TEI-XML); **NGMCP** Universität Hamburg (`ngmcp.fdm.uni-hamburg.de`, 180,000+ MSS); **British Library EAP** (`EAP1023`, `EAP790`, `EAP676`, `EAP272`, `EAP166`); **BDRC** (`library.bdrc.io`); Dhanavajra Vajrācārya (*Licchavikālakā Abhilekha*); D.R. Regmi; Raniero Gnoli | `CC BY-SA 4.0` / `CC0` (BDRC metadata) / IIIF Open |
| **Scripts & Typography** | Unicode Consortium Code Charts & UTC Proposals (`L2/23-028` Ranjana, `L2/14-283` Bhujimol); **Callijatra / Nithya Ranjana** (`callijatra.org.np`, SIL OFL) | Unicode / SIL OFL 1.1 |
| **124 Languages & Oral Heritage** | **National Statistics Office (NSO) Nepal Census 2021** (*National Report on Caste/Ethnicity, Language & Religion*, 2023); **Language Commission of Nepal** (`languagecommission.gov.np`); **ELAR** (`elararchive.org`); **CNRS Pangloss** (`pangloss.cnrs.fr`) | Public National Census / Open Academic |
| **Festivals, Crafts & Baja** | Nepal Panchanga Nirnayak Samiti & Federal Cabinet Nov 13, 2023 Nepal Sambat proclamation; **Music Museum of Nepal** (`musicmuseumnepal.org`, ~1,350 styles); **KU Dept. of Music** (`kumusic.edu.np`); **British Museum EMKP** (`emkp.org`) | Public Cultural / `CC BY-NC` (EMKP) |
| **Repatriation & Museums** | **Nepal Heritage Recovery Campaign** (`nepalheritagerecoverycampaign.org`); **Lost Arts of Nepal**; Lain Singh Bangdel (*Stolen Images of Nepal*, 1989); **Itumbaha Museum**; **National Museum Chhauni**; **Patan Museum**; **Art Institute of Chicago Open API** (`CC0`); **The Met Open Access API** (`CC0`); sibling [**Nepal Heritage Catalogue**](https://prazg.github.io/Nepal_Heritage_Catalogue/) | Public Advocacy / `CC0` Museum APIs |
| **Geographic Boundaries & APIs** | **UN OCHA COD-AB** (`data.humdata.org/dataset/cod-ab-npl`); **National Geoportal, Government of Nepal** (`nationalgeoportal.gov.np`); **Open Knowledge Nepal LocalBoundaries** (`CC BY 4.0`); **Wikidata SPARQL** (`CC0`); **Wikipedia REST v1** (`CC BY-SA 4.0`); **Wikimedia Commons**; **OpenStreetMap Overpass** (`ODbL 1.0`) | `CC BY-IGO` / `CC0` / `CC BY-SA 4.0` / `ODbL 1.0` |

# Changelog

## Unreleased

### Corrected
- **Repatriation ledger.** Rebuilt from published reports: 25 cases (was 16), each with its sources. Eleven objects are shown as back in their original place (it had one), and the Padmapani record's century, city and monastery are corrected.
- **Padmapani Lokeshvara of Tham Bahil** is shown as back in its shrine. It was reinstalled at Vikramashila Mahavihara, Thamel, on 14 December 2026. The "most recent" return on the ledger page now comes from the dates in the data; it was typed in by hand.
- **Bikram Sambat calendar.** Month lengths for 2080, 2081 and 2082 were wrong, so some dates were a day out. Dates outside 2075–2085 no longer show a made-up BS date.
- **Nepal Sambat month.** It was guessed from the Gregorian month. The lunar month and day are now calculated.
- **UNESCO decision on Tilaurakot (47 COM 8B.19).** The text now says what the Committee asked for.
- **2015 earthquake.** 32 affected districts (was 20), and 825 of 920 monuments rebuilt by August 2026.
- **Other facts.** Nyatapola's building time, the Thame flood mechanism and house count, the Ranjana proposal's status, the Gandaki language act, Jitiya's lunar month, and the species of newt at Mai Pokhari.
- **Map positions** of 18 records, and 11 Wikipedia links that opened the wrong article or none. "Thame" opened a town in Oxfordshire.
- **Open Sites Register.** The first full collection from OpenStreetMap brought in private homes, people's names, road junctions, welcome gates and statues with exact positions. They are no longer listed, and historic places are rounded to about 1 km.
- **Dead links** to The Met's old search, OpenDataNepal, the Ranjana proposal, Documenta Nepalica, NHDP and Callijatra.
- Removed the "~2.4 MLD" hiti flow, for which no source was found.

### Fixed
- **The weekly sync never saved anything.** `git add` with one missing file adds none of them, and errors were hidden, so both runs so far collected data and then discarded it. Each source is now independent, and a run ends red when a source has been out of date for three weeks.
- The weekly sync now triggers a deployment. GitHub does not start one for a push made by a workflow.
- UNESCO changed its coordinate format; both forms are read.
- Wikidata: 185 sites, the same ones each week (was 46 to 55, varying).
- OpenStreetMap: the request is split into small parts, three servers are tried, and a part that fails keeps its last records.
- Links to the issue forms passed 20 field names that the forms do not have, so GitHub dropped the values.
- **Coordinates in public issues** are rounded to about 1 km unless the person says the site is guarded. They were published to about 1 metre, against this project's own security policy.
- The site can be installed on a phone or computer.
- The register checks a point against the national outline and the chosen district, not a rectangle that covers parts of India and Tibet. "Clear" asks first.
- No page is wider than a phone screen (nine were), and the fixed header no longer takes a quarter of it.

### Added
- **Temples, Stupas & Monasteries** (`#sacred`), a seventh hub. It has about 9,300 temples, gumbas, viharas, stupas, chortens, maths and thans mapped by volunteers in all 77 districts, refreshed every week, with a map, filters, CSV and GeoJSON. The search finds a name however it is romanised, and in either script. A second tab has about 940 entries from the Department of Archaeology's monument lists. A third shows what is missing in each district, against the 3,312 monasteries registered with the Government. Positions are rounded to about 1 km. The name and map tags of all 9,523 records first collected, and of all 962 listed monuments, were read one by one: 225 records were joined to another of the same place or left out, and 185 had their kind, religion or name corrected.
- A fourth OpenStreetMap server for the weekly sync, which now also waits as long as a busy server asks.
- **Coming Festivals**: the next year's dates, marked Official or Calculated, with an `.ics` file for phone calendars.
- **Open Sites Register**: heritage sites from the weekly snapshots, with search, province filter and CSV.
- The Met search in the API workbench, with how the museum says it acquired each work.
- Offline use from the first visit, an "Update now" bar for new versions, app icons and a link preview image.
- Keyboard use of the maps, tables and diagrams, page titles for each hub, and reduced-motion support.
- Tests for the calendar, the coordinate rounding, the maps and the sync scripts, and validator checks for districts, ledger sources, issue-form fields, snapshots and the offline file list.

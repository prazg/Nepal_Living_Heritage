# Contributing to Dharohar Nepal · Nepal Living Heritage Observatory

We warmly welcome historians, conservation architects, epigraphers, linguists, ethnomusicologists, *Guthi* stewards, municipal (*Palika*) heritage officers, students, developers, and citizen scientists across Nepal and the global scholarly community!

---

## 1. Zero-Code Citizen-Science Contributions (Recommended)

You can submit verified observations directly without writing code:

1. **In-App 753-Palika Heritage Register (`#archives/register`):** Fill out the cascading Province → District → Palika form, which checks that the point is in the chosen district and adds the Bikram Sambat and Nepal Sambat dates, export GeoJSON/CSV for your own work, or click **Submit via GitHub Issue Form**.
2. **Direct GitHub Issue Forms:**
   - [Hiti & Pokhari Condition Log](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=hiti-condition-log.yml)
   - [Monument Seismic / Urban Hazard Report](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=monument-hazard-report.yml)
   - [Inscription & Epigraphy Record](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=inscription-epigraphy.yml)
   - [Festival, Ritual & Living Craft Record](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=festival-craft-record.yml)
   - [Language & Oral Tradition Record](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=language-oral-record.yml)
   - [Repatriation & Empty Pedestal Link](https://github.com/prazg/Nepal_Living_Heritage/issues/new?template=repatriation-pedestal-link.yml)

---

## 2. Cultural Stewardship, Security & CARE Principles

Dharohar Nepal follows the **CARE Principles for Indigenous Data Governance** (Collective Benefit, Authority to Control, Responsibility, Ethics):

- **Protect Vulnerable Heritage:** **Never** publish pinpoint GPS coordinates of isolated, unguarded shrines, monasteries, or unprotected archaeological sites susceptible to antiquity looting. Generalize coordinates to settlement or ward level.
- **Respect Community & Guthi Consent:** Do not publish restricted esoteric ritual knowledge, private family/monastic manuscripts, or personal details of living elders (e.g., endangered-language speakers) without explicit informed consent.
- **Verify Claims Honestly:** Cite primary sources (DANAM IDs, Documenta Nepalica, DoA, NSO Census 2021, UNESCO Decisions, NHRC dossiers, peer-reviewed monographs). Clearly mark pending repatriation cases, tentative/deferred UNESCO nominations, and approximate dates.

---

## 3. Code & Dataset Pull Request Workflow

Dharohar Nepal is intentionally **zero-build** (browser-native ES Modules + Python 3.12 stdlib only):

1. Fork `https://github.com/prazg/Nepal_Living_Heritage` and create a feature branch (`git checkout -b feat/your-topic`).
2. Keep frontend code strictly vanilla ES Modules (`import ... from '../core/heritageCore.js'`); do not introduce npm build steps or third-party JS frameworks.
3. Escape all dynamic HTML strings with `escapeHtml()`, provide bilingual EN / नेपाली labels via `t(en, ne)`, and test both light and dark themes.
4. Keep Python scripts strictly **Python 3.12+ standard library** (`requirements.txt` has zero external pip dependencies).
5. Run the full QA validator and test suite before opening your Pull Request:

```bash
python scripts/validate.py
python -m unittest discover -s tests -p "test_*.py" -v
node --test tests/core.test.mjs
python scripts/sync_wikidata_heritage.py --dry-run
python scripts/sync_unesco_nepal.py --dry-run
python scripts/sync_osm_hiti.py --dry-run
```

Every Pull Request is automatically gated by [`.github/workflows/validate-pr.yml`](./.github/workflows/validate-pr.yml).

---

## 4. Licensing of Contributions

- Code contributions are submitted under the **MIT License** ([`LICENSE`](./LICENSE)).
- Curated heritage dataset contributions under `data/` are submitted under **CC-BY-4.0** ([`LICENSE-DATA`](./LICENSE-DATA)), unless explicitly documented under a compatible upstream open license (e.g., `CC0`, `CC BY-SA 4.0`, `ODbL 1.0`).

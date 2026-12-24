/**
 * Dharohar Nepal · Repatriation Bridge, Indigenous Commons & Sacred Landscapes Hub
 *
 * Exports:
 *   - renderCommonsHub(container, ctx)
 *
 * Sub-tabs (via ctx.subTab):
 *   1. repatriation (default) — In-Situ Repatriation Ledger (every case lists its sources), Nepal_Heritage_Catalogue bridge,
 *                               Live Art Institute of Chicago API Lookup (Taleju Necklace #130700),
 *                               Shrine Map, GitHub Issue pedestal link, CSV/JSON export
 *   2. governance             — 7 Indigenous Heritage & Commons Institutions (Guthi, Nawa, Barghar, Bheja,
 *                               Mukhiya/Ghempa, Kipat, Choho/Tamba), filters, comparison matrix, CSV/JSON export
 *   3. sacred                 — 14 Sacred Landscapes & Biocultural Pilgrimage Circuits, Map, Elevation/Ramsar/UNESCO
 *                               filters, elevation chart, Nepal_Open_Observatory cross-links, CSV/JSON export
 */

import {
  loadJson,
  escapeHtml,
  t,
  formatNumber,
  ECOSYSTEM_LINKS,
  PROVINCE_COLORS,
  downloadCSV,
  downloadJSON,
  generateGitHubIssueUrl,
  toDevanagariDigits,
  adToBs,
  fetchArticArtwork,
} from '../core/heritageCore.js';
import { createNepalMap } from '../core/mapEngine.js';
import { renderStackedBar, renderBarChart } from '../core/charts.js';

const SUBTABS = [
  { id: 'repatriation', icon: '🪔', en: 'Repatriation & In-Situ Shrines', ne: 'सम्पदा फिर्ता र मूल मन्दिर' },
  { id: 'governance', icon: '🏛', en: 'Indigenous Commons & Guthi (7)', ne: 'गुठी र आदिवासी संस्था (७)' },
  { id: 'sacred', icon: '⛰', en: 'Sacred Landscapes & Beyuls (14)', ne: 'पवित्र भू-दृश्य र बेयुल (१४)' },
];

const REPAT_STATUSES = {
  'Reinstalled In-Situ': { color: '#1e5f4b', badge: 'badge-malachite', en: 'Back in place', ne: 'मूल स्थानमा पुनर्स्थापित' },
  'With Community (Reinstatement Pending)': { color: '#a67212', badge: 'badge-gold', en: 'With its community', ne: 'समुदायलाई हस्तान्तरण' },
  'Returned (Museum / Vihara)': { color: '#243c7a', badge: 'badge-lapis', en: 'Returned, held in Nepal', ne: 'नेपाल फिर्ता, संग्रहालयमा' },
  'Pending / Active Campaign': { color: '#b8293d', badge: 'badge-vermilion', en: 'Not yet returned', ne: 'फिर्ता हुन बाँकी' },
};

const PROVINCES = ['All', 'Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'];

function normProv(p) {
  const s = String(p || '').trim();
  return s === 'Sudurpaschim' ? 'Sudurpashchim' : s;
}

function statusMeta(status) {
  return REPAT_STATUSES[status] || REPAT_STATUSES['Returned (Museum / Vihara)'];
}

const statusLabel = (status) => t(statusMeta(status).en, statusMeta(status).ne);

function legalBadgeClass(cat) {
  if (cat === 'Municipal Statutory Act') return 'badge-malachite';
  if (cat === 'National Statutory & Customary') return 'badge-lapis';
  if (cat === 'Co-Management & Customary') return 'badge-gold';
  if (cat === 'Historically Abolished (1968)') return 'badge-vermilion';
  return 'badge-terracotta';
}

function sacredColor(site) {
  const tags = site.tags || [];
  if (tags.includes('UNESCO') || tags.includes('Ramsar')) return '#243c7a';
  if (tags.includes('Beyul')) return '#1e5f4b';
  if (Number(site.elevM) >= 3500) return '#a67212';
  return '#9e3528';
}

export async function renderCommonsHub(container, ctx = {}) {
  const navigate = typeof ctx.navigate === 'function' ? ctx.navigate : null;
  const requestedSub = SUBTABS.some((s) => s.id === ctx.subTab) ? ctx.subTab : 'repatriation';
  let activeSub = requestedSub;

  const [repatData, govData, sacredData] = await Promise.all([
    loadJson('./data/commons/repatriation_insitu.json'),
    loadJson('./data/commons/indigenous_governance.json'),
    loadJson('./data/commons/sacred_landscapes.json'),
  ]);

  container.innerHTML = `
    <section class="hero-banner" style="padding:1.35rem 1.65rem">
      <div class="hero-eyebrow">
        <span aria-hidden="true">🪔</span>
        <span>${escapeHtml(t('Living Shrines · Customary Commons · Biocultural Landscapes', 'जीवन्त मन्दिर · सामुदायिक संस्था · पवित्र भू-दृश्य'))}</span>
      </div>
      <h1>${escapeHtml(t('Repatriation Bridge, Indigenous Commons & Sacred Landscapes', 'सम्पदा फिर्ता सेतु, आदिवासी सामुदायिक संस्था र पवित्र भू-दृश्य'))}</h1>
      <p>
        ${escapeHtml(
          t(
            'Closing the provenance loop from foreign museum galleries back to Nepal’s living pedestals—while documenting the 7 indigenous governance systems (Guthi, Nawa, Barghar, Bheja, Mukhiya/Ghempa, Kipat, Choho/Tamba) and 14 biocultural sacred landscapes across all 7 provinces.',
            'विदेशका संग्रहालयबाट नेपालका मूल आसनसम्म सम्पदा फिर्ताको प्रमाण-शृङ्खला जोड्दै, ७ आदिवासी सामुदायिक शासन प्रणाली र ७ प्रदेशका १४ पवित्र भू-दृश्यको खुला अभिलेख।'
          )
        )}
      </p>
    </section>

    <nav class="subnav" id="commons-subnav" aria-label="${escapeHtml(t('Commons hub sections', 'सम्पदा सामुदायिक उप-खण्ड'))}">
      ${SUBTABS.map(
        (tab) => `
        <button type="button" class="subnav-btn${activeSub === tab.id ? ' active' : ''}" data-sub="${escapeHtml(tab.id)}">
          <span aria-hidden="true">${tab.icon}</span> ${escapeHtml(t(tab.en, tab.ne))}
        </button>
      `
      ).join('')}
    </nav>

    <div id="commons-body"></div>
  `;

  const bodyEl = container.querySelector('#commons-body');

  async function renderActiveSubTab() {
    container.querySelectorAll('#commons-subnav .subnav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.sub === activeSub);
    });
    if (activeSub === 'repatriation') {
      await renderRepatriationView(bodyEl, repatData);
    } else if (activeSub === 'governance') {
      renderGovernanceView(bodyEl, govData);
    } else {
      await renderSacredView(bodyEl, sacredData);
    }
  }

  container.querySelectorAll('#commons-subnav .subnav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextSub = btn.dataset.sub;
      if (nextSub === activeSub) return;
      if (navigate) {
        navigate('commons', nextSub);
      } else {
        activeSub = nextSub;
        renderActiveSubTab();
      }
    });
  });

  await renderActiveSubTab();
}

/* ============================================================================
 * SUB-TAB 1: REPATRIATION BRIDGE & IN-SITU SHRINE LEDGER
 * ========================================================================== */
async function renderRepatriationView(host, repatData) {
  const cases = repatData.cases || [];
  const meta = repatData.metadata || {};

  let statusFilter = 'All';
  let searchQuery = '';
  let selectedCaseId = cases[0] ? cases[0].id : null;

  const statusCount = (status) => cases.filter((c) => c.status === status).length;
  const countInSitu = statusCount('Reinstalled In-Situ');
  const countPending = statusCount('Pending / Active Campaign');
  const totals = meta.totals || {};
  // The last object put back, from the dates in the ledger (ISO dates sort as text).
  const latestReturn = cases
    .filter((c) => c.reinstalledOn)
    .reduce((a, b) => (b.reinstalledOn > a.reinstalledOn ? b : a));
  const latestAd = new Date(`${latestReturn.reinstalledOn}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const latestBs = adToBs(latestReturn.reinstalledOn);

  const pedestalIssueUrl = generateGitHubIssueUrl('repatriation-pedestal-link.yml', '[Pedestal Link] ');

  host.innerHTML = `
    <!-- Cross-Link Bridge Banner to Nepal_Heritage_Catalogue -->
    <div class="callout heritage">
      <div class="flex-between" style="align-items:flex-start">
        <div style="flex:1 1 540px">
          <strong>${escapeHtml(t('Closing the Provenance Loop with Nepal Heritage Catalogue:', 'Nepal Heritage Catalogue सँग प्रमाण-शृङ्खला सेतु:'))}</strong>
          <div class="mt-1 text-sm">${escapeHtml(t(meta.bridgeNote || '', meta.bridgeNoteNe || meta.bridgeNote || ''))}</div>
        </div>
        <div class="flex-row">
          <a class="btn btn-gold btn-sm" href="${escapeHtml(ECOSYSTEM_LINKS.heritageCatalogue)}" target="_blank" rel="noopener">
            ${escapeHtml(t('Nepal Heritage Catalogue (Diaspora) ↗', 'प्रवासी कलाकृति सूची ↗'))}
          </a>
          <a class="btn btn-primary btn-sm" href="${escapeHtml(pedestalIssueUrl)}" target="_blank" rel="noopener">
            + ${escapeHtml(t('Link Empty Pedestal / Repatriation Record', 'खाली आसन / फिर्ता अभिलेख जोड्नुहोस्'))}
          </a>
        </div>
      </div>
      <div class="flex-row mt-1 text-xs">
        <span class="text-muted"><strong>${escapeHtml(t('Key Archives & Stewardship Partners:', 'प्रमुख साझेदार अभिलेख:'))}</strong></span>
        ${(meta.partners || [])
          .map(
            (p) => `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener" class="badge badge-muted">${escapeHtml(p.name)} ↗</a>`
          )
          .join('')}
        <span class="badge badge-muted">Lost Arts of Nepal</span>
        <span class="badge badge-muted">National Museum Chhauni · Patan Museum</span>
      </div>
    </div>

    <!-- KPI Strip -->
    <div class="kpi-grid">
      <div class="kpi-card gold">
        <div class="kpi-label">${escapeHtml(t('Cumulative US → Nepal Returns', 'अमेरिकाबाट कुल फिर्ता'))}</div>
        <div class="kpi-value">${formatNumber(totals.fromUnitedStates)} ${escapeHtml(t('objects', 'वस्तु'))}</div>
        <div class="kpi-note">${escapeHtml(t(`${totals.fromAllCountries} from all countries, July 2026 ·`, `सबै देशबाट ${toDevanagariDigits(totals.fromAllCountries)}, जुलाई २०२६ ·`))} <a href="${escapeHtml(totals.sourceUrl)}" target="_blank" rel="noopener">${escapeHtml(totals.sourceTitle)}</a></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t('Cases in This Ledger', 'यस अभिलेखका प्रकरण'))}</div>
        <div class="kpi-value">${formatNumber(cases.length)}</div>
        <div class="kpi-note">${escapeHtml(t('Anchored to original in-situ shrines inside Nepal', 'नेपालभित्रका मूल मन्दिर र विहारसँग जोडिएका'))}</div>
      </div>
      <div class="kpi-card malachite">
        <div class="kpi-label">${escapeHtml(t('Back in Their Original Place', 'मूल स्थानमा पुनर्स्थापित'))}</div>
        <div class="kpi-value">${formatNumber(countInSitu)}</div>
        <div class="kpi-note">${escapeHtml(t(`Most recent: ${latestReturn.artifact}, ${latestAd}`, `पछिल्लो: ${latestReturn.artifactNe}, ${toDevanagariDigits(latestBs.year)} ${latestBs.monthNameNe} ${toDevanagariDigits(latestBs.day)}`))}</div>
      </div>
      <div class="kpi-card vermilion">
        <div class="kpi-label">${escapeHtml(t('Pending / Active Campaigns', 'प्रतीक्षारत / सक्रिय अभियान'))}</div>
        <div class="kpi-value">${formatNumber(countPending)} ${escapeHtml(t('Unreturned', 'अझै फिर्ता बाँकी'))}</div>
        <div class="kpi-note">${escapeHtml(t('In Chicago, Paris and London, and one last seen at auction', 'शिकागो, पेरिस र लन्डनमा; एउटा लिलामीमा देखिएको'))}</div>
      </div>
    </div>

    <!-- Live Art Institute of Chicago API Lookup Panel (Taleju Necklace #130700) -->
    <section class="card mb-2" style="border-left:4px solid var(--vermilion)">
      <div class="card-header">
        <div>
          <div class="flex-row mb-1">
            <span class="badge badge-vermilion">${escapeHtml(t('Not returned as of October 2026', 'अक्टोबर २०२६ सम्म फिर्ता भएको छैन'))}</span>
            <span class="badge badge-lapis">${escapeHtml(t("Live from the museum's API", 'संग्रहालयको API बाट प्रत्यक्ष'))}</span>
          </div>
          <h2 class="card-title">${escapeHtml(t('Taleju Necklace at the Art Institute of Chicago (accession 2010.575)', 'तलेजु कण्ठहार — आर्ट इन्स्टिच्युट अफ शिकागो (२०१०.५७५)'))}</h2>
          <p class="card-subtitle">
            ${escapeHtml(
              t(
                'Necklace of about 1650, inscribed by King Pratap Malla for the goddess Taleju. It was moved to the Hanuman Dhoka museum in 1970 and was missing by 1976. Look up the museum’s own record below, including the provenance it publishes.',
                'प्रमाणित अभिलेख: राजा प्रतापमल्लदेवको अभिलेखयुक्त १७औं शताब्दीको तलेजु कण्ठहार (१९७६ सम्ममा हनुमानढोका संग्रहालयबाट हराएको)। संग्रहालयको आफ्नै अभिलेख तल हेर्नुहोस्।'
              )
            )}
          </p>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-lapis" id="artic-lookup-btn">
            🔎 ${escapeHtml(t("Look up the museum's record", 'संग्रहालयको अभिलेख हेर्नुहोस्'))}
          </button>
          <a class="btn btn-sm" href="https://api.artic.edu/api/v1/artworks/130700/manifest.json" target="_blank" rel="noopener">
            IIIF Manifest ↗
          </a>
        </div>
      </div>
      <div id="artic-live-result"></div>
    </section>

    <!-- Status Distribution & Controls -->
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t(`Shrine Map and ${cases.length}-Case Ledger`, `मूल मन्दिर नक्सा र ${toDevanagariDigits(cases.length)} प्रकरणको अभिलेख`))}</h2>
          <p class="card-subtitle">${escapeHtml(t('Filter by legal & community restitution status · Click any shrine marker or table row to inspect provenance details.', 'फिर्ता स्थितिअनुसार छान्नुहोस् · विवरण हेर्न नक्साको बिन्दु वा तालिकाको पङ्क्तिमा क्लिक गर्नुहोस्।'))}</p>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-sm" id="repat-csv-btn">⬇ CSV</button>
          <button type="button" class="btn btn-sm" id="repat-json-btn">⬇ JSON</button>
        </div>
      </div>

      <div class="mb-2">
        ${renderStackedBar({
          segments: Object.entries(REPAT_STATUSES).map(([status, m]) => ({
            label: t(m.en, m.ne),
            value: statusCount(status),
            color: m.color,
          })),
          total: cases.length,
        })}
      </div>

      <div class="filter-bar">
        <div style="flex:2 1 360px">
          <div class="text-xs text-muted mb-1" style="font-weight:700;text-transform:uppercase">${escapeHtml(t('Restitution Status', 'फिर्ता स्थिति'))}</div>
          <div class="chip-row" id="repat-status-chips"></div>
        </div>
        <div class="field" style="flex:1 1 220px">
          <label for="repat-search">${escapeHtml(t('Search Artifact, Shrine or Museum', 'मूर्ति, मन्दिर वा संग्रहालय खोज्नुहोस्'))}</label>
          <input type="text" id="repat-search" placeholder="${escapeHtml(t('e.g., Itumbaha, Patan, Met, Taleju…', 'जस्तै: इटुम्बहाल, पाटन, तलेजु…'))}" />
        </div>
      </div>

      <div class="split-60-40 mb-2">
        <div id="repat-map-host"></div>
        <div id="repat-inspector-host"></div>
      </div>

      <div id="repat-table-host"></div>
    </section>
  `;

  // Wire Live Art Institute of Chicago API Lookup
  const articBtn = host.querySelector('#artic-lookup-btn');
  const articResult = host.querySelector('#artic-live-result');
  articBtn.addEventListener('click', async () => {
    articBtn.disabled = true;
    articResult.innerHTML = `<div class="callout">${escapeHtml(t('Querying live Art Institute of Chicago public API (api.artic.edu/api/v1/artworks/130700)…', 'आर्ट इन्स्टिच्युट अफ शिकागोको प्रत्यक्ष API जाँच हुँदैछ…'))}</div>`;
    try {
      const resp = await fetchArticArtwork(130700);
      const d = (resp && resp.data) || {};
      const iiifBase = (resp && resp.config && resp.config.iiif_url) || 'https://www.artic.edu/iiif/2';
      const thumbUrl = d.image_id ? `${iiifBase}/${encodeURIComponent(d.image_id)}/full/400,/0/default.jpg` : null;

      articResult.innerHTML = `
        <div class="card" style="background:var(--surface-elevated);border:1px solid var(--lapis)">
          <div class="flex-between mb-1">
            <span class="badge badge-lapis">${escapeHtml(t(`From api.artic.edu · record updated ${String(d.updated_at || '').slice(0, 10)}`, `api.artic.edu बाट · अद्यावधिक ${String(d.updated_at || '').slice(0, 10)}`))}</span>
          </div>
          <div class="flex-row" style="align-items:flex-start;gap:1rem">
            ${
              thumbUrl
                ? `<img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(d.title || 'Taleju Necklace')}" style="width:120px;height:120px;object-fit:cover;border-radius:var(--radius-sm);border:1px solid var(--border);flex-shrink:0" loading="lazy" />`
                : ''
            }
            <div style="flex:1 1 260px">
              <h3 style="margin-bottom:0.25rem">${escapeHtml(d.title || 'Necklace (AIC #130700)')}</h3>
              <div class="text-sm text-muted">
                <strong>${escapeHtml(t('Date:', 'कालखण्ड:'))}</strong> ${escapeHtml(d.date_display || '—')} ·
                <strong>${escapeHtml(t('Origin:', 'उत्पत्ति:'))}</strong> ${escapeHtml(d.place_of_origin || 'Nepal')}
              </div>
              <div class="text-sm text-muted mt-1">
                <strong>${escapeHtml(t('Medium:', 'सामग्री:'))}</strong> ${escapeHtml(d.medium_display || '—')}
              </div>
              <div class="text-sm text-muted mt-1">
                <strong>${escapeHtml(t('Credit Line:', 'संग्रह विवरण:'))}</strong> ${escapeHtml(d.credit_line || '—')}
              </div>
              ${
                d.provenance_text
                  ? `<details class="text-sm mt-1"><summary>${escapeHtml(t('Provenance published by the museum', 'संग्रहालयले प्रकाशित गरेको स्वामित्व विवरण'))}</summary><p class="text-sm text-muted mt-1">${escapeHtml(d.provenance_text)}</p></details>`
                  : ''
              }
              <div class="text-sm mt-1">
                <strong>${escapeHtml(t('Currently On View:', 'हाल प्रदर्शनीमा:'))}</strong>
                <span class="badge ${d.is_on_view ? 'badge-gold' : 'badge-muted'}">${d.is_on_view ? escapeHtml(`Yes (${d.gallery_title || 'Gallery'})`) : escapeHtml('Not currently on view')}</span>
              </div>
              <div class="flex-row mt-1">
                <a class="btn btn-sm btn-lapis" href="https://www.artic.edu/artworks/130700" target="_blank" rel="noopener">AIC Record #130700 ↗</a>
                <a class="btn btn-sm" href="https://api.artic.edu/api/v1/artworks/130700/manifest.json" target="_blank" rel="noopener">IIIF Manifest JSON ↗</a>
              </div>
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      articResult.innerHTML = `
        <div class="callout warn">
          <strong>${escapeHtml(t('The museum’s API could not be reached:', 'संग्रहालयको API मा सम्पर्क हुन सकेन:'))}</strong>
          ${escapeHtml(err && err.message ? err.message : 'Network error')}.
          <br />
          <span class="text-xs">
            ${escapeHtml(
              t(
                'When this page was last checked, in December 2026, the necklace was still at the Art Institute of Chicago.',
                'डिसेम्बर २०२६ मा जाँच गर्दा कण्ठहार आर्ट इन्स्टिच्युट अफ शिकागोमै थियो।'
              )
            )}
          </span>
        </div>
      `;
    } finally {
      articBtn.disabled = false;
    }
  });

  const statusChipsHost = host.querySelector('#repat-status-chips');
  const searchInput = host.querySelector('#repat-search');
  const mapHost = host.querySelector('#repat-map-host');
  const inspectorHost = host.querySelector('#repat-inspector-host');
  const tableHost = host.querySelector('#repat-table-host');

  function getFilteredCases() {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (!q) return true;
      return [c.artifact, c.artifactNe, c.originalShrine, c.foreignHolder, c.era, c.returnDate, c.notes]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }

  function toMapPoints(list) {
    return list.map((c) => {
      const sm = statusMeta(c.status);
      const isSel = c.id === selectedCaseId;
      return {
        id: c.id,
        lat: c.lat,
        lon: c.lon,
        radius: isSel ? 7.5 : c.status === 'Pending / Active Campaign' ? 6 : 5,
        color: sm.color,
        label: c.artifact,
        showLabel: isSel,
        tooltipHtml: `<strong>${escapeHtml(c.artifact)}</strong><br><span style="color:${sm.color};font-weight:700">${escapeHtml(statusLabel(c.status))}</span><br><span style="color:var(--ink-muted)">${escapeHtml(c.originalShrine)} (${escapeHtml(c.stolenYear)})</span>`,
        onClick: () => {
          selectedCaseId = c.id;
          refreshRepatViews();
        },
      };
    });
  }

  const repatMap = await createNepalMap(mapHost, {
    points: toMapPoints(cases),
    colorByDistrict: (p) => PROVINCE_COLORS[normProv(p.province)] || '#e7dfd3',
    legend: Object.entries(REPAT_STATUSES).map(([status, m]) => ({
      color: m.color,
      label: `${t(m.en, m.ne)} (${formatNumber(statusCount(status))})`,
    })),
  });

  function renderCaseInspector(filtered) {
    if (!filtered.some((c) => c.id === selectedCaseId)) {
      selectedCaseId = filtered[0] ? filtered[0].id : null;
    }
    const c = filtered.find((item) => item.id === selectedCaseId);
    if (!c) {
      inspectorHost.innerHTML = `<div class="empty-state">${escapeHtml(t('No matching cases found.', 'मिल्दो अभिलेख फेला परेन।'))}</div>`;
      return;
    }
    const sm = statusMeta(c.status);
    const caseIssueUrl = generateGitHubIssueUrl(
      'repatriation-pedestal-link.yml',
      `[Pedestal Link] ${c.artifact}`,
      {
        site_name: `${c.artifact} — ${c.originalShrine}`,
        province: c.province,
        district: c.district,
        museum_ref: c.foreignHolder,
      }
    );

    inspectorHost.innerHTML = `
      <div class="card" style="height:100%;background:var(--surface-elevated);border-top:3px solid ${sm.color}">
        <div class="flex-between mb-1">
          <span class="badge ${sm.badge}">${escapeHtml(statusLabel(c.status))}</span>
          <span class="text-xs font-mono text-muted">${Number(c.lat).toFixed(4)}°N, ${Number(c.lon).toFixed(4)}°E</span>
        </div>
        <h3 style="font-family:var(--font-display);font-size:1.12rem;margin-bottom:0.15rem">${escapeHtml(c.artifact)}</h3>
        ${c.artifactNe ? `<div class="text-sm text-muted mb-1">${escapeHtml(c.artifactNe)}</div>` : ''}
        <div class="text-xs text-muted mb-1">
          <strong>${escapeHtml(t('Era:', 'कालखण्ड:'))}</strong> ${escapeHtml(c.era)} ·
          <strong>${escapeHtml(t('Stolen:', 'चोरी वर्ष:'))}</strong> ${escapeHtml(c.stolenYear)}
        </div>
        <div class="text-xs mb-1">
          <strong>${escapeHtml(t('Original In-Situ Shrine:', 'मूल मन्दिर / विहार:'))}</strong> ${escapeHtml(c.originalShrine)}
        </div>
        <div class="text-xs mb-1">
          <strong>${escapeHtml(t('Foreign Museum / Holder:', 'विदेशी संग्रहालय / धारक:'))}</strong> ${escapeHtml(c.foreignHolder)}
        </div>
        <div class="text-xs mb-1">
          <strong>${escapeHtml(t('Return / Current Status:', 'फिर्ता / वर्तमान स्थिति:'))}</strong> ${escapeHtml(c.returnDate)}
          ${c.currentLocation ? ` · <span class="text-muted">${escapeHtml(c.currentLocation)}</span>` : ''}
        </div>
        <p class="text-sm mt-1">${escapeHtml(c.notes)}</p>
        <div class="text-xs mt-1">
          <strong>${escapeHtml(t('Sources:', 'स्रोत:'))}</strong>
          <ul class="source-list">
            ${(c.sources || [])
              .map((s) => `<li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${escapeHtml(s.title)}</a> <span class="text-muted">(${escapeHtml(s.date)})</span></li>`)
              .join('')}
          </ul>
        </div>
        <div class="flex-row mt-1">
          ${
            c.iiifManifest
              ? `<a class="btn btn-sm btn-lapis" href="${escapeHtml(c.iiifManifest)}" target="_blank" rel="noopener">IIIF Manifest #${escapeHtml(c.articId)} ↗</a>`
              : ''
          }
          <a class="btn btn-sm" href="${escapeHtml(caseIssueUrl)}" target="_blank" rel="noopener">
            ${escapeHtml(t('Update Pedestal Record ↗', 'अभिलेख अद्यावधिक ↗'))}
          </a>
        </div>
      </div>
    `;
  }

  function renderCaseTable(filtered) {
    if (!filtered.length) {
      tableHost.innerHTML = `<div class="empty-state">${escapeHtml(t('No repatriation cases match the current filter.', 'छानिएको फिल्टरमा कुनै अभिलेख छैन।'))}</div>`;
      return;
    }
    tableHost.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('Artifact & Era', 'कलाकृति र कालखण्ड'))}</th>
              <th>${escapeHtml(t('Original Shrine (In-Situ)', 'मूल मन्दिर / स्थल'))}</th>
              <th>${escapeHtml(t('Stolen', 'चोरी'))}</th>
              <th>${escapeHtml(t('Foreign Holder', 'विदेशी संग्रहालय'))}</th>
              <th>${escapeHtml(t('Return / Current Status', 'फिर्ता / वर्तमान स्थिति'))}</th>
              <th>${escapeHtml(t('Status', 'अवस्था'))}</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map((c) => {
                const sm = statusMeta(c.status);
                const isSel = c.id === selectedCaseId;
                return `
                  <tr data-case-id="${escapeHtml(c.id)}" style="cursor:pointer;${isSel ? 'background:var(--terracotta-soft)' : ''}">
                    <td>
                      <strong>${escapeHtml(c.artifact)}</strong>
                      <div class="text-xs text-muted">${escapeHtml(c.era)}</div>
                    </td>
                    <td>
                      ${escapeHtml(c.originalShrine)}
                      <div class="text-xs font-mono text-muted">${Number(c.lat).toFixed(4)}°, ${Number(c.lon).toFixed(4)}°</div>
                    </td>
                    <td class="text-xs">${escapeHtml(c.stolenYear)}</td>
                    <td class="text-xs">${escapeHtml(c.foreignHolder)}</td>
                    <td class="text-xs">${escapeHtml(c.returnDate)}</td>
                    <td><span class="badge ${sm.badge}">${escapeHtml(statusLabel(c.status))}</span></td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    tableHost.querySelectorAll('tr[data-case-id]').forEach((row) => {
      row.addEventListener('click', () => {
        selectedCaseId = row.dataset.caseId;
        refreshRepatViews();
      });
    });
  }

  function refreshRepatViews() {
    statusChipsHost.innerHTML = ['All', ...Object.keys(REPAT_STATUSES)].map((st) => {
      const cnt = st === 'All' ? cases.length : cases.filter((c) => c.status === st).length;
      return `
        <button type="button" class="chip${statusFilter === st ? ' active' : ''}" data-status="${escapeHtml(st)}">
          ${escapeHtml(st === 'All' ? t('All', 'सबै') : statusLabel(st))} (${formatNumber(cnt)})
        </button>
      `;
    }).join('');

    statusChipsHost.querySelectorAll('[data-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset.status;
        refreshRepatViews();
      });
    });

    const filtered = getFilteredCases();
    renderCaseInspector(filtered);
    repatMap.update({ points: toMapPoints(filtered) });
    renderCaseTable(filtered);
  }

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    refreshRepatViews();
  });

  host.querySelector('#repat-csv-btn').addEventListener('click', () => {
    const rows = getFilteredCases().map((c) => ({ ...c, sources: (c.sources || []).map((s) => s.url) }));
    downloadCSV('dharohar_nepal_repatriation_insitu.csv', rows, [
      'id',
      'artifact',
      'era',
      'originalShrine',
      'district',
      'province',
      'lat',
      'lon',
      'stolenYear',
      'foreignHolder',
      'returnDate',
      'status',
      'articId',
      'iiifManifest',
      'notes',
      'sources',
    ]);
  });

  host.querySelector('#repat-json-btn').addEventListener('click', () => {
    downloadJSON('dharohar_nepal_repatriation_insitu.json', {
      metadata: meta,
      cases: getFilteredCases(),
    });
  });

  refreshRepatViews();
}

/* ============================================================================
 * SUB-TAB 2: INDIGENOUS COMMONS & HERITAGE GOVERNANCE INSTITUTIONS (7)
 * ========================================================================== */
function renderGovernanceView(host, govData) {
  const institutions = govData.institutions || [];
  const legalCategories = ['All', ...Array.from(new Set(institutions.map((i) => i.legalCategory).filter(Boolean)))];

  let provFilter = 'All';
  let legalFilter = 'All';
  let query = '';

  host.innerHTML = `
    <div class="callout ecology">
      <strong>${escapeHtml(t('Why Nepal’s Monuments Survived Centuries:', 'नेपाली सम्पदा शताब्दीयौंसम्म जीवित रहनुको आधार:'))}</strong>
      ${escapeHtml(
        t(
          'Stone spouts, rammed-earth walled cities, sacred alpine forests, and earthen Tarai canals endure because indigenous institutions bind architectural maintenance, watershed ecology, and collective ritual into self-governing commons—ranging from Licchavi-era Guthis to Barbardiya Municipality’s statutory January 2021 Badghar Act.',
          'ढुङ्गेधारा, हिमाली गुम्बा, पवित्र वन र तराईका कुलोहरू शताब्दीयौंसम्म टिकिरहनुको मुख्य कारण गुठी, नावा, बरघर, भेजा, मुखिया/घेम्पा र चोहो/ताम्बाजस्ता आदिवासी सामुदायिक संस्था हुन्।'
        )
      )}
    </div>

    <div class="filter-bar">
      <div class="field">
        <label for="gov-prov-select">${escapeHtml(t('Province', 'प्रदेश'))}</label>
        <select id="gov-prov-select">
          ${PROVINCES.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p === 'All' ? t('All 7 Provinces', 'सबै ७ प्रदेश') : p)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="gov-legal-select">${escapeHtml(t('Legal Recognition Status', 'कानुनी मान्यता स्थिति'))}</label>
        <select id="gov-legal-select">
          ${legalCategories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c === 'All' ? t('All Legal Categories', 'सबै कानुनी अवस्था') : c)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="gov-search">${escapeHtml(t('Search Institution or Community', 'संस्था वा समुदाय खोज्नुहोस्'))}</label>
        <input type="text" id="gov-search" placeholder="${escapeHtml(t('e.g., Guthi, Barghar, Nawa, Kipat…', 'जस्तै: गुठी, बरघर, नावा, किपट…'))}" />
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm" id="gov-csv-btn">⬇ CSV</button>
        <button type="button" class="btn btn-sm" id="gov-json-btn">⬇ JSON</button>
      </div>
    </div>

    <div id="gov-cards-host" class="grid-2"></div>

    <section class="card mt-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('Comparative Governance & Statutory Matrix', 'तुलनात्मक सामुदायिक शासन र कानुनी तालिका'))}</h2>
          <p class="card-subtitle">${escapeHtml(t('Cross-comparing heritage roles, watershed/forest commons stewardship, and municipal/federal legal status across Nepal.', 'सम्पदा संरक्षण, पारिस्थितिक भूमिका र कानुनी मान्यताको तुलनात्मक विवरण।'))}</p>
        </div>
      </div>
      <div id="gov-matrix-host"></div>
    </section>
  `;

  const provSelect = host.querySelector('#gov-prov-select');
  const legalSelect = host.querySelector('#gov-legal-select');
  const searchInput = host.querySelector('#gov-search');
  const cardsHost = host.querySelector('#gov-cards-host');
  const matrixHost = host.querySelector('#gov-matrix-host');

  function getFiltered() {
    const q = query.trim().toLowerCase();
    return institutions.filter((inst) => {
      if (provFilter !== 'All' && !(inst.provinces || []).map(normProv).includes(provFilter)) return false;
      if (legalFilter !== 'All' && inst.legalCategory !== legalFilter) return false;
      if (!q) return true;
      return [
        inst.name,
        inst.nepali,
        inst.community,
        ...(inst.subTypes || []),
        inst.heritageRole,
        inst.ecologicalRole,
        inst.legalStatus,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }

  function render() {
    const list = getFiltered();
    if (!list.length) {
      cardsHost.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${escapeHtml(t('No indigenous governance institutions match your filters.', 'फिल्टरअनुसार कुनै संस्था भेटिएन।'))}</div>`;
      matrixHost.innerHTML = `<div class="empty-state">${escapeHtml(t('No matching rows.', 'कुनै पङ्क्ति छैन।'))}</div>`;
      return;
    }

    cardsHost.innerHTML = list
      .map(
        (inst) => `
        <article class="card" style="border-top:3px solid ${inst.legalCategory === 'Municipal Statutory Act' ? 'var(--malachite)' : inst.legalCategory === 'Historically Abolished (1968)' ? 'var(--vermilion)' : 'var(--terracotta)'}">
          <div class="flex-between mb-1">
            <span class="badge ${legalBadgeClass(inst.legalCategory)}">${escapeHtml(inst.legalCategory || 'Customary')}</span>
            <div class="flex-row" style="gap:0.25rem">
              ${(inst.provinces || []).map((p) => `<span class="badge badge-muted">${escapeHtml(p)}</span>`).join('')}
            </div>
          </div>
          <h3 style="font-family:var(--font-display);font-size:1.12rem;margin-bottom:0.15rem">
            ${escapeHtml(inst.name)} <span class="text-muted" style="font-weight:400;font-size:0.92rem">· ${escapeHtml(inst.nepali)}</span>
          </h3>
          <div class="text-xs text-muted mb-1"><strong>${escapeHtml(t('Community:', 'समुदाय:'))}</strong> ${escapeHtml(inst.community)}</div>

          <div class="chip-row mb-1" style="gap:0.3rem">
            ${(inst.subTypes || []).map((st) => `<span class="badge badge-gold" style="font-size:0.68rem">${escapeHtml(st)}</span>`).join('')}
          </div>

          <div class="text-sm mt-1">
            <strong>${escapeHtml(t('Heritage Role:', 'सम्पदा भूमिका:'))}</strong> ${escapeHtml(inst.heritageRole)}
          </div>
          <div class="text-sm mt-1">
            <strong>${escapeHtml(t('Ecological Commons Role:', 'पारिस्थितिक भूमिका:'))}</strong> ${escapeHtml(inst.ecologicalRole)}
          </div>
          <div class="callout ${inst.legalCategory === 'Municipal Statutory Act' ? 'ecology' : inst.legalCategory === 'Historically Abolished (1968)' ? 'danger' : 'warn'} text-xs mt-1 mb-1">
            <strong>${escapeHtml(t('Legal Status:', 'कानुनी स्थिति:'))}</strong> ${escapeHtml(inst.legalStatus)}
          </div>
        </article>
      `
      )
      .join('');

    matrixHost.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('Institution', 'संस्था'))}</th>
              <th>${escapeHtml(t('Community & Provinces', 'समुदाय र प्रदेश'))}</th>
              <th>${escapeHtml(t('Sub-Types / Offices', 'उप-प्रकार / पद'))}</th>
              <th>${escapeHtml(t('Ecological & Commons Role', 'पारिस्थितिक भूमिका'))}</th>
              <th>${escapeHtml(t('Legal Status', 'कानुनी स्थिति'))}</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map(
                (inst) => `
              <tr>
                <td>
                  <strong>${escapeHtml(inst.name)}</strong>
                  <div class="text-xs text-muted">${escapeHtml(inst.nepali)}</div>
                </td>
                <td class="text-xs">
                  <strong>${escapeHtml(inst.community)}</strong>
                  <div class="text-muted">${escapeHtml((inst.provinces || []).join(', '))}</div>
                </td>
                <td class="text-xs">${escapeHtml((inst.subTypes || []).join(' · '))}</td>
                <td class="text-xs">${escapeHtml(inst.ecologicalRole)}</td>
                <td class="text-xs">
                  <span class="badge ${legalBadgeClass(inst.legalCategory)} mb-1">${escapeHtml(inst.legalCategory || '')}</span>
                  <div>${escapeHtml(inst.legalStatus)}</div>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  provSelect.addEventListener('change', (e) => {
    provFilter = e.target.value;
    render();
  });
  legalSelect.addEventListener('change', (e) => {
    legalFilter = e.target.value;
    render();
  });
  searchInput.addEventListener('input', (e) => {
    query = e.target.value;
    render();
  });

  host.querySelector('#gov-csv-btn').addEventListener('click', () => {
    downloadCSV('dharohar_nepal_indigenous_governance.csv', getFiltered(), [
      'id',
      'name',
      'nepali',
      'community',
      'provinces',
      'subTypes',
      'heritageRole',
      'ecologicalRole',
      'legalCategory',
      'legalStatus',
    ]);
  });
  host.querySelector('#gov-json-btn').addEventListener('click', () => {
    downloadJSON('dharohar_nepal_indigenous_governance.json', {
      metadata: govData.metadata,
      institutions: getFiltered(),
    });
  });

  render();
}

/* ============================================================================
 * SUB-TAB 3: SACRED LANDSCAPES & BIOCULTURAL PILGRIMAGE CIRCUITS (14)
 * ========================================================================== */
async function renderSacredView(host, sacredData) {
  const sites = sacredData.landscapes || [];
  let tagFilter = 'All';
  let provFilter = 'All';
  let sortMode = 'elevDesc';
  let selectedId = sites[0] ? sites[0].id : null;

  const FILTER_MODES = [
    { id: 'All', labelEn: `All Landscapes (${sites.length})`, labelNe: `सबै पवित्र स्थल (${sites.length})` },
    { id: 'UNESCO', labelEn: 'UNESCO WHS / Tentative', labelNe: 'युनेस्को विश्व / सम्भावित' },
    { id: 'Ramsar', labelEn: 'Ramsar Wetlands', labelNe: 'रामसार सिमसार' },
    { id: 'Beyul', labelEn: 'Sacred Beyuls (Hidden Valleys)', labelNe: 'पवित्र बेयुल उपत्यका' },
    { id: 'High', labelEn: 'High Himalaya (≥ 3,500 m)', labelNe: 'उच्च हिमाली (≥ ३,५०० मि.)' },
    { id: 'MidLow', labelEn: 'Mid-Hills & Riverine (< 3,500 m)', labelNe: 'मध्यपहाड र नदीतट (< ३,५०० मि.)' },
  ];

  host.innerHTML = `
    <div class="callout ecology">
      <div class="flex-between">
        <div style="flex:1 1 520px">
          <strong>${escapeHtml(t('Biocultural Conservation Nexus (150 m – 4,380 m):', 'जैव-सांस्कृतिक संरक्षण सेतु (१५० मि. – ४,३८० मि.):'))}</strong>
          ${escapeHtml(
            t(
              'Across Nepal, sacred valleys (Beyuls), tri-faith caves (Halesi/Maratika), Ramsar alpine lakes (Gosaikunda, Mai Pokhari), and Lumbini’s Sarus Crane wetlands fuse spiritual devotion with habitat protection.',
              'नेपालका पवित्र बेयुल उपत्यका, त्रि-धार्मिक हलेसी गुफा, रामसार सिमसार (गोसाइँकुण्ड, माई पोखरी) र लुम्बिनीका सारस संरक्षण क्षेत्रले आस्था र जैविक विविधतालाई एकसाथ जोगाएका छन्।'
            )
          )}
        </div>
        <div class="flex-row">
          <a class="btn btn-malachite btn-sm" href="${escapeHtml(ECOSYSTEM_LINKS.openObservatory)}" target="_blank" rel="noopener">
            ${escapeHtml(t('Nepal Open Observatory (Ecology & Monsoon) ↗', 'नेपाल खुला वेधशाला (पारिस्थितिकी) ↗'))}
          </a>
          <a class="btn btn-lapis btn-sm" href="${escapeHtml(ECOSYSTEM_LINKS.traya)}" target="_blank" rel="noopener">
            ${escapeHtml(t('Nepal TRAYA (GLOF & Hazards) ↗', 'TRAYA (हिमताल जोखिम) ↗'))}
          </a>
        </div>
      </div>
    </div>

    <div class="filter-bar">
      <div style="flex:2 1 380px">
        <div class="text-xs text-muted mb-1" style="font-weight:700;text-transform:uppercase">${escapeHtml(t('Designation & Elevation Belt', 'मान्यता र उचाइ क्षेत्र'))}</div>
        <div class="chip-row" id="sacred-filter-chips"></div>
      </div>
      <div class="field" style="max-width:190px">
        <label for="sacred-prov-select">${escapeHtml(t('Province', 'प्रदेश'))}</label>
        <select id="sacred-prov-select">
          ${PROVINCES.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p === 'All' ? t('All 7 Provinces', 'सबै ७ प्रदेश') : p)}</option>`).join('')}
        </select>
      </div>
      <div class="field" style="max-width:190px">
        <label for="sacred-sort-select">${escapeHtml(t('Sort Order', 'क्रम मिलाउनुहोस्'))}</label>
        <select id="sacred-sort-select">
          <option value="elevDesc">${escapeHtml(t('Highest Elevation First', 'उच्च उचाइ पहिले'))}</option>
          <option value="elevAsc">${escapeHtml(t('Lowest Elevation First', 'कम उचाइ पहिले'))}</option>
          <option value="westEast">${escapeHtml(t('West → East Longitude', 'पश्चिम → पूर्व'))}</option>
        </select>
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm" id="sacred-csv-btn">⬇ CSV</button>
        <button type="button" class="btn btn-sm" id="sacred-json-btn">⬇ JSON</button>
      </div>
    </div>

    <section class="card mb-2">
      <div class="split-60-40">
        <div id="sacred-map-host"></div>
        <div id="sacred-inspector-host"></div>
      </div>
    </section>

    <section class="card mb-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('Altitudinal Pilgrimage Profile (150 m Lumbini → 4,380 m Gosaikunda)', 'उचाइगत तीर्थस्थल प्रोफाइल (१५० मि. लुम्बिनी → ४,३८० मि. गोसाइँकुण्ड)'))}</h2>
          <p class="card-subtitle">${escapeHtml(t('Comparing elevation tiers across Nepal’s biocultural sacred networks.', 'नेपालका पवित्र भू-दृश्यहरूको उचाइगत तुलना।'))}</p>
        </div>
      </div>
      <div id="sacred-elev-chart"></div>
    </section>

    <div id="sacred-cards-host" class="grid-2"></div>
  `;

  const chipsHost = host.querySelector('#sacred-filter-chips');
  const provSelect = host.querySelector('#sacred-prov-select');
  const sortSelect = host.querySelector('#sacred-sort-select');
  const mapHost = host.querySelector('#sacred-map-host');
  const inspectorHost = host.querySelector('#sacred-inspector-host');
  const elevChartHost = host.querySelector('#sacred-elev-chart');
  const cardsHost = host.querySelector('#sacred-cards-host');

  function getFilteredSites() {
    const list = sites.filter((s) => {
      if (provFilter !== 'All' && normProv(s.province) !== provFilter) return false;
      const tags = s.tags || [];
      if (tagFilter === 'UNESCO' && !tags.includes('UNESCO')) return false;
      if (tagFilter === 'Ramsar' && !tags.includes('Ramsar')) return false;
      if (tagFilter === 'Beyul' && !tags.includes('Beyul')) return false;
      if (tagFilter === 'High' && Number(s.elevM) < 3500) return false;
      if (tagFilter === 'MidLow' && Number(s.elevM) >= 3500) return false;
      return true;
    });
    if (sortMode === 'elevDesc') list.sort((a, b) => Number(b.elevM) - Number(a.elevM));
    else if (sortMode === 'elevAsc') list.sort((a, b) => Number(a.elevM) - Number(b.elevM));
    else list.sort((a, b) => Number(a.lon) - Number(b.lon));
    return list;
  }

  function toSacredPoints(list) {
    return list.map((s) => {
      const col = sacredColor(s);
      const isSel = s.id === selectedId;
      return {
        id: s.id,
        lat: s.lat,
        lon: s.lon,
        radius: isSel ? 7.5 : 5.5,
        color: col,
        label: s.name.split(' (')[0],
        showLabel: isSel || ['khumbu-beyul', 'gosaikunda', 'muktinath-chumig-gyatsa', 'lumbini-sacred-garden', 'masta-badimalika'].includes(s.id),
        tooltipHtml: `<strong>${escapeHtml(s.name)}</strong><br><span style="color:${col};font-weight:700">${formatNumber(s.elevM)} m · ${escapeHtml(s.province)}</span><br><span style="color:var(--ink-muted)">${escapeHtml(s.conservationStatus)}</span>`,
        onClick: () => {
          selectedId = s.id;
          refreshSacred();
        },
      };
    });
  }

  const sacredMap = await createNepalMap(mapHost, {
    points: toSacredPoints(sites),
    colorByDistrict: (p) => PROVINCE_COLORS[normProv(p.province)] || '#e7dfd3',
    legend: [
      { color: '#243c7a', label: t('UNESCO WHS / Ramsar Wetland', 'युनेस्को / रामसार सिमसार') },
      { color: '#1e5f4b', label: t('Sacred Beyul (Hidden Valley)', 'पवित्र बेयुल उपत्यका') },
      { color: '#a67212', label: t('High-Altitude Pilgrimage (≥ 3,500 m)', 'उच्च हिमाली तीर्थ (≥ ३,५०० मि.)') },
      { color: '#9e3528', label: t('Mid-Hills & Riverine Sanctuary', 'मध्यपहाड र नदीतट तीर्थ') },
    ],
  });

  function renderInspector(list) {
    if (!list.some((s) => s.id === selectedId)) {
      selectedId = list[0] ? list[0].id : null;
    }
    const s = list.find((item) => item.id === selectedId);
    if (!s) {
      inspectorHost.innerHTML = `<div class="empty-state">${escapeHtml(t('No sacred landscapes match this filter.', 'फिल्टरअनुसार कुनै स्थल भेटिएन।'))}</div>`;
      return;
    }
    const col = sacredColor(s);
    inspectorHost.innerHTML = `
      <div class="card" style="height:100%;background:var(--surface-elevated);border-top:3px solid ${col}">
        <div class="flex-between mb-1">
          <span class="badge badge-malachite">${formatNumber(s.elevM)} m</span>
          <span class="text-xs font-mono text-muted">${Number(s.lat).toFixed(4)}°N, ${Number(s.lon).toFixed(4)}°E</span>
        </div>
        <h3 style="font-family:var(--font-display);font-size:1.15rem;margin-bottom:0.15rem">${escapeHtml(s.name)}</h3>
        <div class="text-sm text-muted mb-1">${escapeHtml(s.nepali)} · ${escapeHtml(s.district)} (${escapeHtml(s.province)})</div>
        <div class="callout text-xs mb-1" style="border-left-color:${col}">
          <strong>${escapeHtml(t('Conservation Status:', 'संरक्षण स्थिति:'))}</strong> ${escapeHtml(s.conservationStatus)}
        </div>
        <div class="chip-row mb-1">
          ${(s.traditions || []).map((tr) => `<span class="badge badge-gold">${escapeHtml(tr)}</span>`).join('')}
        </div>
        <p class="text-sm">${escapeHtml(s.ecologyCultureNexus)}</p>
        <div class="flex-row mt-1">
          <a class="btn btn-sm btn-malachite" href="${escapeHtml(ECOSYSTEM_LINKS.openObservatory)}" target="_blank" rel="noopener">
            ${escapeHtml(t('Ecology in Nepal Open Observatory ↗', 'नेपाल खुला वेधशालामा पारिस्थितिकी ↗'))}
          </a>
        </div>
      </div>
    `;
  }

  function refreshSacred() {
    chipsHost.innerHTML = FILTER_MODES.map(
      (f) => `
      <button type="button" class="chip${tagFilter === f.id ? ' active' : ''}" data-sfilter="${escapeHtml(f.id)}">
        ${escapeHtml(t(f.labelEn, f.labelNe))}
      </button>
    `
    ).join('');

    chipsHost.querySelectorAll('[data-sfilter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tagFilter = btn.dataset.sfilter;
        refreshSacred();
      });
    });

    const filtered = getFilteredSites();
    renderInspector(filtered);
    sacredMap.update({ points: toSacredPoints(filtered) });

    elevChartHost.innerHTML = renderBarChart({
      maxVal: 4500,
      items: filtered.map((s) => ({
        label: s.name,
        sublabel: `${s.district}, ${s.province}`,
        value: Number(s.elevM),
        displayValue: `${formatNumber(s.elevM)} m`,
        color: sacredColor(s),
      })),
    });

    if (!filtered.length) {
      cardsHost.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${escapeHtml(t('No sacred landscapes match your selection.', 'छानिएको फिल्टरमा कुनै पवित्र स्थल छैन।'))}</div>`;
      return;
    }

    cardsHost.innerHTML = filtered
      .map((s) => {
        const col = sacredColor(s);
        const isSel = s.id === selectedId;
        return `
          <article class="card" data-sacred-card="${escapeHtml(s.id)}"
                   style="cursor:pointer;border-top:3px solid ${col};${isSel ? 'box-shadow:var(--shadow-lg);background:var(--surface-elevated)' : ''}">
            <div class="flex-between mb-1">
              <span class="badge badge-lapis">${escapeHtml(s.province)} · ${escapeHtml(s.district)}</span>
              <span class="badge badge-malachite">${formatNumber(s.elevM)} m</span>
            </div>
            <h3 style="font-family:var(--font-display);font-size:1.08rem;margin-bottom:0.15rem">
              ${escapeHtml(s.name)} <span class="text-muted" style="font-weight:400;font-size:0.88rem">· ${escapeHtml(s.nepali)}</span>
            </h3>
            <div class="text-xs text-muted mb-1">${escapeHtml(s.conservationStatus)}</div>
            <div class="chip-row mb-1" style="gap:0.3rem">
              ${(s.traditions || []).map((tr) => `<span class="badge badge-gold" style="font-size:0.68rem">${escapeHtml(tr)}</span>`).join('')}
            </div>
            <p class="text-sm">${escapeHtml(s.ecologyCultureNexus)}</p>
            <div class="flex-between mt-1">
              <span class="text-xs font-mono text-muted">${Number(s.lat).toFixed(4)}°N, ${Number(s.lon).toFixed(4)}°E</span>
              <a class="btn btn-sm" data-stop-prop href="${escapeHtml(ECOSYSTEM_LINKS.openObservatory)}" target="_blank" rel="noopener">
                ${escapeHtml(t('Open Observatory ↗', 'वेधशाला ↗'))}
              </a>
            </div>
          </article>
        `;
      })
      .join('');

    cardsHost.querySelectorAll('[data-stop-prop]').forEach((lnk) => {
      lnk.addEventListener('click', (e) => e.stopPropagation());
    });
    cardsHost.querySelectorAll('[data-sacred-card]').forEach((card) => {
      card.addEventListener('click', () => {
        selectedId = card.dataset.sacredCard;
        refreshSacred();
      });
    });
  }

  provSelect.addEventListener('change', (e) => {
    provFilter = e.target.value;
    refreshSacred();
  });
  sortSelect.addEventListener('change', (e) => {
    sortMode = e.target.value;
    refreshSacred();
  });

  host.querySelector('#sacred-csv-btn').addEventListener('click', () => {
    downloadCSV('dharohar_nepal_sacred_landscapes.csv', getFilteredSites(), [
      'id',
      'name',
      'nepali',
      'district',
      'province',
      'lat',
      'lon',
      'elevM',
      'conservationStatus',
      'traditions',
      'ecologyCultureNexus',
    ]);
  });
  host.querySelector('#sacred-json-btn').addEventListener('click', () => {
    downloadJSON('dharohar_nepal_sacred_landscapes.json', {
      metadata: sacredData.metadata,
      landscapes: getFilteredSites(),
    });
  });

  refreshSacred();
}

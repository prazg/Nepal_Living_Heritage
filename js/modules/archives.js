/**
 * Dharohar Nepal · Palika Heritage Register, Open Archives & Citizen-Science Hub
 *  - Sub-tab 'register': Zero-backend 753-Palika (+22 Protected Areas) Heritage Register
 *    with live Nepal bbox validation, dual BS/NS conversion, localStorage persistence,
 *    RFC 7946 GeoJSON/CSV export, and 1-click GitHub Issue Form handoff.
 *  - Sub-tab 'archives': Searchable 39-source Open Archives & APIs directory +
 *    Live Browser CORS Heritage API Workbench (Wikidata SPARQL, UNESCO v2.1,
 *    Wikipedia REST v1, Wikimedia Commons).
 *  - Sub-tab 'contribute': 6 Citizen-Science GitHub Issue Forms, BibTeX/APA citation
 *    copy widgets, and Zenodo + dual MIT / CC-BY-4.0 stewardship guide.
 */

import {
  REPO_SLUG,
  t,
  state,
  escapeHtml,
  formatNumber,
  isInsideNepal,
  loadJson,
  showToast,
  downloadJSON,
  downloadCSV,
  copyText,
  generateGitHubIssueUrl,
  adToBs,
  adToNs,
  formatDualEraDate,
  fetchWikidataNepalHeritage,
  fetchWikipediaSummary,
  fetchWikimediaCommonsImages,
  fetchUnescoNepal,
  searchMetNepal,
} from '../core/heritageCore.js';
import { findDistrictAt } from '../core/mapEngine.js';

const STORAGE_KEY = 'nlh_palika_register_v1';

export const HERITAGE_CATEGORIES = [
  { id: 'hiti', en: 'Hiti / Water Architecture', ne: 'हिति / परम्परागत जल वास्तुकला', template: 'hiti-condition-log.yml', badge: 'badge-lapis' },
  { id: 'monument', en: 'Built Monument', ne: 'निर्मित स्मारक / मन्दिर / बिहार', template: 'monument-hazard-report.yml', badge: 'badge-terracotta' },
  { id: 'inscription', en: 'Inscription / Epigraphy', ne: 'अभिलेख / शिलालेख / ताम्रपत्र', template: 'inscription-epigraphy.yml', badge: 'badge-gold' },
  { id: 'festival', en: 'Festival / Living Craft', ne: 'जात्रा / पर्व / जीवन्त शिल्प', template: 'festival-craft-record.yml', domain: 'Festival / Jatra / Seasonal Ritual', badge: 'badge-vermilion' },
  { id: 'language', en: 'Language / Oral Tradition', ne: 'मातृभाषा / मौखिक परम्परा', template: 'language-oral-record.yml', badge: 'badge-lapis' },
  { id: 'grove', en: 'Sacred Grove / Commons', ne: 'पवित्र वन / गुठी / साझा सम्पदा', template: 'monument-hazard-report.yml', badge: 'badge-malachite' },
  { id: 'pedestal', en: 'Empty Pedestal / Repatriation Link', ne: 'खाली पेडेस्टल / सम्पदा फिर्ता', template: 'repatriation-pedestal-link.yml', badge: 'badge-vermilion' },
];

const CONDITION_LEVELS = [
  { id: 'intact', en: 'Intact / Flowing', ne: 'सुरक्षित / बगिरहेको', badge: 'badge-malachite' },
  { id: 'seasonal', en: 'Seasonal / Needs Repair', ne: 'मौसमी / मर्मत आवश्यक', badge: 'badge-gold' },
  { id: 'threatened', en: 'Threatened / Encroached', ne: 'जोखिममा / अतिक्रमित', badge: 'badge-terracotta' },
  { id: 'lost', en: 'Lost / Empty Pedestal', ne: 'हराएको / खाली पेडेस्टल', badge: 'badge-vermilion' },
];

const ISSUE_FORMS = [
  {
    file: 'hiti-condition-log.yml',
    icon: '💧',
    en: 'Hiti & Pokhari Condition Log',
    ne: 'हिति र पोखरी अवस्था अभिलेख',
    descEn: 'Report seasonal flow, recharge pond encroachment, spout damage, or successful municipal revitalization.',
    descNe: 'हितिमा पानीको बहाव, पोखरी अतिक्रमण, टुटीको अवस्था वा स्थानीय तहको पुनर्जीवन रिपोर्ट गर्नुहोस्।',
    badge: 'badge-lapis',
    tag: 'KVWSMB Baseline + Field Log',
  },
  {
    file: 'monument-hazard-report.yml',
    icon: '🏛',
    en: 'Monument Seismic / Urban Hazard Report',
    ne: 'स्मारक भूकम्प तथा शहरी जोखिम प्रतिवेदन',
    descEn: 'Document cracks, timber decay, road-widening encroachment, post-quake retrofit needs, or DANAM ID cross-links.',
    descNe: 'चर्काइ, काठको जीर्णता, सडक विस्तार अतिक्रमण वा भूकम्पपछिको मर्मत आवश्यकता अभिलेख गर्नुहोस्।',
    badge: 'badge-terracotta',
    tag: 'Seismic & Conservation QA',
  },
  {
    file: 'inscription-epigraphy.yml',
    icon: '📜',
    en: 'Inscription & Epigraphy Record',
    ne: 'शिलालेख तथा अभिलेख दर्ता',
    descEn: 'Submit Licchavi, Malla, Shah, Khasa, or community stone/copperplate transcriptions with BS/NS/Saka dates.',
    descNe: 'लिच्छवि, मल्ल, शाह, खस वा सामुदायिक शिलालेख/ताम्रपत्रको पाठ र मिति पठाउनुहोस्।',
    badge: 'badge-gold',
    tag: 'Epigraphy & Scripts',
  },
  {
    file: 'festival-craft-record.yml',
    icon: '🥁',
    en: 'Festival, Ritual & Living Craft Record',
    ne: 'जात्रा, परम्परा र जीवन्त शिल्प अभिलेख',
    descEn: 'Log local jatras, guthi lineages, traditional artisans (paubha, metalwork, allo, lokta, pottery), or baja ensembles.',
    descNe: 'स्थानीय जात्रा, गुठी परम्परा, परम्परागत शिल्पकार र बाजा समूहहरूको विवरण थप्नुहोस्।',
    badge: 'badge-vermilion',
    tag: 'Intangible Heritage',
  },
  {
    file: 'language-oral-record.yml',
    icon: '🗣',
    en: 'Language & Oral Tradition Record',
    ne: 'मातृभाषा र मौखिक परम्परा अभिलेख',
    descEn: 'Share community vitality notes, fluent elder counts, orthography resources, or open archive links (ELAR/Pangloss).',
    descNe: 'भाषाको जीवन्तता, वक्ताको अवस्था, लिपि स्रोत वा खुला अभिलेख लिङ्क साझा गर्नुहोस्।',
    badge: 'badge-lapis',
    tag: '124 Mother Tongues',
  },
  {
    file: 'repatriation-pedestal-link.yml',
    icon: '🪔',
    en: 'Repatriation & Empty Pedestal Link',
    ne: 'सम्पदा फिर्ता र खाली पेडेस्टल लिङ्क',
    descEn: 'Link an in-situ empty shrine pedestal in Nepal to an archival photo or foreign museum record (cross-linked with Nepal Heritage Catalogue).',
    descNe: 'नेपालको खाली पेडेस्टललाई पुराना तस्बिर वा विदेशी संग्रहालयको अभिलेखसँग जोड्नुहोस्।',
    badge: 'badge-malachite',
    tag: 'Provenance & Recovery',
  },
];

function readSavedEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSavedEntries(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    showToast(t('Could not write to localStorage', 'लोकल स्टोरेजमा सुरक्षित गर्न सकिएन'));
  }
}

function getCategoryMeta(catId) {
  return HERITAGE_CATEGORIES.find((c) => c.id === catId) || HERITAGE_CATEGORIES[0];
}

function getConditionMeta(condId) {
  return CONDITION_LEVELS.find((c) => c.id === condId) || CONDITION_LEVELS[0];
}

function todayNptIso() {
  const npt = new Date(Date.now() + 345 * 60 * 1000);
  const y = npt.getUTCFullYear();
  const m = String(npt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(npt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 'Rukum_E' in the place register is 'Rukum East' on the map. */
export function sameDistrict(a, b) {
  const plain = (name) => name.replace(/_E$| East$/, ' E').replace(/_W$| West$/, ' W');
  return plain(a) === plain(b);
}

/**
 * Coordinates for a public GitHub issue. Anyone can read an issue, and stolen deities are a
 * live problem, so the position is rounded to two decimals (about 1 km) unless the person
 * has said the site is guarded or always busy. Exports on this device keep the exact point.
 */
function publicCoordinates(entry) {
  const exact = entry.shareExact === true;
  const digits = exact ? 5 : 2;
  const point = `${Number(entry.lat).toFixed(digits)}, ${Number(entry.lon).toFixed(digits)}`;
  return exact ? point : `${point} (rounded to about 1 km for safety)`;
}

export function buildEntryIssueUrl(entry) {
  const cat = getCategoryMeta(entry.category);
  const cond = getConditionMeta(entry.condition);
  const title = `[${cat.en}] ${entry.name} — ${entry.palika}, ${entry.district}`;
  const locationStr = `${entry.palika} (${entry.unitType}, P-code ${entry.pcode}), Ward ${entry.ward || 'N/A'}, ${entry.district} District, ${entry.province} Province`;
  const coordsStr = publicCoordinates(entry);
  const dateStr = `${entry.dateAd} AD (${entry.bsIso ? `${entry.bsIso} BS · ` : ''}NS ${entry.nsYear})`;
  const notesBody = [
    `Observed on: ${dateStr}`,
    `Condition: ${cond.en}`,
    `Location: ${locationStr}`,
    entry.notes ? `Field Notes / Reference: ${entry.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  // Each form has its own fields; GitHub ignores any that a form does not have.
  return generateGitHubIssueUrl(cat.template, title, {
    site_name: entry.name,
    domain: cat.domain,
    province: entry.province,
    district: entry.district,
    palika: `${entry.palika} (${entry.pcode})`,
    coordinates: coordsStr,
    condition: cat.id === 'inscription' ? undefined : cond.en, // that form has no condition field
    observation_date: dateStr,
    notes: notesBody,
  });
}

function entriesToGeoJSON(entries) {
  return {
    type: 'FeatureCollection',
    name: 'Dharohar_Nepal_Palika_Heritage_Register',
    generated_at: new Date().toISOString(),
    crs_note: 'RFC 7946 WGS 84 (EPSG:4326)',
    features: entries.map((e) => ({
      type: 'Feature',
      id: e.id,
      geometry: {
        type: 'Point',
        coordinates: [Number(e.lon), Number(e.lat)],
      },
      properties: {
        name: e.name,
        category: getCategoryMeta(e.category).en,
        category_id: e.category,
        condition: getConditionMeta(e.condition).en,
        condition_id: e.condition,
        province: e.province,
        district: e.district,
        palika: e.palika,
        unit_type: e.unitType,
        pcode: e.pcode,
        is_local_level: e.isLocalLevel,
        ward: e.ward || null,
        date_ad: e.dateAd,
        date_bs: e.bsIso,
        year_ns: e.nsYear,
        notes: e.notes || '',
        created_at: e.createdAt,
      },
    })),
  };
}

function parseWktPoint(wkt) {
  if (!wkt || typeof wkt !== 'string') return null;
  const m = wkt.match(/Point\(\s*([-0-9.]+)\s+([-0-9.]+)\s*\)/i);
  if (!m) return null;
  const lon = Number(m[1]);
  const lat = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return { lat, lon };
}

/* ============================================================================
 * Main Hub Entry Point
 * ============================================================================ */

export async function renderArchivesHub(container, ctx = {}) {
  const activeSub = ['register', 'archives', 'contribute'].includes(ctx.subTab) ? ctx.subTab : 'register';
  const nav = typeof ctx.navigate === 'function' ? ctx.navigate : (h, s) => { window.location.hash = s ? `#${h}/${s}` : `#${h}`; };

  container.innerHTML = `
    <section class="hero-banner">
      <div class="hero-eyebrow">${escapeHtml(t('Open Civic Heritage Infrastructure · Zero-Backend Registry', 'खुला नागरिक सम्पदा पूर्वाधार · शून्य-ब्याकेन्ड अभिलेख'))}</div>
      <h1>${escapeHtml(t('Palika Heritage Register & Open Archives Hub', 'पालिका सम्पदा दर्ता तथा खुला अभिलेख केन्द्र'))}</h1>
      <p>${escapeHtml(
        t(
          'Build RFC 7946 GeoJSON & CSV heritage inventories across all 7 provinces, 77 districts, 753 local levels, and 22 protected areas; search 39+ verified Nepal open heritage archives; query live CORS endpoints directly from your browser; or submit structured citizen-science field logs via GitHub.',
          'नेपालका ७ प्रदेश, ७७ जिल्ला, ७५३ स्थानीय तह र २२ संरक्षित क्षेत्रभर सम्पदा अभिलेख (GeoJSON/CSV) तयार गर्नुहोस्, ३९+ प्रमाणित खुला अभिलेख खोज्नुहोस्, ब्राउजरबाटै प्रत्यक्ष CORS एपीआई चलाउनुहोस्, वा गिटहब मार्फत नागरिक विज्ञान प्रतिवेदन पठाउनुहोस्।'
        )
      )}</p>
    </section>

    <div class="subnav" role="tablist" aria-label="Archives hub views">
      <button type="button" role="tab" aria-selected="${activeSub === 'register'}" class="subnav-btn${activeSub === 'register' ? ' active' : ''}" data-sub="register">
        📍 ${escapeHtml(t('753-Palika Heritage Register', '७५३-पालिका सम्पदा दर्ता'))}
      </button>
      <button type="button" role="tab" aria-selected="${activeSub === 'archives'}" class="subnav-btn${activeSub === 'archives' ? ' active' : ''}" data-sub="archives">
        📚 ${escapeHtml(t('Open Archives & Live CORS APIs', 'खुला अभिलेख र प्रत्यक्ष CORS एपीआई'))}
      </button>
      <button type="button" role="tab" aria-selected="${activeSub === 'contribute'}" class="subnav-btn${activeSub === 'contribute' ? ' active' : ''}" data-sub="contribute">
        🤝 ${escapeHtml(t('Citizen Science, Citation & Licenses', 'नागरिक विज्ञान, उद्धरण र इजाजतपत्र'))}
      </button>
    </div>

    <div id="archives-subview"></div>
  `;

  container.querySelectorAll('.subnav-btn').forEach((btn) => {
    btn.addEventListener('click', () => nav('archives', btn.dataset.sub));
  });

  const subRoot = container.querySelector('#archives-subview');
  if (activeSub === 'register') {
    await renderRegisterView(subRoot);
  } else if (activeSub === 'archives') {
    await renderArchivesDirectoryView(subRoot);
  } else {
    renderContributeView(subRoot);
  }
}

/* ============================================================================
 * Sub-tab 1: Zero-Backend 753-Palika Heritage Register Builder
 * ============================================================================ */

async function renderRegisterView(root) {
  let localUnitsRaw;
  try {
    localUnitsRaw = await loadJson('./data/geo/local_units.json');
  } catch (err) {
    root.innerHTML = `<div class="callout danger"><strong>${escapeHtml(t('Could not load local_units.json', 'local_units.json लोड हुन सकेन'))}:</strong> ${escapeHtml(err.message)}</div>`;
    return;
  }

  const unitsList = Object.entries(localUnitsRaw.units || {}).map(([pcode, u]) => ({
    pcode,
    province: u.province,
    district: u.district,
    name: u.name,
    type: u.type,
    isLocalLevel: Boolean(u.is_local_level),
    nameCodab: u.name_codab || null,
  }));

  const provinces = [...new Set(unitsList.map((u) => u.province))].sort();
  const counts = localUnitsRaw.counts || { local_levels: 753, other: 22, units: unitsList.length };

  let entries = readSavedEntries();
  const defaultDate = todayNptIso();

  root.innerHTML = `
    <div class="kpi-grid kpi-grid-5">
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t('Provinces', 'प्रदेश'))}</div>
        <div class="kpi-value">${formatNumber(provinces.length)}</div>
        <div class="kpi-note">${escapeHtml(t('Federal Nepal', 'सङ्घीय नेपाल'))}</div>
      </div>
      <div class="kpi-card gold">
        <div class="kpi-label">${escapeHtml(t('Districts', 'जिल्ला'))}</div>
        <div class="kpi-value">${formatNumber(77)}</div>
        <div class="kpi-note">${escapeHtml(t('OCHA COD-AB Aligned', 'OCHA COD-AB अनुरूप'))}</div>
      </div>
      <div class="kpi-card lapis">
        <div class="kpi-label">${escapeHtml(t('Local Levels (Palikas)', 'स्थानीय तह (पालिका)'))}</div>
        <div class="kpi-value">${formatNumber(counts.local_levels)}</div>
        <div class="kpi-note">${escapeHtml(t('6 Metro · 11 Sub-Metro · 276 Muni · 460 Rural', '६ महानगर · ११ उपमहानगर · २७६ नपा · ४६० गापा'))}</div>
      </div>
      <div class="kpi-card malachite">
        <div class="kpi-label">${escapeHtml(t('Protected / Special Areas', 'संरक्षित / विशेष क्षेत्र'))}</div>
        <div class="kpi-value">${formatNumber(counts.other)}</div>
        <div class="kpi-note">${escapeHtml(t('Total 775 Admin3 Units', 'जम्मा ७७५ एकाइ'))}</div>
      </div>
      <div class="kpi-card vermilion">
        <div class="kpi-label">${escapeHtml(t('Session Register Entries', 'सत्र दर्ता प्रविष्टि'))}</div>
        <div class="kpi-value" id="reg-kpi-count">${formatNumber(entries.length)}</div>
        <div class="kpi-note">${escapeHtml(t('Stored in browser localStorage', 'ब्राउजर localStorage मा सुरक्षित'))}</div>
      </div>
    </div>

    <div class="split-40-60">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${escapeHtml(t('Log a Heritage Site or Observation', 'सम्पदा स्थल वा अवलोकन दर्ता गर्नुहोस्'))}</h2>
            <p class="card-subtitle">${escapeHtml(t('Saved only in this browser. Checks that the point is inside Nepal and the chosen district, and adds the BS and NS dates.', 'नेपालको WGS84 सीमाना र वि.सं./ने.सं. दोहोरो पात्रो प्रमाणीकरण सहित शून्य-ब्याकेन्ड दर्ता।'))}</p>
          </div>
          <span class="badge badge-terracotta">EPSG:4326</span>
        </div>

        <form id="palika-register-form">
          <div class="grid-3 mb-1">
            <div class="field">
              <label for="reg-province">${escapeHtml(t('Province', 'प्रदेश'))}</label>
              <select id="reg-province" required>
                ${provinces.map((p) => `<option value="${escapeHtml(p)}"${p === 'Bagmati' ? ' selected' : ''}>${escapeHtml(p)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="reg-district">${escapeHtml(t('District', 'जिल्ला'))}</label>
              <select id="reg-district" required></select>
            </div>
            <div class="field">
              <label for="reg-palika">${escapeHtml(t('Palika / Protected Area', 'पालिका / संरक्षित क्षेत्र'))}</label>
              <select id="reg-palika" required></select>
            </div>
          </div>

          <div class="grid-3 mb-1">
            <div class="field">
              <label for="reg-ward">${escapeHtml(t('Ward No. (Optional)', 'वडा नं. (ऐच्छिक)'))}</label>
              <input type="text" id="reg-ward" placeholder="e.g. 11" maxlength="10" />
            </div>
            <div class="field">
              <label for="reg-category">${escapeHtml(t('Heritage Category', 'सम्पदा वर्ग'))}</label>
              <select id="reg-category" required>
                ${HERITAGE_CATEGORIES.map((c) => `<option value="${c.id}">${escapeHtml(t(c.en, c.ne))}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="reg-condition">${escapeHtml(t('Observed Condition', 'अवलोकित अवस्था'))}</label>
              <select id="reg-condition" required>
                ${CONDITION_LEVELS.map((c) => `<option value="${c.id}">${escapeHtml(t(c.en, c.ne))}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="field mb-1">
            <label for="reg-name">${escapeHtml(t('Site / Tradition / Object Name', 'सम्पदा / परम्परा / स्थलको नाम'))}</label>
            <input type="text" id="reg-name" required placeholder="${escapeHtml(t('e.g., Manga Hiti (मङ्ग: हिति), Patan Durbar Square', 'उदाहरण: मङ्ग: हिति, पाटन दरबार क्षेत्र'))}" />
          </div>

          <div class="grid-3 mb-1">
            <div class="field">
              <label for="reg-lat">${escapeHtml(t('Latitude (°N)', 'अक्षांश (°उ.)'))}</label>
              <input type="number" step="0.00001" id="reg-lat" value="27.67330" required />
            </div>
            <div class="field">
              <label for="reg-lon">${escapeHtml(t('Longitude (°E)', 'देशान्तर (°पू.)'))}</label>
              <input type="number" step="0.00001" id="reg-lon" value="85.32530" required />
            </div>
            <div class="field">
              <label for="reg-date">${escapeHtml(t('Observation Date (AD)', 'अवलोकन मिति (इ.सं.)'))}</label>
              <input type="date" id="reg-date" value="${defaultDate}" required />
            </div>
          </div>

          <label class="flex-row text-sm mb-1" style="cursor:pointer;flex-wrap:nowrap;align-items:flex-start">
            <input type="checkbox" id="reg-share-exact" style="margin-top:0.25rem" />
            <span>${escapeHtml(
              t(
                'This site is guarded or always busy: put its exact position in the public GitHub issue. Leave unticked to round it to about 1 km.',
                'यो स्थल सुरक्षित वा सधैं भीडभाड हुने हो: सार्वजनिक गिटहब इस्यूमा ठ्याक्कै स्थान राख्नुहोस्। नछान्दा स्थान करिब १ कि.मि. मा गोलो गरिन्छ।'
              )
            )}</span>
          </label>

          <div class="flex-between mb-1 text-xs" style="gap:0.5rem">
            <span id="reg-coord-status" class="badge badge-malachite" role="status"></span>
            <span id="reg-era-preview" class="badge badge-gold"></span>
          </div>

          <div class="field mb-2">
            <label for="reg-notes">${escapeHtml(t('Field Notes, DANAM ID, Guthi or Source Reference', 'टिप्पणी, DANAM ID, गुठी वा स्रोत सन्दर्भ'))}</label>
            <textarea id="reg-notes" rows="3" placeholder="${escapeHtml(t('Include spout flow status, architectural risk, inscription date, or archival reference. Avoid publishing coordinates of unguarded vulnerable sculptures.', 'हिति बहाव, वास्तुकला जोखिम, अभिलेख मिति वा सन्दर्भ उल्लेख गर्नुहोस्।'))}"></textarea>
          </div>

          <div class="flex-row">
            <button type="submit" class="btn btn-primary">💾 ${escapeHtml(t('Save to Session Register', 'सत्र दर्तामा सुरक्षित गर्नुहोस्'))}</button>
            <button type="button" class="btn btn-lapis" id="reg-submit-issue-btn">↗ ${escapeHtml(t('Submit via GitHub Issue Form', 'गिटहब इस्यू फारमबाट पठाउनुहोस्'))}</button>
            <button type="button" class="btn btn-sm" id="reg-sample-btn">${escapeHtml(t('Load Sample Hiti', 'नमूना लोड'))}</button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${escapeHtml(t('Local Session Heritage Register', 'स्थानीय सत्र सम्पदा दर्ता तालिका'))}</h2>
            <p class="card-subtitle">${escapeHtml(t('Export standards-compliant RFC 7946 GeoJSON for QGIS/PostGIS or CSV for municipal spreadsheets.', 'QGIS/PostGIS को लागि RFC 7946 GeoJSON वा पालिका स्प्रेडसिटको लागि CSV निर्यात गर्नुहोस्।'))}</p>
          </div>
          <div class="flex-row">
            <button type="button" class="btn btn-sm btn-malachite" id="reg-export-geojson">⬇ GeoJSON</button>
            <button type="button" class="btn btn-sm" id="reg-export-csv">⬇ CSV</button>
            <button type="button" class="btn btn-sm" id="reg-clear-all">${escapeHtml(t('Clear', 'खाली गर्नुहोस्'))}</button>
          </div>
        </div>

        <div id="reg-table-container"></div>

        <div class="callout heritage mt-2 text-xs">
          <strong>${escapeHtml(t('Data Governance & Safety Note:', 'डाटा सुरक्षा तथा आचारसंहिता नोट:'))}</strong>
          ${escapeHtml(
            t(
              'Records saved here stay strictly in your browser localStorage until you export GeoJSON/CSV or intentionally open a public GitHub Issue. For unguarded remote temples or vulnerable sculptures, keep the exact position out of public submissions. Coordinates sent to GitHub are rounded to about 1 km unless you choose otherwise.',
              'यहाँ सुरक्षित अभिलेख तपाईंको ब्राउजरमा मात्र रहन्छ। असुरक्षित ग्रामीण मन्दिर वा मूर्तिहरूको हकमा सार्वजनिक गर्दा ठ्याक्कै स्थान नराख्नुहोस्। तपाईंले नछानेसम्म गिटहबमा पठाइने स्थान करिब १ कि.मि. मा गोलो गरिन्छ।'
            )
          )}
        </div>
      </div>
    </div>
  `;

  const provSel = root.querySelector('#reg-province');
  const distSel = root.querySelector('#reg-district');
  const palikaSel = root.querySelector('#reg-palika');
  const latInput = root.querySelector('#reg-lat');
  const lonInput = root.querySelector('#reg-lon');
  const dateInput = root.querySelector('#reg-date');
  const coordStatus = root.querySelector('#reg-coord-status');
  const eraPreview = root.querySelector('#reg-era-preview');
  const formEl = root.querySelector('#palika-register-form');
  const kpiCount = root.querySelector('#reg-kpi-count');
  const tableWrap = root.querySelector('#reg-table-container');

  function populateDistricts(selectDist = null) {
    const prov = provSel.value;
    const dists = [...new Set(unitsList.filter((u) => u.province === prov).map((u) => u.district))].sort();
    distSel.innerHTML = dists
      .map((d) => `<option value="${escapeHtml(d)}"${(selectDist ? d === selectDist : d === 'Lalitpur') ? ' selected' : ''}>${escapeHtml(d)}</option>`)
      .join('');
    populatePalikas();
  }

  function populatePalikas(selectPcode = null) {
    const prov = provSel.value;
    const dist = distSel.value;
    const matching = unitsList
      .filter((u) => u.province === prov && u.district === dist)
      .sort((a, b) => Number(b.isLocalLevel) - Number(a.isLocalLevel) || a.name.localeCompare(b.name));
    palikaSel.innerHTML = matching
      .map((u) => {
        const tag = u.isLocalLevel ? u.type : `[PA] ${u.type}`;
        const label = `${u.name} (${tag} · ${u.pcode})`;
        const sel = selectPcode ? u.pcode === selectPcode : u.name === 'Lalitpur';
        return `<option value="${escapeHtml(u.pcode)}"${sel ? ' selected' : ''}>${escapeHtml(label)}</option>`;
      })
      .join('');
  }

  // The outline and district polygons decide, not a rectangle that also covers parts of
  // India and Tibet.
  let coordCheck = 0;
  async function updateCoordStatus() {
    const run = ++coordCheck;
    const la = Number(latInput.value);
    const lo = Number(lonInput.value);
    const place = isInsideNepal(la, lo) ? await findDistrictAt(la, lo) : null;
    if (run !== coordCheck) return Boolean(place);
    if (!place) {
      coordStatus.className = 'badge badge-vermilion';
      coordStatus.textContent = t('✕ This point is outside Nepal', '✕ यो स्थान नेपालको सीमा बाहिर छ');
      return false;
    }
    const matches = sameDistrict(place.name, distSel.value);
    coordStatus.className = `badge ${matches ? 'badge-malachite' : 'badge-gold'}`;
    coordStatus.textContent = matches
      ? t(`✓ In ${place.name} District`, `✓ ${place.name} जिल्लाभित्र`)
      : t(`This point is in ${place.name}, not ${distSel.value}`, `यो स्थान ${place.name} मा पर्छ, ${distSel.value} मा होइन`);
    return true;
  }

  function updateEraPreview() {
    const val = dateInput.value || defaultDate;
    const bs = adToBs(val);
    const ns = adToNs(val);
    const formatted = formatDualEraDate(bs, ns, state.lang);
    const suffix = bs.outOfRange ? t(' · BS date only for 2075–2085', ' · वि.सं. मिति २०७५–२०८५ मात्र') : '';
    eraPreview.textContent = `📅 ${formatted}${suffix}`;
  }

  function buildFormDraft() {
    const unit = unitsList.find((u) => u.pcode === palikaSel.value) || unitsList[0];
    const dateAd = dateInput.value || defaultDate;
    const bs = adToBs(dateAd);
    const ns = adToNs(dateAd);
    return {
      id: `nlh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      province: unit.province,
      district: unit.district,
      palika: unit.name,
      unitType: unit.type,
      pcode: unit.pcode,
      isLocalLevel: unit.isLocalLevel,
      ward: root.querySelector('#reg-ward').value.trim(),
      category: root.querySelector('#reg-category').value,
      condition: root.querySelector('#reg-condition').value,
      name: root.querySelector('#reg-name').value.trim(),
      lat: Number(latInput.value),
      lon: Number(lonInput.value),
      shareExact: root.querySelector('#reg-share-exact').checked,
      dateAd,
      // Outside the calendar table there is no BS date to give, so leave it empty.
      bsIso: bs.outOfRange ? '' : bs.isoBs,
      bsLabel: bs.outOfRange ? '' : `${bs.day} ${bs.monthNameEn} ${bs.year} BS`,
      nsYear: ns.year,
      notes: root.querySelector('#reg-notes').value.trim(),
      createdAt: new Date().toISOString(),
    };
  }

  function renderEntriesTable() {
    kpiCount.textContent = formatNumber(entries.length);
    if (!entries.length) {
      tableWrap.innerHTML = `
        <div class="empty-state">
          <p><strong>${escapeHtml(t('No session register entries yet.', 'अहिलेसम्म सत्र प्रविष्टि छैन।'))}</strong></p>
          <p class="text-sm">${escapeHtml(t('Fill the 753-Palika form on the left or click "Load Sample Hiti" to test RFC 7946 GeoJSON, CSV, and GitHub Issue export.', 'बायाँको फारम भर्नुहोस् वा "नमूना लोड" थिचेर GeoJSON/CSV र गिटहब इस्यू निर्यात परीक्षण गर्नुहोस्।'))}</p>
        </div>
      `;
      return;
    }

    tableWrap.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('Site & Category', 'स्थल र वर्ग'))}</th>
              <th>${escapeHtml(t('Palika / District', 'पालिका / जिल्ला'))}</th>
              <th>${escapeHtml(t('Condition & Date', 'अवस्था र मिति'))}</th>
              <th>${escapeHtml(t('Actions', 'कार्य'))}</th>
            </tr>
          </thead>
          <tbody>
            ${entries
              .map((e) => {
                const cat = getCategoryMeta(e.category);
                const cond = getConditionMeta(e.condition);
                return `
                  <tr>
                    <td>
                      <strong>${escapeHtml(e.name)}</strong>
                      <div class="mt-1"><span class="badge ${cat.badge}">${escapeHtml(t(cat.en, cat.ne))}</span></div>
                      ${e.notes ? `<div class="text-xs text-muted mt-1">${escapeHtml(e.notes.slice(0, 120))}${e.notes.length > 120 ? '…' : ''}</div>` : ''}
                    </td>
                    <td>
                      <div><strong>${escapeHtml(e.palika)}</strong>${e.ward ? ` · W-${escapeHtml(e.ward)}` : ''}</div>
                      <div class="text-xs text-muted">${escapeHtml(e.district)}, ${escapeHtml(e.province)}</div>
                      <div class="text-xs font-mono text-muted">${escapeHtml(e.pcode)} · ${Number(e.lat).toFixed(4)}, ${Number(e.lon).toFixed(4)}</div>
                    </td>
                    <td>
                      <span class="badge ${cond.badge}">${escapeHtml(t(cond.en, cond.ne))}</span>
                      <div class="text-xs mt-1">${escapeHtml(e.dateAd)} AD</div>
                      <div class="text-xs text-muted">${e.bsIso ? `${escapeHtml(e.bsIso)} BS · ` : ''}NS ${escapeHtml(e.nsYear)}</div>
                    </td>
                    <td>
                      <div class="flex-row">
                        <a class="btn btn-sm btn-lapis" href="${escapeHtml(buildEntryIssueUrl(e))}" target="_blank" rel="noopener">↗ Issue</a>
                        <button type="button" class="btn btn-sm" data-del-id="${escapeHtml(e.id)}" title="${escapeHtml(t('Remove', 'हटाउनुहोस्'))}">✕</button>
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    tableWrap.querySelectorAll('[data-del-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        entries = entries.filter((item) => item.id !== btn.dataset.delId);
        writeSavedEntries(entries);
        renderEntriesTable();
        showToast(t('Entry removed from session register', 'प्रविष्टि हटाइयो'));
      });
    });
  }

  provSel.addEventListener('change', () => {
    populateDistricts();
    updateCoordStatus();
  });
  distSel.addEventListener('change', () => {
    populatePalikas();
    updateCoordStatus();
  });
  latInput.addEventListener('input', updateCoordStatus);
  lonInput.addEventListener('input', updateCoordStatus);
  dateInput.addEventListener('change', updateEraPreview);

  formEl.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!(await updateCoordStatus())) {
      showToast(t('Please enter valid coordinates inside Nepal.', 'कृपया नेपालभित्रको मान्य अक्षांश/देशान्तर हाल्नुहोस्।'));
      return;
    }
    const draft = buildFormDraft();
    if (!draft.name) {
      showToast(t('Please enter a heritage site name.', 'कृपया सम्पदा स्थलको नाम लेख्नुहोस्।'));
      return;
    }
    entries = [draft, ...entries];
    writeSavedEntries(entries);
    renderEntriesTable();
    root.querySelector('#reg-name').value = '';
    root.querySelector('#reg-notes').value = '';
    root.querySelector('#reg-share-exact').checked = false;
    showToast(t(`Saved "${draft.name}" to session register`, `"${draft.name}" सुरक्षित भयो`));
  });

  root.querySelector('#reg-submit-issue-btn').addEventListener('click', () => {
    if (coordStatus.classList.contains('badge-vermilion')) {
      showToast(t('Coordinates must be inside Nepal before submitting.', 'पठाउनुअघि नेपालभित्रको मान्य निर्देशांक हाल्नुहोस्।'));
      return;
    }
    const draft = buildFormDraft();
    if (draft.name.startsWith('SAMPLE')) {
      showToast(t('This is the sample. Replace it with your own observation first.', 'यो नमूना हो। पहिले आफ्नो अवलोकन लेख्नुहोस्।'));
      return;
    }
    if (!draft.name) {
      showToast(t('Enter a site name first to prefill the GitHub Issue Form.', 'फारम भर्न पहिले स्थलको नाम लेख्नुहोस्।'));
      return;
    }
    window.open(buildEntryIssueUrl(draft), '_blank', 'noopener');
  });

  root.querySelector('#reg-sample-btn').addEventListener('click', () => {
    provSel.value = 'Bagmati';
    populateDistricts('Lalitpur');
    const lalUnit = unitsList.find((u) => u.district === 'Lalitpur' && u.name === 'Lalitpur');
    if (lalUnit) palikaSel.value = lalUnit.pcode;
    root.querySelector('#reg-ward').value = '16';
    root.querySelector('#reg-category').value = 'hiti';
    root.querySelector('#reg-condition').value = 'intact';
    root.querySelector('#reg-name').value = 'SAMPLE: Manga Hiti (मङ्ग: हिति)';
    latInput.value = '27.67335';
    lonInput.value = '85.32528';
    root.querySelector('#reg-notes').value = 'Sample entry to show how the form works. Not a field observation.';
    updateCoordStatus();
    updateEraPreview();
    showToast(t('Sample loaded. Save it to try the exports.', 'नमूना लोड भयो। निर्यात परीक्षण गर्न सुरक्षित गर्नुहोस्।'));
  });

  root.querySelector('#reg-export-geojson').addEventListener('click', () => {
    if (!entries.length) {
      showToast(t('Add at least one entry before exporting GeoJSON', 'निर्यातअघि कम्तीमा एक प्रविष्टि थप्नुहोस्'));
      return;
    }
    downloadJSON('dharohar_palika_register.geojson', entriesToGeoJSON(entries));
  });

  root.querySelector('#reg-export-csv').addEventListener('click', () => {
    if (!entries.length) {
      showToast(t('Add at least one entry before exporting CSV', 'निर्यातअघि कम्तीमा एक प्रविष्टि थप्नुहोस्'));
      return;
    }
    downloadCSV('dharohar_palika_register.csv', entries, [
      'id', 'name', 'category', 'condition', 'province', 'district', 'palika', 'unitType', 'pcode', 'ward', 'lat', 'lon', 'dateAd', 'bsIso', 'nsYear', 'notes',
    ]);
  });

  root.querySelector('#reg-clear-all').addEventListener('click', () => {
    if (!entries.length) return;
    const question = t(
      `Delete all ${entries.length} saved entries from this browser? This cannot be undone.`,
      `यस ब्राउजरमा सुरक्षित सबै ${formatNumber(entries.length)} प्रविष्टि मेटाउने? यो फिर्ता गर्न सकिँदैन।`
    );
    if (!window.confirm(question)) return;
    entries = [];
    writeSavedEntries(entries);
    renderEntriesTable();
    showToast(t('Session register cleared', 'सत्र दर्ता खाली गरियो'));
  });

  populateDistricts('Lalitpur');
  updateCoordStatus();
  updateEraPreview();
  renderEntriesTable();
}

/* ============================================================================
 * Sub-tab 2: Searchable 39+ Open Archives Directory + Live Browser CORS Workbench
 * ============================================================================ */

async function renderArchivesDirectoryView(root) {
  let catalog;
  try {
    catalog = await loadJson('./data/archives/open_archives_apis.json');
  } catch (err) {
    root.innerHTML = `<div class="callout danger"><strong>${escapeHtml(t('Could not load open_archives_apis.json', 'अभिलेख निर्देशिका लोड हुन सकेन'))}:</strong> ${escapeHtml(err.message)}</div>`;
    return;
  }

  const allEntries = catalog.entries || [];
  const categories = catalog.metadata?.categories || [...new Set(allEntries.map((e) => e.category))];
  const corsCount = allEntries.filter((e) => e.cors_browser_ready).length;

  let selectedCategory = 'ALL';
  let searchQuery = '';
  let corsOnly = false;

  root.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t('Verified Archives & Portals', 'प्रमाणित अभिलेख र पोर्टल'))}</div>
        <div class="kpi-value">${formatNumber(allEntries.length)}</div>
        <div class="kpi-note">${escapeHtml(t('Curated open-access directory', 'क्युरेट गरिएको खुला निर्देशिका'))}</div>
      </div>
      <div class="kpi-card gold">
        <div class="kpi-label">${escapeHtml(t('Thematic Categories', 'विषयगत वर्ग'))}</div>
        <div class="kpi-value">${formatNumber(categories.length)}</div>
        <div class="kpi-note">${escapeHtml(t('Monuments to Sibling Portals', 'स्मारकदेखि सहोदर पोर्टलसम्म'))}</div>
      </div>
      <div class="kpi-card lapis">
        <div class="kpi-label">${escapeHtml(t('Browser CORS-Ready APIs', 'ब्राउजर CORS-तयार एपीआई'))}</div>
        <div class="kpi-value">${formatNumber(corsCount)}</div>
        <div class="kpi-note">${escapeHtml(t('Zero-key client fetch capable', 'कुञ्जी-रहित प्रत्यक्ष एपीआई'))}</div>
      </div>
      <div class="kpi-card malachite">
        <div class="kpi-label">${escapeHtml(t('Manuscript & Monument Scale', 'पाण्डुलिपि र स्मारक परिमाण'))}</div>
        <div class="kpi-value">180K+ · 2,067+</div>
        <div class="kpi-note">${escapeHtml(t('NGMCP MSS · DANAM Monuments', 'NGMCP ग्रन्थ · DANAM स्मारक'))}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('Open Cultural Heritage Archives, APIs & Sibling Observatories', 'खुला सांस्कृतिक सम्पदा अभिलेख, एपीआई र सहोदर वेधशाला'))}</h2>
          <p class="card-subtitle">${escapeHtml(t('Filter by thematic domain, toggle Browser CORS-Ready endpoints, copy URLs, or export the filtered directory.', 'वर्ग अनुसार छान्नुहोस्, CORS-तयार एपीआई छुट्याउनुहोस्, लिङ्क कपी गर्नुहोस् वा CSV/JSON निर्यात गर्नुहोस्।'))}</p>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-sm" id="arch-export-csv">⬇ CSV</button>
          <button type="button" class="btn btn-sm" id="arch-export-json">⬇ JSON</button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="field" style="flex:2 1 260px">
          <label for="arch-search">${escapeHtml(t('Search Archives, Projects or Licenses', 'अभिलेख, परियोजना वा इजाजतपत्र खोज्नुहोस्'))}</label>
          <input type="text" id="arch-search" placeholder="${escapeHtml(t('e.g., DANAM, EAP1023, NGMCP, IIIF, SPARQL, CC0, Pangloss…', 'जस्तै: DANAM, EAP1023, NGMCP, IIIF, SPARQL, CC0…'))}" />
        </div>
        <label class="flex-row text-sm" style="cursor:pointer;padding:0.45rem 0.65rem;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);font-weight:650">
          <input type="checkbox" id="arch-cors-only" />
          <span>${escapeHtml(t('Browser CORS-Ready Only', 'ब्राउजर CORS-तयार मात्र'))}</span>
        </label>
        <span id="arch-result-count" class="badge badge-terracotta"></span>
      </div>

      <div class="chip-row mb-2" id="arch-category-chips"></div>
      <div id="arch-table-wrap"></div>
    </div>

    <div class="card mt-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">⚡ ${escapeHtml(t('Live Browser CORS Heritage API Workbench', 'प्रत्यक्ष ब्राउजर CORS सम्पदा एपीआई कार्यशाला'))}</h2>
          <p class="card-subtitle">${escapeHtml(t('Execute real-time zero-key requests against open cultural heritage APIs directly from GitHub Pages. Graceful fallback applies when offline.', 'गिटहब पेजेजबाटै कुञ्जी-रहित प्रत्यक्ष खुला सम्पदा एपीआई अनुरोध चलाउनुहोस्।'))}</p>
        </div>
        <span class="badge badge-lapis">Live Network · CORS *</span>
      </div>

      <div class="grid-2">
        <!-- Workbench 1: Wikidata SPARQL -->
        <div class="card" style="margin:0;background:var(--surface-elevated)">
          <div class="flex-between mb-1">
            <h3>1. ${escapeHtml(t('Wikidata SPARQL — Nepal Monuments', 'विकिडेटा SPARQL — नेपाल स्मारक'))}</h3>
            <span class="badge badge-malachite">CC0 · CORS *</span>
          </div>
          <p class="text-xs text-muted">${escapeHtml(t('Queries wdt:P17 wd:Q837 heritage items, temples & stupas with WGS84 coordinates and Commons media.', 'नेपालका मन्दिर, स्तूप र सम्पदा स्थलहरूको निर्देशांक र तस्बिर प्रत्यक्ष तान्छ।'))}</p>
          <div class="flex-row mb-1">
            <button type="button" class="btn btn-sm btn-primary" id="wb-wikidata-btn">▶ ${escapeHtml(t('Run Live SPARQL (25 items)', 'प्रत्यक्ष SPARQL चलाउनुहोस्'))}</button>
            <button type="button" class="btn btn-sm" id="wb-wikidata-csv" disabled>⬇ CSV</button>
          </div>
          <div id="wb-wikidata-out" class="text-xs text-muted">${escapeHtml(t('Ready. Click Run to query query.wikidata.org/sparql.', 'तयार छ। चलाउन बटन थिच्नुहोस्।'))}</div>
        </div>

        <!-- Workbench 2: UNESCO Open Data v2.1 -->
        <div class="card" style="margin:0;background:var(--surface-elevated)">
          <div class="flex-between mb-1">
            <h3>2. ${escapeHtml(t('UNESCO Open Data v2.1 — Nepal WHS', 'युनेस्को खुला डाटा v2.1 — नेपाल विश्व सम्पदा'))}</h3>
            <span class="badge badge-lapis">CC BY-SA 3.0 IGO</span>
          </div>
          <p class="text-xs text-muted">${escapeHtml(t('Fetches official inscribed World Heritage properties for Nepal from data.unesco.org. Note: Tilaurakot-Kapilavastu remains deferred (Decision 47 COM 8B.19, July 2025).', 'data.unesco.org बाट नेपालका सूचीकृत विश्व सम्पदाको प्रत्यक्ष विवरण ल्याउँछ।'))}</p>
          <div class="flex-row mb-1">
            <button type="button" class="btn btn-sm btn-lapis" id="wb-unesco-btn">▶ ${escapeHtml(t('Query UNESCO Nepal WHS', 'युनेस्को नेपाल सोधपुछ'))}</button>
          </div>
          <div id="wb-unesco-out" class="text-xs text-muted">${escapeHtml(t('Ready. Click Query to fetch whc001 records.', 'तयार छ। सोधपुछ गर्न बटन थिच्नुहोस्।'))}</div>
        </div>

        <!-- Workbench 3: Wikipedia REST v1 Monument Summary -->
        <div class="card" style="margin:0;background:var(--surface-elevated)">
          <div class="flex-between mb-1">
            <h3>3. ${escapeHtml(t('Wikipedia REST v1 — Monument Summary', 'विकिपिडिया REST v1 — स्मारक सारांश'))}</h3>
            <span class="badge badge-gold">CC BY-SA 4.0</span>
          </div>
          <div class="flex-row mb-1">
            <input type="text" id="wb-wiki-input" aria-label="${escapeHtml(t('Wikipedia page title', 'विकिपिडिया शीर्षक'))}" value="Patan_Durbar_Square" style="flex:1;min-width:160px;padding:0.35rem 0.55rem;border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface);color:var(--ink);font-size:0.82rem" />
            <button type="button" class="btn btn-sm btn-gold" id="wb-wiki-btn">▶ ${escapeHtml(t('Fetch', 'ल्याउनुहोस्'))}</button>
          </div>
          <div class="chip-row mb-1">
            ${['Patan_Durbar_Square', 'Changu_Narayan_Temple', 'Boudha_Stupa', 'Swayambhunath', 'Lumbini']
              .map((pg) => `<button type="button" class="chip wb-wiki-preset" data-title="${pg}">${escapeHtml(pg.replace(/_/g, ' '))}</button>`)
              .join('')}
          </div>
          <div id="wb-wiki-out" class="text-xs text-muted">${escapeHtml(t('Pick a preset or type any Wikipedia page title.', 'नमूना छान्नुहोस् वा विकिपिडिया शीर्षक लेख्नुहोस्।'))}</div>
        </div>

        <!-- Workbench 4: Wikimedia Commons Media Search -->
        <div class="card" style="margin:0;background:var(--surface-elevated)">
          <div class="flex-between mb-1">
            <h3>4. ${escapeHtml(t('Wikimedia Commons — Open Media Search', 'विकिमिडिया कमन्स — खुला तस्बिर खोज'))}</h3>
            <span class="badge badge-terracotta">origin=*</span>
          </div>
          <div class="flex-row mb-1">
            <input type="text" id="wb-commons-input" aria-label="${escapeHtml(t('Search Wikimedia Commons', 'विकिमिडिया कमन्स खोज'))}" value="Dhunge Dhara Nepal" style="flex:1;min-width:160px;padding:0.35rem 0.55rem;border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface);color:var(--ink);font-size:0.82rem" />
            <button type="button" class="btn btn-sm btn-malachite" id="wb-commons-btn">▶ ${escapeHtml(t('Search', 'खोज्नुहोस्'))}</button>
          </div>
          <div class="chip-row mb-1">
            ${['Dhunge Dhara Nepal', 'Ranjana script Nepal', 'Bhaktapur Durbar Square', 'Sinja Valley Nepal']
              .map((q) => `<button type="button" class="chip wb-commons-preset" data-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`)
              .join('')}
          </div>
          <div id="wb-commons-out" class="text-xs text-muted">${escapeHtml(t('Searches Commons File namespace (NS 6) with open CC/PD licensing.', 'विकिमिडिया कमन्समा खुला इजाजतपत्र भएका तस्बिर खोज्छ।'))}</div>
        </div>

        <!-- Workbench 5: The Met Open Access -->
        <div class="card" style="margin:0;background:var(--surface-elevated)">
          <div class="flex-between mb-1">
            <h3>${escapeHtml(t('5. The Met — works from Nepal', '५. द मेट — नेपालका कलाकृति'))}</h3>
            <span class="badge badge-malachite">CC0</span>
          </div>
          <p class="text-xs text-muted">${escapeHtml(t('Searches the museum’s Open Access collection. Each record shows how the museum says it acquired the work.', 'संग्रहालयको खुला संग्रह खोज्छ। हरेक अभिलेखमा संग्रहालयले कलाकृति कसरी प्राप्त गर्‍यो भन्ने विवरण हुन्छ।'))}</p>
          <div class="flex-row mb-1">
            <button type="button" class="btn btn-sm btn-primary" id="wb-met-btn">▶ ${escapeHtml(t('Search The Met', 'द मेट खोज्नुहोस्'))}</button>
          </div>
          <div id="wb-met-out" class="text-xs text-muted">${escapeHtml(t('Not searched yet.', 'खोजिएको छैन।'))}</div>
        </div>
      </div>
    </div>
  `;

  const searchInput = root.querySelector('#arch-search');
  const corsCheck = root.querySelector('#arch-cors-only');
  const chipsEl = root.querySelector('#arch-category-chips');
  const countBadge = root.querySelector('#arch-result-count');
  const tableWrap = root.querySelector('#arch-table-wrap');

  function getFiltered() {
    const q = searchQuery.trim().toLowerCase();
    return allEntries.filter((e) => {
      if (selectedCategory !== 'ALL' && e.category !== selectedCategory) return false;
      if (corsOnly && !e.cors_browser_ready) return false;
      if (!q) return true;
      const hay = `${e.name} ${e.name_ne || ''} ${e.category} ${e.institution} ${e.license} ${e.access_type} ${e.coverage} ${e.highlights} ${e.url}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function renderChips() {
    const items = [{ id: 'ALL', label: t(`All (${allEntries.length})`, `सबै (${formatNumber(allEntries.length)})`) }].concat(
      categories.map((cat) => ({
        id: cat,
        label: `${cat} (${allEntries.filter((e) => e.category === cat).length})`,
      }))
    );
    chipsEl.innerHTML = items
      .map((c) => `<button type="button" class="chip${selectedCategory === c.id ? ' active' : ''}" data-cat="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`)
      .join('');
    chipsEl.querySelectorAll('.chip').forEach((ch) => {
      ch.addEventListener('click', () => {
        selectedCategory = ch.dataset.cat;
        renderChips();
        renderTable();
      });
    });
  }

  function renderTable() {
    const rows = getFiltered();
    countBadge.textContent = t(`${rows.length} / ${allEntries.length} shown`, `${formatNumber(rows.length)} / ${formatNumber(allEntries.length)} देखाइएको`);
    if (!rows.length) {
      tableWrap.innerHTML = `<div class="empty-state">${escapeHtml(t('No archives matched your filter criteria.', 'खोजसँग मिल्ने अभिलेख फेला परेन।'))}</div>`;
      return;
    }

    tableWrap.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th style="min-width:220px">${escapeHtml(t('Archive / API / Portal', 'अभिलेख / एपीआई / पोर्टल'))}</th>
              <th>${escapeHtml(t('Category & License', 'वर्ग र इजाजतपत्र'))}</th>
              <th style="min-width:260px">${escapeHtml(t('Coverage & Highlights', 'क्षेत्र र विशेषता'))}</th>
              <th>${escapeHtml(t('Links', 'लिङ्क'))}</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (e) => `
                <tr>
                  <td>
                    <strong>${escapeHtml(e.name)}</strong>
                    ${e.name_ne ? `<div class="text-xs text-muted">${escapeHtml(e.name_ne)}</div>` : ''}
                    <div class="text-xs text-muted mt-1">${escapeHtml(e.institution)}</div>
                  </td>
                  <td>
                    <div><span class="badge badge-terracotta">${escapeHtml(e.category)}</span></div>
                    <div class="mt-1"><span class="badge badge-gold">${escapeHtml(e.license)}</span></div>
                    <div class="mt-1">
                      ${
                        e.cors_browser_ready
                          ? `<span class="badge badge-malachite">✓ CORS Browser API</span>`
                          : `<span class="badge badge-muted">${escapeHtml(e.access_type)}</span>`
                      }
                    </div>
                  </td>
                  <td>
                    <div class="text-sm">${escapeHtml(e.coverage)}</div>
                    <div class="text-xs text-muted mt-1">${escapeHtml(e.highlights)}</div>
                  </td>
                  <td>
                    <div class="flex-row">
                      <a class="btn btn-sm btn-lapis" href="${escapeHtml(e.url)}" target="_blank" rel="noopener">↗ ${escapeHtml(t('Open', 'खोल्नुहोस्'))}</a>
                      <button type="button" class="btn btn-sm" data-copy-url="${escapeHtml(e.api_endpoint || e.url)}">📋 ${escapeHtml(t('Copy URL', 'कपी'))}</button>
                    </div>
                  </td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    tableWrap.querySelectorAll('[data-copy-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        copyText(btn.dataset.copyUrl, t('Endpoint URL copied to clipboard', 'लिङ्क क्लिपबोर्डमा कपी भयो'));
      });
    });
  }

  searchInput.addEventListener('input', (e) => { searchQuery = e.target.value; renderTable(); });
  corsCheck.addEventListener('change', (e) => { corsOnly = e.target.checked; renderTable(); });

  root.querySelector('#arch-export-csv').addEventListener('click', () => {
    downloadCSV('dharohar_nepal_open_archives.csv', getFiltered(), [
      'id', 'name', 'name_ne', 'category', 'institution', 'url', 'api_endpoint', 'license', 'access_type', 'cors_browser_ready', 'coverage',
    ]);
  });
  root.querySelector('#arch-export-json').addEventListener('click', () => {
    downloadJSON('dharohar_nepal_open_archives.json', { metadata: catalog.metadata, entries: getFiltered() });
  });

  /* ---- Live CORS Workbench Handlers ---- */

  let lastWikidataRows = [];
  const wbWikidataBtn = root.querySelector('#wb-wikidata-btn');
  const wbWikidataCsv = root.querySelector('#wb-wikidata-csv');
  const wbWikidataOut = root.querySelector('#wb-wikidata-out');

  wbWikidataBtn.addEventListener('click', async () => {
    wbWikidataBtn.disabled = true;
    wbWikidataOut.innerHTML = `<span class="text-muted">${escapeHtml(t('Querying Wikidata SPARQL endpoint…', 'विकिडेटा सोधपुछ हुँदैछ…'))}</span>`;
    try {
      const json = await fetchWikidataNepalHeritage(25);
      const bindings = json?.results?.bindings || [];
      lastWikidataRows = bindings.map((b) => {
        const pt = parseWktPoint(b.coord?.value);
        return {
          qid: (b.item?.value || '').split('/').pop(),
          uri: b.item?.value || '',
          label: b.itemLabel?.value || 'Unnamed',
          type: b.typeLabel?.value || 'Heritage Site',
          lat: pt ? pt.lat.toFixed(5) : '',
          lon: pt ? pt.lon.toFixed(5) : '',
          image: b.image?.value || '',
        };
      });
      wbWikidataCsv.disabled = !lastWikidataRows.length;
      if (!lastWikidataRows.length) {
        wbWikidataOut.innerHTML = `<div class="callout warn">${escapeHtml(t('No bindings returned by Wikidata.', 'कुनै अभिलेख भेटिएन।'))}</div>`;
      } else {
        wbWikidataOut.innerHTML = `
          <div class="badge badge-malachite mb-1">✓ ${formatNumber(lastWikidataRows.length)} live records</div>
          <div class="data-table-wrap" style="max-height:220px;overflow-y:auto">
            <table class="data-table">
              <thead><tr><th>QID</th><th>Label</th><th>Type</th><th>Coords</th></tr></thead>
              <tbody>
                ${lastWikidataRows
                  .map(
                    (r) => `<tr>
                      <td><a href="${escapeHtml(r.uri)}" target="_blank" rel="noopener">${escapeHtml(r.qid)}</a></td>
                      <td>${escapeHtml(r.label)}</td>
                      <td>${escapeHtml(r.type)}</td>
                      <td class="font-mono">${escapeHtml(r.lat)}, ${escapeHtml(r.lon)}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    } catch (err) {
      wbWikidataOut.innerHTML = `<div class="callout warn"><strong>${escapeHtml(t('Offline or endpoint busy:', 'अफलाइन वा सेवा व्यस्त:'))}</strong> ${escapeHtml(err.message)}. ${escapeHtml(t('Curated observatory baselines remain fully usable offline.', 'क्युरेट गरिएका डाटा अफलाइनमा उपलब्ध छन्।'))}</div>`;
    } finally {
      wbWikidataBtn.disabled = false;
    }
  });

  wbWikidataCsv.addEventListener('click', () => {
    if (lastWikidataRows.length) downloadCSV('wikidata_nepal_heritage_live.csv', lastWikidataRows);
  });

  const wbUnescoBtn = root.querySelector('#wb-unesco-btn');
  const wbUnescoOut = root.querySelector('#wb-unesco-out');
  wbUnescoBtn.addEventListener('click', async () => {
    wbUnescoBtn.disabled = true;
    wbUnescoOut.innerHTML = `<span class="text-muted">${escapeHtml(t('Querying data.unesco.org v2.1 API…', 'युनेस्को एपीआई सोधपुछ हुँदैछ…'))}</span>`;
    try {
      const json = await fetchUnescoNepal();
      const recs = json?.results || [];
      if (!recs.length) {
        wbUnescoOut.innerHTML = `<div class="callout warn">${escapeHtml(t('No UNESCO records returned.', 'कुनै युनेस्को अभिलेख भेटिएन।'))}</div>`;
      } else {
        wbUnescoOut.innerHTML = `
          <div class="badge badge-malachite mb-1">✓ ${formatNumber(recs.length)} inscribed Nepal properties</div>
          <div class="data-table-wrap" style="max-height:220px;overflow-y:auto">
            <table class="data-table">
              <thead><tr><th>Property</th><th>Category</th><th>Inscribed</th><th>ID</th></tr></thead>
              <tbody>
                ${recs
                  .map(
                    (r) => `<tr>
                      <td><strong>${escapeHtml(r.name_en || r.name || 'Site')}</strong></td>
                      <td>${escapeHtml(r.category || '—')}</td>
                      <td>${escapeHtml(r.date_inscribed || '—')}</td>
                      <td class="font-mono">${escapeHtml(r.id_no || '—')}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    } catch (err) {
      wbUnescoOut.innerHTML = `<div class="callout warn"><strong>${escapeHtml(t('Offline or API unavailable:', 'अफलाइन वा एपीआई अनुपलब्ध:'))}</strong> ${escapeHtml(err.message)}. ${escapeHtml(t('Baseline: 4 inscribed WHS (Kathmandu Valley 1979, Sagarmatha 1979, Chitwan 1984, Lumbini 1997) + 15 Tentative sites.', 'आधारभूत: ४ विश्व सम्पदा र १५ सम्भावित स्थल।'))}</div>`;
    } finally {
      wbUnescoBtn.disabled = false;
    }
  });

  const wbWikiInput = root.querySelector('#wb-wiki-input');
  const wbWikiBtn = root.querySelector('#wb-wiki-btn');
  const wbWikiOut = root.querySelector('#wb-wiki-out');

  async function runWikiLookup(title) {
    const clean = (title || '').trim().replace(/\s+/g, '_');
    if (!clean) return;
    wbWikiInput.value = clean;
    wbWikiBtn.disabled = true;
    wbWikiOut.innerHTML = `<span class="text-muted">${escapeHtml(t('Fetching Wikipedia summary…', 'विकिपिडिया सारांश ल्याउँदैछ…'))}</span>`;
    try {
      const data = await fetchWikipediaSummary(clean);
      const thumb = data.thumbnail?.source
        ? `<img src="${escapeHtml(data.thumbnail.source)}" alt="${escapeHtml(data.title || clean)}" style="width:76px;height:76px;object-fit:cover;border-radius:var(--radius-sm);border:1px solid var(--border);flex-shrink:0" />`
        : '';
      const coords = data.coordinates
        ? `<span class="badge badge-lapis font-mono">${Number(data.coordinates.lat).toFixed(4)}°N, ${Number(data.coordinates.lon).toFixed(4)}°E</span>`
        : '';
      wbWikiOut.innerHTML = `
        <div style="display:flex;gap:0.75rem;align-items:flex-start;margin-top:0.4rem">
          ${thumb}
          <div>
            <div class="flex-row mb-1">
              <strong>${escapeHtml(data.title || clean)}</strong>
              ${coords}
            </div>
            <p class="text-xs" style="margin:0 0 0.4rem">${escapeHtml(data.extract || '')}</p>
            ${data.content_urls?.desktop?.page ? `<a href="${escapeHtml(data.content_urls.desktop.page)}" target="_blank" rel="noopener">↗ Read full article on Wikipedia</a>` : ''}
          </div>
        </div>
      `;
    } catch (err) {
      wbWikiOut.innerHTML = `<div class="callout warn"><strong>${escapeHtml(t('Lookup failed:', 'खोज असफल:'))}</strong> ${escapeHtml(err.message)}</div>`;
    } finally {
      wbWikiBtn.disabled = false;
    }
  }

  wbWikiBtn.addEventListener('click', () => runWikiLookup(wbWikiInput.value));
  root.querySelectorAll('.wb-wiki-preset').forEach((btn) => {
    btn.addEventListener('click', () => runWikiLookup(btn.dataset.title));
  });

  const wbMetBtn = root.querySelector('#wb-met-btn');
  const wbMetOut = root.querySelector('#wb-met-out');
  wbMetBtn.addEventListener('click', async () => {
    wbMetBtn.disabled = true;
    wbMetOut.textContent = t('Searching The Met…', 'द मेट खोज्दैछ…');
    try {
      const { total, objects } = await searchMetNepal();
      wbMetOut.innerHTML = `
        <div class="badge badge-malachite mb-1">${escapeHtml(t(`${objects.length} of ${total} results`, `${formatNumber(total)} मध्ये ${formatNumber(objects.length)} नतिजा`))}</div>
        <div class="data-table-wrap" style="max-height:260px;overflow-y:auto">
          <table class="data-table">
            <thead><tr><th>${escapeHtml(t('Work', 'कलाकृति'))}</th><th>${escapeHtml(t('Date', 'मिति'))}</th><th>${escapeHtml(t('Acquired', 'प्राप्ति'))}</th></tr></thead>
            <tbody>${objects
              .map(
                (o) => `<tr>
                  <td><a href="${escapeHtml(o.objectURL)}" target="_blank" rel="noopener">${escapeHtml(o.title)}</a><div class="text-muted">${escapeHtml([o.culture, o.medium].filter(Boolean).join(' · '))}</div></td>
                  <td>${escapeHtml(o.objectDate || '—')}</td>
                  <td>${escapeHtml(o.creditLine || '—')}</td>
                </tr>`
              )
              .join('')}</tbody>
          </table>
        </div>`;
    } catch (err) {
      wbMetOut.innerHTML = `<div class="callout warn"><strong>${escapeHtml(t('The Met could not be reached:', 'द मेटमा सम्पर्क हुन सकेन:'))}</strong> ${escapeHtml(err.message)}</div>`;
    } finally {
      wbMetBtn.disabled = false;
    }
  });

  const wbCommonsInput = root.querySelector('#wb-commons-input');
  const wbCommonsBtn = root.querySelector('#wb-commons-btn');
  const wbCommonsOut = root.querySelector('#wb-commons-out');

  async function runCommonsLookup(query) {
    const q = (query || '').trim();
    if (!q) return;
    wbCommonsInput.value = q;
    wbCommonsBtn.disabled = true;
    wbCommonsOut.innerHTML = `<span class="text-muted">${escapeHtml(t('Searching Wikimedia Commons…', 'विकिमिडिया कमन्स खोज्दैछ…'))}</span>`;
    try {
      const data = await fetchWikimediaCommonsImages(q, 8);
      const hits = data?.query?.search || [];
      if (!hits.length) {
        wbCommonsOut.innerHTML = `<div class="callout warn">${escapeHtml(t('No matching Commons files found.', 'कुनै फाइल भेटिएन।'))}</div>`;
      } else {
        wbCommonsOut.innerHTML = `
          <div class="badge badge-malachite mb-1">✓ ${formatNumber(hits.length)} open media files</div>
          <ul style="margin:0.35rem 0 0;padding-left:1.15rem">
            ${hits
              .map((h) => {
                const fileUrl = `https://commons.wikimedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, '_'))}`;
                return `<li class="mb-1"><a href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener">${escapeHtml(h.title.replace(/^File:/, ''))}</a></li>`;
              })
              .join('')}
          </ul>
        `;
      }
    } catch (err) {
      wbCommonsOut.innerHTML = `<div class="callout warn"><strong>${escapeHtml(t('Commons search failed:', 'खोज असफल:'))}</strong> ${escapeHtml(err.message)}</div>`;
    } finally {
      wbCommonsBtn.disabled = false;
    }
  }

  wbCommonsBtn.addEventListener('click', () => runCommonsLookup(wbCommonsInput.value));
  root.querySelectorAll('.wb-commons-preset').forEach((btn) => {
    btn.addEventListener('click', () => runCommonsLookup(btn.dataset.q));
  });

  renderChips();
  renderTable();
}

/* ============================================================================
 * Sub-tab 3: Citizen Science Forms, Citation (BibTeX/APA) & Open-Science Guide
 * ============================================================================ */

function renderContributeView(root) {
  const bibtex = `@software{dharohar_nepal_2026,
  author       = {Ghimire, Prajwal and Dharohar Nepal Contributors},
  title        = {{Dharohar Nepal: Nepal Living Heritage Observatory}},
  year         = 2026,
  publisher    = {GitHub / Zenodo},
  version      = {1.0.0},
  url          = {https://github.com/${REPO_SLUG}},
  note         = {Live portal: https://prazg.github.io/Nepal_Living_Heritage/}
}`;

  const apa = `Ghimire, P., & Dharohar Nepal Contributors. (2026). Dharohar Nepal: Nepal Living Heritage Observatory (Version 1.0.0) [Open-access web observatory & curated cultural heritage datasets]. GitHub. https://github.com/${REPO_SLUG}`;

  root.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('6 Citizen-Science GitHub Issue Forms', '६ नागरिक-विज्ञान गिटहब इस्यू फारमहरू'))}</h2>
          <p class="card-subtitle">${escapeHtml(t('Structured zero-backend community intake across all 7 provinces. Submissions are reviewed via Pull Requests and validated by automated QA checks.', '७ वटै प्रदेशबाट समुदाय-आधारित सम्पदा अभिलेख संकलन। स्वचालित QA परीक्षणपछि मुख्य डाटाबेसमा समावेश गरिन्छ।'))}</p>
        </div>
        <a class="btn btn-sm btn-primary" href="https://github.com/${REPO_SLUG}/issues/new/choose" target="_blank" rel="noopener">↗ ${escapeHtml(t('Open Issue Chooser', 'सबै फारम खोल्नुहोस्'))}</a>
      </div>

      <div class="grid-3">
        ${ISSUE_FORMS.map((f) => {
          const url = generateGitHubIssueUrl(f.file, `[${f.en}] `);
          return `
            <div class="card" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;background:var(--surface-elevated)">
              <div>
                <div class="flex-between mb-1">
                  <span style="font-size:1.35rem" aria-hidden="true">${f.icon}</span>
                  <span class="badge ${f.badge}">${escapeHtml(f.tag)}</span>
                </div>
                <h3>${escapeHtml(t(f.en, f.ne))}</h3>
                <p class="text-xs text-muted">${escapeHtml(t(f.descEn, f.descNe))}</p>
              </div>
              <div class="mt-1">
                <a class="btn btn-sm btn-lapis" href="${escapeHtml(url)}" target="_blank" rel="noopener">↗ ${escapeHtml(t('Launch Form', 'फारम खोल्नुहोस्'))}</a>
                <span class="text-xs font-mono text-muted" style="margin-left:0.4rem">${escapeHtml(f.file)}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="grid-2 mt-2">
      <div class="card" style="margin:0">
        <div class="card-header">
          <div>
            <h2 class="card-title">${escapeHtml(t('Cite Dharohar Nepal', 'धरोहर नेपाल उद्धरण गर्नुहोस्'))}</h2>
            <p class="card-subtitle">${escapeHtml(t('Machine-readable CITATION.cff & Zenodo metadata (.zenodo.json) included in the repository root.', 'भण्डारमा CITATION.cff र .zenodo.json समावेश छन्।'))}</p>
          </div>
          <div class="flex-row">
            <a class="btn btn-sm" href="./CITATION.cff" target="_blank" rel="noopener">CITATION.cff</a>
            <a class="btn btn-sm" href="./.zenodo.json" target="_blank" rel="noopener">.zenodo.json</a>
          </div>
        </div>

        <div class="flex-between mb-1">
          <strong class="text-sm">BibTeX</strong>
          <button type="button" class="btn btn-sm btn-primary" id="copy-bibtex-btn">📋 ${escapeHtml(t('Copy BibTeX', 'BibTeX कपी'))}</button>
        </div>
        <pre><code>${escapeHtml(bibtex)}</code></pre>

        <div class="flex-between mb-1">
          <strong class="text-sm">APA (7th ed.)</strong>
          <button type="button" class="btn btn-sm btn-lapis" id="copy-apa-btn">📋 ${escapeHtml(t('Copy APA', 'APA कपी'))}</button>
        </div>
        <pre><code>${escapeHtml(apa)}</code></pre>
      </div>

      <div class="card" style="margin:0">
        <div class="card-header">
          <div>
            <h2 class="card-title">${escapeHtml(t('Dual Licensing, Zenodo Archiving & Cultural Ethics', 'दोहोरो इजाजतपत्र, जेनोडो अभिलेख र सांस्कृतिक नैतिकता'))}</h2>
            <p class="card-subtitle">${escapeHtml(t('Transparent attribution & community-first stewardship.', 'पारदर्शी श्रेय र समुदाय-केन्द्रित संरक्षण।'))}</p>
          </div>
        </div>

        <ul class="text-sm" style="padding-left:1.15rem;margin:0 0 0.85rem;color:var(--ink-muted)">
          <li class="mb-1"><strong>${escapeHtml(t('Source Code — MIT License', 'स्रोत कोड — MIT इजाजतपत्र'))}:</strong> ${escapeHtml(t('Zero-build ES modules, SVG maps/charts, CSS design system, and Python 3.12 stdlib sync/QA pipelines are freely reusable under LICENSE.', 'सबै ES मोड्युल, नक्सा, र Python 3.12 स्क्रिप्टहरू MIT अन्तर्गत खुला छन्।'))}</li>
          <li class="mb-1"><strong>${escapeHtml(t('Curated Heritage Datasets — CC-BY-4.0', 'क्युरेट गरिएका डाटासेट — CC-BY-4.0'))}:</strong> ${escapeHtml(t('Structured JSON compilations under data/ are released under LICENSE-DATA with full upstream attribution (NSO Census 2021, KVWSMB 2019, DoA, UNESCO, DANAM CC BY-SA 4.0, Documenta Nepalica, OCHA COD-AB).', 'data/ अन्तर्गतका डाटासेटहरू CC-BY-4.0 अन्तर्गत उपलब्ध छन्।'))}</li>
          <li class="mb-1"><strong>${escapeHtml(t('Zenodo DOI Releases', 'जेनोडो DOI संस्करण'))}:</strong> ${escapeHtml(t('Tagged GitHub releases synchronize with Zenodo via .zenodo.json for permanent scholarly archiving and reproducible citation.', 'प्रत्येक गिटहब संस्करण .zenodo.json मार्फत Zenodo मा अभिलेख गर्न सकिन्छ।'))}</li>
          <li class="mb-1"><strong>${escapeHtml(t('Ethical Provenance & Care Principles', 'नैतिक अभिलेख र समुदाय अधिकार'))}:</strong> ${escapeHtml(t('Never submit exact GPS coordinates for vulnerable unguarded shrines, private ritual manuscripts, or sacred sites without Guthi/community consent. Honor CARE Principles for Indigenous Data Governance.', 'गुठी वा समुदायको सहमति बिना असुरक्षित मूर्ति वा गोप्य पाण्डुलिपिको सटीक स्थान सार्वजनिक नगर्नुहोस्।'))}</li>
        </ul>

        <div class="flex-row">
          <a class="btn btn-sm" href="./DATA_SOURCES.md" target="_blank" rel="noopener">DATA_SOURCES.md</a>
          <a class="btn btn-sm" href="./CATALOG.md" target="_blank" rel="noopener">CATALOG.md</a>
          <a class="btn btn-sm" href="./CONTRIBUTING.md" target="_blank" rel="noopener">CONTRIBUTING.md</a>
          <a class="btn btn-sm" href="./LICENSE" target="_blank" rel="noopener">MIT</a>
          <a class="btn btn-sm" href="./LICENSE-DATA" target="_blank" rel="noopener">CC-BY-4.0</a>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#copy-bibtex-btn').addEventListener('click', () => {
    copyText(bibtex, t('BibTeX citation copied', 'BibTeX उद्धरण कपी भयो'));
  });
  root.querySelector('#copy-apa-btn').addEventListener('click', () => {
    copyText(apa, t('APA citation copied', 'APA उद्धरण कपी भयो'));
  });
}

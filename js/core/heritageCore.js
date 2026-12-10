/**
 * Dharohar Nepal · Nepal Living Heritage Observatory
 * Shared Core Engine:
 *  - Dual Nepal Calendar Engine: Bikram Sambat (2075–2085 BS, NPT UTC+05:45) +
 *    Nepal Sambat (NS, Epoch Oct 20, 879 CE Julian, 12 Amanta lunar months Kachhala–Kaula)
 *  - Bilingual EN / नेपाली helper & Devanagari digits
 *  - 6-Audience Lens state (All, Researcher, Architect, Community/Guthi, Student, Policymaker)
 *  - Cross-ecosystem bridge URLs (Nepal_Heritage_Catalogue, Nepal_Quake_Watch, Nepal_Open_Observatory, Nepal_TRAYA)
 *  - CORS-verified Open Heritage API Clients (Wikidata SPARQL, Wikipedia REST v1,
 *    Wikimedia Commons, UNESCO Open Data v2.1, Art Institute of Chicago IIIF)
 */

export const REPO_SLUG = 'prazg/Nepal_Living_Heritage';

export const ECOSYSTEM_LINKS = {
  portal: 'https://prazg.github.io/',
  heritageCatalogue: 'https://prazg.github.io/Nepal_Heritage_Catalogue/',
  quakeWatch: 'https://prazg.github.io/Nepal_Quake_Watch/',
  traya: 'https://prazg.github.io/Nepal_TRAYA/',
  openObservatory: 'https://prazg.github.io/Nepal_Open_Observatory/',
  cryosphere: 'https://prazg.github.io/Nepal_Cryosphere_Inventory/',
  danam: 'https://danam.cats.uni-heidelberg.de/',
};

export const NEPAL_BBOX = {
  west: 80.058,
  south: 26.347,
  east: 88.201,
  north: 30.447,
};

export const PROVINCE_COLORS = {
  Koshi: 'var(--prov-koshi)',
  Madhesh: 'var(--prov-madhesh)',
  Bagmati: 'var(--prov-bagmati)',
  Gandaki: 'var(--prov-gandaki)',
  Lumbini: 'var(--prov-lumbini)',
  Karnali: 'var(--prov-karnali)',
  Sudurpashchim: 'var(--prov-sudurpashchim)',
  Sudurpaschim: 'var(--prov-sudurpashchim)',
};

export const BS_MONTHS = [
  { idx: 1, en: 'Baisakh', ne: 'वैशाख', adApprox: 'Apr–May' },
  { idx: 2, en: 'Jestha', ne: 'जेठ', adApprox: 'May–Jun' },
  { idx: 3, en: 'Ashadh', ne: 'असार', adApprox: 'Jun–Jul' },
  { idx: 4, en: 'Shrawan', ne: 'साउन', adApprox: 'Jul–Aug' },
  { idx: 5, en: 'Bhadra', ne: 'भदौ', adApprox: 'Aug–Sep' },
  { idx: 6, en: 'Ashwin', ne: 'असोज', adApprox: 'Sep–Oct' },
  { idx: 7, en: 'Kartik', ne: 'कार्तिक', adApprox: 'Oct–Nov' },
  { idx: 8, en: 'Mangsir', ne: 'मंसिर', adApprox: 'Nov–Dec' },
  { idx: 9, en: 'Poush', ne: 'पुस', adApprox: 'Dec–Jan' },
  { idx: 10, en: 'Magh', ne: 'माघ', adApprox: 'Jan–Feb' },
  { idx: 11, en: 'Falgun', ne: 'फागुन', adApprox: 'Feb–Mar' },
  { idx: 12, en: 'Chaitra', ne: 'चैत', adApprox: 'Mar–Apr' },
];

/**
 * Verified 12 Amanta lunar months of Nepal Sambat (Epoch: Oct 20, 879 CE Julian).
 * Federal Cabinet mandated official inclusion alongside Bikram Sambat on Nov 13, 2023.
 */
export const NS_MONTHS = [
  { idx: 1, en: 'Kachhala', iast: 'Kachhalā', ne: 'कछला', bsOverlap: 'Kartik / Mangsir', adOverlap: 'Oct–Nov' },
  { idx: 2, en: 'Thinla', iast: 'Thinlā', ne: 'थिंला', bsOverlap: 'Mangsir / Poush', adOverlap: 'Nov–Dec' },
  { idx: 3, en: 'Pohela', iast: 'Pwanhelā', ne: 'प्वँहेला', bsOverlap: 'Poush / Magh', adOverlap: 'Dec–Jan' },
  { idx: 4, en: 'Silla', iast: 'Silā', ne: 'सिला', bsOverlap: 'Magh / Falgun', adOverlap: 'Jan–Feb' },
  { idx: 5, en: 'Chilla', iast: 'Chilā', ne: 'चिला', bsOverlap: 'Falgun / Chaitra', adOverlap: 'Feb–Mar' },
  { idx: 6, en: 'Chaula', iast: 'Chaulā', ne: 'चौला', bsOverlap: 'Chaitra / Baisakh', adOverlap: 'Mar–Apr' },
  { idx: 7, en: 'Bachhala', iast: 'Bachhalā', ne: 'बछला', bsOverlap: 'Baisakh / Jestha', adOverlap: 'Apr–May' },
  { idx: 8, en: 'Tachhala', iast: 'Tachhalā', ne: 'तछला', bsOverlap: 'Jestha / Ashadh', adOverlap: 'May–Jun' },
  { idx: 9, en: 'Dilla', iast: 'Dilā', ne: 'दिला', bsOverlap: 'Ashadh / Shrawan', adOverlap: 'Jun–Jul' },
  { idx: 10, en: 'Gunla', iast: 'Gunlā', ne: 'गुंला', bsOverlap: 'Shrawan / Bhadra', adOverlap: 'Jul–Aug' },
  { idx: 11, en: 'Yanla', iast: 'Yanlā', ne: 'ञंला', bsOverlap: 'Bhadra / Ashwin', adOverlap: 'Aug–Sep' },
  { idx: 12, en: 'Kaula', iast: 'Kaulā', ne: 'कौला', bsOverlap: 'Ashwin / Kartik', adOverlap: 'Sep–Oct' },
];

export const BS_MONTH_DAYS = {
  2075: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2076: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2077: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2078: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2079: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30],
  2081: [31, 31, 32, 31, 32, 30, 30, 30, 29, 30, 30, 30],
  2082: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
  2085: [31, 32, 31, 32, 30, 31, 30, 30, 29, 30, 30, 30],
};

/**
 * Verified Gregorian dates of Nepal Sambat New Year (Kachhala Thwa 1 / Mha Puja)
 * for accurate NS year transitions (2018–2029 CE).
 */
export const NS_NEW_YEAR_AD = {
  2018: '2018-11-08', // NS 1139
  2019: '2019-10-29', // NS 1140
  2020: '2020-11-16', // NS 1141
  2021: '2021-11-05', // NS 1142
  2022: '2022-10-26', // NS 1143
  2023: '2023-11-14', // NS 1144 (proclaimed Nov 13/14)
  2024: '2024-11-02', // NS 1145
  2025: '2025-10-22', // NS 1146
  2026: '2026-11-10', // NS 1147
  2027: '2027-10-30', // NS 1148
  2028: '2028-10-18', // NS 1149
};

const ANCHOR_AD_UTC = Date.UTC(2018, 3, 14);
const MS_PER_DAY = 86400000;

export function toDevanagariDigits(value) {
  const map = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(value).replace(/\d/g, (d) => map[Number(d)]);
}

function normalizeAdYmd(dateInput) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateInput)) {
    const [y, m, d] = dateInput.slice(0, 10).split('-').map(Number);
    return { y, m, d, iso: dateInput.slice(0, 10) };
  }
  const dt = dateInput instanceof Date ? dateInput : new Date();
  const npt = new Date(dt.getTime() + 345 * 60 * 1000);
  const y = npt.getUTCFullYear();
  const m = npt.getUTCMonth() + 1;
  const d = npt.getUTCDate();
  return {
    y,
    m,
    d,
    iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
  };
}

export function adToBs(dateInput) {
  const { y, m, d } = normalizeAdYmd(dateInput);
  const targetUtc = Date.UTC(y, m - 1, d);
  let diffDays = Math.round((targetUtc - ANCHOR_AD_UTC) / MS_PER_DAY);
  if (diffDays < 0) {
    return { year: 2075, month: 1, day: 1, monthNameEn: 'Baisakh', monthNameNe: 'वैशाख', isoBs: '2075-01-01', outOfRange: true };
  }
  for (let bsYear = 2075; bsYear <= 2085; bsYear++) {
    const months = BS_MONTH_DAYS[bsYear];
    for (let mi = 0; mi < 12; mi++) {
      if (diffDays < months[mi]) {
        const month = mi + 1;
        const day = diffDays + 1;
        const meta = BS_MONTHS[mi];
        return {
          year: bsYear,
          month,
          day,
          monthNameEn: meta.en,
          monthNameNe: meta.ne,
          isoBs: `${bsYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
          provisional: bsYear >= 2083,
        };
      }
      diffDays -= months[mi];
    }
  }
  return { year: 2085, month: 12, day: 30, monthNameEn: 'Chaitra', monthNameNe: 'चैत', isoBs: '2085-12-30', outOfRange: true };
}

export function bsToAd(bsYear, bsMonth, bsDay) {
  if (!BS_MONTH_DAYS[bsYear]) return null;
  let totalDays = 0;
  for (let y = 2075; y < bsYear; y++) totalDays += BS_MONTH_DAYS[y].reduce((a, b) => a + b, 0);
  const months = BS_MONTH_DAYS[bsYear];
  if (bsMonth < 1 || bsMonth > 12 || bsDay < 1 || bsDay > months[bsMonth - 1]) return null;
  for (let m = 0; m < bsMonth - 1; m++) totalDays += months[m];
  totalDays += bsDay - 1;
  return new Date(ANCHOR_AD_UTC + totalDays * MS_PER_DAY).toISOString().slice(0, 10);
}

/**
 * Convert Gregorian date to Nepal Sambat year & approximate lunar month.
 * Uses verified Kachhala Thwa 1 (Mha Puja) dates for 2018–2028 CE, and exact
 * Oct 20 / Nov 1 rule (AD - 880 before Kartik Shukla Pratipada; AD - 879 after) outside that table.
 */
export function adToNs(dateInput) {
  const { y, m, d, iso } = normalizeAdYmd(dateInput);
  const cutoff = NS_NEW_YEAR_AD[y] || `${y}-11-01`;
  const isPostNewYear = iso >= cutoff;
  const nsYear = isPostNewYear ? y - 879 : y - 880;
  // Approximate Amanta lunar month alignment (Oct/Nov = Kachhala idx 1 ... Sep/Oct = Kaula idx 12)
  const approxIdx = ((m + 1) % 12) + 1;
  const monthMeta = NS_MONTHS[approxIdx - 1] || NS_MONTHS[0];
  return {
    year: nsYear,
    approxMonthEn: monthMeta.en,
    approxMonthNe: monthMeta.ne,
    cutoffUsed: cutoff,
    isExactCutoff: Boolean(NS_NEW_YEAR_AD[y]),
    adIso: iso,
  };
}

export function formatDualEraDate(bs, ns, lang = state.lang) {
  if (!bs || !ns) return '';
  if (lang === 'ne') {
    return `${toDevanagariDigits(bs.day)} ${bs.monthNameNe} ${toDevanagariDigits(bs.year)} वि.सं. · ने.सं. ${toDevanagariDigits(ns.year)}`;
  }
  return `${bs.day} ${bs.monthNameEn} ${bs.year} BS · NS ${ns.year}`;
}

/* ---------- Reactive State ---------- */

export const state = {
  lang: localStorage.getItem('nlh_lang') || 'en',
  lens: localStorage.getItem('nlh_lens') || 'all',
  theme: localStorage.getItem('nlh_theme') || 'light',
  activeHub: 'overview',
};

const listeners = new Set();

export function onStateChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function updateState(patch) {
  Object.assign(state, patch);
  if (patch.lang) localStorage.setItem('nlh_lang', state.lang);
  if (patch.lens) localStorage.setItem('nlh_lens', state.lens);
  if (patch.theme) {
    localStorage.setItem('nlh_theme', state.theme);
    document.documentElement.setAttribute('data-theme', state.theme);
  }
  listeners.forEach((fn) => fn(state, patch));
}

export function t(en, ne) {
  return state.lang === 'ne' && ne ? ne : en;
}

export const AUDIENCE_LENSES = [
  { id: 'all', en: 'All Audiences', ne: 'सबै प्रयोगकर्ता' },
  { id: 'researcher', en: 'Researcher / Historian', ne: 'अनुसन्धानकर्ता / इतिहासकार' },
  { id: 'architect', en: 'Architect / Conservator', ne: 'वास्तुकार / संरक्षणविद्' },
  { id: 'community', en: 'Community / Guthi', ne: 'समुदाय / गुठी' },
  { id: 'student', en: 'Student / Educator', ne: 'विद्यार्थी / शिक्षक' },
  { id: 'policymaker', en: 'Policymaker / Palika', ne: 'नीति निर्माता / पालिका' },
];

/* ---------- Utilities ---------- */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatNumber(n, digits = 0) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  const s = Number(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return state.lang === 'ne' ? toDevanagariDigits(s) : s;
}

export function isInsideNepal(lat, lon) {
  const la = Number(lat);
  const lo = Number(lon);
  return (
    Number.isFinite(la) &&
    Number.isFinite(lo) &&
    la >= NEPAL_BBOX.south &&
    la <= NEPAL_BBOX.north &&
    lo >= NEPAL_BBOX.west &&
    lo <= NEPAL_BBOX.east
  );
}

const jsonCache = new Map();

export async function loadJson(path) {
  if (jsonCache.has(path)) return jsonCache.get(path);
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path} (HTTP ${res.status})`);
  const data = await res.json();
  jsonCache.set(path, data);
  return data;
}

export function showToast(msg) {
  let el = document.getElementById('nlh-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'nlh-toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), 2600);
}

export function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(filename, blob);
  showToast(t(`Downloaded ${filename}`, `${filename} डाउनलोड भयो`));
}

export function downloadCSV(filename, rows, columns = null) {
  if (!rows || !rows.length) {
    showToast(t('No rows to export', 'निर्यात गर्न डाटा छैन'));
    return;
  }
  const cols = columns || Object.keys(rows[0]);
  const esc = (v) => {
    const s = Array.isArray(v) ? v.join('; ') : String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
  triggerDownload(filename, new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  showToast(t(`Exported ${rows.length} rows to ${filename}`, `${filename} निर्यात भयो`));
}

function triggerDownload(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text, label = 'Copied to clipboard') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(label);
  }
}

export function generateGitHubIssueUrl(templateFile, title, bodyParams = {}) {
  const params = new URLSearchParams({ template: templateFile, title });
  for (const [k, v] of Object.entries(bodyParams)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  return `https://github.com/${REPO_SLUG}/issues/new?${params.toString()}`;
}

/* ---------- CORS-Verified Open Cultural Heritage API Clients ---------- */

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

export async function fetchWikidataNepalHeritage(limit = 40) {
  const sparql = `
SELECT ?item ?itemLabel ?typeLabel ?coord ?image WHERE {
  ?item wdt:P17 wd:Q837 .
  { ?item wdt:P1435 ?h . } UNION { ?item wdt:P31/wdt:P279* wd:Q44539 . } UNION { ?item wdt:P31/wdt:P279* wd:Q180987 . }
  ?item wdt:P625 ?coord .
  OPTIONAL { ?item wdt:P31 ?type . }
  OPTIONAL { ?item wdt:P18 ?image . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,ne". }
} LIMIT ${Number(limit) || 40}`;
  return fetchJsonWithTimeout('https://query.wikidata.org/sparql', {
    method: 'POST',
    headers: {
      Accept: 'application/sparql-results+json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: `query=${encodeURIComponent(sparql)}`,
  });
}

export async function fetchWikipediaSummary(pageTitle) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`;
  return fetchJsonWithTimeout(url);
}

export async function fetchWikimediaCommonsImages(query, limit = 8) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srsearch=${encodeURIComponent(query)}&srlimit=${limit}&format=json&origin=*`;
  return fetchJsonWithTimeout(url);
}

export async function fetchUnescoNepal() {
  const url = `https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=states_names%3D%22Nepal%22&limit=20`;
  return fetchJsonWithTimeout(url);
}

export async function fetchArticArtwork(artworkId = 130700) {
  const url = `https://api.artic.edu/api/v1/artworks/${encodeURIComponent(artworkId)}?fields=id,title,date_display,place_of_origin,medium_display,credit_line,is_on_view,gallery_title,image_id`;
  return fetchJsonWithTimeout(url);
}

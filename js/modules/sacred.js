/**
 * Dharohar Nepal · Temples, Stupas & Monasteries Hub
 *
 * Sub-tabs (via ctx.subTab):
 *   1. register (default) — every temple, monastery, stupa and shrine mapped by volunteers
 *                           (OpenStreetMap, Wikidata): map, search, filters, CSV and GeoJSON
 *   2. official           — those named in the Department of Archaeology's monument lists
 *   3. coverage           — what is mapped in each district, against the Government's monastery register
 *
 * The data is collected every week by scripts/sync_sacred_sites.py and sync_monument_lists.py.
 */

import {
  t,
  escapeHtml,
  formatDay,
  formatNumber,
  loadJson,
  loadSnapshot,
  downloadCSV,
  downloadJSON,
  PROVINCE_COLORS,
} from '../core/heritageCore.js';
import { createNepalMap } from '../core/mapEngine.js';
import {
  KINDS,
  RELIGIONS,
  readSites,
  readMonuments,
  matches,
  byRenown,
  countBy,
  toDots,
  recordUrl,
  toGeoJson,
  coverage,
} from '../core/sacredSites.js';

const PAGE = 30;
const SUBTABS = [
  { id: 'register', icon: '🗺', en: 'All mapped sites', ne: 'नक्सामा भएका सबै स्थल' },
  { id: 'official', icon: '🏛', en: 'Official monument lists', ne: 'सरकारी स्मारक सूची' },
  { id: 'coverage', icon: '📊', en: 'What is still missing', ne: 'अझै के छुटेको छ' },
];
const kindOf = (id) => KINDS.find((k) => k.id === id);
const religionOf = (id) => RELIGIONS.find((r) => r.id === id) || RELIGIONS[RELIGIONS.length - 1];
const anyDistrict = () => t('All districts', 'सबै जिल्ला');

// Kept while the page is open, so changing the language or the tab does not lose a search.
const registerFilter = { text: '', kind: '', religion: null, province: '', district: '', square: null };
const officialFilter = { text: '', kind: '', district: '' };
let dataset = null;

async function loadDataset() {
  if (dataset) return dataset;
  const [snapshot, lists, counts, localUnits, geo] = await Promise.all([
    loadSnapshot('./data/sacred/live_sacred_sites_snapshot.json'),
    loadSnapshot('./data/sacred/live_monument_lists_snapshot.json'),
    loadJson('./data/sacred/monastery_register_counts.json'),
    loadJson('./data/geo/local_units.json'),
    loadJson('./data/geo/districts.json'),
  ]);
  const districts = geo.features
    .map(({ properties }) => ({ name: properties.name, province: properties.province }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const provinceOf = Object.fromEntries(districts.map((d) => [d.name, d.province]));
  provinceOf.Nawalparasi = null;
  provinceOf.Rukum = null;
  const loaded = {
    snapshot,
    lists,
    counts,
    districts,
    sites: readSites(snapshot, localUnits).sort(byRenown),
    monuments: readMonuments(lists, provinceOf),
  };
  if (snapshot && lists) dataset = loaded;
  return loaded;
}

const badge = (kind) => `<span class="badge ${kindOf(kind).badge}">${escapeHtml(t(kindOf(kind).en, kindOf(kind).ne))}</span>`;
const link = (url, label) => `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(label)}</a>`;
const option = (value, label, selected) => `<option value="${escapeHtml(value)}"${selected ? ' selected' : ''}>${escapeHtml(label)}</option>`;

function districtOptions(districts, province, selected) {
  return (
    option('', anyDistrict(), !selected) +
    districts
      .filter((d) => !province || d.province === province)
      .map((d) => option(d.name, d.name, d.name === selected))
      .join('')
  );
}

/** Buttons to choose one kind, each with its number. */
function kindChips(counts, total, chosen) {
  return `<div class="chip-row" role="group" aria-label="${escapeHtml(t('Kind of site', 'स्थलको प्रकार'))}">
    <button type="button" class="chip${chosen ? '' : ' active'}" data-kind="" aria-pressed="${!chosen}">${escapeHtml(t('All', 'सबै'))} ${formatNumber(total)}</button>
    ${KINDS.filter((k) => counts[k.id] || k.id === chosen)
      .map(
        (k) => `<button type="button" class="chip${chosen === k.id ? ' active' : ''}" data-kind="${k.id}" aria-pressed="${chosen === k.id}">
          <span class="dot" style="background:${k.color}" aria-hidden="true"></span>${escapeHtml(t(k.enMany, k.neMany))} ${formatNumber(counts[k.id] || 0)}
        </button>`
      )
      .join('')}
  </div>`;
}

function siteName(site) {
  const [main, other] = t('en', 'ne') === 'ne' ? [site.nameNe || site.name, site.name] : [site.name || site.nameNe, site.nameNe];
  if (!main) return `<span class="text-muted">${escapeHtml(t(`Unnamed ${kindOf(site.kind).en.toLowerCase()}`, `नाम नभएको ${kindOf(site.kind).ne}`))}</span>`;
  return `<strong>${escapeHtml(main)}</strong>${other && other !== main ? `<br><span class="text-xs text-muted">${escapeHtml(other)}</span>` : ''}`;
}

/* ---------- 1. Register ---------- */

async function renderRegister(root, data) {
  const { sites, snapshot, districts } = data;
  if (!sites.length) {
    root.innerHTML = `<div class="empty-state">${escapeHtml(
      t('The register has not been saved on this device yet. Open this page once with a connection and it will then work offline.', 'यो सूची यस उपकरणमा अझै सुरक्षित भएको छैन। एक पटक इन्टरनेट भएको बेला यो पृष्ठ खोल्नुहोस्, त्यसपछि अफलाइन पनि चल्छ।')
    )}</div>`;
    return;
  }
  const filter = registerFilter;
  const religions = countBy(sites, 'religion');
  root.innerHTML = `
    <div class="card">
      <div class="filter-bar">
        <div class="field" style="flex:2 1 260px">
          <label for="sacred-q">${escapeHtml(t('Search', 'खोज्नुहोस्'))}</label>
          <input type="text" id="sacred-q" value="${escapeHtml(filter.text)}" autocomplete="off" placeholder="${escapeHtml(t('Name or municipality, in English or नेपाली', 'नाम वा पालिका, नेपाली वा English मा'))}" />
        </div>
        <div class="field">
          <label for="sacred-religion">${escapeHtml(t('Religion', 'धर्म'))}</label>
          <select id="sacred-religion">
            ${option('any', t('All religions', 'सबै धर्म'), filter.religion === null)}
            ${RELIGIONS.filter((r) => religions[r.id]).map((r) => option(r.id, `${t(r.en, r.ne)} (${formatNumber(religions[r.id])})`, filter.religion === r.id)).join('')}
          </select>
        </div>
        <div class="field">
          <label for="sacred-province">${escapeHtml(t('Province', 'प्रदेश'))}</label>
          <select id="sacred-province">
            ${option('', t('All provinces', 'सबै प्रदेश'), !filter.province)}
            ${Object.keys(PROVINCE_COLORS).filter((p) => districts.some((d) => d.province === p)).map((p) => option(p, p, p === filter.province)).join('')}
          </select>
        </div>
        <div class="field">
          <label for="sacred-district">${escapeHtml(t('District', 'जिल्ला'))}</label>
          <select id="sacred-district">${districtOptions(districts, filter.province, filter.district)}</select>
        </div>
      </div>
      <div id="sacred-chips"></div>
      <div id="sacred-map" class="mt-1"></div>
      <p class="text-xs text-muted mt-1">${escapeHtml(
        t(
          'Choose a district to zoom in, then a mark to see what is there. Each mark is a square of about 1 km, larger where there are more sites. Positions are rounded because this project does not publish the exact place of unguarded shrines.',
          'जिल्ला छानेर नजिक जानुहोस्, अनि बिन्दु छानेर त्यहाँका स्थल हेर्नुहोस्। हरेक बिन्दु करिब १ कि.मि.को वर्ग हो, धेरै स्थल भए ठूलो। यस परियोजनाले असुरक्षित देवस्थलको ठ्याक्कै स्थान प्रकाशन गर्दैन, त्यसैले स्थान अनुमानित छ।'
        )
      )}</p>
      <div id="sacred-results"></div>
    </div>
    <details class="card mt-1">
      <summary><strong>${escapeHtml(t('Where this comes from, and what to be careful about', 'यो कहाँबाट आयो, र केमा ध्यान दिने'))}</strong></summary>
      <ul class="text-sm mt-1">
        <li>${escapeHtml(t('Volunteers entered these sites in OpenStreetMap, and a few in Wikidata. This project collects them every week.', 'यी स्थल स्वयंसेवकहरूले ओपनस्ट्रिटम्यापमा र केही विकिडाटामा राखेका हुन्। यस परियोजनाले हरेक हप्ता संकलन गर्छ।'))}</li>
        <li>${escapeHtml(
          t(
            'On 25 December 2026 the name and map tags of every record were read one by one, and those that were plainly wrong were corrected, joined or left out. Nobody visited the places, and records added since then have not been read.',
            '२०२६ डिसेम्बर २५ मा हरेक अभिलेखको नाम र नक्साको विवरण एक-एक गरी पढियो, र प्रस्टै गलत भएकालाई सच्याइयो, जोडियो वा हटाइयो। ती ठाउँमा कोही पुगेको होइन, र त्यसपछि थपिएका अभिलेख पढिएका छैनन्।'
          )
        )}</li>
        <li>${escapeHtml(t('The kind is read from the map tags and the name. A Hindu place of worship whose name says nothing else is counted as a temple.', 'प्रकार नक्साको विवरण र नामबाट लिइएको हो। नामले अरू केही नभनेको हिन्दू पूजास्थललाई मन्दिर गनिएको छ।'))}</li>
        <li>${escapeHtml(
          t(
            `${formatNumber(sites.filter((s) => s.religionFromName).length)} records say nothing about religion, or contradict the name. For these it was read from the name, or from the kind: a stupa is Buddhist.`,
            `${formatNumber(sites.filter((s) => s.religionFromName).length)} स्थलमा धर्म उल्लेख थिएन वा नामसँग मिल्दैनथ्यो। तिनमा नाम वा प्रकारबाट लिइयो: स्तूप बौद्ध हो।`
          )
        )}</li>
        <li>${escapeHtml(t('A few places may still appear twice, where two people mapped them under different names. Places of other faiths are not part of this register.', 'दुई जनाले फरक नामले राखेका केही स्थल अझै दुई पटक देखिन सक्छन्। अन्य धर्मका पूजास्थल यस सूचीमा छैनन्।'))}</li>
      </ul>
    </details>
  `;

  const $ = (id) => root.querySelector(`#sacred-${id}`);
  const chips = $('chips');
  const results = $('results');
  let shown = PAGE;
  let found = [];

  const map = await createNepalMap($('map'), {
    colorByDistrict: () => 'var(--bg-subtle)',
    maxZoom: 16,
    showProvinceLabels: false,
    selectedDistrict: filter.district || null,
    districtTooltip: (p) => {
      const here = found.filter((s) => s.district === p.name);
      const counts = countBy(here, 'kind');
      return `<strong>${escapeHtml(p.name)}</strong> · ${formatNumber(here.length)}<br>${KINDS.filter((k) => counts[k.id])
        .map((k) => `${escapeHtml(t(k.enMany, k.neMany))}: ${formatNumber(counts[k.id])}`)
        .join('<br>')}`;
    },
    onDistrictClick: (p) => {
      Object.assign(filter, { district: p.name, province: '', square: null });
      $('province').value = '';
      $('district').innerHTML = districtOptions(districts, '', p.name);
      refresh(true);
    },
    onDotClick: ([, , lon, lat]) => {
      filter.square = [lon, lat];
      refresh();
      results.scrollIntoView({ block: 'start', behavior: 'smooth' });
    },
  });

  function drawList() {
    const square = filter.square;
    results.innerHTML = `
      <div class="flex-between mt-1 mb-1">
        <p class="text-sm" role="status" style="margin:0"><strong>${formatNumber(found.length)}</strong> ${escapeHtml(t(found.length === 1 ? 'site' : 'sites, those in Wikidata first', 'स्थल, विकिडाटामा भएका पहिले'))}${filter.district ? ` · ${escapeHtml(filter.district)}` : ''}${
          square ? ` · ${escapeHtml(t('in the square you chose', 'तपाईंले छानेको वर्गमा'))} <button type="button" class="btn btn-sm" id="sacred-all-squares">✕ ${escapeHtml(t('Show the whole district', 'पूरै जिल्ला हेर्नुहोस्'))}</button>` : ''
        }</p>
        <div class="flex-row">
          <button type="button" class="btn btn-sm" id="sacred-reset">↺ ${escapeHtml(t('Clear filters', 'छनोट हटाउनुहोस्'))}</button>
          <button type="button" class="btn btn-sm" id="sacred-csv">⬇ CSV</button>
          <button type="button" class="btn btn-sm" id="sacred-geojson">⬇ GeoJSON</button>
        </div>
      </div>
      ${
        found.length
          ? `<div class="data-table-wrap"><table class="data-table">
              <thead><tr>
                <th>${escapeHtml(t('Site', 'स्थल'))}</th>
                <th>${escapeHtml(t('Kind', 'प्रकार'))}</th>
                <th>${escapeHtml(t('Religion', 'धर्म'))}</th>
                <th>${escapeHtml(t('Municipality, district', 'पालिका, जिल्ला'))}</th>
                <th>${escapeHtml(t('Record', 'अभिलेख'))}</th>
              </tr></thead>
              <tbody>${found
                .slice(0, shown)
                .map(
                  (s) => `<tr>
                    <td>${siteName(s)}</td>
                    <td>${badge(s.kind)}</td>
                    <td>${escapeHtml(t(religionOf(s.religion).en, religionOf(s.religion).ne))}</td>
                    <td>${escapeHtml(s.palika)}, ${escapeHtml(s.district)}</td>
                    <td class="text-xs">${[
                      link(recordUrl(s), s.id.startsWith('Q') ? 'Wikidata' : 'OpenStreetMap'),
                      s.wikidata && s.wikidata !== s.id ? link(`https://www.wikidata.org/wiki/${s.wikidata}`, 'Wikidata') : '',
                    ].filter(Boolean).join(' · ')}</td>
                  </tr>`
                )
                .join('')}</tbody>
            </table></div>`
          : `<div class="empty-state">${escapeHtml(t('Nothing found. The site may not be mapped yet: see “What is still missing”.', 'केही भेटिएन। त्यो स्थल अझै नक्सामा नभएको हुन सक्छ: “अझै के छुटेको छ” हेर्नुहोस्।'))}</div>`
      }
      ${found.length > shown ? `<button type="button" class="btn btn-sm mt-1" id="sacred-more">${escapeHtml(t(`Show ${formatNumber(Math.min(200, found.length - shown))} more`, `थप ${formatNumber(Math.min(200, found.length - shown))} हेर्नुहोस्`))}</button>` : ''}
      <p class="text-xs text-muted mt-1" style="margin-bottom:0">
        © ${link('https://www.openstreetmap.org/copyright', 'OpenStreetMap contributors')}, ODbL 1.0 · ${link('https://www.wikidata.org/', 'Wikidata')}, CC0 ·
        ${escapeHtml(t('collected', 'संकलन'))} ${escapeHtml(formatDay(snapshot.metadata.synced_at_utc))}
      </p>
    `;
    results.querySelector('#sacred-more')?.addEventListener('click', () => {
      shown += 200;
      drawList();
    });
    results.querySelector('#sacred-all-squares')?.addEventListener('click', () => {
      filter.square = null;
      refresh();
    });
    results.querySelector('#sacred-reset').addEventListener('click', () => {
      Object.assign(filter, { text: '', kind: '', religion: null, province: '', district: '', square: null });
      $('q').value = '';
      $('religion').value = 'any';
      $('province').value = '';
      $('district').innerHTML = districtOptions(districts, '', '');
      refresh(true);
    });
    results.querySelector('#sacred-csv').addEventListener('click', () =>
      downloadCSV(
        'nepal_temples_stupas_monasteries.csv',
        found.map((s) => ({ ...s, name_ne: s.nameNe, local_level: s.palika, lat_about: s.lat, lon_about: s.lon, record: recordUrl(s), licence: s.id.startsWith('Q') ? 'Wikidata, CC0' : '© OpenStreetMap contributors, ODbL 1.0' })),
        ['id', 'name', 'name_ne', 'kind', 'religion', 'local_level', 'district', 'province', 'lat_about', 'lon_about', 'wikidata', 'record', 'licence']
      )
    );
    results.querySelector('#sacred-geojson').addEventListener('click', () => downloadJSON('nepal_temples_stupas_monasteries.geojson', toGeoJson(found, snapshot.metadata)));
  }

  function refresh(moveMap = false) {
    shown = PAGE;
    const beforeKind = sites.filter((s) => matches(s, { ...filter, kind: '' }));
    found = filter.kind ? beforeKind.filter((s) => s.kind === filter.kind) : beforeKind;
    chips.innerHTML = kindChips(countBy(beforeKind, 'kind'), beforeKind.length, filter.kind);
    // The map keeps showing the district when one square is chosen from it.
    const onMap = filter.square ? sites.filter((s) => matches(s, { ...filter, square: null })) : found;
    map.update({ dots: toDots(onMap, (kind) => kindOf(kind).color), selectedDistrict: filter.district || null });
    if (moveMap) map.focusDistrict(filter.district || null);
    drawList();
  }

  chips.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-kind]');
    if (!chip) return;
    filter.kind = chip.dataset.kind;
    refresh();
    chips.querySelector(`[data-kind="${filter.kind}"]`)?.focus({ preventScroll: true });
  });
  let typing = null;
  $('q').addEventListener('input', (e) => {
    clearTimeout(typing);
    typing = setTimeout(() => {
      filter.text = e.target.value;
      filter.square = null;
      if (root.isConnected) refresh();
    }, 180);
  });
  $('religion').addEventListener('change', (e) => {
    filter.religion = e.target.value === 'any' ? null : e.target.value;
    refresh();
  });
  $('province').addEventListener('change', (e) => {
    Object.assign(filter, { province: e.target.value, district: '', square: null });
    $('district').innerHTML = districtOptions(districts, filter.province, '');
    refresh(true);
  });
  $('district').addEventListener('change', (e) => {
    Object.assign(filter, { district: e.target.value, square: null });
    refresh(true);
  });
  refresh(true);
}

/* ---------- 2. Official lists ---------- */

function renderOfficial(root, data) {
  const { monuments, lists, districts } = data;
  if (!monuments.length) {
    root.innerHTML = `<div class="empty-state">${escapeHtml(t('These lists have not been collected yet.', 'यी सूची अझै संकलन भएका छैनन्।'))}</div>`;
    return;
  }
  const filter = officialFilter;
  root.innerHTML = `
    <div class="card">
      <div class="callout" style="margin-top:0">${escapeHtml(
        t(
          `The Department of Archaeology keeps district lists of protected monuments. Contributors to Wikipedia typed them up: ${formatNumber(lists.metadata.entries_read)} entries on ${formatNumber(lists.metadata.pages_read)} pages. The ${formatNumber(monuments.length)} here are those whose name says temple, monastery, stupa, math or than. Many are also on the map, so do not add the two numbers together.`,
          `पुरातत्त्व विभागले संरक्षित स्मारकको जिल्लागत सूची राख्छ। विकिपिडियाका योगदानकर्ताले ती टाइप गरेका छन्: ${formatNumber(lists.metadata.pages_read)} पृष्ठमा ${formatNumber(lists.metadata.entries_read)} प्रविष्टि। यहाँका ${formatNumber(monuments.length)} तिनै हुन् जसको नाममा मन्दिर, गुम्बा, स्तूप, मठ वा थान लेखिएको छ। धेरै त नक्सामा पनि छन्, त्यसैले दुई सङ्ख्या नजोड्नुहोस्।`
        )
      )}</div>
      <div class="filter-bar">
        <div class="field" style="flex:2 1 260px">
          <label for="official-q">${escapeHtml(t('Search', 'खोज्नुहोस्'))}</label>
          <input type="text" id="official-q" value="${escapeHtml(filter.text)}" autocomplete="off" placeholder="${escapeHtml(t('Name, place or list number', 'नाम, ठाउँ वा सूची नम्बर'))}" />
        </div>
        <div class="field">
          <label for="official-district">${escapeHtml(t('District', 'जिल्ला'))}</label>
          <select id="official-district">${districtOptions(districts, '', filter.district)}</select>
        </div>
      </div>
      <div id="official-chips"></div>
      <div id="official-results"></div>
    </div>
  `;
  const chips = root.querySelector('#official-chips');
  const results = root.querySelector('#official-results');
  let shown = PAGE;

  function refresh() {
    const beforeKind = monuments.filter((m) => matches(m, { ...filter, kind: '' }));
    const found = filter.kind ? beforeKind.filter((m) => m.kind === filter.kind) : beforeKind;
    chips.innerHTML = kindChips(countBy(beforeKind, 'kind'), beforeKind.length, filter.kind);
    const listUrl = (m) => `https://en.wikipedia.org/wiki/${encodeURIComponent(`List of monuments in ${m.page}`.replaceAll(' ', '_'))}`;
    results.innerHTML = `
      <div class="flex-between mt-1 mb-1">
        <p class="text-sm" role="status" style="margin:0"><strong>${formatNumber(found.length)}</strong> ${escapeHtml(t('listed monuments', 'सूचीकृत स्मारक'))}</p>
        <button type="button" class="btn btn-sm" id="official-csv">⬇ CSV</button>
      </div>
      ${
        found.length
          ? `<div class="data-table-wrap"><table class="data-table">
              <thead><tr>
                <th>${escapeHtml(t('Monument', 'स्मारक'))}</th>
                <th>${escapeHtml(t('Kind', 'प्रकार'))}</th>
                <th>${escapeHtml(t('Place', 'ठाउँ'))}</th>
                <th>${escapeHtml(t('List number', 'सूची नम्बर'))}</th>
              </tr></thead>
              <tbody>${found
                .slice(0, shown)
                .map(
                  (m) => `<tr>
                    <td><strong>${m.article ? link(`https://en.wikipedia.org/wiki/${encodeURIComponent(m.article.replaceAll(' ', '_'))}`, m.name) : escapeHtml(m.name)}</strong></td>
                    <td>${badge(m.kind)}</td>
                    <td>${escapeHtml([m.place, m.district].filter(Boolean).join(', '))}</td>
                    <td class="text-xs">${link(listUrl(m), m.number)}</td>
                  </tr>`
                )
                .join('')}</tbody>
            </table></div>`
          : `<div class="empty-state">${escapeHtml(t('Nothing found.', 'केही भेटिएन।'))}</div>`
      }
      ${found.length > shown ? `<button type="button" class="btn btn-sm mt-1" id="official-more">${escapeHtml(t(`Show all ${formatNumber(found.length)}`, `सबै ${formatNumber(found.length)} हेर्नुहोस्`))}</button>` : ''}
      <p class="text-xs text-muted mt-1" style="margin-bottom:0">
        ${escapeHtml(t('Department of Archaeology, as typed up on', 'पुरातत्त्व विभाग, टाइप गरिएको'))} ${link(lists.metadata.source_url, 'English Wikipedia')}, CC BY-SA 4.0 ·
        ${escapeHtml(t('collected', 'संकलन'))} ${escapeHtml(formatDay(lists.metadata.synced_at_utc))} ·
        ${escapeHtml(t('Statues, inscriptions, rest houses, wells and palaces are left out.', 'मूर्ति, शिलालेख, पाटी, इनार र दरबार समावेश छैनन्।'))}
      </p>
    `;
    results.querySelector('#official-more')?.addEventListener('click', () => {
      shown = Infinity;
      refresh();
    });
    results.querySelector('#official-csv').addEventListener('click', () =>
      downloadCSV('nepal_listed_monuments_sacred.csv', found, ['number', 'name', 'kind', 'religion', 'place', 'district', 'page', 'article'])
    );
  }
  chips.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-kind]');
    if (!chip) return;
    filter.kind = chip.dataset.kind;
    shown = PAGE;
    refresh();
    chips.querySelector(`[data-kind="${filter.kind}"]`)?.focus({ preventScroll: true });
  });
  root.querySelector('#official-q').addEventListener('input', (e) => {
    filter.text = e.target.value;
    shown = PAGE;
    refresh();
  });
  root.querySelector('#official-district').addEventListener('change', (e) => {
    filter.district = e.target.value;
    shown = PAGE;
    refresh();
  });
  refresh();
}

/* ---------- 3. Coverage ---------- */

function renderCoverage(root, data, navigate) {
  const { sites, monuments, counts, districts } = data;
  const rows = coverage(sites, monuments, counts.registered, districts);
  const gap = (r) => r.registered - r.monastery;
  const mapped = sites.filter((s) => s.kind === 'monastery').length;
  const total = counts.metadata.total_registered;
  const widest = [...rows].sort((a, b) => gap(b) - gap(a))[0];
  const emptiest = [...rows].sort((a, b) => a.total - b.total).slice(0, 5);
  const SORTS = {
    gap: { en: 'Most monasteries missing', ne: 'धेरै गुम्बा छुटेका', by: (a, b) => gap(b) - gap(a) },
    few: { en: 'Fewest sites mapped', ne: 'सबैभन्दा कम स्थल', by: (a, b) => a.total - b.total },
    many: { en: 'Most sites mapped', ne: 'सबैभन्दा धेरै स्थल', by: (a, b) => b.total - a.total },
    name: { en: 'District name', ne: 'जिल्लाको नाम', by: (a, b) => a.district.localeCompare(b.district) },
  };
  root.innerHTML = `
    <div class="card">
      <h2 class="card-title">${escapeHtml(t('This is not every temple in Nepal', 'यी नेपालका सबै मन्दिर होइनन्'))}</h2>
      <p class="mt-1">${escapeHtml(
        t(
          `No complete list exists. The best yardstick is for monasteries: the Government has registered ${formatNumber(total)}, and volunteers have mapped ${formatNumber(mapped)}. The widest gap is in ${widest.district}, with ${formatNumber(widest.registered)} registered and ${formatNumber(widest.monastery)} mapped.`,
          `पूर्ण सूची कतै छैन। गुम्बाको हकमा तुलना गर्न सकिन्छ: सरकारले ${formatNumber(total)} दर्ता गरेको छ, स्वयंसेवकले नक्सामा ${formatNumber(mapped)} राखेका छन्। सबैभन्दा ठूलो अन्तर ${widest.district} मा छ: दर्ता ${formatNumber(widest.registered)}, नक्सामा ${formatNumber(widest.monastery)}।`
        )
      )}</p>
      <p>${escapeHtml(
        t(
          `A low number means few people have mapped the district, not that it has few temples. The fewest sites are in ${emptiest.map((r) => `${r.district} (${r.total})`).join(', ')}.`,
          `कम सङ्ख्याको अर्थ त्यहाँ मन्दिर कम छन् भन्ने होइन, नक्सा बनाउने मानिस कम भएका हुन्। सबैभन्दा कम: ${emptiest.map((r) => `${r.district} (${formatNumber(r.total)})`).join(', ')}।`
        )
      )}</p>
      <div class="callout ecology">
        <strong>${escapeHtml(t('Add what is missing', 'छुटेको थप्नुहोस्'))}</strong><br>
        ${escapeHtml(
          t(
            'Anyone can add a temple, stupa or gumba to OpenStreetMap: sign in, choose Edit, add a point, pick “Place of Worship”, then give its religion and its name in Nepali and English. It appears here after the next weekly update. For an isolated shrine with old images, ask its guardians first: do not map it, or its images, without their agreement.',
            'जो कोहीले ओपनस्ट्रिटम्यापमा मन्दिर, स्तूप वा गुम्बा थप्न सक्छन्: साइन इन गर्नुहोस्, Edit छान्नुहोस्, बिन्दु राख्नुहोस्, “Place of Worship” छान्नुहोस्, अनि धर्म र नेपाली तथा अंग्रेजी नाम दिनुहोस्। अर्को साप्ताहिक अद्यावधिकपछि यहाँ देखिन्छ। पुराना मूर्ति भएको एकान्त देवस्थल भए पहिले त्यहाँका संरक्षकसँग सोध्नुहोस्: उहाँहरूको सहमति बिना नक्सामा नराख्नुहोस्।'
          )
        )}
        <div class="flex-row mt-1">
          <a class="btn btn-sm" href="https://www.openstreetmap.org/" target="_blank" rel="noopener">OpenStreetMap ↗</a>
          <a class="btn btn-sm" href="#archives/register">${escapeHtml(t('Or record it here, with a rounded position', 'वा यहीँ दर्ता गर्नुहोस्, अनुमानित स्थानसहित'))}</a>
          <a class="btn btn-sm" href="${escapeHtml(counts.metadata.source_url)}" target="_blank" rel="noopener">${escapeHtml(t('Government monastery register ↗', 'सरकारी गुम्बा दर्ता सूची ↗'))}</a>
        </div>
      </div>
      <div class="filter-bar"><div class="field" style="max-width:320px">
        <label for="coverage-sort">${escapeHtml(t('Order', 'क्रम'))}</label>
        <select id="coverage-sort">${Object.entries(SORTS).map(([id, s]) => option(id, t(s.en, s.ne), id === 'gap')).join('')}</select>
      </div></div>
      <div class="data-table-wrap"><table class="data-table">
        <thead><tr>
          <th>${escapeHtml(t('District', 'जिल्ला'))}</th>
          <th>${escapeHtml(t('All sites mapped', 'नक्सामा सबै स्थल'))}</th>
          <th>${escapeHtml(t('Temples mapped', 'नक्सामा मन्दिर'))}</th>
          <th>${escapeHtml(t('Monasteries mapped', 'नक्सामा गुम्बा'))}</th>
          <th>${escapeHtml(t('Monasteries registered', 'दर्ता भएका गुम्बा'))}</th>
          <th>${escapeHtml(t('On official lists', 'सरकारी सूचीमा'))}</th>
        </tr></thead>
        <tbody id="coverage-rows"></tbody>
      </table></div>
      <p class="text-xs text-muted mt-1" style="margin-bottom:0">
        ${escapeHtml(t('Registered monasteries:', 'दर्ता भएका गुम्बा:'))} ${link(counts.metadata.source_url, t('Buddhist Philosophy Promotion and Monastery Development Committee', 'बौद्ध दर्शन प्रवर्द्धन तथा गुम्बा विकास समिति'))},
        ${escapeHtml(formatDay(`${counts.metadata.collected}T06:00:00Z`))}.
        ${escapeHtml(
          t(
            `${counts.metadata.without_district} of the ${formatNumber(total)} have no district. Monasteries that never registered are not counted, and some mapped ones may not be on the register. The official lists use the old Nawalparasi and Rukum districts, so those entries are not in this table.`,
            `${formatNumber(total)} मध्ये ${formatNumber(counts.metadata.without_district)} मा जिल्ला उल्लेख छैन। कहिल्यै दर्ता नभएका गुम्बा गनिएका छैनन्, र नक्सामा भएका केही दर्तामा नहुन सक्छन्। सरकारी सूचीमा नवलपरासी र रुकुम पुरानै जिल्ला भएकाले ती यस तालिकामा छैनन्।`
          )
        )}
      </p>
    </div>
  `;
  const body = root.querySelector('#coverage-rows');
  const draw = (sort) => {
    body.innerHTML = [...rows]
      .sort((a, b) => SORTS[sort].by(a, b) || a.district.localeCompare(b.district))
      .map(
        (r) => `<tr>
          <td><button type="button" class="link-btn" data-district="${escapeHtml(r.district)}">${escapeHtml(r.district)}</button></td>
          <td>${formatNumber(r.total)}</td>
          <td>${formatNumber(r.temple)}</td>
          <td>${formatNumber(r.monastery)}</td>
          <td>${formatNumber(r.registered)}</td>
          <td>${formatNumber(r.listed)}</td>
        </tr>`
      )
      .join('');
  };
  root.querySelector('#coverage-sort').addEventListener('change', (e) => draw(e.target.value));
  body.addEventListener('click', (e) => {
    const chosen = e.target.closest('[data-district]');
    if (!chosen) return;
    Object.assign(registerFilter, { text: '', kind: '', religion: null, province: '', district: chosen.dataset.district, square: null });
    navigate('sacred', 'register');
  });
  draw('gap');
}

/* ---------- Hub ---------- */

export async function renderSacredHub(container, ctx = {}) {
  const active = SUBTABS.some((s) => s.id === ctx.subTab) ? ctx.subTab : 'register';
  const data = await loadDataset();
  const total = data.sites.length;
  container.innerHTML = `
    <section class="hero-banner" style="padding:1.35rem 1.65rem">
      <div class="hero-eyebrow"><span aria-hidden="true">🛕</span><span>${escapeHtml(t('All 77 districts · updated every week', '७७ वटै जिल्ला · हरेक हप्ता अद्यावधिक'))}</span></div>
      <h1>${escapeHtml(t('Temples, Stupas & Monasteries of Nepal', 'नेपालका मन्दिर, स्तूप र गुम्बा'))}</h1>
      <p>${escapeHtml(
        total
          ? t(
              `${formatNumber(total)} temples, monasteries, stupas and shrines that volunteers have put on the open map of Nepal, from the great pilgrimage places to village thans. It grows every week, and it is not complete.`,
              `महान् तीर्थस्थलदेखि गाउँका थानसम्म, स्वयंसेवकहरूले नेपालको खुला नक्सामा राखेका ${formatNumber(total)} मन्दिर, गुम्बा, स्तूप र देवस्थल। हरेक हप्ता बढ्दै छ, तर पूर्ण छैन।`
            )
          : t('The register of temples, monasteries and stupas that volunteers have mapped.', 'स्वयंसेवकहरूले नक्सामा राखेका मन्दिर, गुम्बा र स्तूपको सूची।')
      )}</p>
    </section>
    <nav class="subnav" aria-label="${escapeHtml(t('Temples, stupas and monasteries: sections', 'मन्दिर, स्तूप र गुम्बा: खण्ड'))}">
      ${SUBTABS.map((s) => `<button type="button" class="subnav-btn${s.id === active ? ' active' : ''}" data-sub="${s.id}"${s.id === active ? ' aria-current="page"' : ''}><span aria-hidden="true">${s.icon}</span> ${escapeHtml(t(s.en, s.ne))}</button>`).join('')}
    </nav>
    <div id="sacred-root"></div>
  `;
  container.querySelectorAll('[data-sub]').forEach((btn) => btn.addEventListener('click', () => ctx.navigate('sacred', btn.dataset.sub)));
  const root = container.querySelector('#sacred-root');
  if (active === 'official') renderOfficial(root, data);
  else if (active === 'coverage') renderCoverage(root, data, ctx.navigate);
  else await renderRegister(root, data);
}

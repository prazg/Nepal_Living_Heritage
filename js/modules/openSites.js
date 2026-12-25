/**
 * Dharohar Nepal · Open Sites Register
 *
 * Shows the weekly snapshots collected by GitHub Actions: heritage sites in Wikidata,
 * hitis and historic sites in OpenStreetMap, and UNESCO's own list for Nepal. Any of the
 * three can be missing (a source was down, or this copy of the site has not synced yet).
 */

import { t, escapeHtml, formatDay, formatNumber, loadSnapshot, downloadCSV } from '../core/heritageCore.js';

const PAGE = 25;
const OSM_KINDS = {
  hiti: { en: 'Hiti or dhara', ne: 'हिति वा धारा' },
  heritage: { en: 'Listed heritage', ne: 'सूचीकृत सम्पदा' },
  historic: { en: 'Historic site', ne: 'ऐतिहासिक स्थल' },
};

/** Snapshot links go straight into the page, so accept only plain web addresses. */
function webLink(url) {
  return /^https?:\/\//.test(url || '') ? url.replace(/^http:/, 'https:') : null;
}

function toRows(wikidata, osm) {
  const rows = (wikidata?.records || []).map((r) => ({
    name: r.label,
    nameNe: r.label_ne,
    kind: r.types.slice(0, 2).join(', '),
    kindNe: r.types.slice(0, 2).join(', '),
    district: r.district,
    province: r.province,
    lat: r.lat,
    lon: r.lon,
    source: 'Wikidata',
    url: `https://www.wikidata.org/wiki/${r.qid}`,
    article: webLink(r.article),
    photo: webLink(r.image),
  }));
  const known = new Set((wikidata?.records || []).map((r) => r.qid));
  for (const r of osm?.features || []) {
    if (known.has(r.wikidata)) continue; // the same site is already listed from Wikidata
    const kind = OSM_KINDS[r.category] || OSM_KINDS.historic;
    rows.push({
      name: r.name,
      nameNe: r.name_ne,
      kind: kind.en,
      kindNe: kind.ne,
      district: r.district,
      province: r.province,
      lat: r.lat,
      lon: r.lon,
      source: 'OpenStreetMap',
      url: `https://www.openstreetmap.org/${r.osm_id}`,
      article: null,
      photo: null,
    });
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export async function renderOpenSites(container) {
  const [wikidata, osm, unesco] = await Promise.all([
    loadSnapshot('./data/archives/live_wikidata_snapshot.json'),
    loadSnapshot('./data/architecture/live_osm_hiti_snapshot.json'),
    loadSnapshot('./data/architecture/live_unesco_snapshot.json'),
  ]);
  const rows = toRows(wikidata, osm);
  if (!rows.length && !unesco) {
    container.innerHTML = '';
    return;
  }

  const dates = [
    ['Wikidata', wikidata],
    ['OpenStreetMap', osm],
    ['UNESCO', unesco],
  ].map(([name, snap]) => {
    const when = snap ? formatDay(snap.metadata.synced_at_utc) : t('not collected yet', 'संकलन भएको छैन');
    return `<span class="badge ${snap ? 'badge-malachite' : 'badge-gold'}">${escapeHtml(name)} · ${escapeHtml(when)}</span>`;
  });
  const properties = unesco?.properties || [];
  const inDanger = properties.filter((p) => p.in_danger).map((p) => p.name);
  const unescoLine = properties.length
    ? t(
        `UNESCO lists ${properties.length} World Heritage properties in Nepal, ${inDanger.length ? `with these on the danger list: ${inDanger.join(', ')}` : 'none of them on the danger list'}.`,
        `युनेस्कोको सूचीमा नेपालका ${formatNumber(properties.length)} विश्व सम्पदा छन्, ${inDanger.length ? `खतराको सूचीमा: ${inDanger.join(', ')}` : 'कुनै पनि खतराको सूचीमा छैन'}।`
      )
    : '';

  container.innerHTML = `
    <div class="card mt-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('Open Sites Register', 'खुला सम्पदा स्थल सूची'))}</h2>
          <p class="card-subtitle">${escapeHtml(
            t(
              'Heritage sites in Nepal recorded by volunteers in open databases, collected every week. Not checked one by one by this project. Temples, stupas and monasteries have a page of their own, and positions of historic places are rounded.',
              'खुला डाटाबेसमा स्वयंसेवकहरूले राखेका नेपालका सम्पदा स्थल, हरेक हप्ता संकलित। यस परियोजनाले एक-एक गरी जाँचेको होइन। मन्दिर, स्तूप र गुम्बाको छुट्टै पृष्ठ छ, र ऐतिहासिक स्थलको स्थान अनुमानित छ।'
            )
          )}</p>
        </div>
        <button type="button" class="btn btn-sm" id="open-sites-csv">⬇ CSV</button>
      </div>
      <div class="flex-row mb-1">${dates.join(' ')}</div>
      ${unescoLine ? `<p class="text-sm">${escapeHtml(unescoLine)}</p>` : ''}
      <div class="filter-bar">
        <div class="field">
          <label for="open-sites-q">${escapeHtml(t('Search', 'खोज्नुहोस्'))}</label>
          <input type="text" id="open-sites-q" placeholder="${escapeHtml(t('Name, type or district', 'नाम, प्रकार वा जिल्ला'))}" />
        </div>
        <div class="field">
          <label for="open-sites-prov">${escapeHtml(t('Province', 'प्रदेश'))}</label>
          <select id="open-sites-prov">
            <option value="">${escapeHtml(t('All provinces', 'सबै प्रदेश'))}</option>
            ${[...new Set(rows.map((r) => r.province))].sort().map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div id="open-sites-results"></div>
    </div>
  `;

  const search = container.querySelector('#open-sites-q');
  const province = container.querySelector('#open-sites-prov');
  const results = container.querySelector('#open-sites-results');
  let shown = PAGE;

  const matching = () => {
    const q = search.value.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!province.value || r.province === province.value) &&
        (!q || [r.name, r.nameNe, r.kind, r.kindNe, r.district].some((v) => (v || '').toLowerCase().includes(q)))
    );
  };

  function draw() {
    const found = matching();
    results.innerHTML = `
      <p class="text-xs text-muted" role="status">${escapeHtml(t(`${found.length} sites`, `${formatNumber(found.length)} स्थल`))}</p>
      ${
        found.length
          ? `<div class="data-table-wrap"><table class="data-table">
              <thead><tr>
                <th>${escapeHtml(t('Site', 'स्थल'))}</th>
                <th>${escapeHtml(t('Type', 'प्रकार'))}</th>
                <th>${escapeHtml(t('District', 'जिल्ला'))}</th>
                <th>${escapeHtml(t('Read more', 'थप विवरण'))}</th>
              </tr></thead>
              <tbody>${found
                .slice(0, shown)
                .map(
                  (r) => `<tr>
                    <td><strong>${escapeHtml(t(r.name, r.nameNe || r.name))}</strong></td>
                    <td>${escapeHtml(t(r.kind, r.kindNe) || '—')}</td>
                    <td>${escapeHtml(r.district)}</td>
                    <td class="text-xs">${[
                      [r.url, r.source],
                      [r.article, 'Wikipedia'],
                      [r.photo, t('Photo', 'तस्बिर')],
                    ]
                      .filter(([url]) => url)
                      .map(([url, label]) => `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(label)}</a>`)
                      .join(' · ')}</td>
                  </tr>`
                )
                .join('')}</tbody>
            </table></div>`
          : ''
      }
      ${found.length > shown ? `<button type="button" class="btn btn-sm mt-1" id="open-sites-more">${escapeHtml(t(`Show all ${found.length}`, `सबै ${formatNumber(found.length)} हेर्नुहोस्`))}</button>` : ''}
      <p class="text-xs text-muted mt-1" style="margin-bottom:0">${escapeHtml(t('Wikidata: CC0. OpenStreetMap: © OpenStreetMap contributors, ODbL.', 'विकिडाटा: CC0। ओपनस्ट्रिटम्याप: © OpenStreetMap योगदानकर्ता, ODbL।'))}</p>
    `;
    results.querySelector('#open-sites-more')?.addEventListener('click', () => {
      shown = Infinity;
      draw();
    });
  }

  const restart = () => {
    shown = PAGE;
    draw();
  };
  search.addEventListener('input', restart);
  province.addEventListener('change', restart);
  container.querySelector('#open-sites-csv').addEventListener('click', () =>
    downloadCSV('dharohar_open_sites.csv', matching(), ['name', 'nameNe', 'kind', 'district', 'province', 'lat', 'lon', 'source', 'url', 'article', 'photo'])
  );
  draw();
}

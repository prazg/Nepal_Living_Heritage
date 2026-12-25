/**
 * Dharohar Nepal · Sacred sites: reading the registers, searching them and counting them
 *
 * No page code here, so the tests can run it. The page is js/modules/sacred.js.
 */

export const KINDS = [
  { id: 'temple', color: 'var(--terracotta)', badge: 'badge-terracotta', en: 'Temple', ne: 'मन्दिर', enMany: 'Temples', neMany: 'मन्दिर' },
  { id: 'monastery', color: 'var(--lapis)', badge: 'badge-lapis', en: 'Monastery or vihara', ne: 'गुम्बा वा विहार', enMany: 'Monasteries & viharas', neMany: 'गुम्बा र विहार' },
  { id: 'stupa', color: 'var(--gold)', badge: 'badge-gold', en: 'Stupa or chorten', ne: 'स्तूप वा चैत्य', enMany: 'Stupas & chortens', neMany: 'स्तूप र चैत्य' },
  { id: 'shrine', color: 'var(--malachite)', badge: 'badge-malachite', en: 'Shrine or than', ne: 'थान वा देवस्थल', enMany: 'Shrines & thans', neMany: 'थान र देवस्थल' },
  { id: 'math', color: 'var(--vermilion)', badge: 'badge-vermilion', en: 'Math or ashram', ne: 'मठ वा आश्रम', enMany: 'Maths & ashrams', neMany: 'मठ र आश्रम' },
  { id: 'unspecified', color: 'var(--ink-faint)', badge: 'badge-muted', en: 'Kind not recorded', ne: 'प्रकार उल्लेख छैन', enMany: 'Kind not recorded', neMany: 'प्रकार उल्लेख नभएका' },
];

export const RELIGIONS = [
  { id: 'hindu', en: 'Hindu', ne: 'हिन्दू' },
  { id: 'buddhist', en: 'Buddhist', ne: 'बौद्ध' },
  { id: 'bon', en: 'Bon', ne: 'बोन' },
  { id: 'kirat', en: 'Kirat', ne: 'किराँत' },
  { id: 'jain', en: 'Jain', ne: 'जैन' },
  { id: 'mixed', en: 'Hindu and Buddhist', ne: 'हिन्दू र बौद्ध' },
  { id: '', en: 'Not recorded', ne: 'उल्लेख छैन' },
];

/** "Nawalparasi_E" in local_units.json is "Nawalparasi East" on the district map. */
export const districtName = (name) => name.replace(/_E$/, ' East').replace(/_W$/, ' West');

const LETTERS = Object.fromEntries(
  Object.entries({
    // Consonants, without the "a" they carry: fold() drops every "a" anyway.
    क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'ch', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
    त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'b', श: 's', ष: 's', स: 's', ह: 'h',
    इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'i', ओ: 'o', औ: 'u',
    'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'i', 'ो': 'o', 'ौ': 'u', 'ं': 'n', 'ँ': 'n',
  })
);

/**
 * A spelling-tolerant form of a name, for searching. Nepali names are romanised in many ways
 * (Shiva, Shiv, Siva; Bhagwati, Bhagawati), so sounds that are written differently become the
 * same letters and every "a" goes. Devanagari goes through the same steps, which is why
 * गणेश finds "Ganesh" and "Ganesh" finds गणेश.
 */
export function fold(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/ज्ञ/g, 'gy')
    .normalize('NFKD')
    .replace(/[\u0900-\u097f]/g, (c) => {
      if (c >= '०' && c <= '९') return String(c.charCodeAt(0) - 0x966);
      return LETTERS[c] || (c === '।' ? ' ' : '');
    })
    .replace(/[\u0300-\u036f\u200b-\u200d]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\btemples?\b/g, 'mandir')
    .replace(/\bg[ou][mn][pb]h?a\b|\bmonast[a-z]*/g, 'gumba')
    .replace(/sh/g, 's')
    .replace(/chh/g, 'ch')
    .replace(/x/g, 'ks')
    .replace(/z/g, 'j')
    .replace(/f/g, 'ph')
    .replace(/[wv]o?/g, 'b')
    .replace(/ee/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/a/g, '')
    .replace(/y\b/g, 'i')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/ddh/g, 'dh')
    .trim();
}

/** Turn the compact rows of the two snapshots and the municipality list into objects. */
export function readSites(snapshot, localUnits) {
  const at = Object.fromEntries((snapshot?.metadata?.fields || []).map((name, i) => [name, i]));
  return (snapshot?.sites || []).map((row) => {
    const unit = localUnits.units[row[at.local_unit]];
    const site = {
      id: row[at.id],
      kind: row[at.kind],
      religion: row[at.religion] || '',
      religionFromName: Boolean(row[at.religion_from_name]),
      name: row[at.name],
      nameNe: row[at.name_ne],
      palika: unit.name,
      isLocalLevel: unit.is_local_level,
      district: districtName(unit.district),
      province: unit.province,
      lat: row[at.lat],
      lon: row[at.lon],
      wikidata: row[at.wikidata],
    };
    site.search = fold([site.name, site.nameNe, site.palika, site.district].filter(Boolean).join(' '));
    return site;
  });
}

export function readMonuments(snapshot, provinceOf) {
  const at = Object.fromEntries((snapshot?.metadata?.fields || []).map((name, i) => [name, i]));
  return (snapshot?.monuments || []).map((row) => {
    const record = Object.fromEntries(Object.entries(at).map(([name, i]) => [name, row[i]]));
    return {
      ...record,
      religion: record.religion || '',
      // The lists use the districts as they were before Nawalparasi and Rukum were divided.
      province: provinceOf[record.district] || null,
      search: fold([record.name, record.place, record.district, record.number].filter(Boolean).join(' ')),
    };
  });
}

/** Whether a record passes the filters. Every word typed must be in the name, municipality or district. */
export function matches(record, filter) {
  if (filter.kind && record.kind !== filter.kind) return false;
  if (filter.religion !== undefined && filter.religion !== null && record.religion !== filter.religion) return false;
  if (filter.district) {
    if (record.district !== filter.district && record.district !== filter.district.replace(/ (East|West)$/, '')) return false;
  } else if (filter.province && record.province !== filter.province) return false;
  if (filter.square && (record.lat !== filter.square[1] || record.lon !== filter.square[0])) return false;
  const words = fold(filter.text).split(' ').filter(Boolean);
  // One or two letters match the start of a word only, or nearly everything would be found.
  return words.every((word) => (word.length > 2 ? record.search.includes(word) : ` ${record.search}`.includes(` ${word}`)));
}

/** Sites with a Wikidata entry first, as they are the better known, then the other named ones, then the rest. */
export function byRenown(a, b) {
  const rank = (s) => (!s.name && !s.nameNe ? 3 : s.wikidata ? 0 : /^\p{L}/u.test(s.name || s.nameNe) ? 1 : 2);
  return rank(a) - rank(b) || (a.name || a.nameNe || '').localeCompare(b.name || b.nameNe || '');
}

export function countBy(records, key) {
  const counts = {};
  for (const r of records) counts[r[key]] = (counts[r[key]] || 0) + 1;
  return counts;
}

// Kinds that share a square are set a little apart, so that none hides another.
const APART = { temple: [0, 0], monastery: [0.0032, 0.0018], stupa: [-0.0032, 0.0018], shrine: [0.0032, -0.0018], math: [-0.0032, -0.0018], unspecified: [0, -0.0034] };

/**
 * Marks for the map: one per kind in each square kilometre, larger where there are more.
 * A mark is [lon, lat, lon of the square, lat of the square].
 */
export function toDots(sites, colorOf, sizes = [2.1, 3.2, 4.8]) {
  const squares = new Map();
  for (const s of sites) {
    const key = `${s.kind}|${s.lon}|${s.lat}`;
    squares.set(key, (squares.get(key) || 0) + 1);
  }
  const groups = new Map();
  for (const [key, count] of squares) {
    const [kind, lon, lat] = key.split('|');
    const size = sizes[count >= 10 ? 2 : count >= 3 ? 1 : 0];
    const id = `${kind}|${size}`;
    if (!groups.has(id)) groups.set(id, { kind, color: colorOf(kind), size, coords: [] });
    const [dx, dy] = APART[kind];
    groups.get(id).coords.push([Number(lon) + dx, Number(lat) + dy, Number(lon), Number(lat)]);
  }
  const order = KINDS.map((k) => k.id);
  return [...groups.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || b.size - a.size);
}

const OSM_TYPE = { n: 'node', w: 'way', r: 'relation' };

/** Where a site's own record can be read and corrected. */
export function recordUrl(site) {
  return /^Q\d+$/.test(site.id)
    ? `https://www.wikidata.org/wiki/${site.id}`
    : `https://www.openstreetmap.org/${OSM_TYPE[site.id[0]]}/${site.id.slice(1)}`;
}

export function toGeoJson(sites, metadata) {
  return {
    type: 'FeatureCollection',
    license: 'ODbL 1.0, © OpenStreetMap contributors; sites whose id starts with Q are from Wikidata (CC0)',
    note: 'Positions are rounded to 0.01 degree (about 1 km). Not a complete list.',
    collected: metadata.synced_at_utc,
    features: sites.map((s) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [s.lon, s.lat] },
      properties: { id: s.id, kind: s.kind, religion: s.religion || null, name: s.name, name_ne: s.nameNe, local_level: s.palika, district: s.district, province: s.province, source: recordUrl(s) },
    })),
  };
}

/** For each district: what is mapped, against the number of monasteries the Government has registered. */
export function coverage(sites, monuments, registered, districts) {
  const rows = new Map(districts.map(({ name, province }) => [name, { district: name, province, temple: 0, monastery: 0, stupa: 0, total: 0, listed: 0, registered: registered[name] ?? null }]));
  for (const s of sites) {
    const row = rows.get(s.district);
    row.total += 1;
    if (s.kind in row) row[s.kind] += 1;
  }
  for (const m of monuments) if (rows.has(m.district)) rows.get(m.district).listed += 1;
  return [...rows.values()];
}

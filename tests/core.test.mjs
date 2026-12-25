// Run with: node --test tests/core.test.mjs   (Node 20 or later, no packages needed)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The modules read saved settings when they load, and data files through fetch().
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const json = (path) => JSON.parse(read(path));
globalThis.fetch = async (path) => ({ ok: true, status: 200, json: async () => json(path.replace(/^\.\//, '')) });

const core = await import('../js/core/heritageCore.js');
const lunar = await import('../js/core/lunarCalendar.js');
const { upcomingFestivals, toIcs } = await import('../js/core/festivalCalendar.js');
const { findDistrictAt } = await import('../js/core/mapEngine.js');
const archives = await import('../js/modules/archives.js');
const sacred = await import('../js/core/sacredSites.js');
const calendar = json('data/living/festivals_ns.json');

test('Bikram Sambat agrees with published dates, both ways', () => {
  for (const { ad, bs, event } of json('tests/fixtures/bs_calendar_anchors.json').anchors) {
    const got = core.adToBs(ad);
    assert.deepEqual([got.year, got.month, got.day], bs, `${ad} (${event})`);
    assert.equal(core.bsToAd(...bs), ad, `${bs.join('-')} (${event})`);
  }
});

test('every BS day converts to AD and back', () => {
  for (const [year, months] of Object.entries(core.BS_MONTH_DAYS)) {
    months.forEach((length, m) => {
      for (let day = 1; day <= length; day++) {
        const back = core.adToBs(core.bsToAd(Number(year), m + 1, day));
        assert.deepEqual([back.year, back.month, back.day], [Number(year), m + 1, day]);
      }
    });
  }
  assert.equal(core.bsToAd(2083, 9, 31), null);
});

test('no BS date is shown outside the table', () => {
  const text = core.formatDualEraDate(core.adToBs('2010-05-01'), core.adToNs('2010-05-01'), 'en');
  assert.ok(!text.includes('BS'), text);
  assert.match(text, /^NS 1130 /);
});

test('the date changes at midnight in Nepal, not in UTC', () => {
  assert.equal(core.adToBs(new Date('2026-12-24T18:14:00Z')).day, 9);
  assert.equal(core.adToBs(new Date('2026-12-24T18:15:00Z')).day, 10);
});

test('the calculated lunar calendar matches the dates festivals were kept', () => {
  for (const f of json('tests/fixtures/published_festival_dates.json').festivals) {
    for (const date of f.dates) {
      const found = lunar.nextLunarDate(`${date.slice(0, 4)}-01-01`, f.month, f.tithi, f.at || 'sunrise');
      assert.equal(found, date, f.name);
    }
  }
});

test('Nepal Sambat year, month and day', () => {
  const day = (iso) => core.adToNs(iso);
  assert.equal(day('2023-11-13').year, 1143);
  assert.deepEqual([day('2023-11-14').year, day('2023-11-14').dayLabelEn], [1144, 'Kachhala Thwa 1']);
  assert.equal(day('2026-11-09').year, 1146);
  assert.equal(day('2026-11-10').year, 1147);
  assert.equal(day('2026-12-24').dayLabelEn, 'Thinla Thwa 15'); // Yomari Punhi, full moon
});

test('each Nepal Sambat year has 12 months, or 13 with a leap month', () => {
  for (let y = 2018; y < 2034; y++) {
    const start = lunar.nepalSambatNewYear(y);
    const days = (Date.parse(lunar.nepalSambatNewYear(y + 1)) - Date.parse(start)) / 86400000;
    assert.ok([353, 354, 355, 383, 384, 385].includes(days), `${start}: ${days} days`);
  }
});

test('government dates win over calculated ones, and each is labelled', () => {
  const coming = upcomingFestivals(calendar.festivals, calendar.officialHolidayNotices, '2026-12-25');
  const next = (id) => coming.find((e) => e.festival.id === id);
  assert.equal(coming[0].iso, '2026-12-30');
  assert.ok(coming[0].notice, 'Tamu Lhosar is in the 2083 holiday list');
  assert.ok(coming.every((e, i) => i === 0 || e.iso >= coming[i - 1].iso));
  assert.ok(coming.some((e) => !e.notice), 'dates after the published list are calculated');
  assert.equal(new Set(coming.map((e) => `${e.festival.id} ${e.iso}`)).size, coming.length, 'no repeats');
  assert.ok(next(calendar.festivals[0].id));
});

test('every festival has a rule for its date, or says why not', () => {
  for (const f of calendar.festivals) assert.ok(f.dateRules?.length || f.dateNote, f.id);
});

test('calendar file lines are at most 75 bytes', () => {
  const ics = toIcs(upcomingFestivals(calendar.festivals, calendar.officialHolidayNotices, '2026-12-25'));
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.match(ics, /DTSTART;VALUE=DATE:20261230/);
});

test('a point is placed in its district, also in the gaps between shapes', async () => {
  const name = async (lat, lon) => (await findDistrictAt(lat, lon))?.name ?? null;
  assert.equal(await name(27.6733, 85.3253), 'Lalitpur');
  assert.equal(await name(27.6785, 85.3329), 'Lalitpur'); // on the river, between two shapes
  assert.equal(await name(26.85, 80.95), null); // Lucknow
  assert.equal(await name(29.27, 88.18), null); // Tibet
});

test('every district in the place register is found on the map', () => {
  const onMap = json('data/geo/districts.json').features.map((f) => f.properties.name);
  const inRegister = new Set(Object.values(json('data/geo/local_units.json').units).map((u) => u.district));
  for (const d of inRegister) assert.equal(onMap.filter((m) => archives.sameDistrict(m, d)).length, 1, d);
});

const entry = {
  category: 'pedestal', condition: 'lost', name: 'Uma-Maheshwar', palika: 'Lalitpur', unitType: 'Mahanagarpalika',
  pcode: 'NP0308', district: 'Lalitpur', province: 'Bagmati', lat: 27.673351, lon: 85.325284, dateAd: '2026-12-24',
  bsIso: '2083-09-09', nsYear: 1147, notes: '',
};

test('a public issue does not give away where an unguarded object stands', () => {
  const text = decodeURIComponent(archives.buildEntryIssueUrl(entry).replace(/\+/g, ' '));
  assert.ok(text.includes('27.67, 85.33'));
  assert.ok(!/27\.673|85\.325/.test(text), text);
  const exact = decodeURIComponent(archives.buildEntryIssueUrl({ ...entry, shareExact: true }).replace(/\+/g, ' '));
  assert.ok(exact.includes('27.67335, 85.32528'));
});

test('every register category fills in fields its form really has', () => {
  for (const { id, template } of archives.HERITAGE_CATEGORIES) {
    const form = read(`.github/ISSUE_TEMPLATE/${template}`);
    const params = new URL(archives.buildEntryIssueUrl({ ...entry, category: id })).searchParams;
    for (const key of params.keys()) {
      if (key === 'template' || key === 'title') continue;
      assert.match(form, new RegExp(`id: ${key}\\b`), `${template}: ${key}`);
    }
  }
});

test('a search finds the usual spellings of a name, in either script', () => {
  for (const same of [
    ['Shiva Mandir', 'Shiv Temple', 'शिव मन्दिर'],
    ['Bhagwati', 'Bhagawati', 'भगवती'],
    ['Ganesh', 'गणेश'],
    ['Boudha', 'Bauddha', 'बौद्ध'],
    ['Laxmi', 'Lakshmi', 'लक्ष्मी'],
    ['Gompa', 'Gumba', 'Gonpa', 'Monastery', 'गुम्बा'],
    ['Bhairab', 'Bhairav', 'भैरव'],
    ['Swayambhu', 'Swoyambhu', 'स्वयम्भू'],
    ['Pashupatinath', 'पशुपतिनाथ'],
  ]) {
    assert.equal(new Set(same.map(sacred.fold)).size, 1, `${same}: ${same.map(sacred.fold)}`);
  }
  assert.notEqual(sacred.fold('Kali'), sacred.fold('Krishna'));
});

const sacredFields = ['id', 'kind', 'religion', 'religion_from_name', 'name', 'name_ne', 'local_unit', 'lat', 'lon', 'wikidata', 'part'];
const sampleSites = () =>
  sacred.readSites(
    {
      metadata: { fields: sacredFields, synced_at_utc: '2026-12-25T00:00:00+00:00' },
      sites: [
        ['n1', 'temple', 'hindu', 0, 'Shiva Mandir', null, 'NP0326', 27.67, 85.43, null, 'hindu'],
        ['w2', 'monastery', 'buddhist', 0, null, 'सानो गुम्बा', 'NP0326', 27.67, 85.43, null, 'buddhist'],
        ['Q3', 'stupa', null, 0, 'Old Stupa', null, 'NP0548', 27.5, 83.45, 'Q3', 'wikidata'],
      ],
    },
    { units: { NP0326: { name: 'Bhaktapur', district: 'Bhaktapur', province: 'Bagmati', is_local_level: true }, NP0548: { name: 'Bardaghat', district: 'Nawalparasi_W', province: 'Lumbini', is_local_level: true } } }
  );

test('sites are filtered by word, kind, religion, place and square', () => {
  const sites = sampleSites();
  const ids = (filter) => sites.filter((s) => sacred.matches(s, filter)).map((s) => s.id);
  assert.deepEqual(ids({}), ['n1', 'w2', 'Q3']);
  assert.deepEqual(ids({ text: 'शिव bhaktapur' }), ['n1']);
  assert.deepEqual(ids({ text: 'gompa' }), ['w2']);
  assert.deepEqual(ids({ religion: '' }), ['Q3']);
  assert.deepEqual(ids({ religion: null, kind: 'monastery' }), ['w2']);
  assert.deepEqual(ids({ district: 'Nawalparasi West' }), ['Q3']);
  assert.deepEqual(ids({ square: [85.43, 27.67] }), ['n1', 'w2']);
});

test('map marks, links and the GeoJSON download', () => {
  const sites = sampleSites();
  const marks = sacred.toDots(sites, (kind) => kind).flatMap((g) => g.coords);
  assert.equal(marks.length, 3);
  assert.notDeepEqual(marks[0].slice(0, 2), marks[1].slice(0, 2)); // two kinds in one square do not hide each other
  assert.deepEqual(marks[1].slice(2), [85.43, 27.67]);
  assert.deepEqual(sites.map(sacred.recordUrl), [
    'https://www.openstreetmap.org/node/1',
    'https://www.openstreetmap.org/way/2',
    'https://www.wikidata.org/wiki/Q3',
  ]);
  const geo = sacred.toGeoJson(sites, { synced_at_utc: '2026-12-25T00:00:00+00:00' });
  assert.match(geo.license, /ODbL/);
  assert.deepEqual(geo.features[0].geometry.coordinates, [85.43, 27.67]);
});

test('the collected registers can be read, and every district has its row in the coverage table', () => {
  const units = json('data/geo/local_units.json');
  const districts = json('data/geo/districts.json').features.map((f) => f.properties);
  const sites = sacred.readSites(json('data/sacred/live_sacred_sites_snapshot.json'), units);
  const monuments = sacred.readMonuments(json('data/sacred/live_monument_lists_snapshot.json'), Object.fromEntries(districts.map((d) => [d.name, d.province])));
  const rows = sacred.coverage(sites, monuments, json('data/sacred/monastery_register_counts.json').registered, districts);
  assert.equal(rows.length, 77);
  assert.equal(rows.reduce((n, r) => n + r.total, 0), sites.length);
  assert.ok(rows.every((r) => Number.isInteger(r.registered)));
  assert.ok(sites.some((s) => sacred.matches(s, { text: 'पशुपतिनाथ', district: 'Kathmandu' })));
});

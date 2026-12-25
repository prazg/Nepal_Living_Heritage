/**
 * Dharohar Nepal · Offline service worker
 *
 * App files (pages, scripts, styles, curated data) are cached together when the worker
 * installs, so the whole site works without a signal after one visit and never mixes old
 * and new files. The deploy workflow replaces VERSION with a hash of those files, so a new
 * worker installs only when one of them has changed, not on every weekly data sync.
 *
 * Weekly snapshots go to the network first and fall back to the last copy seen.
 * Other sites' APIs are left alone: the pages show their own messages when one fails.
 */

const VERSION = 'dev';
const APP_CACHE = `dharohar-app-${VERSION}`;
const SNAPSHOT_CACHE = 'dharohar-snapshots';
const SNAPSHOT_TIMEOUT_MS = 6000;

// scripts/build_sw.py checks these two lists against the files in the repository.
const APP_FILES = [
  './',
  './css/style.css',
  './data/architecture/hiti_water_commons.json',
  './data/architecture/monuments_unesco.json',
  './data/architecture/typology_hazards.json',
  './data/archives/open_archives_apis.json',
  './data/commons/chronology.json',
  './data/commons/indigenous_governance.json',
  './data/commons/repatriation_insitu.json',
  './data/commons/sacred_landscapes.json',
  './data/epigraphy/inscriptions.json',
  './data/epigraphy/languages_census2021.json',
  './data/epigraphy/scripts_unicode.json',
  './data/geo/districts.json',
  './data/geo/local_units.json',
  './data/geo/nepal_outline.json',
  './data/living/crafts_shilpa.json',
  './data/living/festivals_ns.json',
  './data/living/instruments_baja.json',
  './data/sacred/monastery_register_counts.json',
  './icons/icon-192.png',
  './index.html',
  './js/app.js',
  './js/core/charts.js',
  './js/core/festivalCalendar.js',
  './js/core/heritageCore.js',
  './js/core/lunarCalendar.js',
  './js/core/mapEngine.js',
  './js/core/sacredSites.js',
  './js/modules/architecture.js',
  './js/modules/archives.js',
  './js/modules/commons.js',
  './js/modules/epigraphy.js',
  './js/modules/living.js',
  './js/modules/openSites.js',
  './js/modules/overview.js',
  './js/modules/sacred.js',
  './manifest.webmanifest',
];

const SNAPSHOT_FILES = [
  './data/architecture/live_osm_hiti_snapshot.json',
  './data/architecture/live_unesco_snapshot.json',
  './data/archives/live_wikidata_snapshot.json',
  './data/sacred/live_monument_lists_snapshot.json',
  './data/sacred/live_sacred_sites_snapshot.json',
];

const asUrl = (path) => new URL(path, self.registration.scope).href;
const SNAPSHOT_URLS = new Set(SNAPSHOT_FILES.map(asUrl));

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const app = await caches.open(APP_CACHE);
      // no-cache: check with the server, so an old copy in the browser cache is not kept.
      // One missing file fails the install, and the previous worker carries on.
      await app.addAll(APP_FILES.map((path) => new Request(asUrl(path), { cache: 'no-cache' })));
      const snapshots = await caches.open(SNAPSHOT_CACHE);
      await Promise.allSettled(SNAPSHOT_FILES.map((path) => snapshots.add(asUrl(path))));
      // The first release (December 2026) kept visitors on old files and its pages cannot
      // offer an update, so replace it at once.
      if ((await caches.keys()).includes('dharohar-nepal-v1')) self.skipWaiting();
    })()
  );
});

// The page asks for this when the reader accepts an update.
self.addEventListener('message', (event) => {
  if (event.data === 'activate-update') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n !== APP_CACHE && n !== SNAPSHOT_CACHE).map((n) => caches.delete(n)));
      await self.clients.claim();
    })()
  );
});

async function snapshotFirstFromNetwork(request, url) {
  const cache = await caches.open(SNAPSHOT_CACHE);
  try {
    const response = await fetch(request, { signal: AbortSignal.timeout(SNAPSHOT_TIMEOUT_MS) });
    if (response.ok) await cache.put(url, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(url);
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  url.search = '';
  url.hash = '';

  if (SNAPSHOT_URLS.has(url.href)) {
    event.respondWith(snapshotFirstFromNetwork(request, url.href));
    return;
  }
  event.respondWith(
    (async () => {
      const app = await caches.open(APP_CACHE);
      return (await app.match(url.href)) || fetch(request);
    })()
  );
});

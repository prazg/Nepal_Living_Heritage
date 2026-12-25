/**
 * Dharohar Nepal · Application Shell & Hash Router
 */

import {
  state,
  updateState,
  onStateChange,
  t,
  adToBs,
  adToNs,
  formatDualEraDate,
  AUDIENCE_LENSES,
  escapeHtml,
} from './core/heritageCore.js';

import { renderOverviewHub } from './modules/overview.js';
import { renderArchitectureHub } from './modules/architecture.js';
import { renderSacredHub } from './modules/sacred.js';
import { renderEpigraphyHub } from './modules/epigraphy.js';
import { renderLivingHub } from './modules/living.js';
import { renderCommonsHub } from './modules/commons.js';
import { renderArchivesHub } from './modules/archives.js';

const HUBS = [
  { id: 'overview', icon: '🏛', en: 'Overview & Chronology', ne: 'सारांश र कालक्रम', render: renderOverviewHub },
  { id: 'architecture', icon: '💧', en: 'Architecture & Hiti', ne: 'वास्तुकला र हिति', render: renderArchitectureHub },
  { id: 'sacred', icon: '🛕', en: 'Temples, Stupas & Monasteries', ne: 'मन्दिर, स्तूप र गुम्बा', render: renderSacredHub },
  { id: 'epigraphy', icon: '📜', en: 'Epigraphy & 124 Languages', ne: 'अभिलेख र १२४ भाषा', render: renderEpigraphyHub },
  { id: 'living', icon: '🥁', en: 'Festivals, Crafts & Baja', ne: 'जात्रा, शिल्प र बाजा', render: renderLivingHub },
  { id: 'commons', icon: '🪔', en: 'Repatriation & Commons', ne: 'सम्पदा फिर्ता र गुठी', render: renderCommonsHub },
  { id: 'archives', icon: '📚', en: 'Palika Register & Archives', ne: 'पालिका दर्ता र अभिलेख', render: renderArchivesHub },
];

const mainEl = document.getElementById('app-main');
const navEl = document.getElementById('hub-nav');
const lensSelect = document.getElementById('lens-select');
const langBtn = document.getElementById('lang-toggle');
const themeBtn = document.getElementById('theme-toggle');
const eraText = document.getElementById('era-date-text');
const brandNameEl = document.getElementById('brand-name');
const brandTaglineEl = document.getElementById('brand-tagline');
const lensLabelEl = document.getElementById('lens-label');

const bsToday = adToBs(new Date());
const nsToday = adToNs(new Date());
let currentSubTab = null;

function parseHash() {
  const raw = (window.location.hash || '#overview').replace(/^#/, '');
  const [hubId, subTab] = raw.split('/');
  const valid = HUBS.find((h) => h.id === hubId);
  return { hubId: valid ? valid.id : 'overview', subTab: subTab || null };
}

export function navigate(hubId, subTab = null) {
  const nextHash = subTab ? `#${hubId}/${subTab}` : `#${hubId}`;
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  } else {
    currentSubTab = subTab;
    renderCurrentHub();
  }
}

function renderChrome() {
  document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.lang = state.lang;
  const activeHub = HUBS.find((h) => h.id === state.activeHub) || HUBS[0];
  document.title = `${t(activeHub.en, activeHub.ne)} · ${t('Dharohar Nepal', 'धरोहर नेपाल')}`;
  brandNameEl.textContent = t('Dharohar Nepal', 'धरोहर नेपाल');
  brandTaglineEl.textContent = t(
    '249 BCE – 2026 CE · In-Situ Architecture, Epigraphy, 124 Languages, Festivals & Sacred Commons Across All 7 Provinces',
    'इ.पू. २४९ – २०२६ · नेपालका ७ वटै प्रदेशका वास्तुकला, अभिलेख, १२४ भाषा, जात्रा, शिल्प र जीवन्त सम्पदा'
  );
  lensLabelEl.textContent = t('Lens:', 'दृष्टिकोण:');
  eraText.textContent = formatDualEraDate(bsToday, nsToday, state.lang);
  langBtn.textContent = state.lang === 'en' ? 'नेपाली' : 'English';
  themeBtn.textContent = state.theme === 'light' ? t('☾ Dark', '☾ गाढा') : t('☀ Light', '☀ उज्यालो');
  themeBtn.setAttribute('aria-label', state.theme === 'light' ? t('Switch to dark theme', 'गाढा रूप') : t('Switch to light theme', 'उज्यालो रूप'));

  lensSelect.innerHTML = AUDIENCE_LENSES.map(
    (l) => `<option value="${l.id}" ${state.lens === l.id ? 'selected' : ''}>${escapeHtml(t(l.en, l.ne))}</option>`
  ).join('');

  navEl.innerHTML = HUBS.map(
    (h) => `
      <button type="button" class="hub-tab${state.activeHub === h.id ? ' active' : ''}" data-hub="${h.id}"${state.activeHub === h.id ? ' aria-current="page"' : ''}>
        <span aria-hidden="true">${h.icon}</span>
        <span>${escapeHtml(t(h.en, h.ne))}</span>
      </button>
    `
  ).join('');

  navEl.querySelectorAll('.hub-tab').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.hub));
  });
  // On a phone the current tab can be off-screen in the scrolling bar.
  const active = navEl.querySelector('.hub-tab.active');
  if (active) navEl.scrollLeft = active.offsetLeft - (navEl.clientWidth - active.offsetWidth) / 2;
}

let renderToken = 0;

async function renderCurrentHub() {
  const myToken = ++renderToken;
  const hub = HUBS.find((h) => h.id === state.activeHub) || HUBS[0];
  renderChrome();
  mainEl.innerHTML = `<div class="card"><p class="text-muted">${escapeHtml(t(`Loading ${hub.en}…`, `${hub.ne} लोड हुँदैछ…`))}</p></div>`;

  try {
    await hub.render(mainEl, {
      navigate,
      subTab: currentSubTab,
      state,
      bsToday,
      nsToday,
    });
    if (myToken !== renderToken) return;
  } catch (err) {
    console.error('Heritage hub render error:', err);
    if (myToken !== renderToken) return;
    mainEl.innerHTML = `
      <div class="callout danger">
        <strong>${escapeHtml(t('Module load issue', 'मोड्युल लोड समस्या'))}:</strong>
        ${escapeHtml(err.message || String(err))}
      </div>
    `;
  }
}

function handleRoute() {
  const { hubId, subTab } = parseHash();
  currentSubTab = subTab;
  state.activeHub = hubId;
  renderCurrentHub();
}

document.getElementById('brand-home').addEventListener('click', () => navigate('overview'));
document.getElementById('brand-home').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  navigate('overview');
});
lensSelect.addEventListener('change', (e) => updateState({ lens: e.target.value }));
langBtn.addEventListener('click', () => updateState({ lang: state.lang === 'en' ? 'ne' : 'en' }));
themeBtn.addEventListener('click', () => updateState({ theme: state.theme === 'light' ? 'dark' : 'light' }));

onStateChange(() => renderCurrentHub());
window.addEventListener('hashchange', handleRoute);

// Cards, table rows and diagram parts that respond to a click also work from the keyboard.
const CLICKABLE = '[data-fest-id], [data-craft-id], [data-ins-card], [data-chrono-id], [data-hiti-stage], [data-typology-id], tr[data-case-id], tr[data-mon-row], tr[data-end-row]';
function makeFocusable() {
  mainEl.querySelectorAll(CLICKABLE).forEach((el) => {
    if (el.matches('button, a, input, select') || el.hasAttribute('tabindex')) return;
    el.setAttribute('tabindex', '0');
    if (!el.matches('tr')) el.setAttribute('role', 'button');
  });
}
new MutationObserver(makeFocusable).observe(mainEl, { childList: true, subtree: true });
mainEl.addEventListener('keydown', (e) => {
  if ((e.key !== 'Enter' && e.key !== ' ') || !e.target.matches(CLICKABLE) || e.target.matches('button, a')) return;
  e.preventDefault();
  const attr = e.target.getAttributeNames().find((n) => CLICKABLE.includes(`[${n}]`));
  const selector = `${e.target.tagName}[${attr}="${CSS.escape(e.target.getAttribute(attr))}"]`;
  e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  // Choosing an item often redraws the list; put the focus back on the same item.
  if (e.target.isConnected) return;
  makeFocusable();
  mainEl.querySelector(selector)?.focus({ preventScroll: true });
});

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker
    .register('./sw.js')
    .then((registration) => {
      const offer = () => {
        // No controller means this is the first visit, so there is nothing to update from.
        if (registration.waiting && navigator.serviceWorker.controller) offerUpdate(registration.waiting);
      };
      offer();
      registration.addEventListener('updatefound', () => {
        registration.installing?.addEventListener('statechange', offer);
      });
    })
    .catch((err) => console.warn('Offline mode unavailable:', err));
}

/** A small bar offering the new version. Nothing reloads until the reader asks. */
function offerUpdate(worker) {
  if (document.getElementById('update-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'update-bar';
  bar.className = 'update-bar';
  bar.setAttribute('role', 'status');
  bar.innerHTML = `
    <span>${escapeHtml(t('A newer version of this site is ready.', 'यस साइटको नयाँ संस्करण तयार छ।'))}</span>
    <button type="button" class="btn btn-sm btn-primary">${escapeHtml(t('Update now', 'अहिले अपडेट गर्नुहोस्'))}</button>
  `;
  bar.querySelector('button').addEventListener('click', () => {
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    worker.postMessage('activate-update');
  });
  document.body.appendChild(bar);
}

document.documentElement.setAttribute('data-theme', state.theme);
handleRoute();

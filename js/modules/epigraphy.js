/**
 * Dharohar Nepal · Pillar 3: Epigraphy, Historical Scripts & 124-Language Vitality
 *
 * Exports:
 *   - renderEpigraphyHub(container, ctx)
 *
 * Sub-tabs (ctx.subTab):
 *   1. 'inscriptions' (default): 13 Landmark In-Situ Inscriptions (249 BCE – 1702 CE),
 *      interactive 77-district Nepal Epigraphy Map, chronological timeline,
 *      and Interactive Pratap Malla 1654 CE 15-Script Matrix Spotlight.
 *   2. 'scripts': Filterable 14-Script Unicode & Paleography Workbench
 *      (including the 3 Unicode 16.0 [Sept 2024] living scripts of Nepal + UTC pipeline).
 *   3. 'languages': NSO Census 2021 6-Family reconciliation (strictly 29,164,578),
 *      Top 15 Mother Tongues bar chart, 11 Critically Endangered & Vulnerable Languages
 *      interactive map & vitality table with heritage-vs-L1 caution, and
 *      Language Commission (Sept 2021) 7-Province Official Language Tracker.
 */

import {
  loadJson,
  t,
  state,
  escapeHtml,
  formatNumber,
  downloadCSV,
  downloadJSON,
  copyText,
  generateGitHubIssueUrl,
  PROVINCE_COLORS,
} from '../core/heritageCore.js';
import { createNepalMap } from '../core/mapEngine.js';
import { renderBarChart, renderStackedBar, renderChronoTimeline } from '../core/charts.js';

const ERA_COLORS = {
  Mauryan: '#a67212',
  Licchavi: '#9e3528',
  'Khasa Malla': '#1e5f4b',
  Malla: '#243c7a',
};

const VITALITY_COLORS = {
  dormant: '#b8293d',
  critical: '#9e3528',
  severe: '#a67212',
  vulnerable: '#1e5f4b',
};

const VITALITY_BADGES = {
  dormant: 'badge-vermilion',
  critical: 'badge-terracotta',
  severe: 'badge-gold',
  vulnerable: 'badge-malachite',
};

const LENS_NOTES = {
  researcher: {
    en: 'Researcher Lens: Inspect primary epigraphic dates (Śaka, Mānadeva Saṃvat, VS, NS), UTC script encoding proposals (L2/23-028, L2/14-283), and Census 2021 self-reported vs. L1 fieldwork divergences.',
    ne: 'अनुसन्धानकर्ता दृष्टिकोण: मूल अभिलेख मिति (शक, मानदेव संवत्, वि.सं., ने.सं.), युनिकोड प्रस्तावहरू (L2/23-028, L2/14-283) र जनगणना बनाम स्थलगत भाषिक तथ्याङ्क परीक्षण गर्नुहोस्।',
  },
  architect: {
    en: 'Architect Lens: Explore in-situ stone & timber monument contexts—from Chunar sandstone Mauryan pillars and Patan Krishna Mandir narrative friezes to Nyātapola’s 1702 CE daily construction ledger.',
    ne: 'वास्तुकार दृष्टिकोण: लुम्बिनीका चुनार बलौटे ढुङ्गाका स्तम्भ, पाटन कृष्ण मन्दिरका कथात्मक पट्टिका र न्यातपोलको १७०२ को दैनिक निर्माण अभिलेख अवलोकन गर्नुहोस्।',
  },
  community: {
    en: 'Community / Guthi Lens: Celebrate living script revivals (Callijatra Rañjanā, Unicode 16.0 Sunuwar, Gurung Khema, Kirat Rai), mother-tongue revitalization, and contribute local inscriptions via GitHub.',
    ne: 'समुदाय / गुठी दृष्टिकोण: जीवन्त लिपि पुनर्जागरण (रञ्जना, सुनुवार, गुरुङ खेमा, किरात राई), मातृभाषा संरक्षण र स्थानीय अभिलेख योगदान उपकरण प्रयोग गर्नुहोस्।',
  },
  student: {
    en: 'Student / Educator Lens: Trace 2,300 years of Nepal’s writing history—from Lumbini (249 BCE) and Changu Narayan (464 CE) to Pratāp Malla’s 15-script stone (1654 CE) and 124 living mother tongues.',
    ne: 'विद्यार्थी / शिक्षक दृष्टिकोण: लुम्बिनी (इ.पू. २४९) र चाँगुनारायण (४६४ ई.सं.) देखि प्रताप मल्लको १५ लिपि शिलालेख (१६५४) र १२४ मातृभाषासम्मको २३०० वर्षे इतिहास अध्ययन गर्नुहोस्।',
  },
  policymaker: {
    en: 'Policymaker / Palika Lens: Track Constitutional Article 7(2) & Language Commission (Sept 2021) provincial official language enactments (Bagmati & Gandaki enacted; 5 provinces pending).',
    ne: 'नीति निर्माता / पालिका दृष्टिकोण: संविधानको धारा ७(२) र भाषा आयोग (भदौ २०७८) को प्रादेशिक सरकारी कामकाज भाषा कार्यान्वयन स्थिति (बागमती र गण्डकीमा लागू) अनुगमन गर्नुहोस्।',
  },
};

function normDistrict(name) {
  const s = String(name || '').trim().toLowerCase();
  const aliases = {
    kapilvastu: 'kapilbastu',
    makwanpur: 'makawanpur',
    chitwan: 'chitawan',
    kavrepalanchok: 'kabhrepalanchok',
    kavre: 'kabhrepalanchok',
  };
  return aliases[s] || s;
}

function formatInscriptionCitation(ins) {
  return `${ins.name} (${ins.dateDisplay}; ${ins.originalDate}). ${ins.site}, ${ins.district} District, ${ins.province} Province, Nepal (${ins.lat}°N, ${ins.lon}°E). Ref: ${ins.archiveRef}. Dharohar Nepal · Nepal Living Heritage Observatory.`;
}

function getEraBadgeClass(era) {
  if (era === 'Mauryan') return 'badge-gold';
  if (era === 'Licchavi') return 'badge-terracotta';
  if (era === 'Khasa Malla') return 'badge-malachite';
  return 'badge-lapis';
}

function getScriptBadge(sc) {
  if (sc.filterCategory === 'unicode16') {
    return `<span class="badge badge-malachite">★ ${escapeHtml(sc.unicodeStatus)}</span>`;
  }
  if (sc.filterCategory === 'encoded') {
    return `<span class="badge badge-lapis">✓ ${escapeHtml(sc.unicodeStatus)}</span>`;
  }
  return `<span class="badge badge-gold">⏳ ${escapeHtml(sc.unicodeStatus)}</span>`;
}

export async function renderEpigraphyHub(container, ctx = {}) {
  const [inscriptionsData, scriptsData, languagesData] = await Promise.all([
    loadJson('./data/epigraphy/inscriptions.json'),
    loadJson('./data/epigraphy/scripts_unicode.json'),
    loadJson('./data/epigraphy/languages_census2021.json'),
  ]);

  const validTabs = ['inscriptions', 'scripts', 'languages'];
  const activeTab = validTabs.includes(ctx.subTab) ? ctx.subTab : 'inscriptions';
  const currentLens = ctx.state?.lens || state.lens || 'all';
  const lensHint = LENS_NOTES[currentLens];

  const inscriptions = inscriptionsData.inscriptions || [];
  const scripts = scriptsData.scripts || [];
  const totalPop = languagesData.metadata?.totalPopulation || 29164578;
  const totalLangs = languagesData.metadata?.totalLanguages || 124;
  const kusunda = (languagesData.endangeredLanguages || []).find((l) => l.id === 'kusunda');

  const issueUrl = generateGitHubIssueUrl(
    'inscription-epigraphy.yml',
    '[Epigraphy] Inscription Documentation Submission',
    {
      era: 'Licchavi / Khasa Malla / Malla / Shah',
      location: 'Site, Municipality, District, Province',
    }
  );

  container.innerHTML = `
    <section class="hero-banner">
      <div class="hero-eyebrow">
        <span>📜</span>
        <span>${escapeHtml(t('Pillar 3 · 249 BCE – 2026 CE · In-Situ Epigraphy, Paleography & Sociolinguistics', 'स्तम्भ ३ · इ.पू. २४९ – २०२६ · शिलालेख, पुरालिपि र भाषिक जीवन्तता'))}</span>
      </div>
      <h1>${escapeHtml(t('Epigraphy, Historical Scripts & 124-Language Vitality', 'अभिलेख, ऐतिहासिक लिपि र १२४ मातृभाषा जीवन्तता'))}</h1>
      <p>
        ${escapeHtml(
          t(
            'Explore 2,300 years of verified in-situ inscriptions across Nepal—from Aśoka’s Mauryan Brāhmī pillars and Mānadeva I’s 464 CE Changu Narayan pillar to Karnali’s Khasa Malla charters and Pratāp Malla’s cosmopolitan 1654 CE 15-script stone—paired with Nepal’s 14 historical & Unicode 16.0 living scripts and reconciled NSO Census 2021 vitality analytics.',
            'अशोक स्तम्भ (इ.पू. २४९), चाँगुनारायण मानदेव स्तम्भ (४६४ ई.सं.), कर्णालीका खस मल्ल अभिलेख र प्रताप मल्लको १६५४ को १५ लिपिको शिलालेखदेखि युनिकोड १६.० का १४ लिपि तथा राष्ट्रिय जनगणना २०७८ का १२४ मातृभाषाहरूको प्रामाणिक अभिलेख।'
          )
        )}
      </p>
      <div class="hero-actions">
        <a class="btn btn-gold btn-sm" href="${escapeHtml(issueUrl)}" target="_blank" rel="noopener">
          ✍ ${escapeHtml(t('Document an Inscription (GitHub)', 'नयाँ अभिलेख दर्ता गर्नुहोस् (GitHub)'))}
        </a>
        <button type="button" class="btn btn-sm" id="epi-jump-15script">
          ✦ ${escapeHtml(t('1654 CE 15-Script Matrix', '१६५४ को १५ लिपि शिलालेख'))}
        </button>
        <button type="button" class="btn btn-sm" id="epi-jump-u16">
          ★ ${escapeHtml(t('Unicode 16.0 (2024) Scripts', 'युनिकोड १६.० (२०२४) लिपि'))}
        </button>
      </div>
    </section>

    ${
      lensHint
        ? `<div class="callout heritage mb-2"><strong>${escapeHtml(t('Audience Lens Active:', 'सक्रिय दृष्टिकोण:'))}</strong> ${escapeHtml(t(lensHint.en, lensHint.ne))}</div>`
        : ''
    }

    <div class="kpi-grid" aria-label="${escapeHtml(t('Epigraphy and Language Key Indicators', 'अभिलेख र भाषा प्रमुख सूचकहरू'))}">
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t('Oldest In-Situ Edict', 'प्राचीनतम शिलालेख'))}</div>
        <div class="kpi-value">${escapeHtml(t('249 BCE', 'इ.पू. २४९'))}</div>
        <div class="kpi-note">${escapeHtml(t('Lumbini Ashokan Pillar · Mauryan Brāhmī', 'लुम्बिनी अशोक स्तम्भ · मौर्य ब्राह्मी'))}</div>
      </div>
      <div class="kpi-card gold">
        <div class="kpi-label">${escapeHtml(t('Oldest Royal Pillar', 'प्राचीनतम राजस्तम्भ'))}</div>
        <div class="kpi-value">${escapeHtml(t('464 CE', 'ई.सं. ४६४'))}</div>
        <div class="kpi-note">${escapeHtml(t('Changu Narayan · Mānadeva I (Śaka 386)', 'चाँगुनारायण · मानदेव प्रथम (शक ३८६)'))}</div>
      </div>
      <div class="kpi-card lapis">
        <div class="kpi-label">${escapeHtml(t('1654 CE Hanuman Dhoka', '१६५४ हनुमानढोका'))}</div>
        <div class="kpi-value">${escapeHtml(t('15 Scripts', '१५ लिपि'))}</div>
        <div class="kpi-note">${escapeHtml(t('Pratāp Malla Jala-droṇī (incl. Latin)', 'प्रताप मल्ल जलद्रोणी (ल्याटिन सहित)'))}</div>
      </div>
      <div class="kpi-card malachite">
        <div class="kpi-label">${escapeHtml(t('Script Registry', 'लिपि अभिलेख'))}</div>
        <div class="kpi-value">${formatNumber(scripts.length)} ${escapeHtml(t('Scripts', 'लिपि'))}</div>
        <div class="kpi-note">${escapeHtml(t('Incl. 3 Unicode 16.0 (Sept 2024) living scripts', '३ युनिकोड १६.० (२०२४) जीवन्त लिपि सहित'))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t('NSO Census 2021', 'राष्ट्रिय जनगणना २०७८'))}</div>
        <div class="kpi-value">${formatNumber(totalLangs)} ${escapeHtml(t('Languages', 'भाषा'))}</div>
        <div class="kpi-note">${formatNumber(totalPop)} ${escapeHtml(t('reconciled speakers', 'कुल जनसङ्ख्या मिलान'))}</div>
      </div>
      <div class="kpi-card vermilion">
        <div class="kpi-label">${escapeHtml(t('Kusunda Isolate', 'एकाकी कुसुण्डा भाषा'))}</div>
        <div class="kpi-value">${formatNumber(kusunda ? kusunda.speakers2021 : 23)}</div>
        <div class="kpi-note">${escapeHtml(t('Census 2021 (1–2 fluent L1 elders)', 'जनगणना २०२१ (१–२ धाराप्रवाह वक्ता)'))}</div>
      </div>
    </div>

    <div class="subnav" role="tablist" aria-label="${escapeHtml(t('Epigraphy Hub Sections', 'अभिलेख खण्डहरू'))}">
      <button type="button" role="tab" aria-selected="${activeTab === 'inscriptions'}" class="subnav-btn${activeTab === 'inscriptions' ? ' active' : ''}" data-subtab="inscriptions">
        📜 ${escapeHtml(t('In-Situ Inscriptions (13)', 'ऐतिहासिक शिलालेख (१३)'))}
      </button>
      <button type="button" role="tab" aria-selected="${activeTab === 'scripts'}" class="subnav-btn${activeTab === 'scripts' ? ' active' : ''}" data-subtab="scripts">
        ✒️ ${escapeHtml(t('14 Historical & Living Scripts', '१४ ऐतिहासिक र जीवन्त लिपि'))}
      </button>
      <button type="button" role="tab" aria-selected="${activeTab === 'languages'}" class="subnav-btn${activeTab === 'languages' ? ' active' : ''}" data-subtab="languages">
        🗣️ ${escapeHtml(t('124 Languages & Vitality (Census 2021)', '१२४ भाषा र जीवन्तता (जनगणना २०७८)'))}
      </button>
    </div>

    <div id="epigraphy-tab-body"></div>
  `;

  const switchTab = (tabId) => {
    if (typeof ctx.navigate === 'function') {
      ctx.navigate('epigraphy', tabId);
    } else {
      renderEpigraphyHub(container, { ...ctx, subTab: tabId });
    }
  };

  container.querySelectorAll('.subnav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.subtab));
  });

  const jump15 = container.querySelector('#epi-jump-15script');
  if (jump15) {
    jump15.addEventListener('click', () => {
      if (activeTab !== 'inscriptions') {
        switchTab('inscriptions');
      } else {
        document.getElementById('pratap-malla-spotlight')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  const jumpU16 = container.querySelector('#epi-jump-u16');
  if (jumpU16) {
    jumpU16.addEventListener('click', () => switchTab('scripts'));
  }

  const bodyEl = container.querySelector('#epigraphy-tab-body');

  if (activeTab === 'inscriptions') {
    await renderInscriptionsTab(bodyEl, inscriptionsData, issueUrl);
  } else if (activeTab === 'scripts') {
    renderScriptsTab(bodyEl, scriptsData);
  } else {
    await renderLanguagesTab(bodyEl, languagesData);
  }
}

/* ============================================================================
   SUB-TAB 1: LANDMARK IN-SITU INSCRIPTIONS & PRATAP MALLA 15-SCRIPT MATRIX
   ============================================================================ */

async function renderInscriptionsTab(root, data, defaultIssueUrl) {
  const allInscriptions = data.inscriptions || [];
  const pratap = allInscriptions.find((i) => i.id === 'pratap-malla-15script-1654ce');
  const fifteenScripts = pratap?.fifteenScripts || [];

  let selectedId = allInscriptions[0]?.id || null;
  let filterEra = 'all';
  let filterProvince = 'all';
  let searchQuery = '';
  let selectedTradition = 'all';
  let selectedMatrixOrder = 15; // Spotlight Phiringi (AVTOMNE/WINTER/LHIVERT) initially!

  const eras = ['all', ...Array.from(new Set(allInscriptions.map((i) => i.era)))];
  const provinces = ['all', ...Array.from(new Set(allInscriptions.map((i) => i.province)))];

  root.innerHTML = `
    <div class="card mb-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('2,000-Year Epigraphic Chronology (249 BCE – 1702 CE)', '२,००० वर्षे शिलालेख कालक्रम (इ.पू. २४९ – ई.सं. १७०२)'))}</h2>
          <p class="card-subtitle">${escapeHtml(t('Click any chronological node to inspect its original script, transliteration, historical significance, and in-situ map coordinates.', 'कुनै पनि कालक्रम बिन्दुमा क्लिक गरी मूल लिपि, लिप्यन्तरण, ऐतिहासिक महत्त्व र स्थान विवरण हेर्नुहोस्।'))}</p>
        </div>
        <span class="badge badge-terracotta">${formatNumber(allInscriptions.length)} ${escapeHtml(t('Verified In-Situ Landmarks', 'प्रमाणित स्थलगत अभिलेख'))}</span>
      </div>
      <div id="epi-timeline-slot"></div>
    </div>

    <div class="filter-bar">
      <div class="field">
        <label for="epi-era-filter">${escapeHtml(t('Historical Era', 'ऐतिहासिक काल'))}</label>
        <select id="epi-era-filter">
          ${eras
            .map(
              (era) =>
                `<option value="${escapeHtml(era)}">${escapeHtml(era === 'all' ? t('All Eras (249 BCE – 1702 CE)', 'सबै कालखण्ड') : era)}</option>`
            )
            .join('')}
        </select>
      </div>
      <div class="field">
        <label for="epi-prov-filter">${escapeHtml(t('Province', 'प्रदेश'))}</label>
        <select id="epi-prov-filter">
          ${provinces
            .map(
              (pr) =>
                `<option value="${escapeHtml(pr)}">${escapeHtml(pr === 'all' ? t('All Provinces', 'सबै प्रदेश') : `${pr} Province`)}</option>`
            )
            .join('')}
        </select>
      </div>
      <div class="field" style="flex:2 1 220px">
        <label for="epi-search-input">${escapeHtml(t('Search Inscription / Script / Patron / District', 'अभिलेख / लिपि / शासक / जिल्ला खोज्नुहोस्'))}</label>
        <input type="text" id="epi-search-input" placeholder="${escapeHtml(t('e.g., Brāhmī, Manadeva, Sinja, Dullu, Pratāp Malla, 1670…', 'उदाहरण: ब्राह्मी, मानदेव, सिञ्जा, दुल्लु, प्रताप मल्ल…'))}" />
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm" id="epi-csv-btn">⬇ CSV</button>
        <button type="button" class="btn btn-sm" id="epi-json-btn">⬇ JSON</button>
        <a class="btn btn-primary btn-sm" href="${escapeHtml(defaultIssueUrl)}" target="_blank" rel="noopener">
          + ${escapeHtml(t('Document Inscription', 'अभिलेख थप्नुहोस्'))}
        </a>
      </div>
    </div>

    <div class="split-60-40 mb-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHtml(t('77-District Nepal In-Situ Epigraphy Map', 'नेपालको ७७ जिल्ला स्थलगत शिलालेख नक्सा'))}</h3>
            <p class="card-subtitle">${escapeHtml(t('Click any colored epigraphic marker or district. Use + / − controls to zoom into Kathmandu Valley or Lumbini-Kapilbastu clusters.', 'रङ्गीन बिन्दु वा जिल्लामा क्लिक गर्नुहोस्। काठमाडौँ उपत्यका वा लुम्बिनी हेर्न + / − जुम प्रयोग गर्नुहोस्।'))}</p>
          </div>
          <span class="text-xs text-muted" id="epi-map-count"></span>
        </div>
        <div id="epi-map-container"></div>
      </div>

      <div class="card" id="epi-inspector-card"></div>
    </div>

    <div class="card mb-2" id="pratap-malla-spotlight" style="border-top:3px solid var(--gold)">
      <div class="card-header">
        <div>
          <span class="badge badge-gold mb-1">✦ ${escapeHtml(t('Interactive Epigraphic Spotlight · Jan 1654 CE (NS 774)', 'विशेष अभिलेख प्रदर्शनी · जनवरी १६५४ (ने.सं. ७७४)'))}</span>
          <h2 class="card-title">${escapeHtml(t('Pratāp Malla Multilingual Stone Inscription (Jala-droṇī) — All 15 Scripts Matrix', 'प्रताप मल्लको १५ लिपिको बहुभाषिक शिलालेख (जलद्रोणी) — सम्पूर्ण १५ लिपि विवरण'))}</h2>
          <p class="card-subtitle">${escapeHtml(t('Hanuman Dhoka Royal Palace, Kathmandu (27.7042°N, 85.3075°E) · Filter by script tradition or click any tile to inspect King Pratāp Malla’s exact epigraphic nomenclature, including the earliest stone Latin words in Nepal (AVTOMNE / WINTER / LHIVERT).', 'हनुमानढोका दरबार, काठमाडौँ · परम्परा अनुसार छान्नुहोस् वा कुनै पनि लिपिमा क्लिक गरी प्रताप मल्लले शिलामा उल्लेख गरेको नाम र विवरण हेर्नुहोस्।'))}</p>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-sm" id="pm-csv-btn">⬇ 15-Script CSV</button>
          <button type="button" class="btn btn-sm" id="pm-json-btn">⬇ JSON</button>
        </div>
      </div>
      <div class="chip-row mb-2" id="pm-tradition-chips"></div>
      <div class="grid-3" id="pm-matrix-grid"></div>
      <div id="pm-detail-strip" class="mt-2"></div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">${escapeHtml(t('Curated In-Situ Epigraphic Catalogue', 'प्रमाणित स्थलगत शिलालेख सूची'))}</h3>
          <p class="card-subtitle" id="epi-cards-subtitle"></p>
        </div>
      </div>
      <div class="grid-2" id="epi-cards-grid"></div>
    </div>
  `;

  const timelineSlot = root.querySelector('#epi-timeline-slot');
  const mapContainer = root.querySelector('#epi-map-container');
  const mapCountEl = root.querySelector('#epi-map-count');
  const inspectorEl = root.querySelector('#epi-inspector-card');
  const cardsGrid = root.querySelector('#epi-cards-grid');
  const cardsSubtitle = root.querySelector('#epi-cards-subtitle');

  const getFiltered = () =>
    allInscriptions.filter((ins) => {
      if (filterEra !== 'all' && ins.era !== filterEra) return false;
      if (filterProvince !== 'all' && ins.province !== filterProvince) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [
          ins.name,
          ins.nameNe,
          ins.dateDisplay,
          ins.originalDate,
          ins.era,
          ins.dynasty,
          ins.patron,
          ins.site,
          ins.district,
          ins.province,
          ...(ins.scripts || []),
          ...(ins.languages || []),
          ins.excerptTranslit,
          ins.significance,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  // Compute subtle visual coordinate separation ONLY when two landmarks share exact lat/lon (e.g., Dullu 981 & 1357 CE)
  function buildMapPoints(items) {
    const seen = new Map();
    return items.map((ins) => {
      const key = `${ins.lat.toFixed(3)},${ins.lon.toFixed(3)}`;
      const count = seen.get(key) || 0;
      seen.set(key, count + 1);
      const offsetLon = count === 0 ? 0 : (count % 2 === 1 ? 0.055 : -0.055) * Math.ceil(count / 2);
      const isSel = ins.id === selectedId;
      return {
        id: ins.id,
        lat: ins.lat,
        lon: ins.lon + offsetLon,
        label: ins.name.split('(')[0].trim(),
        showLabel: isSel || ins.id === 'lumbini-ashoka-249bce' || ins.id === 'sinja-aditya-malla-1321ce',
        radius: isSel ? 7.8 : 5.6,
        color: ERA_COLORS[ins.era] || '#9e3528',
        tooltipHtml: `
          <strong>${escapeHtml(t(ins.name, ins.nameNe))}</strong><br>
          <span style="color:var(--terracotta);font-weight:700">${escapeHtml(ins.dateDisplay)}</span> · ${escapeHtml(ins.era)}<br>
          <span style="color:var(--ink-muted)">${escapeHtml(ins.district)} (${escapeHtml(ins.province)}) · ${ins.lat.toFixed(4)}°N, ${ins.lon.toFixed(4)}°E</span><br>
          <span style="font-size:0.75rem">${escapeHtml((ins.scripts || []).slice(0, 2).join(', '))}${ins.scripts?.length > 2 ? ` (+${ins.scripts.length - 2})` : ''}</span>
        `,
        onClick: () => {
          selectedId = ins.id;
          syncView();
        },
      };
    });
  }

  const mapApi = await createNepalMap(mapContainer, {
    points: buildMapPoints(allInscriptions),
    legend: [
      { label: t('Mauryan (c. 249 BCE)', 'मौर्य (इ.पू. २४९)'), color: ERA_COLORS.Mauryan },
      { label: t('Licchavi (464–733 CE)', 'लिच्छवि (४६४–७३३)'), color: ERA_COLORS.Licchavi },
      { label: t('Khasa Malla (981–1357 CE)', 'खस मल्ल (९८१–१३५७)'), color: ERA_COLORS['Khasa Malla'] },
      { label: t('Malla (1637–1702 CE)', 'मल्ल (१६३७–१७०२)'), color: ERA_COLORS.Malla },
    ],
    colorByDistrict: (p) => {
      const hasMatch = getFiltered().some((i) => normDistrict(i.district) === normDistrict(p.name));
      return hasMatch ? 'var(--terracotta-soft)' : PROVINCE_COLORS[p.province] || '#e7dfd3';
    },
    onDistrictClick: (props) => {
      const match = getFiltered().find((i) => normDistrict(i.district) === normDistrict(props.name));
      if (match) {
        selectedId = match.id;
        syncView();
      }
    },
  });

  const SHORT_LABELS = {
    'lumbini-ashokan-pillar-249bce': 'Lumbini Pillar',
    'niglihawa-ashokan-pillar-249bce': 'Niglihawa',
    'gotihawa-ashokan-pillar-249bce': 'Gotihawa',
    'changu-narayan-manadeva-464ce': 'Changu Narayan',
    'harigaon-amsuvarman-606ce': 'Harigaon',
    'pashupati-jayadeva-733ce': 'Pashupati',
    'dullu-damupala-981ce': 'Dullu 981',
    'sinja-aditya-malla-1321ce': 'Sinja Valley',
    'dullu-prithvi-malla-1357ce': 'Dullu Pillar',
    'patan-krishna-mandir-1637ce': 'Krishna Mandir',
    'pratap-malla-15script-1654ce': '15-Script Stele',
    'rani-pokhari-trilingual-1670ce': 'Rani Pokhari',
    'nyatapola-bhupatindra-1702ce': 'Nyātapola',
  };

  function renderTimeline(items) {
    const events = items.map((ins) => ({
      id: ins.id,
      yearLabel: ins.yearCe < 0 ? `${Math.abs(ins.yearCe)} BCE` : `${ins.yearCe} CE`,
      shortLabel: SHORT_LABELS[ins.id] || ins.name.split(' ').slice(0, 2).join(' '),
      title: ins.name,
      color: ERA_COLORS[ins.era] || 'var(--terracotta)',
    }));
    timelineSlot.innerHTML = renderChronoTimeline({ events, selectedId });
    timelineSlot.querySelectorAll('[data-chrono-id]').forEach((node) => {
      node.addEventListener('click', () => {
        selectedId = node.dataset.chronoId;
        syncView();
      });
    });
  }

  function renderInspector(ins) {
    if (!ins) {
      inspectorEl.innerHTML = `<div class="empty-state">${escapeHtml(t('No inscription matches the current filter.', 'हालको छनौटमा कुनै अभिलेख भेटिएन।'))}</div>`;
      return;
    }
    const insIssueUrl = generateGitHubIssueUrl(
      'inscription-epigraphy.yml',
      `[Epigraphy Update] ${ins.name}`,
      { inscription_id: ins.id, district: ins.district, era: ins.era }
    );
    inspectorEl.innerHTML = `
      <div class="flex-between mb-1">
        <span class="badge ${getEraBadgeClass(ins.era)}">${escapeHtml(ins.era)}</span>
        <span class="badge badge-muted font-mono">${escapeHtml(ins.dateDisplay)}</span>
      </div>
      <h3 class="card-title">${escapeHtml(t(ins.name, ins.nameNe))}</h3>
      <p class="text-xs text-muted mb-1">
        <strong>${escapeHtml(ins.dynasty)}</strong> · ${escapeHtml(ins.patron)}<br>
        📍 ${escapeHtml(ins.site)} — <strong>${escapeHtml(ins.district)}</strong> (${escapeHtml(ins.province)} Province) · <span class="font-mono">${ins.lat.toFixed(4)}°N, ${ins.lon.toFixed(4)}°E</span>
      </p>

      <div class="glyph-specimen mb-1" style="font-size:1.12rem;letter-spacing:0.04em;text-align:left">
        <div class="text-xs text-muted mb-1" style="letter-spacing:0">${escapeHtml(t('Original Excerpt / Formula', 'मूल उद्धरण / सूत्र'))}</div>
        <div>${escapeHtml(ins.excerptOriginal)}</div>
        <div class="text-xs mt-1" style="font-style:italic;letter-spacing:0;color:var(--terracotta)">${escapeHtml(ins.excerptTranslit)}</div>
      </div>

      <p class="text-sm"><strong>${escapeHtml(t('Date Formula:', 'मूल मिति:'))}</strong> ${escapeHtml(ins.originalDate)}</p>
      <p class="text-sm"><strong>${escapeHtml(t('Medium:', 'माध्यम:'))}</strong> ${escapeHtml(ins.material)}</p>
      <p class="text-sm"><strong>${escapeHtml(t('Summary & Translation:', 'सार र अनुवाद:'))}</strong> ${escapeHtml(ins.excerptTranslation)}</p>
      <p class="text-sm"><strong>${escapeHtml(t('Historical Significance:', 'ऐतिहासिक महत्त्व:'))}</strong> ${escapeHtml(ins.significance)}</p>

      <div class="callout warn text-sm">
        <strong>${escapeHtml(t('Scholarly Note:', 'विद्वत् टिप्पणी:'))}</strong> ${escapeHtml(ins.scholarlyNote)}
      </div>

      <div class="flex-row mb-1">
        ${(ins.scripts || []).slice(0, 4).map((s) => `<span class="badge badge-lapis">${escapeHtml(s)}</span>`).join('')}
        ${ins.scripts?.length > 4 ? `<span class="badge badge-gold">+${ins.scripts.length - 4} ${escapeHtml(t('more scripts', 'थप लिपि'))}</span>` : ''}
      </div>
      <div class="flex-row mb-2">
        ${(ins.languages || []).map((l) => `<span class="badge badge-muted">${escapeHtml(l)}</span>`).join('')}
      </div>

      <div class="flex-row">
        <button type="button" class="btn btn-sm" id="epi-copy-cite">📋 ${escapeHtml(t('Copy Citation', 'उद्धरण कपी'))}</button>
        ${
          ins.externalUrl
            ? `<a class="btn btn-sm btn-lapis" href="${escapeHtml(ins.externalUrl)}" target="_blank" rel="noopener">↗ ${escapeHtml(t('Archive / UNESCO', 'अभिलेख / युनेस्को'))}</a>`
            : ''
        }
        <a class="btn btn-sm" href="${escapeHtml(insIssueUrl)}" target="_blank" rel="noopener">✎ ${escapeHtml(t('Suggest Edit', 'सुझाव'))}</a>
      </div>
      <div class="text-xs text-muted mt-1">${escapeHtml(ins.archiveRef)}</div>
    `;

    inspectorEl.querySelector('#epi-copy-cite')?.addEventListener('click', () => {
      copyText(formatInscriptionCitation(ins), t('Copied scholarly citation', 'अभिलेख उद्धरण कपी भयो'));
    });
  }

  function renderCards(items) {
    cardsSubtitle.textContent = t(
      `Showing ${items.length} of ${allInscriptions.length} verified in-situ monuments. Click any card to focus it on the map & inspector.`,
      `${allInscriptions.length} मध्ये ${formatNumber(items.length)} अभिलेख देखाइएको छ। नक्सामा हेर्न कुनै पनि कार्डमा क्लिक गर्नुहोस्।`
    );

    if (!items.length) {
      cardsGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${escapeHtml(t('No inscriptions match your search filter.', 'तपाईँको खोज अनुसार कुनै अभिलेख भेटिएन।'))}</div>`;
      return;
    }

    cardsGrid.innerHTML = items
      .map((ins) => {
        const isSel = ins.id === selectedId;
        return `
          <article class="card" data-ins-card="${escapeHtml(ins.id)}" style="cursor:pointer;${isSel ? 'border-color:var(--terracotta);box-shadow:0 0 0 2px var(--terracotta-soft)' : ''}">
            <div class="flex-between mb-1">
              <span class="badge ${getEraBadgeClass(ins.era)}">${escapeHtml(ins.era)} · ${escapeHtml(ins.dateDisplay)}</span>
              <span class="text-xs text-muted">${escapeHtml(ins.district)} (${escapeHtml(ins.province)})</span>
            </div>
            <h3 style="margin-bottom:0.25rem">${escapeHtml(t(ins.name, ins.nameNe))}</h3>
            <div class="text-xs text-muted mb-1">${escapeHtml(ins.patron)} · ${escapeHtml(ins.site)}</div>
            <div class="text-xs font-mono mb-1" style="color:var(--terracotta)">${escapeHtml(ins.excerptTranslit)}</div>
            <p class="text-sm mb-1">${escapeHtml(ins.significance)}</p>
            <div class="flex-between mt-1">
              <div class="flex-row">
                <span class="badge badge-lapis">${escapeHtml((ins.scripts || [])[0] || '')}${ins.scripts?.length > 1 ? ` +${ins.scripts.length - 1}` : ''}</span>
                <span class="badge badge-muted">${escapeHtml((ins.languages || [])[0] || '')}</span>
              </div>
              <span class="text-xs" style="color:var(--lapis);font-weight:700">${isSel ? escapeHtml(t('● Active on Map', '● नक्सामा सक्रिय')) : escapeHtml(t('Inspect →', 'हेर्नुहोस् →'))}</span>
            </div>
          </article>
        `;
      })
      .join('');

    cardsGrid.querySelectorAll('[data-ins-card]').forEach((card) => {
      card.addEventListener('click', () => {
        selectedId = card.dataset.insCard;
        syncView();
        inspectorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });
  }

  function renderPratapMatrix() {
    const traditions = ['all', ...Array.from(new Set(fifteenScripts.map((s) => s.tradition)))];
    const chipsEl = root.querySelector('#pm-tradition-chips');
    const gridEl = root.querySelector('#pm-matrix-grid');
    const stripEl = root.querySelector('#pm-detail-strip');

    chipsEl.innerHTML = traditions
      .map((tr) => {
        const count = tr === 'all' ? fifteenScripts.length : fifteenScripts.filter((s) => s.tradition === tr).length;
        return `<button type="button" class="chip${selectedTradition === tr ? ' active' : ''}" data-pm-trad="${escapeHtml(tr)}">${escapeHtml(tr === 'all' ? t('All 15 Scripts', 'सबै १५ लिपि') : tr)} (${count})</button>`;
      })
      .join('');

    chipsEl.querySelectorAll('[data-pm-trad]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedTradition = btn.dataset.pmTrad;
        renderPratapMatrix();
      });
    });

    const visible = selectedTradition === 'all' ? fifteenScripts : fifteenScripts.filter((s) => s.tradition === selectedTradition);
    if (!visible.some((s) => s.order === selectedMatrixOrder) && visible.length) {
      selectedMatrixOrder = visible[0].order;
    }

    gridEl.innerHTML = visible
      .map((sc) => {
        const active = sc.order === selectedMatrixOrder;
        const isEuro = sc.stoneLabel === 'phiriṅgī';
        return `
          <button type="button" class="card" data-pm-order="${sc.order}" style="text-align:left;cursor:pointer;padding:0.78rem 0.9rem;margin:0;${
            active
              ? 'border-color:var(--terracotta);background:var(--terracotta-soft)'
              : isEuro
                ? 'border-color:var(--gold)'
                : ''
          }">
            <div class="flex-between mb-1">
              <span class="badge ${isEuro ? 'badge-gold' : 'badge-terracotta'}">#${sc.order} · ${escapeHtml(sc.stoneLabel)}</span>
              <span class="text-xs text-muted">${escapeHtml(sc.stoneLabelNe)}</span>
            </div>
            <div style="font-weight:750;font-size:0.9rem;color:var(--ink)">${escapeHtml(sc.modernName)}</div>
            <div class="text-xs font-mono mt-1" style="color:var(--lapis)">${escapeHtml(sc.sample)}</div>
            <div class="text-xs text-muted mt-1">${escapeHtml(sc.tradition)}</div>
          </button>
        `;
      })
      .join('');

    gridEl.querySelectorAll('[data-pm-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMatrixOrder = Number(btn.dataset.pmOrder);
        renderPratapMatrix();
      });
    });

    const activeScript = fifteenScripts.find((s) => s.order === selectedMatrixOrder) || fifteenScripts[0];
    if (activeScript) {
      stripEl.innerHTML = `
        <div class="callout ${activeScript.stoneLabel === 'phiriṅgī' ? 'warn' : 'heritage'}">
          <div class="flex-between">
            <strong>#${activeScript.order} · ${escapeHtml(activeScript.stoneLabel)} (${escapeHtml(activeScript.stoneLabelNe)}) → ${escapeHtml(activeScript.modernName)}</strong>
            <span class="badge badge-lapis">${escapeHtml(activeScript.tradition)}</span>
          </div>
          <div class="font-mono mt-1" style="font-size:1.05rem;font-weight:700">${escapeHtml(activeScript.sample)}</div>
          <p class="text-sm mt-1 mb-0" style="color:var(--ink)">${escapeHtml(activeScript.note)}</p>
        </div>
      `;
    }
  }

  function syncView() {
    const filtered = getFiltered();
    if (!filtered.some((i) => i.id === selectedId)) {
      selectedId = filtered[0]?.id || null;
    }
    const active = filtered.find((i) => i.id === selectedId) || null;
    mapCountEl.textContent = `${formatNumber(filtered.length)} / ${formatNumber(allInscriptions.length)} ${t('markers', 'अभिलेख')}`;
    renderTimeline(filtered);
    renderInspector(active);
    renderCards(filtered);
    mapApi.update({
      points: buildMapPoints(filtered),
      selectedDistrict: active ? active.district : null,
    });
  }

  root.querySelector('#epi-era-filter').addEventListener('change', (e) => {
    filterEra = e.target.value;
    syncView();
  });
  root.querySelector('#epi-prov-filter').addEventListener('change', (e) => {
    filterProvince = e.target.value;
    syncView();
  });
  root.querySelector('#epi-search-input').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    syncView();
  });

  root.querySelector('#epi-csv-btn').addEventListener('click', () => {
    const rows = getFiltered().map((i) => ({
      id: i.id,
      name: i.name,
      dateDisplay: i.dateDisplay,
      yearCe: i.yearCe,
      originalDate: i.originalDate,
      era: i.era,
      dynasty: i.dynasty,
      patron: i.patron,
      site: i.site,
      district: i.district,
      province: i.province,
      lat: i.lat,
      lon: i.lon,
      scripts: i.scripts,
      languages: i.languages,
      excerptTranslit: i.excerptTranslit,
      archiveRef: i.archiveRef,
    }));
    downloadCSV('dharohar_nepal_inscriptions.csv', rows);
  });
  root.querySelector('#epi-json-btn').addEventListener('click', () => {
    downloadJSON('dharohar_nepal_inscriptions.json', { metadata: data.metadata, inscriptions: getFiltered() });
  });
  root.querySelector('#pm-csv-btn').addEventListener('click', () => {
    downloadCSV('pratap_malla_1654_15_scripts.csv', fifteenScripts);
  });
  root.querySelector('#pm-json-btn').addEventListener('click', () => {
    downloadJSON('pratap_malla_1654_15_scripts.json', {
      inscription: pratap?.name,
      date: pratap?.dateDisplay,
      coordinates: { lat: pratap?.lat, lon: pratap?.lon },
      scripts: fifteenScripts,
    });
  });

  renderPratapMatrix();
  syncView();
}

/* ============================================================================
   SUB-TAB 2: 14-SCRIPT UNICODE & PALEOGRAPHY WORKBENCH
   ============================================================================ */

function renderScriptsTab(root, data) {
  const allScripts = data.scripts || [];
  let filterMode = 'all';
  let query = '';

  const counts = {
    all: allScripts.length,
    encoded: allScripts.filter((s) => s.filterCategory === 'encoded' || s.filterCategory === 'unicode16').length,
    unicode16: allScripts.filter((s) => s.filterCategory === 'unicode16').length,
    pipeline: allScripts.filter((s) => s.filterCategory === 'pipeline').length,
  };

  root.innerHTML = `
    <div class="callout ecology mb-2">
      <strong>★ ${escapeHtml(t('Unicode 16.0 Milestone (September 2024):', 'युनिकोड १६.० को ऐतिहासिक उपलब्धि (सेप्टेम्बर २०२४):'))}</strong>
      ${escapeHtml(
        t(
          'Three living indigenous scripts of Nepal entered the international Unicode Standard simultaneously: Sunuwar (U+11BC0–U+11BFF), Gurung Khema (U+16100–U+1613F), and Kirat Rai (U+16D40–U+16D7F). Note: Devices without post-2024 Noto/OS fonts may display placeholder glyphs for Unicode 16.0 codepoints—exact scalar ranges and reference PDF charts are provided on every card.',
          'नेपालका तीन जीवन्त मौलिक लिपिहरू सुनुवार (U+11BC0–U+11BFF), गुरुङ खेमा (U+16100–U+1613F), र किरात राई (U+16D40–U+16D7F) युनिकोड १६.० मा सूचीकृत भएका छन्। २०२४ पछिको फन्ट नभएका उपकरणमा कोडपोइन्ट बक्स देखिन सक्ने हुँदा प्रत्येक कार्डमा पूर्ण कोडपोइन्ट विवरण र आधिकारिक चार्ट लिङ्क राखिएको छ।'
        )
      )}
    </div>

    <div class="filter-bar">
      <div class="field" style="flex:2 1 280px">
        <label>${escapeHtml(t('Encoding Status Filter', 'युनिकोड स्थिति छनौट'))}</label>
        <div class="chip-row" id="scr-filter-chips">
          <button type="button" class="chip active" data-scr-filter="all">${escapeHtml(t('All Scripts', 'सबै लिपि'))} (${counts.all})</button>
          <button type="button" class="chip" data-scr-filter="encoded">${escapeHtml(t('Encoded in Unicode', 'युनिकोडमा सूचीकृत'))} (${counts.encoded})</button>
          <button type="button" class="chip" data-scr-filter="unicode16">★ ${escapeHtml(t('Unicode 16.0 [2024]', 'युनिकोड १६.० [२०२४]'))} (${counts.unicode16})</button>
          <button type="button" class="chip" data-scr-filter="pipeline">${escapeHtml(t('Active Pipeline / Paleographic', 'प्रक्रियामा / पुरालिपि'))} (${counts.pipeline})</button>
        </div>
      </div>
      <div class="field" style="flex:1.4 1 210px">
        <label for="scr-search">${escapeHtml(t('Search Script / Language / Block', 'लिपि / भाषा / ब्लक खोज्नुहोस्'))}</label>
        <input type="text" id="scr-search" placeholder="${escapeHtml(t('e.g., Ranjana, Newa, U+16100, Limbu, Tirhuta…', 'उदाहरण: रञ्जना, नेवा, लिम्बू, तिरहुता…'))}" />
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm" id="scr-csv-btn">⬇ CSV</button>
        <button type="button" class="btn btn-sm" id="scr-json-btn">⬇ JSON</button>
      </div>
    </div>

    <div class="grid-2 mb-2" id="scr-cards-grid"></div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">${escapeHtml(t('Open Paleography, Fonts & Manuscript Portals', 'खुला पुरालिपि, फन्ट र पाण्डुलिपि अभिलेखहरू'))}</h3>
          <p class="card-subtitle">${escapeHtml(t('Primary scholarly & community infrastructure preserving Nepal’s historical and living scripts.', 'नेपालका ऐतिहासिक तथा जीवन्त लिपिहरूको संरक्षणमा सक्रिय प्रमुख खुला स्रोतहरू।'))}</p>
        </div>
      </div>
      <div class="grid-4">
        <div class="card" style="margin:0;background:var(--bg-subtle)">
          <span class="badge badge-gold mb-1">SIL OFL Font</span>
          <h4>Callijatra &amp; Nithya Ranjana</h4>
          <p class="text-xs">Community calligraphy revival &amp; free SIL Open Font License typeface for Rañjanā (supporting UTC L2/23-028).</p>
          <a class="btn btn-sm" href="https://callijatra.com/" target="_blank" rel="noopener">↗ callijatra.com</a>
        </div>
        <div class="card" style="margin:0;background:var(--bg-subtle)">
          <span class="badge badge-terracotta mb-1">UTC Pipeline</span>
          <h4>Rañjanā (L2/23-028) &amp; Bhujimol (L2/14-283)</h4>
          <p class="text-xs">Official Unicode Technical Committee proposals led by Nepal Lipi Guthi, Callijatra &amp; SEI (UC Berkeley).</p>
          <a class="btn btn-sm" href="https://www.unicode.org/L2/L2023/23028-ranjana-script.pdf" target="_blank" rel="noopener">↗ UTC L2/23-028 PDF</a>
        </div>
        <div class="card" style="margin:0;background:var(--bg-subtle)">
          <span class="badge badge-lapis mb-1">180,000+ MSS</span>
          <h4>Documenta Nepalica / NGMCP</h4>
          <p class="text-xs">Heidelberg Academy &amp; Hamburg cataloguing of Licchavi, Newa, Maithili, Tibetan, and Shah-era documents.</p>
          <a class="btn btn-sm" href="https://www.hadw-bw.de/en/research/research-center/documents-history-religion-and-law-pre-modern-nepal" target="_blank" rel="noopener">↗ Documenta Nepalica</a>
        </div>
        <div class="card" style="margin:0;background:var(--bg-subtle)">
          <span class="badge badge-malachite mb-1">Unicode 16.0</span>
          <h4>Unicode Official Code Charts</h4>
          <p class="text-xs">Verified code charts for Brāhmī, Newa, Devanāgarī, Tibetan, Limbu, Tirhuta, Lepcha, Kaithi, Sunuwar, Gurung Khema &amp; Kirat Rai.</p>
          <a class="btn btn-sm" href="https://www.unicode.org/charts/" target="_blank" rel="noopener">↗ unicode.org/charts</a>
        </div>
      </div>
    </div>
  `;

  const gridEl = root.querySelector('#scr-cards-grid');

  const getFiltered = () =>
    allScripts.filter((sc) => {
      if (filterMode === 'encoded' && sc.filterCategory !== 'encoded' && sc.filterCategory !== 'unicode16') return false;
      if (filterMode === 'unicode16' && sc.filterCategory !== 'unicode16') return false;
      if (filterMode === 'pipeline' && sc.filterCategory !== 'pipeline') return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = [
          sc.name,
          sc.nameNe,
          sc.nativeName,
          sc.lineage,
          sc.activePeriod,
          sc.regions,
          ...(sc.languages || []),
          sc.unicodeStatus,
          sc.unicodeBlock,
          sc.codepoints,
          sc.notes,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  function renderCards() {
    const items = getFiltered();
    if (!items.length) {
      gridEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${escapeHtml(t('No scripts match the active filter.', 'छनौट अनुसार कुनै लिपि भेटिएन।'))}</div>`;
      return;
    }

    gridEl.innerHTML = items
      .map(
        (sc) => `
        <article class="card" style="margin:0;${sc.filterCategory === 'unicode16' ? 'border-top:3px solid var(--malachite)' : ''}">
          <div class="flex-between mb-1">
            <div>
              <h3 style="margin:0">${escapeHtml(t(sc.name, sc.nameNe))}</h3>
              <div class="text-xs text-muted">${escapeHtml(sc.nativeName)}</div>
            </div>
            ${getScriptBadge(sc)}
          </div>

          <div class="glyph-specimen mb-2" title="${escapeHtml(sc.unicodeBlock)}">
            <div>${escapeHtml(sc.sampleGlyphs)}</div>
            <div class="text-xs font-mono text-muted mt-1" style="letter-spacing:0.02em">${escapeHtml(sc.unicodeBlock)}</div>
          </div>

          <div class="flex-row mb-1">
            <span class="badge badge-terracotta">${escapeHtml(sc.lineage)}</span>
            <span class="badge badge-muted">${escapeHtml(sc.activePeriod)}</span>
          </div>

          <p class="text-xs mb-1"><strong>${escapeHtml(t('Codepoints / Proposal:', 'कोडपोइन्ट / प्रस्ताव:'))}</strong> <span class="font-mono">${escapeHtml(sc.codepoints)}</span></p>
          <p class="text-xs mb-1"><strong>${escapeHtml(t('Regions:', 'क्षेत्र:'))}</strong> ${escapeHtml(sc.regions)}</p>
          <p class="text-xs mb-1"><strong>${escapeHtml(t('Languages:', 'भाषाहरू:'))}</strong> ${escapeHtml((sc.languages || []).join(', '))}</p>
          <p class="text-sm mb-2">${escapeHtml(sc.notes)}</p>

          <div class="flex-between">
            <button type="button" class="btn btn-sm" data-copy-glyph="${escapeHtml(sc.id)}">📋 ${escapeHtml(t('Copy Specimen', 'नमुना कपी'))}</button>
            ${
              sc.referenceUrl
                ? `<a class="btn btn-sm" href="${escapeHtml(sc.referenceUrl)}" target="_blank" rel="noopener">↗ ${escapeHtml(t('Code Chart / Spec', 'आधिकारिक चार्ट'))}</a>`
                : ''
            }
          </div>
        </article>
      `
      )
      .join('');

    gridEl.querySelectorAll('[data-copy-glyph]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sc = allScripts.find((s) => s.id === btn.dataset.copyGlyph);
        if (sc) copyText(`${sc.name} (${sc.unicodeBlock}): ${sc.sampleGlyphs}`, t(`Copied ${sc.name} specimen`, `${sc.nameNe || sc.name} नमुना कपी भयो`));
      });
    });
  }

  root.querySelectorAll('[data-scr-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      filterMode = btn.dataset.scrFilter;
      root.querySelectorAll('[data-scr-filter]').forEach((b) => b.classList.toggle('active', b === btn));
      renderCards();
    });
  });

  root.querySelector('#scr-search').addEventListener('input', (e) => {
    query = e.target.value;
    renderCards();
  });

  root.querySelector('#scr-csv-btn').addEventListener('click', () => {
    downloadCSV('dharohar_nepal_14_scripts_unicode.csv', getFiltered());
  });
  root.querySelector('#scr-json-btn').addEventListener('click', () => {
    downloadJSON('dharohar_nepal_14_scripts_unicode.json', { metadata: data.metadata, scripts: getFiltered() });
  });

  renderCards();
}

/* ============================================================================
   SUB-TAB 3: 124 LANGUAGES & VITALITY (NSO CENSUS 2021 + LANGUAGE COMMISSION)
   ============================================================================ */

async function renderLanguagesTab(root, data) {
  const families = data.families || [];
  const top15 = data.top15MotherTongues || [];
  const endangered = data.endangeredLanguages || [];
  const provRecs = data.provincialRecommendations || [];
  const archives = data.openArchives || [];
  const totalPopulation = data.metadata?.totalPopulation || 29164578;

  let top15Filter = 'all';
  let statusFilter = 'all';
  let endSearch = '';
  let selectedEndangeredId = endangered[0]?.id || null;

  const reconciledSum = families.reduce((acc, f) => acc + (Number(f.speakers) || 0), 0);
  const spokenLangsSum = families.reduce((acc, f) => acc + (Number(f.languagesCount) || 0), 0);

  root.innerHTML = `
    <div class="card mb-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('NSO Census 2021 — 6-Row Language Family Reconciliation', 'राष्ट्रिय जनगणना २०७८ — भाषा परिवार अनुसार पूर्ण मिलान'))}</h2>
          <p class="card-subtitle">${escapeHtml(t('All 5 genetic language families (124 spoken mother tongues) plus Nepali Sign Language, Others & Not Stated reconcile strictly to Nepal’s Census 2021 population of 29,164,578.', 'नेपालका ५ भाषा परिवारका १२४ मातृभाषा र साङ्केतिक/अन्य/नखुलेको सहित कुल जनसङ्ख्या २,९१,६४,५७८ सँग ठ्याक्कै मिलान।'))}</p>
        </div>
        <div class="flex-row">
          <span class="badge badge-malachite">✓ ${formatNumber(reconciledSum)} / ${formatNumber(totalPopulation)}</span>
          <button type="button" class="btn btn-sm" id="fam-csv-btn">⬇ CSV</button>
          <button type="button" class="btn btn-sm" id="fam-json-btn">⬇ JSON</button>
        </div>
      </div>

      <div class="mb-2" id="lang-stacked-bar"></div>

      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('Language Family', 'भाषा परिवार'))}</th>
              <th>${escapeHtml(t('Languages', 'भाषा सङ्ख्या'))}</th>
              <th>${escapeHtml(t('Speakers (Census 2021)', 'वक्ता सङ्ख्या (२०७८)'))}</th>
              <th>${escapeHtml(t('Share (%)', 'प्रतिशत'))}</th>
              <th>${escapeHtml(t('Key Languages & Breakdown', 'प्रमुख भाषा तथा विवरण'))}</th>
            </tr>
          </thead>
          <tbody>
            ${families
              .map(
                (f) => `
                <tr>
                  <td>
                    <span class="legend-item">
                      <span class="legend-swatch" style="background:${escapeHtml(f.color)}"></span>
                      <strong>${escapeHtml(t(f.name, f.nameNe))}</strong>
                    </span>
                  </td>
                  <td class="font-mono">${f.languagesCount > 0 ? formatNumber(f.languagesCount) : '—'}</td>
                  <td class="font-mono" style="font-weight:700">${formatNumber(f.speakers)}</td>
                  <td class="font-mono">${f.id === 'isolate' ? '<0.0001%' : `${f.sharePct.toFixed(2)}%`}</td>
                  <td class="text-xs text-muted">${escapeHtml(f.examples)}</td>
                </tr>
              `
              )
              .join('')}
            <tr style="background:var(--bg-subtle);font-weight:750">
              <td>${escapeHtml(t('Total Reconciled (Nepal Census 2021)', 'कुल प्रमाणित योग (राष्ट्रिय जनगणना २०७८)'))}</td>
              <td class="font-mono">${formatNumber(spokenLangsSum)}</td>
              <td class="font-mono">${formatNumber(reconciledSum)}</td>
              <td class="font-mono">100.00%</td>
              <td class="text-xs text-muted">${escapeHtml(t('Exact 100% reconciliation to NSO Census 2021 total population.', 'राष्ट्रिय तथ्याङ्क कार्यालय (NSO) जनगणना २०७८ सँग शतप्रतिशत मिलान।'))}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card mb-2">
      <div class="card-header">
        <div>
          <h3 class="card-title">${escapeHtml(t('Top 15 Mother Tongues of Nepal (NSO Census 2021)', 'नेपालका प्रमुख १५ मातृभाषाहरू (जनगणना २०७८)'))}</h3>
          <p class="card-subtitle">${escapeHtml(t('Combined share of Top 15 languages is 92.26% of Nepal’s population, leaving 109+ mother tongues in the remaining 7.74%.', 'शीर्ष १५ मातृभाषाले कुल जनसङ्ख्याको ९२.२६% ओगट्छन् भने बाँकी १०९+ भाषाहरू ७.७४% मा समेटिएका छन्।'))}</p>
        </div>
        <div class="flex-row">
          <div class="chip-row" id="top15-chips">
            <button type="button" class="chip active" data-t15="all">${escapeHtml(t('All Top 15', 'सबै १५'))}</button>
            <button type="button" class="chip" data-t15="Indo-European">${escapeHtml(t('Indo-European (10)', 'भारोपेली (१०)'))}</button>
            <button type="button" class="chip" data-t15="Sino-Tibetan">${escapeHtml(t('Sino-Tibetan (5)', 'भोट-बर्मेली (५)'))}</button>
          </div>
          <button type="button" class="btn btn-sm" id="t15-csv-btn">⬇ CSV</button>
          <button type="button" class="btn btn-sm" id="t15-json-btn">⬇ JSON</button>
        </div>
      </div>
      <div id="top15-chart-slot"></div>
    </div>

    <div class="callout warn mb-2">
      <strong>⚠ ${escapeHtml(t('Critical Methodological Caution — Self-Reported Heritage vs. Fluent L1 Speakers:', 'महत्त्वपूर्ण विधिगत सावधानी — स्व-घोषित पैतृक पहिचान बनाम धाराप्रवाह मातृभाषी वक्ता:'))}</strong>
      ${escapeHtml(data.metadata?.methodologyCaution || '')}
    </div>

    <div class="split-60-40 mb-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHtml(t('11 Critically Endangered & Vulnerable Languages Map', '११ अति सङ्कटापन्न तथा लोपोन्मुख भाषाको नक्सा'))}</h3>
            <p class="card-subtitle">${escapeHtml(t('Click any vitality marker or table row below to inspect core districts, UNESCO/EGIDS status, and fieldwork L1 verification notes.', 'कुनै पनि बिन्दु वा तालिका पङ्क्तिमा क्लिक गरी जिल्ला, युनेस्को स्थिति र स्थलगत टिप्पणी हेर्नुहोस्।'))}</p>
          </div>
        </div>
        <div id="endangered-map-container"></div>
      </div>

      <div class="card" id="endangered-detail-card"></div>
    </div>

    <div class="card mb-2">
      <div class="card-header">
        <div>
          <h3 class="card-title">${escapeHtml(t('Endangered & Vulnerable Languages Vitality Registry (11 Priority Languages)', 'सङ्कटापन्न तथा लोपोन्मुख भाषा जीवन्तता अभिलेख (११ प्राथमिकता भाषा)'))}</h3>
          <p class="card-subtitle">${escapeHtml(t('Filter by UNESCO/EGIDS vitality tier or search by district/family. Click a row to highlight on the Nepal map above.', 'जीवन्तता श्रेणी वा जिल्ला अनुसार खोज्नुहोस्। नक्सामा हेर्न कुनै पनि पङ्क्तिमा क्लिक गर्नुहोस्।'))}</p>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-sm" id="end-csv-btn">⬇ CSV</button>
          <button type="button" class="btn btn-sm" id="end-json-btn">⬇ JSON</button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="field" style="flex:2 1 280px">
          <label>${escapeHtml(t('Vitality Tier', 'जीवन्तता श्रेणी'))}</label>
          <div class="chip-row" id="end-status-chips">
            <button type="button" class="chip active" data-end-status="all">${escapeHtml(t('All (11)', 'सबै (११)'))}</button>
            <button type="button" class="chip" data-end-status="dormant">${escapeHtml(t('Dormant / Revitalizing', 'सुषुप्त / पुनर्जागरण'))}</button>
            <button type="button" class="chip" data-end-status="critical">${escapeHtml(t('Critically Endangered', 'अति सङ्कटापन्न'))}</button>
            <button type="button" class="chip" data-end-status="severe">${escapeHtml(t('Severely Endangered', 'गम्भीर सङ्कटापन्न'))}</button>
            <button type="button" class="chip" data-end-status="vulnerable">${escapeHtml(t('Definitely Endangered / Vulnerable', 'निश्चित सङ्कटापन्न'))}</button>
          </div>
        </div>
        <div class="field" style="flex:1 1 200px">
          <label for="end-search-input">${escapeHtml(t('Search Language / District / Family', 'भाषा / जिल्ला / परिवार खोज्नुहोस्'))}</label>
          <input type="text" id="end-search-input" placeholder="${escapeHtml(t('e.g., Kusunda, Dura, Dolakha, Kiranti…', 'उदाहरण: कुसुण्डा, दुरा, दोलखा…'))}" />
        </div>
      </div>

      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('Language', 'भाषा'))}</th>
              <th>${escapeHtml(t('Census 2021', 'जनगणना २०७८'))}</th>
              <th>${escapeHtml(t('Family', 'परिवार'))}</th>
              <th>${escapeHtml(t('Core Districts', 'प्रमुख जिल्ला'))}</th>
              <th>${escapeHtml(t('UNESCO / EGIDS Status', 'युनेस्को / EGIDS स्थिति'))}</th>
              <th>${escapeHtml(t('Heritage vs. Fluent L1 Caution', 'पैतृक बनाम L1 सावधानी'))}</th>
            </tr>
          </thead>
          <tbody id="end-table-body"></tbody>
        </table>
      </div>
    </div>

    <div class="card mb-2">
      <div class="card-header">
        <div>
          <h3 class="card-title">${escapeHtml(t('Language Commission of Nepal (Sept 2021) — Provincial Official Language Tracker', 'भाषा आयोग (भदौ २०७८) — प्रादेशिक सरकारी कामकाज भाषा सिफारिस र कार्यान्वयन'))}</h3>
          <p class="card-subtitle">${escapeHtml(t('Pursuant to Constitution of Nepal (2015) Article 7(2) & Article 287. Bagmati (Tamang & Nepalbhasha) and Gandaki (Magar & Gurung) have enacted official provincial language laws.', 'नेपालको संविधान धारा ७(२) र २८७ बमोजिम। बागमती (तामाङ र नेपालभाषा) र गण्डकी (मगर र गुरुङ) प्रदेशमा कानुन लागू भइसकेको छ।'))}</p>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-sm" id="prov-csv-btn">⬇ CSV</button>
          <button type="button" class="btn btn-sm" id="prov-json-btn">⬇ JSON</button>
        </div>
      </div>

      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('Province', 'प्रदेश'))}</th>
              <th>${escapeHtml(t('Recommended Official Languages', 'सिफारिस सरकारी कामकाज भाषा'))}</th>
              <th>${escapeHtml(t('Implementation Status', 'कार्यान्वयन स्थिति'))}</th>
              <th>${escapeHtml(t('Additional Regional Languages & Notes', 'थप क्षेत्रीय भाषा र टिप्पणी'))}</th>
            </tr>
          </thead>
          <tbody>
            ${provRecs
              .map(
                (pr) => `
                <tr style="${pr.enacted ? 'background:var(--malachite-soft)' : ''}">
                  <td><strong>${escapeHtml(t(`${pr.province} Province`, pr.provinceNe))}</strong></td>
                  <td>
                    <div class="flex-row">
                      ${(pr.recommendedLanguages || [])
                        .map((l) => `<span class="badge ${pr.enacted ? 'badge-malachite' : 'badge-lapis'}">${escapeHtml(l)}</span>`)
                        .join('')}
                    </div>
                  </td>
                  <td>
                    <span class="badge ${pr.enacted ? 'badge-malachite' : 'badge-gold'}">
                      ${pr.enacted ? '✓ ' : '⏳ '}${escapeHtml(pr.status)}
                    </span>
                  </td>
                  <td class="text-xs">
                    <div>${escapeHtml(pr.notes)}</div>
                    <div class="text-muted mt-1"><strong>${escapeHtml(t('Regional:', 'क्षेत्रीय:'))}</strong> ${escapeHtml(pr.additionalRegional)}</div>
                  </td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">${escapeHtml(t('Open Linguistic Archives & Documentation Repositories', 'खुला भाषिक अभिलेख र दस्तावेजीकरण भण्डार'))}</h3>
          <p class="card-subtitle">${escapeHtml(t('Direct links to primary open-access Himalayan audio, lexical, and manuscript repositories.', 'हिमाली भाषाहरूको खुला श्रव्य, शब्दकोश र पाण्डुलिपि भण्डारहरूको प्रत्यक्ष लिङ्क।'))}</p>
        </div>
      </div>
      <div class="grid-3">
        ${archives
          .map(
            (arc) => `
            <div class="card" style="margin:0;background:var(--bg-subtle)">
              <h4>${escapeHtml(arc.name)}</h4>
              <p class="text-xs">${escapeHtml(arc.scope)}</p>
              <a class="btn btn-sm" href="${escapeHtml(arc.url)}" target="_blank" rel="noopener">↗ ${escapeHtml(t('Open Archive', 'अभिलेख खोल्नुहोस्'))}</a>
            </div>
          `
          )
          .join('')}
      </div>
    </div>
  `;

  // 1. Render 6-Family Stacked Bar
  root.querySelector('#lang-stacked-bar').innerHTML = renderStackedBar({
    total: totalPopulation,
    height: 30,
    segments: families.map((f) => ({
      label: t(f.name, f.nameNe),
      value: f.speakers,
      displayValue: formatNumber(f.speakers),
      color: f.color,
    })),
  });

  // 2. Render Top 15 Bar Chart
  const top15Slot = root.querySelector('#top15-chart-slot');
  function renderTop15() {
    const items = (top15Filter === 'all' ? top15 : top15.filter((m) => m.family === top15Filter)).map((m) => ({
      label: `#${m.rank} ${t(m.name, m.nameNe)}`,
      sublabel: m.family,
      value: m.speakers,
      displayValue: `${formatNumber(m.speakers)} (${m.sharePct.toFixed(2)}%)`,
      color: m.family === 'Sino-Tibetan' ? 'var(--lapis)' : 'var(--terracotta)',
    }));
    top15Slot.innerHTML = renderBarChart({ items, maxVal: top15[0]?.speakers || 13084457 });
  }
  renderTop15();

  root.querySelectorAll('[data-t15]').forEach((btn) => {
    btn.addEventListener('click', () => {
      top15Filter = btn.dataset.t15;
      root.querySelectorAll('[data-t15]').forEach((b) => b.classList.toggle('active', b === btn));
      renderTop15();
    });
  });

  // 3. Endangered Languages Interactive Map & Table
  const endMapContainer = root.querySelector('#endangered-map-container');
  const endDetailEl = root.querySelector('#endangered-detail-card');
  const endTbody = root.querySelector('#end-table-body');

  const getFilteredEndangered = () =>
    endangered.filter((lang) => {
      if (statusFilter !== 'all' && lang.statusCategory !== statusFilter) return false;
      if (endSearch.trim()) {
        const q = endSearch.trim().toLowerCase();
        const hay = [
          lang.name,
          lang.nameNe,
          lang.family,
          lang.province,
          ...(lang.coreDistricts || []),
          lang.unescoStatus,
          lang.egids,
          lang.dataCaution,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  function buildEndangeredPoints(items) {
    return items.map((lang) => {
      const isSel = lang.id === selectedEndangeredId;
      return {
        id: lang.id,
        lat: lang.lat,
        lon: lang.lon,
        label: lang.name.split('(')[0].trim(),
        showLabel: true,
        radius: isSel ? 8 : 5.8,
        color: VITALITY_COLORS[lang.statusCategory] || '#9e3528',
        tooltipHtml: `
          <strong>${escapeHtml(t(lang.name, lang.nameNe))}</strong> (${escapeHtml(lang.family)})<br>
          <span style="color:var(--terracotta);font-weight:700">${formatNumber(lang.speakers2021)} ${escapeHtml(t('Census 2021', 'जनगणना २०७८'))}</span><br>
          <span>${escapeHtml(lang.unescoStatus)}</span><br>
          <span style="color:var(--ink-muted)">${escapeHtml((lang.coreDistricts || []).join(', '))}</span>
        `,
        onClick: () => {
          selectedEndangeredId = lang.id;
          syncEndangered();
        },
      };
    });
  }

  const endMapApi = await createNepalMap(endMapContainer, {
    points: buildEndangeredPoints(endangered),
    legend: [
      { label: t('Dormant / Revitalizing (Dura)', 'सुषुप्त / पुनर्जागरण (दुरा)'), color: VITALITY_COLORS.dormant },
      { label: t('Critically Endangered', 'अति सङ्कटापन्न'), color: VITALITY_COLORS.critical },
      { label: t('Severely Endangered', 'गम्भीर सङ्कटापन्न'), color: VITALITY_COLORS.severe },
      { label: t('Definitely Endangered / Vulnerable', 'निश्चित सङ्कटापन्न'), color: VITALITY_COLORS.vulnerable },
    ],
    colorByDistrict: (p) => {
      const activeLang = endangered.find((l) => l.id === selectedEndangeredId);
      if (activeLang && (activeLang.coreDistricts || []).some((d) => normDistrict(d) === normDistrict(p.name))) {
        return 'var(--terracotta-soft)';
      }
      return PROVINCE_COLORS[p.province] || '#e7dfd3';
    },
    onDistrictClick: (props) => {
      const match = getFilteredEndangered().find((l) =>
        (l.coreDistricts || []).some((d) => normDistrict(d) === normDistrict(props.name))
      );
      if (match) {
        selectedEndangeredId = match.id;
        syncEndangered();
      }
    },
  });

  function renderEndangeredDetail(lang) {
    if (!lang) {
      endDetailEl.innerHTML = `<div class="empty-state">${escapeHtml(t('No endangered language matches your filter.', 'छनौट अनुसार कुनै भाषा भेटिएन।'))}</div>`;
      return;
    }
    const badgeCls = VITALITY_BADGES[lang.statusCategory] || 'badge-terracotta';
    endDetailEl.innerHTML = `
      <div class="flex-between mb-1">
        <span class="badge ${badgeCls}">${escapeHtml(lang.unescoStatus)}</span>
        <span class="badge badge-muted font-mono">EGIDS ${escapeHtml(lang.egids)}</span>
      </div>
      <h3 class="card-title">${escapeHtml(t(lang.name, lang.nameNe))}</h3>
      <p class="text-xs text-muted mb-2">${escapeHtml(lang.family)} · ${escapeHtml(lang.province)} Province</p>

      <div class="kpi-grid mb-2" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:0.85rem">
        <div class="kpi-card" style="padding:0.65rem 0.75rem">
          <div class="kpi-label">${escapeHtml(t('NSO Census 2021', 'जनगणना २०७८'))}</div>
          <div class="kpi-value" style="font-size:1.25rem">${formatNumber(lang.speakers2021)}</div>
          <div class="kpi-note">${escapeHtml(t('Self-reported mother tongue', 'स्व-घोषित मातृभाषा'))}</div>
        </div>
        <div class="kpi-card lapis" style="padding:0.65rem 0.75rem">
          <div class="kpi-label">${escapeHtml(t('Core Districts', 'प्रमुख जिल्ला'))}</div>
          <div class="kpi-value" style="font-size:0.95rem;line-height:1.25">${escapeHtml((lang.coreDistricts || []).join(', '))}</div>
          <div class="kpi-note font-mono">${lang.lat.toFixed(3)}°N, ${lang.lon.toFixed(3)}°E</div>
        </div>
      </div>

      <div class="callout ${lang.statusCategory === 'dormant' ? 'danger' : 'warn'} text-sm">
        <strong>${escapeHtml(t('Fieldwork & Data Caution:', 'स्थलगत भाषिक सावधानी:'))}</strong>
        ${escapeHtml(lang.dataCaution)}
      </div>

      <div class="flex-row mt-1">
        <span class="text-xs text-muted"><strong>${escapeHtml(t('Documented in:', 'अभिलेख भण्डार:'))}</strong></span>
        ${(lang.archiveLinks || []).map((a) => `<span class="badge badge-lapis">${escapeHtml(a)}</span>`).join('')}
      </div>
    `;
  }

  function syncEndangered() {
    const items = getFilteredEndangered();
    if (!items.some((l) => l.id === selectedEndangeredId)) {
      selectedEndangeredId = items[0]?.id || null;
    }
    const active = items.find((l) => l.id === selectedEndangeredId) || null;
    renderEndangeredDetail(active);
    endMapApi.update({
      points: buildEndangeredPoints(items),
      selectedDistrict: active?.coreDistricts?.[0] || null,
    });

    if (!items.length) {
      endTbody.innerHTML = `<tr><td colspan="6" class="text-muted" style="text-align:center;padding:1.25rem">${escapeHtml(t('No matching languages found.', 'कुनै भाषा भेटिएन।'))}</td></tr>`;
      return;
    }

    endTbody.innerHTML = items
      .map((lang) => {
        const isSel = lang.id === selectedEndangeredId;
        const badgeCls = VITALITY_BADGES[lang.statusCategory] || 'badge-terracotta';
        return `
          <tr data-end-row="${escapeHtml(lang.id)}" style="cursor:pointer;${isSel ? 'background:var(--terracotta-soft)' : ''}">
            <td><strong>${escapeHtml(t(lang.name, lang.nameNe))}</strong><div class="text-xs text-muted">${escapeHtml(lang.province)}</div></td>
            <td class="font-mono" style="font-weight:700">${formatNumber(lang.speakers2021)}</td>
            <td class="text-xs">${escapeHtml(lang.family)}</td>
            <td class="text-xs">${escapeHtml((lang.coreDistricts || []).join(', '))}</td>
            <td>
              <span class="badge ${badgeCls}">${escapeHtml(lang.unescoStatus)}</span>
              <div class="text-xs text-muted mt-1 font-mono">EGIDS ${escapeHtml(lang.egids)}</div>
            </td>
            <td class="text-xs">${escapeHtml(lang.dataCaution)}</td>
          </tr>
        `;
      })
      .join('');

    endTbody.querySelectorAll('[data-end-row]').forEach((row) => {
      row.addEventListener('click', () => {
        selectedEndangeredId = row.dataset.endRow;
        syncEndangered();
        endDetailEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });
  }

  root.querySelectorAll('[data-end-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      statusFilter = btn.dataset.endStatus;
      root.querySelectorAll('[data-end-status]').forEach((b) => b.classList.toggle('active', b === btn));
      syncEndangered();
    });
  });

  root.querySelector('#end-search-input').addEventListener('input', (e) => {
    endSearch = e.target.value;
    syncEndangered();
  });

  // Export buttons
  root.querySelector('#fam-csv-btn').addEventListener('click', () => {
    downloadCSV('nepal_census2021_language_families.csv', families);
  });
  root.querySelector('#fam-json-btn').addEventListener('click', () => {
    downloadJSON('nepal_census2021_language_families.json', { metadata: data.metadata, families });
  });
  root.querySelector('#t15-csv-btn').addEventListener('click', () => {
    downloadCSV('nepal_census2021_top15_mother_tongues.csv', top15);
  });
  root.querySelector('#t15-json-btn').addEventListener('click', () => {
    downloadJSON('nepal_census2021_top15_mother_tongues.json', { metadata: data.metadata, top15MotherTongues: top15 });
  });
  root.querySelector('#end-csv-btn').addEventListener('click', () => {
    downloadCSV('nepal_endangered_languages_vitality.csv', getFilteredEndangered());
  });
  root.querySelector('#end-json-btn').addEventListener('click', () => {
    downloadJSON('nepal_endangered_languages_vitality.json', {
      methodologyCaution: data.metadata?.methodologyCaution,
      endangeredLanguages: getFilteredEndangered(),
    });
  });
  root.querySelector('#prov-csv-btn').addEventListener('click', () => {
    downloadCSV('language_commission_provincial_recommendations.csv', provRecs);
  });
  root.querySelector('#prov-json-btn').addEventListener('click', () => {
    downloadJSON('language_commission_provincial_recommendations.json', provRecs);
  });

  syncEndangered();
}

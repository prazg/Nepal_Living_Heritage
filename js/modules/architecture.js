/**
 * Dharohar Nepal · Architecture, Hiti Water Commons, Pan-Nepal Monuments & Heritage Hazards Hub
 * Sub-tabs:
 *   - hiti: Hiti Water Commons, Interactive Cross-Section, KVWSMB 2019, NGOFUWS 5-Muni, Rajkulo & 363 Bahas
 *   - monuments: Interactive 77-District Map of UNESCO WHS, 15 Tentative Sites & Pan-Nepal Regional Monuments + Live Wikipedia/UNESCO APIs
 *   - typology: 8 Architectural Typologies Visual Key, 2015 Gorkha Quake 920-Monument Tracker & Aug 16 2024 Thame GLOF ICH Dossier
 */

import {
  loadJson,
  t,
  escapeHtml,
  formatNumber,
  downloadCSV,
  downloadJSON,
  generateGitHubIssueUrl,
  ECOSYSTEM_LINKS,
  PROVINCE_COLORS,
  fetchWikipediaSummary,
  fetchUnescoNepal,
  showToast,
} from '../core/heritageCore.js';
import { createNepalMap } from '../core/mapEngine.js';
import { renderOpenSites } from './openSites.js';
import {
  renderBarChart,
  renderStackedBar,
  renderChronoTimeline,
  renderHitiCrossSection,
} from '../core/charts.js';

const VALID_SUBTABS = new Set(['hiti', 'monuments', 'typology']);

const ALL_PROVINCES = [
  'Koshi',
  'Madhesh',
  'Bagmati',
  'Gandaki',
  'Lumbini',
  'Karnali',
  'Sudurpashchim',
];

function normalizeProvince(p) {
  if (!p) return '';
  const clean = String(p).trim().toLowerCase();
  if (clean === 'sudurpaschim' || clean === 'sudurpashchim') return 'sudurpashchim';
  return clean;
}

function normalizeDistrict(d) {
  return String(d || '')
    .trim()
    .toLowerCase()
    .replace(/kabhrepalanchok/, 'kavrepalanchok')
    .replace(/kapilbastu/, 'kapilvastu')
    .replace(/makawanpur/, 'makwanpur');
}

function getLensNote(lens) {
  const map = {
    researcher: {
      en: 'Researcher Lens: Curated scholarly baselines (KVWSMB 2019, NGOFUWS, Locke 1985, DANAM, DoA/NRA) are strictly separated from live CORS Wikipedia/UNESCO lookups and exportable as CSV/JSON.',
      ne: 'अनुसन्धानकर्ता दृष्टिकोण: प्रमाणित आधारभूत तथ्याङ्कहरू (KVWSMB 2019, Locke 1985, DANAM, DoA) प्रत्यक्ष विकिपिडिया/युनेस्को API भन्दा अलग देखाइएका छन् र CSV/JSON मा निर्यात गर्न सकिन्छ।',
    },
    architect: {
      en: 'Architect & Conservator Lens: Inspect shallow-aquifer hiti filter stratigraphy, mortarless Khas Malla dry-stone devals, seismic timber ring-beams, and post-2015 traditional vs. RCC lessons.',
      ne: 'वास्तुकार दृष्टिकोण: हिति छनौट तह, खस मल्ल ढुङ्गे देवल, भूकम्प प्रतिरोधी काठ-ईंटा जोडाइ र २०७२ पछिका परम्परागत पुनःनिर्माण अभ्यासहरू अवलोकन गर्नुहोस्।',
    },
    community: {
      en: 'Community & Guthi Lens: Document dry or flowing neighbourhood hitis, track Sithi Nakha recharge stewardship, and submit local monument hazard alerts via open GitHub templates.',
      ne: 'समुदाय / गुठी दृष्टिकोण: स्थानीय हितिको अवस्था अभिलेखीकरण गर्नुहोस्, सिथि नखः सरसफाइ परम्परा बुझ्नुहोस् र खुला GitHub मार्फत स्मारक जोखिम रिपोर्ट पठाउनुहोस्।',
    },
    student: {
      en: 'Student & Educator Lens: Explore how Nepal’s 8 vernacular & monumental styles adapt from 42 °C Tarai heat to 4,300 m trans-Himalayan valleys and active Himalayan faults.',
      ne: 'विद्यार्थी दृष्टिकोण: तराईको गर्मीदेखि ४,३०० मिटर हिमाली भेगसम्म नेपालका ८ वास्तुशैलीले जलवायु र भूकम्पसँग कसरी अनुकूलन गरे भनेर अध्ययन गर्नुहोस्।',
    },
    policymaker: {
      en: 'Policymaker & Palika Lens: Track AMPA 1956 (2013 BS) mandates, shallow-aquifer basement bylaws, UNESCO 47 COM 8B.19 Tilaurakot guidance, and GLOF valley-floor zoning.',
      ne: 'नीति निर्माता / पालिका दृष्टिकोण: प्राचीन स्मारक संरक्षण ऐन २०१३, भूमिगत जल पुनर्भरण मापदण्ड, युनेस्को 47 COM 8B.19 र हिमताल बाढी क्षेत्र निर्धारण अध्ययन गर्नुहोस्।',
    },
  };
  return map[lens] || null;
}

function typologySilhouetteSvg(id) {
  const stroke = 'var(--terracotta)';
  const accent = 'var(--gold)';
  const fill = 'var(--terracotta-soft)';
  const shapes = {
    pagoda: `
      <rect x="20" y="64" width="60" height="8" fill="${stroke}" opacity="0.75"/>
      <rect x="26" y="56" width="48" height="8" fill="${stroke}"/>
      <rect x="34" y="42" width="32" height="14" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
      <polygon points="22,43 50,31 78,43" fill="${stroke}"/>
      <rect x="38" y="25" width="24" height="8" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
      <polygon points="28,27 50,16 72,27" fill="${stroke}"/>
      <polygon points="36,16 50,7 64,16" fill="${stroke}"/>
      <line x1="50" y1="2" x2="50" y2="8" stroke="${accent}" stroke-width="2.4"/>
    `,
    shikhara: `
      <rect x="22" y="64" width="56" height="8" fill="${stroke}"/>
      <path d="M32,64 Q34,26 50,10 Q66,26 68,64 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <path d="M40,64 Q42,34 50,18 Q58,34 60,64" fill="none" stroke="${stroke}" stroke-width="1.2" opacity="0.65"/>
      <rect x="44" y="47" width="12" height="17" rx="5" fill="${stroke}" opacity="0.8"/>
      <circle cx="50" cy="8" r="3.5" fill="${accent}"/>
    `,
    stupa: `
      <rect x="16" y="64" width="68" height="8" fill="${stroke}" opacity="0.8"/>
      <path d="M22,64 A28,26 0 0,1 78,64 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <rect x="42" y="30" width="16" height="9" fill="${accent}" stroke="${stroke}" stroke-width="1.3"/>
      <polygon points="44,30 50,10 56,30" fill="${accent}"/>
      <circle cx="50" cy="7" r="2.6" fill="${stroke}"/>
    `,
    baha: `
      <rect x="14" y="24" width="72" height="48" fill="none" stroke="${stroke}" stroke-width="2.2"/>
      <rect x="26" y="34" width="48" height="28" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
      <circle cx="50" cy="48" r="5" fill="${accent}" stroke="${stroke}" stroke-width="1.3"/>
      <rect x="44" y="20" width="12" height="6" fill="${stroke}"/>
      <line x1="46" y1="72" x2="54" y2="72" stroke="var(--surface)" stroke-width="3.5"/>
    `,
    deval: `
      <rect x="28" y="64" width="44" height="8" fill="${stroke}"/>
      <path d="M34,64 L36,24 L50,13 L64,24 L66,64 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <line x1="35" y1="36" x2="65" y2="36" stroke="${stroke}" stroke-width="1" stroke-dasharray="3,2"/>
      <line x1="35" y1="48" x2="65" y2="48" stroke="${stroke}" stroke-width="1" stroke-dasharray="3,2"/>
      <ellipse cx="50" cy="11" rx="8" ry="3.2" fill="${accent}" stroke="${stroke}" stroke-width="1.2"/>
    `,
    gomba: `
      <path d="M10,72 L24,48 L78,48 L90,72 Z" fill="var(--bg-subtle)" stroke="${stroke}" stroke-width="1.2"/>
      <polygon points="28,48 32,20 68,20 72,48" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <rect x="30" y="17" width="40" height="4" fill="${stroke}"/>
      <rect x="39" y="28" width="6" height="8" fill="${stroke}"/>
      <rect x="55" y="28" width="6" height="8" fill="${stroke}"/>
      <rect x="46" y="37" width="8" height="11" fill="${accent}"/>
    `,
    gadhi: `
      <path d="M8,72 L28,42 L72,42 L92,72 Z" fill="var(--bg-subtle)" stroke="${stroke}" stroke-width="1.2"/>
      <path d="M26,42 L26,28 L34,28 L34,33 L42,33 L42,28 L58,28 L58,33 L66,33 L66,28 L74,28 L74,42 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <line x1="50" y1="12" x2="50" y2="28" stroke="${stroke}" stroke-width="1.8"/>
      <polygon points="50,12 63,16 50,21" fill="${accent}"/>
    `,
    tharu: `
      <rect x="16" y="46" width="68" height="24" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
      <polygon points="8,48 22,26 78,26 92,48" fill="${stroke}" opacity="0.88"/>
      <line x1="28" y1="48" x2="28" y2="70" stroke="${stroke}" stroke-width="2"/>
      <line x1="50" y1="48" x2="50" y2="70" stroke="${stroke}" stroke-width="2"/>
      <line x1="72" y1="48" x2="72" y2="70" stroke="${stroke}" stroke-width="2"/>
      <circle cx="39" cy="58" r="3.5" fill="${accent}"/>
      <circle cx="61" cy="58" r="3.5" fill="${accent}"/>
    `,
  };
  return `<svg viewBox="0 0 100 78" width="76" height="58" aria-hidden="true" style="flex-shrink:0">${shapes[id] || shapes.pagoda}</svg>`;
}

/* ==========================================================================
   MAIN EXPORTED ENTRYPOINT
   ========================================================================== */

export async function renderArchitectureHub(container, ctx = {}) {
  const activeTab = VALID_SUBTABS.has(ctx.subTab) ? ctx.subTab : 'hiti';
  const lens = ctx.state?.lens || 'all';

  const [hitiData, monumentsData, typologyData] = await Promise.all([
    loadJson('./data/architecture/hiti_water_commons.json'),
    loadJson('./data/architecture/monuments_unesco.json'),
    loadJson('./data/architecture/typology_hazards.json'),
  ]);

  const lensNote = getLensNote(lens);

  container.innerHTML = `
    <section class="hero-banner">
      <div class="hero-eyebrow">
        <span>🏛</span>
        <span>${escapeHtml(t('Pillar II · Built Heritage, Hydraulics & Hazards', 'स्तम्भ २ · वास्तुकला, जल सम्पदा र जोखिम'))}</span>
      </div>
      <h1>${escapeHtml(t('Architecture, Hiti Water Commons & Pan-Nepal Monuments', 'वास्तुकला, हिति जल सम्पदा र अखिल नेपाल स्मारक'))}</h1>
      <p>${escapeHtml(
        t(
          'From 570 CE Licchavi stone spouts and 363 Newar monastic courtyards to Khas Malla dry-stone devals, Trans-Himalayan gombas, Tarai brick citadels, post-2015 seismic reconstruction, and the 2024 Thame GLOF climate-heritage response across all 7 provinces.',
          'सन् ५७० को लिच्छविकालीन मङ्गः हिति र ३६३ विहार चोकदेखि खस मल्ल ढुङ्गे देवल, हिमाली गुम्बा, तराईका पुरातात्विक गढी, २०७२ भूकम्प पुनःनिर्माण र २०८१ थामे हिमताल बाढीसम्म नेपालका सातै प्रदेशको जीवन्त वास्तु अध्ययन।'
        )
      )}</p>
      <div class="hero-actions">
        <a class="btn btn-gold btn-sm" href="${ECOSYSTEM_LINKS.danam}" target="_blank" rel="noopener">
          ↗ ${escapeHtml(t('DANAM Heidelberg Archive', 'DANAM हाइडलवर्ग अभिलेख'))}
        </a>
        <a class="btn btn-sm" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.3)" href="${ECOSYSTEM_LINKS.openObservatory}" target="_blank" rel="noopener">
          💧 ${escapeHtml(t('Open Observatory Springsheds', 'खुला जलस्रोत वेधशाला'))}
        </a>
        <a class="btn btn-sm" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.3)" href="${ECOSYSTEM_LINKS.quakeWatch}" target="_blank" rel="noopener">
          🌋 ${escapeHtml(t('Nepal Quake Watch', 'नेपाल भूकम्प निगरानी'))}
        </a>
      </div>
    </section>

    <section class="kpi-grid" aria-label="${escapeHtml(t('Architecture & Hazard Key Indicators', 'वास्तुकला तथा जोखिम प्रमुख सूचकहरू'))}">
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t('UNESCO World Heritage', 'युनेस्को विश्व सम्पदा'))}</div>
        <div class="kpi-value">${escapeHtml(t('4 listed + 15 tentative', '४ सूचीकृत + १५ सम्भावित'))}</div>
        <div class="kpi-note">${escapeHtml(t('Kathmandu Valley, Lumbini, Chitwan, Sagarmatha', 'काठमाडौं उपत्यका, लुम्बिनी, चितवन, सगरमाथा'))}</div>
      </div>
      <div class="kpi-card gold">
        <div class="kpi-label">${escapeHtml(t('DANAM Open Inventory', 'DANAM खुला अभिलेख'))}</div>
        <div class="kpi-value">${escapeHtml(formatNumber(monumentsData.archives.danam.monumentsCount))}+</div>
        <div class="kpi-note">${escapeHtml(t('>2,500 inscriptions · >8,000 objects', '>२,५०० अभिलेख · >८,००० कलावस्तु'))}</div>
      </div>
      <div class="kpi-card lapis">
        <div class="kpi-label">${escapeHtml(t('Valley Stone Spouts', 'उपत्यकाका ढुङ्गेधारा (हिति)'))}</div>
        <div class="kpi-value">${escapeHtml(formatNumber(hitiData.kvwsmb2019.hitis.total))}</div>
        <div class="kpi-note">${escapeHtml(t('224 still flowing (KVWSMB, 2019)', '२२४ अझै चालु (KVWSMB, २०१९)'))}</div>
      </div>
      <div class="kpi-card malachite">
        <div class="kpi-label">${escapeHtml(t('Bahas & Bahis', 'बहाः र बही विहार'))}</div>
        <div class="kpi-value">${escapeHtml(formatNumber(hitiData.urbanCommons.locke1985Bahas.total))}</div>
        <div class="kpi-note">${escapeHtml(t('Locke (1985) · >400 Phalchas mapped', 'लोक (१९८५) · >४०० फल्चा अभिलेखित'))}</div>
      </div>
      <div class="kpi-card vermilion">
        <div class="kpi-label">${escapeHtml(t('2015 Quake Monuments', '२०७२ भूकम्प क्षति स्मारक'))}</div>
        <div class="kpi-value">${escapeHtml(formatNumber(typologyData.quake2015.totalDamaged))}</div>
        <div class="kpi-note">${escapeHtml(t(`Damaged across ${typologyData.quake2015.affectedDistricts} districts`, `${formatNumber(typologyData.quake2015.affectedDistricts)} जिल्लामा क्षति`))}</div>
      </div>
      <div class="kpi-card malachite">
        <div class="kpi-label">${escapeHtml(t('Post-2015 Rebuilt', 'पुनःनिर्माण प्रगति'))}</div>
        <div class="kpi-value">${escapeHtml(formatNumber(typologyData.quake2015.doaProgressAug2026.rebuiltCount))}</div>
        <div class="kpi-note">${escapeHtml(t('Of 920, by August 2026', '९२० मध्ये, अगस्ट २०२६ सम्म'))}</div>
      </div>
    </section>

    ${
      lensNote
        ? `<div class="callout heritage"><strong>${escapeHtml(t('Active Audience Lens', 'सक्रिय दृष्टिकोण'))}:</strong> ${escapeHtml(t(lensNote.en, lensNote.ne))}</div>`
        : ''
    }

    <nav class="subnav" role="tablist" aria-label="${escapeHtml(t('Architecture Sub-Sections', 'वास्तुकला उप-खण्डहरू'))}">
      <button type="button" role="tab" aria-selected="${activeTab === 'hiti'}" class="subnav-btn${activeTab === 'hiti' ? ' active' : ''}" data-subtab="hiti">
        💧 ${escapeHtml(t('Hiti Water Commons & Bahas', 'हिति जल सम्पदा र विहार'))}
      </button>
      <button type="button" role="tab" aria-selected="${activeTab === 'monuments'}" class="subnav-btn${activeTab === 'monuments' ? ' active' : ''}" data-subtab="monuments">
        🗺 ${escapeHtml(t('Pan-Nepal Monuments & UNESCO Map', 'अखिल नेपाल स्मारक र युनेस्को नक्सा'))}
      </button>
      <button type="button" role="tab" aria-selected="${activeTab === 'typology'}" class="subnav-btn${activeTab === 'typology' ? ' active' : ''}" data-subtab="typology">
        🏔 ${escapeHtml(t('8 Typologies, 2015 Quake & 2024 Thame GLOF', '८ वास्तुशैली, २०७२ भूकम्प र थामे बाढी'))}
      </button>
    </nav>

    <div id="arch-subtab-root"></div>
  `;

  container.querySelectorAll('.subnav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.subtab;
      if (typeof ctx.navigate === 'function') {
        ctx.navigate('architecture', next);
      } else {
        renderArchitectureHub(container, { ...ctx, subTab: next });
      }
    });
  });

  const subRoot = container.querySelector('#arch-subtab-root');
  if (activeTab === 'monuments') {
    await renderMonumentsSubTab(subRoot, monumentsData);
  } else if (activeTab === 'typology') {
    renderTypologyHazardsSubTab(subRoot, typologyData);
  } else {
    renderHitiSubTab(subRoot, hitiData);
  }
}

/* ==========================================================================
   SUB-TAB 1: HITI WATER COMMONS, RAJKULO & MONASTIC URBANISM
   ========================================================================== */

function renderHitiSubTab(root, data) {
  let activeStageId = data.crossSectionStages[0]?.id || 'rajkulo';
  let activeNgofuwsMetric = 'total';

  const kvw = data.kvwsmb2019;
  const issueHitiUrl = generateGitHubIssueUrl(
    'hiti-condition-log.yml',
    '[Hiti Condition] ',
    { province: 'Bagmati' }
  );

  root.innerHTML = `
    <!-- Interactive Cross-Section & Stage Inspector -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('Interactive Hiti Hydrological Cross-Section', 'अन्तरक्रियात्मक हिति जल-अभियान्त्रिकी काटचित्र'))}</h2>
          <p class="card-subtitle">${escapeHtml(
            t(
              'Click any of the 5 stages in the diagram or selector chips below to inspect traditional gravity-fed hydraulics & modern urbanization threats.',
              'परम्परागत गुरुत्वाकर्षण जल प्रणाली र आधुनिक शहरीकरणका चुनौतीहरू अध्ययन गर्न तलको चित्र वा ५ चरणमध्ये कुनैमा क्लिक गर्नुहोस्।'
            )
          )}</p>
        </div>
        <div class="flex-row">
          <a class="btn btn-primary btn-sm" href="${escapeHtml(issueHitiUrl)}" target="_blank" rel="noopener">
            ＋ ${escapeHtml(t('Log a Hiti Condition (GitHub)', 'हितिको अवस्था दर्ता गर्नुहोस्'))}
          </a>
          <a class="btn btn-lapis btn-sm" href="${ECOSYSTEM_LINKS.openObservatory}" target="_blank" rel="noopener">
            💧 ${escapeHtml(t('Springsheds · Open Observatory', 'जलस्रोत · खुला वेधशाला'))} ↗
          </a>
        </div>
      </div>

      <div class="chip-row mb-1" id="hiti-stage-chips">
        ${data.crossSectionStages
          .map(
            (st) => `
            <button type="button" class="chip${st.id === activeStageId ? ' active' : ''}" data-stage-btn="${escapeHtml(st.id)}">
              ${st.order}. ${escapeHtml(t(st.name, st.nameNe))}
            </button>
          `
          )
          .join('')}
      </div>

      <div class="split-60-40">
        <div id="hiti-svg-slot"></div>
        <div id="hiti-stage-inspector"></div>
      </div>
    </div>

    <!-- KVWSMB 2019 + NGOFUWS 5-Municipality Comparison -->
    <div class="grid-2 mt-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHtml(t('KVWSMB 2019 10-Municipality Status Mapping', 'KVWSMB २०१९ · १० नगरपालिका सर्वेक्षण'))}</h3>
            <p class="card-subtitle">${escapeHtml(kvw.reportTitle)}</p>
          </div>
          <span class="badge badge-lapis">${escapeHtml(t('Curated Baseline', 'प्रमाणित आधारभूत'))}</span>
        </div>

        <div class="mb-2">
          <div class="flex-between text-sm mb-1">
            <strong>${escapeHtml(t('573 Stone Spouts (Hitis)', '५७३ ढुङ्गेधारा (हिति)'))}</strong>
            <span class="badge badge-malachite">${escapeHtml(t('KVWSMB survey, 2019', 'KVWSMB सर्वेक्षण, २०१९'))}</span>
          </div>
          ${renderStackedBar({
            total: kvw.hitis.total,
            segments: [
              { label: t('Actively Flowing', 'सक्रिय चालु'), value: kvw.hitis.activelyFlowing, color: 'var(--malachite)' },
              { label: t('Seasonal / Dry / Non-functional', 'मौसमी / सुकेका'), value: kvw.hitis.seasonalDryNonFunctional, color: 'var(--gold)' },
              { label: t('Vanished / Perished', 'लोप भएका'), value: kvw.hitis.vanishedPerished, color: 'var(--vermilion)' },
            ],
          })}
        </div>

        <div class="mt-2">
          <div class="flex-between text-sm mb-1">
            <strong>${escapeHtml(t('233 Recharge Ponds (Pokharis)', '२३३ पुनर्भरण पोखरी'))}</strong>
            <span class="badge badge-gold">${escapeHtml(t('Critical Aquifer Buffers', 'अत्यावश्यक जलभण्डार'))}</span>
          </div>
          ${renderStackedBar({
            total: kvw.pokharis.total,
            segments: [
              { label: t('Remaining Pokharis', 'अवस्थित पोखरी'), value: kvw.pokharis.remaining, color: 'var(--lapis)' },
              { label: t('Perished / Encroached', 'मासिएका / अतिक्रमित'), value: kvw.pokharis.perished, color: 'var(--vermilion)' },
            ],
          })}
        </div>

        <div class="callout warn mt-2" style="margin-bottom:0">
          <strong>${escapeHtml(t('Urban Hydrology Alert:', 'शहरी जलस्रोत चेतावनी:'))}</strong>
          ${escapeHtml(
            t(
              'Over 60% of Kathmandu Valley hitis are now seasonal, dry, or permanently vanished as deep tube wells, RCC basements, and impervious paving disconnect shallow aquifers from recharge ponds.',
              'गहिरा बोरिङ, अन्डरग्राउन्ड जग र कङ्क्रिट ढलानका कारण उपत्यकाका ६०% भन्दा बढी हिति मौसमी, सुकेका वा लोप भइसकेका छन्।'
            )
          )}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHtml(t('NGOFUWS 5-Municipality Baseline (400 Spouts)', 'NGOFUWS ५-नगरपालिका आधारभूत सर्वेक्षण (४०० हिति)'))}</h3>
            <p class="card-subtitle">${escapeHtml(t(data.ngofuws5Muni.note, data.ngofuws5Muni.noteNe))}</p>
          </div>
          <button type="button" class="btn btn-sm" id="btn-export-ngofuws">⬇ CSV</button>
        </div>

        <div class="chip-row mb-1" id="ngofuws-metric-chips">
          <button type="button" class="chip active" data-metric="total">${escapeHtml(t('Total (400)', 'जम्मा (४००)'))}</button>
          <button type="button" class="chip" data-metric="natural">${escapeHtml(t('Natural Flow (245)', 'प्राकृतिक (२४५)'))}</button>
          <button type="button" class="chip" data-metric="nwsc">${escapeHtml(t('NWSC Piped (44)', 'खानेपानी जडान (४४)'))}</button>
          <button type="button" class="chip" data-metric="dry">${escapeHtml(t('Dry (64)', 'सुकेका (६४)'))}</button>
          <button type="button" class="chip" data-metric="lost">${escapeHtml(t('Lost (47)', 'लोप (४७)'))}</button>
        </div>

        <div id="ngofuws-chart-slot" class="mb-2"></div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>${escapeHtml(t('Municipality', 'नगरपालिका'))}</th>
                <th>${escapeHtml(t('Total', 'जम्मा'))}</th>
                <th>${escapeHtml(t('Natural', 'प्राकृतिक'))}</th>
                <th>${escapeHtml(t('NWSC', 'NWSC'))}</th>
                <th>${escapeHtml(t('Dry', 'सुकेका'))}</th>
                <th>${escapeHtml(t('Lost', 'लोप'))}</th>
              </tr>
            </thead>
            <tbody>
              ${data.ngofuws5Muni.municipalities
                .map(
                  (m) => `
                  <tr>
                    <td><strong>${escapeHtml(t(m.municipality, m.municipalityNe))}</strong></td>
                    <td class="font-mono"><strong>${escapeHtml(formatNumber(m.total))}</strong></td>
                    <td class="font-mono" style="color:var(--malachite)">${escapeHtml(formatNumber(m.natural))}</td>
                    <td class="font-mono" style="color:var(--lapis)">${escapeHtml(formatNumber(m.nwsc))}</td>
                    <td class="font-mono" style="color:var(--gold)">${escapeHtml(formatNumber(m.dry))}</td>
                    <td class="font-mono" style="color:var(--vermilion)">${escapeHtml(formatNumber(m.lost))}</td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 3 Rajkulo Royal Canal Networks -->
    <div class="card mt-2">
      <div class="card-header">
        <div>
          <h3 class="card-title">${escapeHtml(t('Three Historic Rajkulo Royal Canal Networks', 'तीन ऐतिहासिक राजकुलो सञ्जाल'))}</h3>
          <p class="card-subtitle">${escapeHtml(
            t(
              'Gravity-fed inter-basin arteries linking Mahabharat & Shivapuri foothill springs to Kathmandu, Patan, and Bhaktapur urban ponds.',
              'महाभारत र शिवपुरीका मुहानलाई पाटन, भक्तपुर र काठमाडौंका पोखरी तथा हितिहरूसँग जोड्ने ऐतिहासिक राजकुलोहरू।'
            )
          )}</p>
        </div>
      </div>
      <div class="grid-3">
        ${data.rajkuloNetworks
          .map(
            (r) => `
            <div class="card" style="background:var(--surface-elevated);padding:0.95rem">
              <div class="flex-between mb-1">
                <strong style="color:var(--lapis)">${escapeHtml(t(r.name, r.nameNe))}</strong>
                <span class="badge badge-lapis">~${escapeHtml(formatNumber(r.approxLengthKm))} km</span>
              </div>
              <p class="text-xs mb-1"><strong>${escapeHtml(t('Intake', 'मुहान'))}:</strong> ${escapeHtml(r.intake)}</p>
              <p class="text-xs mb-1"><strong>${escapeHtml(t('Terminus', 'गन्तव्य'))}:</strong> ${escapeHtml(r.terminus)}</p>
              <p class="text-xs mb-1"><strong>${escapeHtml(t('Current State', 'वर्तमान अवस्था'))}:</strong> ${escapeHtml(r.status)}</p>
              <p class="text-xs text-muted" style="margin-bottom:0">${escapeHtml(r.significance)}</p>
            </div>
          `
          )
          .join('')}
      </div>
    </div>

    <!-- 7 Landmark Hitis Table -->
    <div class="card mt-2">
      <div class="card-header">
        <div>
          <h3 class="card-title">${escapeHtml(t('Seven Landmark Hitis of Kathmandu Valley (570 – 1828 CE)', 'काठमाडौं उपत्यकाका सात ऐतिहासिक प्रमुख हितिहरू (सन् ५७०–१८२८)'))}</h3>
          <p class="card-subtitle">${escapeHtml(
            t(
              'Spanning 1,258 years of continuous Licchavi, Malla, and Shah hydraulic engineering with verified Nepal coordinates.',
              'लिच्छवि, मल्ल र शाहकालका १,२५८ वर्ष लामो जल-वास्तु परम्पराका प्रमाणित स्थान र निर्देशाङ्कहरू।'
            )
          )}</p>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-sm" id="btn-export-hitis-csv">⬇ CSV</button>
          <button type="button" class="btn btn-sm" id="btn-export-hitis-json">⬇ JSON</button>
        </div>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('Landmark Hiti', 'ऐतिहासिक हिति'))}</th>
              <th>${escapeHtml(t('City', 'सहर'))}</th>
              <th>${escapeHtml(t('Verified Era / Date', 'प्रमाणित काल / मिति'))}</th>
              <th>${escapeHtml(t('Patronage / Context', 'निर्माणकर्ता / सन्दर्भ'))}</th>
              <th>${escapeHtml(t('Status', 'अवस्था'))}</th>
              <th>${escapeHtml(t('Coordinates', 'निर्देशाङ्क'))}</th>
            </tr>
          </thead>
          <tbody>
            ${data.landmarkHitis
              .map((h) => {
                const badgeClass = /Actively/i.test(h.status)
                  ? 'badge-malachite'
                  : /Dry|Severed/i.test(h.status)
                  ? 'badge-vermilion'
                  : /Seasonal/i.test(h.status)
                  ? 'badge-gold'
                  : 'badge-lapis';
                return `
                  <tr>
                    <td>
                      <strong>${escapeHtml(t(h.name, h.nameNe))}</strong>
                      <div class="text-xs text-muted">${escapeHtml(t(h.significance, h.significanceNe))}</div>
                    </td>
                    <td>${escapeHtml(h.city)}</td>
                    <td class="font-mono text-xs"><strong>${escapeHtml(h.dateDisplay)}</strong></td>
                    <td class="text-xs">${escapeHtml(h.patron)}</td>
                    <td><span class="badge ${badgeClass}">${escapeHtml(h.status)}</span></td>
                    <td class="font-mono text-xs">${h.lat.toFixed(4)}°N, ${h.lon.toFixed(4)}°E</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Locke 1985 363 Bahas/Bahis + >400 Phalchas + Scholarship Attribution -->
    <div class="grid-2 mt-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHtml(t('363 Bāhās & Bahīs · Monastic Courtyard Urbanism', '३६३ बहाः र बही · विहार चोक शहरीकरण'))}</h3>
            <p class="card-subtitle">${escapeHtml(data.urbanCommons.locke1985Bahas.author)}</p>
          </div>
          <span class="badge badge-terracotta">${escapeHtml(t('363 Surveyed', '३६३ अभिलेखित'))}</span>
        </div>
        ${renderBarChart({
          items: data.urbanCommons.locke1985Bahas.breakdown.map((b, i) => ({
            label: t(b.city, b.cityNe),
            sublabel: b.displayRange,
            value: b.count,
            displayValue: `~${formatNumber(b.count)}`,
            color: ['var(--terracotta)', 'var(--gold)', 'var(--malachite)', 'var(--lapis)'][i % 4],
          })),
        })}
        <p class="text-xs text-muted mt-2" style="margin-bottom:0">
          ${escapeHtml(
            t(
              'Patan holds the densest surviving Vajrayāna monastic fabric (18 main Mahāvihāras + ~148 branch bāhās/bahīs), paired with interconnected hiti courtyards and open rest-pavilions.',
              'पाटनमा १८ मुख्य महाविहार र करिब १४८ शाखा विहारसहित काठमाडौं उपत्यकाको सबैभन्दा सघन बौद्ध विहार संरचना सुरक्षित छ।'
            )
          )}
        </p>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHtml(t('Phalcā Civic Commons & Key Scholarship', 'फल्चा नागरिक सम्पदा र प्रमुख शोध सन्दर्भ'))}</h3>
            <p class="card-subtitle">${escapeHtml(t('Documented public rest-pavilions & foundational water-heritage literature', 'अभिलेखित सार्वजनिक पाटी/फल्चा र आधारभूत जल-सम्पदा साहित्य'))}</p>
          </div>
        </div>
        <div class="callout ecology" style="margin-top:0">
          <strong>${escapeHtml(data.urbanCommons.phalchaMapping.mappedCountDisplay)} ${escapeHtml(t('Phalcās / Pātis Mapped', 'फल्चा / पाटी अभिलेखित'))}</strong>
          (${escapeHtml(t(`~${data.urbanCommons.phalchaMapping.bhaktapurCoreCount} in Bhaktapur core alone`, `भक्तपुर मूल सहरमै करिब ${formatNumber(data.urbanCommons.phalchaMapping.bhaktapurCoreCount)}`))}) —
          ${escapeHtml(t(data.urbanCommons.phalchaMapping.description, data.urbanCommons.phalchaMapping.descriptionNe))}
        </div>
        <ul class="text-sm text-muted" style="padding-left:1.15rem;margin:0.6rem 0">
          <li><strong>Padma Sunder Joshi</strong> — <em>Hiti Pranali</em> (Publication Nepalaya, July 2022)</li>
          <li><strong>Sushil Shrestha</strong> — Hydrological & architectural documentation of Patan & Valley hitis</li>
          <li><strong>John K. Locke, S.J. (1985)</strong> — <em>Buddhist Monasteries of Nepal: A Survey of the Bāhās and Bahīs of the Kathmandu Valley</em> (363 monasteries)</li>
          <li><strong>KVWSMB (2019)</strong> &amp; <strong>NGOFUWS</strong> — 10-Municipality (573 hitis / 233 pokharis) &amp; 5-Municipality (400 spouts) baselines</li>
        </ul>
      </div>
    </div>
  `;

  function updateCrossSection() {
    const svgSlot = root.querySelector('#hiti-svg-slot');
    const inspector = root.querySelector('#hiti-stage-inspector');
    const stage =
      data.crossSectionStages.find((s) => s.id === activeStageId) || data.crossSectionStages[0];

    svgSlot.innerHTML = renderHitiCrossSection({ highlightStage: stage.id });

    svgSlot.querySelectorAll('[data-hiti-stage]').forEach((g) => {
      g.addEventListener('click', () => {
        activeStageId = g.dataset.hitiStage;
        updateCrossSection();
      });
    });

    root.querySelectorAll('[data-stage-btn]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.stageBtn === stage.id);
    });

    inspector.innerHTML = `
      <div class="card" style="background:var(--surface-elevated);height:100%">
        <div class="flex-between mb-1">
          <span class="badge badge-terracotta">${escapeHtml(t(`Stage ${stage.order} of 5`, `चरण ${formatNumber(stage.order)} / ५`))}</span>
          <span class="badge badge-gold font-mono">${escapeHtml(stage.newarTerm)}</span>
        </div>
        <h3 style="margin-bottom:0.35rem">${escapeHtml(t(stage.name, stage.nameNe))}</h3>
        <p class="text-sm">${escapeHtml(t(stage.engineering, stage.engineeringNe))}</p>
        <p class="text-xs text-muted"><strong>${escapeHtml(t('Traditional Stewardship', 'परम्परागत संरक्षण'))}:</strong> ${escapeHtml(stage.stewardship)}</p>

        <div class="callout danger" style="padding:0.65rem 0.8rem;margin:0.6rem 0">
          <strong class="text-xs" style="text-transform:uppercase;letter-spacing:0.04em">${escapeHtml(t('Modern Urbanization Threats', 'आधुनिक शहरीकरणका खतरा'))}</strong>
          <ul class="text-xs" style="margin:0.35rem 0 0;padding-left:1.1rem">
            ${stage.threats.map((th) => `<li>${escapeHtml(th)}</li>`).join('')}
          </ul>
        </div>

        <div class="callout ecology" style="padding:0.65rem 0.8rem;margin:0.6rem 0 0">
          <strong class="text-xs" style="text-transform:uppercase;letter-spacing:0.04em">${escapeHtml(t('Conservation Remedies', 'संरक्षण उपायहरू'))}</strong>
          <ul class="text-xs" style="margin:0.35rem 0 0;padding-left:1.1rem">
            ${stage.remedies.map((rm) => `<li>${escapeHtml(rm)}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;
  }

  function updateNgofuwsChart() {
    const slot = root.querySelector('#ngofuws-chart-slot');
    const colorMap = {
      total: 'var(--terracotta)',
      natural: 'var(--malachite)',
      nwsc: 'var(--lapis)',
      dry: 'var(--gold)',
      lost: 'var(--vermilion)',
    };
    const items = data.ngofuws5Muni.municipalities.map((m) => ({
      label: t(m.municipality, m.municipalityNe),
      sublabel: `${m.natural} nat · ${m.nwsc} NWSC · ${m.dry} dry · ${m.lost} lost`,
      value: m[activeNgofuwsMetric],
      displayValue: formatNumber(m[activeNgofuwsMetric]),
      color: colorMap[activeNgofuwsMetric] || 'var(--terracotta)',
    }));
    slot.innerHTML = renderBarChart({ items });
  }

  root.querySelectorAll('[data-stage-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeStageId = btn.dataset.stageBtn;
      updateCrossSection();
    });
  });

  root.querySelectorAll('#ngofuws-metric-chips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeNgofuwsMetric = chip.dataset.metric;
      root.querySelectorAll('#ngofuws-metric-chips .chip').forEach((c) => {
        c.classList.toggle('active', c.dataset.metric === activeNgofuwsMetric);
      });
      updateNgofuwsChart();
    });
  });

  root.querySelector('#btn-export-ngofuws')?.addEventListener('click', () => {
    downloadCSV('dharohar_ngofuws_5municipality_hitis.csv', data.ngofuws5Muni.municipalities, [
      'municipality',
      'total',
      'natural',
      'nwsc',
      'dry',
      'lost',
    ]);
  });

  root.querySelector('#btn-export-hitis-csv')?.addEventListener('click', () => {
    downloadCSV('dharohar_landmark_hitis.csv', data.landmarkHitis, [
      'id',
      'name',
      'city',
      'district',
      'province',
      'dateDisplay',
      'patron',
      'spouts',
      'status',
      'lat',
      'lon',
      'significance',
    ]);
  });

  root.querySelector('#btn-export-hitis-json')?.addEventListener('click', () => {
    downloadJSON('dharohar_hiti_water_commons.json', data);
  });

  updateCrossSection();
  updateNgofuwsChart();
}

/* ==========================================================================
   SUB-TAB 2: PAN-NEPAL MONUMENTS, UNESCO WHS & 15 TENTATIVE SITES
   ========================================================================== */

async function renderMonumentsSubTab(root, data) {
  const monuments = data.monuments || [];
  let filterProvince = 'all';
  let filterCategory = 'all';
  let filterDistrict = '';
  let searchQuery = '';
  let selectedId = 'whs_666'; // Lumbini default; Tilaurakot callout offers 1-click jump

  const til = data.meta.tilaurakot2025Decision;

  root.innerHTML = `
    <!-- Explicit July 2025 Tilaurakot 47 COM 8B.19 Deferral Callout -->
    <div class="callout warn flex-between">
      <div style="flex:1 1 520px">
        <strong>⚠ ${escapeHtml(t(`UNESCO Status Clarification · Tilaurakot (Ref ${til.refId}) — ${til.decisionCode}`, `युनेस्को स्थिति स्पष्टीकरण · तिलौराकोट (Ref ${til.refId}) — ${til.decisionCode}`))}</strong>
        <div class="text-sm mt-1">${escapeHtml(t(til.summary, til.summaryNe))}</div>
      </div>
      <button type="button" class="btn btn-gold btn-sm" id="btn-inspect-tilaurakot">
        🔍 ${escapeHtml(t('Inspect Tilaurakot (Ref 840)', 'तिलौराकोट (Ref 840) हेर्नुहोस्'))}
      </button>
    </div>

    <!-- Filter & Export Bar -->
    <div class="filter-bar">
      <div class="field">
        <label for="mon-filter-province">${escapeHtml(t('Province (All 7)', 'प्रदेश (सबै ७)'))}</label>
        <select id="mon-filter-province">
          <option value="all">${escapeHtml(t('All 7 Provinces', 'सबै ७ प्रदेश'))}</option>
          ${ALL_PROVINCES.map((pr) => `<option value="${escapeHtml(pr)}">${escapeHtml(pr)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="mon-filter-category">${escapeHtml(t('Heritage Tier', 'सम्पदा वर्ग'))}</label>
        <select id="mon-filter-category">
          <option value="all">${escapeHtml(t('All Categories (38 Sites)', 'सबै वर्ग (३८ स्थल)'))}</option>
          <option value="whs">${escapeHtml(t('UNESCO Cultural WHS (8 Zones)', 'युनेस्को विश्व सम्पदा (८ क्षेत्र)'))}</option>
          <option value="tentative">${escapeHtml(t('UNESCO Tentative List (15 Sites)', 'युनेस्को सम्भावित सूची (१५ स्थल)'))}</option>
          <option value="regional">${escapeHtml(t('Pan-Nepal Regional Monuments (15)', 'अखिल नेपाल क्षेत्रीय स्मारक (१५)'))}</option>
        </select>
      </div>
      <div class="field" style="flex:1.6 1 220px">
        <label for="mon-filter-search">${escapeHtml(t('Search Site, District, Era or Ref ID', 'स्थल, जिल्ला, काल वा Ref ID खोज्नुहोस्'))}</label>
        <input type="text" id="mon-filter-search" placeholder="${escapeHtml(t('e.g., Sinja, 840, Kichakbadh, Lo Manthang…', 'उदाहरण: सिञ्जा, ८४०, किचकबध…'))}" />
      </div>
      <div class="flex-row" style="align-self:flex-end">
        <button type="button" class="btn btn-sm" id="btn-mon-reset">${escapeHtml(t('Reset', 'रिसेट'))}</button>
        <button type="button" class="btn btn-sm" id="btn-mon-csv">⬇ CSV</button>
        <button type="button" class="btn btn-sm" id="btn-mon-json">⬇ JSON</button>
      </div>
    </div>

    <div id="mon-active-district-pill" class="mb-1" style="display:none"></div>

    <!-- Map + Clickable Monument Inspector (with Live Wikipedia & Live UNESCO Open Data) -->
    <div class="split-60-40">
      <div class="card" style="padding:0.9rem">
        <div class="flex-between mb-1">
          <div>
            <h3 class="card-title">${escapeHtml(t('77-District Pan-Nepal Monument Atlas', '७७ जिल्ला अखिल नेपाल स्मारक मानचित्र'))}</h3>
            <p class="card-subtitle" id="mon-count-label"></p>
          </div>
          <span class="badge badge-muted">${escapeHtml(t('Click pin or district', 'पिन वा जिल्लामा क्लिक गर्नुहोस्'))}</span>
        </div>
        <div id="mon-map-slot"></div>
      </div>

      <div class="card" id="mon-inspector-card"></div>
    </div>

    <!-- Live UNESCO Open Data Results Container (populated on demand) -->
    <div id="unesco-live-panel" class="card mt-2" style="display:none"></div>

    <!-- Monument Directory Table -->
    <div class="card mt-2">
      <div class="card-header">
        <div>
          <h3 class="card-title">${escapeHtml(t('Filtered Heritage Register', 'छानिएका सम्पदा दर्ता तालिका'))}</h3>
          <p class="card-subtitle">${escapeHtml(
            t(
              'Click any monument row to focus its location on the map and open live Wikipedia / UNESCO verification tools.',
              'नक्सामा हेर्न र प्रत्यक्ष विकिपिडिया/युनेस्को जाँच गर्न तालिकाको कुनै पनि पङ्क्तिमा क्लिक गर्नुहोस्।'
            )
          )}</p>
        </div>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('Monument / Complex', 'स्मारक / परिसर'))}</th>
              <th>${escapeHtml(t('Tier & Ref ID', 'वर्ग र Ref ID'))}</th>
              <th>${escapeHtml(t('District / Province', 'जिल्ला / प्रदेश'))}</th>
              <th>${escapeHtml(t('Era', 'काल'))}</th>
              <th>${escapeHtml(t('Coords', 'निर्देशाङ्क'))}</th>
            </tr>
          </thead>
          <tbody id="mon-table-body"></tbody>
        </table>
      </div>
    </div>

    <!-- Weekly open-data snapshots -->
    <div id="open-sites-slot"></div>

    <!-- Institutional Archive Baselines (DANAM & DoA) -->
    <div class="grid-2 mt-2">
      <div class="card">
        <div class="flex-between mb-1">
          <h3 class="card-title">${escapeHtml(data.archives.danam.name)}</h3>
          <span class="badge badge-gold">${escapeHtml(data.archives.danam.license)}</span>
        </div>
        <p class="text-sm">${escapeHtml(data.archives.danam.institution)} · ${escapeHtml(data.archives.danam.platform)} (${escapeHtml(t('Launched', 'सुरुवात'))} ${data.archives.danam.launched})</p>
        <div class="chip-row mb-1">
          <span class="badge badge-terracotta">${escapeHtml(data.archives.danam.monumentsDisplay)} ${escapeHtml(t('Monuments', 'स्मारक'))}</span>
          <span class="badge badge-lapis">${escapeHtml(data.archives.danam.inscriptionsDisplay)} ${escapeHtml(t('Inscriptions', 'अभिलेख'))}</span>
          <span class="badge badge-malachite">${escapeHtml(data.archives.danam.objectsDisplay)} ${escapeHtml(t('Objects', 'कलावस्तु'))}</span>
        </div>
        <a class="btn btn-sm mt-1" href="${escapeHtml(data.archives.danam.url)}" target="_blank" rel="noopener">↗ ${escapeHtml(t('Browse DANAM Inventory', 'DANAM अभिलेख हेर्नुहोस्'))}</a>
      </div>

      <div class="card">
        <div class="flex-between mb-1">
          <h3 class="card-title">${escapeHtml(t(data.archives.doa.name, data.archives.doa.nameNe))}</h3>
          <span class="badge badge-lapis">${escapeHtml(t('Statutory Mandate', 'कानुनी अधिकार'))}</span>
        </div>
        <p class="text-sm"><strong>${escapeHtml(t(data.archives.doa.statute, data.archives.doa.statuteNe))}</strong></p>
        <p class="text-xs text-muted">${escapeHtml(data.meta.naturalWhsPropertiesNote)}</p>
        <a class="btn btn-sm mt-1" href="${escapeHtml(data.archives.doa.url)}" target="_blank" rel="noopener">↗ ${escapeHtml(t('Visit DoA Nepal (doa.gov.np)', 'पुरातत्व विभाग (doa.gov.np)'))}</a>
      </div>
    </div>
  `;

  function getFiltered() {
    const q = searchQuery.trim().toLowerCase();
    return monuments.filter((m) => {
      if (filterProvince !== 'all' && normalizeProvince(m.province) !== normalizeProvince(filterProvince)) {
        return false;
      }
      if (filterCategory !== 'all' && m.category !== filterCategory) {
        return false;
      }
      if (filterDistrict && normalizeDistrict(m.geoDistrict || m.district) !== normalizeDistrict(filterDistrict)) {
        return false;
      }
      if (q) {
        const hay = `${m.name} ${m.nameNe} ${m.district} ${m.province} ${m.unescoRef} ${m.era} ${m.typology} ${m.summary} ${m.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function categoryColor(cat) {
    if (cat === 'whs') return 'var(--terracotta)';
    if (cat === 'tentative') return 'var(--gold)';
    return 'var(--lapis)';
  }

  function categoryBadge(m) {
    if (m.category === 'whs') {
      return `<span class="badge badge-terracotta">WHS · ${escapeHtml(m.unescoRef)}</span>`;
    }
    if (m.category === 'tentative') {
      const cls = m.unescoRef === '840' ? 'badge-vermilion' : 'badge-gold';
      return `<span class="badge ${cls}">${escapeHtml(t('Tentative', 'सम्भावित'))} · ${escapeHtml(m.unescoRef)}</span>`;
    }
    return `<span class="badge badge-lapis">${escapeHtml(t('Regional', 'क्षेत्रीय'))}</span>`;
  }

  const mapSlot = root.querySelector('#mon-map-slot');
  let mapApi = null;

  function buildMapPoints(list) {
    return list.map((m) => {
      const isSel = m.id === selectedId;
      return {
        id: m.id,
        lat: m.lat,
        lon: m.lon,
        label: m.name.split('(')[0].split(',')[0].trim(),
        showLabel: isSel || m.id === 'whs_666' || m.id === 'tent_840' || m.id === 'tent_5256' || m.id === 'tent_5263' || m.id === 'reg_kichakbadh',
        radius: isSel ? 7.8 : m.category === 'whs' ? 5.8 : 5.2,
        color: categoryColor(m.category),
        tooltipHtml: `
          <strong>${escapeHtml(t(m.name, m.nameNe))}</strong><br>
          <span style="color:var(--ink-muted)">${escapeHtml(m.district)} · ${escapeHtml(m.province)}</span><br>
          <span class="font-mono" style="font-size:0.74rem">${escapeHtml(m.status)}</span>
        `,
        onClick: () => {
          selectedId = m.id;
          refreshView();
        },
      };
    });
  }

  mapApi = await createNepalMap(mapSlot, {
    points: buildMapPoints(monuments),
    colorByDistrict: (props) => {
      if (filterProvince !== 'all' && normalizeProvince(props.province) !== normalizeProvince(filterProvince)) {
        return 'var(--bg-subtle)';
      }
      return PROVINCE_COLORS[props.province] || '#e7dfd3';
    },
    onDistrictClick: (props) => {
      if (filterProvince !== 'all' && normalizeProvince(props.province) !== normalizeProvince(filterProvince)) {
        filterProvince = 'all';
        const provSel = root.querySelector('#mon-filter-province');
        if (provSel) provSel.value = 'all';
      }
      filterDistrict = props.name;
      const matches = getFiltered();
      if (matches.length) selectedId = matches[0].id;
      refreshView();
    },
    legend: [
      { color: 'var(--terracotta)', label: t('UNESCO Cultural WHS (8 Zones)', 'युनेस्को विश्व सम्पदा (८)') },
      { color: 'var(--gold)', label: t('UNESCO Tentative List (15)', 'सम्भावित सूची (१५)') },
      { color: 'var(--lapis)', label: t('Pan-Nepal Regional Monuments (15)', 'क्षेत्रीय स्मारक (१५)') },
    ],
  });

  function renderInspector(site) {
    const card = root.querySelector('#mon-inspector-card');
    if (!site) {
      card.innerHTML = `<div class="empty-state">${escapeHtml(t('No monument matches current filters. Reset filters or click another district.', 'छानिएको मापदण्डमा कुनै स्मारक भेटिएन। कृपया फिल्टर रिसेट गर्नुहोस्।'))}</div>`;
      return;
    }

    card.innerHTML = `
      <div class="flex-between mb-1">
        ${categoryBadge(site)}
        <span class="badge badge-muted font-mono">${site.lat.toFixed(4)}°N, ${site.lon.toFixed(4)}°E</span>
      </div>
      <h3 style="margin-bottom:0.2rem">${escapeHtml(t(site.name, site.nameNe))}</h3>
      <p class="text-xs text-muted mb-1">${escapeHtml(site.nameNe)} · ${escapeHtml(site.district)}, ${escapeHtml(site.province)} ${escapeHtml(t('Province', 'प्रदेश'))}</p>

      ${
        site.decisionFlag
          ? `<div class="callout danger" style="padding:0.6rem 0.8rem;margin:0.55rem 0"><strong>${escapeHtml(t('UNESCO WHC July 2025 Decision:', 'युनेस्को जुलाई २०२५ निर्णय:'))}</strong> ${escapeHtml(site.decisionFlag)}</div>`
          : ''
      }

      <p class="text-sm">${escapeHtml(site.summary)}</p>

      <div class="text-xs" style="display:grid;grid-template-columns:1fr 1fr;gap:0.45rem;margin:0.65rem 0;padding:0.65rem;background:var(--bg-subtle);border-radius:var(--radius-sm)">
        <div><strong>${escapeHtml(t('Era', 'काल'))}:</strong><br>${escapeHtml(site.era)}</div>
        <div><strong>${escapeHtml(t('Typology', 'वास्तुशैली'))}:</strong><br>${escapeHtml(site.typology)}</div>
        <div><strong>${escapeHtml(t('Status', 'स्थिति'))}:</strong><br>${escapeHtml(site.status)}</div>
        <div><strong>${escapeHtml(t('Ref / Year', 'सन्दर्भ / वर्ष'))}:</strong><br>${escapeHtml(site.unescoRef)}${site.yearListed ? ` (${site.yearListed})` : ''}</div>
      </div>

      <div class="flex-row mt-1">
        ${
          site.wikipediaTitle
            ? `<button type="button" class="btn btn-primary btn-sm" id="btn-fetch-wiki">
          🌐 ${escapeHtml(t('Fetch Live Wikipedia Summary', 'प्रत्यक्ष विकिपिडिया सारांश ल्याउनुहोस्'))}
        </button>`
            : ''
        }
        <button type="button" class="btn btn-lapis btn-sm" id="btn-fetch-unesco">
          🏛 ${escapeHtml(t('Fetch Live UNESCO Open Data', 'प्रत्यक्ष युनेस्को खुला डाटा'))}
        </button>
      </div>

      <div id="wiki-live-slot" class="mt-1"></div>
    `;

    card.querySelector('#btn-fetch-wiki')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const slot = card.querySelector('#wiki-live-slot');
      btn.disabled = true;
      slot.innerHTML = `<p class="text-xs text-muted">${escapeHtml(t(`Querying Wikipedia REST API for "${site.wikipediaTitle}"…`, 'विकिपिडिया API मार्फत जानकारी ल्याउँदैछ…'))}</p>`;
      try {
        const res = await fetchWikipediaSummary(site.wikipediaTitle);
        const thumbHtml = res.thumbnail?.source
          ? `<img src="${escapeHtml(res.thumbnail.source)}" alt="${escapeHtml(res.title || site.name)}" style="width:74px;height:74px;object-fit:cover;border-radius:var(--radius-sm);border:1px solid var(--border);flex-shrink:0" />`
          : '';
        const pageUrl = res.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(site.wikipediaTitle)}`;
        slot.innerHTML = `
          <div class="callout" style="margin-bottom:0">
            <div class="flex-between mb-1">
              <span class="badge badge-lapis">Live CORS API · Wikipedia REST v1</span>
              <a class="text-xs" href="${escapeHtml(pageUrl)}" target="_blank" rel="noopener">↗ ${escapeHtml(t('Read full article', 'पूरा लेख पढ्नुहोस्'))}</a>
            </div>
            <div style="display:flex;gap:0.75rem;align-items:flex-start">
              ${thumbHtml}
              <div>
                <strong class="text-sm">${escapeHtml(res.title || site.name)}</strong>
                <p class="text-xs" style="margin:0.25rem 0 0">${escapeHtml(res.extract || t('No summary extract returned.', 'सारांश प्राप्त भएन।'))}</p>
              </div>
            </div>
          </div>
        `;
      } catch (err) {
        slot.innerHTML = `
          <div class="callout warn" style="margin-bottom:0">
            <strong>${escapeHtml(t('Offline / API Unavailable:', 'अफलाइन / API अनुपलब्ध:'))}</strong>
            ${escapeHtml(err.message || String(err))}. ${escapeHtml(t('Curated Dharohar baseline dossier above remains fully verified offline.', 'माथिको प्रमाणित आधारभूत विवरण अफलाइनमा पनि पूर्ण रूपमा सुरक्षित छ।'))}
          </div>
        `;
      } finally {
        btn.disabled = false;
      }
    });

    card.querySelector('#btn-fetch-unesco')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const panel = root.querySelector('#unesco-live-panel');
      btn.disabled = true;
      panel.style.display = 'block';
      panel.innerHTML = `<p class="text-sm text-muted">${escapeHtml(t('Querying live UNESCO Open Data API v2.1 (whc001 · Nepal)…', 'प्रत्यक्ष युनेस्को खुला डाटा API (whc001 · नेपाल) बाट विवरण ल्याउँदैछ…'))}</p>`;
      try {
        const payload = await fetchUnescoNepal();
        const recs = Array.isArray(payload.results) ? payload.results : [];
        panel.innerHTML = `
          <div class="card-header">
            <div>
              <h3 class="card-title">${escapeHtml(t('Live UNESCO World Heritage Open Data Feed (Nepal)', 'प्रत्यक्ष युनेस्को विश्व सम्पदा खुला डाटा (नेपाल)'))}</h3>
              <p class="card-subtitle">${escapeHtml(t(`Returned ${recs.length} official inscribed property records from data.unesco.org`, `data.unesco.org बाट ${formatNumber(recs.length)} आधिकारिक सूचीकृत अभिलेख प्राप्त भयो`))}</p>
            </div>
            <div class="flex-row">
              <span class="badge badge-malachite">Live CORS API · UNESCO v2.1</span>
              <button type="button" class="btn btn-sm" id="btn-close-unesco">✕</button>
            </div>
          </div>
          ${
            recs.length
              ? `
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>${escapeHtml(t('Property Name', 'सम्पदाको नाम'))}</th>
                    <th>${escapeHtml(t('Category', 'वर्ग'))}</th>
                    <th>${escapeHtml(t('Inscribed', 'सूचीकृत वर्ष'))}</th>
                    <th>${escapeHtml(t('Criteria', 'मापदण्ड'))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${recs
                    .map((r) => {
                      const idNo = r.id_no ?? r.unique_number ?? '—';
                      const name = r.name_en || r.site || r.title || '—';
                      const cat = r.category || r.category_short || '—';
                      const yr = r.date_inscribed || '—';
                      const crit = r.criteria_txt || '—';
                      return `
                        <tr>
                          <td class="font-mono"><strong>${escapeHtml(idNo)}</strong></td>
                          <td><strong>${escapeHtml(name)}</strong></td>
                          <td><span class="badge ${String(cat).toLowerCase().includes('cult') ? 'badge-terracotta' : 'badge-malachite'}">${escapeHtml(cat)}</span></td>
                          <td class="font-mono">${escapeHtml(yr)}</td>
                          <td class="font-mono text-xs">${escapeHtml(crit)}</td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : `<p class="text-sm text-muted">${escapeHtml(t('No records returned by the remote query.', 'कुनै अभिलेख प्राप्त भएन।'))}</p>`
          }
        `;
        panel.querySelector('#btn-close-unesco')?.addEventListener('click', () => {
          panel.style.display = 'none';
        });
        panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } catch (err) {
        panel.innerHTML = `
          <div class="callout warn" style="margin:0">
            <strong>${escapeHtml(t('Live UNESCO API unavailable offline or rate-limited:', 'प्रत्यक्ष युनेस्को API उपलब्ध हुन सकेन:'))}</strong>
            ${escapeHtml(err.message || String(err))}. ${escapeHtml(t('All 8 Cultural WHS zones & 15 Tentative sites remain accessible from the verified local dataset.', 'सबै ८ सांस्कृतिक विश्व सम्पदा क्षेत्र र १५ सम्भावित स्थलहरू स्थानीय प्रमाणित डाटामा उपलब्ध छन्।'))}
          </div>
        `;
      } finally {
        btn.disabled = false;
      }
    });
  }

  function refreshView() {
    const filtered = getFiltered();
    if (filtered.length && !filtered.some((m) => m.id === selectedId)) {
      selectedId = filtered[0].id;
    }
    const activeSite = filtered.find((m) => m.id === selectedId) || null;

    const pillEl = root.querySelector('#mon-active-district-pill');
    if (filterDistrict) {
      pillEl.style.display = 'flex';
      pillEl.className = 'flex-row mb-1';
      pillEl.innerHTML = `
        <span class="badge badge-terracotta">${escapeHtml(t('District Filter', 'जिल्ला फिल्टर'))}: ${escapeHtml(filterDistrict)}</span>
        <button type="button" class="btn btn-sm" id="btn-clear-district">✕ ${escapeHtml(t('Show All Districts', 'सबै जिल्ला देखाउनुहोस्'))}</button>
      `;
      pillEl.querySelector('#btn-clear-district')?.addEventListener('click', () => {
        filterDistrict = '';
        refreshView();
      });
    } else {
      pillEl.style.display = 'none';
      pillEl.innerHTML = '';
    }

    const countEl = root.querySelector('#mon-count-label');
    const provSpan = new Set(filtered.map((m) => m.province)).size;
    countEl.textContent = t(
      `Showing ${filtered.length} of ${monuments.length} heritage sites across ${provSpan} province(s)`,
      `${formatNumber(provSpan)} प्रदेशमा ${formatNumber(monuments.length)} मध्ये ${formatNumber(filtered.length)} सम्पदा स्थल देखाइएको छ`
    );

    if (mapApi) {
      mapApi.update({
        points: buildMapPoints(filtered),
        selectedDistrict: filterDistrict || activeSite?.geoDistrict || null,
      });
    }

    renderInspector(activeSite);

    const tbody = root.querySelector('#mon-table-body');
    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="text-muted" style="text-align:center;padding:1.2rem">${escapeHtml(t('No monuments match the active filters.', 'फिल्टर अनुसार कुनै स्मारक फेला परेन।'))}</td></tr>`;
    } else {
      tbody.innerHTML = filtered
        .map((m) => {
          const isSel = m.id === selectedId;
          return `
            <tr data-mon-row="${escapeHtml(m.id)}" style="cursor:pointer;${isSel ? 'background:var(--terracotta-soft)' : ''}">
              <td>
                <strong>${escapeHtml(t(m.name, m.nameNe))}</strong>
                <div class="text-xs text-muted">${escapeHtml(m.typology)}</div>
              </td>
              <td>${categoryBadge(m)}</td>
              <td class="text-xs"><strong>${escapeHtml(m.district)}</strong><div class="text-muted">${escapeHtml(m.province)}</div></td>
              <td class="text-xs">${escapeHtml(m.era)}</td>
              <td class="font-mono text-xs">${m.lat.toFixed(3)}°N, ${m.lon.toFixed(3)}°E</td>
            </tr>
          `;
        })
        .join('');

      tbody.querySelectorAll('[data-mon-row]').forEach((tr) => {
        tr.addEventListener('click', () => {
          selectedId = tr.dataset.monRow;
          refreshView();
          root.querySelector('#mon-inspector-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });
    }
  }

  root.querySelector('#mon-filter-province')?.addEventListener('change', (e) => {
    filterProvince = e.target.value;
    filterDistrict = '';
    refreshView();
  });
  root.querySelector('#mon-filter-category')?.addEventListener('change', (e) => {
    filterCategory = e.target.value;
    refreshView();
  });
  root.querySelector('#mon-filter-search')?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    refreshView();
  });
  root.querySelector('#btn-mon-reset')?.addEventListener('click', () => {
    filterProvince = 'all';
    filterCategory = 'all';
    filterDistrict = '';
    searchQuery = '';
    root.querySelector('#mon-filter-province').value = 'all';
    root.querySelector('#mon-filter-category').value = 'all';
    root.querySelector('#mon-filter-search').value = '';
    refreshView();
  });

  root.querySelector('#btn-inspect-tilaurakot')?.addEventListener('click', () => {
    filterProvince = 'all';
    filterCategory = 'all';
    filterDistrict = '';
    searchQuery = '';
    root.querySelector('#mon-filter-province').value = 'all';
    root.querySelector('#mon-filter-category').value = 'all';
    root.querySelector('#mon-filter-search').value = '';
    selectedId = 'tent_840';
    refreshView();
    showToast(t('Focused Tilaurakot (Ref 840 · 47 COM 8B.19)', 'तिलौराकोट (Ref 840) चयन भयो'));
  });

  root.querySelector('#btn-mon-csv')?.addEventListener('click', () => {
    const rows = getFiltered();
    downloadCSV('dharohar_pan_nepal_monuments.csv', rows, [
      'id',
      'category',
      'unescoRef',
      'yearListed',
      'name',
      'district',
      'province',
      'era',
      'typology',
      'status',
      'lat',
      'lon',
      'summary',
    ]);
  });

  root.querySelector('#btn-mon-json')?.addEventListener('click', () => {
    downloadJSON('dharohar_pan_nepal_monuments.json', getFiltered());
  });

  refreshView();
  renderOpenSites(root.querySelector('#open-sites-slot'));
}

/* ==========================================================================
   SUB-TAB 3: 8 ARCHITECTURAL TYPOLOGIES, 2015 QUAKE AUDIT & 2024 THAME GLOF
   ========================================================================== */

function renderTypologyHazardsSubTab(root, data) {
  let activeTypologyId = data.typologies[0]?.id || 'pagoda';
  let activeMilestoneId = data.quake2015.milestones[4]?.id || data.quake2015.milestones[0]?.id;

  const qk = data.quake2015;
  const latest = qk.doaProgressAug2026;
  const th = data.thameGlof2024;

  const hazardIssueUrl = generateGitHubIssueUrl('monument-hazard-report.yml', '[Monument Hazard] ');

  root.innerHTML = `
    <!-- Section A: 8 Architectural Typologies Visual Key -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('Eight Architectural Typologies of Nepal — Visual & Resilience Key', 'नेपालका आठ वास्तुशैली — दृश्य तथा उत्थानशीलता कुञ्जी'))}</h2>
          <p class="card-subtitle">${escapeHtml(
            t(
              'Select any typology card below to compare regional distribution, vernacular materials, and multi-hazard seismic/climatic adaptations across Tarai, Mid-Hills, Valley, and Trans-Himalaya.',
              'तराई, मध्यपहाड, उपत्यका र उच्च हिमालका ८ वास्तुशैलीहरूको निर्माण सामग्री र भूकम्पीय/जलवायु अनुकूलन अध्ययन गर्न कुनै शैली छान्नुहोस्।'
            )
          )}</p>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-sm" id="btn-export-typologies-csv">⬇ CSV</button>
          <a class="btn btn-primary btn-sm" href="${escapeHtml(hazardIssueUrl)}" target="_blank" rel="noopener">
            ⚠ ${escapeHtml(t('Report Monument Hazard (GitHub)', 'स्मारक जोखिम रिपोर्ट गर्नुहोस्'))}
          </a>
        </div>
      </div>

      <div class="grid-4" id="typology-selector-grid">
        ${data.typologies
          .map(
            (tp) => `
            <button type="button" data-typology-id="${escapeHtml(tp.id)}" class="card" style="text-align:left;cursor:pointer;padding:0.75rem;display:flex;align-items:center;gap:0.65rem;transition:border-color 0.15s,background 0.15s">
              ${typologySilhouetteSvg(tp.id)}
              <div style="min-width:0">
                <div class="text-sm" style="font-weight:750;color:var(--ink)">${escapeHtml(t(tp.name, tp.nameNe))}</div>
                <div class="text-xs text-muted" style="line-height:1.3">${escapeHtml(tp.ecologicalBelt)}</div>
              </div>
            </button>
          `
          )
          .join('')}
      </div>

      <div id="typology-detail-panel" class="mt-2"></div>
    </div>

    <!-- Section B: 2015 Gorkha Earthquake 920-Monument Reconstruction Tracker -->
    <div class="card mt-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t(qk.eventTitle, qk.eventTitleNe))}</h2>
          <p class="card-subtitle">${escapeHtml(qk.dateAd)} (${escapeHtml(qk.dateBs)}) · ${escapeHtml(qk.magnitude)} · ${escapeHtml(t(`monuments damaged in ${qk.affectedDistricts} districts`, `${formatNumber(qk.affectedDistricts)} जिल्लाका स्मारकमा क्षति`))}</p>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-sm" id="btn-export-quake-csv">⬇ ${escapeHtml(t('Milestones CSV', 'उपलब्धि CSV'))}</button>
          <a class="btn btn-lapis btn-sm" href="${ECOSYSTEM_LINKS.quakeWatch}" target="_blank" rel="noopener">
            🌋 ${escapeHtml(t('Open Nepal Quake Watch', 'नेपाल भूकम्प निगरानी खोल्नुहोस्'))} ↗
          </a>
        </div>
      </div>

      <div class="grid-2 mb-2">
        <div>
          <div class="flex-between text-sm mb-1">
            <strong>${escapeHtml(t('Rebuilt by August 2026, of 920 damaged', 'क्षतिग्रस्त ९२० मध्ये अगस्ट २०२६ सम्म पुनःनिर्मित'))}</strong>
            <span class="badge badge-malachite">${escapeHtml(latest.rebuiltDisplay)}</span>
          </div>
          ${renderStackedBar({
            total: qk.totalDamaged,
            segments: [
              { label: t('Rebuilt', 'पुनःनिर्माण सम्पन्न'), value: latest.rebuiltCount, color: 'var(--malachite)' },
              { label: t('Ongoing or remaining', 'निर्माणाधीन / बाँकी'), value: latest.remainingCount, color: 'var(--gold)' },
            ],
          })}
          <p class="text-xs text-muted mt-1" style="margin-bottom:0">${escapeHtml(latest.note)}
            <a href="${escapeHtml(latest.sourceUrl)}" target="_blank" rel="noopener">${escapeHtml(latest.sourceTitle)}</a></p>
        </div>

        <div>
          <div class="text-sm mb-1"><strong>${escapeHtml(t('Cumulative Milestone Trajectory', 'क्रमिक पुनःनिर्माण प्रगति'))}</strong></div>
          ${renderBarChart({
            maxVal: qk.totalDamaged,
            items: [
              {
                label: t('Damaged in 2015', '२०७२ मा क्षतिग्रस्त जम्मा स्मारक'),
                value: qk.totalDamaged,
                displayValue: `${formatNumber(qk.totalDamaged)} (100%)`,
                color: 'var(--vermilion)',
              },
              {
                label: t('End-2021 NRA Handover to DoA', '२०२१ अन्त्य · NRA हस्तान्तरण'),
                value: qk.nraHandoverEnd2021.rebuiltCount,
                displayValue: qk.nraHandoverEnd2021.rebuiltDisplay,
                color: 'var(--gold)',
              },
              {
                label: t('Mid-2024 DoA Progress Audit', '२०२४ मध्य · पुरातत्व विभाग प्रगति'),
                value: qk.doaProgressMid2024.rebuiltApprox,
                displayValue: qk.doaProgressMid2024.rebuiltRangeDisplay,
                color: 'var(--gold)',
              },
              {
                label: t('August 2026', 'अगस्ट २०२६'),
                value: latest.rebuiltCount,
                displayValue: latest.rebuiltDisplay,
                color: 'var(--malachite)',
              },
            ],
          })}
        </div>
      </div>

      <h3 class="mt-2">${escapeHtml(t('Six Landmark Reconstruction Milestones (2016 – 2024)', 'छ प्रमुख ऐतिहासिक पुनःनिर्माण उपलब्धिहरू (२०१६–२०२४)'))}</h3>
      <p class="text-xs text-muted mb-1">${escapeHtml(t('Click any node along the chronology to inspect construction approach, craftsmanship, and conservation debates.', 'पुनःनिर्माण विधि र संरक्षण बहस हेर्न तलको कालक्रम बिन्दुमा क्लिक गर्नुहोस्।'))}</p>
      <div id="quake-timeline-slot"></div>
      <div id="quake-milestone-detail" class="mt-1"></div>
    </div>

    <!-- Section C: August 16, 2024 Thame GLOF Heritage & ICH Dossier -->
    <div class="card mt-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t(th.eventTitle, th.eventTitleNe))}</h2>
          <p class="card-subtitle">${escapeHtml(th.dateAd)} (${escapeHtml(th.dateBs)}, ${escapeHtml(th.timeLocal)}) · ${escapeHtml(th.location)}</p>
        </div>
        <div class="flex-row">
          <a class="btn btn-lapis btn-sm" href="${ECOSYSTEM_LINKS.traya}" target="_blank" rel="noopener">
            🛰 ${escapeHtml(t('Nepal TRAYA Multi-Hazard', 'नेपाल TRAYA बहु-जोखिम'))} ↗
          </a>
          <a class="btn btn-malachite btn-sm" href="${ECOSYSTEM_LINKS.cryosphere}" target="_blank" rel="noopener">
            ❄ ${escapeHtml(t('Cryosphere Inventory', 'हिममण्डल अभिलेख'))} ↗
          </a>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card malachite">
          <div class="kpi-label">${escapeHtml(t('Fatalities', 'मानवीय क्षति'))}</div>
          <div class="kpi-value">${escapeHtml(formatNumber(th.impacts.fatalities))}</div>
          <div class="kpi-note">${escapeHtml(t('Daytime breach (~1:30 PM) aided evacuation', 'दिउँसो ~१:३० बजेको घटनाले ज्यान जोगियो'))}</div>
        </div>
        <div class="kpi-card vermilion">
          <div class="kpi-label">${escapeHtml(t('Displaced Residents', 'विस्थापित बासिन्दा'))}</div>
          <div class="kpi-value">${escapeHtml(formatNumber(th.impacts.displacedPeople))}</div>
          <div class="kpi-note">${escapeHtml(t('Upper & Lower Ngole Cho breach', 'माथिल्लो र तल्लो ङोले छो विस्फोट'))}</div>
        </div>
        <div class="kpi-card gold">
          <div class="kpi-label">${escapeHtml(t('Homes & Lodges', 'घर र लज क्षति'))}</div>
          <div class="kpi-value">${escapeHtml(t('7–20 Homes + 5 Lodges', '७–२० घर + ५ लज'))}</div>
          <div class="kpi-note">${escapeHtml(t('Thyanbo basin cascading flood', 'थ्यान्बो जलाधार बाढी प्रभाव'))}</div>
        </div>
        <div class="kpi-card lapis">
          <div class="kpi-label">${escapeHtml(t('Civic Infrastructure', 'सार्वजनिक पूर्वाधार'))}</div>
          <div class="kpi-value">${escapeHtml(t('School · Clinic · Hydro', 'विद्यालय · क्लिनिक · हाइड्रो'))}</div>
          <div class="kpi-note">${escapeHtml(t('Severed local micro-hydro power', 'स्थानीय लघु जलविद्युत अवरुद्ध'))}</div>
        </div>
      </div>

      <p class="text-sm"><strong>${escapeHtml(t('Cascading Glacial Mechanism', 'हिमताल विस्फोटन प्रक्रिया'))}:</strong> ${escapeHtml(t(th.mechanism, th.mechanismNe))}</p>

      <div class="grid-2 mt-1">
        <div class="callout ecology" style="margin:0">
          <strong>✓ ${escapeHtml(t('Elevated Ridge Sanctuary Survived Intact', 'उच्च डाँडाको थामे गुम्बा सुरक्षित रह्यो'))}</strong>
          <p class="text-sm mt-1" style="margin-bottom:0">${escapeHtml(th.heritageResilience.survived)}</p>
        </div>
        <div class="callout danger" style="margin:0">
          <strong>✕ ${escapeHtml(t('Lower-Valley Sacred & Vernacular Fabric Swept Away', 'तल्लो उपत्यकाका माने पर्खाल र छ्योर्तेन बगे'))}</strong>
          <p class="text-sm mt-1" style="margin-bottom:0">${escapeHtml(th.heritageResilience.damaged)}</p>
        </div>
      </div>

      <div class="callout mt-2" style="margin-bottom:0">
        <div class="flex-between mb-1">
          <strong>🕊 ${escapeHtml(th.unescoResponse.mechanism)} — ${escapeHtml(t('Living ICH Recovery Response', 'अमूर्त सांस्कृतिक सम्पदा पुनःस्थापना'))}</strong>
          <span class="badge badge-lapis">${escapeHtml(t('Climate–Heritage Interface', 'जलवायु–सम्पदा अन्तरसम्बन्ध'))}</span>
        </div>
        <p class="text-sm" style="margin-bottom:0.4rem">${escapeHtml(t(th.unescoResponse.focus, th.unescoResponse.focusNe))}</p>
        <p class="text-xs text-muted" style="margin-bottom:0"><strong>${escapeHtml(t('Spatial Lesson for Himalayan Planning', 'हिमाली योजना सिकाइ'))}:</strong> ${escapeHtml(th.heritageResilience.lesson)}</p>
      </div>
    </div>

    <div class="flex-between mt-2">
      <div class="text-xs text-muted">
        ${escapeHtml(t('Sources: DoA/NRA progress reports (2021–2026), KVPT, ICIMOD/DHM Thame GLOF Briefs, UNESCO HEF.', 'स्रोत: पुरातत्व विभाग / NRA (२०२१–२०२६), KVPT, ICIMOD/DHM, युनेस्को HEF।'))}
      </div>
      <button type="button" class="btn btn-sm" id="btn-export-hazards-json">⬇ ${escapeHtml(t('Export Full Typology & Hazards JSON', 'पूर्ण वास्तुशैली र जोखिम JSON डाउनलोड'))}</button>
    </div>
  `;

  function updateTypologyDetail() {
    const tp = data.typologies.find((x) => x.id === activeTypologyId) || data.typologies[0];
    root.querySelectorAll('[data-typology-id]').forEach((btn) => {
      const isSel = btn.dataset.typologyId === tp.id;
      btn.style.borderColor = isSel ? 'var(--terracotta)' : 'var(--border)';
      btn.style.background = isSel ? 'var(--terracotta-soft)' : 'var(--surface)';
    });

    const panel = root.querySelector('#typology-detail-panel');
    panel.innerHTML = `
      <div class="card" style="background:var(--surface-elevated)">
        <div class="flex-between mb-1">
          <div style="display:flex;align-items:center;gap:0.85rem">
            ${typologySilhouetteSvg(tp.id)}
            <div>
              <h3 style="margin-bottom:0.15rem">${escapeHtml(t(tp.name, tp.nameNe))}</h3>
              <span class="badge badge-terracotta">${escapeHtml(tp.ecologicalBelt)}</span>
            </div>
          </div>
          <span class="badge badge-gold">${escapeHtml(tp.regions)}</span>
        </div>

        <div class="grid-3 mt-2">
          <div>
            <strong class="text-xs" style="text-transform:uppercase;color:var(--terracotta)">${escapeHtml(t('Core Materials & Structure', 'निर्माण सामग्री र संरचना'))}</strong>
            <p class="text-sm mt-1" style="margin-bottom:0">${escapeHtml(tp.materials)}</p>
          </div>
          <div>
            <strong class="text-xs" style="text-transform:uppercase;color:var(--malachite)">${escapeHtml(t('Seismic & Climatic Resilience', 'भूकम्पीय तथा जलवायु उत्थानशीलता'))}</strong>
            <ul class="text-sm mt-1" style="padding-left:1.1rem;margin:0">
              ${tp.resilienceTraits.map((tr) => `<li>${escapeHtml(tr)}</li>`).join('')}
            </ul>
          </div>
          <div>
            <strong class="text-xs" style="text-transform:uppercase;color:var(--lapis)">${escapeHtml(t('Iconic Nepal Examples', 'प्रमुख नेपाली उदाहरणहरू'))}</strong>
            <ul class="text-sm mt-1" style="padding-left:1.1rem;margin:0">
              ${tp.examples.map((ex) => `<li>${escapeHtml(ex)}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>
    `;
  }

  function updateQuakeTimeline() {
    const slot = root.querySelector('#quake-timeline-slot');
    const detailEl = root.querySelector('#quake-milestone-detail');
    const ms = qk.milestones.find((m) => m.id === activeMilestoneId) || qk.milestones[0];

    slot.innerHTML = renderChronoTimeline({
      events: qk.milestones,
      selectedId: ms.id,
    });

    slot.querySelectorAll('[data-chrono-id]').forEach((g) => {
      g.addEventListener('click', () => {
        activeMilestoneId = g.dataset.chronoId;
        updateQuakeTimeline();
      });
    });

    detailEl.innerHTML = `
      <div class="callout heritage" style="margin-bottom:0">
        <div class="flex-between mb-1">
          <strong>${escapeHtml(ms.yearLabel)} — ${escapeHtml(t(ms.title, ms.titleNe))}</strong>
          <span class="badge badge-terracotta">${escapeHtml(ms.district)}</span>
        </div>
        <p class="text-xs mb-1"><strong>${escapeHtml(t('Reconstruction Approach', 'पुनःनिर्माण विधि'))}:</strong> ${escapeHtml(ms.approach)}</p>
        <p class="text-sm" style="margin-bottom:0">${escapeHtml(ms.details)}</p>
      </div>
    `;
  }

  root.querySelectorAll('[data-typology-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTypologyId = btn.dataset.typologyId;
      updateTypologyDetail();
    });
  });

  root.querySelector('#btn-export-typologies-csv')?.addEventListener('click', () => {
    downloadCSV('dharohar_8_architectural_typologies.csv', data.typologies, [
      'id',
      'name',
      'ecologicalBelt',
      'regions',
      'materials',
      'resilienceTraits',
      'examples',
    ]);
  });

  root.querySelector('#btn-export-quake-csv')?.addEventListener('click', () => {
    downloadCSV('dharohar_2015_quake_monument_milestones.csv', qk.milestones, [
      'id',
      'yearLabel',
      'title',
      'district',
      'approach',
      'details',
    ]);
  });

  root.querySelector('#btn-export-hazards-json')?.addEventListener('click', () => {
    downloadJSON('dharohar_typology_hazards_dossier.json', data);
  });

  updateTypologyDetail();
  updateQuakeTimeline();
}

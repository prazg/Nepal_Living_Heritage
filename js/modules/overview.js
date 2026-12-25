/**
 * Dharohar Nepal · Flagship Overview & 2,300-Year Chronology Hub
 *
 * Exports:
 *   - renderOverviewHub(container, ctx)
 *
 * Architecture:
 *   1. Audience-Lens Adaptive Hero Banner (All / Researcher / Architect / Community / Student / Policymaker)
 *   2. 10-Card 5x2 Symmetrical National Heritage KPI Ribbon (clickable deep-links)
 *   3. Signature Centerpiece 1: Interactive 2,300-Year Nepal Cultural Heritage Chronology (249 BCE – 2026 CE)
 *   4. Signature Centerpiece 2: Unified All-Nepal 7-Province Living Heritage Multi-Layer Map + Inspector
 *   5. Cross-Portal Ecosystem Bridge Strip (Nepal_Heritage_Catalogue, Nepal_Quake_Watch, Nepal_TRAYA, Nepal_Open_Observatory)
 */

import {
  loadJson,
  escapeHtml,
  t,
  state,
  formatNumber,
  formatDualEraDate,
  ECOSYSTEM_LINKS,
  PROVINCE_COLORS,
  downloadCSV,
  downloadJSON,
} from '../core/heritageCore.js';
import { createNepalMap } from '../core/mapEngine.js';
import { renderChronoTimeline, renderBarChart } from '../core/charts.js';

const LENS_COPY = {
  all: {
    eyebrowEn: '249 BCE – 2026 CE · All 7 Provinces · Open Living Heritage Observatory',
    eyebrowNe: 'ई.पू. २४९ – २०२६ · ७ वटै प्रदेश · खुला जीवन्त सम्पदा वेधशाला',
    titleEn: 'Dharohar Nepal: Living Heritage Across Stone, Water, Script & Commons',
    titleNe: 'धरोहर नेपाल: शिला, जल, लिपि र सामुदायिक सम्पदाको जीवन्त अभिलेख',
    descEn:
      'An open-access observatory of cultural heritage inside Nepal—connecting 2,067+ monuments, 573 Kathmandu Valley stone spouts, 124 mother tongues, 14 scripts, dual Bikram & Nepal Sambat ritual calendars, indigenous commons, and stolen deities going back to their shrines.',
    descNe:
      'नेपालभित्रका २,०६७+ स्मारक, ५७३ ढुङ्गेधारा, १२४ मातृभाषा, १४ लिपि, विक्रम र नेपाल संवत् जात्रा चक्र, आदिवासी सामुदायिक संस्था र मूल मन्दिरमा फर्किँदै गरेका देवमूर्तिको एकीकृत खुला वेधशाला।',
    ctas: [
      { labelEn: 'Find a Temple, Stupa or Gumba', labelNe: 'मन्दिर, स्तूप वा गुम्बा खोज्नुहोस्', hub: 'sacred', sub: 'register', style: 'btn-malachite' },
      { labelEn: 'Explore 573 Hitis & Monuments', labelNe: 'हिति र स्मारक हेर्नुहोस्', hub: 'architecture', sub: 'hiti', style: 'btn-primary' },
      { labelEn: 'Repatriated Gods In-Situ', labelNe: 'सम्पदा फिर्ता अभिलेख', hub: 'commons', sub: 'repatriation', style: 'btn-gold' },
      { labelEn: '124 Languages & 14 Scripts', labelNe: '१२४ भाषा र १४ लिपि', hub: 'epigraphy', sub: 'languages', style: 'btn-lapis' },
    ],
  },
  researcher: {
    eyebrowEn: 'Researcher & Historian Lens · Primary Epigraphy, NGMCP & Provenance',
    eyebrowNe: 'अनुसन्धानकर्ता दृष्टिकोण · अभिलेख, पाण्डुलिपि र प्रमाण-शृङ्खला',
    titleEn: 'Primary Epigraphy, 180,000+ Manuscripts & Provenance Chains',
    titleNe: 'ऐतिहासिक अभिलेख, १,८०,०००+ पाण्डुलिपि र प्रमाण-शृङ्खला',
    descEn:
      'Trace 2,275 years of dated inscriptions from Ashoka’s 249 BCE Lumbini pillar and Manadeva’s 464 CE stele to Prithvi Malla’s 1357 CE Dullu Kīrti Stambha and Pratap Malla’s 1654 15-script stone—paired with live AIC IIIF lookups, Wikidata SPARQL, and CSV/JSON open data exports.',
    descNe:
      'ई.पू. २४९ को अशोक स्तम्भदेखि ४६४ को मानदेव अभिलेख, १३५७ को दुल्लु कीर्तिस्तम्भ र १६५४ को १५ लिपि शिलालेखसम्म प्रमाणित ऐतिहासिक तथ्याङ्क, प्रत्यक्ष API र CSV/JSON निर्यात।',
    ctas: [
      { labelEn: 'Open Epigraphy & Inscriptions', labelNe: 'अभिलेख र शिलालेख', hub: 'epigraphy', sub: 'inscriptions', style: 'btn-primary' },
      { labelEn: 'Provenance & Taleju #130700', labelNe: 'तलेजु कण्ठहार र फिर्ता सूची', hub: 'commons', sub: 'repatriation', style: 'btn-gold' },
      { labelEn: 'Open Archives & Live APIs', labelNe: 'खुला अभिलेख र API', hub: 'archives', sub: 'archives', style: 'btn-lapis' },
    ],
  },
  architect: {
    eyebrowEn: 'Architect & Conservator Lens · Timber-Brick Seismic Typology & Hiti Hydrology',
    eyebrowNe: 'वास्तुकार र संरक्षणविद् दृष्टिकोण · भूकम्पप्रतिरोधी वास्तुकला र हिति जलप्रणाली',
    titleEn: 'Seismic Timber Joinery, Gravity Hiti Networks & Post-2015 Restoration',
    titleNe: 'भूकम्पप्रतिरोधी काष्ठ वास्तुकला, हिति जलप्रणाली र पुनर्निर्माण',
    descEn:
      'Inspect traditional Newar pagoda load paths (Nyatapola 1702 CE, Indreshwar 1294 CE), KVWSMB’s 573 stone-spout hydrological recharge zones, 363 Bahas/Bahis, rammed-earth Lo Manthang murals, and the 920 monuments impacted by the 2015 Mw 7.8 Gorkha earthquake.',
    descNe:
      'न्यातपोल र इन्द्रेश्वरको भूकम्पप्रतिरोधी संरचना, ५७३ हिति-पोखरी जलचक्र, ३६३ बहाल-बही, लोमान्थाङ माटो वास्तुकला र २०७२ भूकम्पपछिको पुनर्निर्माण अध्ययन गर्नुहोस्।',
    ctas: [
      { labelEn: 'Hiti Hydrological Atlas', labelNe: 'हिति जलप्रणाली एटलस', hub: 'architecture', sub: 'hiti', style: 'btn-primary' },
      { labelEn: 'Typology & Seismic Resilience', labelNe: 'वास्तुशैली र भूकम्प जोखिम', hub: 'architecture', sub: 'typology', style: 'btn-gold' },
      { labelEn: 'UNESCO & 15 Tentative Sites', labelNe: 'युनेस्को र सम्भावित स्थल', hub: 'architecture', sub: 'monuments', style: 'btn-lapis' },
    ],
  },
  community: {
    eyebrowEn: 'Community & Guthi Lens · Living Shrines, Festivals & Indigenous Commons',
    eyebrowNe: 'समुदाय र गुठी दृष्टिकोण · जीवन्त मन्दिर, जात्रा र परम्परागत संस्था',
    titleEn: 'Stewards of Living Heritage: Guthis, Barghars, Nawas & Returned Deities',
    titleNe: 'जीवन्त सम्पदाका संरक्षक: गुठी, बरघर, नावा र फर्किएका देवता',
    descEn:
      'Explore how community trusts sustain Nepal’s living sanctuaries—from Patko Tole’s in-situ reinstallation of Laxmi-Narayan (Dec 2021) and Itumbaha’s living vihara museum (Jul 2023) to Tsum Valley’s 1920 Shyagya covenant, Barbardiya’s Badghar Act (2021), and 18 annual festivals.',
    descNe:
      'पट्को टोलमा लक्ष्मी-नारायणको पुनर्स्थापना, इटुम्बहाल विहार संग्रहालय, चुम उपत्यकाको श्याग्या अहिंसा प्रतिज्ञा, बर्दियाको बडघर ऐन र १८ जीवन्त जात्रा परम्परा अन्वेषण गर्नुहोस्।',
    ctas: [
      { labelEn: 'Indigenous Commons & Guthi', labelNe: 'गुठी र आदिवासी संस्था', hub: 'commons', sub: 'governance', style: 'btn-primary' },
      { labelEn: 'Living Festivals & Crafts', labelNe: 'जात्रा र जीवन्त शिल्प', hub: 'living', sub: 'festivals', style: 'btn-gold' },
      { labelEn: 'Sacred Landscapes & Beyuls', labelNe: 'पवित्र भू-दृश्य र बेयुल', hub: 'commons', sub: 'sacred', style: 'btn-malachite' },
    ],
  },
  student: {
    eyebrowEn: 'Student & Educator Lens · Interactive Chronology, Scripts & Musical Heritage',
    eyebrowNe: 'विद्यार्थी र शिक्षक दृष्टिकोण · कालक्रम, लिपि र सांस्कृतिक ज्ञान',
    titleEn: 'Learn 2,300 Years of Nepal’s Living Civilization Across All 7 Provinces',
    titleNe: '७ वटै प्रदेशमा फैलिएको २,३०० वर्षको नेपाली सभ्यता र सम्पदा अध्ययन',
    descEn:
      'Step through 14 milestone moments from 249 BCE to 2026 CE, compare Bikram Sambat and Nepal Sambat calendars, inspect 14 historic scripts from Brahmi to Ranjana and Sirijonga, and explore sacred sites from Lumbini (150 m) to Gosaikunda (4,380 m).',
    descNe:
      'ई.पू. २४९ देखि २०२६ सम्मका १४ प्रमुख कोसेढुङ्गा, विक्रम र नेपाल संवत् पात्रो, ब्राह्मीदेखि रञ्जना र सिरिजङ्गा लिपि, तथा लुम्बिनीदेखि गोसाइँकुण्डसम्मको यात्रा गर्नुहोस्।',
    ctas: [
      { labelEn: '14 Scripts & 124 Languages', labelNe: '१४ लिपि र १२४ भाषा', hub: 'epigraphy', sub: 'scripts', style: 'btn-primary' },
      { labelEn: 'Baja Music & 12 Living Crafts', labelNe: 'बाजा र १२ जीवन्त शिल्प', hub: 'living', sub: 'crafts', style: 'btn-gold' },
      { labelEn: 'Explore Sacred Landscapes', labelNe: 'पवित्र तीर्थस्थल हेर्नुहोस्', hub: 'commons', sub: 'sacred', style: 'btn-lapis' },
    ],
  },
  policymaker: {
    eyebrowEn: 'Policymaker & Palika Lens · 753 Local Levels, AMPA 2013 BS & Hazard Risk',
    eyebrowNe: 'नीति निर्माता र पालिका दृष्टिकोण · ७५३ स्थानीय तह, कानुन र जोखिम व्यवस्थापन',
    titleEn: 'Municipal Heritage Registers, Statutory Governance & Climate-Seismic Exposure',
    titleNe: 'पालिका सम्पदा दर्ता, कानुनी संरक्षण र जलवायु-भूकम्प जोखिम मूल्याङ्कन',
    descEn:
      'Bridge Ancient Monument Preservation Act (2013 BS) mandates, municipal statutory models like Barbardiya’s 2021 Badghar Act, UNESCO 47 COM 8B.19 follow-up for Tilaurakot-Kapilavastu, and climate-hazard threats from urban aquifer depletion to the Aug 2024 Thame GLOF.',
    descNe:
      'प्राचीन स्मारक संरक्षण ऐन २०१३, बर्दिया बडघर ऐन २०२१, तिलौराकोट युनेस्को मनोनयन र थामे हिमताल विस्फोटजस्ता जोखिमबीच पालिकास्तरीय सम्पदा संरक्षण योजना निर्माण गर्नुहोस्।',
    ctas: [
      { labelEn: 'Palika Heritage Register', labelNe: 'पालिका सम्पदा दर्ता', hub: 'archives', sub: 'register', style: 'btn-primary' },
      { labelEn: 'Statutory & Commons Governance', labelNe: 'कानुनी र सामुदायिक शासन', hub: 'commons', sub: 'governance', style: 'btn-gold' },
      { labelEn: 'Repatriation Campaigns (DoA)', labelNe: 'सम्पदा फिर्ता अभियान', hub: 'commons', sub: 'repatriation', style: 'btn-lapis' },
    ],
  },
};

const KPI_CARDS = [
  {
    accent: '',
    labelEn: 'UNESCO World Heritage',
    labelNe: 'युनेस्को विश्व सम्पदा',
    valueEn: '4 Sites + 15 Tentative',
    valueNe: '४ स्थल + १५ सम्भावित',
    noteEn: 'Kathmandu Valley, Lumbini, Sagarmatha, Chitwan; Tilaurakot deferred Jul 2025',
    noteNe: 'काठमाडौं उपत्यका, लुम्बिनी, सगरमाथा, चितवन; तिलौराकोट (जुलाई २०२५ स्थगित)',
    hub: 'architecture',
    sub: 'monuments',
  },
  {
    accent: 'gold',
    labelEn: 'DANAM Open Inventory',
    labelNe: 'DANAM खुला सूची',
    valueEn: '2,067+ Monuments',
    valueNe: '२,०६७+ स्मारक',
    noteEn: 'Temples, stupas, chaityas & shrines (NHDP Heidelberg / DoA)',
    noteNe: 'मन्दिर, स्तूप, चैत्य र देवल (NHDP / पुरातत्व विभाग)',
    hub: 'architecture',
    sub: 'monuments',
  },
  {
    accent: 'lapis',
    labelEn: 'Valley Stone Spouts',
    labelNe: 'उपत्यकाका ढुङ्गेधारा',
    valueEn: '573 Hitis',
    valueNe: '५७३ हिति',
    noteEn: 'KVWSMB 2019–2022 survey · Manga Hiti active since 570 CE',
    noteNe: 'KVWSMB सर्वेक्षण · मङ्गः हिति ५७० ई. देखि क्रियाशील',
    hub: 'architecture',
    sub: 'hiti',
  },
  {
    accent: 'malachite',
    labelEn: 'Newar Monasteries',
    labelNe: 'नेवार बौद्ध विहार',
    valueEn: '363 Bahas & Bahis',
    valueNe: '३६३ बहाल र बही',
    noteEn: 'Living Buddhist courtyards across Patan, Kathmandu & Bhaktapur',
    noteNe: 'पाटन, काठमाडौं र भक्तपुरका जीवन्त विहार संरचना',
    hub: 'architecture',
    sub: 'typology',
  },
  {
    accent: 'vermilion',
    labelEn: 'Linguistic Heritage',
    labelNe: 'भाषिक विविधता',
    valueEn: '124 Mother Tongues',
    valueNe: '१२४ मातृभाषा',
    noteEn: 'NSO Census 2021 · 4 families + Kusunda isolate · 14 scripts',
    noteNe: 'जनगणना २०२१ · ४ भाषा परिवार + कुसुन्डा · १४ लिपि',
    hub: 'epigraphy',
    sub: 'languages',
  },
  {
    accent: 'lapis',
    labelEn: 'Manuscript Corpus',
    labelNe: 'पाण्डुलिपि भण्डार',
    valueEn: '180,000+ MSS',
    valueNe: '१,८०,०००+ पाण्डुलिपि',
    noteEn: 'NGMCP / NGMPP microfilmed palm-leaf, thyasaphu & paper texts',
    noteNe: 'ताडपत्र, थ्यासफू र कागजी ग्रन्थ (NGMCP / राष्ट्रिय अभिलेखालय)',
    hub: 'archives',
    sub: 'archives',
  },
  {
    accent: 'gold',
    labelEn: 'Living Ritual Cycle',
    labelNe: 'जीवन्त जात्रा चक्र',
    valueEn: '18 Major Festivals',
    valueNe: '१८ प्रमुख जात्रा',
    noteEn: 'Mapped across Bikram Sambat & Nepal Sambat (12 Amanta months)',
    noteNe: 'विक्रम संवत् र नेपाल संवत् १२ चान्द्र महिनाअनुसार',
    hub: 'living',
    sub: 'festivals',
  },
  {
    accent: 'malachite',
    labelEn: 'Artisan Traditions',
    labelNe: 'परम्परागत शिल्प',
    valueEn: '12 Living Crafts',
    valueNe: '१२ जीवन्त शिल्प',
    noteEn: 'Paubha, Mithila, Dhaka, Lokta, Repoussé, Lost-Wax & Pottery',
    noteNe: 'पौभा, मिथिला, ढाका, लोक्ता, ढलोट र मृत्तिका कला',
    hub: 'living',
    sub: 'crafts',
  },
  {
    accent: '',
    labelEn: 'Returned from the US',
    labelNe: 'सम्पदा फिर्ता',
    valueEn: '127 Objects',
    valueNe: '१२७ वस्तु फिर्ता',
    noteEn: '203 from all countries by Jul 2026 · Taleju necklace still in Chicago',
    noteNe: '२०२६ जुलाईसम्म सबै देशबाट २०३ · तलेजु कण्ठहार अझै शिकागोमा',
    hub: 'commons',
    sub: 'repatriation',
  },
  {
    accent: 'vermilion',
    labelEn: '2015 Seismic Impact',
    labelNe: '२०७२ भूकम्प क्षति',
    valueEn: '920 Monuments',
    valueNe: '९२० स्मारक',
    noteEn: 'Damaged in 32 districts in 2015 · 825 rebuilt by Aug 2026',
    noteNe: '३२ जिल्लामा क्षति · २०२६ अगस्टसम्म ८२५ पुनर्निर्माण',
    hub: 'architecture',
    sub: 'typology',
  },
];

/**
 * Curated UNESCO World Heritage & Regional Highlights spanning all 7 provinces
 * so the unified overview map guarantees rich all-Nepal coverage.
 */
const UNESCO_REGIONAL_HIGHLIGHTS = [
  {
    id: 'whs-ktm-valley',
    name: 'Kathmandu Valley UNESCO WHS (7 Monument Zones)',
    province: 'Bagmati',
    district: 'Kathmandu / Lalitpur / Bhaktapur',
    lat: 27.7048,
    lon: 85.3076,
    designation: 'UNESCO Cultural WHS (Ref. 121bis, 1979)',
    summary: 'Three historic royal Durbar Squares (Kathmandu, Patan, Bhaktapur), Swayambhunath, Boudhanath, Pashupatinath, and Changu Narayan.',
    targetHub: 'architecture',
    targetSub: 'monuments',
  },
  {
    id: 'whs-lumbini',
    name: 'Lumbini, Birthplace of the Lord Buddha',
    province: 'Lumbini',
    district: 'Rupandehi',
    lat: 27.4698,
    lon: 83.2757,
    designation: 'UNESCO Cultural WHS (Ref. 666, 1997)',
    summary: 'Maya Devi Temple, sacred Puskarini pond, and Emperor Ashoka’s 249 BCE inscribed sandstone pillar.',
    targetHub: 'architecture',
    targetSub: 'monuments',
  },
  {
    id: 'whs-sagarmatha',
    name: 'Sagarmatha National Park (Beyul Khumbu)',
    province: 'Koshi',
    district: 'Solukhumbu',
    lat: 27.9320,
    lon: 86.7150,
    designation: 'UNESCO Natural WHS (Ref. 120, 1979)',
    summary: 'High-Himalayan Sherpa cultural landscape encompassing Tengboche, Pangboche, and Thame monasteries alongside Nawa forest commons.',
    targetHub: 'commons',
    targetSub: 'sacred',
  },
  {
    id: 'whs-chitwan',
    name: 'Chitwan National Park & Tharu Buffer Commons',
    province: 'Bagmati',
    district: 'Chitwan',
    lat: 27.5291,
    lon: 84.3542,
    designation: 'UNESCO Natural WHS (Ref. 284, 1984)',
    summary: 'Subtropical Tarai biodiversity sanctuary interwoven with Tharu, Bote, and Darai riverine cultural heritage and Devghat corridor.',
    targetHub: 'commons',
    targetSub: 'governance',
  },
  {
    id: 'tent-janaki-mandir',
    name: 'Ram Janaki Temple, Janakpurdham',
    province: 'Madhesh',
    district: 'Dhanusha',
    lat: 26.7304,
    lon: 85.9255,
    designation: 'UNESCO Tentative List (2008) · Mithila Cultural Heart',
    summary: 'Iconic Mughal-Rajput-Maithil marble temple (1910 CE) anchoring Vivaha Panchami, sacred ponds (Sagar), and living Mithila wall painting.',
    targetHub: 'architecture',
    targetSub: 'monuments',
  },
  {
    id: 'tent-tilaurakot',
    name: 'Tilaurakot–Kapilavastu Archaeological Complex',
    province: 'Lumbini',
    district: 'Kapilvastu',
    lat: 27.5736,
    lon: 83.0531,
    designation: 'UNESCO Tentative List (Deferred Jul 2025, Decision 47 COM 8B.19)',
    summary: 'Fortified ancient capital of the Shakya Republic where Siddhartha Gautama spent his youth; nomination deferred at 47th WHC (July 2025) for supplementary documentation.',
    targetHub: 'architecture',
    targetSub: 'monuments',
  },
  {
    id: 'tent-sinja-valley',
    name: 'Sinja Valley (Khas Malla Capital)',
    province: 'Karnali',
    district: 'Jumla',
    lat: 29.3175,
    lon: 82.0600,
    designation: 'UNESCO Tentative List (2008) · Cradle of Nepali Language',
    summary: '12th–14th c. western Khas Malla imperial heartland preserving stone Pancha Dewals, stepped wells, and early Khas-Nepali epigraphy.',
    targetHub: 'epigraphy',
    targetSub: 'inscriptions',
  },
  {
    id: 'tent-gorkha-palace',
    name: 'Gorkha Durbar & Kalika Hilltop Complex',
    province: 'Gandaki',
    district: 'Gorkha',
    lat: 28.0033,
    lon: 84.6297,
    designation: 'UNESCO Tentative List (1996)',
    summary: '16th–17th c. ridge-top palace and shrine complex showcasing hybrid hill-Newar carved wood architecture overlooking the Manaslu massif.',
    targetHub: 'architecture',
    targetSub: 'monuments',
  },
  {
    id: 'tent-ramagrama',
    name: 'Ramagrama Relic Stupa',
    province: 'Lumbini',
    district: 'Parasi',
    lat: 27.4981,
    lon: 83.6814,
    designation: 'UNESCO Tentative List (1996)',
    summary: 'The only unopened original Mauryan-era earthen stupa still enshrining bodily relics of Shakyamuni Buddha along the Jharahi River.',
    targetHub: 'architecture',
    targetSub: 'monuments',
  },
  {
    id: 'regional-dadeldhura-ajayameru',
    name: 'Ajayamerukot Medieval Katyuri / Doti Citadel',
    province: 'Sudurpashchim',
    district: 'Dadeldhura',
    lat: 29.3350,
    lon: 80.5450,
    designation: 'Far-Western Stone Citadel & Deval Heritage',
    summary: '14th-century carved stone palace ruins, Naula water reservoirs, and Shikhara stone temples of the medieval Doti Kingdom.',
    targetHub: 'architecture',
    targetSub: 'monuments',
  },
];

const PROVINCE_ORDER = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'];

function normProv(p) {
  const s = String(p || '').trim();
  if (s === 'Sudurpaschim') return 'Sudurpashchim';
  return s;
}

export async function renderOverviewHub(container, ctx = {}) {
  const navigate = typeof ctx.navigate === 'function' ? ctx.navigate : () => {};
  const activeLens = (ctx.state && ctx.state.lens) || state.lens || 'all';
  const lensCopy = LENS_COPY[activeLens] || LENS_COPY.all;
  const dualEraLabel =
    ctx.bsToday && ctx.nsToday ? formatDualEraDate(ctx.bsToday, ctx.nsToday, state.lang) : '';

  const [chronoData, repatData, sacredData, govData] = await Promise.all([
    loadJson('./data/commons/chronology.json'),
    loadJson('./data/commons/repatriation_insitu.json'),
    loadJson('./data/commons/sacred_landscapes.json'),
    loadJson('./data/commons/indigenous_governance.json'),
  ]);

  const milestones = chronoData.milestones || [];
  const repatCases = repatData.cases || [];
  const sacredSites = sacredData.landscapes || [];
  const institutions = govData.institutions || [];
  const eras = (chronoData.metadata && chronoData.metadata.eras) || [
    'Mauryan',
    'Licchavi',
    'Khas & Early Medieval',
    'Malla',
    'Modern & Statutory',
    'Repatriation & Resilience',
  ];

  // Interactive local state for chronology & unified map
  let selectedEra = 'ALL';
  let selectedChronoId = milestones[0] ? milestones[0].id : null;
  const mapLayers = {
    sacred: true,
    repatriation: true,
    chronology: true,
    unesco: true,
  };
  let selectedInspector = null;

  container.innerHTML = `
    <!-- 1. Audience-Lens Adaptive Hero Banner -->
    <section class="hero-banner" aria-label="${escapeHtml(t('Overview Banner', 'परिचय ब्यानर'))}">
      <div class="flex-between" style="align-items:center;margin-bottom:0.45rem">
        <div class="hero-eyebrow" style="margin-bottom:0">
          <span aria-hidden="true">🪔</span>
          <span>${escapeHtml(t(lensCopy.eyebrowEn, lensCopy.eyebrowNe))}</span>
        </div>
        ${
          dualEraLabel
            ? `<span class="badge" style="background:rgba(255,255,255,0.16);color:#faf6ef">${escapeHtml(dualEraLabel)}</span>`
            : ''
        }
      </div>
      <h1>${escapeHtml(t(lensCopy.titleEn, lensCopy.titleNe))}</h1>
      <p>${escapeHtml(t(lensCopy.descEn, lensCopy.descNe))}</p>
      <div class="hero-actions">
        ${lensCopy.ctas
          .map(
            (c) => `
          <button type="button" class="btn ${c.style}" data-hero-hub="${escapeHtml(c.hub)}" data-hero-sub="${escapeHtml(c.sub || '')}">
            ${escapeHtml(t(c.labelEn, c.labelNe))} →
          </button>
        `
          )
          .join('')}
        <a class="btn" href="${escapeHtml(ECOSYSTEM_LINKS.heritageCatalogue)}" target="_blank" rel="noopener"
           style="background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.32);color:#fff">
          ${escapeHtml(t('Diaspora Counterpart: Nepal Heritage Catalogue ↗', 'प्रवासी कलाकृति: नेपाल सम्पदा सूची ↗'))}
        </a>
      </div>
    </section>

    <!-- 2. 10-Card 5x2 Symmetrical National Heritage KPI Ribbon -->
    <section aria-label="${escapeHtml(t('National Heritage Indicators', 'राष्ट्रिय सम्पदा सूचकाङ्क'))}">
      <div class="kpi-grid kpi-grid-5">
        ${KPI_CARDS.map(
          (k) => `
          <div class="kpi-card ${k.accent}" role="button" tabindex="0"
               data-kpi-hub="${escapeHtml(k.hub)}" data-kpi-sub="${escapeHtml(k.sub || '')}"
               style="cursor:pointer" title="${escapeHtml(t(`Open ${k.labelEn}`, `${k.labelNe} खोल्नुहोस्`))}">
            <div class="kpi-label">${escapeHtml(t(k.labelEn, k.labelNe))}</div>
            <div class="kpi-value">${escapeHtml(t(k.valueEn, k.valueNe))}</div>
            <div class="kpi-note">${escapeHtml(t(k.noteEn, k.noteNe))}</div>
          </div>
        `
        ).join('')}
      </div>
    </section>

    <!-- 3. Signature Centerpiece 1: 2,300-Year Nepal Cultural Heritage Chronology -->
    <section class="card" aria-labelledby="chrono-heading">
      <div class="card-header">
        <div>
          <h2 class="card-title" id="chrono-heading">
            ${escapeHtml(t('2,300-Year Nepal Cultural Heritage Chronology (249 BCE – 2026 CE)', 'नेपालको २,३०० वर्षको सांस्कृतिक सम्पदा कालक्रम (ई.पू. २४९ – २०२६)'))}
          </h2>
          <p class="card-subtitle">
            ${escapeHtml(t('14 verified milestones across 6 historical eras · Click any node to inspect primary evidence and jump straight into the corresponding observatory hub.', '६ ऐतिहासिक युगका १४ प्रमाणित कोसेढुङ्गा · विस्तृत विवरण र सम्बन्धित खण्ड हेर्न कुनै पनि बिन्दुमा क्लिक गर्नुहोस्।'))}
          </p>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-sm" id="chrono-csv-btn">⬇ CSV</button>
          <button type="button" class="btn btn-sm" id="chrono-json-btn">⬇ JSON</button>
        </div>
      </div>

      <div class="chip-row mb-1" id="chrono-era-chips" role="tablist" aria-label="Filter chronology by era"></div>
      <div id="chrono-svg-host"></div>
      <div id="chrono-detail-host" class="mt-2"></div>
    </section>

    <!-- 4. Signature Centerpiece 2: Unified All-Nepal 7-Province Living Heritage Multi-Layer Map -->
    <section class="card mt-2" aria-labelledby="unified-map-heading">
      <div class="card-header">
        <div>
          <h2 class="card-title" id="unified-map-heading">
            ${escapeHtml(t('All-Nepal 7-Province Living Heritage Multi-Layer Atlas', 'सम्पूर्ण नेपाल ७-प्रदेश जीवन्त सम्पदा बहु-तह एटलस'))}
          </h2>
          <p class="card-subtitle">
            ${escapeHtml(t('Toggle thematic heritage layers across all 77 Survey Department districts · Click any site marker or district polygon to inspect.', '७७ वटै जिल्लामा फैलिएका सम्पदा तहहरू छान्नुहोस् · विवरण हेर्न कुनै पनि स्थान वा जिल्लामा क्लिक गर्नुहोस्।'))}
          </p>
        </div>
        <div class="flex-row text-xs" id="map-layer-toggles">
          <label class="chip active" style="display:inline-flex;align-items:center;gap:0.35rem;cursor:pointer">
            <input type="checkbox" data-layer="sacred" checked style="accent-color:#1e5f4b" />
            <span class="legend-swatch" style="background:#1e5f4b;border-radius:50%"></span>
            <span>${escapeHtml(t(`Sacred Landscapes (${sacredSites.length})`, `पवित्र स्थल (${sacredSites.length})`))}</span>
          </label>
          <label class="chip active" style="display:inline-flex;align-items:center;gap:0.35rem;cursor:pointer">
            <input type="checkbox" data-layer="repatriation" checked style="accent-color:#b8293d" />
            <span class="legend-swatch" style="background:#b8293d;border-radius:50%"></span>
            <span>${escapeHtml(t(`Returned and Missing Deities (${repatCases.length})`, `फिर्ता भएका र हराएका देवमूर्ति (${formatNumber(repatCases.length)})`))}</span>
          </label>
          <label class="chip active" style="display:inline-flex;align-items:center;gap:0.35rem;cursor:pointer">
            <input type="checkbox" data-layer="chronology" checked style="accent-color:#243c7a" />
            <span class="legend-swatch" style="background:#243c7a;border-radius:50%"></span>
            <span>${escapeHtml(t(`Chronology (${milestones.length})`, `कालक्रम स्थल (${milestones.length})`))}</span>
          </label>
          <label class="chip active" style="display:inline-flex;align-items:center;gap:0.35rem;cursor:pointer">
            <input type="checkbox" data-layer="unesco" checked style="accent-color:#9e3528" />
            <span class="legend-swatch" style="background:#9e3528;border-radius:50%"></span>
            <span>${escapeHtml(t(`UNESCO & Regional (${UNESCO_REGIONAL_HIGHLIGHTS.length})`, `युनेस्को र क्षेत्रीय (${UNESCO_REGIONAL_HIGHLIGHTS.length})`))}</span>
          </label>
        </div>
      </div>

      <div class="split-60-40">
        <div>
          <div id="overview-nepal-map"></div>
        </div>
        <div id="overview-map-inspector"></div>
      </div>

      <div class="grid-2 mt-2">
        <div class="card" style="background:var(--surface-elevated)">
          <div class="card-header" style="margin-bottom:0.5rem">
            <div>
              <h3 style="margin:0">${escapeHtml(t('7-Province Mapped Heritage Balance', '७ वटै प्रदेशमा सम्पदा वितरण'))}</h3>
              <p class="card-subtitle">${escapeHtml(t('Active points across Sacred, Repatriation, Chronology & UNESCO/Regional layers', 'पवित्र भू-दृश्य, फिर्ता स्थल, कालक्रम र युनेस्को/क्षेत्रीय तहको समग्र वितरण'))}</p>
            </div>
          </div>
          <div id="overview-province-bars"></div>
        </div>

        <div class="card" style="background:var(--surface-elevated)">
          <div class="card-header" style="margin-bottom:0.5rem">
            <div>
              <h3 style="margin:0">${escapeHtml(t('7 Indigenous Commons & Stewardship Pillars', '७ आदिवासी सामुदायिक सम्पदा प्रणाली'))}</h3>
              <p class="card-subtitle">${escapeHtml(t('Living customary & statutory institutions protecting monuments, hitis & sacred forests', 'मन्दिर, हिति, कुलो र पवित्र वन जोगाउने समुदाय-आधारित प्रणाली'))}</p>
            </div>
            <button type="button" class="btn btn-sm" id="jump-governance-btn">${escapeHtml(t('Open Governance →', 'संस्था हेर्नुहोस् →'))}</button>
          </div>
          <div class="chip-row" style="gap:0.45rem">
            ${institutions
              .map(
                (inst) => `
              <span class="badge badge-terracotta" title="${escapeHtml(inst.community)}">
                ${escapeHtml(inst.name)} · ${escapeHtml(inst.nepali)}
              </span>
            `
              )
              .join('')}
          </div>
          <div class="callout ecology mt-1 mb-1">
            <strong>${escapeHtml(t('From Licchavi Guthis to 2021 Municipal Law:', 'लिच्छवि गुठीदेखि २०२१ को पालिका कानुनसम्म:'))}</strong>
            ${escapeHtml(
              t(
                'Barbardiya Municipality enacted the Badghar System Operation Act in Jan 2021, while Tsum Valley’s 1920 Shyagya non-violence sanctuary and Khumbu’s Shingi Nawa protect high-Himalayan heritage ecosystems.',
                'बर्दियाको बारबर्दिया नगरपालिकाले २०२१ जनवरीमा बडघर ऐन जारी गर्‍यो भने चुम उपत्यकाको १९२० श्याग्या अहिंसा प्रतिज्ञा र खुम्बुको सिङ्गी नावाले हिमाली सम्पदा जोगाएका छन्।'
              )
            )}
          </div>
        </div>
      </div>
    </section>

    <!-- 5. Cross-Portal Ecosystem Bridge Strip -->
    <section class="card mt-2" aria-labelledby="ecosystem-heading">
      <div class="card-header">
        <div>
          <h2 class="card-title" id="ecosystem-heading">
            ${escapeHtml(t('Open Nepal Heritage & Scientific Ecosystem Bridge', 'खुला नेपाल सम्पदा र वैज्ञानिक वेधशाला सञ्जाल'))}
          </h2>
          <p class="card-subtitle">
            ${escapeHtml(t('Dharohar Nepal connects in-situ cultural heritage with diaspora provenance, live seismology, multi-hazard monitoring, and 77-district ecology.', 'धरोहर नेपालले मूल-स्थल सम्पदा, प्रवासी संग्रहालय सूची, भूकम्प मापन, बहु-प्रकोप र पारिस्थितिकी वेधशालाहरूलाई जोड्छ।'))}
          </p>
        </div>
      </div>
      <div class="grid-4">
        <article class="card" style="border-top:3px solid var(--gold);padding:0.95rem">
          <span class="badge badge-gold mb-1">${escapeHtml(t('Diaspora Counterpart', 'प्रवासी पूरक पोर्टल'))}</span>
          <h3>Nepal Heritage Catalogue</h3>
          <p class="text-sm">${escapeHtml(t('Tracks Nepali sculptures, paubhas, and ritual bronzes held in foreign museums outside Nepal—closing the provenance loop with Dharohar’s in-situ pedestals.', 'विदेशका संग्रहालयमा रहेका नेपाली कलाकृति ट्र्याक गर्दै धरोहरको मूल-स्थल अभिलेखसँग प्रमाण-शृङ्खला जोड्छ।'))}</p>
          <a class="btn btn-sm btn-gold" href="${escapeHtml(ECOSYSTEM_LINKS.heritageCatalogue)}" target="_blank" rel="noopener">
            ${escapeHtml(t('Open Catalogue ↗', 'सूची खोल्नुहोस् ↗'))}
          </a>
        </article>

        <article class="card" style="border-top:3px solid var(--vermilion);padding:0.95rem">
          <span class="badge badge-vermilion mb-1">${escapeHtml(t('Seismic Exposure', 'भूकम्पीय जोखिम'))}</span>
          <h3>Nepal Quake Watch</h3>
          <p class="text-sm">${escapeHtml(t('Live USGS & NSC seismicity alongside active Himalayan fault geometry—contextualizing the 920 monuments damaged in 2015 and pagoda seismic mechanics.', 'प्रत्यक्ष भूकम्प मापन र सक्रिय फल्ट नक्सा—२०७२ मा क्षतिग्रस्त ९२० सम्पदा र प्यागोडा संरचनाको सन्दर्भ।'))}</p>
          <a class="btn btn-sm" href="${escapeHtml(ECOSYSTEM_LINKS.quakeWatch)}" target="_blank" rel="noopener">
            ${escapeHtml(t('Open Quake Watch ↗', 'भूकम्प वेधशाला ↗'))}
          </a>
        </article>

        <article class="card" style="border-top:3px solid var(--lapis);padding:0.95rem">
          <span class="badge badge-lapis mb-1">${escapeHtml(t('Multi-Hazard & GLOF', 'बहु-प्रकोप र हिमताल'))}</span>
          <h3>Nepal TRAYA</h3>
          <p class="text-sm">${escapeHtml(t('Real-time flood, landslide, wildfire, and cryosphere intelligence—vital after the August 2024 Thame GLOF struck high-Himalayan Sherpa heritage.', 'बाढी, पहिरो, डढेलो र हिमताल विस्फोट (जस्तै अगस्ट २०२४ थामे GLOF) जोखिम अनुगमन।'))}</p>
          <a class="btn btn-sm btn-lapis" href="${escapeHtml(ECOSYSTEM_LINKS.traya)}" target="_blank" rel="noopener">
            ${escapeHtml(t('Open Nepal TRAYA ↗', 'TRAYA खोल्नुहोस् ↗'))}
          </a>
        </article>

        <article class="card" style="border-top:3px solid var(--malachite);padding:0.95rem">
          <span class="badge badge-malachite mb-1">${escapeHtml(t('Ecology & Monsoon', 'पारिस्थितिकी र मनसुन'))}</span>
          <h3>Nepal Open Observatory</h3>
          <p class="text-sm">${escapeHtml(t('77-district climate, monsoon rainfall, and wetland indicators illuminating Ramsar sacred sites (Gosaikunda, Mai Pokhari) and Lumbini Sarus Crane wetlands.', '७७ जिल्लाको जलवायु, मनसुन र सिमसार तथ्याङ्क—गोसाइँकुण्ड, माई पोखरी र लुम्बिनी पारिस्थितिकी सन्दर्भ।'))}</p>
          <a class="btn btn-sm btn-malachite" href="${escapeHtml(ECOSYSTEM_LINKS.openObservatory)}" target="_blank" rel="noopener">
            ${escapeHtml(t('Open Observatory ↗', 'वेधशाला खोल्नुहोस् ↗'))}
          </a>
        </article>
      </div>
    </section>
  `;

  // Wire hero & KPI deep-links
  container.querySelectorAll('[data-hero-hub]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.heroHub, btn.dataset.heroSub || null));
  });
  container.querySelectorAll('[data-kpi-hub]').forEach((card) => {
    const go = () => navigate(card.dataset.kpiHub, card.dataset.kpiSub || null);
    card.addEventListener('click', go);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        go();
      }
    });
  });

  const govBtn = container.querySelector('#jump-governance-btn');
  if (govBtn) govBtn.addEventListener('click', () => navigate('commons', 'governance'));

  // Chronology CSV / JSON Exports
  container.querySelector('#chrono-csv-btn').addEventListener('click', () => {
    downloadCSV(
      'dharohar_nepal_chronology_249bce_2026ce.csv',
      milestones.map((m) => ({
        id: m.id,
        yearSort: m.yearSort,
        yearLabel: m.yearLabel,
        era: m.era,
        title: m.title,
        location: m.location,
        province: m.province || '',
        lat: m.lat,
        lon: m.lon,
        targetHub: `${m.targetHub}/${m.targetSub}`,
        summary: m.summary,
      }))
    );
  });
  container.querySelector('#chrono-json-btn').addEventListener('click', () => {
    downloadJSON('dharohar_nepal_chronology_249bce_2026ce.json', chronoData);
  });

  /* ---------- Signature Centerpiece 1: Chronology Controller ---------- */
  const eraChipsHost = container.querySelector('#chrono-era-chips');
  const chronoSvgHost = container.querySelector('#chrono-svg-host');
  const chronoDetailHost = container.querySelector('#chrono-detail-host');

  function getFilteredMilestones() {
    if (selectedEra === 'ALL') return milestones;
    return milestones.filter((m) => m.era === selectedEra);
  }

  function renderChronologySection() {
    const filtered = getFilteredMilestones();
    if (!filtered.some((m) => m.id === selectedChronoId)) {
      selectedChronoId = filtered[0] ? filtered[0].id : null;
    }

    eraChipsHost.innerHTML = [
      { id: 'ALL', label: t(`All Eras (${milestones.length})`, `सबै युग (${milestones.length})`) },
      ...eras.map((er) => {
        const count = milestones.filter((m) => m.era === er).length;
        return { id: er, label: `${er} (${count})` };
      }),
    ]
      .map(
        (c) => `
        <button type="button" class="chip${selectedEra === c.id ? ' active' : ''}" data-era="${escapeHtml(c.id)}">
          ${escapeHtml(c.label)}
        </button>
      `
      )
      .join('');

    eraChipsHost.querySelectorAll('[data-era]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedEra = btn.dataset.era;
        renderChronologySection();
      });
    });

    chronoSvgHost.innerHTML = renderChronoTimeline({
      events: filtered,
      selectedId: selectedChronoId,
    });

    chronoSvgHost.querySelectorAll('[data-chrono-id]').forEach((node) => {
      node.addEventListener('click', () => {
        selectedChronoId = node.dataset.chronoId;
        renderChronologySection();
      });
    });

    const activeIdx = filtered.findIndex((m) => m.id === selectedChronoId);
    const active = activeIdx >= 0 ? filtered[activeIdx] : filtered[0];

    if (!active) {
      chronoDetailHost.innerHTML = `<div class="empty-state">${escapeHtml(t('No milestones in this era.', 'यस युगमा कुनै अभिलेख छैन।'))}</div>`;
      return;
    }

    const prevItem = activeIdx > 0 ? filtered[activeIdx - 1] : null;
    const nextItem = activeIdx < filtered.length - 1 ? filtered[activeIdx + 1] : null;

    chronoDetailHost.innerHTML = `
      <div class="card" style="background:var(--surface-elevated);border-left:4px solid ${escapeHtml(active.color || 'var(--terracotta)')}">
        <div class="flex-between mb-1">
          <div class="flex-row">
            <span class="badge" style="background:${escapeHtml(active.color || 'var(--terracotta)')};color:#fff">${escapeHtml(active.yearLabel)}</span>
            <span class="badge badge-muted">${escapeHtml(active.era)}</span>
            <span class="text-xs text-muted">📍 ${escapeHtml(active.location)} · <span class="font-mono">${Number(active.lat).toFixed(4)}°N, ${Number(active.lon).toFixed(4)}°E</span></span>
          </div>
          <div class="flex-row">
            <button type="button" class="btn btn-sm" id="chrono-prev-btn" ${prevItem ? '' : 'disabled'}>← ${escapeHtml(t('Prev', 'अघिल्लो'))}</button>
            <span class="text-xs text-muted font-mono">${activeIdx + 1} / ${filtered.length}</span>
            <button type="button" class="btn btn-sm" id="chrono-next-btn" ${nextItem ? '' : 'disabled'}>${escapeHtml(t('Next', 'पछिल्लो'))} →</button>
          </div>
        </div>
        <h3 style="font-family:var(--font-display);font-size:1.12rem;margin-bottom:0.35rem">
          ${escapeHtml(t(active.title, active.titleNe || active.title))}
        </h3>
        <p style="margin-bottom:0.85rem">${escapeHtml(t(active.summary, active.summaryNe || active.summary))}</p>
        <div class="flex-between">
          <span class="text-xs text-muted">
            ${escapeHtml(t('Linked Observatory Module:', 'सम्बद्ध वेधशाला खण्ड:'))}
            <code>#${escapeHtml(active.targetHub)}/${escapeHtml(active.targetSub)}</code>
          </span>
          <button type="button" class="btn btn-primary btn-sm" id="chrono-jump-btn">
            ${escapeHtml(t('Inspect in Dedicated Hub →', 'सम्बन्धित खण्डमा जानुहोस् →'))}
          </button>
        </div>
      </div>
    `;

    const prevBtn = chronoDetailHost.querySelector('#chrono-prev-btn');
    const nextBtn = chronoDetailHost.querySelector('#chrono-next-btn');
    const jumpBtn = chronoDetailHost.querySelector('#chrono-jump-btn');
    if (prevBtn && prevItem) {
      prevBtn.addEventListener('click', () => {
        selectedChronoId = prevItem.id;
        renderChronologySection();
      });
    }
    if (nextBtn && nextItem) {
      nextBtn.addEventListener('click', () => {
        selectedChronoId = nextItem.id;
        renderChronologySection();
      });
    }
    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => navigate(active.targetHub, active.targetSub || null));
    }
  }

  renderChronologySection();

  /* ---------- Signature Centerpiece 2: Unified All-Nepal Multi-Layer Map ---------- */
  const mapHost = container.querySelector('#overview-nepal-map');
  const inspectorHost = container.querySelector('#overview-map-inspector');
  const provBarsHost = container.querySelector('#overview-province-bars');

  function buildCombinedPoints() {
    const pts = [];

    if (mapLayers.sacred) {
      for (const s of sacredSites) {
        pts.push({
          id: `sacred-${s.id}`,
          layer: 'sacred',
          layerLabel: t('Sacred Landscape', 'पवित्र भू-दृश्य'),
          label: s.name,
          subLabel: s.nepali || '',
          province: normProv(s.province),
          district: s.district,
          lat: s.lat,
          lon: s.lon,
          radius: 5.5,
          color: '#1e5f4b',
          badgeClass: 'badge-malachite',
          metaLine: `${formatNumber(s.elevM)} m · ${s.conservationStatus}`,
          summary: s.ecologyCultureNexus,
          targetHub: 'commons',
          targetSub: 'sacred',
          tooltipHtml: `<strong>${escapeHtml(s.name)}</strong><br><span style="color:var(--malachite);font-weight:700">${escapeHtml(t('Sacred Landscape', 'पवित्र स्थल'))} · ${formatNumber(s.elevM)} m</span><br><span style="color:var(--ink-muted)">${escapeHtml(s.district)}, ${escapeHtml(s.province)}</span>`,
        });
      }
    }

    if (mapLayers.repatriation) {
      for (const c of repatCases) {
        const isPending = c.status === 'Pending / Active Campaign';
        const isInSitu = c.status === 'Reinstalled In-Situ';
        const ptColor = isPending ? '#b8293d' : isInSitu ? '#1e5f4b' : '#a67212';
        const statusText = isPending
          ? t('Not yet returned', 'फिर्ता हुन बाँकी')
          : isInSitu
            ? t('Back in place', 'मूल स्थानमा पुनर्स्थापित')
            : t('Returned to Nepal', 'नेपाल फिर्ता');
        pts.push({
          id: `repat-${c.id}`,
          layer: 'repatriation',
          layerLabel: statusText,
          label: c.artifact,
          subLabel: c.artifactNe || '',
          province: normProv(c.province),
          district: c.district,
          lat: c.lat,
          lon: c.lon,
          radius: isPending || isInSitu ? 6 : 4.8,
          color: ptColor,
          badgeClass: isPending ? 'badge-vermilion' : isInSitu ? 'badge-malachite' : 'badge-gold',
          metaLine: `${c.originalShrine} · ${c.returnDate}`,
          summary: c.notes,
          targetHub: 'commons',
          targetSub: 'repatriation',
          tooltipHtml: `<strong>${escapeHtml(c.artifact)}</strong><br><span style="color:${ptColor};font-weight:700">${escapeHtml(statusText)}</span><br><span style="color:var(--ink-muted)">${escapeHtml(c.originalShrine)}</span>`,
        });
      }
    }

    if (mapLayers.chronology) {
      for (const m of milestones) {
        pts.push({
          id: `chrono-${m.id}`,
          layer: 'chronology',
          layerLabel: `${m.yearLabel} · ${m.era}`,
          label: m.title,
          subLabel: m.titleNe || '',
          province: normProv(m.province),
          district: m.location,
          lat: m.lat,
          lon: m.lon,
          radius: 5.2,
          color: '#243c7a',
          badgeClass: 'badge-lapis',
          metaLine: `${m.yearLabel} · ${m.location}`,
          summary: m.summary,
          targetHub: m.targetHub,
          targetSub: m.targetSub,
          tooltipHtml: `<strong>${escapeHtml(m.yearLabel)} — ${escapeHtml(m.shortLabel)}</strong><br><span style="color:var(--lapis);font-weight:700">${escapeHtml(m.era)}</span><br><span style="color:var(--ink-muted)">${escapeHtml(m.location)}</span>`,
        });
      }
    }

    if (mapLayers.unesco) {
      for (const u of UNESCO_REGIONAL_HIGHLIGHTS) {
        pts.push({
          id: `unesco-${u.id}`,
          layer: 'unesco',
          layerLabel: u.designation,
          label: u.name,
          subLabel: '',
          province: normProv(u.province),
          district: u.district,
          lat: u.lat,
          lon: u.lon,
          radius: 6.2,
          color: '#9e3528',
          badgeClass: 'badge-terracotta',
          showLabel: ['whs-lumbini', 'tent-janaki-mandir', 'tent-sinja-valley', 'whs-sagarmatha'].includes(u.id),
          metaLine: `${u.district} (${u.province}) · ${u.designation}`,
          summary: u.summary,
          targetHub: u.targetHub,
          targetSub: u.targetSub,
          tooltipHtml: `<strong>${escapeHtml(u.name)}</strong><br><span style="color:var(--terracotta);font-weight:700">${escapeHtml(u.designation)}</span><br><span style="color:var(--ink-muted)">${escapeHtml(u.district)}, ${escapeHtml(u.province)}</span>`,
        });
      }
    }

    return pts.map((pt) => ({
      ...pt,
      onClick: (clicked) => {
        selectedInspector = { type: 'point', data: clicked };
        renderInspector();
      },
    }));
  }

  function renderInspector() {
    if (!selectedInspector) {
      inspectorHost.innerHTML = `
        <div class="card" style="height:100%;background:var(--surface-elevated);display:flex;flex-direction:column;justify-content:space-between">
          <div>
            <span class="badge badge-terracotta mb-1">${escapeHtml(t('Interactive Atlas Inspector', 'अन्तरक्रियात्मक एटलस विवरण'))}</span>
            <h3>${escapeHtml(t('Click Any Site Marker or District', 'कुनै पनि सम्पदा बिन्दु वा जिल्ला छान्नुहोस्'))}</h3>
            <p class="text-sm">
              ${escapeHtml(
                t(
                  'Use the checkboxes above to show or hide sacred landscapes, returned and missing deities, chronology sites, and UNESCO and regional highlights. Zoom and pan into Kathmandu Valley, Lumbini, Mustang, or Karnali.',
                  'माथिका चेकबक्स प्रयोग गरी पवित्र भू-दृश्य, फिर्ता भएका र हराएका देवमूर्ति, कालक्रम स्थल र युनेस्को/क्षेत्रीय स्थल हेर्नुहोस्।'
                )
              )}
            </p>
            <div class="callout heritage text-xs">
              <strong>${escapeHtml(t('Quick Highlights:', 'प्रमुख आकर्षण:'))}</strong><br />
              • <strong>Patko Tole, Patan:</strong> Vasudeva-Kamalaja reinstalled <em>in-situ</em> (Dec 4–5, 2021).<br />
              • <strong>Tilaurakot-Kapilavastu:</strong> UNESCO nomination deferred July 2025 (Decision 47 COM 8B.19).<br />
              • <strong>Sinja &amp; Dullu (Karnali):</strong> Western Khas Malla imperial capital &amp; 1357 CE Kīrti Stambha.
            </div>
          </div>
          <div class="flex-row mt-1">
            <button type="button" class="btn btn-sm btn-primary" data-ins-hub="commons" data-ins-sub="repatriation">
              ${escapeHtml(t('Repatriation Ledger →', 'फिर्ता अभिलेख →'))}
            </button>
            <button type="button" class="btn btn-sm btn-malachite" data-ins-hub="commons" data-ins-sub="sacred">
              ${escapeHtml(t('Sacred Landscapes →', 'पवित्र भू-दृश्य →'))}
            </button>
          </div>
        </div>
      `;
      inspectorHost.querySelectorAll('[data-ins-hub]').forEach((b) => {
        b.addEventListener('click', () => navigate(b.dataset.insHub, b.dataset.insSub || null));
      });
      return;
    }

    if (selectedInspector.type === 'point') {
      const p = selectedInspector.data;
      inspectorHost.innerHTML = `
        <div class="card" style="height:100%;background:var(--surface-elevated);border-top:3px solid ${escapeHtml(p.color)}">
          <div class="flex-between mb-1">
            <span class="badge ${escapeHtml(p.badgeClass || 'badge-terracotta')}">${escapeHtml(p.layerLabel)}</span>
            <span class="text-xs font-mono text-muted">${Number(p.lat).toFixed(4)}°N, ${Number(p.lon).toFixed(4)}°E</span>
          </div>
          <h3 style="font-family:var(--font-display);font-size:1.1rem;margin-bottom:0.2rem">${escapeHtml(p.label)}</h3>
          ${p.subLabel ? `<div class="text-sm text-muted mb-1">${escapeHtml(p.subLabel)}</div>` : ''}
          <div class="text-xs text-muted mb-1"><strong>${escapeHtml(p.province || 'Nepal')}</strong> · ${escapeHtml(p.metaLine || p.district || '')}</div>
          <p class="text-sm">${escapeHtml(p.summary || '')}</p>
          <div class="flex-row mt-1">
            <button type="button" class="btn btn-sm btn-primary" id="ins-open-hub">
              ${escapeHtml(t('Explore Dedicated Hub →', 'सम्बन्धित खण्ड खोल्नुहोस् →'))}
            </button>
            <button type="button" class="btn btn-sm" id="ins-reset">${escapeHtml(t('Clear', 'खाली गर्नुहोस्'))}</button>
          </div>
        </div>
      `;
      inspectorHost.querySelector('#ins-open-hub').addEventListener('click', () => navigate(p.targetHub, p.targetSub || null));
      inspectorHost.querySelector('#ins-reset').addEventListener('click', () => {
        selectedInspector = null;
        renderInspector();
      });
      return;
    }

    if (selectedInspector.type === 'district') {
      const d = selectedInspector.data;
      const dProv = normProv(d.province);
      const activePts = buildCombinedPoints();
      const dLower = String(d.name || '').toLowerCase();
      const exactMatches = activePts.filter((pt) => String(pt.district || '').toLowerCase().includes(dLower));
      const provMatches = activePts.filter((pt) => normProv(pt.province) === dProv);
      const listToShow = exactMatches.length ? exactMatches : provMatches.slice(0, 6);

      inspectorHost.innerHTML = `
        <div class="card" style="height:100%;background:var(--surface-elevated);border-top:3px solid var(--terracotta)">
          <div class="flex-between mb-1">
            <span class="badge badge-terracotta">${escapeHtml(dProv)} Province</span>
            <span class="text-xs font-mono text-muted">${escapeHtml(d.pcode || '')}</span>
          </div>
          <h3 style="font-family:var(--font-display);font-size:1.14rem">${escapeHtml(d.name)} District</h3>
          ${
            d.pop
              ? `<div class="text-xs text-muted mb-1">${escapeHtml(t('COD-PS Population:', 'जनसंख्या (COD-PS):'))} <strong>${formatNumber(d.pop)}</strong></div>`
              : ''
          }
          <div class="text-xs font-mono text-muted mb-1">
            ${escapeHtml(
              exactMatches.length
                ? t(`${exactMatches.length} active heritage sites in ${d.name}:`, `${d.name} जिल्लामा ${exactMatches.length} सम्पदा स्थल:`)
                : t(`No direct pins in ${d.name} under active layers — showing ${dProv} Province highlights (${provMatches.length} total):`, `${d.name} मा प्रत्यक्ष बिन्दु छैन — ${dProv} प्रदेशका प्रमुख स्थल (${provMatches.length}):`)
            )}
          </div>
          <div style="display:flex;flex-direction:column;gap:0.4rem;max-height:235px;overflow-y:auto;padding-right:0.2rem">
            ${
              listToShow.length
                ? listToShow
                    .map(
                      (pt) => `
                  <div style="padding:0.45rem 0.6rem;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface)">
                    <div class="flex-between">
                      <strong class="text-xs">${escapeHtml(pt.label)}</strong>
                      <span class="badge ${escapeHtml(pt.badgeClass)}" style="font-size:0.65rem">${escapeHtml(pt.layerLabel)}</span>
                    </div>
                    <div class="text-xs text-muted">${escapeHtml(pt.metaLine || '')}</div>
                  </div>
                `
                    )
                    .join('')
                : `<div class="text-xs text-muted">${escapeHtml(t('Toggle more layers above to reveal mapped heritage.', 'थप तहहरू सक्रिय गर्नुहोस्।'))}</div>`
            }
          </div>
          <div class="flex-row mt-1">
            <button type="button" class="btn btn-sm btn-primary" id="ins-palika-btn">${escapeHtml(t('Palika Register →', 'पालिका दर्ता →'))}</button>
            <button type="button" class="btn btn-sm" id="ins-clear-dist">${escapeHtml(t('Clear', 'खाली गर्नुहोस्'))}</button>
          </div>
        </div>
      `;
      inspectorHost.querySelector('#ins-palika-btn').addEventListener('click', () => navigate('archives', 'register'));
      inspectorHost.querySelector('#ins-clear-dist').addEventListener('click', () => {
        selectedInspector = null;
        renderInspector();
      });
    }
  }

  function renderProvinceBars(points) {
    const counts = new Map(PROVINCE_ORDER.map((p) => [p, 0]));
    for (const pt of points) {
      const p = normProv(pt.province);
      if (counts.has(p)) counts.set(p, counts.get(p) + 1);
    }
    const items = PROVINCE_ORDER.map((prov) => ({
      label: prov,
      value: counts.get(prov) || 0,
      displayValue: `${counts.get(prov) || 0} ${t('sites', 'स्थल')}`,
      color: prov === 'Bagmati' ? 'var(--terracotta)' : prov === 'Koshi' ? 'var(--malachite)' : prov === 'Lumbini' ? 'var(--gold)' : 'var(--lapis)',
    }));
    provBarsHost.innerHTML = renderBarChart({ items });
  }

  const initialPoints = buildCombinedPoints();
  const mapLegend = [
    { color: '#1e5f4b', label: t('Sacred Landscapes / Reinstalled In-Situ', 'पवित्र भू-दृश्य / मूल स्थानमा स्थापित') },
    { color: '#a67212', label: t('Returned Artifacts (Museum / Vihara)', 'फिर्ता सम्पदा (संग्रहालय / विहार)') },
    { color: '#b8293d', label: t('Pending Repatriation Campaign', 'प्रतीक्षारत फिर्ता अभियान') },
    { color: '#243c7a', label: t('2,300-Year Chronology Landmarks', '२,३०० वर्ष कालक्रम स्थल') },
    { color: '#9e3528', label: t('UNESCO WHS & Regional Highlights', 'युनेस्को र क्षेत्रीय आकर्षण') },
  ];

  const nepalMap = await createNepalMap(mapHost, {
    points: initialPoints,
    legend: mapLegend,
    colorByDistrict: (p) => PROVINCE_COLORS[normProv(p.province)] || '#e7dfd3',
    onDistrictClick: (props) => {
      selectedInspector = { type: 'district', data: props };
      renderInspector();
    },
  });

  renderInspector();
  renderProvinceBars(initialPoints);

  // Wire layer checkboxes
  container.querySelectorAll('#map-layer-toggles input[type="checkbox"]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const layer = cb.dataset.layer;
      mapLayers[layer] = cb.checked;
      cb.closest('label').classList.toggle('active', cb.checked);
      const updated = buildCombinedPoints();
      nepalMap.update({ points: updated });
      renderProvinceBars(updated);
    });
  });
}

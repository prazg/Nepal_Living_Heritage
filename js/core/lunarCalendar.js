/**
 * Dharohar Nepal · Nepal Sambat lunar calendar
 *
 * Works out the lunar month and day (tithi) for any date from the positions of the sun and
 * moon at sunrise in Kathmandu, so the site can show the real Nepal Sambat month and the
 * coming dates of lunar festivals.
 *
 *  - Positions: truncated series from Meeus, Astronomical Algorithms, 2nd ed., ch. 25 and 47
 *    (good to about 0.01 degrees, or a minute or two in the time of a new moon).
 *  - A lunar month runs from new moon to new moon (amanta) and takes its name from the
 *    sidereal sign the sun enters during it. A month with no such entry is a leap month.
 *  - A day carries the tithi that is running at sunrise.
 *
 * The published panchang is the authority. When a tithi changes close to sunrise the two can
 * differ by a day, and some festivals follow the tithi at another time of day (see `at` below).
 * tests/core.test.mjs compares these results with published dates.
 */

const RAD = Math.PI / 180;
const DAY_MS = 86400000;
const LAT = 27.7172;
const LON = 85.324;

const norm = (deg) => ((deg % 360) + 360) % 360;
const sin = (deg) => Math.sin(deg * RAD);
const cos = (deg) => Math.cos(deg * RAD);

/** Julian day (UT) of 00:00 UTC on a Gregorian date. */
const jdOf = (iso) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS + 2440587.5;
const isoOf = (jd) => new Date(Math.round((jd - 2440587.5) * DAY_MS)).toISOString().slice(0, 10);
export const addDays = (iso, days) => isoOf(jdOf(iso) + days);

/** Terrestrial minus universal time, in days. About 69 seconds in the 2020s. */
const DELTA_T = 69 / 86400;

function sunLongitude(jd) {
  const T = (jd + DELTA_T - 2451545) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C =
    (1.914602 - 0.004817 * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
  const omega = 125.04 - 1934.136 * T;
  return norm(L0 + C - 0.00569 - 0.00478 * sin(omega));
}

// [D, M, M', F, coefficient in 1e-6 degrees]
const MOON_TERMS = [
  [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618],
  [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066],
  [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
  [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980],
  [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888],
  [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
  [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665], [0, 1, -2, 0, -2689],
  [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390], [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236],
  [0, 1, 2, 0, -2120], [0, 2, 0, 0, -2069], [2, -2, -1, 0, 2048], [2, 0, 1, -2, -1773],
  [2, 0, 0, 2, -1595], [4, -1, -1, 0, 1215], [0, 0, 2, 2, -1110],
];

function moonLongitude(jd) {
  const T = (jd + DELTA_T - 2451545) / 36525;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  let sum = 0;
  for (const [d, m, mp, f, coef] of MOON_TERMS) {
    sum += coef * E ** Math.abs(m) * sin(d * D + m * M + mp * Mp + f * F);
  }
  sum += 3958 * sin(119.75 + 131.849 * T) + 1962 * sin(Lp - F) + 318 * sin(53.09 + 479264.29 * T);
  const nutation = -0.00478 * sin(125.04 - 1934.136 * T);
  return norm(Lp + sum / 1e6 + nutation);
}

/** Angle from the sun to the moon, 0 at new moon and 180 at full moon. */
const elongation = (jd) => norm(moonLongitude(jd) - sunLongitude(jd));

/** Lahiri ayanamsa, the offset between tropical and sidereal longitude. */
const ayanamsa = (jd) => 23.85305 + ((jd - 2451545) / 365.25) * 0.0139697;
const siderealSign = (jd) => Math.floor(norm(sunLongitude(jd) - ayanamsa(jd)) / 30);

/** The new moon nearest to a Julian day, by Newton steps on the elongation. */
function newMoonNear(jd) {
  let t = jd;
  for (let i = 0; i < 8; i++) {
    const e = elongation(t);
    const step = (e > 180 ? 360 - e : -e) / 12.190749;
    t += step;
    if (Math.abs(step) < 1e-6) break;
  }
  return t;
}

function newMoonBefore(jd) {
  let t = newMoonNear(jd - elongation(jd) / 12.190749);
  if (t > jd) t = newMoonNear(t - 29.53);
  return t;
}

/** Julian day (UT) of sunrise in Kathmandu on a Nepali civil date. */
function sunrise(iso) {
  const noon = jdOf(iso) + 0.5 - LON / 360;
  const lambda = sunLongitude(noon);
  const declination = Math.asin(sin(23.4393) * sin(lambda)) / RAD;
  const M = 357.52911 + 0.98560028 * (noon - 2451545);
  const transit = noon + 0.0053 * sin(M) - 0.0069 * sin(2 * lambda);
  const h = Math.acos((sin(-0.833) - sin(LAT) * sin(declination)) / (cos(LAT) * cos(declination))) / RAD;
  return transit - h / 360;
}

const MOMENTS = {
  sunrise,
  // One muhurta (48 minutes) after sunrise.
  morning: (iso) => sunrise(iso) + 48 / 1440,
};

/** Tithi 1 to 30 at a moment: 1-15 is the bright half (thwa), 16-30 the dark half (ga). */
const tithiAt = (jd) => Math.floor(elongation(jd) / 12) + 1;

/** Nepal Sambat month index (1 = Kachhala) named by the sign the sun enters. */
const monthOfSign = (sign) => ((sign + 5) % 12) + 1;

const monthCache = new Map();

/** The lunar month that contains a Julian day: { start, end, idx, leap }. */
function monthAt(jd) {
  const start = newMoonBefore(jd);
  const key = Math.round(start);
  if (!monthCache.has(key)) {
    const end = newMoonNear(start + 29.53);
    const signAtStart = siderealSign(start);
    const signAtEnd = siderealSign(end);
    const leap = signAtStart === signAtEnd;
    monthCache.set(key, { start, end, leap, idx: monthOfSign((signAtStart + 1) % 12) });
  }
  return monthCache.get(key);
}

/**
 * Nepal Sambat lunar date for a Gregorian date (YYYY-MM-DD, Nepal time).
 * Returns { year, monthIdx, leap, tithi, half: 'thwa' | 'ga', day }.
 */
export function lunarDate(iso) {
  const jd = sunrise(iso);
  const month = monthAt(jd);
  const tithi = tithiAt(jd);
  // The era turns over at Kachhala Thwa 1, in October or November.
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7));
  const afterNewYear = month.idx <= 3 && m >= 10;
  const year = afterNewYear ? y - 879 : y - 880;
  return { year, monthIdx: month.idx, leap: month.leap, tithi, half: tithi <= 15 ? 'thwa' : 'ga', day: tithi <= 15 ? tithi : tithi - 15 };
}

/**
 * First date on or after `fromIso` when `tithi` of Nepal Sambat month `monthIdx` is running
 * at the given moment of the day. If the tithi misses every sunrise, the day it falls in is used.
 */
export function nextLunarDate(fromIso, monthIdx, tithi, at = 'sunrise') {
  const moment = MOMENTS[at];
  // Each day's position in the search: which lunar month, and which tithi, is running.
  const read = (iso) => {
    const jd = moment(iso);
    const month = monthAt(jd);
    return { tithi: tithiAt(jd), wanted: !month.leap && month.idx === monthIdx };
  };
  let before = read(addDays(fromIso, -1));
  for (let i = 0; i < 400; i++) {
    const iso = addDays(fromIso, i);
    const today = read(iso);
    // A tithi can last through two sunrises: the first one counts.
    if (today.wanted && today.tithi === tithi && !(before.wanted && before.tithi === tithi)) return iso;
    // Or it can start and end between two sunrises: then it belongs to the day it falls in.
    const tomorrow = read(addDays(iso, 1));
    const skipped =
      tomorrow.wanted && tomorrow.tithi === tithi + 1 && today.tithi === (tithi === 1 ? 30 : tithi - 1);
    if (skipped) return iso;
    before = today;
  }
  return null;
}

/** Kachhala Thwa 1 (Mha Puja), the first day of the Nepal Sambat year that begins in `adYear`. */
export function nepalSambatNewYear(adYear) {
  return nextLunarDate(`${adYear}-10-01`, 1, 1);
}


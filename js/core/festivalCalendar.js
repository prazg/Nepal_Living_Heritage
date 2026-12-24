/**
 * Dharohar Nepal · Festival dates
 *
 * Turns each festival's `dateRules` (data/living/festivals_ns.json) into real dates. A date
 * from a Government of Nepal holiday notice is used when there is one; otherwise the date is
 * calculated and marked as such, because a panchang can differ by a day.
 */

import { adToBs, bsToAd } from './heritageCore.js';
import { addDays, nextLunarDate } from './lunarCalendar.js';

const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

function nextBsDate(fromIso, month, day) {
  const { year } = adToBs(fromIso);
  for (const y of [year, year + 1]) {
    const iso = bsToAd(y, month, day);
    if (iso && iso >= fromIso) return iso;
  }
  return null; // past the end of the month table
}

const nextByRule = (fromIso, rule) =>
  rule.calendar === 'BS'
    ? nextBsDate(fromIso, rule.month, rule.day)
    : nextLunarDate(fromIso, rule.month, rule.tithi, rule.at);

/** Every published date for a festival, oldest first. */
function officialDates(festival, notices) {
  return (notices || [])
    .flatMap((n) => (n.dates[festival.id] || []).map((iso) => ({ iso, notice: n })))
    .sort((a, b) => a.iso.localeCompare(b.iso));
}

/** Coming dates for one festival from `fromIso`, within `withinDays`. */
export function festivalDates(festival, notices, fromIso, withinDays = 366) {
  const last = addDays(fromIso, withinDays);
  const published = officialDates(festival, notices);
  const found = [];

  for (const rule of festival.dateRules || []) {
    // Start a little early, in case the published day is later than the calculated one.
    let iso = nextByRule(addDays(fromIso, -2), rule);
    while (iso && iso <= last) {
      const near = published.find((p) => Math.abs(daysBetween(p.iso, iso)) <= 2);
      const date = near ? near.iso : iso;
      if (date >= fromIso && date <= last) {
        found.push({ festival, iso: date, labelEn: rule.labelEn, labelNe: rule.labelNe, notice: near?.notice || null });
      }
      iso = nextByRule(addDays(iso, 20), rule);
    }
  }
  if (!festival.dateRules?.length) {
    for (const p of published) {
      if (p.iso >= fromIso && p.iso <= last) {
        found.push({ festival, iso: p.iso, labelEn: 'Government holiday', labelNe: 'सार्वजनिक बिदा', notice: p.notice });
      }
    }
  }
  return found;
}

/** Coming dates for all festivals, soonest first, each with `daysAway`. */
export function upcomingFestivals(festivals, notices, fromIso, withinDays = 366) {
  return festivals
    .flatMap((f) => festivalDates(f, notices, fromIso, withinDays))
    .map((e) => ({ ...e, daysAway: daysBetween(fromIso, e.iso) }))
    .sort((a, b) => a.iso.localeCompare(b.iso) || a.festival.name.localeCompare(b.festival.name));
}

/* ---------- iCalendar (RFC 5545) ---------- */

const icsText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Lines may not be longer than 75 bytes, and a character must not be split. */
function fold(line) {
  const encoder = new TextEncoder();
  const out = [];
  let current = '';
  let size = 0;
  for (const ch of line) {
    const bytes = encoder.encode(ch).length;
    if (size + bytes > 74) {
      out.push(current);
      current = ' ';
      size = 1;
    }
    current += ch;
    size += bytes;
  }
  out.push(current);
  return out.join('\r\n');
}

export function toIcs(events, stamp = new Date()) {
  const dtstamp = stamp.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const compact = (iso) => iso.replace(/-/g, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Dharohar Nepal//Living Heritage Observatory//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Living festivals of Nepal',
  ];
  for (const e of events) {
    const basis = e.notice
      ? `Date from: ${e.notice.sourceTitle}.`
      : 'Calculated date. The published panchang can differ by a day, so check locally.';
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.festival.id}-${compact(e.iso)}@dharohar-nepal`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${compact(e.iso)}`,
      `DTEND;VALUE=DATE:${compact(addDays(e.iso, 1))}`,
      `SUMMARY:${icsText(e.festival.name)}`,
      `LOCATION:${icsText(e.festival.location)}`,
      `DESCRIPTION:${icsText(`${e.labelEn}. ${basis}`)}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/**
 * Dharohar Nepal · Zero-Dependency Editorial Heritage SVG Charts & Diagrams
 *  - renderBarChart: comparative bars (languages, municipalities, quake rebuild)
 *  - renderStackedBar: horizontal proportional distribution (KVWSMB 573 hitis, language families)
 *  - renderChronoTimeline: interactive 2,300-year Nepal heritage timeline (249 BCE – 2026 CE)
 *  - renderHitiCrossSection: annotated architectural cross-section of a Newar Hiti water system
 *  - renderCalendarMatrix: 12-month Nepal Sambat / Bikram Sambat festival matrix
 */

import { escapeHtml } from './heritageCore.js';

export function renderBarChart({ items = [], unit = '', maxVal = null } = {}) {
  if (!items.length) return '<div class="empty-state">No data available</div>';
  const max = maxVal || Math.max(1, ...items.map((d) => Number(d.value) || 0));
  return `
    <div style="display:flex;flex-direction:column;gap:0.55rem">
      ${items
        .map((d) => {
          const pct = Math.min(100, Math.max(2, ((Number(d.value) || 0) / max) * 100));
          return `
            <div>
              <div class="flex-between text-xs mb-1">
                <strong>${escapeHtml(d.label)}${d.sublabel ? ` <span class="text-muted" style="font-weight:400">(${escapeHtml(d.sublabel)})</span>` : ''}</strong>
                <span class="font-mono" style="font-weight:700">${escapeHtml(d.displayValue ?? `${d.value}${unit}`)}</span>
              </div>
              <div class="meter-bar" style="height:10px">
                <div class="meter-fill" style="width:${pct.toFixed(1)}%;background:${d.color || 'var(--terracotta)'}"></div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderStackedBar({ segments = [], total = null, height = 26 } = {}) {
  const sum = total || segments.reduce((a, s) => a + (Number(s.value) || 0), 0) || 1;
  const barHtml = segments
    .map((s) => {
      const pct = ((Number(s.value) || 0) / sum) * 100;
      if (pct <= 0) return '';
      return `<div title="${escapeHtml(s.label)}: ${s.value} (${pct.toFixed(1)}%)" style="width:${pct.toFixed(2)}%;background:${s.color};height:${height}px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:0.72rem;font-weight:700;overflow:hidden">${pct >= 11 ? `${Math.round(pct)}%` : ''}</div>`;
    })
    .join('');

  const legend = segments
    .map((s) => {
      const pct = ((Number(s.value) || 0) / sum) * 100;
      return `<span class="legend-item"><span class="legend-swatch" style="background:${s.color}"></span><strong>${escapeHtml(s.label)}</strong>: ${s.displayValue ?? s.value} (${pct.toFixed(1)}%)</span>`;
    })
    .join('');

  return `
    <div>
      <div style="display:flex;width:100%;border-radius:var(--radius-sm);overflow:hidden;border:1px solid var(--border)">${barHtml}</div>
      <div class="flex-row text-xs text-muted mt-1" style="gap:0.85rem">${legend}</div>
    </div>
  `;
}

export function renderChronoTimeline({ events = [], selectedId = null } = {}) {
  if (!events.length) return '<div class="empty-state">No timeline milestones</div>';
  const W = 860;
  const H = 175;
  const padX = 44;
  const yAxis = 88;
  const step = events.length > 1 ? (W - padX * 2) / (events.length - 1) : 0;

  const nodes = events
    .map((ev, i) => {
      const x = padX + i * step;
      const above = i % 2 === 0;
      const isSel = ev.id === selectedId;
      const yStem = above ? yAxis - 34 : yAxis + 34;
      const yYear = above ? yAxis - 52 : yAxis + 52;
      const yTitle = above ? yAxis - 38 : yAxis + 66;
      const col = ev.color || 'var(--terracotta)';
      return `
        <g data-chrono-id="${escapeHtml(ev.id)}" style="cursor:pointer">
          <line x1="${x.toFixed(1)}" y1="${yAxis}" x2="${x.toFixed(1)}" y2="${yStem}" stroke="${isSel ? col : 'var(--border-strong)'}" stroke-width="${isSel ? 2.2 : 1.2}" />
          <circle cx="${x.toFixed(1)}" cy="${yAxis}" r="${isSel ? 8.5 : 6}" fill="${col}" stroke="var(--surface)" stroke-width="2">
            <title>${escapeHtml(ev.yearLabel)} — ${escapeHtml(ev.title)}</title>
          </circle>
          <text x="${x.toFixed(1)}" y="${yYear}" text-anchor="middle" font-size="10.2" font-weight="800" fill="${col}">${escapeHtml(ev.yearLabel)}</text>
          <text x="${x.toFixed(1)}" y="${yTitle}" text-anchor="middle" font-size="9.5" font-weight="${isSel ? 750 : 600}" fill="var(--ink)">${escapeHtml(ev.shortLabel || ev.title)}</text>
        </g>
      `;
    })
    .join('');

  return `
    <div class="chart-wrap">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="2300-Year Nepal Cultural Heritage Chronology">
        <line x1="${padX - 14}" y1="${yAxis}" x2="${W - padX + 14}" y2="${yAxis}" stroke="var(--border-strong)" stroke-width="2.6" stroke-linecap="round" />
        ${nodes}
      </svg>
    </div>
  `;
}

/**
 * Architectural & Hydrological Cross-Section of a Traditional Newar Hiti (Dhunge Dhara)
 * System: Foothill Intake -> Rajkulo -> Pokhari Recharge -> Shallow Aquifer ->
 * Multi-layer Gravel/Sand/Charcoal Filter -> Terracotta Conduit -> Sunken Hiti Makara Spout -> Drainage.
 */
export function renderHitiCrossSection({ highlightStage = null } = {}) {
  const W = 820;
  const H = 265;
  const hi = (id) => (highlightStage === id ? 'stroke="var(--terracotta)" stroke-width="2.6"' : 'stroke="var(--border-strong)" stroke-width="1.2"');
  return `
    <div class="chart-wrap">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Traditional Newar Hiti Hydrological Cross-Section">
        <defs>
          <linearGradient id="hitiWater" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#243c7a" stop-opacity="0.82"/>
            <stop offset="100%" stop-color="#1e5f4b" stop-opacity="0.85"/>
          </linearGradient>
        </defs>
        <!-- Ground slope profile -->
        <path d="M 10,72 L 155,72 L 210,104 L 315,104 L 355,104 L 545,104 L 545,188 L 690,188 L 710,120 L 810,120 L 810,255 L 10,255 Z"
              fill="var(--bg-subtle)" stroke="var(--border-strong)" stroke-width="1.4" />

        <!-- Stage 1: Foothill & Rajkulo Canal -->
        <g data-hiti-stage="rajkulo" style="cursor:pointer">
          <rect x="22" y="54" width="130" height="22" rx="4" fill="#243c7a" opacity="0.18" ${hi('rajkulo')} />
          <path d="M 28,66 Q 88,60 150,70 L 214,108" fill="none" stroke="url(#hitiWater)" stroke-width="5" stroke-linecap="round" />
          <text x="86" y="45" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--lapis)">1. Rajkulo Canal</text>
          <text x="86" y="88" text-anchor="middle" font-size="9" fill="var(--ink-muted)">Tikabhairab / Bageshwori</text>
        </g>

        <!-- Stage 2: Pokhari Recharge Pond -->
        <g data-hiti-stage="pokhari" style="cursor:pointer">
          <polygon points="210,104 320,104 304,136 226,136" fill="#243c7a" opacity="0.65" ${hi('pokhari')} />
          <line x1="250" y1="138" x2="250" y2="168" stroke="#243c7a" stroke-dasharray="3,3" stroke-width="1.8" />
          <line x1="280" y1="138" x2="280" y2="168" stroke="#243c7a" stroke-dasharray="3,3" stroke-width="1.8" />
          <text x="265" y="94" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--lapis)">2. Pokhari Pond</text>
          <text x="265" y="154" text-anchor="middle" font-size="8.8" fill="var(--ink-muted)">Slow Percolation</text>
        </g>

        <!-- Stage 3: Shallow Aquifer & Filter Chamber -->
        <g data-hiti-stage="filter" style="cursor:pointer">
          <rect x="225" y="168" width="195" height="32" rx="6" fill="#1e5f4b" opacity="0.20" />
          <text x="305" y="188" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--malachite)">Shallow Unconfined Aquifer</text>
          <rect x="425" y="138" width="90" height="58" rx="4" fill="var(--gold-soft)" ${hi('filter')} />
          <rect x="431" y="144" width="78" height="14" fill="#c7b299" />
          <rect x="431" y="160" width="78" height="14" fill="#a67212" opacity="0.55" />
          <rect x="431" y="176" width="78" height="14" fill="#3a3330" opacity="0.7" />
          <text x="470" y="128" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--gold)">3. Filter Pit</text>
          <text x="470" y="210" text-anchor="middle" font-size="8.6" fill="var(--ink-muted)">Gravel · Sand · Charcoal</text>
        </g>

        <!-- Stage 4: Brick Conduit & Sunken Hiti Spout -->
        <g data-hiti-stage="spout" style="cursor:pointer">
          <rect x="515" y="152" width="66" height="10" fill="var(--terracotta)" ${hi('spout')} />
          <path d="M 581,157 Q 596,157 596,184" fill="none" stroke="#243c7a" stroke-width="3.6" />
          <!-- Stepped Sunken Pit -->
          <path d="M 545,104 L 545,188 L 690,188 L 690,166 L 700,166 L 700,144 L 710,144 L 710,120" fill="none" stroke="var(--terracotta)" stroke-width="2.2" />
          <circle cx="580" cy="157" r="4.5" fill="var(--gold)" />
          <text x="625" y="134" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--terracotta)">4. Sunken Hiti Pit</text>
          <text x="625" y="148" text-anchor="middle" font-size="9" fill="var(--ink-muted)">Carved Makara Spout</text>
        </g>

        <!-- Stage 5: Subsurface Drain & Phalcha -->
        <g data-hiti-stage="drain" style="cursor:pointer">
          <line x1="600" y1="196" x2="770" y2="216" stroke="#1e5f4b" stroke-width="3.2" stroke-dasharray="5,3" />
          <rect x="720" y="84" width="74" height="36" rx="3" fill="var(--terracotta-soft)" ${hi('drain')} />
          <polygon points="712,86 757,62 802,86" fill="var(--terracotta)" />
          <text x="757" y="106" text-anchor="middle" font-size="9.5" font-weight="750" fill="var(--terracotta)">Phalcha</text>
          <text x="715" y="232" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--malachite)">5. Subsurface Drain → Fields / Ponds</text>
        </g>

        <text x="16" y="246" font-size="9.2" fill="var(--ink-faint)">Click any stage above to inspect engineering principles &amp; modern urbanization threats (deep boring, basement cuts, concrete paving).</text>
      </svg>
    </div>
  `;
}

export function renderCalendarMatrix({ rows = [], cols = [], activeColIndex = -1 } = {}) {
  return `
    <div class="data-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th style="min-width:170px">Festival / Tradition</th>
            ${cols
              .map(
                (c, i) =>
                  `<th style="text-align:center;padding:0.45rem 0.25rem;${i === activeColIndex ? 'background:var(--terracotta-soft);color:var(--terracotta)' : ''}">${escapeHtml(c)}</th>`
              )
              .join('')}
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (r) => `
              <tr>
                <td><strong>${escapeHtml(r.label)}</strong>${r.sub ? `<div class="text-xs text-muted">${escapeHtml(r.sub)}</div>` : ''}</td>
                ${r.cells
                  .map((cell) => {
                    const active = Boolean(cell);
                    const bg = active ? cell.color || 'var(--terracotta)' : 'transparent';
                    const txt = active ? cell.text || '●' : '';
                    const tip = active ? cell.title || '' : '';
                    return `<td title="${escapeHtml(tip)}" style="text-align:center;padding:0.36rem 0.2rem;background:${bg};color:${active ? '#fff' : 'var(--ink-faint)'};font-size:0.72rem;font-weight:700;border-left:1px solid var(--border)">${escapeHtml(txt)}</td>`;
                  })
                  .join('')}
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

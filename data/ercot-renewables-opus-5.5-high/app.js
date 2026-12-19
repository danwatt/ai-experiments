// Texas grid transition: charts are TanStack Charts on Bluebonnet 1.2 (import map in index.html).
import { areaY, barX, crosshair, defineChart, dot, group, lineY, mountChart, ruleX, stack, text } from '@tanstack/charts';
import { decorative } from '@tanstack/charts/mark/decorative';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { tooltip } from '@tanstack/charts/tooltip';
import { theme as chartTheme } from '../../design/bluebonnet-design-system/dist/1.2/bluebonnet-charts.js';
import { endLabels, span, zeroLine } from '../../design/bluebonnet-design-system/dist/1.2/bluebonnet-marks.js';

(function () {
  'use strict';

  const D = window.ERCOT;
  const F = D.fuels;
  const N = D.months.length;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Display series, bottom of the stack first. Colors come from CSS custom properties.
  const SOURCES = [
    { key: 'wind', label: 'Wind', css: '--s-wind', get: i => F.wind[i] },
    { key: 'solar', label: 'Solar', css: '--s-solar', get: i => F.solar[i] },
    { key: 'hydro', label: 'Hydro & biomass', css: '--s-hydro', get: i => F.hydro[i] + F.biomass[i] },
    { key: 'nuclear', label: 'Nuclear', css: '--s-nuclear', get: i => F.nuclear[i] },
    { key: 'gas', label: 'Natural gas', css: '--s-gas', get: i => F.gasCC[i] + F.gasOther[i] + F.gasUnsplit[i] },
    { key: 'other', label: 'Other / storage', css: '--s-other', get: i => F.other[i] },
    { key: 'coal', label: 'Coal', css: '--s-coal', get: i => F.coal[i] }
  ];
  // stacking order for the monthly mix chart, bottom first
  const MIX = ['nuclear', 'solar', 'wind', 'hydro', 'gas', 'other', 'coal'].map(k => SOURCES.find(s => s.key === k));
  const GROUPS = [
    { label: 'Renewables', css: '--s-wind', keys: ['wind', 'solar', 'hydro'] },
    { label: 'Natural gas', css: '--s-gas', keys: ['gas'] },
    { label: 'Nuclear', css: '--s-nuclear', keys: ['nuclear'] },
    { label: 'Coal', css: '--s-coal', keys: ['coal'] }
  ];
  const HEAT = {
    windsolar: { label: 'Wind + solar', keys: ['wind', 'solar'] },
    solar: { label: 'Solar', keys: ['solar'] },
    coal: { label: 'Coal', keys: ['coal'] },
    gas: { label: 'Natural gas', keys: ['gas'] }
  };

  // Precompute GWh per source and month, plus totals (battery charging excluded).
  const V = {};
  // a few months report slightly negative "Other" (net consumption); clamp so the stack stays well formed
  SOURCES.forEach(s => { V[s.key] = D.months.map((_, i) => Math.max(0, s.get(i))); });
  const TOTAL = D.months.map((_, i) => SOURCES.reduce((a, s) => a + V[s.key][i], 0));
  const year = i => +D.months[i].slice(0, 4);
  const monthOf = i => +D.months[i].slice(5, 7) - 1;
  const label = i => MON[monthOf(i)] + ' ' + year(i);
  const sumKeys = (keys, i) => keys.reduce((a, k) => a + V[k][i], 0);
  const share = (keys, i) => 100 * sumKeys(keys, i) / TOTAL[i];
  const indexOf = (y, m) => D.months.indexOf(y + '-' + String(m + 1).padStart(2, '0'));
  const firstYear = year(0);
  const lastYear = year(N - 1);

  const pct = (v, d = 1) => v.toFixed(d) + '%';
  const twh = (gwh, d = 1) => (gwh / 1000).toFixed(d) + ' TWh';
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const isDark = () => document.documentElement.getAttribute('data-bs-theme') === 'dark';

  const state = { from: firstYear, to: lastYear, unit: 'share', focus: N - 1, cmp: 10, heat: 'windsolar', duck: 'net', duckType: 'season', duckSeason: 1, duckMonth: 3,
    priceStat: 'median', priceType: 'season', priceSeason: 2, priceMonth: 7 };

  function rangeIdx() {
    const out = [];
    for (let i = 0; i < N; i++) if (year(i) >= state.from && year(i) <= state.to) out.push(i);
    return out;
  }

  function sumRange(keys, lo, hi) {
    let a = 0, t = 0;
    for (let i = lo; i <= hi; i++) { a += sumKeys(keys, i); t += TOTAL[i]; }
    return { gwh: a, share: 100 * a / t };
  }

  // ---------- headline ----------

  function renderStats() {
    const hi = N - 1, lo = N - 12;
    const lo10 = lo - 120, hi10 = hi - 120;
    const ws = sumRange(['wind', 'solar'], lo, hi);
    const ws10 = sumRange(['wind', 'solar'], lo10, hi10);
    const coal = sumRange(['coal'], lo, hi);
    const coal07 = sumRange(['coal'], 0, 11);
    const solar = sumRange(['solar'], lo, hi);
    const solar10 = sumRange(['solar'], lo10, hi10);
    let best = 0;
    for (let i = 1; i < N; i++) if (share(['wind', 'solar'], i) > share(['wind', 'solar'], best)) best = i;
    const span = (a, b) => `${label(a)} – ${label(b)}`;

    const tiles = [
      { k: 'Wind + solar, last 12 months', v: pct(ws.share), d: `up from ${pct(ws10.share)} ten years earlier`, t: span(lo, hi) },
      { k: 'Coal, last 12 months', v: pct(coal.share), d: `down from ${pct(coal07.share)} in ${firstYear}`, t: span(lo, hi) },
      { k: 'Solar, last 12 months', v: twh(solar.gwh, 0), d: `up from ${twh(solar10.gwh)} ten years earlier`, t: `${Math.round(solar.gwh / solar10.gwh)}× growth` },
      { k: 'Best wind + solar month', v: pct(share(['wind', 'solar'], best)), d: label(best), t: `${twh(sumKeys(['wind', 'solar'], best))} of ${twh(TOTAL[best])}` }
    ];
    document.getElementById('stats').innerHTML = tiles.map(t => `
      <div class="col-6 col-lg-3">
        <div class="card h-100"><div class="card-body">
          <div class="stat-label mb-1">${t.k}</div>
          <div class="stat-value">${t.v}</div>
          <div class="stat-delta mt-1">${t.d}</div>
          <div class="small text-muted-ink">${t.t}</div>
        </div></div>
      </div>`).join('');

    const w07 = sumRange(['wind'], 0, 11).share;
    document.getElementById('lede').textContent =
      `In ${firstYear}, wind supplied ${pct(w07, 0)} of the electricity on Texas's main grid and solar almost none. ` +
      `Over the last 12 months, wind and solar together supplied ${pct(ws.share, 0)}, while coal fell from ` +
      `${pct(coal07.share, 0)} to ${pct(coal.share, 0)}. Monthly data from ERCOT's fuel mix reports, ${label(0)} to ${label(N - 1)}.`;
    document.getElementById('coverage').textContent = `This page covers ${label(0)} – ${label(N - 1)}; built ${D.built}.`;
  }

  // ---------- shared chart bits (TanStack Charts with the Bluebonnet theme) ----------

  function legend(el, items) {
    document.getElementById(el).innerHTML = items.map(it =>
      `<span><i class="${it.faded ? 'faded' : ''}" style="background:${it.color}"></i>${it.label}</span>`).join('');
  }

  // Colors are CSS var() references, so the charts follow the theme without being redrawn.
  const cv = name => `var(${name})`;
  // One live chart per box: destroy the old one first, or its listeners and tooltip stay behind.
  const mounted = new Map();
  function mount(id, definition, host = {}) {
    const el = document.getElementById(id);
    mounted.get(id)?.destroy();
    mounted.delete(id);
    el.textContent = '';
    if (definition) mounted.set(id, mountChart(el, { definition, height: el.clientHeight || 340, ariaLabel: el.dataset.label, idPrefix: id, ...host }));
  }
  const tipRow = (label, value, color) => ({ label, value, color });
  const tipNote = label => ({ label, value: '' });
  // Top and bottom margins are locked so a data value's pixel height can be worked out for badges and labels.
  const GUIDE = { top: 16, bottom: 30 };
  // A round axis maximum with about n steps: 0–100, 0–250, 0–4,000.
  function niceTop(max, n = 5) {
    if (!(max > 0)) return 1;
    const raw = max / n, p = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw);
    return Math.ceil(max / step - 1e-9) * step;
  }
  // Months sit at fractional years, so every January lands on a whole number.
  const tOf = m => +m.slice(0, 4) + (+m.slice(5, 7) - 1) / 12;
  // January ticks, thinned so each year label gets about 40px of plot width.
  function yearTicks(from, to, plotWidth, every = 40) {
    const step = Math.max(1, Math.ceil((to - from + 1) * every / Math.max(120, plotWidth)));
    const out = [];
    for (let y = from; y <= to; y++) if ((y - from) % step === 0) out.push(y);
    return out;
  }
  const hover = () => crosshair({ x: true, y: false });

  // ---------- monthly mix ----------

  function renderMix() {
    const idx = rangeIdx();
    const asShare = state.unit === 'share';
    const val = (k, i) => asShare ? 100 * V[k][i] / TOTAL[i] : V[k][i] / 1000;
    const rows = MIX.flatMap(s => idx.map(i => ({ s: s.label, i, t: tOf(D.months[i]), v: val(s.key, i) })));
    const top = asShare ? 100 : niceTop(Math.max(...idx.map(i => TOTAL[i] / 1000)));
    const t0 = tOf(D.months[idx[0]]), t1 = tOf(D.months[idx[idx.length - 1]]);
    const fi = idx.includes(state.focus) ? state.focus : -1;
    const ft = fi >= 0 ? tOf(D.months[fi]) : null;
    const nearRight = ft != null && (ft - t0) / Math.max(1e-9, t1 - t0) > 0.85;
    const focusMarks = ft == null ? [] : [
      decorative(ruleX([ft], { id: 'focus-rule', stroke: cv('--ink'), strokeOpacity: 1, strokeWidth: 1.5 })),
      decorative(text([{ x: ft, y: top, label: label(fi) }], { id: 'focus-label', x: 'x', y: 'y', text: 'label', anchor: nearRight ? 'end' : 'start', dx: nearRight ? -4 : 4, dy: 10, fontSize: 12, fontWeight: 600, fill: cv('--ink') })),
    ];
    mount('mix', defineChart({
      chart: ({ width }) => ({
        marks: [
          areaY(rows, { id: 'mix', x: 't', y: 'v', z: 's', color: 's', layout: stack({ order: MIX.map(s => s.label) }), fillOpacity: 0.88, stroke: cv('--surface-raised'), strokeWidth: 1 }),
          hover(),
          ...focusMarks,
        ],
        scales: {
          x: { scale: scaleLinear().domain([t0, t1]), axis: { ticks: { values: yearTicks(state.from, state.to, width - 80), format: y => String(Math.round(y)) } } },
          y: { scale: scaleLinear().domain([0, top]), grid: true, axis: { ticks: asShare ? { values: [0, 20, 40, 60, 80, 100], format: y => y + '%' } : { count: 5, format: y => y + ' TWh' } } },
        },
        color: { domain: MIX.map(s => s.label), range: MIX.map(s => cv(s.css)) },
        theme: chartTheme,
      }),
      focus: 'group-x',
      maxFocusDistance: Infinity,
      tooltip: {
        use: tooltip,
        sticky: false,
        content: points => {
          const i = points[0]?.datum.i;
          if (i == null) return { title: '', rows: [] };
          const rows = [];
          MIX.slice().reverse().forEach(s => {
            const g = V[s.key][i];
            rows.push(tipRow(s.label, `${pct(100 * g / TOTAL[i])} · ${twh(g, 2)}`, cv(s.css)));
            if (s.key === 'gas' && F.gasCC[i] > 0) rows.push(tipNote(`Combined cycle ${twh(F.gasCC[i], 2)}, other ${twh(F.gasOther[i], 2)}`));
          });
          rows.push(tipNote(`Total ${twh(TOTAL[i])} · wind + solar ${pct(share(['wind', 'solar'], i))}`));
          return { title: label(i), rows };
        },
      },
    }), { onSelect: p => { if (p && p.datum && p.datum.i != null) setFocus(p.datum.i); } });
    legend('legend-mix', MIX.slice().reverse().map(s => ({ label: s.label, color: cv(s.css) })));
    document.getElementById('mix-sub').textContent = (asShare
      ? 'Share of each month\'s generation, '
      : 'Generation per month in terawatt-hours, ') + `${state.from}–${state.to}. Click a month to focus it below.`;
  }

  // ---------- focus month ----------

  function cmpIndex() {
    const y = year(state.focus) - state.cmp;
    return indexOf(y, monthOf(state.focus));
  }

  function renderFocus() {
    const f = state.focus;
    const c = cmpIndex();
    const asShare = state.unit === 'share';
    const val = (k, i) => asShare ? 100 * V[k][i] / TOTAL[i] : V[k][i] / 1000;
    const fmtV = x => asShare ? pct(x) : x.toFixed(2) + ' TWh';
    const whens = c >= 0 ? [c, f] : [f];
    const rows = SOURCES.flatMap(s => whens.map(i => ({ s: s.label, key: s.key, css: s.css, i, when: label(i), focus: i === f, v: val(s.key, i) })));
    const names = SOURCES.map(s => s.label);
    const PAD = 0.2, GPAD = 0.1;
    mount('month', defineChart({
      chart: ({ height }) => {
        // the focus bar is the lower one in each band: find its center so the value label lines up
        const plot = height - GUIDE.top - GUIDE.bottom;
        const band = plot / (names.length + PAD) * (1 - PAD);
        const dy = whens.length > 1 ? band / (2 + GPAD) / 2 : 0;
        return {
          marks: [
            barX(rows, { id: 'bars', x: 'v', y: 's', z: 'when', ...(whens.length > 1 ? { layout: group({ padding: GPAD }) } : {}),
              fill: d => d.focus ? cv(d.css) : `color-mix(in srgb, ${cv(d.css)} 32%, transparent)`, radius: { end: 4 } }),
            decorative(text(rows.filter(d => d.focus), { id: 'values', x: 'v', y: 's', text: d => fmtV(d.v), anchor: 'start', dx: 6, dy, fontSize: 12, fontWeight: 600, fill: cv('--ink') })),
          ],
          scales: {
            x: { scale: scaleLinear().domain([0, niceTop(Math.max(...rows.map(d => d.v)), 4)]), grid: true, axis: { ticks: { count: 4, format: x => asShare ? x + '%' : x + ' TWh' } } },
            y: { scale: scaleBand().domain(names).padding(PAD) },
          },
          margin: { ...GUIDE, right: 64 },
          theme: chartTheme,
        };
      },
      focus: 'group-y',
      tooltip: {
        use: tooltip,
        content: points => {
          const d = points[0]?.datum;
          if (!d) return { title: '', rows: [] };
          return { title: d.s, rows: whens.slice().reverse().map(i => tipRow(label(i), `${pct(100 * V[d.key][i] / TOTAL[i])} · ${twh(V[d.key][i], 2)}`,
            i === f ? cv(d.css) : `color-mix(in srgb, ${cv(d.css)} 32%, transparent)`)) };
        },
      },
    }));

    const neutral = cv('--ink-muted');
    const items = [{ label: label(f), color: neutral }];
    if (c >= 0) items.unshift({ label: label(c) + ' (faded)', color: neutral, faded: true });
    legend('legend-focus', items);
    document.getElementById('focus-title').textContent = `${label(f)}${c >= 0 ? ' vs ' + label(c) : ''}`;
    const ws = share(['wind', 'solar'], f);
    document.getElementById('focus-sub').textContent = c >= 0
      ? `Wind + solar ${pct(ws)} vs ${pct(share(['wind', 'solar'], c))}. Total generation ${twh(TOTAL[f])} vs ${twh(TOTAL[c])}.`
      : `Wind + solar ${pct(ws)}. Total generation ${twh(TOTAL[f])}. No data ${state.cmp} years earlier.`;
  }

  // ---------- annual ----------

  function renderAnnual() {
    const years = [];
    for (let y = state.from; y <= state.to; y++) years.push(y);
    const months = y => D.months.map((m, i) => i).filter(i => year(i) === y);
    const partial = y => months(y).length < 12;
    const shareOf = (g, y) => { const ms = months(y); return 100 * ms.reduce((a, i) => a + sumKeys(g.keys, i), 0) / ms.reduce((a, i) => a + TOTAL[i], 0); };
    const rows = GROUPS.flatMap(g => years.map(y => ({ g: g.label, year: y, v: shareOf(g, y) })));
    const lo = years[0], hi = years[years.length - 1];
    const yearTitle = y => {
      const ms = months(y);
      return partial(y) ? `${y} (${MON[monthOf(ms[0])]}–${MON[monthOf(ms[ms.length - 1])]})` : String(y);
    };
    mount('annual', defineChart({
      chart: ({ width }) => ({
        marks: [
          hover(),
          lineY(rows, { id: 'annual', x: 'year', y: 'v', z: 'g', color: 'g', strokeWidth: 2, points: years.length <= 12 }),
          ...endLabels(rows, { x: 'year', y: 'v', z: 'g', dx: 8, format: r => `${r.g} ${pct(r.v, 0)}` }),
        ],
        scales: {
          x: { scale: scaleLinear().domain(lo === hi ? [lo - 0.5, hi + 0.5] : [lo, hi]), axis: { ticks: { values: yearTicks(lo, hi, width - 190, 44), format: y => partial(y) ? y + '*' : String(y) } } },
          y: { scale: scaleLinear().domain([0, niceTop(Math.max(...rows.map(d => d.v)), 4)]), grid: true, axis: { ticks: { count: 4, format: y => y + '%' } } },
        },
        color: { domain: GROUPS.map(g => g.label), range: GROUPS.map(g => cv(g.css)) },
        margin: { right: 128 },
        theme: chartTheme,
      }),
      focus: 'group-x',
      maxFocusDistance: Infinity,
      tooltip: {
        use: tooltip,
        content: points => {
          const y = points[0]?.datum.year;
          if (y == null) return { title: '', rows: [] };
          const r = rows.filter(d => d.year === y).sort((a, b) => b.v - a.v);
          return { title: yearTitle(y), rows: r.map(d => tipRow(d.g, pct(d.v), cv(GROUPS.find(g => g.label === d.g).css))) };
        },
      },
    }));
    legend('legend-annual', GROUPS.map(g => ({ label: g.label, color: cv(g.css) })));
    if (years.some(partial)) {
      document.getElementById('legend-annual').insertAdjacentHTML('beforeend', '<span>* partial year</span>');
    }
  }

  // ---------- duck curve (time of day) ----------

  const P = window.ERCOT_PROFILES;
  const SEASONS = [
    { label: 'Winter (Dec, Jan, Feb)', months: [11, 0, 1] },
    { label: 'Spring (Mar–May)', months: [2, 3, 4] },
    { label: 'Summer (Jun–Aug)', months: [5, 6, 7] },
    { label: 'Fall (Sep–Nov)', months: [8, 9, 10] }
  ];
  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DUCK = {
    demand: { label: 'Demand', sub: 'Average power demand by time of day.' },
    net: { label: 'Net of wind & solar', sub: 'Demand minus wind and solar: what every other source has to cover. Solar carves the midday belly; the evening neck is the ramp when the sun sets.' },
    resid: { label: 'Net of wind, solar & batteries', sub: 'Demand minus wind, solar and net battery output: what gas, coal and nuclear have to cover. Batteries charge in the belly and discharge into the neck, flattening the curve.' }
  };
  const pYears = [...new Set(P.months.map(m => +m.slice(0, 4)))];
  const yrSlot = y => Math.min(4, Math.max(0, 4 - (pYears[pYears.length - 1] - y)));
  const yrColor = y => css('--yr-' + yrSlot(y));
  const yrVar = y => cv('--yr-' + yrSlot(y));
  const HOURS = Array.from({ length: 96 }, (_, j) => (j + 1) / 4);  // interval ending, in hours
  const clock = h => {
    const hh = Math.floor(h) % 24, mm = Math.round((h % 1) * 60);
    return `${hh % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${hh < 12 ? 'am' : 'pm'}`;
  };
  const gw = (mw, d = 1) => (mw / 1000).toFixed(d) + ' GW';

  const duckPeriod = () => ({ type: state.duckType, season: state.duckSeason, month: state.duckMonth });

  function periodMonths(p = duckPeriod()) {
    if (p.type === 'year') return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    if (p.type === 'season') return SEASONS[p.season].months;
    return [p.month];
  }

  function periodLabel(p = duckPeriod()) {
    if (p.type === 'year') return 'Whole year';
    if (p.type === 'season') return SEASONS[p.season].label;
    return MONTH_NAMES[p.month];
  }

  // day-weighted average of one series over the period's months; null if any month is missing
  function profile(y, ms, f) {
    const idx = ms.map(m => P.months.indexOf(y + '-' + String(m + 1).padStart(2, '0')));
    if (idx.some(i => i < 0)) return null;
    const days = idx.reduce((a, i) => a + P.days[i], 0);
    return HOURS.map((_, j) => idx.reduce((a, i) => a + f(i, j) * P.days[i], 0) / days);
  }

  const S = P.series;
  const METRIC = {
    demand: (i, j) => S.demand[i][j],
    net: (i, j) => S.demand[i][j] - S.wind[i][j] - S.solar[i][j],
    resid: (i, j) => S.demand[i][j] - S.wind[i][j] - S.solar[i][j] - S.storage[i][j],
    storage: (i, j) => S.storage[i][j]
  };

  function duckSeries(f) {
    const ms = periodMonths();
    return pYears.map(y => ({ year: y, data: profile(y, ms, f) })).filter(s => s.data);
  }

  function missingNote(shown, months = P.months) {
    const missing = pYears.filter(y => !shown.some(s => s.year === y));
    if (!missing.length) return '';
    const last = months[months.length - 1];
    return ` ${missing.join(', ')} not shown: data ends ${MON[+last.slice(5, 7) - 1]} ${last.slice(0, 4)}.`;
  }

  // One line per year across the day. The newest year is drawn heavier; years are labeled at the end.
  function timeChart(id, series, opts = {}) {
    const xs = opts.xs || HOURS;
    const fmtV = opts.fmt || gw;
    const yTick = opts.yTick || (v => (v / 1000).toLocaleString() + ' GW');
    const newest = series.length ? String(series[series.length - 1].year) : null;
    const rows = series.flatMap(s => s.data.map((v, j) => ({ year: String(s.year), x: xs[j], v })));
    if (!rows.length) { mount(id, null); return; }
    const vals = rows.map(r => r.v);
    const y = opts.fromZero
      ? { scale: scaleLinear().domain([0, niceTop(Math.max(...vals))]), grid: true, axis: { ticks: { format: yTick } } }
      : { scale: scaleLinear, nice: true, grid: true, axis: { ticks: { format: yTick } } };
    const title = opts.title || (x => `${clock(x - 0.25)} – ${clock(x)}`);
    mount(id, defineChart({
      chart: ({ width }) => ({
        marks: [
          ...(opts.zero ? zeroLine() : []),
          hover(),
          lineY(rows.filter(r => r.year !== newest), { id: 'older', x: 'x', y: 'v', z: 'year', color: 'year', strokeWidth: 2 }),
          lineY(rows.filter(r => r.year === newest), { id: 'newest', x: 'x', y: 'v', z: 'year', color: 'year', strokeWidth: 3 }),
          ...endLabels(rows, { x: 'x', y: 'v', z: 'year', dx: 8 }),
        ],
        scales: {
          x: { scale: scaleLinear().domain([0, 24]), axis: { ticks: { values: width < 560 ? [0, 6, 12, 18, 24] : [0, 3, 6, 9, 12, 15, 18, 21, 24], format: clock } } },
          y,
        },
        color: { domain: series.map(s => String(s.year)), range: series.map(s => yrVar(s.year)) },
        margin: { right: 44 },
        theme: chartTheme,
      }),
      focus: 'group-x',
      maxFocusDistance: Infinity,
      tooltip: {
        use: tooltip,
        content: points => {
          const x = points[0]?.datum.x;
          if (x == null) return { title: '', rows: [] };
          const at = rows.filter(r => r.x === x).sort((a, b) => +b.year - +a.year);
          return { title: title(x), rows: at.map(r => tipRow(r.year, fmtV(r.v), yrVar(+r.year))) };
        },
      },
    }));
  }

  function renderDuck() {
    const series = duckSeries(METRIC[state.duck]);
    const note = missingNote(series);
    document.getElementById('duck-sub').textContent = `${periodLabel()}. ${DUCK[state.duck].sub}${note}`;
    timeChart('duck', series, {});
    legend('legend-duck', series.map(s => ({ label: String(s.year), color: yrColor(s.year) })));
    document.querySelectorAll('#legend-duck i').forEach(i => i.classList.add('line'));

    const batt = duckSeries(METRIC.storage);
    document.getElementById('batt-sub').textContent =
      `${periodLabel()}. Net battery output: above zero is discharging to the grid, below zero is charging.${missingNote(batt)}`;
    timeChart('batt', batt, { zero: true });

    // peak, low and steepest 3-hour rise of the plotted curve, per year
    const steepest = v => {
      let ramp = -Infinity, at = 0;
      for (let j = 0; j + 12 < v.length; j++) if (v[j + 12] - v[j] > ramp) { ramp = v[j + 12] - v[j]; at = j; }
      return { ramp, at };
    };
    // the same rise once net battery output is taken off the plotted curve (already netted in the resid view)
    const withBatt = state.duck !== 'resid';
    const netted = withBatt ? duckSeries((i, j) => METRIC[state.duck](i, j) - S.storage[i][j]) : [];
    const rows = series.map(s => {
      const v = s.data;
      let hi = 0, lo = 0;
      v.forEach((x, j) => { if (x > v[hi]) hi = j; if (x < v[lo]) lo = j; });
      const r = steepest(v);
      const nb = netted.find(n => n.year === s.year);
      return { year: s.year, hi, lo, v, ramp: r.ramp, rampAt: r.at, nb: nb ? steepest(nb.data) : null };
    });
    const at = j => `<div class="sub">${clock(HOURS[j])}</div>`;
    document.getElementById('shape-sub').textContent =
      `${DUCK[state.duck].label} · ${periodLabel()}. The steepest 3-hour rise is the ramp other plants must climb.` +
      (withBatt ? ' "Net of batteries" is the same rise after battery charging and discharging.' : ' Batteries are already netted out of this view.');
    // "4:15–7:15 am" when both ends share am/pm, to keep the columns narrow
    const span = r => {
      const a = clock(HOURS[r.at]), b = clock(HOURS[r.at + 12]);
      return a.slice(-2) === b.slice(-2) ? `${a.slice(0, -3)}–${b}` : `${a} – ${b}`;
    };
    document.getElementById('shape').innerHTML = `
      <thead><tr><th>Year</th><th>Low</th><th>Peak</th><th>Peak − low</th><th>Steepest 3-hr rise</th>${withBatt ? '<th>Net of batteries</th>' : ''}</tr></thead>
      <tbody>${rows.slice().reverse().map(r => `<tr>
        <td><span class="legend"><span><i style="background:${yrColor(r.year)}"></i>${r.year}</span></span></td>
        <td>${gw(r.v[r.lo])}${at(r.lo)}</td>
        <td>${gw(r.v[r.hi])}${at(r.hi)}</td>
        <td>${gw(r.v[r.hi] - r.v[r.lo])}</td>
        <td>${gw(r.ramp)}<div class="sub">${span({ at: r.rampAt })}</div></td>
        ${withBatt ? `<td>${r.nb ? `${gw(r.nb.ramp)}<div class="sub">${span(r.nb)}</div>` : '–'}</td>` : ''}
      </tr>`).join('')}</tbody>`;
  }

  function fillPeriod(id, p) {
    const sel = document.getElementById(id);
    sel.hidden = p.type === 'year';
    if (p.type === 'season') {
      sel.innerHTML = SEASONS.map((s, k) => `<option value="${k}">${s.label}</option>`).join('');
      sel.value = String(p.season);
    } else if (p.type === 'month') {
      sel.innerHTML = MONTH_NAMES.map((m, k) => `<option value="${k}">${m}</option>`).join('');
      sel.value = String(p.month);
    }
  }

  function fillDuckPeriod() { fillPeriod('duck-period', duckPeriod()); }

  // ---------- wholesale prices ----------

  const PR = window.ERCOT_PRICES;
  const SEASON_KEYS = ['winter', 'spring', 'summer', 'fall'];
  const usd = (v, d = 0) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const prLabel = m => MON[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);

  // months off the top of a capped axis get a marker and their value at the top edge
  // annotated price events, numbered in date order; `from`/`to` shade a stretch, `m` places the marker
  const PRICE_EVENTS = [
    { m: '2011-08', title: 'Drought and record heat',
      text: 'The hottest, driest summer on record in ERCOT. Demand peaked at a then-record 68,379 MW on Aug 3, and 17 of the year\'s 28.5 hours at the $3,000 offer cap fell in August.',
      src: 'Potomac Economics, 2011 State of the Market Report',
      url: 'https://www.potomaceconomics.com/wp-content/uploads/2020/07/2011_ERCOT-SOM_REPORT.pdf' },
    { m: '2019-08', title: 'Record demand and emergency alerts',
      text: 'Demand peaked at a record 74,666 MW on Aug 12. ERCOT declared energy emergency alerts on Aug 13 and 15, and real-time prices sat at the $9,000 cap for several hours.',
      src: 'EIA, Today in Energy, Jan 10, 2020',
      url: 'https://www.eia.gov/todayinenergy/detail.php?id=42456' },
    { m: '2021-02', title: 'Winter Storm Uri',
      text: 'Frozen generators and gas supply forced rolling outages for nearly three days, peaking at 20,000 MW of load shed on Feb 15. Day-ahead hub prices reached $8,995/MWh.',
      src: 'FERC, NERC and Regional Entity staff report, Nov 2021',
      url: 'https://www.nerc.com/pa/rrm/ea/Documents/February_2021_Cold_Weather_Report.pdf' },
    { m: '2022-07', from: '2022-05', to: '2022-09', title: 'Expensive natural gas',
      text: 'Gas rose from about $3.70 to almost $10 per MMBtu by late August, lifting the typical hour, not just the peaks. A July heat wave set record demand.',
      src: 'EIA, Today in Energy, Jan 10, 2023',
      url: 'https://www.eia.gov/todayinenergy/detail.php?id=55139' },
    { m: '2023-08', title: 'Record heat',
      text: 'ERCOT broke its all-time demand record and asked customers to conserve on several days. Hourly wholesale prices topped $4,000/MWh.',
      src: 'EIA, Today in Energy, Oct 5, 2023',
      url: 'https://www.eia.gov/todayinenergy/detail.php?id=60602' }
  ];
  PRICE_EVENTS.forEach((e, k) => { e.n = k + 1; });
  const eventAt = m => PRICE_EVENTS.find(e => e.m === m);

  function renderPriceNotes(months) {
    const shown = PRICE_EVENTS.filter(e => months.includes(e.m));
    const el = document.getElementById('price-notes');
    el.hidden = !shown.length;
    el.innerHTML = shown.map(e => `
      <li><span class="note-n" aria-hidden="true">${e.n}</span><div>
        <strong>${prLabel(e.from || e.m)}${e.from ? ' – ' + prLabel(e.to) : ''}: ${e.title}.</strong>
        ${e.text} <a href="${e.url}" rel="noopener">${e.src}</a>
      </div></li>`).join('');
  }

  function renderPrice() {
    const idx = PR.months.map((m, i) => i).filter(i => +PR.months[i].slice(0, 4) >= state.from && +PR.months[i].slice(0, 4) <= state.to);
    const empty = !idx.length;
    document.getElementById('price-empty').hidden = !empty;
    document.getElementById('price').hidden = empty;
    if (empty) { mount('price', null); document.getElementById('price-sub').textContent = ''; document.getElementById('price-notes').hidden = true; return; }
    const ms = idx.map(i => PR.months[i]);
    const SER = [
      { label: 'Average', key: 'mean', color: cv('--bluebonnet') },
      { label: 'Median', key: 'median', color: cv('--ink-muted') }
    ];
    const colorOf = s => SER.find(x => x.label === s).color;
    const rows = SER.flatMap(s => idx.map(i => ({ s: s.label, i, m: PR.months[i], t: tOf(PR.months[i]), v: PR[s.key][i] })));
    // one scarcity month (Winter Storm Uri) would flatten everything else, so cap the axis above it
    const means = idx.map(i => PR.mean[i]).sort((a, b) => b - a);
    const cap = means.length > 1 && means[0] > 2.5 * means[1] ? Math.ceil(means[1] * 1.15 / 50) * 50 : null;
    const top = cap || niceTop(Math.max(...rows.map(r => r.v)));
    const t0 = tOf(ms[0]), t1 = tOf(ms[ms.length - 1]);
    const frac = t => (t - t0) / Math.max(1e-9, t1 - t0);
    const over = cap ? rows.filter(r => r.v > cap) : [];
    const bands = PRICE_EVENTS.filter(e => e.from && ms.some(m => m >= e.from && m <= e.to));
    const shown = PRICE_EVENTS.filter(e => ms.includes(e.m));
    mount('price', defineChart({
      chart: ({ width, height }) => {
        // numbered badges sit 16px above the average line, kept inside the plot; off-scale months put theirs under the top label
        const plot = height - GUIDE.top - GUIDE.bottom;
        const py = v => GUIDE.top + plot * (1 - Math.min(v, top) / top);
        const fromPx = px => top * (1 - (px - GUIDE.top) / plot);
        const badges = shown.map(e => {
          const v = PR.mean[idx[ms.indexOf(e.m)]];
          const px = cap && v > cap ? GUIDE.top + 36 : Math.max(GUIDE.top + 10, py(v) - 16);
          return { n: String(e.n), t: tOf(e.m), y: fromPx(px) };
        });
        const narrow = width < 560;
        return {
          marks: [
            ...bands.flatMap(e => span(tOf(e.from) - 1 / 24, tOf(e.to) + 1 / 24, { y: [0, top] })),
            hover(),
            lineY(rows, { id: 'price', x: 't', y: 'v', z: 's', color: 's', strokeWidth: 2 }),
            ...(over.length ? [
              decorative(text(over, { id: 'off-mark', x: 't', y: () => top, text: () => '▲', fill: d => colorOf(d.s), fontSize: 10, dy: 5 })),
              decorative(text(over, { id: 'off-label', x: 't', y: () => top, text: d => `${prLabel(d.m)}: ${usd(d.v)}` + (narrow ? '' : ' (off scale)'),
                anchor: d => frac(d.t) > 0.6 ? 'end' : 'start', dx: d => frac(d.t) > 0.6 ? -8 : 8, dy: 6, fontSize: 12, fontWeight: 600, fill: cv('--ink-muted') })),
            ] : []),
            ...(badges.length ? [
              decorative(dot(badges, { id: 'badge', x: 't', y: 'y', r: 9, fill: cv('--ink'), stroke: cv('--surface-raised'), strokeWidth: 2 })),
              decorative(text(badges, { id: 'badge-n', x: 't', y: 'y', text: 'n', fontSize: 11, fontWeight: 700, fill: cv('--surface-raised') })),
            ] : []),
          ],
          scales: {
            x: { scale: scaleLinear().domain([t0, t1]), axis: { ticks: { values: yearTicks(Math.ceil(t0), Math.floor(t1), width - 80), format: y => String(Math.round(y)) } } },
            y: { scale: scaleLinear().domain([0, top]), grid: true, axis: { ticks: { count: 5, format: v => usd(v) } } },
          },
          color: { domain: SER.map(s => s.label), range: SER.map(s => s.color) },
          margin: { ...GUIDE },
          clip: true,
          theme: chartTheme,
        };
      },
      focus: 'group-x',
      maxFocusDistance: Infinity,
      tooltip: {
        use: tooltip,
        content: points => {
          const i = points[0]?.datum.i;
          if (i == null) return { title: '', rows: [] };
          const m = PR.months[i];
          const note = eventAt(m) || PRICE_EVENTS.find(e => e.from && m >= e.from && m <= e.to);
          return { title: prLabel(m), rows: [
            ...SER.map(s => tipRow(s.label, usd(PR[s.key][i], 2) + '/MWh', s.color)),
            tipNote(`Highest hour ${usd(PR.max[i])}/MWh`),
            ...(note ? [tipNote(`Note ${note.n}: ${note.title}`)] : []),
          ] };
        },
      },
    }));
    renderPriceNotes(ms);
    legend('legend-price', SER.map(s => ({ label: s.label, color: s.color })));
    document.querySelectorAll('#legend-price i').forEach(i => i.classList.add('line'));
    document.getElementById('price-sub').textContent =
      `Day-ahead price at ERCOT's hub average, ${prLabel(ms[0])} – ${prLabel(ms[ms.length - 1])}, in dollars per megawatt-hour. ` +
      'The average includes rare scarcity hours; the median is a typical hour.' +
      (cap ? ' The scale is capped so one extreme month does not flatten the rest.' : '') +
      ' Numbered markers explain the biggest spikes; the shaded stretch is 2022\'s expensive gas.';
  }

  const pricePeriod = () => ({ type: state.priceType, season: state.priceSeason, month: state.priceMonth });

  function renderPriceTod() {
    const p = pricePeriod();
    const key = p.type === 'year' ? 'year' : p.type === 'season' ? SEASON_KEYS[p.season] : 'm' + p.month;
    const series = pYears.filter(y => PR.tod[y] && PR.tod[y][key])
      .map(y => ({ year: y, data: PR.tod[y][key][state.priceStat] }));
    const typical = state.priceStat === 'median';
    document.getElementById('price-tod-sub').textContent =
      `${periodLabel(p)}. ${typical ? 'Median' : 'Average'} day-ahead hub price for each hour of the day` +
      (typical ? ': a typical day, ignoring rare price spikes.' : ', including rare price spikes.') +
      missingNote(series, PR.months);
    timeChart('price-tod', series, {
      xs: Array.from({ length: 24 }, (_, h) => h + 0.5),  // hour ending h+1, drawn mid-hour
      fmt: v => usd(v, 2) + '/MWh',
      yTick: v => usd(v),
      fromZero: true,
      title: x => `${clock(x - 0.5)} – ${clock(x + 0.5)}`
    });
    legend('legend-price-tod', series.map(s => ({ label: String(s.year), color: yrColor(s.year) })));
    document.querySelectorAll('#legend-price-tod i').forEach(i => i.classList.add('line'));
  }

  // ---------- heatmap ----------

  function renderHeat() {
    const m = HEAT[state.heat];
    // fixed scale per metric across all years, so changing the range never rescales colors
    let max = 0;
    for (let i = 0; i < N; i++) max = Math.max(max, share(m.keys, i));
    const top = Math.ceil(max / 10) * 10;
    const STEPS = 8;
    const bin = v => Math.min(STEPS - 1, Math.floor(v / top * STEPS));
    const ramp = Array.from({ length: STEPS }, (_, k) => css('--seq-' + k));
    const dark = isDark();
    const ink = b => (b >= (dark ? 3 : 4)) ? css('--on-bluebonnet') : css('--ink');

    let html = '<thead><tr><th class="yr"></th>' + MON.map(n => `<th scope="col">${n}</th>`).join('') + '</tr></thead><tbody>';
    for (let y = state.from; y <= state.to; y++) {
      html += `<tr><th scope="row" class="yr">${y}</th>`;
      for (let mo = 0; mo < 12; mo++) {
        const i = indexOf(y, mo);
        if (i < 0) { html += '<td class="na">–</td>'; continue; }
        const v = share(m.keys, i);
        const b = bin(v);
        const tip = `${label(i)}: ${m.label} ${pct(v)} (${twh(sumKeys(m.keys, i), 2)} of ${twh(TOTAL[i])})`;
        html += `<td style="background:${ramp[b]};color:${ink(b)}" title="${tip}" aria-label="${tip}">${v.toFixed(0)}</td>`;
      }
      html += '</tr>';
    }
    document.getElementById('heat').innerHTML = html + '</tbody>';
    document.getElementById('heat-scale').innerHTML =
      `<span class="me-1">${m.label} share: 0%</span>` +
      ramp.map(c => `<i style="background:${c}"></i>`).join('') +
      `<span class="ms-1">${top}%</span>`;
  }

  // ---------- table + CSV ----------

  const COLS = [
    ['Wind', i => F.wind[i]], ['Solar', i => F.solar[i]], ['Hydro', i => F.hydro[i]], ['Biomass', i => F.biomass[i]],
    ['Nuclear', i => F.nuclear[i]], ['Gas CC', i => F.gasCC[i]], ['Gas other', i => F.gasOther[i]],
    ['Gas (unsplit)', i => F.gasUnsplit[i]], ['Coal', i => F.coal[i]], ['Other', i => F.other[i]],
    ['Battery charging', i => F.storageCharge[i]], ['Total', i => TOTAL[i]]
  ];

  function renderTable() {
    const idx = rangeIdx().reverse();
    const n0 = v => Math.round(v).toLocaleString();
    let html = '<thead><tr><th scope="col">Month</th>' + COLS.map(c => `<th scope="col">${c[0]}</th>`).join('') +
      '<th scope="col">Wind + solar %</th></tr></thead><tbody>';
    idx.forEach(i => {
      html += `<tr><td>${label(i)}</td>` + COLS.map(c => `<td>${n0(c[1](i))}</td>`).join('') +
        `<td>${pct(share(['wind', 'solar'], i))}</td></tr>`;
    });
    document.getElementById('table').innerHTML = html + '</tbody>';
  }

  function downloadCsv() {
    const rows = [['month', ...COLS.map(c => c[0].toLowerCase().replace(/[^a-z]+/g, '_').replace(/_$/, '') + '_gwh')]];
    for (let i = 0; i < N; i++) rows.push([D.months[i], ...COLS.map(c => c[1](i).toFixed(1))]);
    const blob = new Blob([rows.map(r => r.join(',')).join('\n') + '\n'], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ercot-monthly-generation-by-fuel.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- controls ----------

  function setFocus(i) {
    state.focus = i;
    document.getElementById('focus').value = String(i);
    fillCmp();
    renderMix();
    renderFocus();
  }

  function fillCmp() {
    const sel = document.getElementById('cmp');
    const opts = [1, 5, 10, 15].filter(n => indexOf(year(state.focus) - n, monthOf(state.focus)) >= 0);
    if (!opts.includes(state.cmp)) state.cmp = opts.length ? opts[opts.length - 1] : 1;
    sel.innerHTML = opts.map(n => `<option value="${n}">${n} yr ago</option>`).join('') || '<option>none</option>';
    sel.value = String(state.cmp);
  }

  function renderAll() {
    renderMix();
    renderFocus();
    renderAnnual();
    renderDuck();
    renderPrice();
    renderPriceTod();
    renderHeat();
    renderTable();
  }

  function syncRange() {
    document.getElementById('from').value = String(state.from);
    document.getElementById('to').value = String(state.to);
    document.querySelectorAll('[data-span]').forEach(b => {
      const span = +b.dataset.span;
      const on = state.to === lastYear && (span ? state.from === lastYear - span + 1 : state.from === firstYear);
      b.classList.toggle('active', on);
    });
  }

  function init() {
    const yrs = [];
    for (let y = firstYear; y <= lastYear; y++) yrs.push(`<option value="${y}">${y}</option>`);
    const from = document.getElementById('from'), to = document.getElementById('to');
    from.innerHTML = to.innerHTML = yrs.join('');
    from.addEventListener('change', () => { state.from = Math.min(+from.value, state.to); syncRange(); renderAll(); });
    to.addEventListener('change', () => { state.to = Math.max(+to.value, state.from); syncRange(); renderAll(); });
    document.querySelectorAll('[data-span]').forEach(b => b.addEventListener('click', () => {
      const span = +b.dataset.span;
      state.to = lastYear;
      state.from = span ? lastYear - span + 1 : firstYear;
      syncRange(); renderAll();
    }));
    document.querySelectorAll('input[name=unit]').forEach(r => r.addEventListener('change', () => {
      state.unit = r.value; renderMix(); renderFocus();
    }));
    document.querySelectorAll('input[name=hm]').forEach(r => r.addEventListener('change', () => {
      state.heat = r.value; renderHeat();
    }));
    document.querySelectorAll('input[name=dm]').forEach(r => r.addEventListener('change', () => {
      state.duck = r.value; renderDuck();
    }));
    document.querySelectorAll('input[name=dp]').forEach(r => r.addEventListener('change', () => {
      state.duckType = r.value; fillDuckPeriod(); renderDuck();
    }));
    document.getElementById('duck-period').addEventListener('change', e => {
      if (state.duckType === 'season') state.duckSeason = +e.target.value; else state.duckMonth = +e.target.value;
      renderDuck();
    });
    fillDuckPeriod();
    document.querySelectorAll('input[name=ps]').forEach(r => r.addEventListener('change', () => {
      state.priceStat = r.value; renderPriceTod();
    }));
    document.querySelectorAll('input[name=pp]').forEach(r => r.addEventListener('change', () => {
      state.priceType = r.value; fillPeriod('price-period', pricePeriod()); renderPriceTod();
    }));
    document.getElementById('price-period').addEventListener('change', e => {
      if (state.priceType === 'season') state.priceSeason = +e.target.value; else state.priceMonth = +e.target.value;
      renderPriceTod();
    });
    fillPeriod('price-period', pricePeriod());

    const focus = document.getElementById('focus');
    focus.innerHTML = D.months.map((_, i) => i).reverse().map(i => `<option value="${i}">${label(i)}</option>`).join('');
    focus.value = String(state.focus);
    focus.addEventListener('change', () => { state.focus = +focus.value; fillCmp(); renderMix(); renderFocus(); });
    document.getElementById('cmp').addEventListener('change', e => { state.cmp = +e.target.value; renderFocus(); });
    fillCmp();

    document.getElementById('csv').addEventListener('click', downloadCsv);
    const tc = document.getElementById('table-collapse');
    const tb = document.querySelector('[data-bs-target="#table-collapse"]');
    tc.addEventListener('shown.bs.collapse', () => { tb.textContent = 'Hide table'; });
    tc.addEventListener('hidden.bs.collapse', () => { tb.textContent = 'Show table'; });

    // theme: auto follows the OS; light/dark override it
    let theme = 'auto';
    try { theme = localStorage.getItem('ercot-theme') || 'auto'; } catch (e) {}
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const dark = theme === 'dark' || (theme === 'auto' && mq.matches);
      document.documentElement.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      renderAll();
    };
    document.getElementById('th-' + theme).checked = true;
    document.querySelectorAll('input[name=theme]').forEach(r => r.addEventListener('change', () => {
      theme = r.value;
      try { localStorage.setItem('ercot-theme', theme); } catch (e) {}
      applyTheme();
    }));
    mq.addEventListener('change', () => { if (theme === 'auto') applyTheme(); });

    renderStats();
    syncRange();
    renderAll();
    // chart margins are measured from the axis labels; measure again once the web fonts arrive
    if (document.fonts) document.fonts.ready.then(renderAll);
    // chart heights change at the phone breakpoint (.chart-box in index.html)
    window.matchMedia('(max-width: 575.98px)').addEventListener('change', renderAll);
  }

  init();
})();

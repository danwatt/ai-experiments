// Texas temperature since 1895. Reads window.TEMPS (data.js), window.BASEMAP (basemap.js) and counties/<fips>.json.
import { barY, defineChart, dot, lineY, mountChart } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { theme } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-charts.js";
import { endLabels, figureTools, refLine } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-marks.js";
import { copyLink, dataTable, downloadCSV, floatingTip, fmt, footnotes, printReady, segmented, sparkline, urlState, yearRange } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-report.js";

const T = window.TEMPS, BM = window.BASEMAP;
const FIRST = T.first, N = T.years, LAST = FIRST + N - 1;
const YEARS = Array.from({ length: N }, (_, i) => FIRST + i);
const BLOCKS = T.blocks;
const EL = { avg: "average temperature", max: "daytime high", min: "overnight low" };
const EL_SHORT = { avg: "Average", max: "Daytime high", min: "Overnight low" };
const SEASON = { year: "the whole year", winter: "winter (Dec–Feb)", spring: "spring (Mar–May)", summer: "summer (Jun–Aug)", fall: "fall (Sep–Nov)" };
const SEASON_ADJ = { year: "Yearly", winter: "Winter", spring: "Spring", summer: "Summer", fall: "Fall" };
// Single months share the season key in the URL and state: season=jan … season=dec.
const MONTH_KEYS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const isMonth = (k) => MONTH_KEYS.includes(k);
MONTH_KEYS.forEach((k, i) => { SEASON[k] = MONTH_NAMES[i]; SEASON_ADJ[k] = MONTH_NAMES[i]; });
/** "winter", "summer", "January": the period as it reads mid-sentence ("" for the whole year). */
const periodWord = (k) => (k === "year" ? "" : isMonth(k) ? SEASON[k] : k);
const TREND_FROM = 1970;

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const deg = (v, d = 1) => `${fmt.num(v, { digits: d })}°F`;
const ddeg = (v, d = 1) => `${fmt.change(v, { digits: d })}°F`;
const blockLabel = (i) => {
  const [a, b] = BLOCKS[i];
  return b - a === 9 && a % 10 === 0 ? `the ${a}s` : `${a}–${b}`;
};
const blockShort = (i) => { const [a, b] = BLOCKS[i]; return a % 10 === 0 ? `${a}s` : `${a}–${String(b).slice(2)}`; };
const RECENT = BLOCKS.length - 1;

// ---------- Series helpers ----------
const values = (arr) => arr.map((v) => (v == null ? null : v / 10));
function meanOver(vals, a, b) {
  let s = 0, n = 0;
  for (let y = a; y <= b; y++) { const v = vals[y - FIRST]; if (v != null) { s += v; n++; } }
  return n ? s / n : null;
}
function rolling(vals, w = 10) {
  return vals.map((_, i) => {
    if (i < w - 1) return null;
    const win = vals.slice(i - w + 1, i + 1).filter((v) => v != null);
    return win.length >= w - 2 ? win.reduce((a, b) => a + b, 0) / win.length : null;
  });
}
function fit(vals, from) {
  const pts = vals.map((v, i) => [FIRST + i, v]).filter(([y, v]) => y >= from && v != null);
  const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
  let sxy = 0, sxx = 0;
  for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }
  const slope = sxy / sxx;
  return { slope, at: (x) => my + slope * (x - mx), from: pts[0][0], to: pts[n - 1][0] };
}
const lastYearOf = (vals) => { for (let i = vals.length - 1; i >= 0; i--) if (vals[i] != null) return FIRST + i; return null; };

// ---------- Combobox ----------
// A text field with a filtered suggestion list. Replaces <datalist>, whose popup some browsers and
// embedded webviews never show. ARIA combobox pattern: arrows move, Enter picks, Escape closes.
function combobox(input, { options, onPick, max = 40, empty = "No matches" }) {
  const wrap = document.createElement("span");
  wrap.className = "t-combo";
  input.replaceWith(wrap);
  wrap.append(input);
  input.removeAttribute("list");
  const list = document.createElement("ul");
  list.className = "t-combo__list";
  list.id = input.id + "-list";
  list.setAttribute("role", "listbox");
  list.hidden = true;
  wrap.append(list);
  Object.entries({ role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": list.id }).forEach(([k, v]) => input.setAttribute(k, v));
  let items = [], active = -1, before = "";

  const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); active = -1; };
  const highlight = (i) => {
    active = i;
    [...list.children].forEach((li, k) => li.setAttribute("aria-selected", String(k === i)));
    const li = list.children[i];
    if (li && li.id) { input.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); }
  };
  const open = () => {
    const q = input.value.trim().toLowerCase();
    const all = options();
    const starts = [], has = [];
    for (const o of all) {
      const hay = (o.label + " " + (o.search || "")).toLowerCase();
      if (!q || o.label.toLowerCase().startsWith(q)) starts.push(o);
      else if (hay.includes(q)) has.push(o);
    }
    items = [...starts, ...has].slice(0, max);
    list.innerHTML = items.length
      ? items.map((o, i) => `<li role="option" id="${list.id}-${i}" aria-selected="false" data-i="${i}">${esc(o.label)}${o.hint ? `<span class="t-combo__hint">${esc(o.hint)}</span>` : ""}</li>`).join("")
      : `<li class="t-combo__empty" aria-disabled="true">${esc(empty)}</li>`;
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    highlight(items.length && q ? 0 : -1);
  };
  const pick = (i) => { const o = items[i]; if (!o) return; close(); input.value = o.label; onPick(o.value); };

  input.addEventListener("focus", () => { before = input.value; input.select(); open(); });
  input.addEventListener("input", open);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (list.hidden) return open();
      const n = items.length;
      if (n) highlight(e.key === "ArrowDown" ? (active + 1) % n : (active - 1 + n) % n);
    } else if (e.key === "Enter") {
      if (!list.hidden && items.length) { e.preventDefault(); pick(active >= 0 ? active : 0); input.blur(); }
    } else if (e.key === "Escape") {
      if (!list.hidden) { e.preventDefault(); input.value = before; close(); }
    }
  });
  list.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus in the field while clicking
  list.addEventListener("click", (e) => { const li = e.target.closest("[data-i]"); if (li) { pick(+li.dataset.i); input.blur(); } });
  input.addEventListener("blur", () => { if (!list.hidden) { input.value = before; close(); } });
  return { close };
}

// ---------- Places ----------
const fipsByName = Object.fromEntries(Object.entries(T.counties).map(([f, n]) => [n.toLowerCase(), f]));
// Monthly values come packed (see build_data.py): two base-36 characters per month, tenths of a °F + 200, "--" missing.
function unpack(str) {
  const out = new Array(str.length / 2);
  for (let i = 0; i < out.length; i++) {
    const c = str.substr(i * 2, 2);
    out[i] = c === "--" ? null : parseInt(c, 36) - 200;
  }
  return out;
}
const PERIOD_MONTHS = { year: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], winter: [-1, 0, 1], spring: [2, 3, 4], summer: [5, 6, 7], fall: [8, 9, 10] };
MONTH_KEYS.forEach((k, i) => { PERIOD_MONTHS[k] = [i]; });
// The same rules as build_data.py: a period with any month missing is null; winter takes December of the year before.
function derive(packed) {
  const S = {};
  for (const el of ["avg", "max", "min"]) {
    const m = unpack(packed[el]);
    S[el] = { monthly: m };
    for (const [p, months] of Object.entries(PERIOD_MONTHS)) {
      S[el][p] = YEARS.map((_, i) => {
        let sum = 0;
        for (const k of months) {
          const v = m[i * 12 + k];
          if (v == null) return null;
          sum += v;
        }
        return Math.round(sum / months.length);
      });
    }
  }
  return S;
}
const STATE = derive(T.state);
const cache = new Map([["", Promise.resolve(STATE)]]);
function seriesFor(fips) {
  if (!cache.has(fips)) cache.set(fips, fetch(`counties/${fips}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(derive));
  return cache.get(fips);
}
const placeName = (fips) => (fips ? `${T.counties[fips]} County` : "Texas");

// ---------- Header ----------
{
  const [ly, lm] = T.last;
  const through = `${ly}-${String(lm).padStart(2, "0")}`;
  document.getElementById("through").textContent = fmt.month(through);
  document.getElementById("through").dateTime = through;
  const v = T.version.split("-")[1];
  const processed = `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`;
  document.getElementById("processed").textContent = fmt.date(processed);
  document.getElementById("processed").dateTime = processed;
  document.getElementById("src-meta").textContent = `Version ${T.version.split("-")[0]}, processed ${fmt.date(processed)}: statewide and county files for average (tmpc), maximum (tmax) and minimum (tmin) temperature, and the tmax and tmin station inventories.`;

  const avg = values(STATE.avg.year), mx = values(STATE.max.year), mn = values(STATE.min.year);
  const [ra, rb] = BLOCKS[RECENT];
  const base = meanOver(avg, 1901, 2000), recent = meanOver(avg, ra, rb), early = meanOver(avg, 1901, 1930);
  const ranked = YEARS.map((y, i) => [y, avg[i]]).filter((d) => d[1] != null).sort((a, b) => b[1] - a[1]);
  const top10 = ranked.slice(0, 10).map((d) => d[0]);
  const since = top10.filter((y) => y > LAST - 15).length;
  const trend70 = fit(avg, TREND_FROM), trendAll = fit(avg, FIRST);
  const dMax = meanOver(mx, ra, rb) - meanOver(mx, 1901, 2000), dMin = meanOver(mn, ra, rb) - meanOver(mn, 1901, 2000);
  const warm30s = meanOver(avg, 1930, 1939), warm50s = meanOver(avg, 1950, 1959);
  const cool = meanOver(avg, 1960, 1979);

  document.getElementById("headline").textContent = `Texas's last ten years were its warmest on record, ${deg(recent - base)} above the 20th-century average`;
  document.getElementById("dek").textContent = `NOAA has monthly temperatures for Texas and every one of its 254 counties back to 1895. The state ran hot in the 1930s and 1950s, cooled in the 1960s and 70s, and has warmed about ${deg(trend70.slope * 10)} a decade since ${TREND_FROM}.`;

  const spark = rolling(avg).slice(9);
  document.getElementById("stats").innerHTML = `
    <div class="bb-stat is-focus">
      <p class="bb-stat__label">${ra}–${rb}, average</p>
      <p class="bb-stat__value">${fmt.num(recent, { digits: 1 })}<span class="bb-stat__unit">°F</span></p>
      <span class="bb-stat__delta">${ddeg(recent - base)} vs. 1901–2000</span>
      <span class="bb-stat__spark" style="color:var(--chart-focus)">${sparkline(spark, { label: `Texas 10-year average temperature, ${FIRST + 9} to ${lastYearOf(avg)}` })}</span>
    </div>
    <div class="bb-stat">
      <p class="bb-stat__label">Warmest year</p>
      <p class="bb-stat__value">${ranked[0][0]}</p>
      <p class="bb-stat__compare"><b>${deg(ranked[0][1])}</b>, ${ddeg(ranked[0][1] - base)} above average</p>
    </div>
    <div class="bb-stat">
      <p class="bb-stat__label">Top 10 warmest years</p>
      <p class="bb-stat__value">${since}<span class="bb-stat__unit">of 10</span></p>
      <p class="bb-stat__compare">came in ${LAST - 14} or later</p>
    </div>
    <div class="bb-stat">
      <p class="bb-stat__label">Since ${TREND_FROM}</p>
      <p class="bb-stat__value">${fmt.change(trend70.slope * 10, { digits: 2 })}<span class="bb-stat__unit">°F a decade</span></p>
      <p class="bb-stat__compare">${fmt.change(trendAll.slope * 100, { digits: 1 })}°F a century since ${FIRST}</p>
    </div>`;

  window.__summary = { base, recent, early, ranked, top10, trend70, trendAll, dMax, dMin, warm30s, warm50s, cool };
}

// ---------- State ----------
const view = urlState({ place: "", el: "avg", season: "year", a: RECENT, b: 0, st: "off", sfrom: FIRST, sto: LAST, smin: 0, sid: "" });
const segEl = segmented(document.getElementById("el"), { value: view.get().el, onChange: (el) => view.set({ el }) });
const segSeason = segmented(document.getElementById("season"), { value: view.get().season, onChange: (season) => view.set({ season }) });
const monthSel = document.getElementById("month");
monthSel.insertAdjacentHTML("beforeend", MONTH_KEYS.map((k, i) => `<option value="${k}">${MONTH_NAMES[i]}</option>`).join(""));
monthSel.addEventListener("change", () => view.set({ season: monthSel.value || "year" }));
const placeInput = document.getElementById("place"), placeClear = document.getElementById("place-clear");
const PLACE_OPTIONS = [{ value: "", label: "All of Texas", search: "statewide" },
  ...Object.entries(T.counties).sort((p, q) => p[1].localeCompare(q[1])).map(([f, n]) => ({ value: f, label: `${n} County` }))];
combobox(placeInput, { options: () => PLACE_OPTIONS, onPick: (place) => view.set({ place }), empty: "No Texas county by that name" });
placeClear.addEventListener("click", () => view.set({ place: "" }));
copyLink(document.getElementById("share"));

const selA = document.getElementById("block-a"), selB = document.getElementById("block-b");
const opts = BLOCKS.map((_, i) => `<option value="${i}">${BLOCKS[i][0] % 10 === 0 && i !== RECENT ? `${BLOCKS[i][0]}s` : `${BLOCKS[i][0]}–${BLOCKS[i][1]}`}</option>`).join("");
selA.innerHTML = opts; selB.innerHTML = opts;
selA.addEventListener("change", () => view.set({ a: +selA.value }));
selB.addEventListener("change", () => view.set({ b: +selB.value }));
const segSt = segmented(document.getElementById("st"), { value: view.get().st, onChange: (st) => view.set({ st }) });

// ---------- Color ----------
function divColors() {
  const cs = getComputedStyle(document.documentElement);
  return [1, 2, 3, 4, 5, 6, 7].map((i) => cs.getPropertyValue(`--chart-div-${i}`).trim()).reverse(); // cold (blue) first
}
const hex = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
function interp(colors, t) {
  const rgb = colors.map(hex);
  if (rgb.some((c) => !c)) return colors[Math.round(t * (colors.length - 1))];
  const x = Math.max(0, Math.min(1, t)) * (rgb.length - 1), i = Math.min(rgb.length - 2, Math.floor(x)), f = x - i;
  return `rgb(${rgb[i].map((c, k) => Math.round(c + (rgb[i + 1][k] - c) * f)).join(",")})`;
}
const BIN_DOMAIN = ["0", "1", "2", "3", "4", "5", "6"];
const BIN_RANGE = [7, 6, 5, 4, 3, 2, 1].map((i) => `var(--chart-div-${i})`); // bin 0 = coldest = blue
function binOf(v, step) {
  const edges = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((e) => e * step);
  return String(edges.filter((e) => v >= e).length);
}
function niceStep(x) {
  const steps = [0.25, 0.5, 0.75, 1, 1.5, 2, 3];
  return steps.find((s) => s >= x) ?? 3;
}

// ---------- Main chart ----------
// One live chart per box: destroy the old one first, or its pointer listeners and tooltip stay behind.
const mounted = new Map();
function mount(id, definition, height, ariaLabel) {
  const el = document.getElementById(id);
  mounted.get(id)?.destroy();
  el.textContent = "";
  mounted.set(id, mountChart(el, { definition, height, ariaLabel, idPrefix: id }));
}
const narrow = () => innerWidth < 640;

function drawMain(S, s) {
  const vals = values(S[s.el][s.season]);
  const base = meanOver(vals, 1901, 2000);
  const roll = rolling(vals);
  const tr = fit(vals, TREND_FROM), trAll = fit(vals, FIRST);
  const anoms = vals.map((v) => (v == null ? null : v - base)).filter((v) => v != null);
  const spread = [...anoms].map(Math.abs).sort((a, b) => a - b)[Math.floor(anoms.length * 0.95)];
  const step = niceStep(spread / 2.5);
  const rows = YEARS.map((y, i) => ({ id: `y${y}`, kind: "year", year: y, t: vals[i], anom: vals[i] == null ? null : vals[i] - base })).filter((r) => r.t != null).map((r) => ({ ...r, bin: binOf(r.anom, step) }));
  const rollRows = YEARS.map((y, i) => ({ id: `r${y}`, kind: "roll", year: y, t: roll[i] })).filter((r) => r.t != null);
  const trRows = [tr.from, tr.to].map((y) => ({ id: `t${y}`, kind: "trend", year: y, t: tr.at(y) }));
  const where = placeName(s.place);
  const lastY = lastYearOf(vals);
  const [ra, rb] = BLOCKS[RECENT];
  const recent = meanOver(vals, ra, rb);
  const sorted = rows.slice().sort((a, b) => b.t - a.t);
  const warmest = sorted[0], coolest = sorted[sorted.length - 1];
  const recentRank = rows.length - [...rows].sort((a, b) => a.t - b.t).findIndex((r) => r.year === lastY);

  drawHeat(S, s, where);

  const word = s.el === "avg" ? (s.season === "year" ? "Yearly average temperature" : `${SEASON_ADJ[s.season]} average temperature`) : `${SEASON_ADJ[s.season] === "Yearly" ? "Yearly" : SEASON_ADJ[s.season]} ${EL[s.el]}`;
  const diff = recent - base;
  const SEASON_PL = { year: "", winter: "winters", spring: "springs", summer: "summers", fall: "falls" };
  const subject = s.el === "avg"
    ? (s.season === "year" ? `${ra}–${rb}` : `${SEASON_PL[s.season] ?? SEASON[s.season] + "s"} in ${ra}–${rb}`)
    : `${s.season === "year" ? "" : periodWord(s.season) + " "}${EL[s.el]}s in ${ra}–${rb}`;
  document.getElementById("main-title").textContent = Math.abs(diff) < 0.15
    ? `${where}: ${subject} were about even with the 20th-century average`
    : `${where}: ${subject} ran ${deg(Math.abs(diff))} ${diff > 0 ? "warmer" : "cooler"} than the 20th-century average`;
  document.getElementById("main-note").textContent = `${word}, ${where}, ${FIRST}–${lastY}, °F. Dashed line: the 1901–2000 average, ${deg(base)}. Warmest: ${warmest.year} (${deg(warmest.t)}); coolest: ${coolest.year} (${deg(coolest.t)}).`;

  const lo = Math.min(...rows.map((r) => r.t)), hi = Math.max(...rows.map((r) => r.t));
  const pad = (hi - lo) * 0.06;
  const xTicks = narrow() ? [1900, 1940, 1980, 2020] : [1900, 1920, 1940, 1960, 1980, 2000, 2020];
  mount("chart-main", defineChart({
    marks: [
      ...(narrow() ? refLine(base, {}) : refLine(base, { label: "1901–2000 average", at: FIRST + 1, dy: hi - base < (hi - lo) * 0.12 ? 14 : -6 })),
      dot(rows, { x: "year", y: "t", color: "bin", r: narrow() ? 2.6 : 3.6, stroke: "var(--ink-muted)", strokeOpacity: 0.35, strokeWidth: 0.75 }),
      lineY(rollRows, { x: "year", y: "t", stroke: "var(--ink)", strokeWidth: 2.25 }),
      lineY(trRows, { x: "year", y: "t", stroke: "var(--chart-focus)", strokeWidth: 2, strokeDasharray: "6 4" }),
    ],
    scales: {
      x: { scale: scaleLinear().domain([FIRST - 1, LAST + 1]), axis: { ticks: { format: (v) => String(Math.round(v)), values: xTicks } } },
      y: { scale: scaleLinear().domain([lo - pad, hi + pad]).nice(), grid: true, axis: { label: "°F", ticks: { format: (v) => `${fmt.num(v)}°` } } },
    },
    color: { domain: BIN_DOMAIN, range: BIN_RANGE },
    focus: "nearest-x",
    theme,
    tooltip: {
      use: tooltip,
      // Pin the box to one line so it doesn't jump between dots: the trend line where it exists, else the 10-year average, else the dot.
      anchor: (points, { focus, scales }) => {
        const y = Math.round(focus.primary.datum.year), i = y - FIRST;
        const t = y >= tr.from ? tr.at(y) : roll[i] ?? vals[i];
        return t == null ? null : { x: scales.x.map(y), y: scales.y.map(t) };
      },
      // Whatever mark is nearest, show the year's value, its 10-year average and the trend line at that year.
      content: (points, ctx) => {
        const y = Math.round((ctx.primaryPoint ?? points[0]).datum.year), i = y - FIRST;
        const v = vals[i], r = roll[i];
        const rows = [{ label: "That year", value: v == null ? "No data" : `${deg(v)} (${ddeg(v - base)})`, active: true }];
        rows.push({ label: `10-year average, ${y - 9}–${y}`, value: r == null ? "Not enough years" : deg(r) });
        rows.push({ label: `Trend line since ${TREND_FROM}`, value: y < tr.from ? "Starts in " + tr.from : `${deg(tr.at(y))} (${fmt.change(tr.slope * 10, { digits: 2 })}°F a decade)` });
        return { title: String(y), rows };
      },
    },
  }), narrow() ? 300 : 380, `${word} in ${where} each year from ${FIRST} to ${lastY}, with a 10-year average and the trend since ${TREND_FROM}`);

  const fig = document.getElementById("fig-main");
  fig.querySelector(".bb-chart__table")?.remove();
  const table = YEARS.map((y, i) => ({ year: y, t: vals[i], anom: vals[i] == null ? null : vals[i] - base, roll: roll[i] })).filter((r) => r.t != null).reverse();
  fig.insertAdjacentHTML("beforeend", dataTable(table, [
    { key: "year", label: "Year" },
    { key: "t", label: "°F", numeric: true, format: (v) => fmt.num(v, { digits: 1 }) },
    { key: "anom", label: "vs. 1901–2000, °F", numeric: true, format: (v) => fmt.change(v, { digits: 1 }) },
    { key: "roll", label: "10-year average, °F", numeric: true, format: (v) => fmt.num(v, { digits: 1 }) },
  ], { caption: `${word}, ${where}` }));
  fig.querySelector(".bb-chart__tools").textContent = "";
  figureTools(fig, { name: `texas-temperature-${s.place || "statewide"}-${s.el}-${s.season}`, rows: table.slice().reverse() });

  const first30 = meanOver(vals, 1901, 1930), mid = meanOver(vals, 1961, 1980), peak3050 = Math.max(meanOver(vals, 1930, 1939) ?? -1e9, meanOver(vals, 1950, 1959) ?? -1e9);
  const rankText = recentRank <= 10 ? `${lastY} was the ${recentRank === 1 ? "warmest" : fmt.ordinal(recentRank) + " warmest"} of ${rows.length} years.` : `${lastY} ranked ${fmt.ordinal(recentRank)} warmest of ${rows.length} years.`;
  document.getElementById("main-text").innerHTML = `<p>
    In ${esc(where)}, the ${s.el === "avg" ? "average temperature" : EL[s.el]} for ${SEASON[s.season]} averaged ${deg(first30)} in 1901–1930, ${deg(mid)} in 1961–1980 and ${deg(recent)} in ${ra}–${rb}.
    A straight line through every year since ${FIRST} rises ${fmt.change(trAll.slope * 100, { digits: 1 })}°F a century; since ${TREND_FROM} the rise is ${fmt.change(tr.slope * 10, { digits: 2 })}°F a decade, ${tr.slope > 0 && trAll.slope > 0 ? `about ${fmt.num(tr.slope / trAll.slope, { digits: 0 })} times as fast` : "a different picture"}.
    ${recent > peak3050 ? `The last ten years are warmer than the hot 1930s and 1950s.` : `The 1930s or 1950s were about as warm as the last ten years here.`}
    ${rankText}
    <span class="bb-margin"><b>Why the dip?</b> Much of the central and southern U.S. cooled from the 1950s to the 1970s, a "warming hole" climate scientists tie to Pacific and Atlantic ocean cycles, air pollution and more irrigation and rainfall. It means a trend from 1895 understates how fast Texas has warmed since.</span>
  </p>`;
}

// ---------- Year-by-season heatmap ----------
const HEAT_ROWS = [["year", "Whole year"], ["winter", "Winter"], ["spring", "Spring"], ["summer", "Summer"], ["fall", "Fall"]];
const heatTip = floatingTip();
let heatState = null;

function drawHeat(S, s, where) {
  // each row against its own 1901–2000 average, so a warm winter and a warm summer read the same way
  const rows = [...HEAT_ROWS, ...(isMonth(s.season) ? [[s.season, SEASON[s.season]]] : [])].map(([key, label]) => {
    const vals = values(S[s.el][key]);
    const base = meanOver(vals, 1901, 2000);
    return { key, label, vals, base, anom: vals.map((v) => (v == null ? null : v - base)) };
  });
  const mags = rows.flatMap((r) => r.anom).filter((v) => v != null).map(Math.abs).sort((a, b) => a - b);
  const lim = Math.max(1, Math.ceil(mags[Math.floor(mags.length * 0.97)] * 2) / 2);
  const cols = divColors();
  const what = s.el === "avg" ? "average temperature" : EL[s.el];
  const el = document.getElementById("heat");
  el.innerHTML = `
    <div class="t-heat__rows" role="group" aria-label="${esc(SEASON_ADJ.year)} and seasonal ${what} in ${esc(where)}, ${FIRST} to ${LAST}: one cell per year, blue for cooler and red for warmer than the 1901–2000 average">
      ${rows.map((r) => `<div class="t-heat__row${r.key === "year" ? " t-heat__row--year" : isMonth(r.key) ? " t-heat__row--month" : ""}">
        <button type="button" class="t-heat__label${r.key === s.season ? " is-on" : ""}" data-season="${r.key}" aria-pressed="${r.key === s.season}">${r.label}</button>
        <svg class="t-heat__svg" data-row="${r.key}" viewBox="0 0 ${N} 1" preserveAspectRatio="none" aria-hidden="true">${r.anom.map((a, i) => (a == null ? "" : `<rect x="${i}" y="0" width="1.04" height="1" fill="${interp(cols, (a + lim) / (2 * lim))}"/>`)).join("")}${r.key === s.season ? `<rect class="t-heat__sel" x="0" y="0" width="${N}" height="1"/>` : ""}</svg>
      </div>`).join("")}
    </div>
    <div class="t-heat__axis" aria-hidden="true">${[1900, 1920, 1940, 1960, 1980, 2000, 2020].map((y) => `<span style="left:${((y - FIRST + 0.5) / N) * 100}%">${y}</span>`).join("")}</div>
    <div class="t-heat__legend">
      <span>Each cell is one year, against that row's 1901–2000 average. Winter is Dec–Feb, labeled by January's year.</span>
      <span class="t-heat__ramp"><span>${fmt.change(-lim, { digits: lim % 1 ? 1 : 0 })}°F</span><i style="background:linear-gradient(90deg, ${cols.join(", ")})"></i><span>${fmt.change(lim, { digits: lim % 1 ? 1 : 0 })}°F</span></span>
    </div>`;
  heatState = Object.fromEntries(rows.map((r) => [r.key, r]));
}
const heatEl = document.getElementById("heat");
heatEl.addEventListener("pointermove", (e) => {
  const svg = e.target.closest(".t-heat__svg");
  if (!svg || !heatState) return heatTip.hide();
  const r = heatState[svg.dataset.row], box = svg.getBoundingClientRect();
  const i = Math.floor(((e.clientX - box.left) / box.width) * N);
  if (i < 0 || i >= N) return heatTip.hide();
  const v = r.vals[i];
  heatTip.show(`<p class="bb-tip__title">${r.key === "year" ? "" : r.label + " "}${FIRST + i}</p>` + (v == null ? `<p class="bb-tip__row">No data${FIRST + i === FIRST && r.key === "winter" ? " (needs Dec 1894)" : " yet"}</p>`
    : `<p class="bb-tip__value">${deg(v)}</p><p class="bb-tip__row"><b>${ddeg(r.anom[i])}</b> vs. the 1901–2000 average, ${deg(r.base)}</p>`), e.clientX, e.clientY);
});
heatEl.addEventListener("pointerleave", () => heatTip.hide());
heatEl.addEventListener("click", (e) => {
  const b = e.target.closest("[data-season]");
  if (b) view.set({ season: b.dataset.season });
});

// ---------- Days and nights ----------
function drawNights(S, s) {
  const where = placeName(s.place);
  const series = ["max", "min"].map((el) => {
    const vals = values(S[el][s.season]);
    const base = meanOver(vals, 1901, 2000);
    const roll = rolling(vals.map((v) => (v == null ? null : v - base)));
    return { el, vals, base, roll };
  });
  const name = { max: "Daytime high", min: "Overnight low" };
  const rows = series.flatMap(({ el, roll }) => YEARS.map((y, i) => ({ id: `${el}${y}`, el: name[el], year: y, v: roll[i] })).filter((r) => r.v != null));
  const [ra, rb] = BLOCKS[RECENT];
  const d = Object.fromEntries(series.map(({ el, vals, base }) => [el, meanOver(vals, ra, rb) - base]));
  const lead = d.min > d.max ? "min" : "max";
  document.getElementById("nights-title").textContent = Math.abs(d.min - d.max) < 0.3
    ? `${where}: ${d.min > 0.3 ? "days and nights have warmed by about the same amount" : "days and nights have changed by about the same amount"}${s.season === "year" ? "" : ` in ${periodWord(s.season)}`}`
    : `${where}: ${lead === "min" ? "nights have warmed more than days" : "days have warmed more than nights"}${s.season === "year" ? "" : ` in ${periodWord(s.season)}`}`;
  document.getElementById("nights-note").textContent = `10-year average of the ${s.season === "year" ? "yearly" : periodWord(s.season)} mean daily high and mean daily low, each compared with its own 1901–2000 average, °F. In ${ra}–${rb}: highs ${ddeg(d.max)}, lows ${ddeg(d.min)}.`;
  const xTicks = narrow() ? [1910, 1950, 1990, 2020] : [1910, 1930, 1950, 1970, 1990, 2010];
  mount("chart-nights", defineChart({
    marks: [
      ...refLine(0, {}),
      lineY(rows, { x: "year", y: "v", z: "el", color: "el", strokeWidth: 2.25 }),
      ...endLabels(rows, { x: "year", y: "v", z: "el", format: (r) => `${narrow() ? r.el.split(" ")[1] : r.el} ${fmt.change(r.v, { digits: 1 })}°` }),
    ],
    scales: {
      x: { scale: scaleLinear().domain([FIRST + 8, LAST + 1]), axis: { ticks: { format: (v) => String(Math.round(v)), values: xTicks } } },
      y: { scale: scaleLinear, nice: true, grid: true, axis: { label: "°F vs. 1901–2000", ticks: { format: (v) => (Math.abs(v) < 1e-9 ? "0°" : `${fmt.change(v, { digits: 1 })}°`) } } },
    },
    color: { domain: ["Daytime high", "Overnight low"], range: ["var(--chart-div-1)", "var(--chart-div-7)"] },
    margin: { right: narrow() ? 64 : 140 },
    focus: "group-x",
    theme,
    tooltip: { use: tooltip, format: (p) => `${p.datum.year - 9}–${p.datum.year}, ${p.datum.el.toLowerCase()}: ${fmt.change(p.datum.v, { digits: 2 })}°F` },
  }), narrow() ? 260 : 320, `10-year averages of daytime highs and overnight lows in ${where}, compared with 1901–2000`);
  const fig = document.getElementById("fig-nights");
  fig.querySelector(".bb-chart__tools").textContent = "";
  figureTools(fig, { name: `texas-days-nights-${s.place || "statewide"}-${s.season}`, rows: YEARS.map((y, i) => ({ year: y, high_f: series[0].vals[i], low_f: series[1].vals[i] })) });

  const sm = window.__summary;
  document.getElementById("nights-text").innerHTML = `Statewide, overnight lows in ${ra}–${rb} were ${ddeg(sm.dMin)} above their 1901–2000 average and daytime highs ${ddeg(sm.dMax)}. ${sm.dMin - sm.dMax > 0.3 ? "Warmer nights matter for health and for power demand: homes and bodies get less time to cool off, and air conditioners run longer." : ""} The chart follows the place and months picked above.`;
}

// ---------- Map ----------
const LABEL_CITIES = new Set(["Houston", "San Antonio", "Dallas", "Austin", "Fort Worth", "El Paso", "Corpus Christi", "Lubbock", "Amarillo", "Midland", "Laredo", "Brownsville", "Abilene", "Waco", "Wichita Falls", "Tyler", "Beaumont", "San Angelo"]);
const MAJOR_CITIES = new Set(["Houston", "San Antonio", "Dallas", "Austin", "El Paso", "Lubbock", "Amarillo", "Corpus Christi"]);
const mapEl = document.getElementById("map");
mapEl.innerHTML = `<svg viewBox="${BM.viewBox}" role="img" aria-labelledby="map-title" class="t-svg">
  <g class="t-counties">${Object.entries(BM.counties).map(([f, c]) => `<path data-fips="${f}" d="${c.d}"/>`).join("")}</g>
  <path class="t-outline" d="${BM.outline}"/>
  <g class="t-roads"><path class="t-road-case" d="${BM.roads.us}"/><path class="t-road-case t-road-case--i" d="${BM.roads.i}"/><path class="t-road" d="${BM.roads.us}"/><path class="t-road t-road--i" d="${BM.roads.i}"/></g>
  <g class="t-stations" id="stations"></g>
  <path class="t-selected" id="sel" d=""/>
  <g class="t-cities">${BM.cities.filter((c) => LABEL_CITIES.has(c[0])).map(([n, x, y, pop]) => `<circle cx="${x}" cy="${y}" r="${pop > 1e6 ? 3.5 : 2.5}"/><text x="${x + 5}" y="${y - 4}"${MAJOR_CITIES.has(n) ? "" : ' class="t-minor"'}>${esc(n)}</text>`).join("")}</g>
</svg>`;
const countyPaths = new Map([...mapEl.querySelectorAll(".t-counties path")].map((el) => [el.dataset.fips, el]));
const tip = floatingTip();
let mapState = null;

// Ten-year means per county. Seasons come with data.js; single months load from county-months.json the first time one is picked.
let monthBlocks = null;
const loadMonths = () => (monthBlocks ??= fetch("county-months.json").then((r) => {
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}).then((M) => {
  const nb = M.blocks, split = (str) => Object.fromEntries(M.months.map((k, i) => [k, unpack(str.slice(i * nb * 2, (i + 1) * nb * 2))]));
  const byEl = (o) => Object.fromEntries(Object.entries(o).map(([el, str]) => [el, split(str)]));
  return { state: byEl(M.state), counties: Object.fromEntries(Object.entries(M.counties).map(([f, o]) => [f, byEl(o)])) };
}).catch((e) => { monthBlocks = null; throw e; }));
function blocksFor(f, el, season, M) {
  if (!isMonth(season)) return (f ? T.countyBlocks[f] : T.stateBlocks)[el][season];
  return (f ? M.counties[f] : M.state)[el][season];
}

function drawMap(s, M) {
  const { a, b, el, season } = s;
  const change = {};
  for (const f of Object.keys(T.countyBlocks)) {
    const cb = blocksFor(f, el, season, M);
    const A = cb[a], B = cb[b];
    change[f] = A == null || B == null ? null : (A - B) / 10;
  }
  const sb = blocksFor("", el, season, M);
  const stateChange = sb[a] == null || sb[b] == null ? null : (sb[a] - sb[b]) / 10;
  const vals = Object.values(change).filter((v) => v != null);
  // Continuous diverging color, symmetric around zero, so a map where every county warmed still shows how much.
  const spread = vals.map(Math.abs).sort((x, y) => x - y)[Math.floor(vals.length * 0.98)] || 1;
  const lim = Math.max(0.5, Math.ceil(spread * 2) / 2);
  const cols = divColors();
  for (const [f, p] of countyPaths) p.style.fill = change[f] == null ? "var(--map-land)" : interp(cols, (change[f] + lim) / (2 * lim));
  document.getElementById("ramp").innerHTML = `<i style="background:linear-gradient(90deg, ${cols.join(", ")})"></i>`;
  document.getElementById("ramp-labels").innerHTML = [-lim, -lim / 2, 0, lim / 2, lim].map((e) => `<span>${e === 0 ? "0" : fmt.change(e, { digits: Number.isInteger(e) ? 0 : e * 2 === Math.round(e * 2) ? 1 : 2 })}°</span>`).join("");
  document.getElementById("ramp-title").textContent = `Change, °F (${blockShort(a)} minus ${blockShort(b)})`;

  const warmer = vals.filter((v) => v > 0).length, cooler = vals.filter((v) => v < 0).length;
  const sortedC = Object.entries(change).filter(([, v]) => v != null).sort((x, y) => y[1] - x[1]);
  const what = `${season === "year" ? "" : periodWord(season) + " "}${el === "avg" ? "average temperature" : EL[el] + "s"}`;
  document.getElementById("map-title").textContent = a === b ? "Pick two different periods to compare"
    : `${warmer} of 254 counties had warmer ${what} in ${blockLabel(a)} than in ${blockLabel(b)}`;
  document.getElementById("map-note").textContent = a === b ? "" : `Mean of each year's ${what} in ${blockLabel(a)} minus the mean in ${blockLabel(b)}. Statewide: ${ddeg(stateChange)}. Biggest rise: ${T.counties[sortedC[0][0]]} County (${ddeg(sortedC[0][1])}); ${sortedC.at(-1)[1] < 0 ? `biggest drop: ${T.counties[sortedC.at(-1)[0]]} County (${ddeg(sortedC.at(-1)[1])})` : `smallest: ${T.counties[sortedC.at(-1)[0]]} County (${ddeg(sortedC.at(-1)[1])})`}.${cooler ? ` ${cooler} cooled.` : ""}`;

  // stations
  const showBlock = s.st === "a" ? a : s.st === "b" ? b : null;
  document.getElementById("st-a").textContent = blockShort(a);
  document.getElementById("st-b").textContent = blockShort(b);
  const stG = document.getElementById("stations"), stLegend = document.getElementById("st-legend");
  if (showBlock == null) { stG.innerHTML = ""; stLegend.hidden = true; }
  else {
    const used = T.stations.filter((st) => st[7] & (1 << showBlock));
    stG.innerHTML = used.map((st) => `<circle cx="${st[2]}" cy="${st[3]}" r="2.6"><title>${esc(st[1] || st[0])}, used ${st[4]}–${st[5]}</title></circle>`).join("");
    stLegend.hidden = false;
    stLegend.innerHTML = `<span class="bb-legend__item"><span class="t-stdot"></span><b>${fmt.num(used.length)}</b>&nbsp;weather stations used in ${blockLabel(showBlock)}</span>`;
  }
  mapState = { change, a, b, el, season, M };
}

function countyTip(f) {
  const { change, a, b, el, season, M } = mapState;
  const cb = blocksFor(f, el, season, M);
  return `<p class="bb-tip__title">${esc(T.counties[f])} County</p><p class="bb-tip__value">${ddeg(change[f])}</p>
    <p class="bb-tip__row">${blockLabel(a)}: <b>${deg(cb[a] / 10)}</b></p><p class="bb-tip__row">${blockLabel(b)}: <b>${deg(cb[b] / 10)}</b></p><p class="bb-tip__note">Click to chart this county</p>`;
}
mapEl.addEventListener("pointermove", (e) => {
  const g = e.target.closest("[data-fips]");
  if (!g || !mapState) return tip.hide();
  tip.show(countyTip(g.dataset.fips), e.clientX, e.clientY);
});
mapEl.addEventListener("pointerleave", () => tip.hide());
mapEl.addEventListener("click", (e) => {
  const g = e.target.closest("[data-fips]");
  if (!g) return;
  const f = g.dataset.fips;
  view.set({ place: view.get().place === f ? "" : f });
});

async function drawDetail(S, s) {
  const el = document.getElementById("detail");
  const where = placeName(s.place);
  const vals = values(S[s.el][s.season]);
  const base = meanOver(vals, 1901, 2000);
  const [ra, rb] = BLOCKS[RECENT];
  const tr = fit(vals, TREND_FROM);
  const roll = rolling(vals);
  el.innerHTML = `<h3 class="t-detail__title">${esc(where)}</h3>
    <p class="t-detail__spark" style="color:var(--chart-focus)">${sparkline(roll, { label: `10-year average, ${where}` })}</p>
    <dl class="bb-facts">
      <div><dt>1901–2000 average</dt><dd>${deg(base)}</dd></div>
      <div><dt>${ra}–${rb}</dt><dd>${deg(meanOver(vals, ra, rb))} <span class="t-muted">(${ddeg(meanOver(vals, ra, rb) - base)})</span></dd></div>
      <div><dt>Trend since ${TREND_FROM}</dt><dd>${fmt.change(tr.slope * 10, { digits: 2 })}°F a decade</dd></div>
    </dl>
    ${s.place ? `<p><a href="#chart">See ${esc(where)} year by year ↑</a></p>` : `<p class="t-muted">Click a county to chart it.</p>`}`;
}

// ---------- Stations chart (static) ----------
{
  const endYear = T.lastFull.year; // the current year's count is still filling in as late reports arrive
  const rows = YEARS.map((y, i) => ({ id: `s${y}`, year: y, n: T.stationsPerYear[i] })).filter((r) => r.year <= endYear);
  const at = (y) => T.stationsPerYear[y - FIRST];
  const peak = rows.reduce((m, r) => (r.n > m.n ? r : m));
  document.getElementById("stations-title").textContent = `NOAA had ${at(1900)} Texas stations to work with in 1900 and ${at(1950)} by 1950`;
  document.getElementById("stations-text").innerHTML = `The county numbers above come from weather stations, mostly volunteer cooperative observers reading a thermometer once a day, plus airports and National Weather Service offices. In ${FIRST} NOAA's analysis drew on ${at(FIRST)} Texas stations; by ${peak.year} there were ${fmt.num(peak.n)}, and in ${endYear} ${fmt.num(at(endYear))}. Stations in nearby states and Mexico also count toward border counties. Early county values in West Texas, where stations were far apart, are the least certain. Switch the map's <i>Weather stations</i> control to compare.`;
  mount("chart-stations", defineChart({
    marks: [barY(rows, { x: "year", y: "n", fill: "var(--chart-1)" })],
    scales: {
      x: { scale: scaleLinear().domain([FIRST - 1, endYear + 1]), axis: { ticks: { format: (v) => String(Math.round(v)), values: [1900, 1940, 1980, 2020] } } },
      y: { scale: scaleLinear, nice: true, grid: true, axis: { label: "Stations" } },
    },
    focus: "nearest",
    theme,
    tooltip: { use: tooltip, format: (p) => `${p.datum.year}: ${fmt.num(p.datum.n)} stations` },
  }), 220, "Number of Texas weather stations used by NOAA each year");
}

// ---------- Station map ----------
const ST = T.stations
  .map(([id, name, x, y, first, last, n, , runs, elev, lat, lon]) => ({ id, name: name || id, x, y, first, last, n, runs, elev, lat, lon }))
  .sort((p, q) => p.n - q.n); // longest records drawn last, on top
const stById = new Map(ST.map((st) => [st.id, st]));
const LEN = [[10, "10–24 years"], [25, "25–49"], [50, "50–74"], [75, "75–99"], [100, "100 or more"]];
const LEN_COLOR = [2, 3, 4, 6, 7].map((i) => `var(--chart-seq-${i})`);
const lenBin = (n) => Math.max(0, LEN.filter(([lo]) => n >= lo).length - 1);
const activeIn = (st, a, b) => { for (let i = 0; i < st.runs.length; i += 2) if (st.runs[i] <= b && st.runs[i + 1] >= a) return true; return false; };
const yearsIn = (st, a, b) => { let n = 0; for (let i = 0; i < st.runs.length; i += 2) n += Math.max(0, Math.min(b, st.runs[i + 1]) - Math.max(a, st.runs[i]) + 1); return n; };
const runText = (st, max = 3) => {
  const parts = [];
  for (let i = 0; i < st.runs.length; i += 2) parts.push(st.runs[i] === st.runs[i + 1] ? String(st.runs[i]) : `${st.runs[i]}–${st.runs[i + 1]}`);
  return parts.length > max ? `${parts.slice(0, max - 1).join(", ")} … ${parts.at(-1)} (${parts.length} spans)` : parts.join(", ");
};
const cdoLink = (id) => `https://www.ncei.noaa.gov/cdo-web/datasets/GHCND/stations/GHCND:${id}/detail`;

document.getElementById("st-legend-len").innerHTML = LEN.map(([, label], i) => `<li class="bb-legend__item"><span class="bb-legend__swatch bb-legend__swatch--dot" style="--bb-swatch:${LEN_COLOR[i]}"></span>${label}</li>`).join("");
const stYears = yearRange(document.getElementById("st-years"), { min: FIRST, max: LAST, from: view.get().sfrom, to: view.get().sto, label: "Reported in any year", onChange: ([sfrom, sto]) => view.set({ sfrom, sto }) });
const segMin = segmented(document.getElementById("st-min"), { value: String(view.get().smin), onChange: (v) => view.set({ smin: +v }) });
const stSearch = document.getElementById("st-search");
const ST_OPTIONS = [...ST].sort((p, q) => p.name.localeCompare(q.name))
  .map((st) => ({ value: st.id, label: st.name, search: st.id, hint: `${st.n} yrs · ${st.first}–${st.last}` }));
// Suggest only stations that pass the current filters, so a pick always lands on a visible dot.
combobox(stSearch, { options: () => { const ok = new Set(shownStations.map((st) => st.id)); return ST_OPTIONS.filter((o) => ok.has(o.value)); }, onPick: (sid) => view.set({ sid }), empty: "No station by that name matches the filters" });

const stMapEl = document.getElementById("stmap");
stMapEl.innerHTML = `<svg viewBox="${BM.viewBox}" role="img" aria-labelledby="stmap-title" class="t-svg">
  <g class="t-counties t-counties--plain">${Object.values(BM.counties).map((c) => `<path d="${c.d}"/>`).join("")}</g>
  <path class="t-outline" d="${BM.outline}"/>
  <g class="t-roads"><path class="t-road-case" d="${BM.roads.us}"/><path class="t-road-case t-road-case--i" d="${BM.roads.i}"/><path class="t-road" d="${BM.roads.us}"/><path class="t-road t-road--i" d="${BM.roads.i}"/></g>
  <g class="t-stdots" id="stdots"></g>
  <circle class="t-stsel" id="stsel" r="9" cx="-99" cy="-99"/>
  <g class="t-cities t-cities--over">${BM.cities.filter((c) => LABEL_CITIES.has(c[0])).map(([n, x, y]) => `<text x="${x + 5}" y="${y - 4}"${MAJOR_CITIES.has(n) ? "" : ' class="t-minor"'}>${esc(n)}</text>`).join("")}</g>
</svg>`;
const stTip = floatingTip();
let shownStations = [];

function stationTip(st) {
  return `<p class="bb-tip__title">${esc(st.name)}</p><p class="bb-tip__value">${fmt.num(st.n)} years</p>
    <p class="bb-tip__row">${esc(runText(st))}</p><p class="bb-tip__note">${st.id}${st.elev != null ? ` · ${fmt.num(st.elev)} ft` : ""}</p>`;
}
stMapEl.addEventListener("pointermove", (e) => {
  const c = e.target.closest("[data-sid]");
  if (!c) return stTip.hide();
  stTip.show(stationTip(stById.get(c.dataset.sid)), e.clientX, e.clientY);
});
stMapEl.addEventListener("pointerleave", () => stTip.hide());
stMapEl.addEventListener("click", (e) => {
  const c = e.target.closest("[data-sid]");
  view.set({ sid: c && view.get().sid !== c.dataset.sid ? c.dataset.sid : "" });
});
document.querySelector("#st-table tbody").addEventListener("click", (e) => {
  const tr = e.target.closest("tr[data-sid]");
  if (tr && !e.target.closest("a")) view.set({ sid: tr.dataset.sid });
});
document.getElementById("st-csv").addEventListener("click", () => {
  downloadCSV(shownStations.map((st) => ({ ghcn_id: st.id, name: st.name, latitude: st.lat, longitude: st.lon, elevation_ft: st.elev, first_year: st.first, last_year: st.last, years_with_records: st.n, years_used: runText(st, 99) })), "texas-nclimdiv-stations.csv");
});

function miniTimeline(st) {
  const W = 120, x = (y) => ((y - FIRST) / (LAST + 1 - FIRST)) * W;
  let bars = "";
  for (let i = 0; i < st.runs.length; i += 2) bars += `<rect x="${x(st.runs[i]).toFixed(1)}" y="1" width="${Math.max(1, x(st.runs[i + 1] + 1) - x(st.runs[i])).toFixed(1)}" height="8"/>`;
  return `<svg class="t-mini" viewBox="0 0 ${W} 10" role="img" aria-label="${esc(runText(st, 99))}"><title>${esc(runText(st, 99))}</title><rect class="t-timeline__track" x="0" y="1" width="${W}" height="8"/>${bars}</svg>`;
}

function timeline(st) {
  const W = 260, H = 30, x = (y) => ((y - FIRST) / (LAST + 1 - FIRST)) * W;
  let bars = "";
  for (let i = 0; i < st.runs.length; i += 2) bars += `<rect x="${x(st.runs[i]).toFixed(1)}" y="4" width="${Math.max(1.5, x(st.runs[i + 1] + 1) - x(st.runs[i])).toFixed(1)}" height="12"/>`;
  const ticks = [1900, 1950, 2000].map((y) => `<line x1="${x(y)}" x2="${x(y)}" y1="2" y2="18"/><text x="${x(y)}" y="29" text-anchor="middle">${y}</text>`).join("");
  return `<svg class="t-timeline" viewBox="0 0 ${W} ${H}" role="img" aria-label="Years ${esc(st.name)} was used: ${esc(runText(st, 99))}"><rect class="t-timeline__track" x="0" y="4" width="${W}" height="12"/>${ticks}${bars}</svg>`;
}

function drawStations(s) {
  stYears.set([s.sfrom, s.sto]); segMin.set(String(s.smin));
  const a = Math.min(s.sfrom, s.sto), b = Math.max(s.sfrom, s.sto);
  const all = a === FIRST && b === LAST;
  shownStations = ST.filter((st) => st.n >= s.smin && activeIn(st, a, b));
  document.getElementById("stdots").innerHTML = shownStations.map((st) => `<circle data-sid="${st.id}" cx="${st.x}" cy="${st.y}" r="4.5" style="fill:${LEN_COLOR[lenBin(st.n)]}"/>`).join("");
  const range = a === b ? `in ${a}` : `between ${a} and ${b}`;
  const minText = s.smin ? ` with at least ${s.smin} years of records` : "";
  document.getElementById("stmap-title").textContent = shownStations.length
    ? (all && !s.smin ? `All ${ST.length} weather stations NOAA has used in Texas since ${FIRST}` : `${fmt.num(shownStations.length)} of ${ST.length} stations${all ? "" : ` reported ${range}`}${minText}`)
    : `No stations reported ${range}${minText}`;
  const still = shownStations.filter((st) => st.last >= LAST - 1).length;
  document.getElementById("stmap-note").textContent = `Each dot is a weather station whose daily highs and lows went into NOAA's Texas temperatures, colored by how many years it was used. ${fmt.num(still)} of these were still in use in ${LAST - 1} or ${LAST}.`;

  const sel = s.sid && stById.get(s.sid);
  const ring = document.getElementById("stsel");
  ring.setAttribute("cx", sel ? sel.x : -99); ring.setAttribute("cy", sel ? sel.y : -99);
  if (document.activeElement !== stSearch) stSearch.value = sel ? sel.name : "";
  const det = document.getElementById("st-detail");
  if (!sel) {
    const longest = shownStations.slice(-3).reverse();
    det.innerHTML = longest.length ? `<p class="t-muted">Longest records shown: ${longest.map((st) => `<a href="#" data-pick="${st.id}">${esc(st.name)}</a> (${st.n} years)`).join(", ")}. Click a dot for its record.</p>` : "";
  } else {
    det.innerHTML = `<h3 class="t-detail__title">${esc(sel.name)}</h3>
      ${timeline(sel)}
      <dl class="bb-facts">
        <div><dt>Years with records</dt><dd>${fmt.num(sel.n)} <span class="t-muted">(${sel.first}–${sel.last})</span></dd></div>
        <div><dt>Years used</dt><dd>${esc(runText(sel, 6))}</dd></div>
        ${a !== FIRST || b !== LAST ? `<div><dt>${a}–${b}</dt><dd>${fmt.num(yearsIn(sel, a, b))} of ${b - a + 1} years</dd></div>` : ""}
        <div><dt>Location</dt><dd>${sel.lat.toFixed(3)}, ${sel.lon.toFixed(3)}${sel.elev != null ? ` · ${fmt.num(sel.elev)} ft` : ""}</dd></div>
      </dl>
      <p><a href="${cdoLink(sel.id)}" target="_blank" rel="noopener">${sel.id} at NOAA Climate Data Online ↗</a></p>`;
  }

  const rows = [...shownStations].sort((p, q) => q.n - p.n || p.name.localeCompare(q.name));
  document.getElementById("st-caption").textContent = `Stations shown, longest record first`;
  document.querySelector("#st-table tbody").innerHTML = rows.map((st) => `<tr data-sid="${st.id}"${st.id === s.sid ? ' class="is-selected" aria-selected="true"' : ""}>
    <td><span class="t-swatch" style="background:${LEN_COLOR[lenBin(st.n)]}"></span>${esc(st.name)}</td>
    <td><a href="${cdoLink(st.id)}" target="_blank" rel="noopener" class="t-mono">${st.id}</a></td>
    <td class="bb-num">${st.n}</td><td>${st.first}–${st.last}</td><td>${miniTimeline(st)}</td>
    <td class="bb-num">${st.elev == null ? "–" : fmt.num(st.elev)}</td></tr>`).join("");
}
document.getElementById("st-detail").addEventListener("click", (e) => {
  const a = e.target.closest("[data-pick]");
  if (a) { e.preventDefault(); view.set({ sid: a.dataset.pick }); }
});
document.getElementById("stmap-intro").innerHTML = `Here is every one of those stations. Filter by when a station reported and by how long its record is; click one for its years and a link to its daily data at NOAA. Many of the longest records come from small towns: cooperative observers who kept the same thermometer for generations.`;

// ---------- Map intro (static text) ----------
{
  document.getElementById("map-intro").textContent = `Pick two periods to see which counties warmed and by how much. The temperature and months chosen above apply here too. Click a county to chart it.`;
}

// ---------- Render ----------
let token = 0, lastKey = "";
async function render({ force = false } = {}) {
  const s = view.get();
  drawStations(s);
  // Station filters don't touch the charts above; skip redrawing them.
  const key = JSON.stringify([s.place, s.el, s.season, s.a, s.b, s.st]);
  if (key === lastKey && !force) return;
  lastKey = key;
  if (!PERIOD_MONTHS[s.season]) s.season = "year";
  segEl.set(s.el); segSeason.set(s.season); segSt.set(s.st);
  monthSel.value = isMonth(s.season) ? s.season : "";
  monthSel.classList.toggle("is-on", isMonth(s.season));
  selA.value = String(s.a); selB.value = String(s.b);
  if (s.place && !T.counties[s.place]) s.place = "";
  placeInput.value = s.place ? `${T.counties[s.place]} County` : "";
  placeClear.hidden = !s.place;
  document.getElementById("sel").setAttribute("d", s.place ? BM.counties[s.place].d : "");
  const my = ++token;
  let S, M = null;
  try { [S, M] = await Promise.all([seriesFor(s.place), isMonth(s.season) ? loadMonths() : null]); } catch (e) {
    document.getElementById("main-title").textContent = `Couldn't load ${placeName(s.place)} (${e.message})`;
    return;
  }
  if (my !== token) return;
  drawMap(s, M);
  drawMain(S, s);
  drawNights(S, s);
  drawDetail(S, s);
}
view.subscribe(() => render());
render();
let lastNarrow = narrow();
addEventListener("resize", () => { if (narrow() !== lastNarrow) { lastNarrow = narrow(); render({ force: true }); } });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => requestAnimationFrame(() => render({ force: true }))); // after the new theme's CSS variables apply
footnotes();
printReady();

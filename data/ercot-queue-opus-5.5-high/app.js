// ERCOT interconnection queue report. Reads window.QUEUE (data.js) and window.BASEMAP (basemap.js).
import { barX, barY, colorLegend, defineChart, lineY, mountChart, stack } from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { categorical, focus, theme } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-charts.js";
import { endLabels, figureTools } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-marks.js";
import { bars, copyLink, dataTable, downloadCSV, floatingTip, fmt, footnotes, printReady, segmented, sparkline, urlState, yearRange } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-report.js";

const Q = window.QUEUE, BM = window.BASEMAP;
const P = Q.projects, S = Q.summary, LL = Q.largeLoads;
const FIG = Object.fromEntries(LL.figures.map((f) => [f.id, f]));

// Colors follow the type everywhere: Battery chart-1, Gas chart-2 (paintbrush, also the story color), Wind chart-3, Solar chart-4.
const TYPES = ["Battery", "Gas", "Wind", "Solar", "Other"];
const TYPE_COLOR = categorical(TYPES, { other: "Other" });
const colorOf = Object.fromEntries(TYPES.map((t, i) => [t, TYPE_COLOR.range[i]]));
const STAGES = ["In study", "Signed agreement", "Funded", "Energized"];
const STAGE_COLOR = ["var(--chart-seq-2)", "var(--chart-seq-4)", "var(--chart-seq-6)", "var(--chart-seq-7)"];
const YMIN = 2025, YMAX = 2033;

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const gw = (mw, d = 1) => fmt.num(mw / 1000, { digits: d }) + " GW";
const mwFmt = (mw) => (Math.abs(mw) >= 1000 ? gw(mw) : fmt.num(mw) + " MW");
const sum = (rows, f = (p) => p.mw) => rows.reduce((s, p) => s + f(p), 0);
const year = (p) => (p.cod ? +p.cod.slice(0, 4) : null);
const trendTotal = (t) => TYPES.reduce((s, k) => s + t[k], 0);
const T = Q.trends, tLast = T[T.length - 1];
const tAt = (m) => T.find((t) => t.month === m);

// ---------- Header, stats, takeaways ----------
document.getElementById("asof").textContent = fmt.date(S.asOf);
document.getElementById("asof").dateTime = S.asOf;
document.getElementById("published").textContent = fmt.date(Q.report.published);
document.getElementById("published").dateTime = Q.report.published;
document.getElementById("gis-meta").textContent = `${Q.report.file.replace(/_/g, " ")}, published ${fmt.date(Q.report.published)}, and one report per year back to Dec 2018 for the history.`;
for (const el of document.querySelectorAll("[data-page]")) el.textContent = FIG[el.dataset.page]?.page ?? "";

const total = S.mwUnderStudy, peak = FIG.peak.mw;
const gas23 = tAt("2023-11").Gas, gasNow = S.byType.Gas;
const solarFunded = sum(P.filter((p) => p.type === "Solar" && p.stage >= 2));
const solarEnerg = sum(P.filter((p) => p.type === "Solar" && p.stage >= 3));
const gasTrend = T.filter((t) => t.month >= "2023-11").map((t) => t.Gas);

document.getElementById("stats").innerHTML = `
  <div class="bb-stat">
    <p class="bb-stat__label">In the queue</p>
    <p class="bb-stat__value">${fmt.num(total / 1000)}<span class="bb-stat__unit">GW</span></p>
    <p class="bb-stat__compare"><b>${fmt.num(total / peak, { digits: 1 })}×</b> the ${gw(peak)} record peak</p>
  </div>
  <div class="bb-stat">
    <p class="bb-stat__label">Signed agreements</p>
    <p class="bb-stat__value">${fmt.num(S.mwIA / 1000)}<span class="bb-stat__unit">GW</span></p>
    <span class="bb-stat__meter" style="--v:${S.mwIA / total}" aria-hidden="true"></span>
    <p class="bb-stat__compare"><b>${fmt.pct(S.mwIA / total, { digits: 0 })}</b> of the queue</p>
  </div>
  <div class="bb-stat is-focus">
    <p class="bb-stat__label">Gas</p>
    <p class="bb-stat__value">${fmt.num(gasNow / 1000)}<span class="bb-stat__unit">GW</span></p>
    <span class="bb-stat__delta"><span aria-hidden="true">▲</span><span class="bb-sr-only">Up </span>${fmt.num(gasNow / gas23, { digits: 1 })}× since Nov 2023</span>
    <span class="bb-stat__spark" style="color:var(--chart-focus)">${sparkline(gasTrend, { label: "Gas in the queue each month, Nov 2023 to Nov 2026, rising from 15 to 94 GW" })}</span>
  </div>
  <div class="bb-stat">
    <p class="bb-stat__label">Large load requests</p>
    <p class="bb-stat__value">${fmt.num(FIG.requests.mw / 1000)}<span class="bb-stat__unit">GW</span></p>
    <p class="bb-stat__compare">June 2026, <b>about 90%</b> data centers</p>
  </div>`;

const topCounty = Object.entries(P.reduce((m, p) => ((m[p.county] = (m[p.county] || 0) + p.mw), m), {})).sort((a, b) => b[1] - a[1])[0];
document.getElementById("takeaways").innerHTML = [
  `ERCOT is tracking ${fmt.num(S.requests)} requests for ${gw(total, 0)} of new generation: ${gw(S.byType.Battery, 0)} of batteries, ${gw(S.byType.Solar, 0)} of solar, ${gw(S.byType.Gas, 0)} of gas and ${gw(S.byType.Wind, 0)} of wind.`,
  `Gas grew from ${gw(gas23, 0)} in Nov 2023 to ${gw(gasNow, 0)}, the fastest growth of any type. Batteries peaked a year ago at ${gw(tAt("2025-11").Battery, 0)}.`,
  `Only ${gw(S.mwIA, 0)} has a signed interconnection agreement. Solar is furthest along: ${gw(solarFunded, 0)} is funded and ${gw(solarEnerg)} is built and testing.`,
  `Large loads, mostly data centers, asked for ${gw(FIG.requests.mw, 0)}. ERCOT's audit, filed today, qualified ${gw(FIG["bz-qualified"].mw, 0)} of them for its first batch study.`,
].map((t) => `<li>${t}</li>`).join("");

const listed = sum(P);
document.getElementById("listed-note").textContent = `The ${fmt.num(P.length)} listed projects add up to ${gw(listed, 0)}; ${topCounty[0]} County has the most, ${gw(topCounty[1])}.`;
document.getElementById("unlisted").textContent = `${fmt.num(S.requests - P.length)} requests (${gw(total - listed, 0)})`;
document.getElementById("cancel-note").textContent = `${S.cancelledMonth} projects were cancelled in November alone, and the queue has shrunk by ${fmt.num(Math.max(...T.map((t) => t.projects)) - tLast.projects)} requests since its 2025 high even as capacity kept rising.`;

// ---------- Filters ----------
const COUNTIES = Object.values(BM.counties).map((c) => c.name).sort();
document.getElementById("counties").innerHTML = COUNTIES.map((c) => `<option value="${c}">`).join("");
const fipsByName = Object.fromEntries(Object.entries(BM.counties).map(([f, c]) => [c.name.toLowerCase(), f]));

const view = urlState({ type: "all", stage: 0, from: YMIN, to: YMAX, county: "", dc: true });
const segType = segmented(document.getElementById("type"), { value: view.get().type, onChange: (type) => view.set({ type }) });
const segStage = segmented(document.getElementById("stage"), { value: String(view.get().stage), onChange: (v) => view.set({ stage: +v }) });
const range = yearRange(document.getElementById("years"), { min: YMIN, max: YMAX, from: view.get().from, to: view.get().to, label: "Projected online", onChange: ([from, to]) => view.set({ from, to }) });
const countyInput = document.getElementById("county");
countyInput.addEventListener("change", () => {
  const v = countyInput.value.trim().toLowerCase().replace(/ county$/, "");
  view.set({ county: fipsByName[v] ? BM.counties[fipsByName[v]].name : "" });
});
document.getElementById("dc-toggle").addEventListener("change", (e) => view.set({ dc: e.target.checked }));
copyLink(document.getElementById("share"));

function matches(p, s, { county = true } = {}) {
  if (s.type !== "all" && p.type !== s.type) return false;
  if (p.stage < s.stage) return false;
  const y = year(p);
  if (y != null && (y < s.from || y > s.to) && !(y < YMIN && s.from === YMIN)) return false;
  if (county && s.county && p.county.toLowerCase() !== s.county.toLowerCase()) return false;
  return true;
}
const typeWord = (s) => (s.type === "all" ? "generation" : s.type === "Other" ? "other generation" : s.type.toLowerCase());
const stageWord = (s) => ["in the queue", "with a signed agreement", "funded", "energized"][s.stage];

// ---------- Map ----------
const CUTS = [100, 300, 600, 1200, 2500, 5000];
const binOf = (mw) => (mw <= 0 ? 0 : 1 + CUTS.filter((c) => mw >= c).length);
document.getElementById("ramp").innerHTML = [1, 2, 3, 4, 5, 6, 7].map((i) => `<i style="background:var(--chart-seq-${i})"></i>`).join("");
document.getElementById("ramp-labels").innerHTML = ["<100", "100", "300", "600", "1.2K", "2.5K", "5K+"].map((t) => `<span>${t}</span>`).join("");

const DC = {};
for (const f of LL.figures.filter((f) => f.group === "county-base" || f.group === "county-all")) {
  const fips = fipsByName[f.county.toLowerCase()];
  DC[fips] ??= { name: f.county, base: null, all: null };
  DC[fips][f.group === "county-base" ? "base" : "all"] = f.mw;
}
const DC_LEFT = new Set(["Dallas", "Ellis", "Harris", "Haskell"]); // labels that would sit on a city label
const MAJOR_CITIES = new Set(["Houston", "San Antonio", "Austin", "El Paso", "Lubbock", "Amarillo", "Corpus Christi", "Midland"]); // still labeled on phones
const LABEL_CITIES = new Set(["Houston", "San Antonio", "Dallas", "Austin", "Fort Worth", "El Paso", "Corpus Christi", "Lubbock", "Amarillo", "Midland", "Laredo", "Brownsville", "Abilene", "Waco", "Odessa", "Wichita Falls", "Tyler", "Beaumont", "San Angelo"]);
const [, , VW, VH] = BM.viewBox.split(" ").map(Number);
const mapEl = document.getElementById("map");
mapEl.innerHTML = `<svg viewBox="${BM.viewBox}" role="img" aria-labelledby="map-title" class="q-svg">
  <g class="q-counties">${Object.entries(BM.counties).map(([f, c]) => `<path data-fips="${f}" d="${c.d}"/>`).join("")}</g>
  <path class="q-outline" d="${BM.outline}"/>
  <g class="q-roads"><path class="q-road-case" d="${BM.roads.us}"/><path class="q-road-case q-road-case--i" d="${BM.roads.i}"/><path class="q-road" d="${BM.roads.us}"/><path class="q-road q-road--i" d="${BM.roads.i}"/></g>
  <path class="q-selected" id="sel" d=""/>
  <g class="q-cities">${BM.cities.filter((c) => c[3] >= 150000 || LABEL_CITIES.has(c[0])).map(([n, x, y, pop]) => `<circle cx="${x}" cy="${y}" r="${pop > 1e6 ? 3.5 : 2.5}"/>${LABEL_CITIES.has(n) ? `<text x="${x + 5}" y="${y - 4}"${MAJOR_CITIES.has(n) ? "" : ' class="q-minor"'}>${esc(n)}</text>` : ""}`).join("")}</g>
  <g class="q-dc" id="dc">${Object.entries(DC).map(([f, d]) => { const c = BM.counties[f]; const v = Math.max(d.base || 0, d.all || 0); const left = DC_LEFT.has(d.name); return `<g data-fips="${f}" transform="translate(${c.x},${c.y})"><rect x="-6" y="-6" width="12" height="12" transform="rotate(45)"/><text x="${left ? -14 : 14}" y="5" text-anchor="${left ? "end" : "start"}">${esc(d.name)} ${gw(v)}</text></g>`; }).join("")}</g>
</svg>`;
const countyPaths = new Map([...mapEl.querySelectorAll(".q-counties path")].map((el) => [el.dataset.fips, el]));
const tip = floatingTip();
let byCounty = {};

function countyTip(fips) {
  const c = BM.counties[fips], rows = byCounty[fips] || {};
  const tot = TYPES.reduce((s, t) => s + (rows[t] || 0), 0);
  const d = DC[fips];
  return `<p class="bb-tip__title">${esc(c.name)} County</p><p class="bb-tip__value">${mwFmt(tot)}</p>` +
    TYPES.filter((t) => rows[t]).map((t) => `<p class="bb-tip__row"><span class="bb-legend__swatch" style="background:${colorOf[t]}"></span>${t} <b>${mwFmt(rows[t])}</b></p>`).join("") +
    (d ? `<p class="bb-tip__note">Large loads in Batch Zero (Sep 2026): ${d.all ? `${mwFmt(d.all)} base and studied` : ""}${d.all && d.base ? "; " : ""}${d.base ? `${mwFmt(d.base)} base` : ""}</p>` : "");
}
mapEl.addEventListener("pointermove", (e) => {
  const g = e.target.closest("[data-fips]");
  if (!g) return tip.hide();
  tip.show(countyTip(g.dataset.fips), e.clientX, e.clientY);
});
mapEl.addEventListener("pointerleave", () => tip.hide());
mapEl.addEventListener("click", (e) => {
  const g = e.target.closest("[data-fips]");
  if (!g) return;
  const name = BM.counties[g.dataset.fips].name;
  view.set({ county: view.get().county === name ? "" : name });
});

// ---------- Charts ----------
function mount(id, definition, height, ariaLabel) {
  const el = document.getElementById(id);
  el.textContent = "";
  mountChart(el, { definition, height, ariaLabel, idPrefix: id });
}
function replaceTable(fig, html) {
  fig.querySelector(".bb-chart__table")?.remove();
  fig.insertAdjacentHTML("beforeend", html);
}

function drawCod(rows, s) {
  const years = []; for (let y = YMIN; y <= YMAX; y++) years.push(String(y));
  const agg = {};
  for (const p of rows) {
    const y = Math.max(YMIN, year(p) ?? YMIN);
    const k = `${y}|${p.type}`;
    agg[k] = (agg[k] || 0) + p.mw;
  }
  // every year and type, in order, so the band scale and stack keep a fixed order
  const data = years.flatMap((y) => TYPES.map((type) => ({ id: `${y}|${type}`, year: y, type, gw: Math.max(0, agg[`${y}|${type}`] || 0) / 1000 })));
  const types = TYPES.filter((t) => data.some((d) => d.type === t && d.gw > 0));
  const perYear = years.map((y) => [y, sum(data.filter((d) => d.year === y), (d) => d.gw)]);
  const all = sum(perYear, (r) => r[1]);
  let acc = 0;
  const half = perYear.find(([, v]) => (acc += v) >= all / 2)?.[0];
  const peakYear = [...perYear].sort((a, b) => b[1] - a[1])[0];
  document.getElementById("cod-title").textContent = !rows.length ? "No projects match these filters"
    : half === peakYear[0] ? `Developers say half of it will be online by the end of ${half}, the biggest year`
    : `Developers say half of it will be online by the end of ${half}; ${peakYear[0]} is the biggest year`;
  document.getElementById("cod-note").textContent = `Capacity ${stageWord(s)} by projected online year, GW${s.county ? `, ${s.county} County` : ""}. ${mwFmt(sum(rows.filter((p) => p.cod && p.cod < S.asOf)))} has a projected date that has already passed.`;
  mount("chart-cod", defineChart({
    marks: [barY(data, { x: "year", y: "gw", color: "type", layout: stack({ order: TYPES }), stroke: "var(--surface-raised)", strokeWidth: 1, radius: { end: 2 } })],
    scales: {
      x: { scale: () => scaleBand().domain(years).padding(0.25) },
      y: { scale: scaleLinear, nice: true, grid: true, axis: { label: "GW" } },
    },
    color: { ...categorical(TYPES, { other: "Other" }), legend: colorLegend({ placement: "bottom" }) },
    focus: "group-x",
    theme,
    tooltip: { use: tooltip, format: (p) => `${p.datum.year}, ${p.datum.type}: ${fmt.num(p.datum.gw, { digits: 1 })} GW` },
  }), 300, "Capacity by projected online year and type");
  const table = years.map((y) => ({ year: y, ...Object.fromEntries(types.map((t) => [t, data.find((d) => d.year === y && d.type === t)?.gw ?? 0])) }));
  replaceTable(document.getElementById("fig-cod"), dataTable(table, [{ key: "year", label: "Year" }, ...types.map((t) => ({ key: t, label: `${t}, GW`, numeric: true, format: (v) => fmt.num(v, { digits: 1 }) }))], { caption: "Capacity by projected online year" }));
  codRows.splice(0, codRows.length, ...table);
}
const codRows = [];

// ---------- Render ----------
let shown = [], limit = 60;
const tbody = document.querySelector("#table tbody");
function render(s) {
  segType.set(s.type); segStage.set(String(s.stage)); range.set([s.from, s.to]);
  countyInput.value = s.county; document.getElementById("dc-toggle").checked = s.dc;

  // map: everything but the county filter
  const mapRows = P.filter((p) => matches(p, s, { county: false }));
  byCounty = {};
  for (const p of mapRows) {
    if (!p.fips) continue;
    byCounty[p.fips] ??= {};
    byCounty[p.fips][p.type] = (byCounty[p.fips][p.type] || 0) + p.mw;
  }
  let nonzero = 0;
  for (const [f, el] of countyPaths) {
    const v = Object.values(byCounty[f] || {}).reduce((a, b) => a + b, 0);
    const b = binOf(v); if (b) nonzero++;
    el.style.fill = b ? `var(--chart-seq-${b})` : "";
  }
  const selFips = s.county ? fipsByName[s.county.toLowerCase()] : null;
  document.getElementById("sel").setAttribute("d", selFips ? BM.counties[selFips].d : "");
  document.getElementById("dc").style.display = s.dc ? "" : "none";
  const mapTotal = sum(mapRows);
  const topC = Object.entries(byCounty).map(([f, r]) => [BM.counties[f].name, Object.values(r).reduce((a, b) => a + b, 0)]).sort((a, b) => b[1] - a[1]);
  document.getElementById("map-title").textContent = mapRows.length
    ? `${gw(mapTotal, 0)} of ${typeWord(s)} ${stageWord(s)}, in ${nonzero} counties; ${topC[0][0]} has the most`
    : `No ${typeWord(s)} projects match these filters`;
  document.getElementById("map-note").textContent = `Capacity per county, MW, projected online ${s.from === s.to ? s.from : `${s.from}–${s.to}`}. ${mapRows.length.toLocaleString()} projects. Hover or tap a county for its mix; click to list its projects.`;

  // county-filtered rows
  const rows = P.filter((p) => matches(p, s));
  shown = [...rows].sort((a, b) => b.mw - a.mw);

  // side panel
  const det = document.getElementById("detail");
  const byType = TYPES.map((t) => ({ t, mw: sum(rows.filter((p) => p.type === t)) })).filter((r) => r.mw > 0);
  const dc = selFips && DC[selFips];
  det.innerHTML = `<h4 class="q-detail__title">${s.county ? `${esc(s.county)} County` : "Statewide"}</h4>
    <dl class="bb-facts">
      <div><dt>Capacity</dt><dd>${mwFmt(sum(rows))}</dd><dd class="bb-facts__note">${rows.length.toLocaleString()} project${rows.length === 1 ? "" : "s"}, ${stageWord(s)}</dd></div>
      ${byType.map((r) => `<div><dt><span class="bb-legend__swatch" style="background:${colorOf[r.t]}"></span> ${r.t}</dt><dd>${mwFmt(r.mw)}</dd></div>`).join("")}
      ${dc ? `<div><dt><span class="bb-legend__swatch bb-legend__swatch--diamond" style="--bb-swatch:var(--chart-focus)"></span> Large loads</dt><dd>${mwFmt(Math.max(dc.base || 0, dc.all || 0))}</dd><dd class="bb-facts__note">${dc.all ? "Base and studied" : "Base load"} in Batch Zero, Sep 2026</dd></div>` : ""}
    </dl>
    ${s.county ? `<button class="bb-btn bb-btn--quiet bb-btn--sm" type="button" id="clear">Show all counties</button>` : ""}`;
  document.getElementById("clear")?.addEventListener("click", () => view.set({ county: "" }));

  const notice = document.getElementById("notice");
  notice.hidden = !s.county;
  notice.innerHTML = s.county ? `Chart and table show ${esc(s.county)} County only. The map still shows every county.` : "";

  drawCod(rows, s);

  // table
  document.getElementById("caption").textContent = `${shown.length.toLocaleString()} projects${s.county ? ` in ${s.county} County` : ""}, largest first`;
  limit = 60;
  drawTable();
}
function drawTable() {
  const maxMW = Math.max(1, ...shown.map((p) => p.mw));
  tbody.innerHTML = shown.slice(0, limit).map((p) => `<tr>
    <th scope="row">${esc(p.name)}<span class="q-inr">${esc(p.inr)}</span></th>
    <td data-label="County">${esc(p.county)}</td>
    <td data-label="Type"><span class="q-type"><span class="bb-legend__swatch" style="background:${colorOf[p.type]}"></span>${p.type} <span class="q-tech" title="ERCOT fuel/technology code">${esc(p.fuel)}/${esc(p.tech)}</span></span></td>
    <td data-label="Stage">${STAGES[p.stage]}</td>
    <td class="bb-num" data-label="Capacity MW"><span class="bb-cellbar" style="--v:${Math.max(0, p.mw) / maxMW}">${fmt.num(p.mw, { digits: p.mw % 1 && p.mw < 100 ? 1 : 0 })}</span></td>
    <td class="bb-num" data-label="Online">${p.cod ? fmt.month(p.cod) : "–"}</td>
    <td data-label="Developer">${esc(p.entity)}</td>
  </tr>`).join("") || `<tr><td colspan="7">No projects match these filters.</td></tr>`;
  const more = document.getElementById("more");
  more.hidden = shown.length <= limit;
  more.textContent = `Show all ${shown.length.toLocaleString()}`;
}
document.getElementById("more").addEventListener("click", () => { limit = Infinity; drawTable(); });
document.getElementById("csv").addEventListener("click", () => {
  const s = view.get();
  downloadCSV(shown.map((p) => ({ inr: p.inr, project: p.name, county: p.county, cdr_zone: p.zone, type: p.type, fuel: p.fuel, technology: p.tech, stage: STAGES[p.stage], mw: p.mw, projected_cod: p.cod ?? "", ia_signed: p.ia ?? "", interconnecting_entity: p.entity })),
    `ercot-queue-${s.type}-${s.county || "texas"}-${s.from}-${s.to}.csv`.replace(/\s+/g, "-").toLowerCase());
});
figureTools(document.getElementById("fig-cod"), { name: "ercot-queue-by-online-year", rows: codRows });

view.subscribe(render);
render(view.get());

// ---------- Stage chart (static) ----------
{
  const data = [];
  for (const t of TYPES) for (let k = 0; k < 4; k++) {
    const mw = sum(P.filter((p) => p.type === t && p.stage === k));
    data.push({ id: `${t}-${k}`, type: t, stage: STAGES[k], gw: Math.max(0, mw) / 1000 });
  }
  const order = TYPES.filter((t) => t !== "Other").sort((a, b) => sum(data.filter((d) => d.type === b), (d) => d.gw) - sum(data.filter((d) => d.type === a), (d) => d.gw)).concat("Other");
  mount("chart-stage", defineChart({
    marks: [barX(data, { x: "gw", y: "type", color: "stage", layout: stack({ order: STAGES }), stroke: "var(--surface-raised)", strokeWidth: 1, radius: { end: 2 } })],
    scales: {
      x: { scale: scaleLinear, nice: true, grid: true, axis: { label: "GW" } },
      y: { scale: () => scaleBand().domain(order).padding(0.3) },
    },
    color: { domain: STAGES, range: STAGE_COLOR, legend: colorLegend({ placement: "bottom" }) },
    margin: { left: 64 },
    theme,
    tooltip: { use: tooltip, format: (p) => `${p.datum.type}, ${p.datum.stage.toLowerCase()}: ${fmt.num(p.datum.gw, { digits: 1 })} GW` },
  }), 280, "Queue capacity by type and stage reached");
  const table = order.map((t) => ({ type: t, ...Object.fromEntries(STAGES.map((st) => [st, data.find((d) => d.type === t && d.stage === st).gw])) }));
  const fig = document.getElementById("fig-stage");
  fig.insertAdjacentHTML("beforeend", dataTable(table, [{ key: "type", label: "Type" }, ...STAGES.map((st) => ({ key: st, label: `${st}, GW`, numeric: true, format: (v) => fmt.num(v, { digits: 1 }) }))], { caption: "Capacity by stage" }));
  figureTools(fig, { name: "ercot-queue-by-stage", rows: table });

  const share = (t, k) => sum(P.filter((p) => p.type === t && p.stage >= k)) / sum(P.filter((p) => p.type === t));
  const median = (t) => { const v = P.filter((p) => p.type === t).map((p) => p.mw).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
  document.getElementById("stage-text").innerHTML = `Most of the queue is still paperwork. ${fmt.pct(share("Solar", 1), { digits: 0 })} of solar and ${fmt.pct(share("Wind", 1), { digits: 0 })} of wind capacity has a signed interconnection agreement, against ${fmt.pct(share("Battery", 1), { digits: 0 })} of batteries and ${fmt.pct(share("Gas", 1), { digits: 0 })} of gas. Gas plants are also much bigger: the median gas project is ${fmt.num(median("Gas"))} MW, against ${fmt.num(median("Solar"))} MW for solar and ${fmt.num(median("Battery"))} MW for batteries.`;
}

// ---------- Trend chart (static) ----------
{
  const rows = T.flatMap((t) => TYPES.map((k) => ({ id: `${t.month}-${k}`, x: +t.month.slice(0, 4) + (+t.month.slice(5) - 1) / 12, month: t.month, type: k, gw: t[k] / 1000 })));
  mount("chart-trend", defineChart({
    marks: [
      lineY(rows, { x: "x", y: "gw", z: "type", strokeWidth: 2 }),
      ...endLabels(rows, { x: "x", y: "gw", z: "type", focus: "Gas", gap: 9, format: (r) => `${r.type} ${fmt.num(r.gw)}` }),
    ],
    scales: {
      x: { scale: scaleLinear().domain([2015.9, 2026.85]), axis: { ticks: { format: (v) => String(Math.round(v)), values: [2016, 2018, 2020, 2022, 2024, 2026] } } },
      y: { scale: scaleLinear, nice: true, grid: true, axis: { label: "GW in the queue" } },
    },
    color: focus(TYPES, "Gas"),
    margin: { right: 96 },
    focus: "group-x",
    theme,
    tooltip: { use: tooltip, format: (p) => `${fmt.month(p.datum.month)}, ${p.datum.type}: ${fmt.num(p.datum.gw, { digits: 1 })} GW` },
  }), 360, "Generation queue capacity by type, Dec 2015 to Nov 2026, with gas highlighted");
  const table = T.filter((t) => t.month.endsWith("-12") || t === tLast).map((t) => ({ month: fmt.month(t.month), ...Object.fromEntries(TYPES.map((k) => [k, t[k] / 1000])), total: trendTotal(t) / 1000 }));
  const fig = document.getElementById("fig-trend");
  fig.insertAdjacentHTML("beforeend", dataTable(table, [{ key: "month", label: "Month" }, ...TYPES.map((k) => ({ key: k, label: `${k}, GW`, numeric: true, format: (v) => fmt.num(v, { digits: 1 }) })), { key: "total", label: "Total, GW", numeric: true, format: (v) => fmt.num(v, { digits: 0 }) }], { caption: "Queue capacity at each year's end" }));
  figureTools(fig, { name: "ercot-queue-history", rows: T.map((t) => ({ month: t.month, ...Object.fromEntries(TYPES.map((k) => [k.toLowerCase() + "_mw", t[k]])), projects: t.projects })) });

  const g15 = T[0].Gas, gLow = T.reduce((a, b) => (b.Gas < a.Gas ? b : a));
  const gasRows = P.filter((p) => p.type === "Gas");
  const gasBy = Object.entries(gasRows.reduce((m, p) => ((m[p.county] = (m[p.county] || 0) + p.mw), m), {})).sort((a, b) => b[1] - a[1]);
  const biggest = [...gasRows].sort((a, b) => b.mw - a.mw)[0];
  document.getElementById("gas-text").innerHTML = `<p>Gas was ${gw(g15, 0)} of the queue in Dec 2015 and fell to ${gw(gLow.Gas)} by ${fmt.month(gLow.month)}, while developers lined up solar and then batteries. It started climbing again in 2024. From Nov 2023 to now, gas requests rose from ${gw(gas23, 0)} to ${gw(gasNow, 0)}, while batteries leveled off and solar slipped. ERCOT's own data center report points to the same jump: gas requests <a class="bb-cite" href="#src-dc">nearly doubled in a year</a>, from about 48 GW in Oct 2025.
  <span class="bb-margin"><b>Biggest single request.</b> ${esc(biggest.name)} in ${esc(biggest.county)} County, ${fmt.num(biggest.mw)} MW of gas, projected for ${fmt.month(biggest.cod)}.</span></p>
  <p>The new gas is concentrated where the gas is and where the load is going: ${gasBy.slice(0, 4).map(([c, mw]) => `${c} (${gw(mw)})`).join(", ")} lead; Pecos and Reeves sit in the Permian Basin, and Cameron is ERCOT's top county for large loads in Batch Zero. ${gw(sum(gasRows.filter((p) => p.tech === "CC")), 0)} is combined-cycle plants and ${gw(sum(gasRows.filter((p) => p.tech === "GT" || p.tech === "IC")), 0)} is combustion turbines and engines, which start faster and run fewer hours. Pick <i>Gas</i> above to map them.</p>`;
}

// ---------- Large loads ----------
{
  const rows = [
    { label: "Large load requests", v: FIG.requests.mw, focus: true },
    { label: "Generation queue", v: total },
    { label: "Qualified for Batch Zero", v: FIG["bz-qualified"].mw },
    { label: "Data center survey", v: FIG["dc-requested"].mw },
    { label: "2032 demand forecast", v: FIG.forecast2032.mw },
    { label: "Record peak demand", v: peak },
  ];
  bars(document.getElementById("loads-bars"), rows, { label: "label", value: "v", focus: rows[0].label, format: (v) => fmt.num(v / 1000, { digits: v < 100000 ? 1 : 0 }) });

  const R = LL.figures.filter((f) => f.group === "region").map((f) => ({ ...f, total: f.base + f.studied })).sort((a, b) => b.total - a.total);
  const data = R.flatMap((r) => [{ id: r.region + "-b", region: r.region, kind: "Base load", gw: r.base / 1000 }, { id: r.region + "-s", region: r.region, kind: "Studied load", gw: r.studied / 1000 }]);
  mount("chart-region", defineChart({
    marks: [barX(data, { x: "gw", y: "region", color: "kind", layout: stack({ order: ["Base load", "Studied load"] }), stroke: "var(--surface-raised)", strokeWidth: 1, radius: { end: 2 } })],
    scales: {
      x: { scale: scaleLinear, nice: true, grid: true, axis: { label: "GW in 2032" } },
      y: { scale: () => scaleBand().domain(R.map((r) => r.region)).padding(0.3) },
    },
    color: { domain: ["Base load", "Studied load"], range: ["var(--chart-seq-6)", "var(--chart-seq-3)"], legend: colorLegend({ placement: "bottom" }) },
    margin: { left: 96 },
    theme,
    tooltip: { use: tooltip, format: (p) => `${p.datum.region}, ${p.datum.kind.toLowerCase()}: ${fmt.num(p.datum.gw, { digits: 1 })} GW` },
  }), 300, "Batch Zero large loads by ERCOT region, base and studied, GW in 2032");
  const fig = document.getElementById("fig-region");
  fig.insertAdjacentHTML("beforeend", dataTable(R, [{ key: "region", label: "Region" }, { key: "base", label: "Base, MW", numeric: true, format: (v) => fmt.num(v) }, { key: "studied", label: "Studied, MW", numeric: true, format: (v) => fmt.num(v) }, { key: "total", label: "Total, MW", numeric: true, format: (v) => fmt.num(v) }], { caption: "Batch Zero large loads by region, Sep 2026" }));
  figureTools(fig, { name: "batch-zero-by-region", rows: R.map(({ region, base, studied }) => ({ region, base_mw: base, studied_mw: studied })) });

  const z = ["west", "south", "north", "houston"].map((k) => FIG["dc-zone-" + k]);
  document.getElementById("dc-text").innerHTML = `In ERCOT's survey of data center developers, 429 facilities asked for <a class="bb-cite" href="#src-dc">${gw(FIG["dc-requested"].mw)}</a> of grid power, and want ${gw(FIG["dc-2028"].mw, 0)} of it switched on by the end of 2028. By load zone, ${z.map((f) => `${f.zone} ${gw(f.mw, 0)}`).join(", ")}. The same facilities plan ${gw(FIG["dc-onsite"].mw, 0)} of generators of their own, but ${gw(FIG["dc-diesel"].mw, 0)} of that is diesel backup, and only about ${gw(FIG["dc-primary"].mw, 0)} would run as a main power source. The rest has to come from the grid, and so from the queue above.`;
}

footnotes();
printReady();

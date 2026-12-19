// Example charts for the Bluebonnet specimen page, built with TanStack Charts (@tanstack/charts).
// The import map in index.html resolves the bare specifiers to the package's own ES modules on jsDelivr,
// so this file reads the same as it would in a bundled app. Sample data, not real field reports.

import { barX, barY, cell, colorLegend, defineChart, lineY, mountChart, ruleY, stack, text } from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { tooltip } from "@tanstack/charts/tooltip";
import { scaleThreshold } from "d3-scale";
import { categorical, dash, diverging, focus, sequential, theme } from "./dist/1.2/bluebonnet-charts.js";

const WEEKS = ["Mar 2", "Mar 9", "Mar 16", "Mar 23", "Mar 30", "Apr 6", "Apr 13", "Apr 20", "Apr 27", "May 4"];

// ---------- 1. Line: four series, legend plus direct labels ----------
const REGIONS = {
  "Hill Country": [6, 14, 29, 48, 66, 72, 58, 37, 19, 9],
  "Brazos Valley": [3, 9, 20, 37, 52, 63, 61, 44, 25, 12],
  "Coastal Bend": [18, 34, 52, 61, 55, 40, 26, 15, 8, 4],
  "North Texas": [1, 3, 7, 14, 26, 41, 54, 57, 43, 24],
};
const regionNames = Object.keys(REGIONS);
const reports = regionNames.flatMap((region) =>
  REGIONS[region].map((n, i) => ({ id: `${region}-${WEEKS[i]}`, region, week: WEEKS[i], reports: n })));
// Direct labels at each line's end, nudged apart so close finishes don't overprint (gap in data units).
const lastWeek = reports.filter((r) => r.week === WEEKS[WEEKS.length - 1]).sort((a, b) => a.reports - b.reports);
lastWeek.forEach((r, i) => { r.labelY = i ? Math.max(r.reports, lastWeek[i - 1].labelY + 7) : r.reports; });

const reportsChart = defineChart({
  marks: [
    lineY(reports, { x: "week", y: "reports", z: "region", strokeWidth: 2 }),
    text(lastWeek, { x: "week", y: "labelY", text: "region", anchor: "start", dx: 8, fontSize: 12, fontWeight: 600, fill: "var(--ink-muted)" }),
  ],
  scales: {
    x: { scale: () => scalePoint().padding(0.1) },
    y: { scale: scaleLinear, nice: true, grid: true, axis: { label: "Reports per week" } },
  },
  margin: { right: 100 },
  color: categorical(regionNames, { legend: colorLegend({ placement: "bottom" }) }),
  focus: "group-x",
  theme,
  tooltip,
});

// ---------- 2. Stacked bars: all twelve series (slots 9–12 are opt-in) ----------
const SPECIES = ["Bluebonnet", "Indian paintbrush", "Antelope horns", "Firewheel", "Winecup", "Prickly pear", "Prairie verbena", "Evening primrose", "Mesquite", "Blue curls", "Lantana", "Horsemint"];
const COUNTY_SIGHTINGS = {
  Llano: [142, 58, 22, 31, 27, 18, 24, 12, 14, 9, 11, 16],
  Washington: [128, 71, 15, 44, 19, 9, 13, 26, 8, 12, 17, 9],
  Burnet: [117, 49, 28, 22, 21, 24, 19, 10, 12, 7, 10, 13],
  Gillespie: [96, 37, 31, 18, 30, 27, 22, 8, 15, 10, 8, 14],
  Ellis: [81, 33, 12, 39, 11, 6, 17, 21, 6, 11, 9, 7],
  Brazos: [64, 41, 9, 27, 14, 5, 10, 19, 9, 8, 12, 6],
};
const sightings = Object.entries(COUNTY_SIGHTINGS).flatMap(([county, counts]) =>
  counts.map((n, i) => ({ id: `${county}-${SPECIES[i]}`, county, species: SPECIES[i], n })));

const sightingsChart = defineChart({
  marks: [
    barX(sightings, {
      x: "n", y: "county", color: "species",
      layout: stack({ order: SPECIES }),
      stroke: "var(--surface-raised)", strokeWidth: 1,
      radius: { end: 4 },
    }),
  ],
  scales: {
    x: { scale: scaleLinear, nice: true, grid: true, axis: { label: "Sightings reported" } },
    y: { scale: () => scaleBand().domain(Object.keys(COUNTY_SIGHTINGS)).padding(0.3) },
  },
  color: categorical(SPECIES, { extended: true, legend: colorLegend({ placement: "bottom" }) }),
  theme,
  tooltip,
});

// ---------- 3. Heatmap: sequential ramp ----------
const COUNTY_REGION = { Llano: ["Hill Country", 1.15], Burnet: ["Hill Country", 1.0], Gillespie: ["Hill Country", 0.9], Washington: ["Brazos Valley", 1.2], Brazos: ["Brazos Valley", 0.85], Ellis: ["North Texas", 1.1] };
const BLOOM_CUTS = [10, 25, 40, 55, 70, 85];
const bloom = Object.entries(COUNTY_REGION).flatMap(([county, [region, k]]) =>
  REGIONS[region].map((n, i) => ({ id: `${county}-${WEEKS[i]}`, county, week: WEEKS[i], pct: Math.min(96, Math.round(n * k * 1.2)) })));

const bloomChart = defineChart({
  marks: [cell(bloom, { x: "week", y: "county", color: "pct", inset: 1, radius: 2 })],
  scales: {
    x: { scale: () => scaleBand().domain(WEEKS).padding(0) },
    y: { scale: () => scaleBand().domain(Object.keys(COUNTY_REGION)).padding(0) },
  },
  color: {
    scale: scaleThreshold,
    domain: BLOOM_CUTS,
    range: sequential,
    legend: colorLegend({ label: "Roadside in bloom (%)", placement: "bottom" }),
  },
  tooltip,
});

// ---------- 4. Diverging bars: above and below a center ----------
const RAIN = [["Sep", -1.8], ["Oct", 2.4], ["Nov", 0.6], ["Dec", -0.9], ["Jan", -0.3], ["Feb", 1.1], ["Mar", -0.5]];
const rain = RAIN.map(([month, inches]) => ({ id: month, month, inches }));
const RAIN_CUTS = [-1.5, -0.75, -0.25, 0.25, 0.75, 1.5];

const rainChart = defineChart({
  marks: [
    barY(rain, { x: "month", y: "inches", color: "inches", radius: { end: 4 } }),
    ruleY([0], { stroke: "var(--line-strong)" }),
  ],
  scales: {
    x: { scale: () => scaleBand().domain(RAIN.map((r) => r[0])).padding(0.35) },
    y: { scale: scaleLinear, nice: true, grid: true, axis: { label: "Inches vs normal" } },
  },
  color: {
    scale: scaleThreshold,
    domain: RAIN_CUTS,
    range: diverging,
    legend: colorLegend({ label: "Drier ← → wetter (in)", placement: "bottom" }),
  },
  tooltip,
});

// ---------- mount ----------
const CHARTS = [
  ["chart-reports", reportsChart, 340, "Wildflower field reports per week by region, March 2 to May 4"],
  ["chart-sightings", sightingsChart, 380, "Sightings of twelve species in six counties, stacked"],
  ["chart-bloom", bloomChart, 300, "Share of surveyed roadside in bloom by county and week"],
  ["chart-rain", rainChart, 300, "Llano County rainfall compared with normal, September to March"],
];
for (const [id, definition, height, ariaLabel] of CHARTS) {
  const el = document.getElementById(id);
  if (el) { el.textContent = ""; mountChart(el, { definition, height, ariaLabel, idPrefix: id }); }
}

// ---------- data tables (exact values without color) ----------
function table(caption, head, rows) {
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  return `<details class="bb-chart__table"><summary>Show data table</summary><div class="bb-table-wrap"><table class="bb-table">
<caption>${esc(caption)}</caption><thead><tr>${head.map((h, i) => `<th${i ? ' class="bb-num"' : ""}>${esc(h)}</th>`).join("")}</tr></thead>
<tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${i ? ' class="bb-num"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
}
const TABLES = {
  "chart-reports": table("Reports per week", ["Week", ...regionNames], WEEKS.map((w, i) => [w, ...regionNames.map((r) => REGIONS[r][i])])),
  "chart-sightings": table("Sightings by species", ["Species", ...Object.keys(COUNTY_SIGHTINGS)], SPECIES.map((s, i) => [s, ...Object.values(COUNTY_SIGHTINGS).map((c) => c[i])])),
  "chart-bloom": table("Roadside in bloom (%)", ["Week", ...Object.keys(COUNTY_REGION)], WEEKS.map((w) => [w, ...Object.keys(COUNTY_REGION).map((c) => bloom.find((b) => b.county === c && b.week === w).pct)])),
  "chart-rain": table("Inches vs 1991–2020 normal", ["Month", "Inches"], RAIN.map(([m, n]) => [m, (n > 0 ? "+" : "") + n.toFixed(1)])),
};
for (const [id, html] of Object.entries(TABLES)) {
  document.getElementById(id)?.closest(".bb-chart")?.insertAdjacentHTML("beforeend", html);
}

// ---------- 1.2: annotations, the story color, recipes ----------
import { defineChart as define2, lineY as line2, mountChart as mount2 } from "@tanstack/charts";
import { refLine, span, callout, endLabels, uncertainty, dumbbellChart, slopeChart, figureTools, zeroLine, gapLine, slots, capAbove, offScale, noteBadges } from "./dist/1.2/bluebonnet-marks.js";
import { chartNotes, fmt } from "./dist/1.2/bluebonnet-report.js";
import { COUNTIES, regionTotals, doyLabel } from "./templates/sample-data.js";

const PEAKS = {
  Llano: [92, 96, 90, 91, 85], Burnet: [94, 95, 92, 96, 86], Washington: [93, 97, 93, 94, 86], Ellis: [99, 103, 97, 101, 93],
};
const yrs = [2022, 2023, 2024, 2025, 2026];
const peakRows = Object.entries(PEAKS).flatMap(([county, v]) => v.map((doy, i) => ({ id: `${county}-${yrs[i]}`, county, year: yrs[i], doy })));
const names = Object.keys(PEAKS);
const annotChart = define2({
  marks: [
    ...span(2022.5, 2023.5, { y: [82, 106], label: "Dry spring", labelAt: 106 }),
    ...refLine(96, { label: "Average", at: 2026, anchor: "end", dx: -4 }),
    line2(peakRows, { x: "year", y: "doy", z: "county", strokeWidth: 2 }),
    ...callout({ year: 2026, doy: 85 }, { x: "year", y: "doy", text: "Mar 26, earliest yet", labelX: 2024.6, labelY: 84, anchor: "end" }),
    ...endLabels(peakRows, { x: "year", y: "doy", z: "county", focus: "Llano" }),
  ],
  scales: {
    x: { scale: scaleLinear().domain([2022, 2026]), axis: { ticks: { values: yrs, format: String } } },
    y: { scale: scaleLinear().domain([82, 106]), grid: true, axis: { ticks: { format: doyLabel, values: [84, 90, 96, 102] } } },
  },
  color: focus(names, "Llano"),
  margin: { right: 84 },
  focus: "group-x",
  theme,
  tooltip: { use: tooltip, format: (p) => `${p.datum.county} ${p.datum.year}: ${doyLabel(p.datum.doy)}` },
});

const actual = [610, 655, 702, 828, 1030].map((n, i) => ({ year: yrs[i], n }));
const proj = [{ year: 2026, n: 1030, lo: 1030, hi: 1030 }, { year: 2027, n: 1120, lo: 990, hi: 1260 }, { year: 2028, n: 1190, lo: 960, hi: 1430 }];
const rangeChart = define2({
  marks: [
    ...uncertainty(proj, { x: "year", low: "lo", high: "hi" }),
    line2(actual, { x: "year", y: "n", strokeWidth: 2, stroke: "var(--chart-1)" }),
    line2(proj, { x: "year", y: "n", strokeWidth: 2, stroke: "var(--chart-1)", strokeDasharray: dash.projected }),
    ...refLine(2026, { axis: "x", label: "Projected", at: 1400, dx: 6 }),
  ],
  scales: {
    x: { scale: scaleLinear().domain([2022, 2028]), axis: { ticks: { format: String, count: 6 } } },
    y: { scale: scaleLinear().domain([0, 1500]), grid: true, axis: { label: "Reports" } },
  },
  theme,
  tooltip: { use: tooltip, format: (p) => `${p.datum.year}: ${p.datum.n}${p.datum.lo != null && p.datum.year > 2026 ? ` (${p.datum.lo}–${p.datum.hi})` : ""}` },
});

const top6 = [...COUNTIES].sort((a, b) => a.peak2026 - b.peak2026).slice(0, 6);
for (const [id, definition, height, ariaLabel] of [
  ["chart-annot", annotChart, 320, "Peak bloom day for four counties, 2022 to 2026, Llano highlighted"],
  ["chart-range", rangeChart, 300, "Reports per spring with a projected range to 2028"],
  ["chart-dumbbell", dumbbellChart(top6, { label: "county", a: "peak2025", b: "peak2026", names: ["2025", "2026"], focus: "Llano", format: doyLabel, axisLabel: "Peak bloom" }), 300, "Peak day by county, 2025 and 2026"],
  ["chart-slope", slopeChart(regionTotals, { label: "region", before: "r2025", after: "r2026", names: ["2025", "2026"], focus: "Hill Country", margin: 118 }), 300, "Reports by region, 2025 and 2026"],
]) {
  const el = document.getElementById(id);
  if (el) { el.textContent = ""; mount2(el, { definition, height, ariaLabel, idPrefix: id }); }
}
const fa = document.getElementById("fig-annot");
if (fa) figureTools(fa, { rows: peakRows.map(({ county, year, doy }) => ({ county, year, peak_day: doy })), name: "peak-by-county" });

// ---------- 1.2 chart helpers: slots, zeroLine, fmt.tick, gapLine, capAbove, offScale, noteBadges ----------
const SURVEY = [[2016, 410000, 520], [2017, 455000, 575], [2018, 430000, 610], [2019, 520000, 655],
  [2021, 380000, 702], [2022, 610000, 828], [2023, 655000, 900], [2024, 590000, 870], [2025, 720000, 960], [2026, 805000, 1030]];
const surveyYears = Array.from({ length: 10 }, (_, i) => String(2017 + i));
const budget = SURVEY.slice(1).map(([year, usd], i) => ({ id: String(year), year: String(year), since: SURVEY[i][0], change: usd - SURVEY[i][1] }));
const budgetChart = defineChart({
  marks: [
    ...zeroLine(),
    barY(budget, { x: "year", y: "change", fill: (d) => (d.change < 0 ? "var(--chart-2)" : "var(--chart-1)") }),
  ],
  scales: {
    x: slots(surveyYears),
    y: { scale: scaleLinear, nice: true, grid: true, axis: { ticks: { count: 5, format: (v) => fmt.tick(v, { unit: "$" }) } } },
  },
  theme,
  tooltip: { use: tooltip, format: (p) => `${p.datum.year}: ${fmt.change(p.datum.change, { unit: "$" })} since ${p.datum.since}` },
});
const reportsByYear = SURVEY.map(([year, , n]) => ({ id: String(year), year, n }));
const gapChart = defineChart({
  marks: [...gapLine(reportsByYear, { x: "year", y: "n", strokeWidth: 2, stroke: "var(--chart-1)" })],
  scales: {
    x: { scale: scaleLinear().domain([2016, 2026]), axis: { ticks: { values: [2016, 2018, 2020, 2022, 2024, 2026], format: String } } },
    y: { scale: scaleLinear().domain([0, 1200]), grid: true, axis: { label: "Reports" } },
  },
  theme,
  tooltip: { use: tooltip, format: (p) => `${p.datum.year}: ${fmt.num(p.datum.n)} reports` },
});

// Reports per day, Mar 1 (day 60) to Apr 19; a TV segment on Mar 22 and peak bloom on Apr 4.
const DAILY = [22, 25, 19, 28, 31, 27, 24, 30, 35, 33, 29, 38, 41, 36, 39, 44, 47, 42, 45, 51, 49, 640, 118, 66, 58, 55, 61, 63, 59, 64,
  68, 66, 70, 74, 71, 67, 63, 58, 52, 49, 45, 40, 38, 33, 30, 27, 25, 22, 20, 18];
const daily = DAILY.map((n, i) => ({ id: String(60 + i), doy: 60 + i, n }));
const dailyCap = capAbove(DAILY);
const dailyTop = dailyCap ?? 100;
const NOTES = [
  { n: 1, doy: 81, when: "Mar 22", title: "Morning news segment", text: "A statewide broadcast showed the Llano route and asked viewers to send photos." },
  { n: 2, doy: 94, when: "Apr 4", title: "Peak bloom in Llano", text: "The busiest day without outside help." },
];
const CAP_MARGIN = { top: 16, bottom: 30 };
const cappedChart = defineChart({
  chart: ({ height }) => ({
    marks: [
      lineY(daily, { x: "doy", y: "n", strokeWidth: 2, stroke: "var(--chart-1)" }),
      ...offScale(daily, { x: "doy", y: "n", cap: dailyCap, color: "var(--chart-1)", dx: 22, format: (d) => `${doyLabel(d.doy)}: ${fmt.num(d.n)} (off scale)` }),
      ...noteBadges(NOTES.map((d) => ({ ...d, y: DAILY[d.doy - 60] })), { x: "doy", y: "y", plot: { height, margin: CAP_MARGIN, domain: [0, dailyTop] } }),
    ],
    scales: {
      x: { scale: scaleLinear().domain([60, 109]), axis: { ticks: { values: [60, 74, 91, 105], format: doyLabel } } },
      y: { scale: scaleLinear().domain([0, dailyTop]), grid: true, axis: { ticks: { count: 5 } } },
    },
    margin: CAP_MARGIN,
    clip: true,
    theme,
  }),
  tooltip: { use: tooltip, format: (p) => `${doyLabel(p.datum.doy)}: ${fmt.num(p.datum.n)} reports` },
});
for (const [id, definition, height, ariaLabel] of [
  ["chart-budget", budgetChart, 280, "Change in the survey budget from the last counted year, 2017 to 2026; no count in 2020"],
  ["chart-gap", gapChart, 280, "Reports per spring, 2016 to 2026, with no count in 2020"],
  ["chart-capped", cappedChart, 300, "Reports per day, March 1 to April 19, 2026, with one off-scale day on March 22"],
]) {
  const el = document.getElementById(id);
  if (el) { el.textContent = ""; mount2(el, { definition, height, ariaLabel, idPrefix: id }); }
}
const notesEl = document.getElementById("chart-capped-notes");
if (notesEl) chartNotes(notesEl, NOTES);

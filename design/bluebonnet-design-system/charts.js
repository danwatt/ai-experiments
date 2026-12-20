// Example charts for the Bluebonnet specimen page, built with TanStack Charts (@tanstack/charts).
// The import map in charts.html resolves the bare specifiers to the package's own ES modules on jsDelivr,
// so this file reads the same as it would in a bundled app. Sample data, not real field reports.

import { cell, colorLegend, defineChart } from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { tooltip } from "@tanstack/charts/tooltip";
import { scaleThreshold } from "d3-scale";
import { categorical, dash, diverging, sequential, theme } from "./dist/1.2/bluebonnet-charts.js";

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
// lineChart() in bluebonnet-marks.js: one line per region, labeled at its end (nudged apart, so close finishes
// don't overprint), with a group tooltip
const reportsChart = lineChart(reports, {
  x: "week", y: "reports", z: "region", labels: { gap: 7 },
  xAxis: { scale: () => scalePoint().padding(0.1) },
  yAxis: valueAxis({ label: "Reports per week" }),
  color: categorical(regionNames, { legend: colorLegend({ placement: "bottom" }) }),
  margin: { right: 100 },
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

// barChart() in bluebonnet-marks.js: the band axis, stack, segment borders, focus and theme in one call.
const sightingsChart = barChart(sightings, {
  x: "n", y: "county", z: "species", horizontal: true, stack: SPECIES, padding: 0.3, radius: 4,
  valueAxis: valueAxis({ label: "Sightings reported" }),
  color: categorical(SPECIES, { extended: true, legend: colorLegend({ placement: "bottom" }) }),
  tip: tipText((d) => `${d.county}, ${d.species}: ${d.n}`),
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

const rainChart = barChart(rain, {
  x: "month", y: "inches", z: "inches", padding: 0.35, radius: 4, zero: true,
  valueAxis: valueAxis({ label: "Inches vs normal" }),
  color: { scale: scaleThreshold, domain: RAIN_CUTS, range: diverging, legend: colorLegend({ label: "Drier ← → wetter (in)", placement: "bottom" }) },
});

// ---------- mount ----------
const CHARTS = [
  ["chart-reports", reportsChart, 340, "Wildflower field reports per week by region, March 2 to May 4"],
  ["chart-sightings", sightingsChart, 380, "Sightings of twelve species in six counties, stacked"],
  ["chart-bloom", bloomChart, 300, "Share of surveyed roadside in bloom by county and week"],
  ["chart-rain", rainChart, 300, "Llano County rainfall compared with normal, September to March"],
];
for (const [id, definition, height, ariaLabel] of CHARTS) {
  if (document.getElementById(id)) chart(id, definition, { height, label: ariaLabel });
}

// ---------- data tables (exact values without color) ----------
const table = (caption, head, rows) => `<details class="bb-chart__table"><summary>Show data table</summary><div class="bb-table-wrap">${tableHTML(head, rows.map((r) => r.map(esc)), { caption: esc(caption) })}</div></details>`;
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
import { defineChart as define2, lineY as line2 } from "@tanstack/charts";
import { chart, refLine, span, callout, endLabels, uncertainty, dumbbellChart, slopeChart, figureTools, capAbove, offScale, noteBadges, barChart, lineChart, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { chartNotes, esc, fmt, tableHTML } from "./dist/1.2/bluebonnet-report.js";
import { COUNTIES, regionTotals, doyLabel } from "./templates/sample-data.js";

const PEAKS = {
  Llano: [92, 96, 90, 91, 85], Burnet: [94, 95, 92, 96, 86], Washington: [93, 97, 93, 94, 86], Ellis: [99, 103, 97, 101, 93],
};
const yrs = [2022, 2023, 2024, 2025, 2026];
const peakRows = Object.entries(PEAKS).flatMap(([county, v]) => v.map((doy, i) => ({ id: `${county}-${yrs[i]}`, county, year: yrs[i], doy })));
const annotChart = lineChart(peakRows, {
  x: "year", y: "doy", z: "county", focus: "Llano",
  before: [...span(2022.5, 2023.5, { y: [82, 106], label: "Dry spring", labelAt: 106 }), ...refLine(96, { label: "Average", at: 2026, anchor: "end", dx: -4 })],
  // endLabels() by hand (lineChart's labels: true does the same): county names nudged apart at the line ends.
  after: [...endLabels(peakRows, { x: "year", y: "doy", z: "county", focus: "Llano" }),
    ...callout({ year: 2026, doy: 85 }, { x: "year", y: "doy", text: "Mar 26, earliest yet", labelX: 2024.6, labelY: 84, anchor: "end" })],
  xAxis: yearAxis(2022, 2026, { values: yrs }),
  yAxis: valueAxis({ domain: [82, 106], nice: false, values: [84, 90, 96, 102], format: doyLabel }),
  margin: { right: 84 },
  tip: tipText((d) => `${d.county} ${d.year}: ${doyLabel(d.doy)}`),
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
  if (document.getElementById(id)) chart(id, definition, { height, label: ariaLabel });
}
const fa = document.getElementById("fig-annot");
if (fa) figureTools(fa, { rows: peakRows.map(({ county, year, doy }) => ({ county, year, peak_day: doy })), name: "peak-by-county" });

// ---------- 1.2 chart helpers: slots, zeroLine, fmt.tick, gapLine, capAbove, offScale, noteBadges ----------
const SURVEY = [[2016, 410000, 520], [2017, 455000, 575], [2018, 430000, 610], [2019, 520000, 655],
  [2021, 380000, 702], [2022, 610000, 828], [2023, 655000, 900], [2024, 590000, 870], [2025, 720000, 960], [2026, 805000, 1030]];
const surveyYears = Array.from({ length: 10 }, (_, i) => String(2017 + i));
const budget = SURVEY.slice(1).map(([year, usd], i) => ({ id: String(year), year: String(year), since: SURVEY[i][0], change: usd - SURVEY[i][1] }));
const budgetChart = barChart(budget, {
  x: "year", y: "change", domain: surveyYears, zero: true, radius: 0,
  fill: (d) => (d.change < 0 ? "var(--chart-2)" : "var(--chart-1)"),
  valueAxis: valueAxis({ count: 5, format: (v) => fmt.tick(v, { unit: "$" }) }),
  tip: tipText((d) => `${d.year}: ${fmt.change(d.change, { unit: "$" })} since ${d.since}`),
});
const reportsByYear = SURVEY.map(([year, , n]) => ({ id: String(year), year, n }));
const gapChart = lineChart(reportsByYear, {
  x: "year", y: "n", gaps: true,
  xAxis: yearAxis(2016, 2026, { values: [2016, 2018, 2020, 2022, 2024, 2026] }),
  yAxis: valueAxis({ domain: [0, 1200], nice: false, label: "Reports" }),
  tip: tipText((d) => `${d.year}: ${fmt.num(d.n)} reports`),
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
const cappedChart = lineChart(daily, {
  x: "doy", y: "n", clip: true, margin: CAP_MARGIN,
  // the off-scale label and the numbered badges need the plot's height, so they're built per size
  after: [({ height }) => [
    ...offScale(daily, { x: "doy", y: "n", cap: dailyCap, color: "var(--chart-1)", dx: 22, format: (d) => `${doyLabel(d.doy)}: ${fmt.num(d.n)} (off scale)` }),
    ...noteBadges(NOTES.map((d) => ({ ...d, y: DAILY[d.doy - 60] })), { x: "doy", y: "y", plot: { height, margin: CAP_MARGIN, domain: [0, dailyTop] } }),
  ]],
  xAxis: { scale: scaleLinear().domain([60, 109]), axis: { ticks: { values: [60, 74, 91, 105], format: doyLabel } } },
  yAxis: valueAxis({ domain: [0, dailyTop], nice: false, count: 5 }),
  tip: tipText((d) => `${doyLabel(d.doy)}: ${fmt.num(d.n)} reports`),
});
for (const [id, definition, height, ariaLabel] of [
  ["chart-budget", budgetChart, 280, "Change in the survey budget from the last counted year, 2017 to 2026; no count in 2020"],
  ["chart-gap", gapChart, 280, "Reports per spring, 2016 to 2026, with no count in 2020"],
  ["chart-capped", cappedChart, 300, "Reports per day, March 1 to April 19, 2026, with one off-scale day on March 22"],
]) {
  if (document.getElementById(id)) chart(id, definition, { height, label: ariaLabel });
}
const notesEl = document.getElementById("chart-capped-notes");
if (notesEl) chartNotes(notesEl, NOTES);

// ---------- Chart recipes, scales, flows and figure tools (the sections after Annotations) ----------
import { areaChart, figureData, figurePNG, hatch, monthPos, multiples, pointLine, scaleLog, scaleSqrt, scatterChart,
  seriesLines, seriesRows, slots, stackedColumns, tipRows, yearTicks } from "./dist/1.2/bluebonnet-marks.js";
import { extendedPalette, legend, palette, quantile, robustDomain, story } from "./dist/1.2/bluebonnet-charts.js";
import { floatingTip, heatStrip, rng, sankey, tipHTML, tipRow } from "./dist/1.2/bluebonnet-report.js";
import { continuous, rampLegend } from "./dist/1.2/bluebonnet-map.js";
import { REGIONS as REGION_NAMES, WEEKS as WEEKS26, weekly } from "./templates/sample-data.js";

const $ = (id) => document.getElementById(id);
const regionColors = categorical(REGION_NAMES);
const colorOf = (region) => regionColors.range[REGION_NAMES.indexOf(region)];

// Stacked areas: weekly reports by region, with a tipRows() group tooltip
if ($("chart-area")) {
  legend("legend-area", regionColors);
  chart("chart-area", areaChart(weekly, {
    x: "i", y: "reports", z: "region", stack: REGION_NAMES, color: regionColors,
    xAxis: { scale: scaleLinear().domain([0, WEEKS26.length - 1]), axis: { ticks: { values: [0, 3, 6, 9], format: (i) => WEEKS26[i] } } },
    yAxis: valueAxis({ label: "Reports per week" }),
    tip: tipRows((d, points) => ({
      title: `Week of ${WEEKS26[d.i]}`,
      rows: [...points].sort((a, b) => REGION_NAMES.indexOf(b.datum.region) - REGION_NAMES.indexOf(a.datum.region))
        .map((p) => [p.datum.region, fmt.num(p.datum.reports), colorOf(p.datum.region)]),
    })),
  }), { height: 280, label: "Reports per week by region, stacked, Feb 23 to Apr 27, 2026" });
}

// Stacked columns from series-shaped data, a selected year picked by click; seriesRows() for the table and CSV
const SPRINGS = [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const REGION_SERIES = [
  ["Hill Country", [322, null, 356, 380, 402, 431, 404, 555]],
  ["Brazos Valley", [141, null, 150, 158, 166, 171, 176, 202]],
  ["North Texas", [82, null, 88, 91, 97, 99, 104, 115]],
  ["Central", [118, null, 121, 127, 133, 139, 144, 158]],
].map(([label, values], i) => ({ key: label, label, color: palette[i], values }));
if ($("chart-columns")) {
  let picked = 2026;
  legend("legend-columns", seriesRows(SPRINGS, REGION_SERIES).color);
  const draw = () => {
    chart("chart-columns", stackedColumns(SPRINGS, REGION_SERIES, {
      selected: picked, xFormat: (y) => "’" + String(y).slice(2), title: (y) => `Spring ${y}`, format: (v) => fmt.num(v),
    }), {
      height: 260, label: "Reports per spring by region, 2019 to 2026, stacked; no count in 2020",
      onPick: (d) => { picked = d.x; $("columns-picked").textContent = picked; draw(); },
    });
  };
  draw();
  const long = seriesRows(SPRINGS, REGION_SERIES).rows.filter((r) => r.value != null);
  figureData("fig-columns", long, [
    { key: "x", label: "Spring" }, { key: "label", label: "Region" }, { key: "value", label: "Reports", numeric: true, format: (v) => fmt.num(v) },
  ], { caption: "Reports per spring by region", name: "reports-by-region-and-spring" });
}

// One line among many: twelve counties, the median (quantile) dashed and a goal dotted; click to follow
const LINE_YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const bloomRnd = rng(42);
const countySeries = COUNTIES.map((c) => ({
  key: c.county, label: c.county,
  values: LINE_YEARS.map((_, i) => (i === LINE_YEARS.length - 1 ? c.bloom
    : Math.round(Math.max(0.12, Math.min(0.85, c.bloom - 0.1 * (1 - i / 8) + (bloomRnd() - 0.5) * 0.14)) * 100) / 100)),
}));
const median = { key: "median", label: "Median county", short: "Median", values: LINE_YEARS.map((_, i) => quantile(countySeries.map((s) => s.values[i]), 0.5)) };
const goal = { key: "goal", label: "Survey goal", short: "Goal", values: LINE_YEARS.map(() => 0.6) };
if ($("chart-lines")) {
  let followed = "Llano";
  const pct = (v) => fmt.pct(v, { digits: 0 });
  const draw = () => {
    $("lines-focus").textContent = followed;
    legend("legend-lines", [
      { label: followed, color: story.focus, shape: "line" }, { label: "Other counties", color: story.context, shape: "line" },
      { label: "Median county", color: "var(--ink-muted)", shape: "dash" }, { label: "Survey goal", color: "var(--ink-muted)", shape: "dots" },
    ]);
    chart("chart-lines", seriesLines(LINE_YEARS, countySeries, {
      focus: followed, ref: [median, goal], format: pct, axisFormat: pct, domain: [0, 1], xFormat: String,
    }), {
      height: 300, label: `Share of route in bloom at peak, 2018 to 2026, ${followed} highlighted`,
      onPick: (d) => { if (countySeries.some((s) => s.key === d.key)) { followed = d.key; draw(); } },
    });
  };
  draw();
}

// Scatter on a log scale, dot area by route miles through scaleSqrt(); click to focus
const POP = { Llano: 22000, Burnet: 51000, Washington: 36000, Gillespie: 27000, Blanco: 12000, Brazos: 240000, Ellis: 210000,
  Kendall: 50000, Hays: 280000, Williamson: 680000, Travis: 1330000, Navarro: 54000 };
if ($("chart-scatter")) {
  const pts = COUNTIES.map((c) => ({ ...c, pop: POP[c.county] }));
  const xLog = scaleLog().domain([1e4, 2e6]);
  const radius = scaleSqrt().domain([0, 45]).range([0, 9]);
  let picked = "Llano";
  const draw = () => chart("chart-scatter", scatterChart(pts, {
    x: "pop", y: "r2026", id: "county", focus: picked, label: (d) => d.county, r: (d) => radius(d.miles), fillOpacity: 0.6,
    xAxis: { scale: xLog, grid: true, axis: { label: "Residents (log scale)", ticks: { values: xLog.ticks(), format: (v) => fmt.tick(v) } } },
    yAxis: valueAxis({ domain: [0, 200], nice: false, label: "Reports, 2026" }),
    tip: tipRows((d) => ({ title: `${d.county} County`, rows: [["Residents", fmt.num(d.pop)], ["Reports, 2026", fmt.num(d.r2026)], ["Route surveyed", `${d.miles} mi`]] })),
  }), { height: 300, label: "Reports in 2026 against county population, log scale", onPick: (d) => { picked = d.county; draw(); } });
  draw();
}

// Estimated bars: a hatch() fill on the preliminary county
if ($("chart-hatch")) {
  const top8 = [...COUNTIES].sort((a, b) => b.r2026 - a.r2026).slice(0, 8);
  legend("legend-hatch", [{ label: "Reported", color: "var(--chart-1)" }, { label: "Preliminary", color: "var(--chart-1)", shape: "hatch" }]);
  chart("chart-hatch", barChart(top8, {
    x: "r2026", y: "county", horizontal: true, radius: 3,
    fill: (d) => (d.prelim ? hatch() : "var(--chart-1)"),
    valueAxis: valueAxis({ label: "Reports, 2026" }),
    tip: tipText((d) => `${d.county}: ${fmt.num(d.r2026)} reports${d.prelim ? " (preliminary)" : ""}`),
  }), { height: 280, label: "Reports in 2026 for the top eight counties; Kendall is preliminary" });
}

// Months on a year axis: monthPos() and pointLine(), solid then dashed for the projection
if ($("chart-months")) {
  const MONTHLY = [4, 9, 96, 182, 61, 18, 7, 5, 6, 8, 5, 3, 6, 14, 131, 238, 70, 22];
  const months = MONTHLY.map((n, i) => {
    const m = `${2025 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
    return { id: m, month: m, t: monthPos(m), n, est: i >= 16 };
  });
  const actual = months.filter((d) => !d.est), projected = months.slice(15);
  const mon = (t) => new Date(Math.floor(t), Math.round((t % 1) * 12), 1).toLocaleString("en-US", { month: "short", year: "numeric" });
  chart("chart-months", define2({
    marks: [
      ...pointLine(actual, { x: "t", y: "n", stroke: "var(--chart-1)", r: 3 }),
      ...pointLine(projected, { x: "t", y: "n", stroke: "var(--chart-1)", dash: dash.projected, r: 3, fill: "var(--surface)" }),
    ],
    scales: {
      x: yearAxis(2025, 2026.5, { values: [2025, 2025.5, 2026, 2026.5], format: mon }),
      y: valueAxis({ label: "Reports" }),
    },
    theme, focus: "nearest-x",
    tooltip: tipText((d) => `${mon(d.t)}: ${fmt.num(d.n)} reports${d.est ? " (projected)" : ""}`),
  }), { height: 260, label: "Reports per month, January 2025 to June 2026, with May and June 2026 projected" });
}

// Small multiples on one scale, the peak week marked with pointLine({ line: false })
if ($("chart-multiples")) {
  const peakOf = (region) => weekly.filter((d) => d.region === region).reduce((a, b) => (b.reports > a.reports ? b : a));
  multiples("chart-multiples", REGION_NAMES, {
    focus: (r, k) => k === 0, height: 150,
    note: (r) => `Peak ${peakOf(r).week}, ${peakOf(r).reports} reports`,
    label: (r) => `${r}: reports per week, peaking ${peakOf(r).week}`,
    definition: (region, k) => lineChart(weekly.filter((d) => d.region === region), {
      x: "week", y: "reports", stroke: k === 0 ? story.focus : "var(--chart-1)",
      after: pointLine([peakOf(region)], { x: "week", y: "reports", r: 3.5, fill: k === 0 ? story.focus : "var(--chart-1)", line: false }),
      xAxis: slots(WEEKS26, { point: true, padding: 0.05, axis: { ticks: { values: [WEEKS26[0], WEEKS26[5]] } } }),
      yAxis: valueAxis({ domain: [0, 140], nice: false, values: [0, 70, 140] }),
      margin: { left: 32, right: 8, top: 8 },
      tip: tipText((d) => `${d.region}, week of ${d.week}: ${d.reports}`),
    }),
  });
}

// ---------- Scales and domains ----------
if ($("legend-palette")) {
  legend("legend-palette", palette.map((color, i) => ({ label: String(i + 1), color })));
  legend("legend-extended", extendedPalette.slice(8).map((color, i) => ({ label: String(i + 9), color })));
}
if ($("helper-table")) {
  const reports = COUNTIES.map((c) => c.r2026);
  const change = COUNTIES.map((c) => (c.r2026 - c.r2025) / c.r2025 * 100);
  const list = (a) => a.map((v) => (Number.isInteger(v) ? fmt.num(v) : v.toFixed(1))).join(", ");
  const code = (s) => `<code>${esc(s)}</code>`;
  $("helper-table").innerHTML = tableHTML(["Call", "Result"], [
    [code("palette.length, extendedPalette.length"), `${palette.length}, ${extendedPalette.length}`],
    [code("quantile(reports, 0.5)"), fmt.num(quantile(reports, 0.5))],
    [code("quantile(reports, 0.9)"), fmt.num(quantile(reports, 0.9))],
    [code("robustDomain(reports, { clip: [0.1, 0.9] })"), list(robustDomain(reports, { clip: [0.1, 0.9] }))],
    [code("robustDomain(change, { symmetric: true, step: 10 })"), list(robustDomain(change, { symmetric: true, step: 10 }))],
    [code("yearTicks(1895, 2026)"), yearTicks(1895, 2026).join(", ")],
    [code("yearTicks(2000, 2026, { step: 5 })"), yearTicks(2000, 2026, { step: 5 }).join(", ")],
    [code("yearTicks(1990, 2026, { width: 320 })"), yearTicks(1990, 2026, { width: 320 }).join(", ")],
    [code('monthPos("2025-03")'), monthPos("2025-03").toFixed(4)],
    [code("scaleLog().domain([1e4, 2e6]).ticks()"), xTicks()],
    [code("scaleSqrt().domain([0, 100])(25)"), String(scaleSqrt().domain([0, 100])(25))],
  ], { className: "bb-table--compact", caption: "<code>reports</code>: the 12 sample counties' 2026 reports; <code>change</code>: percent change from 2025" });
}
function xTicks() { return scaleLog().domain([1e4, 2e6]).ticks().map((v) => fmt.tick(v)).join(", "); }

if ($("heat-robust")) {
  const days = DAILY;
  const minMax = continuous([Math.min(...days), Math.max(...days)]);
  const robust = continuous(robustDomain(days));
  const rows = [
    { key: "minmax", label: "Min to max", values: days, ramp: minMax },
    { key: "robust", label: "robustDomain()", values: days, ramp: robust, gap: true },
  ];
  heatStrip($("heat-robust"), {
    rows, start: 60, ticks: [60, 74, 91, 105],
    color: (v, row) => row.ramp.color(v),
    tip: (row, i) => tipHTML({ title: doyLabel(60 + i), value: `${fmt.num(row.values[i])} reports`, note: row.label }),
    label: "Reports per day, March 1 to April 19, 2026, colored two ways",
  });
  // the axis labels are the day of year; write them as dates
  $("heat-robust").querySelectorAll(".bb-heatstrip__axis span").forEach((s) => { s.textContent = doyLabel(+s.textContent); });
  rampLegend($("heat-robust-legend"), { title: "Reports per day, robustDomain()", continuous: robust, format: (v) => fmt.num(v), noData: false });
}

// ---------- Flows: sankey() ----------
const SOURCES = [["vol", "Volunteers", palette[0]], ["ranger", "Park rangers", palette[1]], ["photo", "Photos", palette[2]]];
const BY_SOURCE = { vol: [300, 110, 60, 95], ranger: [140, 52, 35, 23], photo: [115, 40, 20, 40] };
const STATUS = [["ok", "Verified"], ["pending", "Pending"], ["rejected", "Rejected"]];
const BY_STATUS = [[470, 58, 27], [180, 12, 10], [98, 9, 8], [139, 11, 8]];
const regionId = (r) => "r-" + r.replace(/\W+/g, "").toLowerCase();
const flowTip = (d) => (d.link
  ? tipHTML({ title: `${d.source.label} → ${d.target.label}`, value: `${fmt.num(d.value)} reports`, sub: `${fmt.pct(d.share, { digits: 0 })} of ${d.source.label.toLowerCase()}` })
  : tipHTML({ title: d.label, value: `${fmt.num(d.value)} reports`, sub: `${fmt.pct(d.share, { digits: 0 })} of the column` }));
if ($("sankey-ribbon")) {
  const draw = (only) => sankey($("sankey-ribbon"), {
    nodes: [
      ...SOURCES.map(([id, label, color]) => ({ id, label, col: 0, color, dim: !!only && id !== only })),
      ...REGION_NAMES.map((r) => ({ id: regionId(r), label: r, col: 1, color: "var(--ink-muted)" })),
    ],
    links: SOURCES.flatMap(([id]) => REGION_NAMES.map((r, i) => ({ source: id, target: regionId(r), value: BY_SOURCE[id][i], dim: !!only && id !== only }))),
    width: 760, height: 300, columns: [190, 530], format: (v) => fmt.num(v), tip: flowTip,
    label: "Reports in 2026 by source and region",
  });
  draw("");
  const seg = $("sankey-seg");
  seg.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    seg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    draw(b.dataset.value);
  });
}
if ($("sankey-stroke")) {
  sankey($("sankey-stroke"), {
    nodes: [
      ...SOURCES.map(([id, label, color]) => ({ id, label, col: 0, color })),
      ...REGION_NAMES.map((r, i) => ({ id: regionId(r), label: r, col: 1, color: palette[i + 3] })),
      ...STATUS.map(([id, label]) => ({ id, label, col: 2, color: id === "ok" ? "var(--chart-1)" : "var(--chart-other)" })),
    ],
    links: [
      ...SOURCES.flatMap(([id]) => REGION_NAMES.map((r, i) => ({ source: id, target: regionId(r), value: BY_SOURCE[id][i] }))),
      ...REGION_NAMES.flatMap((r, i) => STATUS.map(([id], k) => ({ source: regionId(r), target: id, value: BY_STATUS[i][k] }))),
    ],
    width: 760, height: 340, columns: [140, 360, 580], link: "stroke", labels: "inline", gap: 18, max: 1800, fit: true,
    header: "1,030 reports", format: (v) => fmt.num(v), tip: flowTip,
    label: "Reports in 2026 from source to region to review status",
  });
}

// ---------- Figure tools: figureData() and figurePNG() ----------
if ($("chart-tools")) {
  const rows = regionTotals.flatMap((r) => [{ id: `${r.region}-2025`, region: r.region, year: "2025", n: r.r2025 }, { id: `${r.region}-2026`, region: r.region, year: "2026", n: r.r2026 }]);
  const years = { domain: ["2025", "2026"], range: [story.context, "var(--chart-1)"] };
  legend("legend-tools", years);
  chart("chart-tools", barChart(rows, {
    x: "region", y: "n", z: "year", group: true, color: years,
    labels: (v) => fmt.num(v), valueAxis: valueAxis({ label: "Reports" }),
    tip: tipText((d) => `${d.region}, ${d.year}: ${fmt.num(d.n)} reports`),
  }), { height: 260, label: "Reports by region, 2025 and 2026" });
  figureData("fig-tools", regionTotals, [
    { key: "region", label: "Region" },
    { key: "r2025", label: "2025", numeric: true, format: (v) => fmt.num(v) },
    { key: "r2026", label: "2026", numeric: true, format: (v) => fmt.num(v) },
    { key: (r) => (r.r2026 - r.r2025) / r.r2025, label: "Change", numeric: true, format: (v) => fmt.change(v * 100, { unit: "%", digits: 0 }) },
  ], { caption: "Reports by region", name: "reports-by-region", csv: regionTotals, csvCols: [{ key: "region" }, { key: "r2025" }, { key: "r2026" }] });
  let url;
  $("png-preview-btn").addEventListener("click", async () => {
    const blob = await figurePNG($("fig-tools"), { scale: 1 });
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob);
    Object.assign($("png-preview"), { src: url, hidden: false });
  });
}

// ---------- Live tip: floatingTip() and tipRow() on a hand-drawn chart ----------
if ($("tip-bars")) {
  const svg = $("tip-bars"), NS = "http://www.w3.org/2000/svg";
  const top = Math.max(...regionTotals.map((r) => r.r2026));
  const tip = floatingTip();
  const html = (r) => `<p class="bb-tip__title">${esc(r.region)}</p>` +
    tipRow("2025", fmt.num(r.r2025), { color: story.context }) + tipRow("2026", fmt.num(r.r2026), { color: "var(--chart-1)" }) +
    tipRow("Change", fmt.change(r.r2026 - r.r2025, { digits: 0 }), { total: true });
  svg.innerHTML = '<g class="bb-axis"><line x1="96" x2="310" y1="122" y2="122"/></g>';
  regionTotals.forEach((r, i) => {
    const y = 8 + i * 28, w = (r.r2026 / top) * 180;
    const g = document.createElementNS(NS, "g");
    g.setAttribute("tabindex", "0");
    g.setAttribute("aria-label", `${r.region}: ${r.r2026} reports in 2026, ${r.r2025} in 2025`);
    g.innerHTML = `<text class="bb-axis" x="90" y="${y + 14}" text-anchor="end">${esc(r.region)}</text><rect x="96" y="${y}" width="${w}" height="20" rx="2" fill="var(--chart-1)"/><text class="bb-axis" x="${100 + w}" y="${y + 14}">${fmt.num(r.r2026)}</text>`;
    g.addEventListener("pointermove", (e) => tip.show(html(r), e.clientX, e.clientY));
    g.addEventListener("pointerleave", () => tip.hide());
    g.addEventListener("focus", () => tip.showFor(g.querySelector("rect"), html(r)));
    g.addEventListener("blur", () => tip.hide());
    svg.append(g);
  });
}

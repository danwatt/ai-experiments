---
title: Columns and bars
summary: Compares amounts across names or periods: plain, stacked, side by side, or above and below zero.
keywords: bar chart, column chart, barChart, stackedColumns, seriesRows, grouped, diverging, horizontal, anomaly
js: bluebonnet-marks.js: barChart, stackedColumns, seriesRows
needs: charts
related: components/bars, components/stacked-bars, components/diverging-bars, charts/slope-and-dumbbell, charts/annotations
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true" style="font-family:var(--font-ui)"><g font-size="11" fill="var(--ink-muted)" text-anchor="end"><text x="58" y="21">Pecos</text><text x="58" y="45">Brazoria</text><text x="58" y="69">Reeves</text><text x="58" y="93">Wharton</text></g><g fill="var(--chart-1)"><rect x="64" y="10" width="140" height="15" rx="2"/><rect x="64" y="34" width="68" height="15" rx="2"/><rect x="64" y="58" width="57" height="15" rx="2"/><rect x="64" y="82" width="54" height="15" rx="2"/></g><path d="M64 4V103" stroke="var(--line-strong)"/></svg>
```

```html demo plain
<figure class="bb-chart" id="fig-counties">
  <h2 class="bb-chart__title">Pecos County has twice as much planned power as any other county</h2>
  <p class="bb-chart__note">Power plants and batteries asking to join the ERCOT grid, in gigawatts, November 2026. The eight counties with the most.</p>
  <div class="bb-chart__plot" id="counties" style="--bb-plot-h:300px" data-label="Planned power by county. Pecos has 22.3 gigawatts, Brazoria 10.8, and six others 7.5 to 9.1."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/mp/data-products/data-product-details?id=PG7-200-ER">ERCOT GIS report</a></p>
</figure>
```
```js run
import { barChart, chart, figureData, tipText, valueAxis } from "./dist/1.2/bluebonnet-marks.js";

const counties = [["Pecos", 22.3], ["Brazoria", 10.8], ["Reeves", 9.1], ["Wharton", 8.6],
  ["Cameron", 8.5], ["Wilbarger", 8.5], ["Milam", 8.4], ["Jack", 8.0]].map(([county, gw]) => ({ county, gw }));

chart("counties", barChart(counties, {
  x: "gw", y: "county", horizontal: true,
  labels: (v) => v.toFixed(1),
  valueAxis: valueAxis({ label: "Gigawatts" }),
  tip: tipText((d) => `${d.county} County: ${d.gw.toFixed(1)} gigawatts`),
}));
figureData("fig-counties", counties, [
  { key: "county", label: "County" },
  { key: "gw", label: "Gigawatts", numeric: true, format: (v) => v.toFixed(1) },
], { caption: "Planned power by county", name: "planned-power" });
```

## When to use

- To compare one number across names. Run the bars sideways, so the names read level, and sort them.
- To show amounts for a few periods. Use upright columns.
- To show parts of each total, when the totals matter too. Stack them.

## When not to use

- For up to about fifteen bars with no axis or tip. [Bars in HTML](page:components/bars) are lighter, and their text wraps.
- For a trend over many years. Use a [line](page:charts/line) or an [area](page:charts/area).
- For a before and after across many names. Use a [slope or dumbbell chart](page:charts/slope-and-dumbbell).
- For parts of one total. Use a [stacked bar](page:components/stacked-bars).

## Stacked columns over time

`stackedColumns()` takes a list of series that share their x values. It writes a tip with every part and the total. Give it `selected` and `chart()` an `onPick`, and the reader can pick a column.

```html demo plain
<figure class="bb-chart" id="fig-queue">
  <h3 class="bb-chart__title">Batteries passed solar in the line to join the grid in 2024</h3>
  <p class="bb-chart__note">Power asking to join the ERCOT grid, in gigawatts, each December. Click a column to pick a year.</p>
  <p class="bb-chart__note" id="queue-year" role="status"></p>
  <div class="bb-legend bb-legend--inline" id="queue-key"></div>
  <div class="bb-chart__plot" id="queue" style="--bb-plot-h:280px"></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/mp/data-products/data-product-details?id=PG7-200-ER">ERCOT GIS report</a></p>
</figure>
```
```js run
import { legend, palette } from "./dist/1.2/bluebonnet-charts.js";
import { chart, figureData, seriesRows, stackedColumns } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
const series = [
  { label: "Battery", color: palette[0], values: [2.3, 7.8, 23.6, 51.4, 82.8, 127.1, 160.0, 175.5] },
  { label: "Solar", color: palette[1], values: [40.7, 67.8, 88.0, 103.9, 123.3, 145.7, 154.5, 161.8] },
  { label: "Wind", color: palette[2], values: [39.6, 30.2, 23.6, 21.9, 23.9, 34.6, 34.5, 46.2] },
  { label: "Gas", color: palette[3], values: [9.2, 5.6, 7.2, 18.4, 12.9, 15.5, 27.6, 53.7] },
];
const long = seriesRows(years, series);
legend("queue-key", long.color);

function draw(year) {
  const i = years.indexOf(year);
  document.getElementById("queue-year").textContent =
    `${year}: ${fmt.num(series[0].values[i])} gigawatts of batteries, ${fmt.num(series[1].values[i])} of solar.`;
  chart("queue", stackedColumns(years, series, { selected: year, format: (v) => fmt.num(v), axisLabel: "Gigawatts" }), {
    label: "Power asking to join the ERCOT grid by type, stacked, December 2018 to December 2025",
    onPick: (d) => draw(d.x),
  });
}
draw(2025);

// one row per value, for the table and the CSV
figureData("fig-queue", long.rows, [
  { key: "x", label: "Year" }, { key: "label", label: "Type" },
  { key: "value", label: "Gigawatts", numeric: true },
], { caption: "Power asking to join the ERCOT grid", name: "ercot-queue" });
```

- The first series sits at the bottom, on the flat base. Put the one the reader should compare there.
- Zero, negative and missing values are left out, and the column keeps its place.
- For one plain series, pass `stack: false`.

## Side by side

`group: true` sets the values for each name next to each other. Two or three per name is the limit. Give the earlier period the context gray, so the eye goes to the newer one.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Patient revenue nearly doubled at University Health and JPS</h3>
  <p class="bb-chart__note">Net patient revenue in millions of dollars, by fiscal year. Four Texas hospital districts.</p>
  <div class="bb-legend bb-legend--inline" id="hospital-key"></div>
  <div class="bb-chart__plot" id="hospitals" style="--bb-plot-h:280px" data-label="Net patient revenue in 2019 and 2024 at four Texas hospital districts"></div>
  <p class="bb-chart__source">Source: <a href="https://data.cms.gov/provider-compliance/cost-reports/hospital-provider-cost-report">Medicare cost reports</a></p>
</figure>
```
```js run
import { legend, story } from "./dist/1.2/bluebonnet-charts.js";
import { barChart, chart, tipText, valueAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const revenue = { "University Health": [740, 1459], Parkland: [888, 1173], JPS: [419, 795], "Harris Health": [591, 748] };
const rows = Object.entries(revenue).flatMap(([district, [a, b]]) => [
  { district, year: "2019", usd: a }, { district, year: "2024", usd: b }]);
const colors = { domain: ["2019", "2024"], range: [story.context, "var(--chart-1)"] };

legend("hospital-key", colors);
chart("hospitals", barChart(rows, {
  x: "district", y: "usd", z: "year", group: true, color: colors,
  labels: (v) => fmt.num(v),
  valueAxis: valueAxis({ label: "Millions of dollars", format: (v) => fmt.num(v) }),
  tip: tipText((d) => `${d.district}, ${d.year}: $${fmt.num(d.usd)} million`),
}));
```

## Above and below a normal

For values around a real center, `zero: true` draws the base line, and a [diverging ramp](page:charts/choosing-colors#ramps) colors each bar by how far it is from it. `diverging` runs from paintbrush to bluebonnet, so turn it around to make warm years red.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Texas hasn’t had a cooler year than its 20th-century average since 1997</h3>
  <p class="bb-chart__note">Yearly average temperature compared with the 1901 to 2000 average of 64.6°F, 1990 to 2025</p>
  <div class="bb-chart__plot" id="warmth" style="--bb-plot-h:260px" data-label="Texas yearly temperature compared with the 1901 to 2000 average. Three years in the 1990s are below it, and every year since 1998 is above."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/statewide/time-series/41/tavg/12/12/1895-2025">NOAA, Climate at a Glance</a></p>
</figure>
```
```js run
import { scaleThreshold } from "d3-scale";
import { diverging } from "./dist/1.2/bluebonnet-charts.js";
import { barChart, chart, slots, tipText, valueAxis, yearTicks } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const degrees = [65.6, 64.8, 64.4, 64.1, 65.6, 65.2, 65.4, 63.9, 67.0, 66.6, 66.5, 65.7, 65.0, 65.5, 65.2, 66.0, 67.1, 64.8,
  65.5, 65.8, 65.1, 67.3, 67.8, 65.1, 64.8, 65.8, 67.2, 67.3, 66.0, 65.9, 66.9, 66.2, 66.5, 68.1, 68.6, 67.8];
const rows = degrees.map((f, i) => ({ year: String(1990 + i), f, diff: f - 64.6 }));
const years = rows.map((d) => d.year);

chart("warmth", barChart(rows, {
  x: "year", y: "diff", z: "diff", zero: true,
  color: { scale: scaleThreshold, domain: [-2, -1, -0.25, 0.25, 1, 2], range: [...diverging].reverse() },
  valueAxis: valueAxis({ label: "Degrees from average", format: (v) => fmt.change(v, { digits: 0, zero: "0" }) }),
  bandAxis: ({ width }) => slots(years, { axis: { ticks: { values: yearTicks(1990, 2025, { width }).map(String) } } }),
  tip: tipText((d) => `${d.year}: ${d.f}°F, ${fmt.change(d.diff, { digits: 1 })}° from average`),
}));
```

`slots()` keeps a place for every name in the list, so a year with no data leaves a hole. Without it the bars close up and the gap is hidden. `barChart()` does the same with `domain`.

## Drawing them well

- The value axis starts at zero, always. A bar's length is the number.
- Sort sideways bars by value. Keep periods and age groups in their own order.
- One color for one series. Pass `fill` a function to pick one bar out in `story.focus` and leave the rest in `story.context`.
- With `labels`, the axis can go: pass a value axis with `axis: false`. The tip and table keep the exact values.
- Mark estimated bars with a [hatched fill](page:charts/annotations#estimates).

## Accessibility

- Name the largest and the range in `data-label`.
- Put values at the bar ends when there is room, so nobody has to hover to read a number.
- Arrow keys move between bars and show the tip. With `onPick`, Enter or Space picks one, and a `role="status"` line says what changed.

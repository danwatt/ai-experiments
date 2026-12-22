---
title: Scatter plot
nav: Scatter
summary: Shows whether two numbers go together, and which places don't fit the pattern.
keywords: scatterplot, correlation, bubble, scatterChart, log scale, scaleSqrt, outlier
js: bluebonnet-marks.js: scatterChart
needs: charts
related: charts/axes, charts/choosing-colors, charts/annotations, charts/columns-and-bars
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true" style="font-family:var(--font-ui)"><path d="M16 6V96H212" fill="none" stroke="var(--line-strong)"/><g fill="var(--chart-context)"><circle cx="38" cy="62" r="4"/><circle cx="48" cy="80" r="4"/><circle cx="56" cy="58" r="4"/><circle cx="76" cy="72" r="4"/><circle cx="84" cy="84" r="4"/><circle cx="96" cy="66" r="4"/><circle cx="112" cy="78" r="4"/><circle cx="128" cy="60" r="4"/><circle cx="150" cy="68" r="4"/><circle cx="176" cy="52" r="4"/><circle cx="198" cy="66" r="4"/></g><circle cx="44" cy="24" r="6" fill="var(--chart-focus)"/><text x="54" y="28" font-size="11" font-weight="600" fill="var(--ink)">Cameron</text></svg>
```

```html demo plain
<figure class="bb-chart" id="fig-jail">
  <h2 class="bb-chart__title">Cameron County jails people at twice the rate of the typical large county</h2>
  <p class="bb-chart__note">People in county jail per 1,000 residents, November 2026, against population. The 16 largest counties. Click a dot to name it.</p>
  <div class="bb-chart__plot" id="jail" style="--bb-plot-h:320px" data-label="Jail rate against population for the 16 largest Texas counties. The rate doesn’t rise with size. Cameron is highest at 3.5 per 1,000."></div>
  <p class="bb-chart__source">Sources: <a href="https://www.tcjs.state.tx.us/population-reports/">Texas Commission on Jail Standards</a>, <a href="https://www.census.gov/programs-surveys/popest.html">Census Bureau</a></p>
</figure>
```
```js run
import { chart, figureData, scaleLog, scatterChart, tipRows, valueAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const rows = [["Harris", 5009302, 1.65], ["Dallas", 2656028, 2.43], ["Tarrant", 2230708, 1.82], ["Bexar", 2127737, 2.12],
  ["Travis", 1363767, 1.69], ["Collin", 1254658, 0.98], ["Denton", 1045120, 1.19], ["Fort Bend", 958434, 0.89],
  ["Hidalgo", 914820, 1.77], ["El Paso", 875784, 2.21], ["Montgomery", 749613, 1.44], ["Williamson", 727480, 0.90],
  ["Cameron", 431874, 3.50], ["Brazoria", 413224, 2.36], ["Bell", 399578, 3.11], ["Galveston", 367407, 2.82],
].map(([county, people, rate]) => ({ county, people, rate }));
const people = scaleLog().domain([3e5, 6e6]);

function draw(county) {
  chart("jail", scatterChart(rows, {
    x: "people", y: "rate", id: "county", focus: county, label: (d) => d.county, r: 5,
    xAxis: { scale: people, grid: true, axis: { label: "Residents (log scale)", ticks: { values: people.ticks(), format: (v) => fmt.tick(v) } } },
    yAxis: valueAxis({ domain: [0, 4], label: "In jail per 1,000" }),
    tip: tipRows((d) => ({ title: `${d.county} County`, rows: [["In jail per 1,000", d.rate.toFixed(2)], ["Residents", fmt.num(d.people)]] })),
  }), { onPick: (d) => draw(d.county) });
}
draw("Cameron");

figureData("fig-jail", rows, [
  { key: "county", label: "County" },
  { key: "people", label: "Residents", numeric: true, format: (v) => fmt.num(v) },
  { key: "rate", label: "In jail per 1,000", numeric: true, format: (v) => v.toFixed(2) },
], { caption: "Jail rate and population", name: "jail-rate" });
```

## When to use

- When each row has two numbers and the question is whether they move together.
- To find the rows that don't fit. Name them on the chart.

## When not to use

- When one of the numbers is time. Use a [line chart](page:charts/line).
- To rank places by one number. Use [bars](page:charts/columns-and-bars).
- When the reader needs to find their own county among hundreds of dots. Add a [search box](page:components/search) that sets `focus`, or use a [map](page:maps).

## Dot size and groups

A dot's area should follow the value, not its width. `scaleSqrt()` does that when you pass its result to `r`. Color up to three groups with `z` and `color`. Dots of near colors get mixed up when they sit apart, so stop at three plus a gray for the rest.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Border counties don’t share one jail rate</h3>
  <p class="bb-chart__note">People in county jail per 1,000 residents, November 2026, against population. A dot’s area shows how many people are in jail.</p>
  <div class="bb-legend bb-legend--inline" id="size-key"></div>
  <div class="bb-chart__plot" id="sizes" style="--bb-plot-h:320px" data-label="Jail rate against population for ten large Texas counties, with dots sized by people in jail and border counties picked out"></div>
  <p class="bb-chart__source">Sources: <a href="https://www.tcjs.state.tx.us/population-reports/">Texas Commission on Jail Standards</a>, <a href="https://www.census.gov/programs-surveys/popest.html">Census Bureau</a></p>
</figure>
```
```js run
import { legend, story } from "./dist/1.2/bluebonnet-charts.js";
import { chart, scaleLog, scaleSqrt, scatterChart, tipRows, valueAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const border = new Set(["El Paso", "Hidalgo", "Cameron"]);
const rows = [["Harris", 5009302, 8288], ["Dallas", 2656028, 6449], ["Tarrant", 2230708, 4063], ["Bexar", 2127737, 4520],
  ["Travis", 1363767, 2302], ["Collin", 1254658, 1235], ["Hidalgo", 914820, 1621], ["El Paso", 875784, 1938],
  ["Cameron", 431874, 1510], ["Bell", 399578, 1243],
].map(([county, people, jailed]) => ({
  county, people, jailed, rate: jailed / people * 1000, group: border.has(county) ? "On the border" : "Elsewhere" }));
const colors = { domain: ["On the border", "Elsewhere"], range: ["var(--chart-1)", story.context] };
const people = scaleLog().domain([3e5, 7e6]);
const radius = scaleSqrt().domain([0, 8288]).range([0, 26]);

legend("size-key", colors, { shape: "dot" });
chart("sizes", scatterChart(rows, {
  x: "people", y: "rate", id: "county", z: "group", color: colors,
  r: (d) => radius(d.jailed), fillOpacity: 0.7, stroke: "var(--surface)", strokeWidth: 1,
  xAxis: { scale: people, grid: true, axis: { label: "Residents (log scale)", ticks: { values: people.ticks(), format: (v) => fmt.tick(v) } } },
  yAxis: valueAxis({ domain: [0, 4], label: "In jail per 1,000" }),
  tip: tipRows((d) => ({ title: `${d.county} County`, rows: [["In jail", fmt.num(d.jailed)], ["Per 1,000 residents", d.rate.toFixed(2)]] })),
}));
```

## Reading it well

- Put the cause, or the thing you'd sort by, across the bottom.
- Use a [log scale](page:charts/axes#log-and-square-root-scales) for populations, incomes and other values that span powers of ten, and say so in the axis label.
- Label the one or two dots the text is about. `focus` with `label` draws one, and [callouts](page:charts/annotations) add more.
- With hundreds of dots, use `r: 3` and a lower `fillOpacity`, so crowding shows as a darker patch.
- Two numbers that move together don't show that one causes the other. Don't let the title say so.

## Accessibility

- Say in `data-label` whether there is a pattern, and name the rows that break it.
- Color or size is never the only way to know a dot. The tip and the table name each one.
- Arrow keys move between dots. With `onPick`, Enter or Space picks one.

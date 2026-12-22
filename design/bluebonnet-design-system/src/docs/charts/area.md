---
title: Area chart
nav: Area
summary: Shows how a total and the parts that make it up changed over time.
keywords: stacked area, areaChart, composition, share, over time
js: bluebonnet-marks.js: areaChart
needs: charts
related: charts/columns-and-bars, charts/line, charts/choosing-colors, components/stacked-bars
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true"><g stroke="var(--surface)" stroke-width="1.5"><path d="M10 60L70 58L140 50L210 44V96H10Z" fill="var(--chart-1)"/><path d="M10 46L70 42L140 34L210 30V44L140 50L70 58L10 60Z" fill="var(--chart-2)"/><path d="M10 44L70 36L140 22L210 8V30L140 34L70 42L10 46Z" fill="var(--chart-3)"/></g><path d="M10 96H210" stroke="var(--line-strong)"/></svg>
```

```html demo plain
<figure class="bb-chart" id="fig-mix">
  <h2 class="bb-chart__title">Wind and solar went from 12% to 37% of ERCOT’s electricity</h2>
  <p class="bb-chart__note">Electricity made on the ERCOT grid by source, in terawatt-hours a year, 2015 to 2025. Leaves out small sources.</p>
  <div class="bb-legend bb-legend--inline" id="mix-key"></div>
  <div class="bb-chart__plot" id="mix" style="--bb-plot-h:300px" data-label="Electricity on the ERCOT grid by source, stacked, 2015 to 2025. The total grows from 346 to 488 terawatt-hours, mostly from wind and solar."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a></p>
</figure>
```
```js run
import { categorical, legend } from "./dist/1.2/bluebonnet-charts.js";
import { areaChart, chart, figureData, tipRows, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const fuels = {
  Gas: [167.9, 153.5, 138.8, 167.2, 181.8, 173.8, 164.4, 183.0, 200.4, 204.4, 200.6],
  Coal: [97.7, 101.1, 115.1, 93.2, 77.9, 68.5, 74.8, 71.5, 61.7, 58.3, 63.0],
  Nuclear: [39.4, 42.1, 38.5, 41.1, 41.3, 41.5, 40.3, 41.7, 40.7, 38.7, 41.9],
  Wind: [40.8, 53.1, 62.2, 69.8, 76.7, 87.1, 95.4, 107.3, 108.0, 111.7, 114.9],
  Solar: [0.4, 0.8, 2.3, 3.2, 4.4, 8.7, 15.7, 24.2, 32.4, 48.2, 67.8],
};
const names = Object.keys(fuels);
const colors = categorical(names);
const rows = names.flatMap((fuel) => fuels[fuel].map((twh, i) => ({ fuel, year: 2015 + i, twh })));

legend("mix-key", colors);
chart("mix", areaChart(rows, {
  x: "year", y: "twh", z: "fuel", stack: names, color: colors,
  xAxis: ({ width }) => yearAxis(2015, 2025, { width }),
  yAxis: valueAxis({ label: "Terawatt-hours" }),
  // the top area first, then the total
  tip: tipRows((d) => ({
    title: d.year,
    rows: [
      ...names.map((fuel, i) => [fuel, fmt.num(fuels[fuel][d.year - 2015]), colors.range[i]]).reverse(),
      ["Total", fmt.num(names.reduce((sum, fuel) => sum + fuels[fuel][d.year - 2015], 0))],
    ],
  })),
}));
figureData("fig-mix", rows, [
  { key: "year", label: "Year" }, { key: "fuel", label: "Source" },
  { key: "twh", label: "Terawatt-hours", numeric: true },
], { caption: "Electricity made on the ERCOT grid by source", name: "ercot-mix" });
```

## When to use

- When the total and its makeup both matter, over a dozen or more points in time.
- For one quantity whose size is the story, such as how many people are held.

## When not to use

- To compare the parts with each other. Only the bottom one has a flat base. Use [lines](page:charts/line).
- For fewer than about ten points in time, or when the reader picks a year. Use [stacked columns](page:charts/columns-and-bars).
- For values that go below zero. Use [columns](page:charts/columns-and-bars#above-and-below-a-normal).
- For one total at one moment. Use a [stacked bar](page:components/stacked-bars).

## One series

Leave out `z`. The area starts at zero, so its height is honest.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Texas prisons held almost twelve times as many people in 2000 as in 1970</h3>
  <p class="bb-chart__note">People in Texas prisons at the end of the year, every five years, 1970 to 2020</p>
  <div class="bb-chart__plot" id="prison" style="--bb-plot-h:240px" data-label="People in Texas prisons, 1970 to 2020, rising from 14,331 to a high near 174,000 in 2010"></div>
  <p class="bb-chart__source">Source: <a href="https://github.com/vera-institute/incarceration-trends">Vera Institute, Incarceration Trends</a></p>
</figure>
```
```js run
import { areaChart, chart, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const held = [14331, 19053, 29892, 37532, 50042, 127766, 166719, 169003, 173649, 163909, 135906]
  .map((people, i) => ({ year: 1970 + i * 5, people }));

chart("prison", areaChart(held, {
  x: "year", y: "people",
  xAxis: yearAxis(1970, 2020, { step: 10 }),
  yAxis: valueAxis({ label: "People", format: (v) => fmt.num(v) }),
  tip: tipText((d) => `${d.year}: ${fmt.num(d.people)} people`),
}));
```

## Ordering and coloring the areas

- Put the area the reader should follow at the bottom, where its edge is level. Put steady ones below those that swing.
- Keep that order in the legend and tip. The tip above lists the top area first, to match the picture.
- Fold small parts into "Other", last, with `categorical(names, { other: "Other" })`.
- A stack may use slots 9 to 12 with `{ extended: true }`. See [choosing colors](page:charts/choosing-colors#more-than-eight).
- For shares, divide each value by its year's total before you draw, and fix the axis with `valueAxis({ domain: [0, 100] })`. Say in the note that the total isn't shown.

## Accessibility

- The areas are told apart by color, so give a legend, a tip that names each one, and a data table.
- Say what the total does in `data-label`, and which part drives it.
- Arrow keys move through the points and show the tip.

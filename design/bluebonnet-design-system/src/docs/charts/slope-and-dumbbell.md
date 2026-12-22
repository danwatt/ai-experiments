---
title: Slope and dumbbell charts
nav: Slope and dumbbell
summary: Compare two moments or two groups across several names, with the change between them drawn in.
keywords: before and after, slopegraph, slopeChart, dumbbellChart, change, gap, two years
js: bluebonnet-marks.js: slopeChart, dumbbellChart
needs: charts
related: charts/columns-and-bars, charts/line, components/diverging-bars, components/table-from-rows
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true" style="font-family:var(--font-ui)"><g stroke="var(--line)"><path d="M50 8V102M160 8V102"/></g><g stroke-width="2" stroke="var(--chart-context)"><path d="M50 26L160 16"/><path d="M50 74L160 48"/><path d="M50 78L160 76"/></g><path d="M50 48L160 66" stroke-width="2.5" stroke="var(--chart-focus)"/><g fill="var(--chart-focus)"><circle cx="50" cy="48" r="3.5"/><circle cx="160" cy="66" r="3.5"/></g><g font-size="10" fill="var(--ink-muted)"><text x="44" y="51" text-anchor="end">Coal 98</text><text x="166" y="69">Coal 63</text></g></svg>
```

```html demo plain
<figure class="bb-chart" id="fig-slope">
  <h2 class="bb-chart__title">Coal is the only large source that shrank in ten years</h2>
  <p class="bb-chart__note">Electricity made on the ERCOT grid, in terawatt-hours, 2015 and 2025</p>
  <div class="bb-chart__plot" id="slope" style="--bb-plot-h:320px" data-label="Electricity by source in 2015 and 2025. Coal falls from 98 to 63 terawatt-hours. Gas, wind, solar and nuclear rise."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a></p>
</figure>
```
```js run
import { chart, figureData, slopeChart } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const fuels = [
  { fuel: "Gas", y2015: 167.9, y2025: 200.6 }, { fuel: "Coal", y2015: 97.7, y2025: 63.0 },
  { fuel: "Wind", y2015: 40.8, y2025: 114.9 }, { fuel: "Nuclear", y2015: 39.4, y2025: 41.9 },
  { fuel: "Solar", y2015: 0.4, y2025: 67.8 },
];
chart("slope", slopeChart(fuels, {
  label: "fuel", before: "y2015", after: "y2025", names: ["2015", "2025"],
  focus: "Coal", format: (v) => fmt.num(v), margin: 90,
}));
figureData("fig-slope", fuels, [
  { key: "fuel", label: "Source" },
  { key: "y2015", label: "2015", numeric: true, format: (v) => fmt.num(v, { digits: 1 }) },
  { key: "y2025", label: "2025", numeric: true, format: (v) => fmt.num(v, { digits: 1 }) },
  { key: (r) => r.y2025 - r.y2015, label: "Change", numeric: true, format: (v) => fmt.change(v, { digits: 1 }) },
], { caption: "Terawatt-hours by source", name: "ercot-2015-2025" });
```

## When to use

- A slope chart, for two moments when direction and order are the story: who rose, who fell, who passed whom.
- A dumbbell, for the gap between two values on many names, or two groups at one moment.

## When not to use

- When the years between matter. Two points hide them. Use a [line chart](page:charts/line).
- When only the size of the change matters. Use [diverging bars](page:components/diverging-bars).
- For more than about ten slopes. The labels run into each other. Use a dumbbell, or a [table](page:components/table-from-rows).

## Dumbbell

An open dot for the first value, a filled one for the second. Sort the rows by the change, or by one of the values, before you pass them in.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Houston’s violent crime rate fell the most after 2020</h3>
  <p class="bb-chart__note">Violent crimes reported per 100,000 residents, 2020 and 2025. Sorted by how much the rate fell.</p>
  <div class="bb-legend bb-legend--inline" id="gap-key"></div>
  <div class="bb-chart__plot" id="gap" style="--bb-plot-h:300px" data-label="Violent crime rate in 2020 and 2025 in six Texas cities. All six fell. Houston fell from 1,275 to 888."></div>
  <p class="bb-chart__source">Source: <a href="https://cde.ucr.cjis.gov/">FBI Crime Data Explorer</a></p>
</figure>
```
```js run
import { legend, story } from "./dist/1.2/bluebonnet-charts.js";
import { chart, dumbbellChart } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const cities = [["Houston", 1275, 888], ["Dallas", 900, 577], ["San Antonio", 745, 533],
  ["Fort Worth", 569, 375], ["Austin", 492, 424], ["El Paso", 323, 288],
].map(([city, y2020, y2025]) => ({ city, y2020, y2025 }));

legend("gap-key", [
  { label: "2020", color: story.context, shape: "ring" },
  { label: "2025", color: "var(--chart-1)", shape: "dot" },
]);
chart("gap", dumbbellChart(cities, {
  label: "city", a: "y2020", b: "y2025", names: ["2020", "2025"], focus: "Houston",
  format: (v) => fmt.num(v), axisLabel: "Violent crimes per 100,000 residents",
}));
```

## Drawing them well

- Leave `focus` out only when every row matters equally. Then every line or second dot takes chart-1.
- In a slope chart the label holds the name and value, so there is no axis. Give long names more `margin`.
- Names that finish close together are moved apart a little. The dot stays at the true value.
- On a phone a slope chart needs short names. A dumbbell copes better with long ones.

## Accessibility

- Say in `data-label` how many rose and fell, and the values for the row the title names.
- The open and filled dots differ by shape as well as color. Say which is which in the axis label or a legend.
- The data table should have a change column. It is the number people look for.

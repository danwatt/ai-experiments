---
title: Heat strip
summary: Rows of colored cells on one time axis, for a long run of numbers split a few ways.
keywords: heatmap, warming stripes, heat map, calendar, cells, robustDomain
classes: bb-heatstrip
js: bluebonnet-report.js: heatStrip
needs: charts
related: charts/choosing-colors, charts/tips-and-legends, charts/small-multiples, maps/legends-and-panel
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true" style="font-family:var(--font-ui)"><g font-size="11" fill="var(--ink-muted)"><text x="4" y="29">Year</text><text x="4" y="59">Winter</text><text x="4" y="83">Summer</text></g><g><rect x="54" y="10" width="26" height="30" fill="var(--chart-div-5)"/><rect x="80" y="10" width="26" height="30" fill="var(--chart-div-4)"/><rect x="106" y="10" width="26" height="30" fill="var(--chart-div-3)"/><rect x="132" y="10" width="26" height="30" fill="var(--chart-div-3)"/><rect x="158" y="10" width="26" height="30" fill="var(--chart-div-2)"/><rect x="184" y="10" width="26" height="30" fill="var(--chart-div-1)"/><rect x="54" y="46" width="26" height="18" fill="var(--chart-div-4)"/><rect x="80" y="46" width="26" height="18" fill="var(--chart-div-5)"/><rect x="106" y="46" width="26" height="18" fill="var(--chart-div-3)"/><rect x="132" y="46" width="26" height="18" fill="var(--chart-div-2)"/><rect x="158" y="46" width="26" height="18" fill="var(--chart-div-3)"/><rect x="184" y="46" width="26" height="18" fill="var(--chart-div-2)"/><rect x="54" y="70" width="26" height="18" fill="var(--chart-div-5)"/><rect x="80" y="70" width="26" height="18" fill="var(--chart-div-3)"/><rect x="106" y="70" width="26" height="18" fill="var(--chart-div-4)"/><rect x="132" y="70" width="26" height="18" fill="var(--chart-div-3)"/><rect x="158" y="70" width="26" height="18" fill="var(--chart-div-1)"/><rect x="184" y="70" width="26" height="18" fill="var(--chart-div-2)"/></g></svg>
```

```html demo plain
<figure class="bb-chart">
  <h2 class="bb-chart__title">Since 2016, each season has been cooler than average only once</h2>
  <p class="bb-chart__note">Texas temperature by season, 1990 to 2025, compared with that season’s 1901 to 2000 average</p>
  <div class="bb-chart__plot" id="seasons"></div>
  <div class="bb-heatstrip__foot" id="seasons-key"></div>
  <p class="bb-chart__source">Source: <a href="https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/statewide/time-series/41/tavg/12/12/1895-2025">NOAA, Climate at a Glance</a></p>
</figure>
```
```js run
import { continuous, rampLegend } from "./dist/1.2/bluebonnet-map.js";
import { fmt, heatStrip, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const rows = [
  { key: "year", label: "Whole year", base: 64.6, size: "lg", values: [65.6, 64.8, 64.4, 64.1, 65.6, 65.2, 65.4, 63.9, 67.0, 66.6, 66.5, 65.7, 65.0, 65.5, 65.2, 66.0, 67.1, 64.8, 65.5, 65.8, 65.1, 67.3, 67.8, 65.1, 64.8, 65.8, 67.2, 67.3, 66.0, 65.9, 66.9, 66.2, 66.5, 68.1, 68.6, 67.8] },
  { key: "winter", label: "Winter", base: 47.3, gap: true, values: [47.7, 47.2, 49.2, 47.8, 48.3, 50.6, 49.2, 47.9, 48.9, 51.7, 52.1, 46.1, 48.4, 47.4, 48.5, 50.1, 50.1, 46.7, 49.5, 50.5, 43.8, 47.6, 49.4, 50.2, 45.9, 47.6, 50.8, 52.9, 48.0, 49.1, 50.3, 46.6, 50.2, 51.2, 50.8, 49.6] },
  { key: "spring", label: "Spring", base: 64.5, values: [64.9, 67.0, 64.3, 63.2, 65.0, 64.2, 65.4, 63.2, 65.1, 65.8, 68.1, 65.1, 66.2, 66.5, 66.6, 64.2, 69.2, 65.0, 66.0, 66.0, 64.5, 68.7, 69.6, 64.2, 64.1, 64.8, 66.3, 67.6, 67.6, 64.4, 67.6, 65.0, 67.9, 66.3, 68.4, 68.6] },
  { key: "summer", label: "Summer", base: 81.3, values: [81.3, 80.2, 79.2, 81.7, 82.2, 80.8, 81.7, 80.7, 84.2, 81.8, 82.3, 82.9, 81.4, 81.2, 79.5, 81.4, 82.6, 79.6, 81.8, 83.0, 82.8, 86.8, 83.2, 82.1, 81.6, 81.9, 82.3, 81.6, 83.8, 82.6, 83.4, 81.0, 84.8, 85.4, 83.9, 82.3] },
  { key: "fall", label: "Fall", base: 65.5, values: [66.4, 63.5, 65.1, 63.5, 66.4, 65.9, 65.2, 65.5, 68.8, 67.1, 65.5, 66.4, 64.6, 66.4, 66.9, 68.3, 66.3, 67.8, 65.2, 65.2, 67.2, 67.2, 67.2, 65.9, 65.8, 68.6, 69.8, 67.8, 64.5, 66.6, 66.9, 68.4, 66.1, 68.9, 70.4, 70.6] },
];
// blue for cooler, red for warmer
const ramp = continuous([-4, 4], { scheme: "diverging", reverse: true });

heatStrip(document.getElementById("seasons"), {
  rows, start: 1990, ticks: [1990, 2000, 2010, 2020],
  color: (v, row) => ramp.color(v - row.base),
  tip: (row, i) => tipHTML({
    title: `${row.label}, ${1990 + i}`,
    value: fmt.change(row.values[i] - row.base, { unit: "°F" }),
    sub: `${row.values[i]}°F, against an average of ${row.base}°F`,
  }),
  label: "Texas temperature by season, 1990 to 2025, blue for cooler than average and red for warmer",
});
rampLegend(document.getElementById("seasons-key"), {
  title: "Degrees Fahrenheit from average", continuous: ramp, format: (v) => fmt.change(v, { digits: 0, zero: "0" }), noData: false,
});
```

## When to use

- For thirty or more periods and up to about a dozen rows, when the pattern matters more than any one value.
- When lines for the same numbers would tangle.

## When not to use

- When the reader needs to compare sizes. People judge length far better than color. Use a [line](page:charts/line) or [columns](page:charts/columns-and-bars).
- For places. Use a [map](page:maps).
- When most cells would be about the same color. Nothing shows.

## Rows the reader can pick

With `onSelect`, the labels are buttons and the strip works as a picker for another chart or a line of text. `selected` outlines a row. Put `heatStrip()` in a draw function and call it again on every pick.

Here one month in 2021 is more than five times higher than any other. Colored from lowest to highest, it would leave the rest pale. `robustDomain()` ends the ramp at the 98th percentile, so ordinary months keep their contrast and the odd one takes the darkest color.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">August prices jumped in 2019 and 2023</h3>
  <p class="bb-chart__note">Average day-ahead price on the ERCOT grid, in dollars per megawatt-hour, months 1 to 12 of 2019 to 2024. February 2021, the month of Winter Storm Uri, was $1,483. Pick a year.</p>
  <p class="bb-chart__note" id="prices-year" role="status"></p>
  <div class="bb-chart__plot" id="prices"></div>
  <div class="bb-heatstrip__foot" id="prices-key"></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/mp/data-products/data-product-details?id=NP4-180-ER">ERCOT day-ahead prices</a>, hub average</p>
</figure>
```
```js run
import { robustDomain } from "./dist/1.2/bluebonnet-charts.js";
import { continuous, rampLegend } from "./dist/1.2/bluebonnet-map.js";
import { fmt, heatStrip, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const prices = {
  2019: [25, 21, 27, 22, 24, 25, 30, 126, 80, 28, 23, 19], 2020: [17, 18, 22, 20, 18, 19, 23, 39, 19, 23, 23, 20],
  2021: [21, 1483, 20, 30, 25, 41, 41, 40, 44, 51, 39, 28], 2022: [32, 37, 36, 52, 86, 82, 120, 99, 70, 48, 44, 64],
  2023: [24, 21, 25, 24, 29, 72, 56, 261, 70, 33, 31, 21], 2024: [44, 14, 22, 23, 45, 30, 23, 36, 24, 26, 23, 25],
};
const rows = Object.entries(prices).map(([year, values]) => ({ key: year, label: year, values }));
const ramp = continuous(robustDomain(Object.values(prices).flat()));

function draw(year) {
  const top = Math.max(...prices[year]);
  document.getElementById("prices-year").textContent = `${year}: highest in ${months[prices[year].indexOf(top)]}, at $${fmt.num(top)}.`;
  heatStrip(document.getElementById("prices"), {
    rows, start: 1, ticks: [1, 4, 7, 10], selected: year, onSelect: draw,
    color: (v) => ramp.color(v),
    tip: (row, i) => tipHTML({ title: `${months[i]} ${row.label}`, value: `$${fmt.num(row.values[i])}` }),
    label: "Electricity price by month, one row a year, darker for higher",
  });
}
draw("2023");
rampLegend(document.getElementById("prices-key"), {
  title: "Dollars per megawatt-hour", continuous: ramp, format: (v) => "$" + fmt.num(v), noData: false,
});
```

## Names on both axes

For names or months on both axes, use TanStack's `cell` mark with a threshold scale. Six cut points make seven colors. Pick round numbers for them.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Gas and solar peak in August, wind in April</h3>
  <p class="bb-chart__note">Each month’s share of a source’s electricity for the year, ERCOT grid, 2025</p>
  <div class="bb-chart__plot" id="cells" style="--bb-plot-h:280px" data-label="Share of each source’s yearly electricity by month, 2025. Gas and solar are highest in August, wind in April."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a></p>
</figure>
```
```js run
import { cell, colorLegend, defineChart } from "@tanstack/charts";
import { scaleThreshold } from "d3-scale";
import { sequential, theme } from "./dist/1.2/bluebonnet-charts.js";
import { chart, slots, tipText } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const twh = {
  Gas: [17.3, 13.9, 9.6, 11.5, 17.4, 18.5, 21.6, 24.9, 20.8, 17.5, 12.9, 14.9],
  Wind: [9.6, 9.0, 12.0, 12.2, 9.3, 10.6, 9.2, 7.1, 6.8, 9.0, 9.9, 10.3],
  Coal: [6.5, 4.8, 4.2, 4.2, 4.7, 5.5, 6.1, 6.3, 6.0, 5.6, 4.5, 4.7],
  Solar: [3.3, 3.7, 5.2, 5.3, 6.6, 7.0, 7.2, 7.4, 7.0, 6.2, 4.9, 4.1],
};
const rows = Object.entries(twh).flatMap(([fuel, values]) => {
  const year = values.reduce((a, b) => a + b);
  return values.map((v, i) => ({ id: `${fuel} ${months[i]}`, fuel, month: months[i], share: v / year * 100 }));
});

chart("cells", defineChart({
  marks: [cell(rows, { x: "month", y: "fuel", color: "share", inset: 1, radius: 2 })],
  scales: { x: slots(months, { padding: 0 }), y: slots(Object.keys(twh), { padding: 0 }) },
  color: { scale: scaleThreshold, domain: [6, 7, 8, 9, 10, 11], range: sequential, legend: colorLegend({ label: "Percent of the year", placement: "bottom" }) },
  tooltip: tipText((d) => `${d.fuel}, ${d.month}: ${fmt.num(d.share, { digits: 1 })}% of its year`),
  theme,
}));
```

## Coloring it

- Color each row against its own average when rows sit at different levels, as the seasons do. Otherwise winter is all blue and summer all red.
- A center that means something takes a diverging ramp. An amount takes a sequential one. See [choosing colors](page:charts/choosing-colors#ramps).
- Always show the ramp, with its unit, in a `.bb-heatstrip__foot` under the strip. There it lines up with the cells.
- Leave missing periods empty. `null` in `values`, or from `color`, draws nothing.

## On phones

The strip keeps every cell and narrows them, so a century fits on a phone. The label column narrows to `--bb-heatstrip-label-sm`, so keep row names short.

## Accessibility

- Cells aren't keyboard stops, and a screen reader gets only `label`. Give the same numbers in a table, or in a chart that shows the picked row.
- With `onSelect`, each label is a button that says whether it is pressed.
- Put the finding in the title. Some readers can't tell the ends of a ramp apart.

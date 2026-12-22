---
title: Small multiples
summary: Repeats one small chart for each place or group, all on the same scale.
keywords: trellis, facet, panel, grid of charts, multiples
classes: bb-multiples
js: bluebonnet-marks.js: multiples
needs: charts
related: charts/line, charts/heat-strip, charts/choosing-colors, charts/figure
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true"><g stroke="var(--line-strong)"><path d="M8 8H66M80 8H138M152 8H210M8 62H66M80 62H138M152 62H210"/></g><path d="M8 8H66" stroke="var(--chart-focus)" stroke-width="3"/><g fill="none" stroke="var(--chart-1)" stroke-width="2"><path d="M80 32L98 30L118 26L138 34"/><path d="M152 38L172 40L192 34L210 40"/><path d="M8 90L28 92L48 88L66 91"/><path d="M80 86L98 89L118 87L138 93"/><path d="M152 94L172 95L192 97L210 96"/></g><path d="M8 26L28 24L48 14L66 28" fill="none" stroke="var(--chart-focus)" stroke-width="2"/></svg>
```

```html demo plain
<figure class="bb-chart">
  <h2 class="bb-chart__title">Houston’s violent crime rate is about three times El Paso’s</h2>
  <p class="bb-chart__note">Violent crimes reported per 100,000 residents, 2010 to 2025. Every panel has the same scale.</p>
  <div class="bb-multiples" id="crime"></div>
  <p class="bb-chart__source">Source: <a href="https://cde.ucr.cjis.gov/">FBI Crime Data Explorer</a></p>
</figure>
```
```js run
import { story } from "./dist/1.2/bluebonnet-charts.js";
import { lineChart, multiples, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const cities = Object.entries({
  Houston: [1071, 975, 993, 963, 991, 967, 1026, 1095, 1036, 1090, 1275, 1234, 1160, 1108, 1156, 888],
  Dallas: [765, 681, 675, 664, 665, 694, 762, 775, 759, 872, 900, 829, 798, 692, 662, 577],
  "San Antonio": [635, 519, 503, 631, 539, 587, 718, 707, 627, 708, 745, 704, 895, 701, 606, 533],
  Austin: [480, 430, 409, 363, 396, 373, 408, 415, 382, 440, 492, 506, 553, 516, 477, 424],
  "Fort Worth": [580, 605, 588, 563, 558, 528, 530, 571, 515, 458, 569, 573, 514, 499, 466, 375],
  "El Paso": [441, 431, 423, 371, 393, 367, 390, 379, 371, 359, 323, 262, 311, 315, 320, 288],
}).map(([city, values]) => ({ city, rows: values.map((rate, i) => ({ year: 2010 + i, rate })) }));

multiples("crime", cities, {
  title: (d) => d.city,
  note: (d) => `${fmt.num(d.rows.at(-1).rate)} in 2025`,
  focus: (d) => d.city === "Houston",
  label: (d) => `${d.city}: violent crimes per 100,000 residents, ${d.rows[0].rate} in 2010 and ${d.rows.at(-1).rate} in 2025`,
  definition: (d) => lineChart(d.rows, {
    x: "year", y: "rate", stroke: d.city === "Houston" ? story.focus : "var(--chart-1)",
    xAxis: yearAxis(2010, 2025, { values: [2010, 2025] }),
    yAxis: valueAxis({ domain: [0, 1300], nice: false, values: [0, 500, 1000], format: (v) => fmt.num(v) }),
    margin: { left: 36, right: 14, top: 8 },
    tip: tipText((r) => `${r.year}: ${fmt.num(r.rate)}`),
  }),
});
```

## When to use

- When a single chart would hold more than eight lines, or colors nobody can tell apart.
- To compare the shape of the same thing in many places: which rose, which spiked, which stayed flat.

## When not to use

- When the reader must compare exact values between places. Put them in one [line chart](page:charts/line) or a [table](page:components/table-from-rows).
- For more than about sixteen panels. Use a [heat strip](page:charts/heat-strip), or let the reader pick a few.
- For values too far apart to share a scale. Chart the change from the first year instead, or say in the note that each panel has its own scale.

## The others behind each line

Give every panel all the lines and set `focus` to its own. The gray lines show at a glance whether a place is high or low.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Coal and gas moved apart after 2017</h3>
  <p class="bb-chart__note">Electricity made on the ERCOT grid by source, in terawatt-hours a year, 2015 to 2025. The other sources are in gray.</p>
  <div class="bb-multiples" id="sources" style="--bb-multiple-min:11rem"></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a></p>
</figure>
```
```js run
import { lineChart, multiples, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const fuels = {
  Gas: [167.9, 153.5, 138.8, 167.2, 181.8, 173.8, 164.4, 183.0, 200.4, 204.4, 200.6],
  Coal: [97.7, 101.1, 115.1, 93.2, 77.9, 68.5, 74.8, 71.5, 61.7, 58.3, 63.0],
  Wind: [40.8, 53.1, 62.2, 69.8, 76.7, 87.1, 95.4, 107.3, 108.0, 111.7, 114.9],
  Solar: [0.4, 0.8, 2.3, 3.2, 4.4, 8.7, 15.7, 24.2, 32.4, 48.2, 67.8],
};
const rows = Object.entries(fuels).flatMap(([fuel, values]) => values.map((twh, i) => ({ fuel, year: 2015 + i, twh })));

multiples("sources", Object.keys(fuels), {
  id: "source",
  height: 130,
  definition: (fuel) => lineChart(rows, {
    x: "year", y: "twh", z: "fuel", focus: fuel, emphasis: fuel,
    xAxis: yearAxis(2015, 2025, { values: [2015, 2025] }),
    yAxis: valueAxis({ domain: [0, 220], nice: false, values: [0, 100, 200] }),
    margin: { left: 30, right: 14, top: 8 },
    chartFocus: "nearest",
    tip: tipText((d) => `${d.fuel}, ${d.year}: ${fmt.num(d.twh)}`),
  }),
});
```

## Drawing them well

- Give every panel the same `domain`, and say so in the note.
- Use few ticks: the first and last year, and two or three values.
- Set the left margin yourself, so the plots line up from panel to panel.
- Order the panels by value or by place, not by the alphabet, unless the reader will look a name up.
- One color for all of them. The heading names the panel, so color has nothing left to say, except in `focus`.
- On a page with two sets, give the second its own `id`.

## On phones

The grid drops columns as it narrows, down to one. `--bb-multiple-min` is the narrowest a panel gets. Set it near `10rem` to keep two across on a phone.

## Accessibility

- Each panel is a chart with its own name. Write `label` so it tells the panel's story, not only the place.
- The headings are plain paragraphs. If readers will jump between panels, add a data table under the set.
- The focus panel has a thicker rule as well as a color.

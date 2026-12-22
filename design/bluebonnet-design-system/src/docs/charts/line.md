---
title: Line chart
nav: Line
summary: Shows how something changed over time, for one series, a few, or one among many.
keywords: time series, trend, lineChart, seriesLines, gapLine, pointLine, missing years, projection, dashed
js: bluebonnet-marks.js: lineChart, seriesLines, gapLine, pointLine
needs: charts
related: charts/area, charts/annotations, charts/axes, charts/small-multiples, charts/sparkline
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true" style="font-family:var(--font-ui)"><g stroke="var(--line)"><path d="M10 20H180M10 55H180"/><path d="M10 92H180" stroke="var(--line-strong)"/></g><g fill="none" stroke-width="2" stroke-linejoin="round"><path d="M10 62L44 58L78 66L112 74L146 78L180 80" stroke="var(--chart-context)"/><path d="M10 80L44 72L78 62L112 54L146 48L180 45" stroke="var(--chart-context)"/><path d="M10 90L44 88L78 82L112 68L146 46L180 22" stroke="var(--chart-focus)" stroke-width="3"/></g><text x="186" y="26" font-size="11" font-weight="600" fill="var(--ink)">Solar</text></svg>
```

```html demo plain
<figure class="bb-chart" id="fig-fuels">
  <h2 class="bb-chart__title">Solar passed coal in 2025</h2>
  <p class="bb-chart__note">Electricity made on the ERCOT grid, in terawatt-hours a year, 2015 to 2025</p>
  <div class="bb-chart__plot" id="fuels" style="--bb-plot-h:300px" data-label="Electricity from wind, solar, coal and nuclear on the ERCOT grid, 2015 to 2025. Solar rises from almost nothing to 68 terawatt-hours and passes coal in 2025."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a></p>
</figure>
```
```js run
import { chart, figureData, lineChart, tipRows, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const fuels = {
  Wind: [40.8, 53.1, 62.2, 69.8, 76.7, 87.1, 95.4, 107.3, 108.0, 111.7, 114.9],
  Solar: [0.4, 0.8, 2.3, 3.2, 4.4, 8.7, 15.7, 24.2, 32.4, 48.2, 67.8],
  Coal: [97.7, 101.1, 115.1, 93.2, 77.9, 68.5, 74.8, 71.5, 61.7, 58.3, 63.0],
  Nuclear: [39.4, 42.1, 38.5, 41.1, 41.3, 41.5, 40.3, 41.7, 40.7, 38.7, 41.9],
};
const rows = Object.entries(fuels).flatMap(([fuel, values]) =>
  values.map((twh, i) => ({ fuel, year: 2015 + i, twh })));

chart("fuels", lineChart(rows, {
  x: "year", y: "twh", z: "fuel", focus: "Solar", labels: true,
  xAxis: ({ width }) => yearAxis(2015, 2025, { width }),
  yAxis: valueAxis({ label: "Terawatt-hours" }),
  tip: tipRows((d, points) => ({
    title: d.year,
    rows: points.map((p) => [p.datum.fuel, fmt.num(p.datum.twh, { digits: 1 }), p.datum.fuel === "Solar" && "var(--chart-focus)"]),
  })),
}));
figureData("fig-fuels", rows, [
  { key: "year", label: "Year" }, { key: "fuel", label: "Fuel" },
  { key: "twh", label: "Terawatt-hours", numeric: true },
], { caption: "Electricity made on the ERCOT grid", name: "ercot-generation" });
```

## When to use

- When x is time and the reader should see the direction: rising, falling, turning.
- When two to eight series share a unit and cross or pull apart.
- When one series matters and the rest are there to compare with. Name it in `focus`.

## When not to use

- For parts of a total. Use an [area chart](page:charts/area) or [stacked columns](page:charts/columns-and-bars).
- For names with no order, such as counties. Use [bars](page:charts/columns-and-bars).
- When more than eight lines matter equally. Use [small multiples](page:charts/small-multiples).
- For a trend inside a table row or a sentence. Use a [sparkline](page:charts/sparkline).

## A few series that matter equally

Leave out `focus` and pass `color` from `categorical()`. With four lines or fewer, label them at their ends. With more, add a [legend](page:charts/tips-and-legends) as well. If two names touch, raise `gap`, the least distance between them in the axis's own units.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Violent crime was lower in all four cities in 2025 than in 2020</h3>
  <p class="bb-chart__note">Violent crimes reported per 100,000 residents, 2015 to 2025</p>
  <div class="bb-chart__plot" id="cities" style="--bb-plot-h:300px" data-label="Violent crimes per 100,000 residents in Houston, Dallas, San Antonio and Austin, 2015 to 2025"></div>
  <p class="bb-chart__source">Source: <a href="https://cde.ucr.cjis.gov/">FBI Crime Data Explorer</a></p>
</figure>
```
```js run
import { categorical } from "./dist/1.2/bluebonnet-charts.js";
import { chart, lineChart, tipRows, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const cities = {
  Houston: [967, 1026, 1095, 1036, 1090, 1275, 1234, 1160, 1108, 1156, 888],
  Dallas: [694, 762, 775, 759, 872, 900, 829, 798, 692, 662, 577],
  "San Antonio": [587, 718, 707, 627, 708, 745, 704, 895, 701, 606, 533],
  Austin: [373, 408, 415, 382, 440, 492, 506, 553, 516, 477, 424],
};
const colors = categorical(Object.keys(cities));
const rows = Object.entries(cities).flatMap(([city, values]) =>
  values.map((rate, i) => ({ city, year: 2015 + i, rate })));

chart("cities", lineChart(rows, {
  x: "year", y: "rate", z: "city", color: colors, labels: { gap: 80 },
  xAxis: ({ width }) => yearAxis(2015, 2025, { width }),
  yAxis: valueAxis({ domain: [0, 1400], label: "Per 100,000 residents" }),
  tip: tipRows((d, points) => ({
    title: d.year,
    rows: points.map((p) => [p.datum.city, fmt.num(p.datum.rate), colors.range[colors.domain.indexOf(p.datum.city)]]),
  })),
}));
```

## One line among many

`seriesLines()` takes a list of series instead of rows. `focus` picks one out and thins the rest, `ref` draws one or two more to compare with, and `onPick` lets the reader follow another line by clicking it.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Violent crime in <span id="followed">Fort Worth</span>, next to other cities and the state</h3>
  <p class="bb-chart__note">Violent crimes reported per 100,000 residents, 2010 to 2025. Click a line to follow that city.</p>
  <div class="bb-legend bb-legend--inline" id="follow-key"></div>
  <div class="bb-chart__plot" id="follow" style="--bb-plot-h:300px"></div>
  <p class="bb-chart__source">Source: <a href="https://cde.ucr.cjis.gov/">FBI Crime Data Explorer</a></p>
</figure>
```
```js run
import { legend, story } from "./dist/1.2/bluebonnet-charts.js";
import { chart, seriesLines } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const years = Array.from({ length: 16 }, (_, i) => 2010 + i);
const cities = [
  { key: "Houston", values: [1071, 975, 993, 963, 991, 967, 1026, 1095, 1036, 1090, 1275, 1234, 1160, 1108, 1156, 888] },
  { key: "San Antonio", values: [635, 519, 503, 631, 539, 587, 718, 707, 627, 708, 745, 704, 895, 701, 606, 533] },
  { key: "Dallas", values: [765, 681, 675, 664, 665, 694, 762, 775, 759, 872, 900, 829, 798, 692, 662, 577] },
  { key: "Austin", values: [480, 430, 409, 363, 396, 373, 408, 415, 382, 440, 492, 506, 553, 516, 477, 424] },
  { key: "Fort Worth", values: [580, 605, 588, 563, 558, 528, 530, 571, 515, 458, 569, 573, 514, 499, 466, 375] },
  { key: "El Paso", values: [441, 431, 423, 371, 393, 367, 390, 379, 371, 359, 323, 262, 311, 315, 320, 288] },
];
const texas = { key: "Texas", values: [450, 408, 409, 402, 407, 412, 435, 439, 417, 427, 458, 460, 442, 416, 398, 349] };

function draw(city) {
  document.getElementById("followed").textContent = city;
  legend("follow-key", [
    { label: city, color: story.focus, shape: "line" },
    { label: "Other cities", color: story.context, shape: "line" },
    { label: "Texas", color: "var(--ink-muted)", shape: "dash" },
  ]);
  chart("follow", seriesLines(years, cities, {
    focus: city, ref: texas, format: (v) => fmt.num(v), axisLabel: "Per 100,000 residents",
  }), {
    label: `Violent crimes per 100,000 residents in six cities, 2010 to 2025, with ${city} picked out`,
    onPick: (d) => { if (cities.some((c) => c.key === d.key)) draw(d.key); },
  });
}
draw("Fort Worth");
```

Use `clip: 0.995` when one or two of the lines swing far out and flatten the rest. They then run along the edge of the plot.

## Missing years

Never draw a solid line across years with no data. `gaps: true` breaks the line and dashes across, so the reader can see where the numbers stop. It needs a number on x. Leave the missing rows out, or give them a `null`. Add `points: true`, so a year with a gap on both sides still shows.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Texas jails held three times as many people in 1989 as in 1970</h3>
  <p class="bb-chart__note">People in county jails, 1970 to 1990. Dashed where there was no count.</p>
  <div class="bb-chart__plot" id="gaps" style="--bb-plot-h:260px" data-label="People in Texas county jails, 1970 to 1990, with no count between 1970 and 1978 or between 1978 and 1983"></div>
  <p class="bb-chart__source">Source: <a href="https://github.com/vera-institute/incarceration-trends">Vera Institute, Incarceration Trends</a></p>
</figure>
```
```js run
import { chart, lineChart, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const jailed = [[1970, 10720], [1978, 11009], [1983, 15281], [1985, 15180], [1986, 17006],
  [1987, 18815], [1988, 29222], [1989, 32825], [1990, 31641]].map(([year, people]) => ({ year, people }));

chart("gaps", lineChart(jailed, {
  x: "year", y: "people", gaps: true, points: true,
  xAxis: yearAxis(1970, 1990, { step: 5, pad: 0.5 }),
  yAxis: valueAxis({ domain: [0, 35000], label: "People", format: (v) => fmt.num(v) }),
  tip: tipText((d) => `${d.year}: ${fmt.num(d.people)} people`),
}));
```

`gapLine()` draws the same line inside a chart you put together yourself with TanStack's `defineChart`.

## Months, and a stretch that is projected

`monthPos()` turns a month into a place on a year axis, so monthly points sit between the yearly ticks. `pointLine()` adds a second line over the first. Here it carries the part that hasn't happened, dashed and with dots. Start it at the last real point so the two join.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Solar peaked at 10 terawatt-hours in August 2026</h3>
  <p class="bb-chart__note">Solar electricity on the ERCOT grid by month, in terawatt-hours. The last three months are a made-up projection, to show the dashes.</p>
  <div class="bb-chart__plot" id="months" style="--bb-plot-h:260px" data-label="Solar electricity by month, January 2025 to November 2026, with three months projected"></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a></p>
</figure>
```
```js run
import { dash } from "./dist/1.2/bluebonnet-charts.js";
import { chart, lineChart, monthPos, pointLine, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";

const twh = [3.3, 3.7, 5.2, 5.3, 6.6, 7.0, 7.2, 7.4, 7.0, 6.2, 4.9, 4.1,
  4.6, 5.4, 6.8, 5.8, 7.9, 8.0, 9.7, 10.0, 8.1, 6.3, 5.2, 5.0, 5.7, 6.6];
const rows = twh.map((value, i) => {
  const month = `${2025 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
  return { month, at: monthPos(month), value, projected: i > 22 };
});

chart("months", lineChart(rows.filter((d) => !d.projected), {
  x: "at", y: "value",
  after: pointLine(rows.slice(22), {
    x: "at", y: "value", stroke: "var(--chart-1)", dash: dash.projected, r: (d) => (d.projected ? 3.5 : 0),
  }),
  xAxis: yearAxis(2025, 2027.25, { values: [2025, 2026, 2027] }),
  yAxis: valueAxis({ domain: [0, 12], label: "Terawatt-hours" }),
  tip: tipText((d) => `${d.month}: ${d.value} terawatt-hours${d.projected ? ", projected" : ""}`),
}));
```

## Drawing it well

- Lines are 2px. Pass `emphasis: "Solar"` to draw one of them last and a pixel heavier, over the others. `seriesLines()` does that for its focus line.
- Start the value axis at zero when the size matters as much as the change. A line may start higher when a small change is the point, but say so in the note.
- One y axis per chart. For two units, use two charts, one above the other.
- With `labels`, the chart keeps 96px on the right for names. Pass `margin: { right: 60 }` for short ones.

## Accessibility

- Say what the line does in `data-label`, not only what it measures.
- A line's color is never the only way to tell it apart: label the ends, or give a legend and a tip that names each line.
- `figureData()` puts the numbers in a table under the chart, for anyone who can't use the tip.
- Arrow keys move between points and show the tip. With `onPick`, Enter or Space picks.

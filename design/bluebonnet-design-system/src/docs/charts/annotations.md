---
title: Annotations
summary: Words, lines and shading on the chart that say what happened, what is normal and what is only an estimate.
keywords: callout, note, reference line, average, threshold, target, shaded period, projection, uncertainty, hatch, estimate, badge
classes: bb-chartnotes
js: bluebonnet-marks.js: callout, refLine, span, endLabels, noteBadges, uncertainty, hatch; bluebonnet-charts.js: dash; bluebonnet-report.js: chartNotes
needs: charts
related: charts/line, charts/axes, components/notes-and-citations, patterns/estimates-and-gaps
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true" style="font-family:var(--font-ui)"><rect x="86" y="6" width="34" height="90" fill="var(--chart-band)"/><path d="M10 96H210" stroke="var(--line-strong)"/><path d="M10 46H210" stroke="var(--line-strong)" stroke-dasharray="3 3"/><path d="M10 84L48 80L86 76L120 34L158 30L186 32L206 52" fill="none" stroke="var(--chart-1)" stroke-width="2"/><circle cx="206" cy="52" r="5" fill="none" stroke="var(--ink-muted)"/><g font-size="10" font-style="italic" fill="var(--chart-annotation)"><text x="90" y="18">Doubled</text><text x="12" y="41">Average</text><text x="196" y="72" text-anchor="end">2020</text></g></svg>
```

```html demo plain
<figure class="bb-chart">
  <h2 class="bb-chart__title">Texas doubled its prison population in three years, and it never went back</h2>
  <p class="bb-chart__note">People in Texas prisons at the end of the year, 1970 to 2024</p>
  <div class="bb-chart__plot" id="prison" style="--bb-plot-h:320px" data-label="People in Texas prisons, 1970 to 2024. The number doubles from 60,467 in 1992 to 127,766 in 1995, peaks near 174,000 in 2010, and drops by 22,500 in 2020."></div>
  <p class="bb-chart__source">Source: <a href="https://github.com/vera-institute/incarceration-trends">Vera Institute, Incarceration Trends</a></p>
</figure>
```
```js run
import { callout, chart, lineChart, span, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const people = [14331, 15989, 15709, 17238, 16833, 19053, 20717, 22517, 24575, 26522, 29892, 31502, 36149, 35259, 36682, 37532, 38534, 38821,
  40437, 44022, 50042, 51677, 60467, 92013, 118195, 127766, 132383, 140351, 144510, 163190, 166719, 162070, 162003, 166911, 168105, 169003,
  172116, 171790, 172506, 171249, 173649, 172224, 166372, 168280, 166043, 163909, 163703, 162523, 163628, 158429, 135906, 133772, 139631, 145716, 150353];
const rows = people.map((n, i) => ({ year: 1970 + i, people: n }));

chart("prison", lineChart(rows, {
  x: "year", y: "people",
  before: span(1992, 1995, { y: [0, 200000], label: "Doubled, 1992 to 1995", labelAt: 200000 }),
  after: callout(rows.find((d) => d.year === 2020), {
    x: "year", y: "people", text: "22,500 fewer in 2020", labelX: 2019, labelY: 70000, anchor: "end",
  }),
  xAxis: ({ width }) => yearAxis(1970, 2024, { width }),
  yAxis: valueAxis({ domain: [0, 200000], nice: false, count: 4, label: "People", format: (v) => fmt.num(v) }),
  tip: tipText((d) => `${d.year}: ${fmt.num(d.people)} people`),
}));
```

## When to use

- To name the one or two points the title is about.
- To show what counts as normal: an average, a target, a limit.
- To mark what is estimated, projected or missing.

## When not to use

- For every bump in the line. Three notes on a chart is plenty. Past that, number them and list them [under the chart](#numbered-notes).
- To repeat what the axis says.
- For facts about the whole chart. Put those in the note under the title.

## Which one

| Mark | For |
| --- | --- |
| `callout()` | One point and what happened there |
| `span()` | A period, or a normal range |
| `refLine()` | An average, target or limit, or (`strong: true`) the year the reader picked |
| `endLabels()` | Names at the ends of lines. `labels: true` on a [line chart](page:charts/line) does it |
| `noteBadges()` with `chartNotes()` | More than three notes, or long ones |
| `uncertainty()` | A range around a line |
| `hatch()` | A bar or area that isn't final |

Pass them to any recipe: `before` for what goes under the data, `after` for what goes over it. Each returns a list, so join them with spread. They never take the tip, and they don't change the axis, so check that they fall inside its ends.

Notes are set in italics and muted, so they don't read as data.

## Reference lines

Always label the line. `at` is where the label sits, in the other axis's units.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Texas has been warmer than its 20th-century average every year since 1998</h3>
  <p class="bb-chart__note">Yearly average temperature in degrees Fahrenheit, 1990 to 2025. The axis starts at 62.</p>
  <div class="bb-chart__plot" id="reference" style="--bb-plot-h:260px" data-label="Texas yearly average temperature, 1990 to 2025, with a line at the 1901 to 2000 average of 64.6 degrees. Every year since 1998 is above it."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/statewide/time-series/41/tavg/12/12/1895-2025">NOAA, Climate at a Glance</a></p>
</figure>
```
```js run
import { chart, lineChart, refLine, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";

const degrees = [65.6, 64.8, 64.4, 64.1, 65.6, 65.2, 65.4, 63.9, 67.0, 66.6, 66.5, 65.7, 65.0, 65.5, 65.2, 66.0, 67.1, 64.8,
  65.5, 65.8, 65.1, 67.3, 67.8, 65.1, 64.8, 65.8, 67.2, 67.3, 66.0, 65.9, 66.9, 66.2, 66.5, 68.1, 68.6, 67.8];
const rows = degrees.map((f, i) => ({ year: 1990 + i, f }));

chart("reference", lineChart(rows, {
  x: "year", y: "f",
  before: refLine(64.6, { label: "1901 to 2000 average", at: 2025, anchor: "end", dx: 0, dy: 16 }),
  xAxis: ({ width }) => yearAxis(1990, 2025, { width }),
  yAxis: valueAxis({ domain: [62, 70], nice: false, count: 4, label: "Degrees Fahrenheit" }),
  tip: tipText((d) => `${d.year}: ${d.f}°F`),
}));
```

## Estimates

Anything that isn't measured should look different from what is. Use a dashed line for a projection, shading for its range, and stripes for a bar that isn't final. `dash.projected` and `hatch()` match the legend's `dash` and `hatch` shapes.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Solar passed its 2025 total with a month to go</h3>
  <p class="bb-chart__note">Solar electricity on the ERCOT grid, in terawatt-hours a year. 2026 runs through November.</p>
  <div class="bb-legend bb-legend--inline" id="partial-key"></div>
  <div class="bb-chart__plot" id="partial" style="--bb-plot-h:240px" data-label="Solar electricity by year, 2019 to 2026. The first eleven months of 2026 made 77.7 terawatt-hours, against 67.8 in all of 2025."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a></p>
</figure>
```
```js run
import { legend } from "./dist/1.2/bluebonnet-charts.js";
import { barChart, chart, hatch, tipText, valueAxis } from "./dist/1.2/bluebonnet-marks.js";

const solar = [["2019", 4.4], ["2020", 8.7], ["2021", 15.7], ["2022", 24.2], ["2023", 32.4], ["2024", 48.2], ["2025", 67.8], ["2026", 77.7]]
  .map(([year, twh]) => ({ year, twh, partial: year === "2026" }));

legend("partial-key", [
  { label: "Whole year", color: "var(--chart-1)" },
  { label: "January to November", color: "var(--chart-1)", shape: "hatch" },
]);
chart("partial", barChart(solar, {
  x: "year", y: "twh",
  fill: (d) => (d.partial ? hatch() : "var(--chart-1)"),
  valueAxis: valueAxis({ label: "Terawatt-hours" }),
  tip: tipText((d) => `${d.year}${d.partial ? ", through November" : ""}: ${d.twh} terawatt-hours`),
}));
```

`uncertainty()` shades between a low and a high value. Draw it first, with the middle line over it.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">A projection gets less certain each year it runs</h3>
  <p class="bb-chart__note">Solar electricity in terawatt-hours a year. The projection and its range are made up, to show the marks.</p>
  <div class="bb-chart__plot" id="fan" style="--bb-plot-h:260px" data-label="Solar electricity to 2025, then a made-up projection to 2028 with a widening range"></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a> to 2025; after that, made up</p>
</figure>
```
```js run
import { dash } from "./dist/1.2/bluebonnet-charts.js";
import { chart, lineChart, pointLine, refLine, tipText, uncertainty, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";

const actual = [15.7, 24.2, 32.4, 48.2, 67.8].map((twh, i) => ({ year: 2021 + i, twh }));
const projected = [[2025, 67.8, 67.8, 67.8], [2026, 88, 82, 94], [2027, 108, 95, 122], [2028, 127, 104, 152]]
  .map(([year, twh, low, high]) => ({ year, twh, low, high }));

chart("fan", lineChart(actual, {
  x: "year", y: "twh",
  before: [
    ...uncertainty(projected, { x: "year", low: "low", high: "high" }),
    ...refLine(2025, { axis: "x", label: "Projected", at: 155, dx: 6, dy: 4 }),
  ],
  after: pointLine(projected, { x: "year", y: "twh", stroke: "var(--chart-1)", dash: dash.projected, r: 0 }),
  xAxis: yearAxis(2021, 2028, { step: 1 }),
  yAxis: valueAxis({ domain: [0, 160], nice: false, count: 4, label: "Terawatt-hours" }),
  tip: tipText((d) => `${d.year}: ${d.twh} terawatt-hours`),
}));
```

## Numbered notes

For more than a few notes, or ones that need a sentence and a source, put numbers on the chart and the words under it. `noteBadges()` draws the numbers, and `chartNotes()` fills the list. Use the same array for both. Give the badges the plot's size, so they sit above their points and stay inside.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Electricity cost the most in two hot summers</h3>
  <p class="bb-chart__note">Average day-ahead price on the ERCOT grid by month, 2022 and 2023, in dollars per megawatt-hour</p>
  <div class="bb-chart__plot" id="notes" style="--bb-plot-h:260px" data-label="Monthly electricity price, 2022 and 2023, with peaks of $120 in July 2022 and $261 in August 2023. Two notes explain them."></div>
  <ol id="notes-list"></ol>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/mp/data-products/data-product-details?id=NP4-180-ER">ERCOT day-ahead prices</a>, hub average</p>
</figure>
```
```js run
import { chart, lineChart, monthPos, noteBadges, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { chartNotes, fmt } from "./dist/1.2/bluebonnet-report.js";

const rows = [32, 37, 36, 52, 86, 82, 120, 99, 70, 48, 44, 64, 24, 21, 25, 24, 29, 72, 56, 261, 70, 33, 31, 21].map((usd, i) => {
  const month = `${i < 12 ? 2022 : 2023}-${String((i % 12) + 1).padStart(2, "0")}`;
  return { month, at: monthPos(month), usd };
});
const notes = [
  { n: 1, at: monthPos("2022-07"), usd: 120, when: "Jul 2022", title: "Expensive natural gas", text: "Gas rose from about $3.70 to almost $10 by late August, and a July heat wave set a record for demand.",
    source: "EIA, January 2023", href: "https://www.eia.gov/todayinenergy/detail.php?id=55139" },
  { n: 2, at: monthPos("2023-08"), usd: 261, when: "Aug 2023", title: "Record heat", text: "Demand broke the record again, and ERCOT asked people to use less on several days.",
    source: "EIA, October 2023", href: "https://www.eia.gov/todayinenergy/detail.php?id=60602" },
];
const margin = { top: 24, bottom: 30 }, domain = [0, 300];

chart("notes", lineChart(rows, {
  x: "at", y: "usd", margin,
  after: ({ height }) => noteBadges(notes, { x: "at", y: "usd", plot: { height, margin, domain } }),
  xAxis: yearAxis(2022, 2024),
  yAxis: valueAxis({ domain, nice: false, count: 3, format: (v) => "$" + v }),
  tip: tipText((d) => `${fmt.month(d.month + "-01")}: $${d.usd}`),
}));
chartNotes(document.getElementById("notes-list"), notes);
```

## Writing them

- Say what happened, not what the line does. "Winter Storm Uri", not "sharp increase".
- Six words or fewer on the chart. Put the rest in a numbered note.
- Only claim a cause that you have a source for.

## On phones

Notes drawn on the chart keep their size while the plot gets narrower. Make them functions of the width, or drop them and use numbered notes. `after` takes a function of `{ width, height }`.

## Accessibility

- Marks on the chart are part of the picture. Say what the important ones say in `data-label` too.
- `chartNotes()` writes an ordered list with its own name, so a screen reader reads the notes in order.
- An estimate must differ by dashes, stripes or a word, not by color alone. Say it in the tip as well.

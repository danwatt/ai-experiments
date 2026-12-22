---
title: Axes and scales
nav: Axes
summary: Number, year and category axes, log scales, a line at zero, and what to do with one huge value.
keywords: ticks, domain, log scale, square root, band scale, zero line, outlier, broken axis, months
js: bluebonnet-marks.js: valueAxis, yearAxis, yearTicks, monthPos, slots, zeroLine, scaleLog, scaleSqrt, capAbove, offScale
needs: charts
related: charts/annotations, charts/line, charts/scatter, charts/hand-drawn, helpers/format-numbers
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true" style="font-family:var(--font-ui)"><g stroke="var(--line)"><path d="M44 12H210M44 38H210M44 64H210"/></g><path d="M44 90H210" stroke="var(--line-strong)"/><g font-size="11" fill="var(--ink-muted)"><g text-anchor="end"><text x="38" y="16">$1.5B</text><text x="38" y="42">$1B</text><text x="38" y="68">$500M</text><text x="38" y="94">0</text></g><g text-anchor="middle"><text x="50" y="106">2018</text><text x="126" y="106">2021</text><text x="198" y="106">2024</text></g></g></svg>
```

```html demo plain
<figure class="bb-chart">
  <h2 class="bb-chart__title">University Health passed Parkland in patient revenue in 2022</h2>
  <p class="bb-chart__note">Net patient revenue by fiscal year, 2018 to 2024</p>
  <div class="bb-chart__plot" id="money" style="--bb-plot-h:280px" data-label="Net patient revenue at University Health and Parkland Health, 2018 to 2024. University Health starts lower, passes Parkland in 2022 and ends at $1.46 billion."></div>
  <p class="bb-chart__source">Source: <a href="https://data.cms.gov/provider-compliance/cost-reports/hospital-provider-cost-report">Medicare cost reports</a></p>
</figure>
```
```js run
import { chart, lineChart, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const millions = { "University Health": [663, 740, 736, 909, 1096, 1284, 1459], Parkland: [804, 888, 885, 939, 985, 1054, 1173] };
const rows = Object.entries(millions).flatMap(([hospital, values]) =>
  values.map((m, i) => ({ hospital, year: 2018 + i, usd: m * 1e6 })));

chart("money", lineChart(rows, {
  x: "year", y: "usd", z: "hospital", focus: "University Health", labels: true, margin: { right: 110 },
  xAxis: ({ width }) => yearAxis(2018, 2024, { width }),
  yAxis: valueAxis({ domain: [0, 1.5e9], nice: false, count: 3, label: "Net patient revenue", format: (v) => fmt.tick(v, { unit: "$" }) }),
  tip: tipText((d) => `${d.hospital}, ${d.year}: ${fmt.money(d.usd)}`),
}));
```

## When to use

- `valueAxis()` for amounts. It brings grid lines, and rounds the ends unless you fix them.
- `yearAxis()` for lines and areas over years, or over months with `monthPos()`.
- `slots()` for names, and for years under columns.

## When not to use

- When every bar has its value at the end. Turn the axis off with `axis: false`.
- For a second y axis. Draw two charts, one above the other, with the same x axis.
- To cut an axis in two with a break. Cap it instead, as [below](#one-huge-value).

## Numbers

- Name the measure and its unit in `label`, unless the note already does and there is no room.
- Write ticks short: `fmt.tick(v)` gives 40K and 2.5M, and `fmt.tick(v, { unit: "$" })` gives $1.2B.
- Bars and areas start at zero. A line may start higher. Say so in the note.
- Fix the `domain` when the reader can change what is shown, so the axis doesn't jump. Pass `nice: false` to keep it exactly.
- `count` asks for about that many ticks. `values` gives them exactly.

## Years and months

`yearAxis(from, to)` picks round years. Pass it the plot's width, and labels are left out before they touch. An axis can be a function that gets the size:

```js
import { monthPos, yearAxis, yearTicks } from "./dist/1.2/bluebonnet-marks.js";

xAxis: ({ width }) => yearAxis(1895, 2025, { width })

yearTicks(1895, 2025);                  // [1900, 1920, 1940, 1960, 1980, 2000, 2020]
yearTicks(2000, 2025, { step: 5 });     // [2000, 2005, 2010, 2015, 2020, 2025]
yearTicks(1990, 2025, { width: 320 });  // [1990, 2000, 2010, 2020]
monthPos("2024-03");                    // 2024.1667
```

Give monthly rows an x of `monthPos("2024-03")`. January then sits on the year's tick. The [line chart](page:charts/line#months-and-a-stretch-that-is-projected) page has an example.

## Names, and periods with no data

`slots(names)` keeps a place for every name in the list, in that order. Without it an axis shows only what has a row, and a missing year closes up unseen. `barChart()` does the same with `domain`.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Texas jails held almost twice as many people in 1989 as in 1986</h3>
  <p class="bb-chart__note">People in county jails, 1983 to 1990. There is no count for 1984.</p>
  <div class="bb-chart__plot" id="slots" style="--bb-plot-h:240px" data-label="People in Texas county jails, 1983 to 1990, with no count for 1984. The number rises from 17,006 in 1986 to 32,825 in 1989."></div>
  <p class="bb-chart__source">Source: <a href="https://github.com/vera-institute/incarceration-trends">Vera Institute, Incarceration Trends</a></p>
</figure>
```
```js run
import { barChart, chart, slots, tipText, valueAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const jailed = [["1983", 15281], ["1985", 15180], ["1986", 17006], ["1987", 18815], ["1988", 29222], ["1989", 32825], ["1990", 31641]]
  .map(([year, people]) => ({ year, people }));
const years = ["1983", "1984", "1985", "1986", "1987", "1988", "1989", "1990"];

chart("slots", barChart(jailed, {
  x: "year", y: "people",
  bandAxis: slots(years),
  valueAxis: valueAxis({ label: "People", format: (v) => fmt.num(v) }),
  tip: tipText((d) => `${d.year}: ${fmt.num(d.people)} people`),
}));
```

`slots(names, { point: true })` gives points in place of bands, for a line over names.

## A line at zero

Values that go negative need a base line stronger than the grid. `zeroLine()` draws it. Put it in `before`, so the data covers it. `barChart({ zero: true })` does this for you.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Coal made less electricity than the year before in six of ten years</h3>
  <p class="bb-chart__note">Change from the year before in electricity from coal on the ERCOT grid, in terawatt-hours, 2016 to 2025</p>
  <div class="bb-chart__plot" id="zero" style="--bb-plot-h:240px" data-label="Yearly change in electricity from coal, 2016 to 2025. It fell in six years, most in 2018, by 22 terawatt-hours."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a></p>
</figure>
```
```js run
import { barChart, chart, tipText, valueAxis, zeroLine } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const coal = [97.7, 101.1, 115.1, 93.2, 77.9, 68.5, 74.8, 71.5, 61.7, 58.3, 63.0];
const change = coal.slice(1).map((twh, i) => ({ year: String(2016 + i), change: twh - coal[i] }));

chart("zero", barChart(change, {
  x: "year", y: "change",
  before: zeroLine(),
  valueAxis: valueAxis({ label: "Terawatt-hours", format: (v) => fmt.change(v, { digits: 0, zero: "0" }) }),
  tip: tipText((d) => `${d.year}: ${fmt.change(d.change)} terawatt-hours`),
}));
```

## Log and square-root scales

On a log scale each step multiplies, so a steady rate of growth is a straight line, and small and large places fit on one chart. Use it for populations and incomes, and for growth from almost nothing. Say "log scale" in the label. It can't show zero, and bars can't use it, because they have no true base.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Solar output multiplied by more than 100 in ten years. Wind nearly tripled.</h3>
  <p class="bb-chart__note">Electricity made on the ERCOT grid, in terawatt-hours a year, 2015 to 2025, on a log scale</p>
  <div class="bb-chart__plot" id="log" style="--bb-plot-h:280px" data-label="Wind and solar electricity on a log scale, 2015 to 2025. Solar rises from 0.4 to 68 terawatt-hours, wind from 41 to 115."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a></p>
</figure>
```
```js run
import { chart, lineChart, scaleLog, tipText, yearAxis } from "./dist/1.2/bluebonnet-marks.js";

const fuels = { Wind: [40.8, 53.1, 62.2, 69.8, 76.7, 87.1, 95.4, 107.3, 108.0, 111.7, 114.9], Solar: [0.4, 0.8, 2.3, 3.2, 4.4, 8.7, 15.7, 24.2, 32.4, 48.2, 67.8] };
const rows = Object.entries(fuels).flatMap(([fuel, values]) => values.map((twh, i) => ({ fuel, year: 2015 + i, twh })));

chart("log", lineChart(rows, {
  x: "year", y: "twh", z: "fuel", focus: "Solar", labels: true, margin: { right: 56 },
  xAxis: ({ width }) => yearAxis(2015, 2025, { width }),
  yAxis: {
    scale: scaleLog().domain([0.1, 200]), grid: true,
    axis: { label: "Terawatt-hours (log scale)", ticks: { values: [0.1, 1, 10, 100], format: String } },
  },
  tip: tipText((d) => `${d.fuel}, ${d.year}: ${d.twh} terawatt-hours`),
}));
```

`scaleSqrt()` is for the radius of a dot, so its area follows the value. See [scatter](page:charts/scatter#dot-size-and-groups).

## One huge value

When one value would flatten all the rest, stop the axis above the second largest and mark the one that goes past it. `capAbove()` works out where, and returns null when nothing stands out that far. `offScale()` draws the marker and the value.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">One storm pushed the price of electricity off the chart</h3>
  <p class="bb-chart__note">Average day-ahead price on the ERCOT grid by month, 2020 to 2022, in dollars per megawatt-hour. The axis stops at $150.</p>
  <div class="bb-chart__plot" id="cap" style="--bb-plot-h:260px" data-label="Monthly electricity price, 2020 to 2022. Most months are under $50. February 2021 reached $1,483 and runs off the top."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/mp/data-products/data-product-details?id=NP4-180-ER">ERCOT day-ahead prices</a>, hub average</p>
</figure>
```
```js run
import { capAbove, chart, lineChart, monthPos, offScale, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const prices = [17, 18, 22, 20, 18, 19, 23, 39, 19, 23, 23, 20, 21, 1483, 20, 30, 25, 41,
  41, 40, 44, 51, 39, 28, 32, 37, 36, 52, 86, 82, 120, 99, 70, 48, 44, 64];
const rows = prices.map((usd, i) => {
  const month = `${2020 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
  return { month, at: monthPos(month), usd };
});
const cap = capAbove(prices, { round: 50 });

chart("cap", lineChart(rows, {
  x: "at", y: "usd", clip: true,
  after: offScale(rows, { x: "at", y: "usd", cap, dx: 22, color: "var(--chart-1)", format: (d) => `${fmt.month(d.month + "-01")}: $${fmt.num(d.usd)}` }),
  xAxis: yearAxis(2020, 2023),
  yAxis: valueAxis({ domain: [0, cap ?? 150], nice: false, count: 3, format: (v) => "$" + v }),
  margin: { top: 18 },
  tip: tipText((d) => `${fmt.month(d.month + "-01")}: $${fmt.num(d.usd)}`),
}));
```

Always say in the note where the axis stops. For ramps, use [robustDomain()](page:charts/choosing-colors#outliers).

## On phones

- Pass `{ width }` to `yearAxis()`, and labels thin out by themselves.
- Long names under columns run together. Turn the bars sideways.
- The y axis label costs about 20px of width. If the note names the unit, leave it out.

## Accessibility

- Grid lines and axis text use the text colors, so they follow the theme and keep their contrast.
- An axis that is capped, on a log scale, or doesn't start at zero is easy to miss. Say so in the note and in `data-label`.
- A screen reader hears values from the tip and the table, not the axis. Format those in full: "$1.17 billion", not "1173".

---
title: Tips and legends
summary: The box of numbers that follows the pointer, and the key that says what each color and line means.
keywords: tooltip, hover, key, swatch, tipText, tipRows, floatingTip, chart legend
classes: bb-tip, bb-legend
js: bluebonnet-marks.js: tipText, tipRows; bluebonnet-charts.js: legend; bluebonnet-report.js: floatingTip, tipHTML, tipRow
react: Legend
needs: charts, react
related: components/tooltip, maps/legends-and-panel, charts/hand-drawn, charts/choosing-colors
---

```html thumb
<div style="position:relative;width:210px;height:104px;font-family:var(--font-ui);color:var(--ink)"><svg viewBox="0 0 210 80" width="210" height="80" fill="none" stroke-width="2"><path d="M4 62L50 54L100 40L150 34L206 14" stroke="var(--chart-1)"/><path d="M4 26L50 34L100 48L150 52L206 60" stroke="var(--chart-2)"/><path d="M100 4V76" stroke="var(--line-strong)" stroke-width="1"/></svg><div style="position:absolute;left:108px;top:2px;padding:5px 8px;border:1px solid var(--line-strong);border-radius:4px;background:var(--surface-raised);font-size:10px;line-height:1.5;box-shadow:var(--shadow-1)"><b>2020</b><br>Wind 87.1<br>Coal 68.5</div><p style="margin:4px 0 0;font-size:11px"><i style="display:inline-block;width:14px;border-top:2px solid var(--chart-1);vertical-align:middle"></i> Wind &nbsp; <i style="display:inline-block;width:14px;border-top:2px solid var(--chart-2);vertical-align:middle"></i> Coal</p></div>
```

```html demo plain
<figure class="bb-chart">
  <h2 class="bb-chart__title">Wind passed coal in 2020</h2>
  <p class="bb-chart__note">Electricity made on the ERCOT grid, in terawatt-hours a year, 2015 to 2025. Point at a year.</p>
  <div class="bb-legend bb-legend--inline" id="power-key"></div>
  <div class="bb-chart__plot" id="power" style="--bb-plot-h:260px" data-label="Electricity from wind and coal on the ERCOT grid, 2015 to 2025. Wind passes coal in 2020."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a></p>
</figure>
```
```js run
import { categorical, legend } from "./dist/1.2/bluebonnet-charts.js";
import { chart, lineChart, tipRows, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const fuels = {
  Wind: [40.8, 53.1, 62.2, 69.8, 76.7, 87.1, 95.4, 107.3, 108.0, 111.7, 114.9],
  Coal: [97.7, 101.1, 115.1, 93.2, 77.9, 68.5, 74.8, 71.5, 61.7, 58.3, 63.0],
};
const colors = categorical(Object.keys(fuels));
const rows = Object.entries(fuels).flatMap(([fuel, values]) => values.map((twh, i) => ({ fuel, year: 2015 + i, twh })));

legend("power-key", colors, { line: true });
chart("power", lineChart(rows, {
  x: "year", y: "twh", z: "fuel", color: colors, crosshair: true,
  xAxis: ({ width }) => yearAxis(2015, 2025, { width }),
  yAxis: valueAxis({ domain: [0, 120], label: "Terawatt-hours" }),
  tip: tipRows((d, points) => ({
    title: d.year,
    rows: points.map((p) => [p.datum.fuel, fmt.num(p.datum.twh, { digits: 1 }), colors.range[colors.domain.indexOf(p.datum.fuel)]]),
  })),
}));
```

## When to use

- A tip on every chart, for the exact number behind a mark.
- A legend when there are two or more colors or line styles.

## When not to use

- A tip for anything the reader must know. It can't be printed, and many people never find it. Put that in the title or an [annotation](page:charts/annotations).
- A legend for one series. The title names it.
- A legend for four lines or fewer with room at the right. Label them at their ends with `labels: true`.
- A tip on a button or a word. Use a [tooltip](page:components/tooltip).
- For a map's ramp or sized dots. Use [rampLegend() or markerLegend()](page:maps/legends-and-panel).

## Tips in TanStack charts

Pass one as `tip` to any recipe. TanStack places it and shows it for the keyboard too.

- `tipText()` for one line, when a mark has one value. Write it like a sentence: "2025: 67.8 terawatt-hours".
- `tipRows()` for a title and rows, when an x has several series. `d` is the row nearest the pointer and `points` is everything at that x. A row is `[label, value, color]`. A plain string is a note.

```js
import { tipRows, tipText } from "./dist/1.2/bluebonnet-marks.js";

tip: tipText((d) => `${d.county} County: ${fmt.num(d.people)} people`)

tip: tipRows((d, points) => ({
  title: d.year,
  rows: [
    ...points.map((p) => [p.datum.fuel, fmt.num(p.datum.twh)]),
    d.year === 2025 ? "Preliminary" : null,   // null is left out
  ],
}))
```

List the rows in the order they appear on the chart, top first. Both take plain text, so names from data are safe.

## Tips on your own marks

For an SVG, a map or a heat strip, `floatingTip()` makes one tip for the page and `tipHTML()` fills it. These take HTML, so put names from data through `esc()`.

```html demo plain
<figure class="bb-chart" style="max-width:32rem">
  <h3 class="bb-chart__title">Most of the solar waiting in line is still being studied</h3>
  <p class="bb-chart__note">Gigawatts of solar asking to join the ERCOT grid by stage, November 2026. Point at a part, or tab to it.</p>
  <div class="bb-chart__plot" style="min-height:0"><svg class="bb-chart__svg" id="stage-bar" viewBox="0 0 480 56" role="group" aria-label="Solar asking to join the grid, by stage"></svg></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/mp/data-products/data-product-details?id=PG7-200-ER">ERCOT GIS report</a></p>
</figure>
```
```js run
import { palette } from "./dist/1.2/bluebonnet-charts.js";
import { esc, floatingTip, fmt, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const stages = [["In study", 88.9], ["Agreement signed", 14.1], ["Funded", 37.3], ["Energized", 12.6]];
const total = stages.reduce((sum, [, gw]) => sum + gw, 0);
const svg = document.getElementById("stage-bar");
const tip = floatingTip();
let x = 0;

stages.forEach(([stage, gw], i) => {
  const width = gw / total * 480;
  const part = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  const attributes = { x: x + 1, y: 8, width: width - 2, height: 40, rx: 2, fill: palette[i], tabindex: 0, role: "img", "aria-label": `${stage}: ${gw} gigawatts` };
  for (const [name, value] of Object.entries(attributes)) part.setAttribute(name, value);
  const html = tipHTML({
    title: esc(stage), value: `${gw} gigawatts`,
    rows: [["Share", fmt.pct(gw / total, { digits: 0 })], { label: "All solar", value: `${fmt.num(total)} gigawatts`, total: true }],
  });
  part.addEventListener("pointermove", (e) => tip.show(html, e.clientX, e.clientY));
  part.addEventListener("pointerleave", () => tip.hide());
  part.addEventListener("focus", () => tip.showFor(part, html));
  part.addEventListener("blur", () => tip.hide());
  svg.append(part);
  x += width;
});
```

`tipHTML()` can hold all of these, in this order. Use two or three.

```html demo
<div class="bb-tip" style="position:static">
  <p class="bb-tip__title">Harris County</p>
  <p class="bb-tip__value">8,288 people</p>
  <p class="bb-tip__row">in the county jail in November 2026</p>
  <p class="bb-tip__kv"><span><i class="bb-tip__swatch" style="--bb-swatch:var(--chart-1)"></i>Per 1,000 residents</span><b>1.65</b></p>
  <p class="bb-tip__kv bb-tip__kv--total"><span>Residents</span><b>5,009,302</b></p>
  <p class="bb-tip__note">Click to follow this county</p>
</div>
```

## Legends

Give `legend()` the same color map the chart uses, so the two can't disagree. Put it between the note and the plot with `.bb-legend--inline`. For lines pass `{ line: true }`. `legend: true` on a recipe draws the key under the plot instead, inside the chart and its PNG.

For anything else, pass a list. The shape should look like the mark.

```html demo
<div class="bb-legend" id="shapes"></div>
```
```js run
import { legend, story } from "./dist/1.2/bluebonnet-charts.js";

legend("shapes", [
  { label: "Bar or area", color: "var(--chart-1)" },
  { label: "Line", color: "var(--chart-1)", shape: "line" },
  { label: "Projected", color: "var(--chart-1)", shape: "dash" },
  { label: "Second line to compare", color: "var(--ink-muted)", shape: "dots" },
  { label: "Reference line", color: story.reference, shape: "ref" },
  { label: "A shaded period", color: story.band, shape: "band" },
  { label: "Estimated", color: "var(--chart-1)", shape: "hatch" },
  { label: "Dot", color: "var(--chart-1)", shape: "dot" },
  { label: "Square", color: "var(--chart-2)", shape: "square" },
  { label: "Diamond", color: "var(--chart-3)", shape: "diamond" },
  { label: "First of two values", color: "var(--ink-muted)", shape: "ring" },
  { label: "Switched off", color: "var(--chart-4)", faded: true },
]);
```

- Keep the order of the chart: the order of the lines at their right end, or the stack from the top or bottom.
- Two or three words an entry. Give the unit in the note or a `.bb-legend__title`.

The HTML it writes, for a page without script:

```html demo
<div class="bb-legend">
  <p class="bb-legend__title">People in jail per 1,000 residents</p>
  <ul class="bb-legend__items">
    <li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch:var(--chart-1)" aria-hidden="true"></span>On the border</li>
    <li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch:var(--chart-context)" aria-hidden="true"></span>Elsewhere</li>
    <li class="bb-legend__item"><span class="bb-legend__swatch bb-legend__swatch--dot bb-legend__swatch--hollow" style="--bb-swatch:var(--chart-1)" aria-hidden="true"></span>Estimated</li>
  </ul>
</div>
```
```jsx
<Legend title="People in jail per 1,000 residents" items={[
  { label: "On the border", color: "var(--chart-1)" },
  { label: "Elsewhere", color: "var(--chart-context)" },
]} />
```

## Accessibility

- A tip in a TanStack chart opens with the arrow keys as well as the pointer. `floatingTip()` is announced when it changes, but you must show it on focus yourself, as above.
- Everything in a tip should also be in the data table. Touch screens and printers have no pointer.
- Swatches are hidden from screen readers and the names are read as a list. Put `aria-hidden="true"` on ones you write by hand.
- Shape helps as much as color. A dashed projection reads as different in black and white.

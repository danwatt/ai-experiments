---
title: Figure
summary: The frame around a chart: a title that says the finding, a note, a source, downloads and a data table.
keywords: caption, title, source, png, csv, export, download, data table, bb-chart, mount
classes: bb-chart
js: bluebonnet-marks.js: chart, figureData, figureTools, figurePNG; bluebonnet-report.js: dataTable
needs: charts
related: components/copy-and-download, components/report-layout, components/panel, charts/tips-and-legends, components/print-and-share
---

```html thumb
<div style="width:210px;font-family:var(--font-ui);color:var(--ink)"><p style="margin:0;font:600 13px/1.2 var(--font-display)">Revenue passed $1 billion</p><p style="margin:2px 0 6px;font-size:10px;color:var(--ink-muted)">Net patient revenue, 2018 to 2024</p><svg viewBox="0 0 210 44" width="210" height="44" style="display:block"><path d="M0 43H210" stroke="var(--line-strong)"/><path d="M4 30L38 26L72 26L106 23L140 21L174 17L206 9" fill="none" stroke="var(--chart-1)" stroke-width="2"/></svg><p style="margin:5px 0 0;font-size:10px;color:var(--ink-muted)">Source: Medicare cost reports</p></div>
```

```html demo plain
<figure class="bb-chart" id="fig-parkland">
  <div class="bb-chart__head">
    <div>
      <h2 class="bb-chart__title">Parkland’s patient revenue passed $1 billion in 2023</h2>
      <p class="bb-chart__note">Net patient revenue at Parkland Health in Dallas, by fiscal year, 2018 to 2024</p>
    </div>
    <div class="bb-chart__tools"></div>
  </div>
  <div class="bb-chart__plot" id="parkland" style="--bb-plot-h:260px; --bb-plot-h-sm:220px" data-label="Net patient revenue at Parkland Health, rising from $804 million in 2018 to $1.17 billion in 2024"></div>
  <p class="bb-chart__source">Source: <a href="https://data.cms.gov/provider-compliance/cost-reports/hospital-provider-cost-report">Medicare cost reports</a></p>
</figure>
```
```js run
import { barChart, chart, figureData, tipText, valueAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const revenue = [[2018, 804], [2019, 888], [2020, 885], [2021, 939], [2022, 985], [2023, 1054], [2024, 1173]]
  .map(([year, millions]) => ({ year: String(year), usd: millions * 1e6 }));

chart("parkland", barChart(revenue, {
  x: "year", y: "usd",
  valueAxis: valueAxis({ count: 3, format: (v) => fmt.tick(v, { unit: "$" }) }),
  tip: tipText((d) => `${d.year}: ${fmt.money(d.usd)}`),
}));
figureData("fig-parkland", revenue, [
  { key: "year", label: "Fiscal year" },
  { key: "usd", label: "Net patient revenue", numeric: true, format: (v) => fmt.money(v) },
], { caption: "Net patient revenue, Parkland Health", name: "parkland-revenue" });
```

## When to use

- Around every chart and diagram in a report, whether TanStack, HTML bars or your own SVG draws it.

## When not to use

- As a box. A figure has no border or background, because it is part of the text. When a chart shares a screen with controls, put the figure in a [panel](page:components/panel).
- For a map with a side panel. See [map with detail](page:patterns/map-with-detail).
- For a [sparkline](page:charts/sparkline), which belongs to the line of text it sits in.

## The words

- **Title**: the finding, in a sentence. "Solar passed coal in 2025", not "Generation by fuel".
- **Note**: what is measured, in what unit, where and when. Also anything left out, and any axis that doesn't start at zero.
- **Source**: who published the data, linked to the page it came from. Add how you changed it, if you did.
- Use the heading level the page needs. The class sets the size.
- In a [report](page:components/report-layout), the title is numbered "Fig. 1" by itself. Add `.bb-chart--unnumbered` to skip one.

## Drawing the chart

`chart()` puts a definition from a recipe into an element. Call it again whenever the data or a control changes. It clears away the old chart first.

```js
import { chart, lineChart, yearAxis } from "./dist/1.2/bluebonnet-marks.js";

// Height and name come from the element: --bb-plot-h and data-label
chart("trend", lineChart(rows, options));

// Or give them here, and answer a click on a mark
chart("trend", lineChart(rows, options), { height: 320, label: "Power by year", onPick: (d) => showYear(d.year) });

// Build it from the width, when a phone needs a different chart
chart("trend", (width) => lineChart(rows, { ...options, labels: width > 600 }));

// Take it away
chart("trend", null);
```

A chart fills its box and follows it as the page gets wider or narrower. Colors follow the theme and the palette. Neither needs a redraw.

Set the height in CSS, so the page doesn't jump when the chart arrives: `--bb-plot-h` on the plot, and `--bb-plot-h-sm` for phones.

## The table and downloads

`figureData()` does three things: a folded table, a CSV of the same rows, and a PNG with the title, note and source drawn in. Call it after `chart()`, every time. The buttons go in `.bb-chart__tools` if there is one, or under the source.

- Give `csv` other rows when the file should hold more than the table: raw values, or every month.
- `tools: false` leaves out the buttons. `figureTools()` adds the buttons without a table.
- For a figure that TanStack doesn't draw, there is no PNG. Write the table with `dataTable()`.

```html demo plain
<figure class="bb-chart" id="fig-cells">
  <h3 class="bb-chart__title">Most people in Texas jails haven’t been tried</h3>
  <p class="bb-chart__note">People in county jails by status, November 2026</p>
  <div class="bb-chart__plot"><ul class="bb-bars" id="status"></ul></div>
  <p class="bb-chart__source">Source: <a href="https://www.tcjs.state.tx.us/population-reports/">Texas Commission on Jail Standards</a></p>
</figure>
```
```js run
import { bars, dataTable, fmt } from "./dist/1.2/bluebonnet-report.js";

const jailed = [
  { label: "Waiting for trial", value: 51108 }, { label: "Waiting for state prison", value: 9297 },
  { label: "Parole violation", value: 4495 }, { label: "Serving a county sentence", value: 1739 }, { label: "Other", value: 1627 },
];
bars(document.getElementById("status"), jailed, { ariaLabel: "People in Texas county jails by status, November 2026" });
document.getElementById("fig-cells").insertAdjacentHTML("beforeend", dataTable(jailed, [
  { key: "label", label: "Status" },
  { key: "value", label: "People", numeric: true, format: (v) => fmt.num(v) },
], { caption: "People in Texas county jails, November 2026" }));
```

## A picture of the figure

`figurePNG()` returns the picture without saving it, for a preview or a share button. It uses the theme that is on when it is called.

```html demo plain
<figure class="bb-chart" id="fig-shot">
  <h3 class="bb-chart__title">Batteries lead the line to join the grid</h3>
  <p class="bb-chart__note">Gigawatts asking to join the ERCOT grid, November 2026</p>
  <div class="bb-chart__plot" id="shot" style="--bb-plot-h:200px" data-label="Gigawatts asking to join the ERCOT grid: battery 160, solar 156, gas 94, wind 51"></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/mp/data-products/data-product-details?id=PG7-200-ER">ERCOT GIS report</a></p>
</figure>
<p style="margin-top:var(--space-4)"><button class="bb-btn bb-btn--sm" type="button" id="make-shot">Show the picture</button></p>
<img id="shot-preview" alt="The figure above, as a PNG" hidden style="max-width:100%;border:1px solid var(--line)">
```
```js run
import { barChart, chart, figurePNG, valueAxis } from "./dist/1.2/bluebonnet-marks.js";

const queue = [["Battery", 160.1], ["Solar", 155.8], ["Gas", 94.4], ["Wind", 50.8]].map(([type, gw]) => ({ type, gw }));
chart("shot", barChart(queue, { x: "gw", y: "type", horizontal: true, labels: (v) => Math.round(v), valueAxis: valueAxis({ label: "Gigawatts" }) }));

document.getElementById("make-shot").addEventListener("click", async () => {
  const blob = await figurePNG(document.getElementById("fig-shot"));
  const img = document.getElementById("shot-preview");
  URL.revokeObjectURL(img.src);
  img.src = URL.createObjectURL(blob);
  img.hidden = false;
});
```

## In React

Give the same definition to TanStack's React component. `figureTools()` still works on the figure in an effect.

```js
import { Chart } from "@tanstack/charts/react";
import { lineChart } from "./dist/1.2/bluebonnet-marks.js";

<Chart definition={lineChart(rows, options)} height={300} ariaLabel="Power by year" />
```

## Printing

A figure isn't split across pages, and the buttons are left out. `printReady()` opens every data table first. See [print and share](page:components/print-and-share).

## Accessibility

- `data-label` is the chart's name for a screen reader. Say what the picture shows, with a number or two. "Line chart of revenue" helps nobody.
- The data table is a real table inside a `<details>`, so it can be opened with a keyboard. When you draw again it stays open if it was.
- The PNG and CSV buttons name the figure they belong to.
- Tab moves into a chart, and the arrow keys move from mark to mark and show the tip.

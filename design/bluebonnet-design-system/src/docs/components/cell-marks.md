---
title: Cell marks
summary: Small marks that help a table cell read faster: bars, shading, dots, signs, tiny lines and preliminary rows.
keywords: cell bar, data bar, heat cell, swatch, series color, conditional formatting, in-cell chart, red negative, estimated, provisional
classes: bb-cellbar, bb-dot, bb-neg, bb-prelim
related: components/table, components/table-from-rows, components/badge, charts/sparkline
---

```html thumb
<table class="bb-table bb-table--compact" style="width:13rem;--bb-cellbar-width:3rem"><tbody><tr><td><i class="bb-dot" style="--bb-swatch:var(--chart-1)"></i>Wind</td><td class="bb-num"><span class="bb-cellbar" style="--v:1">115</span></td></tr><tr><td><i class="bb-dot" style="--bb-swatch:var(--chart-2)"></i>Solar</td><td class="bb-num"><span class="bb-cellbar" style="--v:.59">68</span></td></tr><tr><td><i class="bb-dot" style="--bb-swatch:var(--chart-3)"></i>Coal</td><td class="bb-num"><span class="bb-cellbar" style="--v:.55">63</span></td></tr></tbody></table>
```

```html demo
<div class="bb-table-wrap" id="districts"></div>
```
```js run
import { table, sparkline, fmt } from "./dist/1.2/bluebonnet-report.js";

const districts = [ // $ thousands, from each district's audited statements; tax is fiscal 2015 to 2024
  { name: "Parkland", income: -783255, tax: [496300, 535646, 575745, 620998, 679133, 704893, 752632, 757736, 806924, 816393] },
  { name: "University Health", income: -407085, tax: [325145, 366930, 399652, 426516, 454415, 483377, 512245, 542219, 619750, 678467] },
  { name: "JPS", income: -308547, tax: [307019, 319611, 351118, 380265, 413858, 460128, 479150, 513773, 574072, 538554] },
  { name: "UMC El Paso", income: -172634, tax: [85751, 87776, 95526, 104590, 111013, 122635, 127490, 129390, 133442, 148473] },
];
const millions = (v) => fmt.num(v / 1000, { digits: 1 });
table(document.getElementById("districts"), {
  columns: [
    { key: "name", label: "Hospital district", rowHeader: true },
    { key: "last", label: 'Property tax, FY2024<span class="bb-unit">$ millions</span>', value: (r) => r.tax.at(-1), format: millions, bar: true },
    { key: "tax", label: "Since FY2015", sort: false, text: true, cell: (r) => `<span style="color:var(--chart-1)">${sparkline(r.tax, { label: `From ${millions(r.tax[0])} to ${millions(r.tax.at(-1))} million dollars` })}</span>` },
    { key: "income", label: 'Operating income<span class="bb-unit">$ millions</span>', format: millions, cls: (v) => (v < 0 ? "bb-neg" : "") },
  ],
}).update(districts);
```

## When to use

- When a column of numbers has a pattern that people should see before they read: bars for size, shading for highs and lows.
- When a row in the table is also a line or a bar in a chart. A dot in the same color ties the two together.
- When some rows are preliminary and could change.

## When not to use

- On every column. Two kinds of mark in one table is plenty.
- In place of the number. Marks sit beside the value and never replace it.
- To rank a few rows by one number. [Bars](page:components/bars) are longer and easier to compare.

## Bars in cells

Put the number inside a `.bb-cellbar` and set `--v` to its share of the column's largest value. The bar for the row in the text takes `.is-focus`, or gets it from an `.is-highlight` row. On the table, set `--bb-cellbar-value` to about the width of the longest number, so the bars start in the same place. In a table drawn from data, `bar: true` on the column does all of this.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--compact" style="--bb-cellbar-value: 5ch">
  <thead><tr><th scope="col">Source</th><th scope="col" class="bb-num">ERCOT, 2025<span class="bb-unit">billion kWh</span></th></tr></thead>
  <tbody>
    <tr><th scope="row">Gas</th><td class="bb-num"><span class="bb-cellbar" style="--v:1">200.6</span></td></tr>
    <tr><th scope="row">Wind</th><td class="bb-num"><span class="bb-cellbar" style="--v:.573">114.9</span></td></tr>
    <tr class="is-highlight"><th scope="row">Solar</th><td class="bb-num"><span class="bb-cellbar" style="--v:.338">67.8</span></td></tr>
    <tr><th scope="row">Coal</th><td class="bb-num"><span class="bb-cellbar" style="--v:.314">63.0</span></td></tr>
    <tr><th scope="row">Nuclear</th><td class="bb-num"><span class="bb-cellbar" style="--v:.209">41.9</span></td></tr>
  </tbody>
</table></div>
```

Make the bars longer or shorter for a whole table with `--bb-cellbar-width`.

## Shaded cells

`data-heat` fills a cell with one of the seven steps of the sequential ramp. The text turns light on the dark steps, in both themes. Use it when values fall into named classes, and say what the steps are.

```html demo
<div class="bb-table-wrap"><table class="bb-table">
  <thead><tr><th scope="col">County</th><th scope="col" class="bb-num">Turnout, November 2024</th></tr></thead>
  <tbody>
    <tr><th scope="row">Collin</th><td class="bb-num" data-heat="7">69.2%</td></tr>
    <tr><th scope="row">Denton</th><td class="bb-num" data-heat="6">67.5%</td></tr>
    <tr><th scope="row">Tarrant</th><td class="bb-num" data-heat="4">63.0%</td></tr>
    <tr><th scope="row">Harris</th><td class="bb-num" data-heat="2">58.1%</td></tr>
    <tr><th scope="row">El Paso</th><td class="bb-num" data-heat="1">48.6%</td></tr>
  </tbody>
</table></div>
```

To shade a whole grid smoothly from low to high, use a [heat table](page:components/table#heat-table) instead. A `span` can take `data-heat` too, for a value in a sentence.

## Dots

`.bb-dot` before a name shows which line, bar or area it is in the chart. Its color comes from `--bb-swatch`, so use the same token as the chart. Give two series that could be confused different shapes. The ring is for a start value or an estimate.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--nums">
  <thead><tr><th scope="col">Governor, November 2026</th><th scope="col">Votes</th><th scope="col">Share</th></tr></thead>
  <tbody>
    <tr><th scope="row"><i class="bb-dot" style="--bb-swatch: var(--party-dem)"></i>Gina Hinojosa (D)</th><td>5,253,023</td><td>52.8%</td></tr>
    <tr><th scope="row"><i class="bb-dot bb-dot--square" style="--bb-swatch: var(--party-rep)"></i>Greg Abbott (R)</th><td>4,540,462</td><td>45.6%</td></tr>
    <tr><th scope="row"><i class="bb-dot bb-dot--diamond" style="--bb-swatch: var(--chart-context)"></i>Pat Dixon (L)</th><td>148,618</td><td>1.5%</td></tr>
  </tbody>
</table></div>
```

`.bb-dots` holds several dots that read as one key, for a mark that comes in more than one color.

```html demo
<p class="bb-chart__note"><span class="bb-dots"><i class="bb-dot bb-dot--sm" style="--bb-swatch: var(--chart-div-7)"></i><i class="bb-dot bb-dot--sm" style="--bb-swatch: var(--chart-div-1)"></i></span> One dot is one day, colder or warmer than normal</p>
```

## Above and below zero

`.bb-neg` colors a loss or a fall. Use `.bb-pos` only in a column that has both, such as changes. The sign stays, because some people can't tell the colors apart. Write a real minus sign (−), as `fmt` does.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--nums bb-table--compact">
  <thead><tr><th scope="col">County</th><th scope="col">People, 2020</th><th scope="col">Change by July 2024</th></tr></thead>
  <tbody>
    <tr><th scope="row">Kaufman</th><td>145,310</td><td class="bb-pos">+36.3%</td></tr>
    <tr><th scope="row">Hays</th><td>241,067</td><td class="bb-pos">+22.1%</td></tr>
    <tr><th scope="row">Nueces</th><td>353,178</td><td class="bb-neg">−0.1%</td></tr>
    <tr><th scope="row">Jefferson</th><td>256,526</td><td class="bb-neg">−0.8%</td></tr>
  </tbody>
</table></div>
```

## Tiny lines

[`sparkline()`](page:charts/sparkline) returns a small line as HTML that fits in a cell, as in the first table on this page. Start and end values in the label tell a screen reader what the line shows. When rows should be compared by height, give them all the same `min` and `max`.

## Preliminary rows

`.is-prelim` hatches a row whose numbers aren't final. Put a badge in the row as well, so it is said in words.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--nums">
  <caption>ERCOT generation, billion kWh</caption>
  <thead><tr><th scope="col">Month</th><th scope="col">Wind</th><th scope="col">Solar</th><th scope="col">Gas</th></tr></thead>
  <tbody>
    <tr><th scope="row">September 2026</th><td>8.7</td><td>8.1</td><td>23.8</td></tr>
    <tr class="is-prelim"><th scope="row">October 2026 <span class="bb-badge bb-badge--prelim">Preliminary</span></th><td>8.7</td><td>6.3</td><td>18.7</td></tr>
    <tr class="is-prelim"><th scope="row">November 2026 <span class="bb-badge bb-badge--prelim">Preliminary</span></th><td>7.6</td><td>5.2</td><td>16.3</td></tr>
  </tbody>
</table></div>
```

For one estimated number in a row of final ones, use [`.bb-est`](page:components/notes-and-citations) and write "est." beside it.

## Accessibility

- Bars and dots are decoration beside a value or a name. A dot with no words beside it needs a parent with `role="img"` and an `aria-label`.
- No mark carries meaning by color alone: a change has its sign, a shaded cell its number, a preliminary row its badge.
- As [phone cards](page:components/table#on-a-phone), shaded cells show a small square of their color instead of a fill.

---
title: Stacked bars
summary: Horizontal bars on one axis, split into parts, shown as shares, or drawn as two values joined by a line.
keywords: dumbbell, range, before and after, 100% stacked, composition, part to whole, ranking, comparison, small screen chart, lollipop
classes: bb-bars-stacked
js: bluebonnet-report.js: stackedBars
track: bb-bars--stacked, stackedBars
related: components/bars, components/share-bar, components/diverging-bars, charts/slope-and-dumbbell, charts/columns-and-bars
---

```html thumb
<ol class="bb-bars bb-bars--stacked" style="margin:0;width:13rem"><li style="--v:1;grid-template-columns:3.2rem 1fr 2.2rem;gap:8px"><span class="bb-bars__label">Dallas</span><span class="bb-bars__track"><span class="bb-bars__bar"><i style="--v:.63;--bb-swatch:var(--chart-1)"></i><i style="--v:.25;--bb-swatch:var(--chart-2)"></i><i style="--v:.12;--bb-swatch:var(--chart-3)"></i></span></span><span class="bb-bars__value">2.35</span></li><li style="--v:.83;grid-template-columns:3.2rem 1fr 2.2rem;gap:8px"><span class="bb-bars__label">Bexar</span><span class="bb-bars__track"><span class="bb-bars__bar"><i style="--v:.93;--bb-swatch:var(--chart-1)"></i><i style="--v:.07;--bb-swatch:var(--chart-3)"></i></span></span><span class="bb-bars__value">1.95</span></li><li style="--v:.55;grid-template-columns:3.2rem 1fr 2.2rem;gap:8px"><span class="bb-bars__label">Tarrant</span><span class="bb-bars__track"><span class="bb-bars__bar"><i style="--v:.66;--bb-swatch:var(--chart-1)"></i><i style="--v:.23;--bb-swatch:var(--chart-2)"></i><i style="--v:.11;--bb-swatch:var(--chart-3)"></i></span></span><span class="bb-bars__value">1.29</span></li></ol>
```

```html demo
<div class="bb-legend bb-legend--inline"><ul class="bb-legend__items">
  <li class="bb-legend__item"><i class="bb-legend__swatch" style="--bb-swatch: var(--chart-1)"></i>Patients and insurers</li>
  <li class="bb-legend__item"><i class="bb-legend__swatch" style="--bb-swatch: var(--chart-2)"></i>Supplemental Medicaid</li>
  <li class="bb-legend__item"><i class="bb-legend__swatch" style="--bb-swatch: var(--chart-3)"></i>Other</li>
</ul></div>
<div id="revenue"></div>
```
```js run
import { stackedBars, fmt } from "./dist/1.2/bluebonnet-report.js";

const rows = [ // fiscal 2024, $ thousands, from each district's audited statements
  { id: "parkland", label: "Parkland", values: { patients: 1487648, medicaid: 586174, other: 278289 } },
  { id: "harris", label: "Harris Health", values: { patients: 748066, medicaid: 697728, other: 119178 } },
  { id: "jps", label: "JPS", values: { patients: 855871, medicaid: 292901, other: 142421 } },
  { id: "elpaso", label: "UMC El Paso", values: { patients: 520888, medicaid: 141927, other: 88963 } },
];
stackedBars("revenue", rows, {
  series: [
    { key: "patients", label: "Patients and insurers", color: "var(--chart-1)" },
    { key: "medicaid", label: "Supplemental Medicaid", color: "var(--chart-2)" },
    { key: "other", label: "Other", color: "var(--chart-3)" },
  ],
  format: (v) => fmt.money(v * 1000),
  axisFormat: (v) => fmt.tick(v * 1000, { unit: "$" }),
  label: "Operating revenue by source, fiscal 2024",
});
```

`stackedBars()` draws the list into an empty `<div>`. Values that are missing or below zero draw nothing.

## When to use

- To compare both the total and what it is made of, for several things.
- To compare a start and an end for each row, with the [dumbbell](#two-values-per-row).
- For a long ranking that has to work on a phone and by keyboard, where a chart in SVG would be hard to read.

## When not to use

- For one number per row. Use [bars](page:components/bars).
- For the parts of one thing. Use a [share bar](page:components/share-bar).
- To compare the middle parts closely. Only the first part starts at the same place in every row, so give the others a chart of their own.
- For parts that change over time. Use an [area chart](page:charts/area) or columns.

## Shares

`share: true` draws every bar to 100%, so the makeup stands out and the size drops away. `head` holds a row at the top to compare with, and `value` changes what the right column says.

```html demo
<div class="bb-legend bb-legend--inline"><ul class="bb-legend__items">
  <li class="bb-legend__item"><i class="bb-legend__swatch" style="--bb-swatch: var(--chart-2)"></i>Wind</li>
  <li class="bb-legend__item"><i class="bb-legend__swatch" style="--bb-swatch: var(--chart-4)"></i>Solar</li>
  <li class="bb-legend__item"><i class="bb-legend__swatch" style="--bb-swatch: var(--chart-context)"></i>Everything else</li>
</ul></div>
<div id="mix"></div>
```
```js run
import { stackedBars, fmt } from "./dist/1.2/bluebonnet-report.js";

const mix = (year, wind, solar, total) => ({ id: year, label: String(year), values: { wind, solar, rest: total - wind - solar } });
stackedBars("mix", [mix(2022, 107.3, 24.2, 429.1), mix(2023, 108.0, 32.4, 444.9), mix(2024, 111.7, 48.2, 464.5), mix(2025, 114.9, 67.8, 494.8)], {
  head: [mix(2019, 76.7, 4.4, 383.4)],
  share: true,
  series: [
    { key: "wind", label: "Wind", color: "var(--chart-2)" },
    { key: "solar", label: "Solar", color: "var(--chart-4)" },
    { key: "rest", label: "Everything else", color: "var(--chart-context)" },
  ],
  format: (v) => `${fmt.num(v, { digits: 1 })} billion kWh`,
  value: (row, total) => fmt.pct((row.values.wind + row.values.solar) / total),
  label: "Wind and solar as a share of ERCOT generation",
});
```

## Two values per row

`variant: "dumbbell"` joins a start (`from`, an open ring) and an end (`to`, a dot). Set `domain` to the two ends of the axis. A row with a missing value says why in `na`.

```html demo
<div class="bb-legend bb-legend--inline"><ul class="bb-legend__items">
  <li class="bb-legend__item"><i class="bb-legend__swatch bb-legend__swatch--ring"></i>Fiscal 2015</li>
  <li class="bb-legend__item"><i class="bb-legend__swatch bb-legend__swatch--dot"></i>Fiscal 2024</li>
</ul></div>
<div id="tax"></div>
```
```js run
import { stackedBars, fmt } from "./dist/1.2/bluebonnet-report.js";

const money = (v) => fmt.money(v * 1000);
stackedBars("tax", [ // property tax, $ thousands
  { id: "harris", label: "Harris Health", from: 635363, to: 874155 },
  { id: "parkland", label: "Parkland", from: 496300, to: 816393 },
  { id: "uh", label: "University Health", from: 325145, to: 678467 },
  { id: "jps", label: "JPS", from: 307019, to: 538554 },
  { id: "elpaso", label: "UMC El Paso", from: 85751, to: 148473 },
  { id: "lubbock", label: "UMC Lubbock", from: null, to: 35819, na: "No 2015 audit" },
], {
  variant: "dumbbell",
  domain: [0, 1000000],
  format: money,
  axisFormat: (v) => fmt.tick(v * 1000, { unit: "$" }),
  value: (r) => (r.from ? fmt.change(r.to / r.from - 1, { unit: "%", digits: 0 }) : "–"),
  label: "Property tax revenue, fiscal 2015 and 2024",
});
```

## A long list

`window` cuts a ranking to its ends and the rows around the `focus`, and shows each row's place. With `onPick`, each name is a button. Pass the new focus and draw again, and the keyboard stays on the same row. The options are those of [`windowRows()`](page:components/table-from-rows#a-ranking-around-one-row).

```html demo
<div id="ranking"></div>
```
```js run
import { stackedBars, fmt } from "./dist/1.2/bluebonnet-report.js";

const people = { // July 2024, largest first
  Harris: 4996337, Dallas: 2664023, Tarrant: 2230026, Bexar: 2138943, Travis: 1374926, Collin: 1254211, Denton: 1046225,
  "Fort Bend": 951029, Hidalgo: 913618, "El Paso": 879887, Montgomery: 751185, Williamson: 729011, Cameron: 432954,
  Brazoria: 411414, Bell: 397441, Galveston: 367365, Nueces: 352927, Lubbock: 325135, Hays: 294343, Webb: 280569,
};
const rows = Object.entries(people).map(([name, n]) => ({ id: name, label: name, values: { people: n } }));

function draw(focus) {
  stackedBars("ranking", rows, {
    series: [{ key: "people", label: "People", color: "var(--chart-1)" }],
    focus,
    window: { max: 12, edge: 3, around: 2 },
    clip: 0.9,
    format: (v) => fmt.compact(v),
    axisFormat: (v) => fmt.tick(v),
    total: false,
    onPick: draw,
    label: "People by county, July 2024",
  });
}
draw("Williamson");
```

`clip: 0.9` ends the axis near the 90th percentile, so Harris County doesn't flatten everyone else. Its bar runs past the end and fades. The number beside it is still exact.

To show every row instead, put the list in a `.bb-bars-scroll`. The axis stays at the top, and the list keeps its place when it is redrawn.

## Making them read well

- Add a [legend](page:charts/tips-and-legends) above the list. The bars have no names on their parts.
- Keep it to about five parts, in the same order and colors in every row. Put the part that matters first.
- Sort by the total, or by the part that matters.
- Pointing at a row, or moving to its button, shows every part in a tip. Set `tip: false` when the text beside the list says it already.
- Under 520px the name and value columns narrow and half the ticks drop out. Set `columns` when your names need more room.

## Accessibility

- It is an ordered list, and the value column is text. The bars and the axis are hidden from screen readers, so put the parts that matter in `value` or in a [data table](page:components/table-from-rows#the-numbers-behind-a-chart) under the list.
- With `onPick`, names are buttons and the picked one has `aria-current`.
- The picked row is outlined and marked with ▸, not only colored.

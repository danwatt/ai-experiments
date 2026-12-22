---
title: Table from rows
nav: Table from rows
summary: Draws a data table from an array and redraws it as the reader sorts, filters and picks rows.
keywords: sortable, sorting, datagrid, renderTable, totals, subtotals, csv, clickable rows, rank, show all, sections, chart data
js: bluebonnet-report.js: table, dataTable, windowRows
related: components/table, components/cell-marks, components/source-cells, patterns/filter-a-chart
---

```html thumb
<table class="bb-table bb-table--compact" style="width:13rem"><thead><tr><th aria-sort="none"><span class="bb-sort">County<span class="bb-sort__icon"></span></span></th><th class="bb-num" aria-sort="descending"><span class="bb-sort">People<span class="bb-sort__icon"></span></span></th></tr></thead><tbody><tr><td>Harris</td><td class="bb-num">4.73M</td></tr><tr><td>Dallas</td><td class="bb-num">2.61M</td></tr></tbody></table>
```

```html demo
<div class="bb-table-wrap"><table class="bb-table" id="counties"></table></div>
<p id="picked" role="status">Click a county.</p>
```
```js run
import { table, fmt } from "./dist/1.2/bluebonnet-report.js";

const rows = [
  { id: 48201, county: "Harris", people: 4731145, area: 1707 },
  { id: 48113, county: "Dallas", people: 2613539, area: 873 },
  { id: 48439, county: "Tarrant", people: 2110640, area: 864 },
  { id: 48029, county: "Bexar", people: 2009324, area: 1240 },
];
const t = table(document.getElementById("counties"), {
  columns: [
    { key: "county", label: "County", rowHeader: true },
    { key: "people", label: "People, 2020", format: (v) => fmt.num(v), bar: true },
    { key: "area", label: "Square miles", format: (v) => fmt.num(v) },
    { key: "density", label: "Per square mile", value: (r) => r.people / r.area, format: (v) => fmt.num(v) },
  ],
  sort: { key: "people", asc: false },
  rowId: (r) => r.id,
  onRow: (r) => { document.getElementById("picked").textContent = `${r.county}: ${fmt.num(r.people)} people`; },
});
t.update(rows);
```

## When to use

- When the rows come from data and the reader can sort, filter or pick them.
- When the same table is drawn again as a control changes.
- For the numbers behind a chart. [`dataTable()`](#the-numbers-behind-a-chart) folds them under the figure.

## When not to use

- For a short table that never changes. Write the [HTML](page:components/table).
- To rank things by one number. [Bars](page:components/bars) do it with less to read.
- In a React page, use [`<Table>`](page:components/table).

## Columns

A column needs only a `key`. Numbers go to the right and text to the left without being told. Three functions shape what a cell shows:

- `value` works out the raw number. The table sorts by it, scales bars by it and writes it to a CSV file.
- `format` turns that number into text. It is never called for a missing value, which shows an en dash and sorts last in both directions.
- `cell` writes the whole cell, for a name with a dot or a link.

What `label`, `format`, `cell`, `caption` and `empty` return goes in as HTML. Pass a name that comes from data through [`esc()`](page:helpers/format-numbers#text-from-data). A plain field with no `format` is escaped for you.

## Filtering

Your page picks the rows and `update()` draws them, in the sort the reader chose. The second argument changes any option at the same time.

```html demo
<div class="bb-tablebar">
  <p id="found" role="status"></p>
  <label class="bb-choice"><input type="checkbox" id="big"><span class="bb-choice__text">Only over 1 million people</span></label>
  <button class="bb-btn bb-btn--sm" type="button" id="save">Download CSV</button>
</div>
<div class="bb-table-wrap"><table class="bb-table" id="filtered"></table></div>
```
```js run
import { table, fmt } from "./dist/1.2/bluebonnet-report.js";

const counties = [
  { name: "Travis", p2020: 1290188, p2024: 1374926 }, { name: "Collin", p2020: 1064465, p2024: 1254211 },
  { name: "Denton", p2020: 906422, p2024: 1046225 }, { name: "Fort Bend", p2020: 822779, p2024: 951029 },
  { name: "Hidalgo", p2020: 870781, p2024: 913618 }, { name: "El Paso", p2020: 865657, p2024: 879887 },
];
const people = (v) => fmt.num(v);
const t = table(document.getElementById("filtered"), {
  columns: [
    { key: "name", label: "County", rowHeader: true },
    { key: "p2020", label: "People, 2020", format: people },
    { key: "p2024", label: "People, 2024", format: people },
    { key: "growth", label: "Change", value: (r) => r.p2024 / r.p2020 - 1, format: (v) => fmt.change(v, { unit: "%" }) },
  ],
  sort: { key: "growth", asc: false },
  empty: "No county matches.",
});
const big = document.getElementById("big");
function draw() {
  const shown = counties.filter((c) => !big.checked || c.p2024 > 1e6);
  document.getElementById("found").textContent = `${shown.length} of ${counties.length} counties`;
  t.update(shown);
}
big.addEventListener("change", draw);
document.getElementById("save").addEventListener("click", () => t.csv("counties.csv"));
draw();
```

`csv()` downloads every row in the current order, with raw values. To keep the sort in the address, save it in `onSort` with [`urlState()`](page:helpers/url-state).

## Totals

There are two ways to add one:

- `pinned` takes a raw row and draws it through the columns, so the total gets the same formats and works out its own rates. Use it when you have the numbers.
- `total` takes text for each cell. Use it when only some columns have a total. As a function it gets all the rows, so it follows the filter.

A pinned row is drawn first. A total can go on top or, with `position: "bottom"`, last. Both stay where they are when the table is sorted.

```html demo
<div class="bb-table-wrap"><table class="bb-table" id="voters"></table></div>
```
```js run
import { table, fmt } from "./dist/1.2/bluebonnet-report.js";

const n = (v) => fmt.num(v);
table(document.getElementById("voters"), {
  caption: "Voters in the largest counties, November 2024",
  columns: [
    { key: "name", label: "County" },
    { key: "registered", label: "Registered", format: n },
    { key: "voted", label: "Voted", format: n },
    { key: "turnout", label: "Turnout", value: (r) => r.voted / r.registered, format: (v) => fmt.pct(v) },
  ],
  sort: { key: "registered", asc: false },
  pinned: [{ name: "Texas", registered: 18686517, voted: 11460798 }],
  total: (rows) => ({
    position: "bottom",
    cells: { name: "These four", voted: n(rows.reduce((sum, r) => sum + r.voted, 0)) },
  }),
}).update([
  { name: "Harris", registered: 2699848, voted: 1567610 },
  { name: "Dallas", registered: 1472262, voted: 858562 },
  { name: "Tarrant", registered: 1314702, voted: 828544 },
  { name: "Bexar", registered: 1297295, voted: 763198 },
]);
```

## Sections

`sections` splits the rows under header rows, and sorting works inside each one. Its own `total` gets the section's rows and returns a raw row. `groups` is the same idea across the top: names over groups of columns.

```html demo
<div class="bb-table-wrap"><table class="bb-table" id="metros"></table></div>
```
```js run
import { table, fmt } from "./dist/1.2/bluebonnet-report.js";

const n = (v) => fmt.num(v);
const add = (rows, key) => rows.reduce((sum, r) => sum + r[key], 0);
table(document.getElementById("metros"), {
  columns: [
    { key: "name", label: "County", rowHeader: true },
    { key: "p2020", label: "2020", format: n },
    { key: "p2024", label: "2024", format: n },
  ],
  groups: [{}, { label: "People", span: 2 }],
  sort: { key: "p2024", asc: false },
  sections: {
    by: (r) => r.metro,
    label: (metro, rows) => `${metro}<span class="bb-group__note">${rows.length} counties</span>`,
    total: (metro, rows) => ({ name: "Together", p2020: add(rows, "p2020"), p2024: add(rows, "p2024") }),
  },
}).update([
  { metro: "Dallas–Fort Worth", name: "Dallas", p2020: 2613539, p2024: 2664023 },
  { metro: "Dallas–Fort Worth", name: "Tarrant", p2020: 2110640, p2024: 2230026 },
  { metro: "Dallas–Fort Worth", name: "Collin", p2020: 1064465, p2024: 1254211 },
  { metro: "Austin", name: "Travis", p2020: 1290188, p2024: 1374926 },
  { metro: "Austin", name: "Williamson", p2020: 609017, p2024: 729011 },
]);
```

## Long lists

### Show the first few

`limit` draws only the first rows. Give it a button in `more` and the table labels it, shows the rest when it is pressed, and hides it when there is nothing more to show.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--compact" id="first"></table></div>
<div class="bb-tablebar"><button class="bb-btn bb-btn--sm" type="button" id="more"></button></div>
```
```js run
import { table, fmt } from "./dist/1.2/bluebonnet-report.js";

const rows = Object.entries({
  Harris: 4996337, Dallas: 2664023, Tarrant: 2230026, Bexar: 2138943, Travis: 1374926, Collin: 1254211,
  Denton: 1046225, "Fort Bend": 951029, Hidalgo: 913618, "El Paso": 879887,
}).map(([name, people]) => ({ name, people }));
table(document.getElementById("first"), {
  columns: [{ key: "name", label: "County", rowHeader: true }, { key: "people", label: "People, July 2024", format: (v) => fmt.num(v) }],
  limit: 4,
  more: document.getElementById("more"),
}).update(rows);
```

### A ranking around one row

`window` keeps both ends of a ranking and the rows around the one that matters, and counts what it left out. It needs a `rowId`. Every row gets a `rank`, counted from the top of the list as it is sorted now, which you can show as a column. Here a click moves the window.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--compact" id="ranking"></table></div>
```
```js run
import { table, fmt } from "./dist/1.2/bluebonnet-report.js";

const rows = Object.entries({ // largest first
  Harris: 4996337, Dallas: 2664023, Tarrant: 2230026, Bexar: 2138943, Travis: 1374926, Collin: 1254211, Denton: 1046225,
  "Fort Bend": 951029, Hidalgo: 913618, "El Paso": 879887, Montgomery: 751185, Williamson: 729011, Cameron: 432954,
  Brazoria: 411414, Bell: 397441, Galveston: 367365, Nueces: 352927, Lubbock: 325135, Hays: 294343, Webb: 280569,
  McLennan: 270346, Jefferson: 254499, Smith: 249529, Brazos: 248375, Ellis: 232455, Johnson: 211591, Comal: 201483,
  Kaufman: 198007, Guadalupe: 195670, Midland: 184073,
}).map(([name, people]) => ({ name, people }));

let focus = "Lubbock";
const around = () => ({ focus, max: 14, edge: 3, around: 2 });
const t = table(document.getElementById("ranking"), {
  columns: [
    { key: "rank", label: "Rank" },
    { key: "name", label: "County" },
    { key: "people", label: "People, July 2024", format: (v) => fmt.num(v), bar: true },
  ],
  rowId: (r) => r.name,
  highlight: (r) => r.name === focus,
  window: around(),
  onRow: (r) => { focus = r.name; t.update(rows, { window: around() }); },
});
t.update(rows);
```

`windowRows()` is the function behind this. Use it for a list you draw yourself; [stacked bars](page:components/stacked-bars#a-long-list) use it too. With `top: 10` it keeps the first ten rows and the focus, and nothing from the bottom.

```js
import { windowRows } from "./dist/1.2/bluebonnet-report.js";

const list = windowRows(rows, "Lubbock", { key: "name", max: 14, edge: 3, around: 2 });
// [{ rank: 1, name: "Harris", … }, …
//  { gap: 12 }, …
//  { rank: 18, name: "Lubbock", … }, …]
```

## Heat

`heat: true` on a column shades each cell by where it falls between the column's low and high. The table needs `bb-table--heat` in its `className`. A few extreme values can't wash out the rest: 5% of the rows at each end share the lightest and darkest shade, and `heat: { clip: 0 }` turns that off.

```html demo
<div class="bb-table-wrap" id="power"></div>
```
```js run
import { table, fmt } from "./dist/1.2/bluebonnet-report.js";

const gwh = [ // ERCOT, billions of kilowatt-hours
  { year: 2019, wind: 76.7, solar: 4.4, gas: 181.8, coal: 77.9 }, { year: 2020, wind: 87.1, solar: 8.7, gas: 173.8, coal: 68.5 },
  { year: 2021, wind: 95.4, solar: 15.7, gas: 164.4, coal: 74.8 }, { year: 2022, wind: 107.3, solar: 24.2, gas: 183.0, coal: 71.5 },
  { year: 2023, wind: 108.0, solar: 32.4, gas: 200.4, coal: 61.7 }, { year: 2024, wind: 111.7, solar: 48.2, gas: 204.4, coal: 58.3 },
  { year: 2025, wind: 114.9, solar: 67.8, gas: 200.6, coal: 63.0 },
];
const one = (v) => fmt.num(v, { digits: 1 });
table(document.getElementById("power"), {
  className: "bb-table--heat",
  caption: "Power generated in ERCOT, billion kWh",
  columns: [
    { key: "year", label: "Year", text: true, rowHeader: true },
    ...["wind", "solar", "gas", "coal"].map((key) => ({ key, label: key, format: one, heat: { clip: 0 } })),
  ],
}).update(gwh);
```

## The numbers behind a chart

`dataTable()` returns a small table folded under a line of text. Put it last in the [figure](page:charts/figure), so anyone who can't see the chart, or wants the exact number, can open it. Unlike `table()`, it escapes everything it is given.

```html demo
<figure class="bb-chart" id="fig">
  <h3 class="bb-chart__title">Solar passed coal in ERCOT in 2025</h3>
</figure>
```
```js run
import { dataTable, fmt } from "./dist/1.2/bluebonnet-report.js";

const rows = [{ year: 2023, solar: 32.4, coal: 61.7 }, { year: 2024, solar: 48.2, coal: 58.3 }, { year: 2025, solar: 67.8, coal: 63.0 }];
const one = (v) => fmt.num(v, { digits: 1 });
document.getElementById("fig").insertAdjacentHTML("beforeend", dataTable(rows, [
  { key: "year", label: "Year" },
  { key: "solar", label: "Solar, billion kWh", numeric: true, format: one },
  { key: "coal", label: "Coal, billion kWh", numeric: true, format: one },
]));
```

## On a phone

Give the table `className: "bb-table--cards"` to turn rows into cards at 600px and under. The labels are written for you; `cardLabel` shortens one. Or put `className: "bb-hide-sm"` on a column to leave it out. A table drawn into a scrolling box keeps its place when it is redrawn, as long as you pass the box and not the `<table>`.

## Accessibility

- Heads that sort are buttons, and the sorted column has `aria-sort`. Focus stays on the head after a sort.
- With `onRow`, each row takes a tab stop, and Enter or Space does what a click does. After a redraw, focus returns to the same row.
- `rowHeader: true` on the naming column lets a screen reader say which row a number belongs to.
- When a filter changes the rows, say how many there are in an element with `role="status"`, as above.

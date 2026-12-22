---
title: Table
summary: Rows and columns of values to look up or compare. Ruled, not boxed, with the units in the head.
keywords: grid, columns, sticky header, frozen column, heat map, responsive, totals, caption, units, sortable, statement
classes: bb-table
js: bluebonnet-report.js: tableHTML, clickableRows, sortHeaders
react: Table
related: components/table-from-rows, components/cell-marks, components/source-cells, components/bars
---

```html thumb
<table class="bb-table bb-table--compact" style="width:13rem"><thead><tr><th>County</th><th class="bb-num">2020</th><th class="bb-num">2024</th></tr></thead><tbody><tr><td>Harris</td><td class="bb-num">4.73M</td><td class="bb-num">5.00M</td></tr><tr><td>Dallas</td><td class="bb-num">2.61M</td><td class="bb-num">2.66M</td></tr></tbody></table>
```

```html demo
<div class="bb-table-wrap"><table class="bb-table">
  <caption>The four largest counties</caption>
  <thead><tr>
    <th scope="col">County</th>
    <th scope="col" class="bb-num">People<span class="bb-unit">2020 Census</span></th>
    <th scope="col" class="bb-num">People<span class="bb-unit">July 2024</span></th>
    <th scope="col" class="bb-num">Change</th>
  </tr></thead>
  <tbody>
    <tr><th scope="row">Harris</th><td class="bb-num">4,731,145</td><td class="bb-num">4,996,337</td><td class="bb-num">+5.6%</td></tr>
    <tr><th scope="row">Dallas</th><td class="bb-num">2,613,539</td><td class="bb-num">2,664,023</td><td class="bb-num">+1.9%</td></tr>
    <tr class="is-highlight"><th scope="row">Tarrant</th><td class="bb-num">2,110,640</td><td class="bb-num">2,230,026</td><td class="bb-num">+5.7%</td></tr>
    <tr><th scope="row">Bexar</th><td class="bb-num">2,009,324</td><td class="bb-num">2,138,943</td><td class="bb-num">+6.5%</td></tr>
  </tbody>
  <tfoot><tr><th scope="row">All four</th><td class="bb-num">11,464,648</td><td class="bb-num">12,029,329</td><td class="bb-num">+4.9%</td></tr></tfoot>
</table></div>
```
```jsx
const columns = [
  { key: "county", label: "County", sortable: true },
  { key: "people", label: "People, 2020", numeric: true, sortable: true, render: (r) => r.people.toLocaleString("en-US") },
];
const rows = [
  { id: "48201", county: "Harris", people: 4731145 },
  { id: "48113", county: "Dallas", people: 2613539 },
];

<Table caption="The largest counties" columns={columns} rows={rows} defaultSort={{ key: "people", dir: "descending" }} />
```

## When to use

- When people look up exact values, or compare several measures of the same things.
- For the numbers behind a chart, folded under it. [`dataTable()`](page:components/table-from-rows#the-numbers-behind-a-chart) writes that one.

## When not to use

- To rank a few things by one number. [Bars](page:components/bars) are quicker to read.
- For the figures of one county, school or year. Use a [key-value list](page:components/key-value-list) or [facts](page:components/facts).
- For rows that the reader sorts or filters. [`table()`](page:components/table-from-rows) draws this same table from an array and redraws it.

## Numbers and units

Right-align numbers with `.bb-num`, on the head and on every cell, so the digits line up. Put the unit in the head, never in each cell, and give a column the same number of decimals all the way down.

When every column after the first is a number, put `.bb-table--nums` on the table instead. Mark a column of words `.bb-txt` to keep it on the left. `.bb-table--wraphead` lets long heads wrap, so they don't widen their columns.

```html demo
<div class="bb-tablebar"><p>Hospital districts with the most property tax, fiscal 2024</p></div>
<div class="bb-table-wrap"><table class="bb-table bb-table--nums bb-table--wraphead">
  <thead><tr><th scope="col">District</th><th scope="col" class="bb-txt">Year ends</th><th scope="col">Property tax revenue<span class="bb-unit">$ millions</span></th><th scope="col">Operating expenses<span class="bb-unit">$ millions</span></th></tr></thead>
  <tbody>
    <tr><th scope="row">Harris Health<span class="bb-subline">Harris County</span></th><td class="bb-txt">Sep 30</td><td>874.2</td><td>2,381.2</td></tr>
    <tr><th scope="row">Parkland<span class="bb-subline">Dallas County</span></th><td class="bb-txt">Sep 30</td><td>816.4</td><td>3,135.4</td></tr>
    <tr><th scope="row">University Health<span class="bb-subline">Bexar County</span></th><td class="bb-txt">Dec 31</td><td>678.5</td><td>2,354.4</td></tr>
    <tr><th scope="row">JPS<span class="bb-subline">Tarrant County</span></th><td class="bb-txt">Sep 30</td><td>538.6</td><td>1,599.7</td></tr>
  </tbody>
</table></div>
```

`.bb-tablebar` is the line above or below a table: a count or a note on the left, a download button on the right. `.bb-subline` is a second line under a name.

## Rows

### Rows that can be clicked

Use `.bb-table--rows` when a row opens a detail or moves a map. Mark the row on show with `.is-highlight`. `clickableRows()` adds tab stops and the Enter key, so your one click handler is enough.

A row can also stand for rows left out (`.is-gap`) or hold a total among the others (`.is-total`). Neither can be picked.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--rows" id="ranked">
  <thead><tr><th scope="col" class="bb-num">Rank</th><th scope="col">County</th><th scope="col" class="bb-num">People, July 2024</th></tr></thead>
  <tbody>
    <tr class="is-total"><td></td><td>All 254 counties</td><td class="bb-num">31,318,572</td></tr>
    <tr data-id="48201"><td class="bb-num">1</td><td>Harris</td><td class="bb-num">4,996,337</td></tr>
    <tr data-id="48113"><td class="bb-num">2</td><td>Dallas</td><td class="bb-num">2,664,023</td></tr>
    <tr data-id="48439" class="is-highlight"><td class="bb-num">3</td><td>Tarrant</td><td class="bb-num">2,230,026</td></tr>
    <tr class="is-gap"><td colspan="3">⋯ 250 more</td></tr>
    <tr data-id="48301"><td class="bb-num">254</td><td>Loving</td><td class="bb-num">48</td></tr>
  </tbody>
</table></div>
```
```js run
import { clickableRows } from "./dist/1.2/bluebonnet-report.js";

const ranked = document.getElementById("ranked");
ranked.addEventListener("click", (e) => {
  const tr = e.target.closest("tr[data-id]");
  if (!tr) return;
  ranked.querySelector(".is-highlight")?.classList.remove("is-highlight");
  tr.classList.add("is-highlight");
});
clickableRows(ranked.parentElement);
```

### Sections

A `.bb-group` row names the rows under it. Add a note in `.bb-group__note` when the name isn't enough.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--nums">
  <thead><tr><th scope="col">Metro county</th><th scope="col">2020</th><th scope="col">2024</th></tr></thead>
  <tbody>
    <tr class="bb-group"><th scope="rowgroup" colspan="3">Dallas–Fort Worth<span class="bb-group__note">largest four</span></th></tr>
    <tr><th scope="row">Dallas</th><td>2,613,539</td><td>2,664,023</td></tr>
    <tr><th scope="row">Tarrant</th><td>2,110,640</td><td>2,230,026</td></tr>
    <tr><th scope="row">Collin</th><td>1,064,465</td><td>1,254,211</td></tr>
    <tr><th scope="row">Denton</th><td>906,422</td><td>1,046,225</td></tr>
  </tbody>
  <tbody>
    <tr class="bb-group"><th scope="rowgroup" colspan="3">Austin<span class="bb-group__note">largest three</span></th></tr>
    <tr><th scope="row">Travis</th><td>1,290,188</td><td>1,374,926</td></tr>
    <tr><th scope="row">Williamson</th><td>609,017</td><td>729,011</td></tr>
    <tr><th scope="row">Hays</th><td>241,067</td><td>294,343</td></tr>
  </tbody>
</table></div>
```

### A statement

`tableHTML()` writes a table from cells the page has already formatted, such as a budget with a column per year. A row can be an array, or an object with a class: `bb-table__sub` for a line that is part of the one above, `is-total` for a sum, `is-muted` for a row given only for comparison.

```html demo
<div class="bb-table-wrap" id="statement"></div>
```
```js run
import { tableHTML, fmt } from "./dist/1.2/bluebonnet-report.js";

const m = (v) => fmt.num(v / 1000, { digits: 1 }); // the statements are in thousands
const line = (name, a, b, cls) => ({ cls, cells: [name, m(a), m(b)] });
document.getElementById("statement").innerHTML = tableHTML(
  ['Parkland Health<span class="bb-unit">$ millions</span>', "FY2023", "FY2024"],
  [
    line("Operating revenue", 2241043, 2352111),
    line("Patients", 1344189, 1487648, "bb-table__sub"),
    line("Government programs", 635879, 586174, "bb-table__sub"),
    line("Other", 260975, 278289, "bb-table__sub"),
    line("Operating expenses", 3007884, 3135366),
    line("Operating loss", -766841, -783255, "is-total"),
    line("Property tax", 806924, 816393),
    line("Investments, interest and other", 81201, 108069),
    line("Change in net position", 121284, 141207, "is-total"),
  ],
  { rowHeader: true, className: "bb-table--compact" },
);
```

## Heat table

`.bb-table--heat` shades cells so a pattern shows before anyone reads a number. Set `--bb-heat` on each cell, from 0 for the lowest to 1 for the highest, and add `.is-inv` above about .6 to turn the text light. Say in the text what the shading compares: one column, or the whole table as here. Leave totals unshaded.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--heat" style="max-width: 30rem">
  <caption>Wind’s share of the power ERCOT carried</caption>
  <thead><tr><th scope="col">Year</th><th scope="col" class="bb-num">January</th><th scope="col" class="bb-num">April</th><th scope="col" class="bb-num">July</th><th scope="col" class="bb-num">October</th></tr></thead>
  <tbody>
    <tr><th scope="row">2022</th><td class="bb-num" style="--bb-heat:0.37">25.3%</td><td class="bb-num is-inv" style="--bb-heat:1.00">38.1%</td><td class="bb-num" style="--bb-heat:0.07">19.2%</td><td class="bb-num" style="--bb-heat:0.25">22.9%</td></tr>
    <tr><th scope="row">2023</th><td class="bb-num is-inv" style="--bb-heat:0.78">33.7%</td><td class="bb-num is-inv" style="--bb-heat:0.76">33.2%</td><td class="bb-num" style="--bb-heat:0.05">18.9%</td><td class="bb-num" style="--bb-heat:0.34">24.8%</td></tr>
    <tr><th scope="row">2024</th><td class="bb-num" style="--bb-heat:0.22">22.3%</td><td class="bb-num is-inv" style="--bb-heat:0.82">34.5%</td><td class="bb-num" style="--bb-heat:0.01">18.1%</td><td class="bb-num" style="--bb-heat:0.30">23.9%</td></tr>
    <tr><th scope="row">2025</th><td class="bb-num" style="--bb-heat:0.27">23.3%</td><td class="bb-num is-inv" style="--bb-heat:0.75">33.0%</td><td class="bb-num" style="--bb-heat:0.06">19.0%</td><td class="bb-num" style="--bb-heat:0.19">21.6%</td></tr>
    <tr><th scope="row">2026</th><td class="bb-num" style="--bb-heat:0.29">23.7%</td><td class="bb-num" style="--bb-heat:0.57">29.4%</td><td class="bb-num" style="--bb-heat:0.00">17.8%</td><td class="bb-num" style="--bb-heat:0.12">20.3%</td></tr>
  </tbody>
</table></div>
```

[`table()`](page:components/table-from-rows#heat) works the shading out for you. To shade one column in fixed steps, use a [heat cell](page:components/cell-marks#shaded-cells).

## A long or wide table

Put the table in a `.bb-table-wrap--scroll` and add `.bb-table--sticky`: the head and the first column stay in view. The box shows when there is more. The last rows fade over a line of text, and edges shade where rows or columns are hidden. `--bb-table-max-h` sets its height and `--bb-scroll-label` the words.

`.bb-table__groups` puts names over groups of columns. `.bb-table--nowrap` keeps cells on one line.

```html demo
<div class="bb-table-wrap bb-table-wrap--scroll" style="--bb-table-max-h: 18rem" tabindex="0" role="region" aria-label="Voters in the 16 largest counties">
<table class="bb-table bb-table--sticky bb-table--compact bb-table--nowrap">
  <thead>
    <tr class="bb-table__groups"><th></th><th scope="colgroup" colspan="2">People</th><th scope="colgroup" colspan="3">November 2024 election</th></tr>
    <tr><th scope="col">County</th><th scope="col" class="bb-num">2020 Census</th><th scope="col" class="bb-num">July 2024</th><th scope="col" class="bb-num">Registered</th><th scope="col" class="bb-num">Voted</th><th scope="col" class="bb-num">Turnout</th></tr>
  </thead>
  <tbody>
    <tr><th scope="row">Harris</th><td class="bb-num">4,731,145</td><td class="bb-num">4,996,337</td><td class="bb-num">2,699,848</td><td class="bb-num">1,567,610</td><td class="bb-num">58.1%</td></tr>
    <tr><th scope="row">Dallas</th><td class="bb-num">2,613,539</td><td class="bb-num">2,664,023</td><td class="bb-num">1,472,262</td><td class="bb-num">858,562</td><td class="bb-num">58.3%</td></tr>
    <tr><th scope="row">Tarrant</th><td class="bb-num">2,110,640</td><td class="bb-num">2,230,026</td><td class="bb-num">1,314,702</td><td class="bb-num">828,544</td><td class="bb-num">63.0%</td></tr>
    <tr><th scope="row">Bexar</th><td class="bb-num">2,009,324</td><td class="bb-num">2,138,943</td><td class="bb-num">1,297,295</td><td class="bb-num">763,198</td><td class="bb-num">58.8%</td></tr>
    <tr><th scope="row">Travis</th><td class="bb-num">1,290,188</td><td class="bb-num">1,374,926</td><td class="bb-num">928,472</td><td class="bb-num">587,090</td><td class="bb-num">63.2%</td></tr>
    <tr><th scope="row">Collin</th><td class="bb-num">1,064,465</td><td class="bb-num">1,254,211</td><td class="bb-num">751,700</td><td class="bb-num">520,196</td><td class="bb-num">69.2%</td></tr>
    <tr><th scope="row">Denton</th><td class="bb-num">906,422</td><td class="bb-num">1,046,225</td><td class="bb-num">665,965</td><td class="bb-num">449,693</td><td class="bb-num">67.5%</td></tr>
    <tr><th scope="row">Fort Bend</th><td class="bb-num">822,779</td><td class="bb-num">951,029</td><td class="bb-num">558,922</td><td class="bb-num">365,344</td><td class="bb-num">65.4%</td></tr>
    <tr><th scope="row">Hidalgo</th><td class="bb-num">870,781</td><td class="bb-num">913,618</td><td class="bb-num">447,334</td><td class="bb-num">218,345</td><td class="bb-num">48.8%</td></tr>
    <tr><th scope="row">El Paso</th><td class="bb-num">865,657</td><td class="bb-num">879,887</td><td class="bb-num">524,075</td><td class="bb-num">254,677</td><td class="bb-num">48.6%</td></tr>
    <tr><th scope="row">Montgomery</th><td class="bb-num">620,443</td><td class="bb-num">751,185</td><td class="bb-num">456,302</td><td class="bb-num">307,499</td><td class="bb-num">67.4%</td></tr>
    <tr><th scope="row">Williamson</th><td class="bb-num">609,017</td><td class="bb-num">729,011</td><td class="bb-num">448,434</td><td class="bb-num">311,074</td><td class="bb-num">69.4%</td></tr>
    <tr><th scope="row">Cameron</th><td class="bb-num">421,017</td><td class="bb-num">432,954</td><td class="bb-num">238,593</td><td class="bb-num">117,245</td><td class="bb-num">49.1%</td></tr>
    <tr><th scope="row">Brazoria</th><td class="bb-num">372,031</td><td class="bb-num">411,414</td><td class="bb-num">250,833</td><td class="bb-num">162,064</td><td class="bb-num">64.6%</td></tr>
    <tr><th scope="row">Bell</th><td class="bb-num">370,647</td><td class="bb-num">397,441</td><td class="bb-num">241,417</td><td class="bb-num">131,431</td><td class="bb-num">54.4%</td></tr>
    <tr><th scope="row">Galveston</th><td class="bb-num">350,682</td><td class="bb-num">367,365</td><td class="bb-num">246,771</td><td class="bb-num">159,853</td><td class="bb-num">64.8%</td></tr>
  </tbody>
</table></div>
```

## Sort buttons on your own table

For a table your page writes itself, `sortHeaders()` writes the buttons and catches the clicks. The page keeps the sort, orders the rows and redraws. If you don't already have the drawing code, [`table()`](page:components/table-from-rows) is less work.

```html demo
<div class="bb-table-wrap" id="sorted"></div>
```
```js run
import { sortHeaders, fmt } from "./dist/1.2/bluebonnet-report.js";

const counties = [["Collin", 1254211], ["Denton", 1046225], ["Fort Bend", 951029], ["Hidalgo", 913618]];
const box = document.getElementById("sorted");
let sort = { key: "people", asc: false };
const heads = sortHeaders(box, {
  get: () => sort,
  set: (s) => { sort = s; draw(); },
  firstAsc: (key) => key === "county",
});
function draw() {
  const i = sort.key === "county" ? 0 : 1;
  const rows = [...counties].sort((a, b) => (a[i] < b[i] ? -1 : 1) * (sort.asc ? 1 : -1));
  box.innerHTML = `<table class="bb-table"><thead><tr>${heads.th("county", "County")}${heads.th("people", "People, July 2024", "bb-num")}</tr></thead>
    <tbody>${rows.map(([name, n]) => `<tr><th scope="row">${name}</th><td class="bb-num">${fmt.num(n)}</td></tr>`).join("")}</tbody></table>`;
}
draw();
```

## On a phone

A wide table scrolls sideways inside its `.bb-table-wrap`. That is fine for a table people scan. There are two other choices:

- **Cards.** `.bb-table--cards` turns each row into a card at 600px and under, with each value beside its column's name. Best when people read one row at a time. Every `td` needs a `data-label`.
- **Fewer columns.** Put `.bb-hide-sm` on a column's head and cells to leave it out.

Make this window narrower than 600px to see the cards.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--cards">
  <thead><tr><th scope="col">County</th><th scope="col" class="bb-num">Registered</th><th scope="col" class="bb-num">Voted, Nov 2024</th><th scope="col" class="bb-num">Turnout</th></tr></thead>
  <tbody>
    <tr><th scope="row">Tarrant</th><td class="bb-num" data-label="Registered">1,314,702</td><td class="bb-num" data-label="Voted, Nov 2024">828,544</td><td class="bb-num" data-label="Turnout">63.0%</td></tr>
    <tr><th scope="row">Denton</th><td class="bb-num" data-label="Registered">665,965</td><td class="bb-num" data-label="Voted, Nov 2024">449,693</td><td class="bb-num" data-label="Turnout">67.5%</td></tr>
    <tr><th scope="row">Parker</th><td class="bb-num" data-label="Registered">127,941</td><td class="bb-num" data-label="Voted, Nov 2024">91,317</td><td class="bb-num" data-label="Turnout">71.4%</td></tr>
  </tbody>
</table></div>
```

## Writing a table

- The caption says what the table shows and for when.
- Sort by the number that matters, largest first, unless people look rows up by name.
- Show a missing value as an en dash (–), not as 0 or a blank.
- Keep the default size for a table with buttons or links in it. Use `.bb-table--compact` for dense figures that people scan.
- Inside a [report](page:components/report-layout), captions are numbered for you ("Table 1").

## Accessibility

- Give every head `scope="col"`, and make the first cell of each row a `<th scope="row">`, so a screen reader can name both when it reads a number.
- A box that scrolls needs a way in for the keyboard. If nothing inside it takes focus, add `tabindex="0"`, `role="region"` and an `aria-label` to it.
- Shading and highlighting are extras. The number is always in the cell.
- As cards, some browsers stop announcing the table as a table. Each value is still read with its label.

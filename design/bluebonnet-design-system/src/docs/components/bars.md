---
title: Bars
summary: Labeled horizontal bars in plain HTML, to rank or compare a handful of things by one number.
keywords: bar chart, horizontal bar, ranking, bar list, top ten, comparison, progress, highlight
classes: bb-bars
js: bluebonnet-report.js: bars
react: Bars
related: components/diverging-bars, components/stacked-bars, components/share-bar, components/cell-marks, charts/columns-and-bars
---

```html thumb
<ol class="bb-bars bb-bars--focus" style="margin:0;width:13rem;grid-template-columns:3.6rem 1fr 2.4rem"><li style="--v:1"><span class="bb-bars__label">Gas</span><span class="bb-bars__bar"></span><span class="bb-bars__value">201</span></li><li style="--v:.57"><span class="bb-bars__label">Wind</span><span class="bb-bars__bar"></span><span class="bb-bars__value">115</span></li><li class="is-focus" style="--v:.34"><span class="bb-bars__label">Solar</span><span class="bb-bars__bar"></span><span class="bb-bars__value">68</span></li><li style="--v:.31"><span class="bb-bars__label">Coal</span><span class="bb-bars__bar"></span><span class="bb-bars__value">63</span></li></ol>
```

```html demo open
<ol class="bb-bars" aria-label="Power generated in ERCOT in 2025, billion kilowatt-hours">
  <li style="--v:1"><span class="bb-bars__label">Gas</span><span class="bb-bars__bar" aria-hidden="true"></span><span class="bb-bars__value">200.6</span></li>
  <li style="--v:.573"><span class="bb-bars__label">Wind</span><span class="bb-bars__bar" aria-hidden="true"></span><span class="bb-bars__value">114.9</span></li>
  <li style="--v:.338"><span class="bb-bars__label">Solar</span><span class="bb-bars__bar" aria-hidden="true"></span><span class="bb-bars__value">67.8</span></li>
  <li style="--v:.314"><span class="bb-bars__label">Coal</span><span class="bb-bars__bar" aria-hidden="true"></span><span class="bb-bars__value">63.0</span></li>
  <li style="--v:.209"><span class="bb-bars__label">Nuclear</span><span class="bb-bars__bar" aria-hidden="true"></span><span class="bb-bars__value">41.9</span></li>
</ol>
```
```jsx
<Bars
  label="Power generated in ERCOT in 2025, billion kilowatt-hours"
  rows={[{ label: "Gas", value: 200.6 }, { label: "Wind", value: 114.9 }, { label: "Solar", value: 67.8 }, { label: "Coal", value: 63.0 }, { label: "Nuclear", value: 41.9 }]}
  format={(v) => v.toFixed(1)}
/>
```

`--v` is the row's value as a share of the longest bar, from 0 to 1.

## When to use

- To compare up to about 15 things by one number, with the number beside each bar.
- When the names are long. They get a column of their own and don't have to tilt.
- When you don't need a chart library. The bars are text and CSS.

## When not to use

- When readers need an axis, a tooltip or two series. Use a [bar chart](page:charts/columns-and-bars).
- For values over time. Use a [line](page:charts/line) or columns.
- For values above and below zero. Use [diverging bars](page:components/diverging-bars).
- For the parts of each thing. Use [stacked bars](page:components/stacked-bars), or a [share bar](page:components/share-bar) for one whole.
- For more than one number per row. Use a [table](page:components/table) with [bars in its cells](page:components/cell-marks#bars-in-cells).

## From data

`bars()` fills the list from an array and works out the lengths. Rows stay in the order you give them, so sort first. `focus` picks out the row the text is about and turns the rest gray.

```html demo
<ol id="turnout"></ol>
```
```js run
import { bars, fmt } from "./dist/1.2/bluebonnet-report.js";

const counties = [
  { name: "Collin", registered: 751700, voted: 520196 },
  { name: "Denton", registered: 665965, voted: 449693 },
  { name: "Tarrant", registered: 1314702, voted: 828544 },
  { name: "Dallas", registered: 1472262, voted: 858562 },
  { name: "Harris", registered: 2699848, voted: 1567610 },
];
const turnout = (c) => c.voted / c.registered;
bars(document.getElementById("turnout"), counties.sort((a, b) => turnout(b) - turnout(a)), {
  label: "name",
  value: turnout,
  format: (v) => fmt.pct(v),
  sub: (c) => `${fmt.compact(c.voted)} voted`,
  max: 1,
  focus: "Tarrant",
  ariaLabel: "Turnout in November 2024",
});
```

Here `max: 1` makes a full bar mean everyone. To compare two lists, give both the same `max`.

## Rows that can be picked

With `onPick`, each row is a button. Draw the list again with a new `focus` to show what was picked.

```html demo
<ol id="tax"></ol>
<p class="bb-chart__note" id="tax-note" role="status"></p>
```
```js run
import { bars, fmt } from "./dist/1.2/bluebonnet-report.js";

const districts = [ // fiscal 2024, $ thousands
  { name: "Harris Health", tax: 874155, prior: 822755 }, { name: "Parkland", tax: 816393, prior: 806924 },
  { name: "University Health", tax: 678467, prior: 619750 }, { name: "JPS", tax: 538554, prior: 574072 },
];
function draw(d) {
  bars(document.getElementById("tax"), districts, {
    label: "name", value: "tax", format: (v) => fmt.money(v * 1000), focus: d.name, onPick: draw,
    ariaLabel: "Property tax for hospital districts, fiscal 2024",
  });
  document.getElementById("tax-note").textContent = `${d.name}: ${fmt.change(d.tax / d.prior - 1, { unit: "%" })} from the year before.`;
}
draw(districts[3]);
```

## Estimates

`.is-est`, or `est` in `bars()`, hatches a bar whose value isn't final. Say what the hatching means in a note under the list.

```html demo
<ol class="bb-bars" aria-label="Solar power generated in ERCOT, 2026, billion kilowatt-hours">
  <li style="--v:1"><span class="bb-bars__label">August</span><span class="bb-bars__bar" aria-hidden="true"></span><span class="bb-bars__value">10.0</span></li>
  <li style="--v:.802"><span class="bb-bars__label">September</span><span class="bb-bars__bar" aria-hidden="true"></span><span class="bb-bars__value">8.1</span></li>
  <li class="is-est" style="--v:.63"><span class="bb-bars__label">October (prelim.)</span><span class="bb-bars__bar" aria-hidden="true"></span><span class="bb-bars__value">6.3</span></li>
  <li class="is-est" style="--v:.519"><span class="bb-bars__label">November (prelim.)</span><span class="bb-bars__bar" aria-hidden="true"></span><span class="bb-bars__value">5.2</span></li>
</ol>
<p class="bb-chart__note">Hatched months use ERCOT's first settlement and may change.</p>
```

## A mark along the bar

To show a target or last year's value, add `.bb-bars__ref` to the bar and put a `.bb-bars__mark` in it. `--at` is the mark's value divided by the bar's value, so it can go past 1. The mark is hidden from screen readers with the bar, so put the second number in the text too.

```html demo
<ol class="bb-bars" style="--bb-bars-value: 8rem" aria-label="Power generated in ERCOT, 2025 and 2024, billion kilowatt-hours">
  <li style="--v:.95"><span class="bb-bars__label">Gas</span><span class="bb-bars__bar bb-bars__ref" aria-hidden="true"><i class="bb-bars__mark" style="--at:1.019"></i></span><span class="bb-bars__value">200.6, was 204.4</span></li>
  <li style="--v:.544"><span class="bb-bars__label">Wind</span><span class="bb-bars__bar bb-bars__ref" aria-hidden="true"><i class="bb-bars__mark" style="--at:.972"></i></span><span class="bb-bars__value">114.9, was 111.7</span></li>
  <li style="--v:.321"><span class="bb-bars__label">Solar</span><span class="bb-bars__bar bb-bars__ref" aria-hidden="true"><i class="bb-bars__mark" style="--at:.711"></i></span><span class="bb-bars__value">67.8, was 48.2</span></li>
</ol>
<p class="bb-chart__note">Bars show 2025. The upright line is 2024.</p>
```

## Making them read well

- Bars start at zero. When the differences are too small to see that way, use [dots](page:components/diverging-bars) or a table.
- Sort by value, largest first, unless the rows have an order of their own, such as months or grades.
- Put the unit in the heading above the list, and keep the values short.
- Widen the names with `--bb-bars-label`. A name that is still too long is cut with an ellipsis.
- Under 520px the name moves above its bar, so nothing is cut.

## Accessibility

- It is an ordered list. A screen reader reads the place, the name and the value; the bar itself is hidden with `aria-hidden`.
- Name the list with `aria-label` or a heading, and include the unit.
- The focus color comes with bold text, so it doesn't rest on color alone.

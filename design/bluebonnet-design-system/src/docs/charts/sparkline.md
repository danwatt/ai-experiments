---
title: Sparkline
summary: A line the size of a word, to show direction beside a number in a table, a tile or a sentence.
keywords: inline chart, tiny chart, trend, micro chart
classes: bb-spark
js: bluebonnet-report.js: sparkline
react: Sparkline
needs: react
related: components/table, components/cell-marks, components/stat, charts/line
---

```html thumb
<div style="width:200px;font:var(--text-data);color:var(--ink)"><p style="display:flex;justify-content:space-between;margin:0;padding:8px 0;border-bottom:1px solid var(--line)"><span>Dallas</span><svg width="72" height="20" viewBox="0 0 72 20" fill="none" stroke="var(--chart-1)" stroke-width="2"><path d="M2 8L14 11L26 10L38 5L48 2L58 9L69 14"/><circle cx="69" cy="14" r="1.5"/></svg><b>577</b></p><p style="display:flex;justify-content:space-between;margin:0;padding:8px 0"><span>El Paso</span><svg width="72" height="20" viewBox="0 0 72 20" fill="none" stroke="var(--chart-1)" stroke-width="2"><path d="M2 5L14 7L26 9L38 10L48 16L58 14L69 16"/><circle cx="69" cy="16" r="1.5"/></svg><b>288</b></p></div>
```

```html demo
<div class="bb-table-wrap">
  <table class="bb-table">
    <caption>Violent crimes reported per 100,000 residents. Source: <a href="https://cde.ucr.cjis.gov/">FBI Crime Data Explorer</a>.</caption>
    <thead><tr><th scope="col">City</th><th scope="col">2010 to 2025</th><th scope="col" class="bb-num">2025</th></tr></thead>
    <tbody id="rates"></tbody>
  </table>
</div>
```
```js run
import { fmt, sparkline } from "./dist/1.2/bluebonnet-report.js";

const cities = {
  Dallas: [765, 681, 675, 664, 665, 694, 762, 775, 759, 872, 900, 829, 798, 692, 662, 577],
  "San Antonio": [635, 519, 503, 631, 539, 587, 718, 707, 627, 708, 745, 704, 895, 701, 606, 533],
  Austin: [480, 430, 409, 363, 396, 373, 408, 415, 382, 440, 492, 506, 553, 516, 477, 424],
  "El Paso": [441, 431, 423, 371, 393, 367, 390, 379, 371, 359, 323, 262, 311, 315, 320, 288],
};
document.getElementById("rates").innerHTML = Object.entries(cities).map(([city, v]) => `
  <tr><th scope="row">${city}</th>
  <td style="color:var(--chart-1)">${sparkline(v, { min: 0, max: 900, label: `From ${v[0]} in 2010 to ${v.at(-1)} in 2025` })}</td>
  <td class="bb-num">${fmt.num(v.at(-1))}</td></tr>`).join("");
```

## When to use

- In a table column, so each row shows its own trend.
- Beside one number in a [stat tile](page:components/stat) or a sentence, to say which way it is going.

## When not to use

- When the reader needs values or dates. A sparkline has no axis. Use a [line chart](page:charts/line).
- As the only place a number appears. Print the latest value next to it.
- To compare one row's trend with another's in detail. Use [small multiples](page:charts/small-multiples).

## The scale

Left alone, each line fills its own height, so a 2% rise looks like a tenfold one. Set the same `min` and `max` on every line in a column, unless only the direction matters, and then say so in the column head.

## A normal range

`band` shades a range behind the line. Color it with `chart-focus` when it is the line the text is about.

```html demo
<p>Texas’ yearly temperature <span id="warming" style="color:var(--chart-focus)"></span> reached 67.8°F in 2025, against a 20th-century average of 64.6°F.</p>
```
```js run
import { sparkline } from "./dist/1.2/bluebonnet-report.js";

const degrees = [66.0, 67.1, 64.8, 65.5, 65.8, 65.1, 67.3, 67.8, 65.1, 64.8, 65.8, 67.2, 67.3, 66.0, 65.9, 66.9, 66.2, 66.5, 68.1, 68.6, 67.8];
document.getElementById("warming").innerHTML = sparkline(degrees, {
  band: [63.6, 65.6],
  label: "Yearly average temperature, 2005 to 2025, mostly above the shaded range within one degree of the 20th-century average",
});
```
```jsx
<Sparkline values={degrees} band={[63.6, 65.6]} label="Yearly average temperature, 2005 to 2025" />
```

## Size and color

- The line takes the text color of what it sits in. Set `color` on that element to `var(--chart-1)`, or `var(--chart-focus)` for the story. In a [stat](page:components/stat) it is `chart-1`, or `chart-focus` with `focus`.
- It is 4.5em wide and sits on the baseline. Set `--bb-spark-w` on it, or on the table, for a wider one.
- Fewer than two values draw nothing, so a row with one year stays blank.

## Accessibility

- With `label` it is a picture with that name. Say the start and the end, or the direction.
- Without `label` a screen reader skips it. That is right only when the text next to it already says the same.

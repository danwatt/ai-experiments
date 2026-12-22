---
title: Format numbers
summary: Numbers, money, percents, changes and dates as text, the same way on every page.
keywords: fmt, number format, currency, percent, thousands, commas, dates, fiscal year, ordinal, minus sign, en dash, escape html
js: bluebonnet-report.js: fmt, esc
related: foundations/writing, components/table, components/stat, components/diverging-bars
---

`fmt` turns a value into the text a reader sees. Give it the raw number and pick the format by what the number is.

```js run hidden
import { fmt, esc, tableHTML } from "./dist/1.2/bluebonnet-report.js";

const groups = {
  amounts: [
    [() => fmt.num(4731145), "A count. The default for a table."],
    [() => fmt.num(1707.24, { digits: 1 }), "Keep the same digits all the way down a column."],
    [() => fmt.compact(4731145), "Three figures, for a stat or a label."],
    [() => fmt.compact(9500), "Under 10,000 it is written out."],
    [() => fmt.money(2352111000), "Dollars, shortened."],
    [() => fmt.money(1204.5, { compact: false, digits: 2 }), "Dollars, in full."],
    [() => fmt.tick(2500000, { unit: "$" }), "The shortest form, for an axis."],
    [() => fmt.unit(864.2, "sq mi"), "With its unit. In a table, put the unit in the head."],
    [() => fmt.range(12, 18), "Two ends and an en dash."],
    [() => fmt.range(3.1e9, 3.8e9, fmt.money), "The third argument formats both ends."],
  ],
  changes: [
    [() => fmt.pct(0.6302), "A ratio."],
    [() => fmt.pct(63.02, { from: "percent", digits: 0 }), "A number that is a percent already."],
    [() => fmt.change(-12, { digits: 0 }), "A change in a count, with its sign."],
    [() => fmt.change(0.057, { unit: "%" }), "Growth, from a ratio."],
    [() => fmt.change(-40700000, { unit: "$" }), "A change in dollars."],
    [() => fmt.change(2.4, { unit: "°F" }), "Any other unit follows the number."],
    [() => fmt.change(0), "No change says so."],
    [() => fmt.change(0, { zero: null }), "Or prints the number."],
    [() => fmt.pp(1.43), "The change between two percents."],
    [() => fmt.margin(0.0716), "A party's lead, from a ratio. Below zero is the second party."],
  ],
  dates: [
    [() => fmt.date("2026-11-03"), "A day."],
    [() => fmt.month("2026-11"), "A month."],
    [() => fmt.fy(2024), "A fiscal year."],
    [() => fmt.sy(2025), "A school year, from the year it ends."],
    [() => fmt.yy(2024), "A year on a tight axis."],
    [() => fmt.clock(19.5), "A time of day, from hours since midnight."],
    [() => fmt.clock(12), "Noon, or 12 pm with { noon: false }."],
    [() => fmt.ordinal(23), "A place in a ranking."],
    [() => fmt.cap("federal share"), "A label from data at the start of a line."],
  ],
};
for (const [id, list] of Object.entries(groups)) {
  document.getElementById("fmt-" + id).innerHTML = tableHTML(["Use and call", "Result"],
    list.map(([fn, use]) => [`${esc(use)}<br><code>${esc(String(fn).replace(/^\(\)\s*=>\s*/, ""))}</code>`, `<b>${esc(fn())}</b>`]),
    { className: "bb-table--compact" });
}
```

## Amounts

```html demo nocode plain
<div class="bb-table-wrap" id="fmt-amounts"></div>
```

## Percents and changes

`fmt.pct` and `fmt.change` with `%` take a ratio, so pass `0.057` for 5.7%. `fmt.margin` takes one too.

```html demo nocode plain
<div class="bb-table-wrap" id="fmt-changes"></div>
```

Going from 58% to 61% is a change of 3 percentage points, not 3%. Use `fmt.pp` for the difference between two percents.

## Dates, times and places

```html demo nocode plain
<div class="bb-table-wrap" id="fmt-dates"></div>
```

A date written as `"2026-11-03"` is read as that day where the reader is. The browser's own `new Date("2026-11-03")` reads it as midnight UTC, which is still November 2 in Texas.

## Missing and negative numbers

A missing number (`null`, `undefined` or `NaN`) prints as an en dash, so no format needs a test around it. This holds for the number formats, not for dates or years. Text such as `"12"` counts as missing too: turn it into a number when you load it.

Negative numbers get a real minus sign (−), which is as wide as a plus and lines up in a column. Don't turn the text back into a number. Keep the raw value for sorting and for CSV files.

## As an option

Most components take a format as a function. Pass one that takes only the value, because some call it with the row as well, and `fmt.num` would read that as its options.

```js
bars(el, rows, { format: (v) => fmt.money(v) });
table(el, { columns: [{ key: "tax", format: (v) => fmt.num(v / 1e6, { digits: 1 }) }] });
```

## Text from data

`esc()` makes text safe to put in a template string. Use it for every name, note or label that comes from a file or from the reader. Without it, a name with a `<` or an `&` in it breaks the page.

```js
el.innerHTML = `<h3>${esc(row.name)}</h3>`;   // "Smith & Sons" becomes Smith &amp; Sons
```

It also escapes double quotes, so it is safe inside an attribute in double quotes. Options that take HTML, such as `label` in a table column, say so in their description. The rest are escaped for you.

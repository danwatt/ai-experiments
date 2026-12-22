---
title: Key-value list
summary: Names on the left, values on the right, one pair per line, for the details of one thing.
keywords: definition list, description list, dl, details, properties, attributes, sidebar, popup, tooltip, metadata, kv
classes: bb-kv
js: bluebonnet-report.js: kvHTML, kvList
related: components/facts, components/table, components/stat, components/row-list, patterns/map-with-detail
---

```html thumb
<dl class="bb-kv bb-kv--ruled" style="width:12rem;margin:0"><div><dt>People</dt><dd>2,230,026</dd></div><div><dt>Registered</dt><dd>1,314,702</dd></div><div><dt>Turnout</dt><dd>63.0%</dd></div></dl>
```

```html demo open
<div class="bb-panel" style="max-width: 20rem">
  <p class="bb-kv__title">Tarrant County</p>
  <dl class="bb-kv bb-kv--ruled">
    <div><dt>People, July 2024</dt><dd>2,230,026</dd></div>
    <div><dt>Registered voters</dt><dd>1,314,702</dd></div>
    <div><dt>Voted, November 2024</dt><dd>828,544</dd></div>
    <div><dt>Turnout</dt><dd>63.0%</dd></div>
  </dl>
</div>
```

## When to use

- In a narrow place, for the details of one thing: a panel beside a map, a popup, a sidebar.
- For three to about ten short values.

## When not to use

- For two or more things side by side. Use a [table](page:components/table).
- Across a full page. The names and values end up too far apart, so use [facts](page:components/facts).
- For the one to four numbers the page is about. Use [stats](page:components/stat).
- For long text values. They stay on one line and would run out of the box.

## Variants

The plain list has muted names and no lines, for up to about four rows. `.bb-kv--ruled` adds hairlines for longer ones. Color a loss with [`.bb-neg`](page:components/cell-marks#above-and-below-zero).

```html demo
<div style="max-width: 20rem">
  <dl class="bb-kv">
    <div><dt>Operating revenue</dt><dd>$1,291.2M</dd></div>
    <div><dt>Operating expenses</dt><dd>$1,599.7M</dd></div>
    <div><dt>Operating income</dt><dd class="bb-neg">−$308.5M</dd></div>
  </dl>
</div>
```

## From data

`kvHTML()` returns the list as a string, for a popup or a template. An item is a name and a value, or an object when it needs more. Items that are null or false are skipped, and a missing value shows an en dash.

```html demo
<div id="budget" style="max-width: 22rem"></div>
```
```js run
import { kvHTML, fmt } from "./dist/1.2/bluebonnet-report.js";

const d = { revenue: 1947331, expenses: 2354416, tax: 678467, supplemental: null }; // $ thousands
const money = (v) => (v == null ? null : fmt.money(v * 1000));
const income = d.revenue - d.expenses;

document.getElementById("budget").innerHTML = kvHTML([
  ["Operating revenue", money(d.revenue)],
  { label: "Supplemental Medicaid", value: money(d.supplemental), sub: "Not reported on its own" },
  ["Operating expenses", money(d.expenses)],
  { label: "Operating income", value: money(income), cls: income < 0 ? "bb-neg" : "" },
  d.tax && ["Property tax", money(d.tax)],
], { title: "University Health, fiscal 2024", ruled: true });
```

Names and values are HTML, so pass text from data through [`esc()`](page:helpers/format-numbers#text-from-data).

## Rows that can be picked

`kvList()` draws into an element. With an `onPick`, each row that has a `key` can be clicked or opened with Enter or Space, and rows without one are plain. Use it for the parts of the thing on show, such as the largest counties of a region.

```html demo
<div id="largest" style="max-width: 20rem"></div>
<p id="picked" role="status">Pick a county.</p>
```
```js run
import { kvList, fmt } from "./dist/1.2/bluebonnet-report.js";

const people = { Tarrant: 2230026, Parker: 179675, Johnson: 211591 };
kvList(document.getElementById("largest"),
  Object.entries(people).map(([name, n]) => ({ key: name, label: name, value: fmt.num(n) })), {
    title: "People, July 2024",
    onPick: (name) => { document.getElementById("picked").textContent = `${name} County has ${fmt.num(people[name])} people.`; },
  });
```

For a long list to pick from, or one that shows which row is picked, use a [row list](page:components/row-list).

## Accessibility

- It is a `<dl>`, so a screen reader reads each name with its value. Keep each pair in its own `<div>`.
- With `onPick`, rows are announced as buttons and take a tab stop.

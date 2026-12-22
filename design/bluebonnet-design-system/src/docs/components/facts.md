---
title: Facts
summary: A grid of small labeled values, for the profile of one place, school or project.
keywords: definition list, dl, profile, details, attributes, stat grid, key figures, metadata, spec sheet
classes: bb-facts
js: bluebonnet-report.js: factsHTML
related: components/key-value-list, components/stat, components/table, patterns/map-with-detail
---

```html thumb
<dl class="bb-facts" style="--bb-facts-min:5.5rem;width:13rem;margin:0"><div><dt>People</dt><dd>2,230,026</dd></div><div><dt>Turnout</dt><dd>63.0%</dd></div><div><dt>Area</dt><dd>864 sq mi</dd></div><div><dt>Seat</dt><dd>Fort Worth</dd></div></dl>
```

```html demo open
<dl class="bb-facts">
  <div><dt>County seat</dt><dd>Fort Worth</dd></div>
  <div><dt>People</dt><dd>2,230,026</dd><dd class="bb-facts__note">July 2024 estimate, up 5.7% from 2020</dd></div>
  <div><dt>Land area</dt><dd>864 sq mi</dd></div>
  <div><dt>Registered voters</dt><dd>1,314,702</dd><dd class="bb-facts__note">November 2024</dd></div>
  <div><dt>Turnout</dt><dd>63.0%</dd><dd class="bb-facts__note">Texas: 61.3%</dd></div>
</dl>
```

## When to use

- For six to about sixteen values that describe one thing and have the full width of the page or a dialog.
- When a value needs a few words under it: a date, a condition, what to compare it with.

## When not to use

- For the one to four numbers the page is about. Use [stats](page:components/stat), which are larger.
- In a narrow panel or popup. Use a [key-value list](page:components/key-value-list).
- For the same values of several things. Use a [table](page:components/table).

## Width

The grid fits as many columns as it can, down to one on a phone. `--bb-facts-min` is the narrowest a column may get. Lower it for short numbers.

```html demo
<dl class="bb-facts" style="--bb-facts-min: 7rem">
  <div><dt>Wind</dt><dd>23.2%</dd></div>
  <div><dt>Solar</dt><dd>13.7%</dd></div>
  <div><dt>Gas</dt><dd>40.5%</dd></div>
  <div><dt>Coal</dt><dd>12.7%</dd></div>
  <div><dt>Nuclear</dt><dd>8.5%</dd></div>
</dl>
```

## From data

`factsHTML()` returns the grid as a string. An item is a name and a value, or an object with a `note` or a `swatch`. A swatch ties the value to its color in a chart. Items that are null or false are skipped.

```html demo
<div id="race"></div>
```
```js run
import { factsHTML, fmt } from "./dist/1.2/bluebonnet-report.js";

const votes = { dem: 5253023, rep: 4540462, lib: 148618 }, cast = 9946696;
const share = (n) => `${fmt.pct(n / cast)} of the vote`;
document.getElementById("race").innerHTML = factsHTML([
  { label: "Hinojosa (D)", value: fmt.num(votes.dem), note: share(votes.dem), swatch: "var(--party-dem)" },
  { label: "Abbott (R)", value: fmt.num(votes.rep), note: share(votes.rep), swatch: "var(--party-rep)" },
  { label: "Dixon (L)", value: fmt.num(votes.lib), note: share(votes.lib), swatch: "var(--chart-context)" },
  { label: "Lead", value: fmt.num(votes.dem - votes.rep), note: `${fmt.num((votes.dem - votes.rep) / cast * 100, { digits: 1 })} points` },
  ["Election", "November 3, 2026"],
]);
```

Names, values and notes are HTML, so pass text from data through [`esc()`](page:helpers/format-numbers#text-from-data).

## Writing facts

- Order them by what the reader asks first, not by the order of the data.
- Put the unit in the value ("864 sq mi"), since there is no column head to carry it.
- Leave a fact out when it doesn't apply. Show an en dash only when the value should exist and is missing.

## Accessibility

- It is a `<dl>`, so a screen reader reads each name with its value and its note. Keep each fact in its own `<div>`.
- A swatch is decoration. The name beside it says what it stands for.

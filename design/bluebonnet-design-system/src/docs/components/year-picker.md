---
title: Year picker
summary: One year from a list, as a dropdown or a row of chips, with arrow keys to step through.
keywords: year, fiscal year, school year, season, time, stepper
js: bluebonnet-report.js: yearPicker
related: components/slider, components/chips, components/select, helpers/format-numbers, helpers/url-state
---

```html thumb
<div class="bb-chips" style="max-width:13rem"><button class="bb-chip" aria-pressed="false">2018</button><button class="bb-chip" aria-pressed="false">2020</button><button class="bb-chip" aria-pressed="false">2022</button><button class="bb-chip" aria-pressed="true">2024</button></div>
```

```html demo
<div class="bb-chips" aria-label="Census" id="census"></div>
<p id="census-out" role="status"></p>
```
```js run
import { yearPicker, fmt } from "./dist/1.2/bluebonnet-report.js";

// Census counts: https://www.tsl.texas.gov/ref/abouttx/census.html
const texas = { 1950: 7711194, 1960: 9579677, 1970: 11196730, 1980: 14229191, 1990: 16986335, 2000: 20851820, 2010: 25145561, 2020: 29145505 };
const say = (year) => { document.getElementById("census-out").textContent = `${fmt.num(texas[year])} people lived in Texas in ${year}.`; };

const picker = yearPicker("census", { years: Object.keys(texas).map(Number), title: (y) => `${fmt.compact(texas[y])} people`, onChange: say });
say(picker.value);
```

## When to use

- When a chart, map or table shows one year at a time.
- Chips when there are up to about ten years, or more in a row that [scrolls](page:components/chips#on-one-line). Readers see how far back the data goes.
- A `<select>` in a [controls bar](page:components/controls-bar) with other controls, or for a long list.

## When not to use

- For a span of years. Use [`yearRange()`](page:components/slider#a-range-of-years).
- When one chart can show every year. A line says more than a picker.

## As a dropdown

Pass a `<select>`, or its id, and the years are listed newest first. `label` sets how they read: `fmt.fy` for a fiscal year, `fmt.sy` for a school year.

```html demo
<div class="bb-control" style="width: max-content"><label class="bb-control__label" for="fy">School year</label>
  <select class="bb-field__control bb-select" id="fy"></select></div>
```
```js run
import { yearPicker, fmt } from "./dist/1.2/bluebonnet-report.js";

yearPicker("fy", { years: [2019, 2020, 2021, 2022, 2023, 2024], label: (y) => `${fmt.fy(y)} (${fmt.sy(y)})`, keys: false });
```

## Arrow keys

ArrowLeft and ArrowRight step the year from anywhere on the page except a field, so a reader can watch the chart while it changes. Try it with the first example on this page. Pass `keys: false` when a page has a second picker, or uses those keys for something else, such as a [player](page:explainers/player).

## A list that changes

`set(year, years)` moves to a year and redraws the options when the list is different, such as when another district has fewer years. It doesn't call `onChange`. `picker.value` is the current year and `picker.years` the list.

To keep the year in the address, pass the picker to `bind()` and set the view from its own `onChange`. [Keep the view in the address](page:helpers/url-state) has the code.

## Accessibility

- Give the `.bb-chips` box an `aria-label`. `yearPicker()` adds `role="group"` and marks the picked chip with `aria-pressed`.
- A `<select>` needs a `<label for>`.
- `title` text shows only on hover. Don't put anything there that isn't also on the page.
- Say what changed in a `role="status"` line, or in the chart's title.

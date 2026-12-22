---
title: Controls bar
summary: A row or grid of labeled controls above the chart, map or table they drive.
keywords: filters, toolbar, filter panel, more filters, sticky, dashboard controls
classes: bb-controls
related: components/segmented, components/select, components/search, components/slider, helpers/url-state, patterns/filter-a-chart
---

```html thumb
<div class="bb-controls" style="margin:0;width:15rem;gap:var(--space-3)"><div class="bb-control"><span class="bb-control__label">Show</span><div class="bb-seg"><button aria-pressed="true">Share</button><button aria-pressed="false">Votes</button></div></div><div class="bb-control"><span class="bb-control__label">Year</span><select class="bb-field__control bb-select" tabindex="-1" aria-label="Year"><option>2024</option></select></div></div>
```

```html demo
<div class="bb-controls">
  <div class="bb-control"><span class="bb-control__label" id="order-l">Order</span>
    <div class="bb-seg" aria-labelledby="order-l" id="order"><button data-value="people" aria-pressed="true">Largest first</button><button data-value="name">A to Z</button></div></div>
  <div class="bb-control"><label class="bb-control__label" for="metro">Metro area</label>
    <select class="bb-field__control bb-select" id="metro"><option value="all">All</option><option>Dallas–Fort Worth</option><option>Houston</option><option>Austin</option></select></div>
  <div class="bb-controls__end"><span id="count" role="status"></span></div>
</div>
<ol id="list"></ol>
```
```js run
import { bindControls, bars, fmt } from "./dist/1.2/bluebonnet-report.js";

const counties = [["Harris", 4731145, "Houston"], ["Dallas", 2613539, "Dallas–Fort Worth"], ["Tarrant", 2110640, "Dallas–Fort Worth"],
  ["Travis", 1290188, "Austin"], ["Collin", 1064465, "Dallas–Fort Worth"], ["Denton", 906422, "Dallas–Fort Worth"], ["Fort Bend", 822779, "Houston"]]
  .map(([name, people, metro]) => ({ name, people, metro }));
const state = { order: "people", metro: "all" };
const draw = () => {
  const rows = counties.filter((c) => state.metro === "all" || c.metro === state.metro)
    .sort((a, b) => (state.order === "name" ? a.name.localeCompare(b.name) : b.people - a.people));
  bars(document.getElementById("list"), rows, { label: "name", value: "people", max: 5e6, format: (v) => fmt.compact(v), ariaLabel: "People by county, 2020" });
  document.getElementById("count").textContent = `${rows.length} counties`;
};
bindControls(state, { order: "order", metro: "metro" }, { onChange: draw });
draw();
```

[`bindControls()`](page:helpers/url-state) ties each control to a key of a plain object. `urlState()` does the same and keeps the view in the address.

## When to use

- When two or more controls drive the same chart, map or table. Put the bar straight above it.
- `bb-controls--grid` for more than about four controls.

## When not to use

- For one control. Put it in the figure's head or above the chart, with no bar.
- For a form that is sent. Use [fields](page:components/field) in a column.
- For links to parts of the page. Use [On this page](page:components/on-this-page).

## A grid of filters

Equal columns that wrap, at least 13rem wide; set `--bb-control-min` to change it. Selects and inputs fill their cell. `bb-controls__row` is a full-width line for checkboxes and toggles. A field that is disabled dims its label.

```html demo
<div class="bb-controls bb-controls--grid">
  <label class="bb-control"><span class="bb-control__label">Leading party</span><select class="bb-field__control bb-select"><option>Either party</option><option>Democrat</option><option>Republican</option></select></label>
  <label class="bb-control"><span class="bb-control__label">Office type</span><select class="bb-field__control bb-select"><option>All offices</option><option>Statewide</option><option>Legislature</option><option>County</option></select></label>
  <div class="bb-control"><label class="bb-control__label" for="from">Years</label>
    <div class="bb-control__group bb-control__group--fill"><select class="bb-field__control bb-select" id="from"><option>2010</option><option>2018</option></select><span>to</span><select class="bb-field__control bb-select" aria-label="To year"><option>2026</option><option>2022</option></select></div></div>
  <label class="bb-control"><span class="bb-control__label">Precinct</span><select class="bb-field__control bb-select" disabled><option>Pick a county first</option></select></label>
  <div class="bb-controls__row">
    <label class="bb-choice"><input type="checkbox"><span class="bb-choice__text">Include unopposed races</span></label>
    <label class="bb-choice"><input type="checkbox" checked><span class="bb-choice__text">Show estimates</span></label>
  </div>
</div>
```

## Several fields in one control

`bb-control__group` joins fields with muted words, or puts a segmented control beside its select. `--fill` makes the fields share the cell, as in the years above.

```html demo
<div class="bb-controls">
  <div class="bb-control"><label class="bb-control__label" for="sort">Sort by</label>
    <div class="bb-control__group"><select class="bb-field__control bb-select" id="sort"><option>People</option><option>Square miles</option></select><div class="bb-seg" role="radiogroup" aria-label="Order"><label><input type="radio" name="dir" checked><span>High first</span></label><label><input type="radio" name="dir"><span>Low first</span></label></div></div></div>
</div>
```

## A wide search and a button

`bb-control--grow` takes the room left in the row, up to 26rem, and its own row on phones. `bb-controls__end` holds what isn't a filter: a count, Copy link, Reset.

```html demo
<div class="bb-controls">
  <div class="bb-control bb-control--grow"><label class="bb-control__label" for="race">Find a race or candidate</label><input class="bb-field__control bb-search" id="race" type="search" placeholder="County judge, District 93"></div>
  <div class="bb-controls__end"><button class="bb-btn bb-btn--secondary bb-btn--sm" type="button">Reset filters</button></div>
</div>
```

When a button belongs to one field, put both in a `bb-controls__row bb-controls__row--end`. The button lines up with the field, not with the label.

```html demo
<div class="bb-controls">
  <div class="bb-controls__row bb-controls__row--end">
    <label class="bb-control"><span class="bb-control__label">Fewest votes cast</span><input class="bb-field__control bb-field__control--inline" type="number" value="1000" min="0" step="500" style="--bb-field-w: 8rem"></label>
    <button class="bb-btn bb-btn--secondary" type="button">Apply</button>
  </div>
</div>
```

## More filters

Settings most readers can skip go in a `<details class="bb-controls__more">` at the end. It opens under the others, and needs no script. When a setting inside it is on, say so in the summary or in a [notice](page:components/notice), because the reader can't see it.

```html demo
<div class="bb-controls bb-controls--grid">
  <label class="bb-control"><span class="bb-control__label">Fuel</span><select class="bb-field__control bb-select"><option>All fuels</option><option>Wind</option><option>Solar</option></select></label>
  <details class="bb-controls__more"><summary>More filters</summary>
    <div class="bb-controls__row">
      <label class="bb-choice"><input type="checkbox"><span class="bb-choice__text">Only projects with a signed agreement</span></label>
      <label class="bb-choice"><input type="checkbox"><span class="bb-choice__text">Leave out projects under 10 MW</span></label>
    </div>
  </details>
</div>
```

## Controls that stay at the top

`bb-controls--sticky` keeps the bar at the top of whatever scrolls, the page or a box, while the chart moves under it. Under 640px it stays in place, because a bar that tall would cover the chart. A sticky bar can't leave its parent, so give it the same parent as the chart.

```html demo
<div class="bb-panel bb-panel--scroll" style="--bb-panel-max: 16rem; padding-top: 0" tabindex="0" role="region" aria-label="Counties">
  <div class="bb-controls bb-controls--sticky">
    <div class="bb-control"><label class="bb-control__label" for="by">Show</label><select class="bb-field__control bb-select" id="by"><option value="people">People</option><option value="voters">Registered voters</option></select></div>
  </div>
  <ol id="long"></ol>
</div>
```
```js run
import { bars, fmt } from "./dist/1.2/bluebonnet-report.js";

// People at the 2020 census; registered voters in November 2024
const rows = [["Harris", 4731145, 2699848], ["Dallas", 2613539, 1472262], ["Tarrant", 2110640, 1314702], ["Bexar", 2009324, 1297295], ["Travis", 1290188, 928472], ["Collin", 1064465, 751700],
  ["Denton", 906422, 665965], ["Hidalgo", 870781, 447334], ["El Paso", 865657, 524075], ["Fort Bend", 822779, 558922], ["Montgomery", 620443, 456302], ["Williamson", 609017, 448434]]
  .map(([name, people, voters]) => ({ name, people, voters }));
const by = document.getElementById("by");
const draw = () => bars(document.getElementById("long"), [...rows].sort((a, b) => b[by.value] - a[by.value]),
  { label: "name", value: by.value, format: (v) => fmt.num(v), ariaLabel: by.selectedOptions[0].text });
by.addEventListener("change", draw);
draw();
```

## What goes under it

- A note about the current view, such as "2 preliminary counties hidden", in a [notice](page:components/notice).
- Then the chart. Nothing else between a control and what it changes.

## Accessibility

- Every control has a visible label. A `<label class="bb-control">` around one field names it; for a segmented control or a group, use a `<div>` and point `aria-labelledby` at the label.
- The second field of a group needs its own `aria-label`, such as "To year".
- Put the count of results in a `role="status"` element, so a screen reader hears what a filter did.
- Controls are left out when the page is printed. Say the filters in the chart's note if they matter on paper.

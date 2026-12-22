---
title: Empty state
summary: What to show where data would be when there is none, when nothing is picked, or when it failed to load.
keywords: no data, no results, missing, null, blank, nothing found, error, failed, not reported, zero
classes: bb-empty
related: components/loading, components/alert, components/table-from-rows, patterns/empty-and-loading, patterns/estimates-and-gaps
---

```html thumb
<div style="width:13rem;border-top:var(--rule-heavy);border-bottom:var(--rule-hair)"><div class="bb-empty" style="padding-block:1.6rem">No prices before December 2010.</div></div>
```

```html demo
<figure class="bb-chart bb-chart--unnumbered">
  <h3 class="bb-chart__title">Day-ahead price by month</h3>
  <p class="bb-chart__note">Dollars per megawatt-hour, 2005 to 2009.</p>
  <p class="bb-empty">ERCOT's day-ahead market opened in December 2010. Pick a later year to see its prices.</p>
</figure>
```

## When to use

- In a chart, map or list that has nothing to draw for the current choice.
- In a detail panel before the reader has picked anything: "Hover or tap a county to see its numbers."
- Where a library or a map didn't load and the rest of the page still works.

## When not to use

- While data is on its way. Use a [skeleton or spinner](page:components/loading).
- When something broke and the reader can fix it. Use a danger [alert](page:components/alert), with a button to try again.
- For one missing number in a table or a list. Print a dash, or the reason.
- When the data has gaps but still draws. Mark the gap: see [estimates and gaps](page:patterns/estimates-and-gaps).

## Which one to show

| What happened | What to show |
| --- | --- |
| Nothing picked yet | `.bb-empty` with what to do: "Pick a county." |
| No data for this choice | `.bb-empty` with the reason and the nearest choice that works |
| Filters match no rows | The `empty` line of the [table](page:components/table-from-rows), or `.bb-empty` in place of the list |
| One value is missing | A dash, or the reason in a word: "not reported" |
| An area on a map has none | The gray swatch in the [legend](page:maps/legends-and-panel), named: "Not surveyed" |
| It failed to load | A danger [alert](page:components/alert) with "Try again" |

## Filters that match nothing

`table()` takes an `empty` line and shows it where the rows would be, under the same heads. Say how to get the rows back. Set `text: true` on a column of words, so its head stays on the left when there is no row to judge by.

```html demo
<div class="bb-field" style="max-width: 18rem; margin-bottom: var(--space-3)">
  <label class="bb-field__label" for="find-county">Find a county</label>
  <input class="bb-field__control" id="find-county" type="search" value="Tarant" autocomplete="off">
</div>
<div class="bb-table-wrap"><table class="bb-table bb-table--unnumbered" id="found"></table></div>
```
```js run
import { table, fmt } from "./dist/1.2/bluebonnet-report.js";

const rows = [["Harris", 4731145], ["Dallas", 2613539], ["Tarrant", 2110640], ["Bexar", 2009324]].map(([county, people]) => ({ county, people }));
const t = table(document.getElementById("found"), {
  columns: [{ key: "county", label: "County", rowHeader: true, text: true }, { key: "people", label: "People, 2020", format: (v) => fmt.num(v) }],
  empty: "No county has that in its name. Check the spelling, or clear the box to see all four.",
});
const field = document.getElementById("find-county");
const draw = () => t.update(rows.filter((r) => r.county.toLowerCase().includes(field.value.trim().toLowerCase())));
field.addEventListener("input", draw);
draw();
```

## One value missing

`fmt` functions and `table()` print a dash for a value that is null. When you know why it is missing, say so instead. Never print 0 for a value nobody reported.

```html demo
<dl class="bb-kv bb-kv--ruled" style="max-width: 22rem">
  <div><dt>Students</dt><dd>1,842</dd></div>
  <div><dt>Graduation rate</dt><dd>–</dd></div>
  <div><dt>Average class size</dt><dd><span class="bb-muted">not reported</span></dd></div>
</dl>
```

Made-up school.

## Failed to load

The alert says what is missing and offers the one thing that might help.

```html demo closed
<div class="bb-alert bb-alert--danger" role="alert">
  <svg class="bb-alert__icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm.9 12.6H9.1v-1.8h1.8Zm0-3.2H9.1V5.6h1.8Z"/></svg>
  <div>
    <p class="bb-alert__title">Couldn't load your saved views</p>
    <div class="bb-alert__body"><p>The connection dropped before the list finished loading.</p><button class="bb-btn bb-btn--secondary bb-btn--sm" type="button">Try again</button></div>
  </div>
</div>
```

## Nothing here yet

A list the reader fills needs more than one line the first time: a heading, a sentence about what will show up, and the button that starts it. The [empty state template](root:templates/empty.html) has all four states of such a page.

```html demo
<div class="bb-empty">
  <h3 style="margin-top: 0; color: var(--ink)">No saved views yet</h3>
  <p style="margin-inline: auto">Save the county and years you are looking at, and they show up here.</p>
  <button class="bb-btn bb-btn--primary" type="button">Save this view</button>
</div>
```

## Writing the line

- Say what is missing and why, then what to do: "No reports for this county in 2020. Pick another year."
- "No data" says neither. If you know the reason, use it: "Not surveyed", "No projects", "Starts in 2010".

## Accessibility

- When a choice empties a chart, the reader who can't see it needs to hear so. Give the box `role="status"` or `aria-live="polite"`.
- Hide the chart's legend and buttons along with it, so nothing on screen refers to marks that aren't there.
- Muted text on the page surface is at least 4.5:1 in every palette.

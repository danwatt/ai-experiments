---
title: Tabs
summary: Two to six views of the same thing in one place, one shown at a time.
keywords: tab bar, tab panel, views, switcher
classes: bb-tabs
js: bluebonnet-report.js: tabs
react: Tabs
related: components/segmented, components/on-this-page, components/navbar
---

```html thumb
<div style="width:13rem"><div class="bb-tabs__list"><button class="bb-tabs__tab" aria-selected="true">Map</button><button class="bb-tabs__tab" aria-selected="false">Table</button><button class="bb-tabs__tab" aria-selected="false">Notes</button></div></div>
```

```html demo
<div class="bb-tabs__list" aria-label="Tarrant County" id="views">
  <button class="bb-tabs__tab" role="tab" id="t-people" data-value="people" aria-controls="p-people" aria-selected="true">People</button>
  <button class="bb-tabs__tab" role="tab" id="t-land" data-value="land" aria-controls="p-land">Land</button>
  <button class="bb-tabs__tab" role="tab" id="t-vote" data-value="vote" aria-controls="p-vote">Votes</button>
</div>
<div class="bb-tabs__panel" role="tabpanel" id="p-people" aria-labelledby="t-people">2,110,640 people at the 2020 census, third among Texas counties.</div>
<div class="bb-tabs__panel" role="tabpanel" id="p-land" aria-labelledby="t-land">864 square miles of land, about 2,440 people for each.</div>
<div class="bb-tabs__panel" role="tabpanel" id="p-vote" aria-labelledby="t-vote">734,929 ballots cast in November 2026.</div>
```
```js run
import { tabs } from "./dist/1.2/bluebonnet-report.js";
tabs(document.getElementById("views"));
```
```jsx
<Tabs label="Tarrant County" items={[
  { id: "people", label: "People", content: <p>2,110,640 people at the 2020 census.</p> },
  { id: "land", label: "Land", content: <p>864 square miles of land.</p> },
  { id: "vote", label: "Votes", content: <p>734,929 ballots cast in November 2026.</p> },
]} />
```

## When to use

- For two to six views that share a subject, when a reader needs one at a time: a map, its table, its notes.
- When each view has its own content and height.

## When not to use

- When readers would compare the views. Put them side by side or one after the other.
- To change what one chart shows. Use a [segmented control](page:components/segmented) and redraw it.
- For the sections of a long page. Use headings and [On this page](page:components/on-this-page): readers scroll, and hidden text can't be found or printed.
- For separate pages. Use a [navbar](page:components/navbar).
- For steps in a process. Use headings in order.

## Draw a panel when it opens

A chart can't measure itself inside a hidden panel. Draw it in `onChange`, the first time its tab opens. `set(value)` opens a tab from code, such as one named in the address.

```html demo
<div class="bb-tabs__list" aria-label="Largest counties" id="lazy">
  <button class="bb-tabs__tab" role="tab" id="lt-list" data-value="list" aria-controls="lp-list" aria-selected="true">List</button>
  <button class="bb-tabs__tab" role="tab" id="lt-bars" data-value="bars" aria-controls="lp-bars">Bars</button>
</div>
<div class="bb-tabs__panel" role="tabpanel" id="lp-list" aria-labelledby="lt-list">Harris, Dallas, Tarrant and Bexar counties each have more than two million people.</div>
<div class="bb-tabs__panel" role="tabpanel" id="lp-bars" aria-labelledby="lt-bars"><ol id="lazy-bars"></ol></div>
```
```js run
import { tabs, bars, fmt } from "./dist/1.2/bluebonnet-report.js";

const rows = [["Harris", 4731145], ["Dallas", 2613539], ["Tarrant", 2110640], ["Bexar", 2009324]].map(([label, value]) => ({ label, value }));
const list = document.getElementById("lazy-bars");
tabs(document.getElementById("lazy"), {
  onChange: (view) => { if (view === "bars" && !list.children.length) bars(list, rows, { format: (v) => fmt.compact(v) }); },
});
```

## Writing

One or two words, a noun, sentence case: "Map", "All schools". Put the view most readers want first.

## On a phone

The row scrolls sideways when the tabs don't fit. A tab off the edge is easy to miss, so keep labels short.

## Accessibility

- `role="tab"` on the buttons, `role="tabpanel"` on the panels, and `aria-controls` and `aria-labelledby` between them. `tabs()` sets `aria-selected`, the tab stop and `role="tablist"`.
- The row is one tab stop. Left and Right open the next tab, Home and End the first and last.
- Give the row an `aria-label`: what the tabs are views of.
- Without the script every panel shows, one after the other.

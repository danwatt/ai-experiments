---
title: View in the address
nav: View in the address
summary: Keep filters, sort and selection in the page's address, so a link opens the same view.
keywords: url state, query string, hash, permalink, deep link, share view, back button, router, filters, bind controls, form state
js: bluebonnet-report.js: urlState, bindControls
related: components/copy-and-download, components/controls-bar, components/year-picker, patterns/filter-a-chart, patterns/build-an-explorer
---

`urlState()` holds the settings of a view and writes them into the address. A reader can copy the link, reload or come back later, and see what they saw. Change a control and look at the address under it.

```html demo
<div class="bb-controls">
  <div class="bb-control"><label class="bb-control__label" for="measure">Show</label>
    <select class="bb-field__control bb-select" id="measure"><option value="voted">Votes cast</option><option value="turnout">Turnout</option></select></div>
  <div class="bb-control"><span class="bb-control__label" id="sort-label">Order</span>
    <div class="bb-seg" id="order" aria-labelledby="sort-label"><button data-value="value">Largest first</button><button data-value="name">A to Z</button></div></div>
  <label class="bb-choice"><input type="checkbox" id="big"><span class="bb-choice__text">Over 1 million voters</span></label>
</div>
<ol id="chart"></ol>
<p class="bb-chart__note">Address: <code id="address"></code></p>
```
```js run
import { urlState, bars, fmt } from "./dist/1.2/bluebonnet-report.js";

const counties = [ // November 2024
  { name: "Harris", registered: 2699848, voted: 1567610 }, { name: "Dallas", registered: 1472262, voted: 858562 },
  { name: "Tarrant", registered: 1314702, voted: 828544 }, { name: "Collin", registered: 751700, voted: 520196 },
];
const view = urlState({ measure: "voted", order: "value", big: false });
view.bind({ measure: "measure", order: "order", big: "big" });
view.subscribe(draw);
draw(view.state);

function draw({ measure, order, big }) {
  const value = (c) => (measure === "turnout" ? c.voted / c.registered : c.voted);
  const rows = counties.filter((c) => !big || c.registered > 1e6)
    .sort((a, b) => (order === "name" ? a.name.localeCompare(b.name) : value(b) - value(a)));
  bars(document.getElementById("chart"), rows, {
    label: "name", value, format: (v) => (measure === "turnout" ? fmt.pct(v) : fmt.num(v)), ariaLabel: "Voters by county, November 2024",
  });
  document.getElementById("address").textContent = location.search || "(nothing added: every setting is at its default)";
}
```

## How it works

1. Pass the settings with their defaults. The address is read right away, so `view.state` is ready.
2. `bind()` ties each control to a key. It shows the current value, and sets the key when it changes.
3. `subscribe()` calls your drawing function after every change, and after the back button.
4. Draw once yourself at the start.

A setting at its default is left out of the address, so the plain link stays plain. Anything else already in the address is left alone.

To change the view from your own code, such as a click on a map, call `set()`:

```js
map.on("click", (id) => view.set({ county: id }));
```

## Types

Each key takes its type from its default. The text in the address becomes a number, true or false, text, or a list.

```js
urlState({
  year: 2024,          // ?year=2020
  small: false,        // ?small=1
  region: "all",       // ?region=north
  show: ["wind"],      // ?show=wind,solar
  county: null,        // ?county=48439, as text
});
```

When null is the default there is no type to go by, so the value stays text. Use `parse: { county: Number }` for a number. Check a value before you use it as a key into your data, because people edit and shorten links:

```js
if (!DATA[view.state.county]) view.write({ county: null });
```

## Which controls it takes

A control is an element, its id, or the name of a group of radio buttons.

| Control | Sets the key to |
| --- | --- |
| [Segmented control](page:components/segmented) with `data-value` buttons | the picked value |
| Radio buttons, by their `name` | the picked value |
| [Select](page:components/select) | the picked value |
| Checkbox | true or false |
| Number, date or range input | its value, when the reader lets go |
| Text or search input | its text, on every key press |

An object with a `set()` works as well, such as the [year picker](page:components/year-picker), but only one way. It follows the view, and its own `onChange` has to set it. A control for two values takes both keys at once:

```js
const range = yearRange("years", { min: 2015, max: 2026, onChange: ([from, to]) => view.set({ from, to }) });
view.bind({ "from,to": range });
```

## Where the state goes

- **After the `?`** by default. It works beside links to sections of the page.
- **After the `#`** with `hash: true`, as `#year=2020&county=48439`. Use it only when the page has no section links, since both would want the same place.
- **As a path** with `path: ["view", "id"]`, as `#county/48439`. Best when each view is like a page of its own. Keys that aren't in the list are not saved.

`push: true` adds every change to the browser's history, so the back button undoes it. Turn it on for a picked county, and leave it off for a slider, which would fill the history. `names` gives a key a clearer name in the address.

## Without the address

`bindControls()` is the same tie between controls and a plain object, for settings that aren't worth a link. It calls `onChange` after a control sets its key. Call `show()` after you change the object yourself.

```html demo
<div class="bb-controls">
  <div class="bb-control"><label class="bb-control__label" for="size">Text size</label><input type="range" id="size" min="14" max="32" step="2"></div>
  <label class="bb-choice"><input type="checkbox" id="serif"><span class="bb-choice__text">Serif</span></label>
  <button class="bb-btn bb-btn--sm" type="button" id="reset">Reset</button>
</div>
<p id="sample">Blackland Prairie</p>
```
```js run
import { bindControls } from "./dist/1.2/bluebonnet-report.js";

const START = { size: 20, serif: false };
const state = { ...START };
const controls = bindControls(state, { size: "size", serif: "serif" }, { onChange: draw });
document.getElementById("reset").addEventListener("click", () => {
  Object.assign(state, START);
  controls.show();
  draw();
});
function draw() {
  document.getElementById("sample").style.cssText = `font: ${state.size}px/1.3 var(${state.serif ? "--font-body" : "--font-ui"}); margin-bottom: 0`;
}
draw();
```

## What belongs in the address

- What changes the finding: the year, the place, the measure, the filters, the sort.
- Not what is only comfort: the theme, an open menu, a scroll position.
- Nothing private. Links are shared, and addresses end up in logs.

To hand readers the link, add a [Copy link button](page:components/copy-and-download). It copies the address with the view in it.

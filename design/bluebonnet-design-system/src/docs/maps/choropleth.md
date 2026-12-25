---
title: Choropleth
summary: Shades each county or district by a value, with a legend, a detail panel and a pick, in one call.
keywords: shaded map, heat map, county map, bins, quantiles, breaks, color scale, ramp, diverging, continuous, threshold
js: bluebonnet-map.js: choropleth, bins, continuous
related: maps/base-map, maps/legends-and-panel, charts/choosing-colors, patterns/map-with-detail, components/search
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" style="stroke:var(--surface);stroke-width:1"><g style="fill:var(--chart-seq-1)"><path d="M56 12h26v22H56zM56 34h26v22H56z"/><path d="M108 34h26v22h-26z"/></g><g style="fill:var(--chart-seq-3)"><path d="M82 12h26v22H82zM82 56h26v22H82zM134 34h30v22h-30z"/></g><g style="fill:var(--chart-seq-5)"><path d="M82 34h26v22H82zM108 78h26v20h-26z"/></g><g style="fill:var(--chart-seq-7)"><path d="M108 56h26v22h-26z"/></g><g style="fill:var(--map-land)"><path d="M56 56h26v22H56zM134 56h30v22h-30z"/></g><path d="M108 56h26v22h-26z" style="fill:none;stroke:var(--ink);stroke-width:2.5"/></svg>
```

```html demo plain
<figure class="bb-chart">
  <h2 class="bb-chart__title" id="far-title">More than half of Texas counties are over 200 miles from the Capitol</h2>
  <p class="bb-chart__note">Straight-line miles from the Capitol in Austin to the middle of each county, measured on the map</p>
  <div class="bb-mapgrid">
    <div id="far-map"></div>
    <div class="bb-mapgrid__side"><div id="far-legend"></div></div>
  </div>
  <p class="bb-chart__source">Base map: US Census Bureau, Natural Earth</p>
</figure>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { bins, choropleth, project } from "./dist/1.2/bluebonnet-map.js";
import { fmt, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const [x, y] = project(texas.proj, -97.7404, 30.2747);
const perUnit = 3958.8 / texas.proj.k;   // miles in a map unit
const miles = Object.fromEntries(Object.entries(texas.counties)
  .map(([fips, c]) => [fips, Math.hypot(c.x - x, c.y - y) * perUnit]));

choropleth(document.getElementById("far-map"), texas, {
  labelledby: "far-title",
  value: miles,                                        // an object of id and value, or a function
  scale: bins(Object.values(miles), { breaks: [100, 200, 300, 400] }),
  legend: { el: document.getElementById("far-legend"), title: "Miles from the Capitol", noData: false },
  tip: (fips) => tipHTML({ title: `${texas.counties[fips].name} County`, value: `${fmt.num(miles[fips])} miles` }),
});
```

## When to use

- When a pattern across places is the finding: a region that stands out, a trend from east to west.
- When the value is a share, a rate or a typical amount, so big counties and small ones compare fairly.

## When not to use

- For counts that mostly follow population. The map shows where people live. Divide by people or area, or draw sized [points](page:maps/points).
- When the ranking is the finding. Use [bars](page:components/bars) or a [table](page:components/table-from-rows).
- When small places must read as easily as big ones, such as the 50 states. Use a [tile grid](page:maps/tile-grid).
- For names instead of numbers, such as which district is which. See [area colors](page:maps/area-colors).

## With a detail panel

Give `panel` an element and a function of the picked id. It returns the summary when nothing is picked. Picking the same county again, or closing the panel, clears the pick. On a phone the panel comes up from the bottom of the screen.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title" id="bloom-title">Llano and Washington counties had the most roadside in bloom</h3>
  <p class="bb-chart__note">Share of each surveyed route in bloom at its peak, 2026. Pick a county.</p>
  <div class="bb-mapgrid">
    <div id="bloom-map"></div>
    <div class="bb-mapgrid__side"><div id="bloom-legend"></div><div id="bloom-detail"></div></div>
  </div>
  <p class="bb-chart__source">Made-up data. Base map: US Census Bureau, Natural Earth</p>
</figure>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { bins, choropleth } from "./dist/1.2/bluebonnet-map.js";
import { factsHTML, fmt, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const bloom = { 48299: 0.71, 48053: 0.64, 48477: 0.66, 48171: 0.58, 48031: 0.55, 48041: 0.52, 48139: 0.41, 48259: 0.49, 48209: 0.47, 48491: 0.36, 48453: 0.38, 48349: 0.33 };
const pct = (v) => fmt.pct(v, { digits: 0 });
const name = (fips) => `${texas.counties[fips].name} County`;

choropleth(document.getElementById("bloom-map"), texas, {
  labelledby: "bloom-title",
  value: bloom,
  scale: bins(Object.values(bloom), { breaks: [0.4, 0.5, 0.6, 0.7] }),
  legend: { el: document.getElementById("bloom-legend"), title: "Share in bloom", format: pct, noData: "Not surveyed" },
  tip: (fips) => tipHTML({ title: name(fips), value: bloom[fips] ? pct(bloom[fips]) : "", lines: bloom[fips] ? [] : ["Not surveyed"] }),
  panel: {
    el: document.getElementById("bloom-detail"),
    html: (fips) => `<h4 class="bb-mapgrid__title">${fips ? name(fips) : "12 counties surveyed"}</h4>` + (
      !fips ? "<p>Pick a county for its figures.</p>"
        : bloom[fips] ? factsHTML([["In bloom at the peak", pct(bloom[fips])]])
          : "<p>Not surveyed in 2026.</p>"),
  },
});
```

`choropleth()` keeps the pick itself. When the page should own it, for a [link that opens on a county](page:helpers/url-state) or a table that shares the pick, pass `onSelect`. It gets the next id, or `null`, and you send it back with `update({ selected })`.

```js
const map = choropleth(el, texas, {
  value: share, scale, selected: view.get().county || null,
  onSelect: (fips) => view.set({ county: fips || "" }),
});
view.subscribe((s) => map.update({ selected: s.county || null }));
```

`update()` takes a new `value`, `scale`, `legend`, `panel`, `selected` or `onSelect`, and redraws. Leave out `scale` at first and nothing is shaded until you send one.

## Choose the steps

`bins()` sorts values into steps of the `chart-seq` ramp. Seven is the most, one for each ramp color.

- **Your own breaks** are best. Pick round numbers, or lines that mean something, and keep them the same on every map of the measure. The same value then always gets the same color.
- **Quantiles**, `{ n: 5 }`, put about as many counties in each step, with breaks rounded to two figures. Good for a first look and for values with a long tail.
- **Equal steps**, `{ method: "equal" }`, split the range evenly. A few very large values leave most counties in the first step.
- **`continuous()`** blends instead of stepping, for when steps would hide a smooth change. A reader can't match a color back to a number as well.

```html demo
<div class="bb-seg" role="group" aria-label="Steps" id="steps-pick"><button data-value="breaks" aria-pressed="true">Own breaks</button><button data-value="quantile" aria-pressed="false">Quantiles</button><button data-value="equal" aria-pressed="false">Equal</button><button data-value="smooth" aria-pressed="false">Continuous</button></div>
<div id="steps-map" style="max-width: 28rem; margin-block: var(--space-3)"></div>
<div id="steps-legend" style="max-width: 20rem"></div>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { bins, choropleth, continuous, project } from "./dist/1.2/bluebonnet-map.js";
import { fmt, segmented } from "./dist/1.2/bluebonnet-report.js";

const [x, y] = project(texas.proj, -97.7404, 30.2747);
const miles = (fips) => Math.hypot(texas.counties[fips].x - x, texas.counties[fips].y - y) * 3958.8 / texas.proj.k;
const all = Object.keys(texas.counties).map(miles);
const scales = {
  breaks: bins(all, { breaks: [100, 200, 300, 400] }),
  quantile: bins(all, { n: 5 }),
  equal: bins(all, { n: 5, method: "equal" }),
  smooth: continuous([0, 500]),
};
const map = choropleth(document.getElementById("steps-map"), texas, { label: "Miles from the Capitol, by county", value: miles, cities: { label: 1, dots: 1 } });
const draw = (kind) => map.update({
  scale: scales[kind],
  legend: { el: document.getElementById("steps-legend"), title: "Miles from the Capitol", format: (v) => fmt.num(v), noData: false },
});
segmented(document.getElementById("steps-pick"), { onChange: draw });
draw("breaks");
```

## Change around a middle

Use `scheme: "diverging"` when values run both ways from a real middle: no change, the state average, an even split. The two ends take different hues and the middle is gray. With `bins()`, keep `n` odd so one step sits on the middle, and set `center` if it isn't 0. `reverse: true` swaps the ends.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title" id="shift-title">Every surveyed county peaked six days or more earlier than in 2025</h3>
  <p class="bb-chart__note">Peak bloom day in 2026 minus 2025. Negative is earlier.</p>
  <div class="bb-mapgrid">
    <div id="shift-map"></div>
    <div class="bb-mapgrid__side"><div id="shift-legend"></div></div>
  </div>
  <p class="bb-chart__source">Made-up data. Base map: US Census Bureau, Natural Earth</p>
</figure>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { choropleth, continuous } from "./dist/1.2/bluebonnet-map.js";
import { fmt, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const shift = { 48299: -10, 48053: -10, 48477: -8, 48171: -10, 48031: -9, 48041: -7, 48139: -8, 48259: -8, 48209: -7, 48491: -6, 48453: -6, 48349: -7 };
const days = (v) => (v === 0 ? "0" : fmt.change(v, { digits: 0 }));

choropleth(document.getElementById("shift-map"), texas, {
  labelledby: "shift-title",
  value: shift,
  scale: continuous([-12, 12], { scheme: "diverging" }),
  legend: { el: document.getElementById("shift-legend"), title: "Days compared with 2025", ticks: [-12, -6, 0, 6, 12], format: days, noData: "Not surveyed" },
  tip: (fips) => tipHTML({ title: `${texas.counties[fips].name} County`, lines: [shift[fips] ? `${days(shift[fips])} days` : "Not surveyed"] }),
});
```

`continuous()` can also blend colors of your own:

- `from` and `to` set the two ends. Add `mid` for a ramp around 0.
- `split: true` scales each side of 0 by its own end, so a long tail on one side doesn't wash out the other.
- `log: true` spaces a one-way ramp by powers of ten. Values under 1 count as 1.
- `mix: [0.22, 1]` starts the ramp from a pale tint instead of the bare first color.

```js
continuous([1, 5000], { from: "var(--surface)", to: "var(--chart-2)", mix: [0.22, 1], log: true })
continuous([-40, 200], { from: "var(--chart-3)", mid: "var(--chart-other)", to: "var(--chart-1)", split: true })
```

## Zoom to a county

Any [base map option](page:maps/base-map#options) passes through, `zoom` included. The base map is `map` on the result. Put a [search field](page:components/search) with every map of counties: it is how a keyboard picks one.

```html demo
<div class="bb-control">
  <label class="bb-control__label" for="go-find">Find a county</label>
  <div style="width: fit-content"><input class="bb-field__control bb-search bb-field__control--inline" id="go-find" type="text" placeholder="All counties"></div>
</div>
<div id="go-map" style="max-width: 36rem; margin-top: var(--space-3)"></div>
<div id="go-legend" style="max-width: 20rem; margin-top: var(--space-3)"></div>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { bins, choropleth, project } from "./dist/1.2/bluebonnet-map.js";
import { combobox, fmt, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const [x, y] = project(texas.proj, -97.7404, 30.2747);
const counties = Object.entries(texas.counties).map(([fips, c]) => ({ fips, name: c.name, miles: Math.hypot(c.x - x, c.y - y) * 3958.8 / texas.proj.k }))
  .sort((a, b) => a.name.localeCompare(b.name));
const by = Object.fromEntries(counties.map((c) => [c.fips, c]));

const map = choropleth(document.getElementById("go-map"), texas, {
  label: "Miles from the Capitol, by county",
  zoom: true,
  value: (fips) => by[fips].miles,
  scale: bins([], { breaks: [100, 200, 300, 400] }),
  legend: { el: document.getElementById("go-legend"), title: "Miles from the Capitol", noData: false },
  tip: (fips) => tipHTML({ title: `${by[fips].name} County`, value: `${fmt.num(by[fips].miles)} miles` }),
  onSelect: (fips) => { map.update({ selected: fips }); find.set(by[fips] ?? null); },
});
const find = combobox(document.getElementById("go-find"), {
  items: counties, label: (c) => c.name, meta: (c) => `${fmt.num(c.miles)} mi`, normalize: (q) => q.replace(/ county$/, ""),
  onPick: (c) => { map.update({ selected: c.fips }); map.map.zoom.zoomTo(c.fips); },
  onClear: () => { map.update({ selected: null }); map.map.zoom.reset(); },
});
```

## Missing values

- A county with no value keeps the land color. Say why in the legend: `noData: "Not surveyed"` or `"No projects"`, not "No data" when you know the reason.
- When every area has a value, set `noData: false`.
- A real zero is a value. Give it a color.

## Accessibility

- Every shaded map gets a legend, titled with the measure and its unit. [`rampLegend()`](page:maps/legends-and-panel) writes the breaks out for screen readers.
- Color alone never carries the number: give each county a tip, and put the values in a table or a panel too.
- Counties aren't tab stops. Pair the map with a search field or a table that sets the same pick.
- The sequential ramp runs from light to dark in the light theme and from dark to light in the dark one, so low values always fade into the page.

---
title: Map legends and detail panel
nav: Legends and panel
summary: The keys that explain a map's colors and sizes, and the column beside it that shows what the reader picked.
keywords: legend, key, ramp, color scale, gradient, sheet, bottom sheet, side panel, details, sidebar, no data
classes: bb-ramp, bb-markerlegend, bb-maplegend, bb-mapgrid
js: bluebonnet-map.js: rampLegend, markerLegend, mapPanel
related: maps/choropleth, maps/points, charts/tips-and-legends, patterns/map-with-detail, components/key-value-list
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110"><path d="M10 14h64v14l20 8v34l-22 22H48L10 58z" style="fill:var(--map-land);stroke:var(--map-boundary)"/><path d="M48 36h22v20H48z" style="fill:var(--chart-seq-5);stroke:var(--ink);stroke-width:2"/><g><path d="M116 22h18v10h-18z" style="fill:var(--chart-seq-1)"/><path d="M135 22h18v10h-18z" style="fill:var(--chart-seq-3)"/><path d="M154 22h18v10h-18z" style="fill:var(--chart-seq-5)"/><path d="M173 22h18v10h-18z" style="fill:var(--chart-seq-7)"/></g><g style="fill:var(--ink-muted);font:11px var(--font-ui)" text-anchor="middle"><text x="134" y="45">10</text><text x="154" y="45">20</text><text x="173" y="45">30</text></g><path d="M116 60h80" style="stroke:var(--line-strong)"/><text x="116" y="78" style="fill:var(--ink);font:600 13px var(--font-ui)">Blanco County</text><path d="M116 88h70M116 98h48" style="stroke:var(--line-strong);stroke-width:3"/></svg>
```

```html demo
<div class="bb-mapgrid" style="margin-top: 0">
  <div id="both-map"></div>
  <div class="bb-mapgrid__side">
    <div id="both-legend"></div>
    <div id="both-detail"></div>
  </div>
</div>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { basemap, bins, mapPanel, rampLegend } from "./dist/1.2/bluebonnet-map.js";
import { factsHTML, fmt } from "./dist/1.2/bluebonnet-report.js";

const people = { 48201: 4731145, 48113: 2613539, 48439: 2110640, 48029: 2009324, 48453: 1290188, 48085: 1064465, 48121: 906422, 48215: 870781, 48141: 865657, 48157: 822779 };
const steps = bins([], { breaks: [1e6, 2e6, 3e6] });

rampLegend(document.getElementById("both-legend"), { title: "People, 2020", bins: steps, format: fmt.compact, noData: "Not in the top ten" });

const map = basemap(document.getElementById("both-map"), texas, { label: "The ten largest Texas counties, 2020", onPick: (fips) => pick(fips), cities: { label: 1, dots: 1 } });
map.fill((fips) => steps.color(people[fips]));

const panel = mapPanel(document.getElementById("both-detail"), { desktopClose: true, onClose: () => pick(null) });
function pick(fips) {
  map.select(fips);
  panel.set(!fips ? '<h3 class="bb-mapgrid__title">Ten largest counties</h3><p>Pick a county.</p>'
    : `<h3 class="bb-mapgrid__title">${texas.counties[fips].name} County</h3>` + factsHTML([["People, 2020", people[fips] ? fmt.num(people[fips]) : "Under 822,779"]]), fips);
}
pick(null);
```

[`choropleth()`](page:maps/choropleth) wires all of this for you. Use the parts on their own for points, or when the page needs something it doesn't do.

## When to use

- `rampLegend()` with every shaded map.
- `markerLegend()` with every map whose points differ in color or size.
- `.bb-mapgrid` when a pick has figures to show, or the map needs more than one legend.

## When not to use

- For one or two facts about a place. A [tip](page:components/tooltip) is enough.
- For categories in a chart. Use the [chart legend](page:charts/tips-and-legends).
- When the details are longer than the map. Put them in the page and link to them.

## Color ramps

Labels go on the breaks between steps, not on the steps. Title the legend with the measure and its unit. `noData` names the swatch for missing values. Say what's missing if you know: "Not surveyed", "No projects".

```html demo
<div id="ramps" style="display: grid; gap: var(--space-6); max-width: 20rem"><div></div><div></div><div></div></div>
```
```js run
import { bins, continuous, rampLegend } from "./dist/1.2/bluebonnet-map.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const [steps, ends, blend] = document.getElementById("ramps").children;
rampLegend(steps, { title: "Megawatts planned", bins: bins([], { breaks: [100, 300, 600, 1200, 2500] }), format: fmt.compact, noData: "No projects" });
rampLegend(ends, { title: "Share voting", bins: bins([], { breaks: [0.4, 0.5, 0.6] }), format: (v) => fmt.pct(v, { digits: 0 }), ends: ["Lower", "Higher"], noData: false });
rampLegend(blend, { title: "Change, °F", continuous: continuous([-2, 2], { scheme: "diverging" }), ticks: [-2, -1, 0, 1, 2], format: (v) => fmt.change(v, { digits: 0 }), noData: false });
```

## Colors and sizes of points

Pass the map's own radius, so the legend's dots match. For sizes, pick two or three round values that cover the range, and give the same function the map uses.

```html demo
<div class="bb-maplegend bb-maplegend--points" style="margin-top: 0; --bb-ramp-nodata: var(--chart-other)">
  <div class="bb-maplegend__ramp" id="row-ramp"></div>
  <div id="row-sizes"></div>
  <div id="row-colors"></div>
  <div class="bb-maplegend__list">
    <span class="bb-legend__item"><span class="bb-legend__swatch bb-legend__swatch--line" style="--bb-swatch: var(--chart-1)"></span>North loop</span>
    <span class="bb-legend__item"><span class="bb-legend__swatch bb-legend__swatch--line" style="--bb-swatch: var(--chart-3)"></span>South loop</span>
  </div>
</div>
```
```js run
import { bins, markerLegend, rampLegend } from "./dist/1.2/bluebonnet-map.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const get = (id) => document.getElementById(id);
rampLegend(get("row-ramp"), { title: "Share in bloom", bins: bins([], { breaks: [0.4, 0.5, 0.6] }), format: (v) => fmt.pct(v, { digits: 0 }), noData: "Not scored yet" });
markerLegend(get("row-sizes"), { title: "Reports", sizes: { values: [10, 25, 50], r: (n) => 4 + Math.sqrt(n) * 1.4, format: fmt.num } });
markerLegend(get("row-colors"), { title: "Region", r: 5, items: [{ label: "Hill Country", color: "var(--chart-1)" }, { label: "Brazos Valley", color: "var(--chart-2)" }] });
```

- `.bb-maplegend` sets the legends in a row under the map and wraps them on a phone.
- `row: true` lays a marker legend's colors in a row.
- `--points` turns the no-data swatch into a dot, for maps that draw places as dots. `--bb-ramp-nodata` sets its color.

## The panel

- `panel.set(html, id)` covers most pages. With an id it shows a pick, with none it shows the summary, and the same id again updates the text in place.
- `panel.show()`, `panel.open()` and `panel.close()` do the steps one at a time.
- Clear the pick in `onClose`. The close button and Escape both call it.
- `desktopClose: true` shows the close button on wide screens too.
- For a long panel, put `.bb-panel--scroll` on it. Below the map it grows with its content instead of scrolling.

### On a phone

Under 52rem the column drops below the map. A picked place would then be off the screen, so the panel comes up from the bottom as a sheet with a close button. It does that only right after a tap or a key press. A pick that comes from the address, or from a filter, shows in place and covers nothing. A link in the panel to another part of the page lowers the sheet and keeps the pick.

## Accessibility

- A ramp legend is one named group. Screen readers hear its title and its breaks in a sentence, not each color.
- A marker legend reads as a list, with the sizes in a sentence.
- As a sheet, the panel is a dialog named after its heading. Start its HTML with a heading. Escape closes it.
- The summary says what to do ("Pick a county"), so the panel is never empty.

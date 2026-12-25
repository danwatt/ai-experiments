---
title: Base map
summary: Counties or districts with highways, water and city names, drawn in SVG, with zoom and pan if you ask for it.
keywords: basemap, us map, states, united states, alaska, hawaii, county map, texas map, tarrant, dfw, dallas, svg map, roads, highways, cities, zoom, pan, pinch, albers
classes: bb-map, bb-mapzoom
js: bluebonnet-map.js: basemap, mapZoom
related: maps/choropleth, maps/points, maps/legends-and-panel, patterns/map-with-detail
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" fill="none" stroke-linejoin="round"><path d="M88 8h34v26l26 9 16-2 6 27-4 9-20 13-7 15-13-3-9-17-11-1-7 7-22-26h11z" style="fill:var(--map-land);stroke:var(--ink-muted)" stroke-width="1.2"/><path d="M80 66l28-4 24-9 34-6M137 45l-7 28-8 20M108 62l-4-50M130 73l33-2" style="stroke:var(--map-boundary)" stroke-width="3"/><path d="M80 66l28-4 24-9 34-6M137 45l-7 28-8 20M108 62l-4-50M130 73l33-2" style="stroke:var(--map-road)" stroke-width="1.5"/><g style="fill:var(--ink)"><circle cx="137" cy="46" r="2.5"/><circle cx="130" cy="73" r="2.5"/><circle cx="153" cy="72" r="2.5"/></g></svg>
```

```html demo
<div id="counties-map" style="max-width: 40rem"></div>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { basemap } from "./dist/1.2/bluebonnet-map.js";
import { tipHTML } from "./dist/1.2/bluebonnet-report.js";

const map = basemap(document.getElementById("counties-map"), texas, {
  label: "Texas counties, highways and cities",
  tip: (fips) => tipHTML({ title: `${texas.counties[fips].name} County` }),
  onPick: (fips) => map.select(fips),
});
map.select("48453");   // Travis County
```

`basemap(el, data, options)` draws the areas, the outline, Interstates and U.S. highways, water and city names. Lines and labels keep their size on screen, so a phone gets the same hairline counties and 13px names as a desktop. A map under 480px wide names only the largest cities.

## When to use

- When where something is matters more than how much of it there is.
- Under every map you make: readers find their place by the highways and city names. [Shade it](page:maps/choropleth), or put [points](page:maps/points) on it.

## When not to use

- When the ranking is the finding. [Bars](page:components/bars) or a sorted [table](page:components/table) read faster, and a map can sit beside them.
- When the reader needs streets: a race course, a parking lot, an attendance zone. Use [MapLibre](page:maps/maplibre) or [Leaflet](page:maps/leaflet).

## The map files

| File | Areas | Id |
| --- | --- | --- |
| `maps/texas.js` | 254 counties, in `counties` | County FIPS, such as `48453` |
| `maps/tarrant.js` | Tarrant County's 21 school districts, in `areas` | Census GEOID, which is also the NCES district id |
| `maps/dfw.js` | Four counties cut to a rectangle from Fort Worth to east Dallas, in `counties` | County FIPS |

All three sit in `dist/1.2/maps/` and carry roads, water and cities. `dfw.js` also has the runways of eight airports, in `airports`. In `tarrant.js` each district has `share`, the part of it inside the county, because six of the 21 lie mostly outside. Shade a district by its own figures, not the county's.

Everything is in map units: the file's `viewBox`, about 900 across. `map.project(lon, lat)` turns a place into them.

To make another map, copy `maps/build_texas.py` (from national files) or `maps/build_tarrant.py` (from Census and TIGER files). Both fit an Albers equal-area projection to the place and write its constants as `proj`, so a script and the page agree on where a point goes. `maps/README.md` lists the sources.

## Fill and pick

`map.fill()` takes a function of the id, or an object of ids and colors. An area with no color keeps the land color and gets `.is-nodata`. `map.select()` outlines one area or several, and `null` clears it. For values, let [`choropleth()`](page:maps/choropleth) do both.

```html demo
<div id="fill-map" style="max-width: 32rem"></div>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { basemap } from "./dist/1.2/bluebonnet-map.js";

const map = basemap(document.getElementById("fill-map"), texas, { label: "Counties in the Austin metro area", cities: { label: 1, dots: 1 } });
const austin = ["48021", "48055", "48209", "48453", "48491"];   // Bastrop, Caldwell, Hays, Travis, Williamson
map.fill((fips) => (austin.includes(fips) ? "var(--brand-soft)" : null));
map.select(austin);
```

## The United States

`maps/us.js` has the 50 states and D.C. by postal code, with Interstates, the large lakes and cities. Alaska, at about a third of the scale, and Hawaii are insets. `project()` places points in them too.

```html demo
<div id="us-map" style="max-width: 44rem"></div>
```
```js run
import us from "./dist/1.2/maps/us.js";
import { basemap } from "./dist/1.2/bluebonnet-map.js";
import { tipHTML } from "./dist/1.2/bluebonnet-report.js";

const map = basemap(document.getElementById("us-map"), us, {
  label: "The states, with Interstates and large cities",
  tip: (id) => tipHTML({ title: us.areas[id].name }),
  onPick: (id) => map.select(id),
});
map.select("TX");
```

Set `cities: false` and `labels: true` to write postal codes in place of city names. The codes of small states hide where they don't fit. When every state should count the same, use a [tile grid](page:maps/tile-grid).

## Zoom and pan

Set `zoom: true` where the areas are too small to tap or name at full size. It is off unless you ask, because most maps say what they have to say at one size.

```html demo
<p style="display: flex; flex-wrap: wrap; gap: var(--space-2)">
  <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" data-to="48439">Tarrant County</button>
  <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" data-to="48201">Harris County</button>
  <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" data-to="48215,48061,48489">The Valley</button>
</p>
<div id="zoom-map" style="max-width: 40rem"></div>
<p id="zoom-out" role="status" style="margin-top: var(--space-3)">The whole state</p>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { basemap } from "./dist/1.2/bluebonnet-map.js";
import { tipHTML } from "./dist/1.2/bluebonnet-report.js";

const out = document.getElementById("zoom-out");
const map = basemap(document.getElementById("zoom-map"), texas, {
  label: "Texas counties",
  tip: (fips) => tipHTML({ title: `${texas.counties[fips].name} County` }),
  onPick: (fips) => map.select(fips),
  zoom: {
    max: 10,
    onZoom: ({ level, moving }) => {
      if (!moving) out.textContent = level === 1 ? "The whole state" : `Zoomed in ${Math.round(level * 10) / 10} times`;
    },
  },
});
document.querySelectorAll("[data-to]").forEach((b) => b.addEventListener("click", () => {
  const ids = b.dataset.to.split(",");
  map.select(ids);
  map.zoom.zoomTo(ids);
}));
```

| With | To zoom | To move |
| --- | --- | --- |
| Mouse | The buttons, or hold ⌘ or Ctrl and scroll | Drag, once zoomed in |
| Trackpad | Pinch, or hold ⌘ or Ctrl and scroll | Drag, once zoomed in |
| Touch | Pinch | Two fingers, or one once zoomed in |
| Keys, with the map in focus | `+` and `-`, and `0` for the whole map | Arrow keys |

- The map never traps the page. A plain scroll moves the page and shows a short hint. One finger scrolls the page until the map is zoomed in. After that it moves the map, and at the map's edge it scrolls the page again.
- A map that opens zoomed in on one place would catch every swipe down a phone page. Give it `oneFinger: false`: one finger then always scrolls the page, and two move the map.
- A drag is never a click, so moving the map doesn't pick an area.
- The view stops at the map's edges.
- Lines, city names and anything in a [`pin()`](page:maps/points) keep their size on screen. Shapes you draw in map units grow with the map.
- As the map gets closer, more cities get names. That happens at the size where they fit.
- `map.zoom.zoomTo()` takes an area's or a mark's id, a list of ids, a point `[x, y]`, or a box `[x0, y0, x1, y1]` in map units. `map.zoom.reset()` shows the whole map. Without the option, `map.zoom` is `null`.
- With reduced motion on, the map jumps instead of gliding.

### Zoom your own SVG

`mapZoom(svg, options)` gives any SVG with a `viewBox` the same zoom. `basemap()` calls it for you. Three things to know:

- Put marks and labels in `pin()`, or size them by `--bb-map-k`, the number of map units in a screen pixel. `mapZoom()` keeps it up to date on the SVG.
- To keep something still, such as a scale bar, put the rest in a `<g>` and pass it as `layer`. The zoom then moves that group and leaves the `viewBox` alone.
- Lay labels out again in `onZoom` when `moving` is false, not on every frame.

```html demo
<div style="max-width: 40rem"><svg id="dfw-svg" class="bb-map__svg" viewBox="0 0 900 654" role="img" aria-label="Runways of eight airports in Dallas and Fort Worth"></svg></div>
<p style="margin-top: var(--space-3)"><button class="bb-btn bb-btn--secondary bb-btn--sm" id="dfw-go" type="button">Zoom to DFW Airport</button></p>
```
```js run
import dfw from "./dist/1.2/maps/dfw.js";
import { mapZoom, pin } from "./dist/1.2/bluebonnet-map.js";

const svg = document.getElementById("dfw-svg");
const areas = Object.values(dfw.counties).map((c) => `<path d="${c.d}"/>`).join("");
const airports = dfw.airports.map(([id, name, x, y, runways]) =>
  `<g data-id="${id}"><title>${name}</title><path d="${runways.map(([, x1, y1, , x2, y2]) => `M${x1},${y1}L${x2},${y2}`).join("")}" style="stroke: var(--ink); stroke-width: 3px"/></g>` +
  pin(x, y, `<text x="10" y="4">${id.slice(1)}</text>`)).join("");
svg.innerHTML = `<g class="bb-map__areas">${areas}</g><path class="bb-map__lakes" d="${dfw.water.lakes}"/>
  <g class="bb-map__roads"><path class="bb-map__casing bb-map__casing--i" d="${dfw.roads.i}"/><path class="bb-map__road bb-map__road--i" d="${dfw.roads.i}"/></g>${airports}`;

const zoom = mapZoom(svg, { max: 16 });
document.getElementById("dfw-go").addEventListener("click", () => zoom.zoomTo("KDFW", { pad: 0.2 }));
```

## Roads, water and cities

Highways draw in a quiet color so the data reads first. On light or mid-tone fills with many small areas they get lost: `roads: "strong"` draws them dark. Keep the default over the dark end of a ramp, where the quiet roads show better.

```html demo
<div class="bb-seg" role="group" aria-label="Roads" id="roads-pick"><button data-value="quiet" aria-pressed="true">Quiet</button><button data-value="strong" aria-pressed="false">Strong</button><button data-value="none" aria-pressed="false">None</button></div>
<div id="roads-map" style="max-width: 34rem; margin-top: var(--space-3)"></div>
```
```js run
import tarrant from "./dist/1.2/maps/tarrant.js";
import { basemap } from "./dist/1.2/bluebonnet-map.js";
import { segmented, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const draw = (kind) => {
  const map = basemap(document.getElementById("roads-map"), tarrant, {
    label: "School districts in Tarrant County",
    roads: { quiet: true, strong: "strong", none: false }[kind],
    tip: (id) => tipHTML({ title: tarrant.areas[id].name }),
  });
  map.fill((id) => (tarrant.areas[id].share < 0.5 ? "var(--chart-seq-2)" : "var(--chart-seq-3)"));   // lighter: mostly outside the county
};
segmented(document.getElementById("roads-pick"), { onChange: draw });
draw("quiet");
```

- `water: false` leaves out the Gulf, lakes and rivers. `water: { rivers: false }` drops one of them.
- `cities: { label: 1, dots: 2 }` names the largest cities and puts dots on the next group. `cities: false` hides them all.
- `citiesOver: true` draws city names above the marks in `map.over`.
- In your own SVG, use the same classes: `.bb-map__casing` and `.bb-map__road` paths in a `<g class="bb-map__roads bb-map__roads--strong">` above the areas.

## Accessibility

- Name the map: `labelledby` with the id of the figure's title, or `label`.
- Areas aren't tab stops: 254 of them would be no help. Put a [search field](page:components/search) or a [table](page:components/table-from-rows) beside the map, so every value can be reached without a pointer and without telling colors apart.
- A map that zooms is one tab stop, and its three buttons are the next ones. Zoom out and Reset are disabled at full size.
- Say in the text what the map shows. A screen reader gets only its name.

---
title: Leaflet street map
nav: Leaflet
summary: A gray street map with district outlines, sized circles, tips and picks, on image tiles that match the theme.
keywords: tiles, raster tiles, esri, gray canvas, leafletMap, circle markers, outlines, geojson, streets, schools map
classes: bb-tilemap
js: bluebonnet-tiles.js: leafletMap, leafletPoints, leafletOutlines, leafletTiles
needs: css=https://unpkg.com/leaflet@1.9.4/dist/leaflet.css, script=https://unpkg.com/leaflet@1.9.4/dist/leaflet.js
related: maps/maplibre, maps/points, maps/legends-and-panel, maps/area-colors
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110"><path d="M0 0h220v110H0z" style="fill:var(--surface-sunken)"/><g style="stroke:var(--line-strong)" fill="none"><path d="M0 30h220M0 72h220M30 0v110M180 0v110M0 110L120 0" stroke-width="1.5"/></g><path d="M62 18l58-6 40 26-10 44-62 12-34-34z" style="fill:var(--chart-1);fill-opacity:.08;stroke:var(--chart-1);stroke-width:2.5"/><g style="stroke:var(--ink-muted);stroke-width:.8;fill-opacity:.9"><circle cx="86" cy="44" r="13" style="fill:var(--chart-seq-6)"/><circle cx="122" cy="34" r="8" style="fill:var(--chart-seq-3)"/><circle cx="114" cy="70" r="6" style="fill:var(--chart-seq-4)"/></g><circle cx="140" cy="56" r="10" style="fill:var(--chart-seq-5);stroke:var(--ink);stroke-width:3"/></svg>
```

```html demo flush
<div class="bb-tilemap" id="airports" style="--bb-tilemap-h: 24rem" role="region" aria-label="Four airports in Dallas and Fort Worth"></div>
```
```js run
import { leafletMap, leafletPoints, onThemeChange } from "./dist/1.2/bluebonnet-tiles.js";
import { tipHTML } from "./dist/1.2/bluebonnet-report.js";

const airports = [
  { id: "DFW", name: "Dallas Fort Worth International", lat: 32.8998, lon: -97.0403, runways: 7 },
  { id: "AFW", name: "Perot Field Alliance", lat: 32.9876, lon: -97.3188, runways: 2 },
  { id: "DAL", name: "Dallas Love Field", lat: 32.8471, lon: -96.8518, runways: 2 },
  { id: "FTW", name: "Fort Worth Meacham", lat: 32.8198, lon: -97.3624, runways: 2 },
];
const made = leafletMap(window.L, "airports", { center: [32.89, -97.1], zoom: 10 });
if (made) {
  const layer = L.layerGroup().addTo(made.map);
  const draw = () => leafletPoints(L, layer, airports, {
    radius: (a) => 5 + a.runways, fill: () => "var(--chart-1)",
    tip: (a) => tipHTML({ title: a.name, lines: [`${a.runways} runways`] }),
  });
  draw();
  onThemeChange(draw);   // token colors are read when the points are drawn
}
```

Load Leaflet in the page first:

```html
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
```

## When to use

- For tens to a few hundred places, sized or shaded, where the reader wants to know the street or the neighborhood.
- With district or service-area outlines around them.
- When the code should stay small. These functions do the setup, the tips and the picks.

## When not to use

- For counties across the state. Use the [base map](page:maps/base-map).
- When the base has to match a palette exactly. Image tiles come in light gray and dark gray only. [MapLibre](page:maps/maplibre) takes any color.
- With no network.

## Outlines, points and a pick

`leafletOutlines()` draws the areas in view strong and the rest faint, and returns the bounds of the strong ones for `fitBounds()`. `leafletPoints()` draws the circles, with a tip, a pick and an ink ring around the picked one. Both clear their layer first, so call them again after any change.

```html demo plain
<figure class="bb-chart">
  <div class="bb-chart__head">
    <div><h3 class="bb-chart__title" id="ennis-title">The south loop near Ennis had the most roadside in bloom</h3>
      <p class="bb-chart__note">Size is reports. Color is the share in bloom. Pick a stop.</p></div>
    <div class="bb-seg" role="group" aria-label="Loop" id="ennis-loop"><button data-value="all" aria-pressed="true">All</button><button data-value="north" aria-pressed="false">North</button><button data-value="south" aria-pressed="false">South</button></div>
  </div>
  <div class="bb-mapgrid">
    <div>
      <div class="bb-tilemap bb-tilemap--framed" id="ennis" style="--bb-tilemap-h: 24rem; --bb-tilemap-h-sm: 20rem" role="region" aria-labelledby="ennis-title"></div>
      <div class="bb-maplegend bb-maplegend--points" style="--bb-ramp-nodata: var(--chart-other)">
        <div class="bb-maplegend__ramp" id="ennis-ramp"></div>
        <div id="ennis-sizes"></div>
      </div>
    </div>
    <div class="bb-mapgrid__side"><div id="ennis-detail"></div></div>
  </div>
  <p class="bb-chart__source">Made-up data. Base map: Esri, HERE, Garmin, OpenStreetMap contributors</p>
</figure>
```
```js run
import { leafletMap, leafletOutlines, leafletPoints, onThemeChange } from "./dist/1.2/bluebonnet-tiles.js";
import { bins, mapPanel, markerLegend, rampLegend } from "./dist/1.2/bluebonnet-map.js";
import { factsHTML, fmt, segmented, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const area = (ring) => ({ type: "Polygon", coordinates: [[...ring, ring[0]]] });
const loops = [
  { id: "north", color: "var(--chart-1)", geometry: area([[-96.70, 32.36], [-96.66, 32.42], [-96.60, 32.43], [-96.56, 32.39], [-96.58, 32.35], [-96.64, 32.345]]) },
  { id: "south", color: "var(--chart-3)", geometry: area([[-96.62, 32.30], [-96.56, 32.31], [-96.50, 32.28], [-96.51, 32.23], [-96.57, 32.22], [-96.61, 32.25]]) },
];
const stops = [["FM 85 at Ensign", "north", 32.39, -96.66, 34, 0.46], ["Old Ennis Road", "north", 32.37, -96.61, 21, 0.38], ["Bristol Road", "north", 32.41, -96.60, 12, null],
  ["Sugar Ridge Road", "south", 32.29, -96.58, 52, 0.63], ["Rankin Road", "south", 32.26, -96.55, 38, 0.58], ["Telico", "south", 32.24, -96.525, 17, 0.49],
].map(([name, loop, lat, lon, reports, share]) => ({ id: name, name, loop, lat, lon, reports, share }));
const steps = bins([], { breaks: [0.4, 0.5, 0.6] }), r = (n) => 4 + Math.sqrt(n) * 1.4;
const pct = (v) => (v == null ? "Not scored yet" : fmt.pct(v, { digits: 0 }));
const get = (id) => document.getElementById(id);
let loop = "all", picked = null;

rampLegend(get("ennis-ramp"), { title: "Share in bloom", bins: steps, format: pct, noData: "Not scored yet" });
markerLegend(get("ennis-sizes"), { title: "Reports", sizes: { values: [10, 25, 50], r, format: fmt.num } });
const panel = mapPanel(get("ennis-detail"), { desktopClose: true, onClose: () => pick(null) });

const made = leafletMap(window.L, "ennis", { center: [32.32, -96.6], zoom: 11, onBlankClick: () => pick(null) });
const outlines = made && L.layerGroup().addTo(made.map), points = made && L.layerGroup().addTo(made.map);
function draw(refit) {
  if (!made) return;
  const bounds = leafletOutlines(L, outlines, loops.map((l) => ({ ...l, on: loop === "all" || loop === l.id })));
  leafletPoints(L, points, stops.filter((s) => loop === "all" || s.loop === loop).sort((a, b) => b.reports - a.reports), {   // largest first
    radius: (s) => r(s.reports), fill: (s) => steps.color(s.share) ?? "var(--chart-other)",
    selected: (s) => s.id === picked, onPick: (s) => pick(s.id === picked ? null : s.id),
    tip: (s) => tipHTML({ title: s.name, lines: [pct(s.share), `${s.reports} reports`] }),
  });
  if (refit) made.map.fitBounds(bounds, { padding: [16, 16], animate: false });
}
function pick(id) {
  picked = id;
  draw(false);
  const s = stops.find((d) => d.id === id);
  panel.set(s ? `<h4 class="bb-mapgrid__title">${s.name}</h4>` + factsHTML([["In bloom at the peak", pct(s.share)], ["Reports", s.reports]])
    : '<h4 class="bb-mapgrid__title">Survey stops</h4><p>Pick a stop for its figures.</p>', id);
}
segmented(get("ennis-loop"), { onChange: (v) => { loop = v; picked = null; pick(null); draw(true); } });
pick(null);
draw(true);
onThemeChange(() => draw(false));
```

- Token colors such as `"var(--chart-1)"` work in both. Leaflet reads them once, when it draws, so draw again from `onThemeChange()`.
- A click on a point never reaches `onBlankClick`. Clear the pick there.
- For each district its own color, find an assignment with [`area_colors.py`](page:maps/area-colors).
- `style` on `leafletOutlines()` changes one shape's look: `{ style: (shape) => ({ dashArray: "4 3" }) }`.

## Scrolling and zoom

`leafletMap()` lets the page scroll past the map. The scroll wheel zooms only after the reader clicks the map or tabs to it, and stops when the pointer leaves. The map zooms in quarter steps, so `fitBounds()` fits closely. Any Leaflet map option passes through. When Leaflet didn't load it writes a note in the box and returns `null`, so check for that.

## Tiles on your own map

`leafletTiles(L, map)` adds only the base to a Leaflet map you made: Esri's light or dark gray, with the place names in a layer above yours, so a marker never hides a name. It swaps them when the theme changes. `leafletMap()` calls it for you.

```html demo flush
<div class="bb-tilemap" id="capitol" style="--bb-tilemap-h: 18rem" role="region" aria-label="Half a kilometer around the Texas Capitol"></div>
```
```js run
import { leafletTiles, onThemeChange } from "./dist/1.2/bluebonnet-tiles.js";
import { cssVar } from "./dist/1.2/bluebonnet-report.js";

if (window.L) {
  const map = L.map("capitol", { center: [30.2747, -97.7404], zoom: 14, scrollWheelZoom: false });
  leafletTiles(L, map);
  const circle = L.circle([30.2747, -97.7404], { radius: 500, weight: 2, fillOpacity: 0.15 }).addTo(map);
  const paint = () => circle.setStyle({ color: cssVar("--chart-focus"), fillColor: cssVar("--chart-focus") });
  paint();
  onThemeChange(paint);
}
```

## Credits

Leaflet shows Esri's credit in the corner. Keep it, and name Esri and OpenStreetMap in the figure's source line.

## Accessibility

- Give the box `role="region"` and a label.
- Points can't be reached with Tab. Put the places in a [table](page:components/table-from-rows) or a [search field](page:components/search) that sets the same pick.
- Color and size each need a [legend](page:maps/legends-and-panel).
- Leaflet handles the keyboard once the map has focus: arrows move it, plus and minus zoom.

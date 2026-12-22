---
title: MapLibre street map
nav: MapLibre
summary: A zoomable street map whose land, roads, water and labels take Bluebonnet's colors and follow the theme.
keywords: tiles, vector tiles, openfreemap, openstreetmap, maplibre-gl, basemap, streets, webgl, popup, theme
classes: bb-tilemap
js: bluebonnet-tiles.js: maplibreStyle, followTheme, tileColors, onThemeChange, OPENFREEMAP
needs: css=https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.css, script=https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.js
related: maps/leaflet, maps/base-map, explainers/stage, helpers/theme-and-size
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110"><path d="M0 0h220v110H0z" style="fill:var(--map-land)"/><path d="M0 84c40-14 70 10 110 0s60-34 110-30v20c-50-4-70 20-110 30S40 92 0 104z" style="fill:var(--map-water)"/><g style="stroke:var(--map-boundary)" fill="none"><path d="M0 26h220M0 54h220M40 0v110M84 0v110M172 0v110" stroke-width="5"/><path d="M128 0l-12 110" stroke-width="8"/></g><g style="stroke:var(--map-road)" fill="none"><path d="M0 26h220M0 54h220M40 0v110M84 0v110M172 0v110" stroke-width="3"/><path d="M128 0l-12 110" stroke-width="6"/></g><circle cx="102" cy="40" r="6" style="fill:var(--chart-focus);stroke:var(--surface);stroke-width:2"/><g style="fill:var(--surface-raised);stroke:var(--line-strong)"><path d="M192 8h20v36h-20zM192 26h20"/></g><path d="M202 13v8M198 17h8M198 35h8" style="stroke:var(--ink)"/></svg>
```

```html demo flush
<div class="bb-tilemap" id="parks" style="--bb-tilemap-h: 24rem" role="region" aria-label="Three parks in central Austin"></div>
```
```js run
import { maplibreStyle, followTheme, tileColors } from "./dist/1.2/bluebonnet-tiles.js";
import { cssVar, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const box = document.getElementById("parks");
const parks = [["Texas Capitol grounds", -97.7404, 30.2747, "22 acres"], ["Pease Park", -97.7558, 30.2836, "84 acres"], ["Zilker Park", -97.7726, 30.2669, "About 350 acres"]];
const data = { type: "FeatureCollection", features: parks.map(([name, lon, lat, size]) => ({
  type: "Feature", geometry: { type: "Point", coordinates: [lon, lat] }, properties: { name, size } })) };
const dots = (c) => ({ "circle-color": cssVar("--chart-focus"), "circle-stroke-color": c.land });

try {
  const map = new maplibregl.Map({
    container: box, style: await maplibreStyle(), center: [-97.757, 30.276], zoom: 13,
    cooperativeGestures: true,                       // ⌘ or Ctrl to scroll-zoom, two fingers to move
    attributionControl: { compact: true },
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  map.on("load", () => {
    map.addSource("parks", { type: "geojson", data });
    map.addLayer({ id: "parks", type: "circle", source: "parks", paint: { "circle-radius": 7, "circle-stroke-width": 2, ...dots(tileColors()) } });
    map.on("click", "parks", (e) => {
      const { name, size } = e.features[0].properties;
      new maplibregl.Popup({ offset: 10 }).setLngLat(e.features[0].geometry.coordinates).setHTML(tipHTML({ title: name, lines: [size] })).addTo(map);
    });
    map.on("mouseenter", "parks", () => { map.getCanvas().style.cursor = "pointer"; });
    map.on("mouseleave", "parks", () => { map.getCanvas().style.cursor = ""; });
  });
  followTheme(map, { onChange: (c) => { for (const [k, v] of Object.entries(dots(c))) if (map.getLayer("parks")) map.setPaintProperty("parks", k, v); } });
} catch {
  box.innerHTML = '<p class="bb-empty">The street map needs a network connection.</p>';
}
```

Load MapLibre in the page first:

```html
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.css">
<script src="https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.js"></script>
```

## When to use

- When the reader needs streets: a race course, a parking lot, an attendance zone.
- When the map should match the page in every theme and palette. The base is drawn from data, so it takes any color.
- For lines and shapes that change with the zoom, or a tilted view.

## When not to use

- For counties or districts across the state. The [base map](page:maps/base-map) is lighter, reads faster and works offline.
- For outlines and circles on a plain gray base. [Leaflet](page:maps/leaflet) is smaller and has ready-made functions for them.
- In a file that has to work with no network, such as one saved to disk.

## Colors that follow the theme

MapLibre can't read CSS variables. `tileColors()` turns the `map-*` tokens into `rgb()` text it can use, and `maplibreStyle()` recolors OpenFreeMap's Positron style with them: land, water, roads, rail, borders and labels. `followTheme(map)` does it again when the theme or the palette changes.

It leaves your own layers alone. Color them in `onChange`, which gets the new base colors. For anything else on the page, `bluebonnet-tiles.js` also exports `onThemeChange(fn)`, the [same function](page:helpers/theme-and-size) as in `bluebonnet-report.js`.

These are the colors for this page now. Switch the theme at the top to see them change.

```html demo
<div class="bb-legend"><ul class="bb-legend__items" id="tile-colors"></ul></div>
```
```js run
import { onThemeChange, tileColors } from "./dist/1.2/bluebonnet-tiles.js";

const paint = () => {
  document.getElementById("tile-colors").innerHTML = Object.entries(tileColors())
    .map(([name, rgb]) => `<li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch: ${rgb}"></span>${name}</li>`).join("");
};
paint();
onThemeChange(paint);
```

## Another base style

`maplibreStyle({ url })` takes any style built on the OpenMapTiles layers. The default is `OPENFREEMAP`, the address of Positron on OpenFreeMap, which needs no key. Layers whose names it doesn't know keep their own colors.

## Height, frame and full width

Set the height with `--bb-tilemap-h`, and shorter ones for tablets and phones with `-md` and `-sm`. Without one, the map fills what it sits in. Add `.bb-tilemap--framed` for a border. For a map as wide as the page with tools on top, put it in a [stage](page:explainers/stage).

```html
<div class="bb-tilemap bb-tilemap--framed" id="map" style="--bb-tilemap-h: 32rem; --bb-tilemap-h-sm: 20rem"></div>
```

## Popups

Give a popup a bold name, then one or two short lines. `tipHTML()` writes that, or use `<b>` and `<p>`. The close button is a 32px target.

## Credits

The tiles are free to use, and their makers ask for a credit. Keep MapLibre's credit button, and name OpenFreeMap, OpenMapTiles and OpenStreetMap in the figure's source line.

## Accessibility

- Give the box `role="region"` and a label.
- `cooperativeGestures: true` lets the page scroll past the map. At the least, turn it on for touch: `cooperativeGestures: matchMedia("(pointer: coarse)").matches`.
- MapLibre handles the keyboard: arrows move the map, plus and minus zoom.
- Points in the map can't be reached with Tab. List the places beside it.

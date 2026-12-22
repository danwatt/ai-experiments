---
title: Points
summary: Dots, rings, diamonds and labels on a base map, placed by longitude and latitude, at the same size on any screen.
keywords: markers, dots, symbols, places, locations, bubble map, project, pin, pointLayer, sites, latitude, longitude
js: bluebonnet-map.js: pointLayer, pin, project
related: maps/base-map, maps/legends-and-panel, maps/leaflet, patterns/map-with-detail
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110"><path d="M70 6h40v28l30 8 20-2 6 30-6 10-22 12-8 14-14-3-10-18-12-1-8 7-24-28h8z" style="fill:var(--map-land);stroke:var(--map-boundary)"/><path d="M66 62l32-6 28-8 36-6M130 46l-10 30-8 22" style="fill:none;stroke:var(--map-road);stroke-width:2"/><g style="stroke:var(--surface);stroke-width:1.5"><circle cx="112" cy="58" r="5" style="fill:var(--chart-1)"/><circle cx="100" cy="66" r="5" style="fill:var(--chart-1)"/><circle cx="134" cy="44" r="5" style="fill:var(--chart-3)"/><path d="M144 62l5 5-5 5-5-5z" style="fill:var(--chart-2)"/></g><circle cx="122" cy="74" r="5" style="fill:var(--surface);stroke:var(--chart-1);stroke-width:2"/></svg>
```

```html demo
<div id="parks-map" style="max-width: 36rem"></div>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { basemap, pointLayer, project } from "./dist/1.2/bluebonnet-map.js";
import { tipHTML } from "./dist/1.2/bluebonnet-report.js";

const parks = [
  { id: "bibe", name: "Big Bend National Park", lon: -103.25, lat: 29.25 },
  { id: "gumo", name: "Guadalupe Mountains National Park", lon: -104.87, lat: 31.92 },
  { id: "bith", name: "Big Thicket National Preserve", lon: -94.35, lat: 30.46 },
  { id: "pais", name: "Padre Island National Seashore", lon: -97.3, lat: 27.42 },
].map((p) => { const [x, y] = project(texas.proj, p.lon, p.lat); return { ...p, x, y }; });

const map = basemap(document.getElementById("parks-map"), texas, {
  label: "Four National Park Service sites in Texas",
  interactive: false,                                  // counties stay plain; marks with an id still answer
  tip: (id) => tipHTML({ title: parks.find((p) => p.id === id).name }),
});
pointLayer(map.over, parks, { id: (p) => p.id, r: 6 });
```

`project(texas.proj, longitude, latitude)` returns `[x, y]` in map units. Longitude comes first, and west is negative. Once there is a map, `map.project(longitude, latitude)` does the same. `pointLayer()` draws a mark at each point's `x` and `y`, and replaces what was in the layer. With an `id`, a mark answers the map's `tip` and `onPick`.

## When to use

- For places: sites, stations, schools, plants.
- For counts by place, as sized circles. A shaded map of counts mostly shows which counties are big.

## When not to use

- For more than a few hundred points that overlap. Count them by county and use a [choropleth](page:maps/choropleth).
- When the reader needs to find a street. Use [MapLibre](page:maps/maplibre) or [Leaflet](page:maps/leaflet).
- For more than three colors of point. Any two points can end up side by side, and only the first three series colors stay apart in every pairing.

## Shapes, colors and a pick

`mark` is `dot`, `ring`, `diamond` or `square`. Use a shape for the second thing you tell apart, a ring for an estimate. `fill` colors the mark, or a ring's outline. To draw several kinds, give each its own `<g>` inside `map.under` or `map.over`.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title" id="sites-title">Six of the twelve survey sites are in the Hill Country</h3>
  <p class="bb-chart__note">Color is the region. Shape is how the report came in. Pick a site.</p>
  <div class="bb-mapgrid">
    <div>
      <div id="sites-map"></div>
      <div class="bb-maplegend">
        <div id="sites-regions"></div>
        <div class="bb-legend">
          <p class="bb-legend__title">Source</p>
          <ul class="bb-legend__items">
            <li class="bb-legend__item"><span class="bb-legend__swatch bb-legend__swatch--dot" style="--bb-swatch: var(--ink-muted)"></span>Volunteer</li>
            <li class="bb-legend__item"><span class="bb-legend__swatch bb-legend__swatch--diamond" style="--bb-swatch: var(--ink-muted)"></span>Park ranger</li>
            <li class="bb-legend__item"><span class="bb-legend__swatch bb-legend__swatch--ring"></span>Late, estimated</li>
            <li class="bb-legend__item"><span class="bb-legend__swatch bb-legend__swatch--square" style="--bb-swatch: var(--ink)"></span>Survey office</li>
          </ul>
        </div>
      </div>
    </div>
    <div class="bb-mapgrid__side"><div id="sites-detail"></div></div>
  </div>
  <p class="bb-chart__source">Made-up data. Base map: US Census Bureau, Natural Earth</p>
</figure>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { basemap, mapPanel, markerLegend, pin, pointLayer, project } from "./dist/1.2/bluebonnet-map.js";
import { factsHTML, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const color = { "Hill Country": "var(--chart-1)", "Brazos Valley": "var(--chart-2)", "North and Central": "var(--chart-3)" };
const source = { volunteer: "Volunteer report", ranger: "Park ranger survey", late: "Late report, estimated" };
const sites = [
  ["llano", "Llano River crossing", "Hill Country", -98.675, 30.751, "volunteer"],
  ["inks", "Inks Lake State Park", "Hill Country", -98.369, 30.737, "ranger"],
  ["wotb", "Washington-on-the-Brazos", "Brazos Valley", -96.156, 30.325, "ranger"],
  ["fbg", "Fredericksburg, US 290", "Hill Country", -98.872, 30.275, "volunteer"],
  ["blanco", "Blanco State Park", "Hill Country", -98.42, 30.092, "ranger"],
  ["bryan", "Bryan, FM 158", "Brazos Valley", -96.33, 30.69, "late"],
  ["ennis", "Ennis trails", "North and Central", -96.625, 32.329, "volunteer"],
  ["boerne", "Boerne, FM 474", "Hill Country", -98.73, 29.8, "late"],
  ["wimberley", "Wimberley, RR 12", "Hill Country", -98.098, 29.997, "volunteer"],
  ["georgetown", "Georgetown, SH 29", "North and Central", -97.7, 30.64, "volunteer"],
  ["wildflower", "Wildflower Center", "North and Central", -97.873, 30.186, "ranger"],
  ["corsicana", "Corsicana, SH 31", "North and Central", -96.469, 32.095, "late"],
].map(([id, name, region, lon, lat, from]) => { const [x, y] = project(texas.proj, lon, lat); return { id, name, region, from, x, y }; });
const byId = Object.fromEntries(sites.map((s) => [s.id, s]));
let picked = null;

const map = basemap(document.getElementById("sites-map"), texas, {
  labelledby: "sites-title", interactive: false, cities: { label: 1, dots: 1 },
  tip: (id) => (byId[id] ? tipHTML({ title: byId[id].name, lines: [byId[id].region, source[byId[id].from]] }) : tipHTML({ title: "Survey office", lines: ["Texas Capitol, Austin"] })),
  onPick: (id) => pick(id === picked ? null : id),
});

const layer = (parent) => parent.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "g"));
const common = { id: (s) => s.id, fill: (s) => color[s.region], r: 5 };
pointLayer(layer(map.under), sites.filter((s) => s.from === "volunteer"), { ...common, label: (s) => (s.id === "ennis" ? "Ennis" : ""), labelLeft: true });
pointLayer(layer(map.under), sites.filter((s) => s.from === "ranger"), { ...common, mark: "diamond", r: 4 });
pointLayer(layer(map.under), sites.filter((s) => s.from === "late"), { ...common, mark: "ring" });

// One mark of your own: pin() keeps it the same size.
map.over.insertAdjacentHTML("beforeend", pin(...map.project(-97.7404, 30.2747),
  '<rect x="-4.5" y="-4.5" width="9" height="9" style="fill: var(--ink); stroke: var(--surface); stroke-width: 1.5px"/>', 'data-id="office"'));
const halo = layer(map.over);

markerLegend(document.getElementById("sites-regions"), { title: "Region", items: Object.entries(color).map(([label, c]) => ({ label, color: c })) });
const panel = mapPanel(document.getElementById("sites-detail"), { desktopClose: true, onClose: () => pick(null) });
function pick(id) {
  picked = id;
  const s = byId[id];
  pointLayer(halo, s ? [s] : [], { mark: () => '<circle r="9" style="fill: none; stroke: var(--ink); stroke-width: 2px; pointer-events: none"/>' });
  if (s) panel.set(`<h4 class="bb-mapgrid__title">${s.name}</h4>` + factsHTML([["Region", s.region], ["Source", source[s.from]]]), id);
  else if (id === "office") panel.set('<h4 class="bb-mapgrid__title">Survey office</h4><p>Texas Capitol, Austin. Every report is checked here.</p>', id);
  else panel.set(`<h4 class="bb-mapgrid__title">${sites.length} survey sites</h4><p>Pick a site for its details.</p>`);
}
pick(null);
```

- `map.under` sits below the city names and suits many small dots. `map.over` sits above them and suits a few marks to click.
- Without `fill`, marks take `chart-1` with a thin ring of page color. A `className` of your own wins over that.
- `label` writes text beside the mark, and `labelLeft` puts it on the left. Label only a few.
- `mark` can be a function that returns SVG, drawn in screen pixels around 0,0.

## Sized circles

Make the area follow the value: the radius goes by the square root. Draw the largest first so small circles stay on top. The [legend](page:maps/legends-and-panel) takes the same radius function.

```html demo
<div id="sized-map" style="max-width: 36rem"></div>
<div id="sized-legend" style="margin-top: var(--space-3)"></div>
<p class="bb-chart__source">US Census Bureau, 2020 Census</p>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { basemap, markerLegend, pointLayer } from "./dist/1.2/bluebonnet-map.js";
import { fmt, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const counties = [[48201, 4731145], [48113, 2613539], [48439, 2110640], [48029, 2009324], [48453, 1290188],
  [48085, 1064465], [48121, 906422], [48215, 870781], [48141, 865657], [48157, 822779],
].map(([fips, people]) => ({ ...texas.counties[fips], id: String(fips), people }));   // each county's middle is its x, y
const r = (people) => Math.sqrt(people) / 90;

const map = basemap(document.getElementById("sized-map"), texas, {
  label: "The ten largest Texas counties by population, 2020",
  interactive: false, cities: { label: 1, dots: 1 },
  tip: (id) => { const c = counties.find((d) => d.id === id); return tipHTML({ title: `${c.name} County`, value: fmt.num(c.people), sub: "people, 2020" }); },
});
pointLayer(map.under, counties, { id: (c) => c.id, r: (c) => r(c.people), fill: "color-mix(in srgb, var(--chart-1) 65%, transparent)" });
markerLegend(document.getElementById("sized-legend"), { title: "People, 2020", sizes: { values: [500000, 2000000, 4500000], r, format: fmt.compact } });
```

## Marks that keep their size

Everything `pointLayer()` draws goes through `pin()`, so a 5px dot is 5px on a phone, on a desktop, and when the reader [zooms in](page:maps/base-map#zoom-and-pan). Call `pin(x, y, svg, attributes)` yourself for a mark or a label of your own. A circle you draw straight in map units shrinks on a phone and grows with the zoom.

## Accessibility

- Points aren't tab stops. List the places in a [table](page:components/table-from-rows) or a [search field](page:components/search) that sets the same pick.
- Tell kinds apart by shape as well as color, and give each kind a legend entry.
- `title` adds a browser tooltip to a mark. Use it on a map with no `tip`.
- A small dot is hard to tap, so the list matters on a phone too.

---
title: Maps
summary: The United States, Texas, Tarrant County and Dallas–Fort Worth in SVG, and street maps in the same quiet colors.
---

Every map gets a simple base layer: highways, water and city names. Readers find their place by them before they read a color. Bluebonnet's base maps come with one, and so do the street maps. If you draw your own SVG, add the roads and cities yourself.

The base layer stays quiet so the data reads first. Five color tokens draw it: `map-land`, `map-water`, `map-road`, `map-boundary` and `map-label`. They change with the theme and the palette.

| What readers need | Use | Loads |
| --- | --- | --- |
| States, counties or districts, shaded or with points | [Base map](page:maps/base-map) and [choropleth](page:maps/choropleth) | One 60 to 150 KB file, no library |
| Every state or county at the same size | [Tile grid](page:maps/tile-grid) of squares or hexes | One file of 1 to 14 KB, no library |
| House seats or electoral votes | [Seats and votes](page:maps/seats-and-votes), a hexagon for each | One file, no library |
| Amounts, with the place as a guide | [Sized areas](page:maps/sized-areas): a circle or square per area | A base map, no library |
| Streets, with the base in Bluebonnet's colors | [MapLibre](page:maps/maplibre) | A library and vector tiles, from the network |
| Streets, with outlines and many points | [Leaflet](page:maps/leaflet) | A smaller library and gray image tiles, from the network |

A map is for showing where. When the ranking is the finding, put [bars](page:components/bars) or a [table](page:components/table-from-rows) first and the map beside them.

```html demo nocode plain
<ul class="bb-legend__items" id="map-tokens" style="display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-5)">
  <li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch: var(--map-land)"></span><code>map-land</code></li>
  <li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch: var(--map-water)"></span><code>map-water</code></li>
  <li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch: var(--map-road)"></span><code>map-road</code></li>
  <li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch: var(--map-boundary)"></span><code>map-boundary</code></li>
  <li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch: var(--map-label)"></span><code>map-label</code></li>
</ul>
```

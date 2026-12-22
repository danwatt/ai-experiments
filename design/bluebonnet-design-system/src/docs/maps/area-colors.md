---
title: Colors for neighboring areas
nav: Area colors
summary: Gives each district or council its own color so that no two that touch look alike, in either theme.
keywords: categorical map, districts, four color, neighbors, adjacent, coloring, colorblind, area_colors.py, school districts, regions
related: maps/base-map, charts/choosing-colors, foundations/color, maps/leaflet
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" style="stroke:var(--surface);stroke-width:2"><path d="M50 10h50l8 30-26 18H50z" style="fill:var(--chart-1)"/><path d="M100 10h62v36l-30 8-24-14z" style="fill:var(--chart-8)"/><path d="M50 58h32l12 42H50z" style="fill:var(--chart-3)"/><path d="M82 58l26-18 24 14-4 46H94z" style="fill:var(--chart-10)"/><path d="M132 54l30-8v54h-34z" style="fill:var(--chart-5)"/></svg>
```

```html demo
<div id="isd-map" style="max-width: 36rem"></div>
<div class="bb-legend" style="max-width: 36rem; margin-top: var(--space-4)"><ul class="bb-legend__items" id="isd-key" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr))"></ul></div>
```
```js run
import tarrant from "./dist/1.2/maps/tarrant.js";
import { basemap } from "./dist/1.2/bluebonnet-map.js";
import { tipHTML } from "./dist/1.2/bluebonnet-report.js";

// From: python3 maps/area_colors.py dist/1.2/maps/tarrant.js --search
const slot = { 4807780: 2, 4808700: 5, 4809200: 8, 4810230: 12, 4812180: 10, 4813020: 14, 4813170: 2, 4815910: 4, 4817700: 4, 4818810: 5, 4819700: 1,
  4820960: 3, 4821660: 1, 4824060: 6, 4825260: 13, 4825500: 16, 4826490: 3, 4827300: 15, 4828920: 11, 4833180: 7, 4845540: 9 };
const color = (id) => `var(--chart-${slot[id]})`;

const map = basemap(document.getElementById("isd-map"), tarrant, {
  label: "School districts in Tarrant County, each in its own color",
  tip: (id) => tipHTML({ title: tarrant.areas[id].name }),
});
map.fill((id) => `color-mix(in srgb, ${color(id)} 60%, var(--map-land))`);

document.getElementById("isd-key").innerHTML = Object.entries(tarrant.areas).sort((a, b) => a[1].name.localeCompare(b[1].name))
  .map(([id, a]) => `<li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch: color-mix(in srgb, ${color(id)} 60%, var(--map-land))"></span>${a.name}</li>`).join("");
```

## When to use

- When the map says which area is which: school districts, council seats, service areas.
- For outlines of areas on a [street map](page:maps/leaflet), where each needs its own color.

## When not to use

- For a value. Use a [choropleth](page:maps/choropleth).
- When one area matters. Fill that one and leave the rest plain.
- For points or a scatterplot. Any two points can end up side by side, so only the first three series colors are safe there.
- For the two parties. Those have [colors of their own](page:patterns/party-results).

## How it works

Sixteen series colors can't all be told apart. Of the 120 pairs, 30 look alike in the light theme and 54 in the dark one. On a map only neighbors have to differ, so the trick is in who gets which color.

`maps/area_colors.py` finds which areas touch, then looks for an assignment where every touching pair passes the same checks as neighbors in a chart: a color difference (OKLab ΔE) of at least 15, and at least 8 as seen with the two common kinds of color blindness, in both themes. With more areas than colors, a color comes back only where the two areas don't touch, and each is used about equally often. The 21 districts above have 40 touching pairs, and all 40 pass.

`chart-13` to `chart-16` exist for these maps. Don't use them in charts.

## Find an assignment

```sh
python3 maps/area_colors.py dist/1.2/maps/tarrant.js                              # which areas touch
python3 maps/area_colors.py dist/1.2/maps/tarrant.js --search                     # find colors for them
python3 maps/area_colors.py dist/1.2/maps/tarrant.js --search --pin 4819700=1     # and keep Fort Worth on chart-1
python3 maps/area_colors.py districts.geojson --id GEOID --check assign.json      # check colors you have
```

It prints the weakest pairs, whether they pass, and the assignment as JSON, ready to paste. It needs plain Python 3 and nothing else.

| Option | What it does |
| --- | --- |
| `--search` | Look for an assignment. |
| `--check` | Check one: a `.json` file, or the JSON itself. Exits with 1 when a pair fails. |
| `--pin ID=SLOT` | Keep an area on a color. Repeat it for more. Pin a color the reader already knows from another page. |
| `--slots 12` | Use only the first twelve colors. Fewer colors are easier to name but harder to place. With eight, the 21 districts above fail. |
| `--id GEOID` | The property that holds the id in a GeoJSON file. |
| `--tol` | How close two borders must run to count as touching. 130 meters, or 1.5 units in a Bluebonnet map file, unless you say. |

It reads a GeoJSON file or `{id: geometry}` in longitude and latitude, or a Bluebonnet map file. From another script, import `load_areas()`, `touching()`, `check()` and `search()`.

## Rules

- Keep the assignment in the page or the build script. Color follows the area: a filter that hides one doesn't recolor the rest.
- Use the colors as outlines or as light fills. A tint is weaker than the full color the script checked, so keep it at 60% or stronger and leave the borders on.
- Run it again when the borders change, or when `tokens.json` gets new series colors.
- The script checks Bluebonnet's own palette. Other [palettes](page:foundations/palettes) have other series colors, so look at the map in the ones you offer.

## Accessibility

- Never leave the color to name the area. Put the name in every tip and table, and keep a key.
- `chart-4`, `chart-8`, `chart-10` and `chart-11` are under 3:1 on light grounds. Give areas in those colors a border or a label.

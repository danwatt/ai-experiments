---
title: Tile grid map
nav: Tile grid
summary: Gives every state or county the same size square or hexagon, so a small place reads as easily as a big one.
keywords: hex map, hexagon map, square map, tile map, tilegram, statebins, cartogram, equal area, choropleth alternative, states, United States, US map
classes: bb-map
js: bluebonnet-map.js: tileBase, tileLines
related: maps/choropleth, maps/legends-and-panel, charts/choosing-colors, components/bars, components/table-from-rows
since: 1.2.42
track: tileBase, tileLines, bb-map--tiles
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110"><g style="fill:var(--chart-seq-2)"><path d="M58 12l14 8v16l-14 8-14-8V20zM88 12l14 8v16l-14 8-14-8V20zM163 38l14 8v16l-14 8-14-8V46z"/></g><g style="fill:var(--chart-seq-4)"><path d="M118 12l14 8v16l-14 8-14-8V20zM73 38l14 8v16l-14 8-14-8V46zM133 38l14 8v16l-14 8-14-8V46z"/></g><g style="fill:var(--chart-seq-6)"><path d="M148 12l14 8v16l-14 8-14-8V20zM103 38l14 8v16l-14 8-14-8V46zM118 64l14 8v16l-14 8-14-8V72z"/></g></svg>
```

```html demo plain
<figure class="bb-chart">
  <h2 class="bb-chart__title" id="grew-title">Utah, Idaho and Texas grew fastest in the 2010s</h2>
  <p class="bb-chart__note">Change in resident population, 2010 to 2020, percent. Pick a state.</p>
  <div class="bb-seg" role="group" aria-label="Tile shape" id="grew-shape"><button data-value="hexes" aria-pressed="true">Hexes</button><button data-value="squares" aria-pressed="false">Squares</button></div>
  <div class="bb-mapgrid">
    <div id="grew-map"></div>
    <div class="bb-mapgrid__side"><div id="grew-legend"></div><div id="grew-detail"></div></div>
  </div>
  <p class="bb-chart__source">Source: US Census Bureau, <a href="https://www.census.gov/data/tables/time-series/dec/popchange-data-text.html">historical population change data</a></p>
</figure>
```
```js run
import * as us from "./dist/1.2/maps/tiles/us.js";
import { choropleth, continuous } from "./dist/1.2/bluebonnet-map.js";
import { factsHTML, fmt, segmented, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const grew = { AL: 5.1, AK: 3.3, AZ: 11.9, AR: 3.3, CA: 6.1, CO: 14.8, CT: 0.9, DE: 10.2, DC: 14.6, FL: 14.6, GA: 10.6, HI: 7, ID: 17.3, IL: -0.1, IN: 4.7, IA: 4.7, KS: 3,
  KY: 3.8, LA: 2.7, ME: 2.6, MD: 7, MA: 7.4, MI: 2, MN: 7.6, MS: -0.2, MO: 2.8, MT: 9.6, NE: 7.4, NV: 15, NH: 4.6, NJ: 5.7, NM: 2.8, NY: 4.2, NC: 9.5, ND: 15.8,
  OH: 2.3, OK: 5.5, OR: 10.6, PA: 2.4, RI: 4.3, SC: 10.7, SD: 8.9, TN: 8.9, TX: 15.9, UT: 18.4, VT: 2.8, VA: 7.9, WA: 14.6, WV: -3.2, WI: 3.6, WY: 2.3 };
const pct = (v) => (v === 0 ? "0%" : `${fmt.change(v, { digits: 1 })}%`);
const name = (id) => us.hexes.tiles[id][0];
let selected = null;

function draw(shape) {
  const map = choropleth(document.getElementById("grew-map"), us[shape], {
    labelledby: "grew-title",
    value: grew,
    scale: continuous([-20, 20], { scheme: "diverging" }),
    labels: (id) => [id, fmt.change(Math.round(grew[id]) || 0, { digits: 0, zero: "0" })],     // the second line hides on a phone
    legend: { el: document.getElementById("grew-legend"), title: "Change, percent", ticks: [-20, -10, 0, 10, 20], format: (v) => fmt.change(v, { digits: 0 }), noData: false },
    tip: (id) => tipHTML({ title: name(id), value: pct(grew[id]) }),
    panel: {
      el: document.getElementById("grew-detail"),
      html: (id) => (id ? `<h3 class="bb-mapgrid__title">${name(id)}</h3>${factsHTML([["Change, 2010 to 2020", pct(grew[id])]])}`
        : `<h3 class="bb-mapgrid__title">United States</h3>${factsHTML([["Change, 2010 to 2020", "+7.4%"]])}`),
    },
    selected,
    onSelect: (id) => { selected = id; map.update({ selected: id }); },
  });
}
segmented(document.getElementById("grew-shape"), { onChange: draw });
draw("hexes");
```

A layout goes where a base map would, so [`choropleth()`](page:maps/choropleth) and [`basemap()`](page:maps/base-map) take one with the same scale, legend, tip, panel and pick.

## When to use

- When every state counts the same: laws, governors, ranks, rates. On a true map Rhode Island nearly vanishes and Montana shouts.
- When each place needs its name or its number written on it.
- On a phone, where the Northeast on a true map is too small to tap.

## When not to use

- When distance, borders or terrain matter: storms, rivers, highways, what crosses a state line. Tiles move places. Use a [true map](page:maps/choropleth).
- When size is the story. One tile per state hides that California has 68 times Wyoming's people. Use a [sized map](page:maps/sized-areas), or [seats and votes](page:maps/seats-and-votes) for elections.
- When readers must find a county they know only by its spot on the map. Add a [search field](page:components/search).

## Squares or hexes

| | Squares | Hexes |
| --- | --- | --- |
| Neighbors a tile can touch | 4 | 6 |
| True state borders kept, of 107 | 57 | 90 |
| Room for words | More | Less at the corners |
| Best for | Two lines of text, small charts in tiles | Patterns that cross borders |

The squares follow the arrangement NPR made familiar. If you have no reason to choose, take hexes for a pattern and squares for words.

## Counties of one state

There is a file for each state in `maps/tiles/`, named by postal code and keyed by county FIPS code. Load only the one you need. The largest cities are marked, because the county tiles have no roads to find your place by.

```html demo
<div style="display: flex; flex-wrap: wrap; gap: var(--space-3); align-items: end; margin-bottom: var(--space-4)">
  <div class="bb-control"><label class="bb-control__label" for="st-pick">State</label><select class="bb-field__control bb-select bb-field__control--inline" id="st-pick"></select></div>
  <div class="bb-seg" role="group" aria-label="Tile shape" id="st-shape"><button data-value="hexes" aria-pressed="true">Hexes</button><button data-value="squares" aria-pressed="false">Squares</button></div>
</div>
<div id="st-map" style="max-width: 34rem"></div>
```
```js run
import { squares } from "./dist/1.2/maps/tiles/us.js";
import { basemap } from "./dist/1.2/bluebonnet-map.js";
import { segmented, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const pick = document.getElementById("st-pick");
let shape = "hexes";
pick.innerHTML = Object.entries(squares.tiles).filter(([id]) => id !== "DC").sort((a, b) => a[1][0].localeCompare(b[1][0]))
  .map(([id, [name]]) => `<option value="${id.toLowerCase()}"${id === "TX" ? " selected" : ""}>${name}</option>`).join("");

const files = new URL("./dist/1.2/maps/tiles/", import.meta.url);
async function draw() {
  const state = pick.value, layout = (await import(new URL(`${state}.js`, files)))[shape];
  if (state !== pick.value) return;   // a newer pick is loading
  basemap(document.getElementById("st-map"), layout, { tip: (fips) => tipHTML({ title: layout.tiles[fips][0] }) });
}
pick.addEventListener("change", draw);
segmented(document.getElementById("st-shape"), { onChange: (v) => { shape = v; draw(); } });
draw();
```

Shaded, it works like any other choropleth:

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title" id="cap-title">More than half of Texas counties are over 200 miles from the Capitol</h3>
  <p class="bb-chart__note">Straight-line miles from the Capitol in Austin to the middle of each county. Each hexagon is a county, near its true place.</p>
  <div class="bb-mapgrid">
    <div id="cap-map"></div>
    <div class="bb-mapgrid__side"><div id="cap-legend"></div></div>
  </div>
  <p class="bb-chart__source">Counties: US Census Bureau. Cities: Natural Earth</p>
</figure>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { hexes } from "./dist/1.2/maps/tiles/tx.js";
import { bins, choropleth, project } from "./dist/1.2/bluebonnet-map.js";
import { fmt, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const [x, y] = project(texas.proj, -97.7404, 30.2747);
const miles = (fips) => Math.hypot(texas.counties[fips].x - x, texas.counties[fips].y - y) * 3958.8 / texas.proj.k;

choropleth(document.getElementById("cap-map"), hexes, {
  labelledby: "cap-title",
  value: miles,
  scale: bins([], { breaks: [100, 200, 300, 400] }),
  legend: { el: document.getElementById("cap-legend"), title: "Miles from the Capitol", noData: false },
  tip: (fips) => tipHTML({ title: `${hexes.tiles[fips][0]} County`, value: `${fmt.num(miles(fips))} miles` }),
});
```

- Tiles land near their true place, not on it. Say in the note that each tile is a county.
- States with even counties, such as Iowa, keep their look best. Virginia, with 38 small cities among its counties, Nevada and Alaska drift the most.
- Connecticut's tiles are its nine planning regions, which the Census Bureau has used in place of counties since 2022. Older data uses the eight counties and won't match.

## Words on tiles

`labels` is a function of the id. Return a string, or two for a second line. The words turn black or white to suit the tile's color, and are written again each time the map is filled, so they can hold a value. The US layouts write postal codes unless you pass `labels: false`. The second line hides while tiles are under 34px wide, as on a phone, so keep the number in the tip or the panel too.

## A line in each tile

`tileLines()` draws a small line chart in every tile, for the shape of a trend across the country. Squares have the most room.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title" id="century-title">Most states kept growing for a century. West Virginia peaked in 1950</h3>
  <p class="bb-chart__note">Resident population by decade, 1910 to 2020. Each state has its own scale, so compare shapes and not heights.</p>
  <div id="century-map"></div>
  <p class="bb-chart__source">Source: US Census Bureau, <a href="https://www.census.gov/data/tables/time-series/dec/popchange-data-text.html">historical population change data</a></p>
</figure>
```
```js run
import { squares } from "./dist/1.2/maps/tiles/us.js";
import { basemap, tileLines } from "./dist/1.2/bluebonnet-map.js";
import { fmt, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const { years, people } = await (await fetch(new URL("./src/docs/data/state-population.json", import.meta.url))).json();   // { TX: [1910, …, 2020] }
const peak = (id) => people[id].indexOf(Math.max(...people[id]));
const map = basemap(document.getElementById("century-map"), squares, {
  labelledby: "century-title",
  tip: (id) => tipHTML({ title: squares.tiles[id][0], value: `${fmt.num(people[id].at(-1))} in 2020`, lines: [`Peak: ${years[peak(id)]}`] }),
});
tileLines(map, people, { shared: false, color: (id) => (years[peak(id)] < 2020 ? "var(--chart-focus)" : "var(--chart-1)") });
```

- By default the tiles share one scale, so heights compare. A few big states then flatten the rest. `shared: false` gives each its own scale. Say which in the note.
- `area: true` fills under the line. Set `min: 0` with it.
- `at` marks one point on every line, for a map with a [slider](page:components/slider). `ref` draws a level across each tile, such as the national average.
- Leave the tiles unshaded. A line on top of a fill is two charts in one small box.

## Add or move a tile

A layout is plain data: a name, a column and a row for each id. Spread it to add a territory or an offshore region.

```html demo
<div id="gulf-map" style="max-width: 34rem"></div>
```
```js run
import { squares } from "./dist/1.2/maps/tiles/us.js";
import { basemap } from "./dist/1.2/bluebonnet-map.js";
import { tipHTML } from "./dist/1.2/bluebonnet-report.js";

const layout = { ...squares, tiles: { ...squares.tiles, PR: ["Puerto Rico", 11, 7], GOM: ["Federal offshore Gulf", 6, 7] } };
const map = basemap(document.getElementById("gulf-map"), layout, {
  label: "The states, Puerto Rico and federal waters in the Gulf",
  labels: (id) => (id === "GOM" ? "Gulf" : id),
  tip: (id) => tipHTML({ title: layout.tiles[id][0] }),
});
map.fill({ PR: "var(--chart-1)", GOM: "var(--chart-1)" });
```

`tileBase(layout)` gives the middle of each tile in map units, for marks of your own in `map.over`. Tiles have no projection, so `map.project()` doesn't work on them.

Census files name states by number. `fips` in `us.js` turns one into a postal code: `fips["48"]` is `"TX"`.

## Accessibility

- The map reads to a screen reader as one image. Put the values in a table or a panel too.
- Tiles aren't tab stops. Pair the map with a [select](page:components/select), a [search field](page:components/search) or a table that sets the same pick.
- Color is never the only sign of a value: write it on the tile, in the tip, or both.

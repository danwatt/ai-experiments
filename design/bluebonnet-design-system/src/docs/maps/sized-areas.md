---
title: Sized map
nav: Sized areas
summary: Redraws a map with a circle or square for each state or county, sized by people, dollars or any other amount.
keywords: bubble map, cartogram, dorling, demers, proportional symbol, population map, circles, squares, choropleth alternative, weighted
js: bluebonnet-map.js: sizedBase
related: maps/choropleth, maps/tile-grid, maps/seats-and-votes, maps/legends-and-panel, maps/points
since: 1.2.43
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110"><g style="fill:var(--chart-seq-5)"><circle cx="128" cy="72" r="20"/><circle cx="116" cy="28" r="14"/></g><g style="fill:var(--chart-seq-3)"><circle cx="92" cy="64" r="13"/><circle cx="89" cy="38" r="9"/><circle cx="142" cy="36" r="10"/><circle cx="104" cy="90" r="8"/></g><g style="fill:var(--chart-seq-2)"><circle cx="66" cy="52" r="7"/><circle cx="72" cy="24" r="6"/><circle cx="52" cy="64" r="5"/><circle cx="160" cy="58" r="8"/></g></svg>
```

```html demo plain
<figure class="bb-chart">
  <h2 class="bb-chart__title" id="half-title">Half of Texans live in seven counties</h2>
  <p class="bb-chart__note">Each shape is a county. Size is people in July 2024. Color is the change since April 2020.</p>
  <div class="bb-seg" role="group" aria-label="Shape" id="half-shape"><button data-value="circle" aria-pressed="true">Circles</button><button data-value="square" aria-pressed="false">Squares</button></div>
  <div class="bb-mapgrid">
    <div id="half-map"></div>
    <div class="bb-mapgrid__side"><div id="half-legend"></div><div id="half-size" style="margin-top: var(--space-4)"></div></div>
  </div>
  <p class="bb-chart__source">Source: US Census Bureau, <a href="https://www.census.gov/data/tables/time-series/demo/popest/2020s-counties-total.html">county population estimates, vintage 2024</a></p>
</figure>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { choropleth, continuous, markerLegend, sizedBase } from "./dist/1.2/bluebonnet-map.js";
import { fmt, segmented, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const people = await (await fetch(new URL("./src/docs/data/texas-counties.json", import.meta.url))).json();   // { fips: [2020, 2024] }
const growth = (fips) => (people[fips][1] / people[fips][0] - 1) * 100;
const name = (fips) => texas.counties[fips].name;

function draw(shape) {
  const sized = sizedBase(texas, (fips) => people[fips][1], { shape });
  const { map } = choropleth(document.getElementById("half-map"), sized, {
    labelledby: "half-title",
    value: growth,
    scale: continuous([-20, 20], { scheme: "diverging" }),
    labels: name,                                                    // only the shapes with room are named
    legend: { el: document.getElementById("half-legend"), title: "Change, percent", ticks: [-20, 0, 20], format: (v) => fmt.change(v, { digits: 0, zero: "0" }), noData: false },
    tip: (fips) => tipHTML({ title: `${name(fips)} County`, value: `${fmt.num(people[fips][1])} people`, lines: [`${fmt.change(growth(fips))}% since 2020`] }),
  });
  const size = document.getElementById("half-size");
  size.hidden = shape === "square";
  markerLegend(size, { title: "People", sizes: { values: [5e6, 1e6, 1e5], r: (v) => sized.radius(v) / map.scale(), format: fmt.compact } });
}
segmented(document.getElementById("half-shape"), { onChange: draw });
draw("circle");
```

`sizedBase(base, values, options)` returns base map data, so it goes into [`choropleth()`](page:maps/choropleth) or [`basemap()`](page:maps/base-map) like any other map. One value sets the size and a second can set the color.

## When to use

- When the amount matters and the place helps: people, votes, dollars, barrels.
- When a shaded map would mislead because the largest areas hold the fewest people.

## When not to use

- For a rate alone. Size has nothing to say, so use a [choropleth](page:maps/choropleth) or a [tile grid](page:maps/tile-grid).
- When readers must compare amounts closely. People misjudge areas, and circles most of all. Use [bars](page:components/bars).
- For points at exact places, such as plants or schools. These shapes move to make room. Use [points](page:maps/points).

## The United States

Any base map or tile layout works. Start from the true map for a natural arrangement.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title" id="big-title">Growth in the 2010s was in the South and the West</h3>
  <p class="bb-chart__note">Each square is a state. Size is people in 2020. Color is the change since 2010, percent.</p>
  <div class="bb-mapgrid">
    <div id="big-map"></div>
    <div class="bb-mapgrid__side"><div id="big-legend"></div></div>
  </div>
  <p class="bb-chart__source">Source: US Census Bureau, <a href="https://www.census.gov/data/tables/time-series/dec/popchange-data-text.html">historical population change data</a></p>
</figure>
```
```js run
import us from "./dist/1.2/maps/us.js";
import { bins, choropleth, sizedBase } from "./dist/1.2/bluebonnet-map.js";
import { fmt, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const { people } = await (await fetch(new URL("./src/docs/data/state-population.json", import.meta.url))).json();   // { TX: [1910, …, 2020] }
const now = (id) => people[id].at(-1), growth = (id) => (now(id) / people[id].at(-2) - 1) * 100;

choropleth(document.getElementById("big-map"), sizedBase(us, now, { shape: "square", fill: 0.4 }), {
  labelledby: "big-title",
  value: growth,
  scale: bins([], { breaks: [0, 5, 10, 15] }),
  labels: (id) => [id, fmt.compact(now(id))],
  legend: { el: document.getElementById("big-legend"), title: "Change, percent", noData: false },
  tip: (id) => tipHTML({ title: us.areas[id].name, value: `${fmt.num(now(id))} people`, lines: [`${fmt.change(growth(id))}% since 2010`] }),
});
```

## How it places them

Each shape starts at the middle of its area. Shapes that overlap push apart, the smaller one moving more, while a pull that fades draws each back to its place. The same values always give the same map. A few hundred areas take a moment; for thousands, work the positions out ahead of time.

- The area of the shape follows the value, not its width. A county with four times the people is twice as wide.
- `fill` sets how much of the map's box the shapes cover. More makes bigger shapes that sit farther from home.
- An area with no value, or zero, is left out. Say how many in the note.
- There are no roads or cities, so name the large shapes with `labels`. A name hides where it doesn't fit.
- `radius(value)` gives a shape's size in map units, for [`markerLegend()`](page:maps/legends-and-panel).

## Accessibility

- Give each shape a tip with its number, and put the numbers in a table too. The map reads to a screen reader as one image.
- Say in the note what size means and what color means.

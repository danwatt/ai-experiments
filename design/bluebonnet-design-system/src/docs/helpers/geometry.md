---
title: Geometry
summary: Find the middle and the size of an outline, test whether a point is inside, and scatter dots that stay put.
keywords: polygon, point in polygon, centroid, area, random, seed, seeded random, dot density, jitter, scatter, shapes, mulberry32
js: bluebonnet-report.js: rng, insideRings, ringArea, ringCentroid
related: maps/base-map, maps/points, explainers/canvas, charts/hand-drawn
---

Four small functions for maps and drawings you make yourself. Together they make a dot map: each dot below stands for 20,000 people, dropped at random inside its county.

```html demo
<div id="dots"></div>
<p class="bb-chart__note">One dot is 20,000 people, July 2024. Dots are placed at random within each county.</p>
```
```js run
import dfw from "./dist/1.2/maps/dfw.js";
import { basemap } from "./dist/1.2/bluebonnet-map.js";
import { rng, insideRings } from "./dist/1.2/bluebonnet-report.js";

const people = { 48113: 2664023, 48439: 2230026, 48085: 1254211, 48121: 1046225 };
const map = basemap(document.getElementById("dots"), dfw, { label: "People in Dallas, Tarrant, Collin and Denton counties" });

// "M619,283L653,283…Z" to [[619, 283], [653, 283], …]
const ring = (d) => d.match(/-?[\d.]+,-?[\d.]+/g).map((p) => p.split(",").map(Number));

let dots = "";
for (const [fips, n] of Object.entries(people)) {
  const outline = ring(dfw.counties[fips].d), random = rng(+fips);
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  for (let left = Math.round(n / 20000); left > 0;) {
    const x = x0 + random() * w, y = y0 + random() * h;
    if (insideRings([outline], x, y)) { dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`; left--; }
  }
}
map.under.innerHTML = `<g fill="var(--chart-1)" fill-opacity=".7">${dots}</g>`;
```

## Outlines

A ring is one closed outline. It is a list of `[x, y]` points, or one flat list of numbers, `[x0, y0, x1, y1, …]`, which takes less room in a file. The functions take both. The last point doesn't have to repeat the first.

An area is a list of rings: one for most counties, more for a place with islands, and a ring inside another for a hole.

```html demo nocode plain
<div class="bb-table-wrap" id="calls"></div>
```
```js run hidden
import { rng, insideRings, ringArea, ringCentroid, tableHTML, esc, fmt } from "./dist/1.2/bluebonnet-report.js";
const square = [[0, 0], [10, 0], [10, 10], [0, 10]], hole = [[4, 4], [6, 4], [6, 6], [4, 6]], r = rng(7);
const list = [
  ["ringArea(square)", ringArea(square), "Square units. The sign says which way the outline runs, so take <code>Math.abs()</code>."],
  ["ringCentroid(square)", `[${ringCentroid(square).join(", ")}]`, "The center of its area, for a label or a pin."],
  ["insideRings([square], 5, 5)", insideRings([square], 5, 5), "Is the point inside?"],
  ["insideRings([square, hole], 5, 5)", insideRings([square, hole], 5, 5), "A hole is outside."],
  ["const random = rng(7); random()", fmt.num(r(), { digits: 4 }), "The first number for seed 7, every time."],
  ["random()", fmt.num(r(), { digits: 4 }), "The next one."],
];
const text = (html) => ({ html, cls: "bb-txt" });
document.getElementById("calls").innerHTML = tableHTML(["Call", text("Result"), text("What it is")],
  list.map(([c, v, t]) => [`<code>${esc(c)}</code>`, text(`<b>${esc(v)}</b>`), text(t)]), { className: "bb-table--compact" });
```

Here `square` is `[[0, 0], [10, 0], [10, 10], [0, 10]]`, and `hole` is a smaller square around its middle.

- **For a place with several rings**, add up `Math.abs(ringArea(ring))` for its size, and put the label at the center of the largest ring.
- **In a bent shape** the center can fall outside. Check it with `insideRings()`, or place that label by hand.
- **Longitude and latitude** give a wrong area, since a degree isn't the same length everywhere. Project the points first, or use the outlines in the [base maps](page:maps/base-map), which are projected already.

## Random numbers that repeat

`Math.random()` gives new numbers on every draw, so scattered dots jump when the theme or the width changes. `rng(seed)` gives the same list for the same whole number. Use the thing's own id as the seed, such as a county's code, so its dots stay put when others come and go.

Make a new `rng()` at the start of each draw. The function it returns moves on with every call.

## Other shapes and scales

- `niceTicks()` picks round numbers for an axis. It is with [hand-drawn charts](page:charts/hand-drawn).
- `bounds()` and `fitView()` fit an outline to a [canvas](page:explainers/canvas), with `ramp()` and `lerp()` for motion.
- `project()` turns longitude and latitude into a place on a [base map](page:maps/base-map).
- `windowRows()` picks which rows of a [long ranking](page:components/table-from-rows#a-ranking-around-one-row) to show.

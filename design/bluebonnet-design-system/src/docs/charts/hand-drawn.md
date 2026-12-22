---
title: Draw your own SVG
nav: Hand drawn
summary: For a shape the chart recipes don't have: your own SVG, with the same axes, colors and tip.
keywords: custom chart, d3, svg, niceTicks, scale, ticks, range plot, halo
classes: bb-axis
js: bluebonnet-report.js: niceTicks
needs: charts
track: niceTicks, bb-chart__svg, bb-axis, bb-grid
related: charts/figure, charts/tips-and-legends, charts/axes, helpers/theme-and-size
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true" style="font-family:var(--font-ui)"><g stroke="var(--line)"><path d="M70 6V92M115 6V92M160 6V92M205 6V92"/></g><g font-size="11" fill="var(--ink-muted)" text-anchor="end"><text x="62" y="24">Houston</text><text x="62" y="52">Dallas</text><text x="62" y="80">El Paso</text></g><g stroke="var(--chart-context)" stroke-width="6" stroke-linecap="round"><path d="M146 20H196M106 48H150M76 76H96"/></g><g fill="var(--chart-1)"><circle cx="146" cy="20" r="6"/><circle cx="106" cy="48" r="6"/><circle cx="79" cy="76" r="6"/></g></svg>
```

```html demo plain
<figure class="bb-chart" id="fig-range">
  <h2 class="bb-chart__title">Three of six cities ended 2025 at their lowest rate in 16 years</h2>
  <p class="bb-chart__note">Violent crimes reported per 100,000 residents. The bar runs from the lowest to the highest year, 2010 to 2025. The dot is 2025.</p>
  <div class="bb-chart__plot"><svg class="bb-chart__svg" id="range" role="group" aria-label="Range of violent crime rates in six Texas cities, 2010 to 2025. Houston, Dallas and Fort Worth were at their lowest in 2025."></svg></div>
  <p class="bb-chart__source">Source: <a href="https://cde.ucr.cjis.gov/">FBI Crime Data Explorer</a></p>
</figure>
```
```js run
import { scaleLinear } from "d3-scale";
import { dataTable, floatingTip, fmt, niceTicks, onResize, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const cities = [
  { city: "Houston", low: 888, high: 1275, now: 888 }, { city: "Dallas", low: 577, high: 900, now: 577 },
  { city: "San Antonio", low: 503, high: 895, now: 533 }, { city: "Austin", low: 363, high: 553, now: 424 },
  { city: "Fort Worth", low: 375, high: 605, now: 375 }, { city: "El Paso", low: 262, high: 441, now: 288 },
];
const svg = document.getElementById("range");
const tip = floatingTip();

function draw() {
  const width = svg.clientWidth, height = 236, left = 84, bottom = height - 40;
  const { max, ticks } = niceTicks(1275, width < 480 ? 3 : 6);
  const x = scaleLinear().domain([0, max]).range([left, width - 12]);
  const y = (i) => 20 + i * 30;
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.innerHTML = `
    <g class="bb-grid">${ticks.map((t) => `<line x1="${x(t)}" x2="${x(t)}" y1="4" y2="${bottom}"/>`).join("")}</g>
    <g class="bb-axis">
      ${ticks.map((t) => `<text x="${x(t)}" y="${bottom + 16}" text-anchor="middle">${fmt.num(t)}</text>`).join("")}
      <text x="${(left + width) / 2}" y="${bottom + 34}" text-anchor="middle">Violent crimes per 100,000 residents</text>
      <line x1="${left}" x2="${left}" y1="4" y2="${bottom}"/>
    </g>
    ${cities.map((d, i) => `<g data-i="${i}" tabindex="0" role="img" aria-label="${d.city}: ${d.now} in 2025, from ${d.low} to ${fmt.num(d.high)} since 2010">
      <rect x="${left}" y="${y(i) - 15}" width="${width - left}" height="30" fill="transparent"/>
      <text class="bb-axis" x="${left - 8}" y="${y(i) + 4}" text-anchor="end">${d.city}</text>
      <line x1="${x(d.low)}" x2="${x(d.high)}" y1="${y(i)}" y2="${y(i)}" stroke="var(--chart-context)" stroke-width="6" stroke-linecap="round"/>
      <circle cx="${x(d.now)}" cy="${y(i)}" r="6" fill="var(--chart-1)"/>
    </g>`).join("")}`;
}
const html = (d) => tipHTML({ title: d.city, rows: [["2025", fmt.num(d.now)], ["Lowest", fmt.num(d.low)], ["Highest", fmt.num(d.high)]] });
const at = (e) => cities[e.target.closest("[data-i]")?.dataset.i];
svg.addEventListener("pointermove", (e) => { const d = at(e); d ? tip.show(html(d), e.clientX, e.clientY) : tip.hide(); });
svg.addEventListener("pointerleave", () => tip.hide());
svg.addEventListener("focusin", (e) => tip.showFor(e.target.querySelector("circle"), html(at(e))));
svg.addEventListener("focusout", () => tip.hide());

draw();
onResize(draw);
document.getElementById("fig-range").insertAdjacentHTML("beforeend", dataTable(cities, [
  { key: "city", label: "City" }, { key: "low", label: "Lowest", numeric: true },
  { key: "high", label: "Highest", numeric: true }, { key: "now", label: "2025", numeric: true },
], { caption: "Violent crimes per 100,000 residents, 2010 to 2025" }));
```

## When to use

- When the picture isn't one of the [chart types](page:charts): a range plot, a timeline, a diagram with a scale on it.
- For a small chart on a page that loads no charting library. Leave out `d3-scale` and work out the positions yourself, as below.

## When not to use

- For lines, areas, bars and dots. The recipes come with keyboard control, tips and PNG export, and you would have to write those again.
- For plain bars. [Bars in HTML](page:components/bars) need no drawing at all.

## Without a library

A scale is one line of arithmetic. `niceTicks(top, count, min)` gives round ticks and the ends of the axis. This one draws once at a fixed size and scales down, so it suits a chart no wider than about 30rem.

```html demo plain
<figure class="bb-chart" style="max-width:30rem">
  <h3 class="bb-chart__title">Holding someone in a Texas prison cost $77 a day in 2022</h3>
  <p class="bb-chart__note">Dollars per person per day, fiscal years 2015 to 2022</p>
  <div class="bb-chart__plot"><svg class="bb-chart__svg" id="cost" viewBox="0 0 400 190" role="img" aria-label="Cost per person per day in Texas prisons, rising from $56 in 2015 to $77 in 2022"></svg></div>
  <p class="bb-chart__source">Source: <a href="https://www.lbb.texas.gov/">Legislative Budget Board</a></p>
</figure>
```
```js run
import { niceTicks } from "./dist/1.2/bluebonnet-report.js";

const cost = [55.61, 61.63, 62.25, 62.26, 64.35, 69.28, 77.02, 77.49];
const { max, ticks } = niceTicks(Math.max(...cost));
const x = (i) => 40 + i * 48;
const y = (v) => 160 - v / max * 145;

document.getElementById("cost").innerHTML = `
  <g class="bb-grid">${ticks.map((t) => `<line x1="34" x2="390" y1="${y(t)}" y2="${y(t)}"/>`).join("")}</g>
  <g class="bb-axis">
    ${ticks.map((t) => `<text x="28" y="${y(t) + 4}" text-anchor="end">$${t}</text>`).join("")}
    ${cost.map((v, i) => `<text x="${x(i)}" y="180" text-anchor="middle">${2015 + i}</text>`).join("")}
    <line x1="34" x2="390" y1="160" y2="160"/>
  </g>
  <polyline points="${cost.map((v, i) => `${x(i)},${y(v)}`).join(" ")}" fill="none" stroke="var(--chart-1)" stroke-width="2"/>
  <text class="bb-axis bb-halo" x="376" y="${y(77.49) - 10}" text-anchor="end">$77.49</text>`;
```

## Drawing it well

- Use the tokens as colors: `var(--chart-1)`, `var(--chart-context)`, `var(--ink-muted)`. The drawing then follows the theme and palette by itself. To read a color in script, for a canvas, see [theme and size](page:helpers/theme-and-size).
- Set the `viewBox` to the width of the box and draw again in `onResize()`, as the first example does. A wide drawing that shrinks to a phone takes its text down with it.
- Put `.bb-grid` first, then the marks, then the labels. Give text that crosses a line `.bb-halo`.
- Give each mark a wide, clear shape to point at, like the transparent `<rect>` above. A 6px dot is hard to hit.
- `figureData()` and the PNG button work with TanStack charts. For your own SVG, add the table with `dataTable()`.

## Accessibility

- A drawing with nothing to press is `role="img"` with an `aria-label` that says the finding.
- When marks have a tip, make them reachable: `role="group"` on the SVG, `tabindex="0"` and an `aria-label` on each mark, and `showFor()` on focus.
- Past about twenty marks, skip the tab stops. Give the numbers in a table instead.

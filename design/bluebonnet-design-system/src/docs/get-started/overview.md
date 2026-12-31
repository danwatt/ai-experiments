---
title: Bluebonnet
nav: Overview
summary: A design system for reports, charts, maps and data tools, in the colors of a Texas roadside in April.
keywords: home, start, what is bluebonnet, sample, example report
head: none
---

```css hidden
@media (min-width: 80rem) { .docs-body { grid-template-columns: minmax(0, 1fr); } }
.front { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--space-4) var(--space-8); margin-bottom: var(--space-4); }
.front h1 { margin: 0; font: 700 clamp(44px, 8vw, 72px)/1 var(--font-display); letter-spacing: -.03em; }
.front p { margin: var(--space-4) 0 0; max-width: 40rem; font: var(--text-dek); }
.front svg { width: auto; height: clamp(110px, 17vw, 190px); fill: var(--brand); }
.front svg .tips { fill: var(--brand-soft); stroke: var(--brand); stroke-width: 1.5; }
.front svg path { fill: none; stroke: var(--success); stroke-width: 3; }
.sample { margin: var(--space-8) 0 var(--space-3); padding: 0 var(--space-6) var(--space-5); border: var(--border-control); border-radius: var(--radius-md); }
.sample .bb-stats { margin-bottom: var(--space-6); }
.sample .bb-split { --bb-split-main: 1.15fr; --bb-split-side: 1fr; }
.sample .bb-bars { --bb-bars-label: 6.5rem; }
.docs-main .sample h3 { margin-top: 0; }
#sample-legend { margin: var(--space-3) 0; }
.sample .bb-caveat { margin-bottom: 0; }
.docs-main ul.front-links { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: 0 var(--space-6); max-width: none; margin: 0; padding: 0; list-style: none; }
.front-links li { margin: 0; padding: var(--space-3) 0 var(--space-4); border-top: var(--rule-hair); font: var(--text-small); color: var(--ink-muted); }
.front-links li > a:first-child { display: block; font: var(--text-h3); }
@media (max-width: 40rem) { .front svg { height: 84px; } .front p { grid-column: 1 / -1; } .sample { padding-inline: var(--space-4); } .front > div { display: contents; } .front svg { order: 1; } .front p { order: 2; margin-top: 0; } }
```

<header class="front">
<div>
<h1>Bluebonnet</h1>
<p>A design system for reports, charts, maps and data tools, in the colors of a Texas roadside in April. Pages read like print, work in light and dark, and need one stylesheet and no build step.</p>
</div>
<svg viewBox="24 20 72 200" aria-hidden="true"><path d="M60 180V218"/><circle cx="38" cy="176" r="9"/><circle cx="60" cy="176" r="9"/><circle cx="82" cy="176" r="9"/><circle cx="38" cy="156" r="9"/><circle cx="60" cy="156" r="9"/><circle cx="82" cy="156" r="9"/><circle cx="38" cy="136" r="9"/><circle cx="60" cy="136" r="9"/><circle cx="82" cy="136" r="9"/><circle cx="48" cy="116" r="9"/><circle cx="72" cy="116" r="9"/><circle cx="48" cy="96" r="9"/><circle cx="72" cy="96" r="9"/><circle cx="48" cy="76" r="9"/><circle cx="72" cy="76" r="9"/><g class="tips"><circle cx="60" cy="56" r="8"/><circle cx="60" cy="38" r="6"/></g></svg>
</header>

```html
<link rel="stylesheet" href="https://danwatt.github.io/ai-experiments/design/bluebonnet-design-system/dist/1.2/bluebonnet.css">
```

Write plain HTML under it and you have a page. [Install](page:get-started/install) covers scripts, fonts and keeping your own copy.

<article class="sample" aria-labelledby="sample-title">
<header class="bb-head bb-head--compact">
<p class="bb-head__kicker">Census · Texas</p>
<h2 class="bb-head__title" id="sample-title">Five suburban counties took a third of Texas's growth</h2>
<p class="bb-head__dek">Collin, Denton, Montgomery, Fort Bend and Williamson had 14% of the state's people in 2020. They gained 849,399 of the 2.6 million added since.</p>
<p class="bb-byline"><span>April 2020 to July 2025</span><span>U.S. Census Bureau estimates</span></p>
</header>
<div class="bb-stats" id="sample-stats"></div>
<div class="bb-split bb-split--main">
<figure class="bb-chart bb-chart--unnumbered">
<div class="bb-chart__head"><div><h3 class="bb-chart__title" id="sample-map-title">The growth ringed the big cities</h3><p class="bb-chart__note">Change in population, by county. Hover or tap for figures.</p></div></div>
<div id="sample-legend"></div>
<div id="sample-map"></div>
</figure>
<figure class="bb-chart bb-chart--unnumbered">
<div class="bb-chart__head"><div><h3 class="bb-chart__title">Collin gained more than four times what Dallas did</h3><p class="bb-chart__note">People added, the ten counties that gained most, and Dallas. The five suburban counties are in color.</p></div></div>
<ol class="bb-bars" id="sample-bars"></ol>
</figure>
</div>
<div class="bb-caveat"><p class="bb-caveat__label">What this doesn't show</p><p>These are estimates, not counts, and the Bureau revises them every year. In a county of a few hundred people, a handful of moves makes a large percentage.</p></div>
<p class="bb-chart__source">Source: <a href="https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/totals/co-est2025-alldata.csv">Census Bureau, county population estimates, 2025 release</a></p>
</article>

A sample, made only of parts from these pages. There is also a [full report](root:templates/article.html) and a [data explorer](root:templates/explorer.html) to open and copy.

```js run hidden
import { bars, fmt, stats, tipHTML } from "./dist/1.2/bluebonnet-report.js";
import { bins, choropleth } from "./dist/1.2/bluebonnet-map.js";
import texas from "./dist/1.2/maps/texas.js";

// Percent change per county, in FIPS order (48001, 48003, …): POPESTIMATE2025 against ESTIMATESBASE2020 in
// co-est2025-alldata.csv, linked under the sample.
const change = Object.fromEntries(`
  3.3 1.6 1.9 9.7 6.7 -0.2 9.1 11.5 0.8 9.8 22.3 0.2 4.7 8.5 7.5 19.4 -9.9 3.8 -0.2 12.6 6.5 -0.9 2.6 -7.7 1.6
  16.5 16.1 20.2 -2.5 5.7 3 7.3 0.1 0.7 -0.9 23.8 5.5 -0.3 5.4 0 3.2 3 21.7 -6.2 3.9 29.6 6.1 9.2 6.7 3 -11.2
  -2.5 -10.6 -5.4 3.7 5.2 1.9 -5.5 0.2 6.2 18 2.4 -4.4 -6.9 -1.4 -4.4 2.2 5.2 -3.8 25.2 1.4 3.2 5.3 9.6 4 0.5
  -9.6 -4.8 18.3 6.2 7.1 2.3 10.9 6.1 -22.4 6.7 1.2 2.7 2.6 -1.4 13.3 1.4 16.9 16.4 -2.2 -3.1 5.5 -6.3 -7.2 4.4
  6.7 4.5 -8.6 1.5 26.3 -8.9 7.8 5.8 10.1 0.4 14.5 6.2 1.1 -12.5 7.3 23.4 -4.7 -3 12.9 2.7 0.3 -14.4 -0.9 -5.8
  -0.3 21.1 6.1 1.7 44 20.3 -8.9 -10.1 2.7 3.6 -26.7 -0.2 -2.3 -4.8 2.8 -3.5 9.4 -2.1 1.5 7.1 7.2 32.4 3.2 -3.5
  5.2 9.7 -16.1 5.9 7.6 -2.1 4.4 -9.5 5.7 0.5 0.7 0.9 0.6 1.6 11.8 -0.3 10.3 6.1 2.8 -0.5 9.8 25.9 2.5 1.3 -1.8
  2.1 8.6 -2.2 -4.2 -0.1 -7.3 1.4 1.7 8.4 2.3 24.6 -2 -4.2 6.6 -3.5 -11.4 11.4 8.3 -7.6 -0.4 2 -17.7 -1.2 4.5
  6.5 30.5 -2.1 5 1.1 -2.5 7.6 4.8 1.2 -8.3 -4.4 3 0.6 0.1 8.2 11.5 0.6 3.1 -1.6 -4.7 -5.2 -3.9 6.5 4.8 -7.9
  -0.9 7.4 1 0.5 7.7 5.7 3.2 8.6 -5.4 1.6 0.5 11.1 1.5 9.7 23.1 -4.5 7 5.3 1.1 -4.3 0.2 -3.2 -0.9 23.6 12.8 -3.2
  22.1 10.8 -3.3 1.6 -1 -6.6
`.trim().split(/\s+/).map((v, i) => [`48${String(2 * i + 1).padStart(3, "0")}`, +v]));
const pct = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}%`;

stats(document.getElementById("sample-stats"), [
  { label: "People in Texas", value: "31.7", unit: "million", compare: "Up <b>8.8%</b> from 29.1 million in 2020" },
  { label: "Growth in the five counties", value: "33%", compare: "They had <b>14%</b> of the people in 2020", meter: { v: .33, ref: .14 } },
  { label: "Counties that lost people", value: "82", unit: "of 254", compare: "<b>31</b> of them lost more than 5%" },
]);
choropleth(document.getElementById("sample-map"), texas, {
  labelledby: "sample-map-title",
  value: change, scale: bins(Object.values(change), { breaks: [0, 5, 10, 20] }),
  legend: { el: document.getElementById("sample-legend"), title: "Change, 2020 to 2025", format: (v) => `${v}%`, ends: ["−27%", "44%"], noData: false },
  tip: (id) => tipHTML({ title: `${texas.counties[id].name} County`, value: pct(change[id]) }),
});
const suburbs = ["Collin", "Denton", "Montgomery", "Fort Bend", "Williamson"];
bars(document.getElementById("sample-bars"), [
  ["Harris", 314618], ["Collin", 230978], ["Denton", 162816], ["Montgomery", 160643], ["Fort Bend", 151194], ["Bexar", 150765],
  ["Williamson", 143768], ["Tarrant", 137497], ["Travis", 99513], ["Kaufman", 63898], ["Dallas", 49310],
], { label: (r) => r[0], value: (r) => r[1], format: (v) => fmt.num(v), focus: (r) => suburbs.includes(r[0]), ariaLabel: "People added by county" });
```

## What's here

<ul class="front-links">
<li><a href="page:foundations">Foundations</a>Color, twenty-five palettes, type, space and layout, and how to write for a page.</li>
<li><a href="page:components">Components</a>Buttons, forms, navigation, tables, bars and the parts of a report.</li>
<li><a href="page:charts">Charts</a>Lines, columns, scatter plots and more, with notes on the data.</li>
<li><a href="page:maps">Maps</a>Texas and its counties, shaded or with points, and street maps.</li>
<li><a href="page:explainers">Explainers and 3D</a>A player for step-by-step pages, canvas drawing and 3D scenes.</li>
<li><a href="page:patterns">Patterns</a>How the parts work together: a report, an explorer, sources, missing data.</li>
<li><a href="page:helpers">Helpers</a>Number formats, loading data, and view state in the address.</li>
<li><a href="page:templates">Templates</a>Whole pages to copy.</li>
<li><a href="page:changelog">Changelog</a>What changed in each release.</li>
</ul>

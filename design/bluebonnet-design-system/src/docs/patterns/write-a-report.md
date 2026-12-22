---
title: Write a report
summary: A page that tells people what you found: the headline, the short version, the figures, the limits and the sources.
keywords: article, story, analysis, findings, brief, structure, outline, headline, narrative
needs: charts
related: components/report-layout, components/report-header, components/takeaway, components/stat, components/caveat, components/sources, charts/figure, foundations/writing
---

Most readers see the first screen and leave. Some read on to find out why. A few want to check the work. Put the parts in that order: the answer, the evidence, then what stands behind it.

```html demo nocode flush
<div class="frame-bar"><div class="bb-seg" id="frame-width" role="group" aria-label="Width of the example">
  <button type="button" data-value="1200">Wide screen</button><button type="button" data-value="390">Phone</button>
</div></div>
<div class="frame" id="frame"></div>
```
```css hidden
.frame-bar { padding: var(--space-3); }
.frame { overflow: hidden; border-top: var(--rule-hair); }
.frame iframe { display: block; border: 0; transform-origin: 0 0; }
```
```js run hidden
import { segmented, onThemeChange } from "./dist/1.2/bluebonnet-report.js";
// The example runs the code shown under it, in a frame, so its page grid can't reach this page.
const box = document.getElementById("frame"), code = document.querySelector("#report-code code"), root = document.documentElement;
const src = (code.dataset.source ?? code.textContent).replaceAll('"./', '"' + document.body.dataset.root)
  .replace(/<!-- The import map.*?-->/, document.querySelector('script[type="importmap"]').outerHTML);
const frame = Object.assign(document.createElement("iframe"), { title: "Example report", srcdoc: "<!doctype html>" + src });
let width = box.clientWidth < 560 ? 390 : 1200;
function fit() {
  const page = frame.contentDocument?.documentElement;
  if (!page) return;
  for (const a of ["data-theme", "data-palette"]) root.hasAttribute(a) ? page.setAttribute(a, root.getAttribute(a)) : page.removeAttribute(a);
  const scale = Math.min(1, box.clientWidth / width);
  frame.style.width = width + "px";
  frame.style.height = "10px";
  const tall = page.scrollHeight;
  frame.style.height = tall + "px";
  frame.style.transform = `translateX(${Math.max(0, (box.clientWidth - width * scale) / 2)}px) scale(${scale})`;
  box.style.height = tall * scale + "px";
}
frame.addEventListener("load", () => {
  const doc = frame.contentDocument;
  for (const a of doc.querySelectorAll('a[href^="http"]')) a.target = "_blank";
  doc.addEventListener("click", (e) => {
    const to = e.target.closest('a[href^="#"]')?.getAttribute("href");
    if (to) { e.preventDefault(); doc.querySelector(to)?.scrollIntoView({ block: "center" }); }
  });
  doc.addEventListener("toggle", fit, true);
  fit();
  doc.fonts?.ready.then(fit);
  new frame.contentWindow.ResizeObserver(() => { if (doc.body.scrollHeight + 1 < frame.offsetHeight || doc.documentElement.scrollHeight > frame.offsetHeight) requestAnimationFrame(fit); }).observe(doc.body);
});
segmented(document.getElementById("frame-width"), { value: String(width), onChange: (v) => { width = +v; fit(); } });
new ResizeObserver(() => requestAnimationFrame(fit)).observe(box);
onThemeChange(fit);
box.append(frame);
```

This is the whole report, drawn smaller. The numbers are real. Copy the code, put in the import map, and it runs.

<div id="report-code">

```html
<link rel="stylesheet" href="./dist/1.2/bluebonnet.css">
<!-- The import map for the charts goes here. Copy it from the Install page. -->
<article class="bb-report">
  <header class="bb-head">
    <p class="bb-head__kicker">Texas grid</p>
    <h1 class="bb-head__title">Solar passed coal on the Texas grid in 2025</h1>
    <p class="bb-head__dek">Solar farms made 67.8 terawatt-hours of electricity and coal plants made 63.0. Ten years earlier coal made 97.7, and solar made less than one.</p>
    <p class="bb-byline"><span>By <b>the data desk</b></span><span>Published <time datetime="2026-12-22">Dec 22, 2026</time></span><span>Data through <time datetime="2026-11">November 2026</time></span></p>
  </header>

  <aside class="bb-takeaway" aria-label="The short version">
    <p class="bb-takeaway__label">The short version</p>
    <ul>
      <li>Solar made 13.7% of the grid's electricity in 2025. Coal made 12.7%.</li>
      <li>The gap is wider in 2026. Through November, solar made 77.7 terawatt-hours and coal made 56.7.</li>
      <li>Gas still makes the most by far, at 40.5%.</li>
    </ul>
  </aside>

  <div class="bb-stats" id="stats"></div>

  <h2>Coal fell by more than a third while solar grew</h2>
  <p>Coal made 97.7 terawatt-hours in 2015, more than a quarter of all the electricity on the grid.<sup class="bb-fn"><a href="#src-mix"></a></sup> By 2025 it made 63.0. Wind passed it in 2020, and solar followed five years later.
    <span class="bb-margin"><b>A terawatt-hour</b> is a billion kilowatt-hours. The whole grid made 495 of them in 2025.</span></p>
  <p>Coal was up 8% from 2024, its lowest full year since at least 2007. Solar passed it anyway, because solar grew by 41%.</p>

  <figure class="bb-chart bb-wide" id="fig-fuels">
    <div class="bb-chart__head">
      <div>
        <h3 class="bb-chart__title">Wind passed coal in 2020, and solar in 2025</h3>
        <p class="bb-chart__note">Electricity made on the ERCOT grid, terawatt-hours a year, 2015 to 2025</p>
      </div>
      <div class="bb-chart__tools bb-noprint"></div>
    </div>
    <div class="bb-chart__plot" id="fuels" style="--bb-plot-h: 320px"></div>
    <p class="bb-chart__source">Source: ERCOT fuel mix report<sup class="bb-fn"><a href="#src-mix"></a></sup></p>
  </figure>

  <h2>Gas is still first</h2>
  <p>Gas plants made 200.6 terawatt-hours in 2025, 19% more than in 2015. The grid as a whole grew by 42%, so their share fell from 48.3% to 40.5%.</p>

  <figure class="bb-chart" id="fig-mix">
    <h3 class="bb-chart__title">Gas made more than wind and solar combined in 2025</h3>
    <p class="bb-chart__note">Share of electricity made on the ERCOT grid</p>
    <ol class="bb-bars" id="mix"></ol>
    <p class="bb-chart__source">Source: ERCOT fuel mix report<sup class="bb-fn"><a href="#src-mix"></a></sup></p>
  </figure>

  <div class="bb-caveat">
    <p class="bb-caveat__label">What this doesn't show</p>
    <p>These are totals for a year. They don't say which plants ran on a hot evening after the sun set. Rooftop panels and plants that power their own factory aren't in ERCOT's figures.</p>
  </div>

  <details class="bb-methods">
    <summary>How we did this</summary>
    <div class="bb-methods__body">
      <p>Each year is the sum of twelve monthly totals. A share is one fuel's total divided by all generation, before the power used to charge batteries is taken out.</p>
      <p>October and November 2026 come from ERCOT's first settlement of those months and can still change.</p>
    </div>
  </details>

  <h2>Sources</h2>
  <ol class="bb-sources">
    <li id="src-mix">ERCOT, <a href="https://www.ercot.com/gridinfo/generation">fuel mix report</a>. <span class="bb-sources__meta">Monthly generation by fuel, January 2007 to November 2026.</span></li>
  </ol>
</article>

<script type="module">
import { chart, figureData, lineChart, tipRows, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";
import { bars, fmt, footnotes, printReady, sparkline, stats } from "./dist/1.2/bluebonnet-report.js";

const fuels = {
  Wind: [40.8, 53.1, 62.2, 69.8, 76.7, 87.1, 95.4, 107.3, 108.0, 111.7, 114.9],
  Solar: [0.4, 0.8, 2.3, 3.2, 4.4, 8.7, 15.7, 24.2, 32.4, 48.2, 67.8],
  Coal: [97.7, 101.1, 115.1, 93.2, 77.9, 68.5, 74.8, 71.5, 61.7, 58.3, 63.0],
};

stats(document.getElementById("stats"), [
  { label: "Solar, 2025", value: "67.8", unit: "TWh", focus: true, delta: { dir: "up", text: "41% from 2024" },
    spark: sparkline(fuels.Solar, { label: "Solar each year from 2015 to 2025, rising from 0.4 to 67.8" }) },
  { label: "Coal, 2025", value: "63.0", unit: "TWh", compare: "<b>35% less</b> than in 2015",
    spark: sparkline(fuels.Coal, { label: "Coal each year from 2015 to 2025, falling from 97.7 to 63.0" }) },
  { label: "Gas, 2025", value: "200.6", unit: "TWh", compare: "<b>40.5%</b> of the total, down from 48.3%" },
]);

const rows = Object.entries(fuels).flatMap(([fuel, values]) => values.map((twh, i) => ({ fuel, year: 2015 + i, twh })));
chart("fuels", lineChart(rows, {
  x: "year", y: "twh", z: "fuel", focus: "Solar", labels: true,
  xAxis: ({ width }) => yearAxis(2015, 2025, { width }),
  yAxis: valueAxis({ label: "Terawatt-hours" }),
  tip: tipRows((d, points) => ({ title: d.year, rows: points.map((p) => [p.datum.fuel, fmt.num(p.datum.twh, { digits: 1 })]) })),
}), { label: "Electricity from wind, solar and coal, 2015 to 2025. Solar rises from almost nothing to 67.8 terawatt-hours and passes coal in 2025." });
figureData("fig-fuels", rows, [
  { key: "year", label: "Year" }, { key: "fuel", label: "Fuel" }, { key: "twh", label: "Terawatt-hours", numeric: true, format: (v) => fmt.num(v, { digits: 1 }) },
], { caption: "Electricity made on the ERCOT grid", name: "ercot-generation" });

bars(document.getElementById("mix"), [
  { fuel: "Gas", share: 0.405 }, { fuel: "Wind", share: 0.232 }, { fuel: "Solar", share: 0.137 },
  { fuel: "Coal", share: 0.127 }, { fuel: "Nuclear", share: 0.085 }, { fuel: "Everything else", share: 0.013 },
], { label: "fuel", value: "share", format: (v) => fmt.pct(v), focus: "Solar", ariaLabel: "Share of electricity by fuel, 2025" });

footnotes();
printReady();
</script>
```

</div>

## The parts, in order

| Part | The reader's question | Notes |
| --- | --- | --- |
| [Headline](page:components/report-header) | What did you find? | A sentence with a verb. The kicker above it carries the topic |
| Dek | How big is it, compared with what? | One to three sentences with the main numbers |
| Byline | Who says so, and how old is it? | Two dates: when it was published and how far the data goes |
| [Update or correction](page:components/caveat#update-and-correction) | Has it changed? | Only when it has. Date it, and say whether any finding changed |
| [Short version](page:components/takeaway) | What else should I know? | Three or four findings, each with a number |
| [Stats](page:components/stat) | How big are the main numbers? | Two to four, each with something to compare it to |
| Sections with [figures](page:charts/figure) | How do you know? | One point to a section. The heading and the figure title both say it |
| [Caveat](page:components/caveat) | What could be wrong with it? | What a careful reader would ask, answered before they do |
| [Methods](page:components/sources#methods) | How did you do it? | Folded. Enough for someone to repeat it |
| [Sources](page:components/sources) | Can I check it? | Numbered in the order they are cited |

A short report can skip the short version or the stats. It can't skip the headline, the date, the caveat or the sources.

## Start with the finding

Write the headline first. If you can't, you have a topic and not yet a finding.

| Topic | Finding |
| --- | --- |
| Electricity generation in Texas, 2015–2025 | Solar passed coal on the Texas grid in 2025 |
| Trends in coal power | Coal fell by more than a third while solar grew |

Then write the figure titles. A reader who scans only the headline, the headings and the figure titles should get the whole argument. If a figure's title isn't part of it, the figure can go.

## Give every number a comparison

A number alone says nothing about whether it is large. Say what it was before, what others have, or what share it is of the whole.

- Pick the comparison that is fair, not the one that sounds largest. Coal is down 35% in ten years, and up 8% in one. The report says both.
- Use the same start year in the text, the stats and the figure. If one has to differ, say so.
- Round in the text and give the full number in the table. "Almost 500 terawatt-hours" is easier to read than "494.8", when the exact figure doesn't matter.

## Choose the figures

- Two or three are enough for most reports. Each one carries a finding the text then explains.
- Put a figure right after the paragraph that first needs it.
- Show the reader's own place or group in a [table](page:components/table-from-rows) near the end, if they will look for it.
- Pick out the subject in the story color, and keep that color for it in every figure. See [choosing colors](page:charts/choosing-colors).
- A figure in a report has no box around it. [Panels](page:components/panel) are for explorers.

## Say what it doesn't show

Put a limit next to the finding it limits, in the text or in a [margin note](page:components/notes-and-citations). Use the caveat box for limits on the whole report. Keep it to what could change a reader's mind: who isn't counted, what the measure misses, what you assumed. How you cleaned the file goes in the methods.

## What to leave out

- How the work went. Readers want the result, not the order you found it in.
- Findings that were only interesting to work out. Give them their own page, or drop them.
- A summary at the end. The short version is already at the top.
- Words for how surprising it is. If the number is surprising, the comparison shows it.
- Controls. A report has a point to make. If readers should look around, [build an explorer](page:patterns/build-an-explorer) and link to it.

## Common mistakes

- **The headline names the topic.** "An analysis of the Texas grid" makes the reader do the work.
- **The dek repeats the headline.** It should add the size and the comparison.
- **The chart title is a label.** "Generation by fuel, 2015–2025" belongs in the note under the title.
- **Numbers disagree.** The dek says 68, the chart 67.8 and the table 67,830. Load them from one place, or check them against each other last.
- **The caveat is an apology.** Say what is missing. Don't say the data isn't perfect.
- **The data date is missing.** Months later, no one can tell whether it still holds.

## Before you publish

1. Read only the headline, headings and figure titles. Do they tell the story?
2. Check each number in the text against the table.
3. Open every source link.
4. Look at it on a phone, in the dark theme and in print preview. `printReady()` opens the folded methods and data tables for the paper.

## See one

- [Texas Interconnection Queue](https://danwatt.github.io/ai-experiments/data/ercot-queue-opus-5.5-high/): a full report, with an explorer inside it.
- [Texas temperatures](https://danwatt.github.io/ai-experiments/data/texas-temperature-opus-5.5-high/): margin notes, methods and sources on a long record.
- The [article template](root:templates/article.html): every part, on sample data.

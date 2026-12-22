---
title: Panel and section
nav: Panel
summary: A box that holds a chart, its controls and its notes together on an explorer page, and the section that groups panels.
keywords: box, dashboard, widget, panel head, toolbar, heading, container, group
classes: bb-panel, bb-section
related: components/controls-bar, components/card, foundations/layout, patterns/build-an-explorer
---

```html thumb
<div class="bb-panel bb-panel--compact" style="width:14rem;margin:0"><div class="bb-panel__head"><h3 style="font-size:16px;line-height:20px">By county</h3><p class="bb-panel__tools">254</p></div><svg viewBox="0 0 200 40" width="100%" aria-hidden="true"><path d="M0 34 40 26 80 29 120 14 160 18 200 4" fill="none" stroke="var(--chart-1)" stroke-width="2.5"/></svg></div>
```

```html demo
<section class="bb-panel" aria-labelledby="by-county">
  <div class="bb-panel__head">
    <div><h2 id="by-county">Reports by county</h2><p class="bb-panel__dek">Volunteer reports of blooms, 2026 season. Made-up numbers.</p></div>
    <div class="bb-panel__tools"><div class="bb-seg" role="group" aria-label="Measure"><button type="button" aria-pressed="true">Reports</button><button type="button" aria-pressed="false">Per 1,000 acres</button></div></div>
  </div>
  <ol class="bb-bars">
    <li style="--v: 1"><span class="bb-bars__label">Llano</span><span class="bb-bars__bar"></span><span class="bb-bars__value">164</span></li>
    <li style="--v: .86"><span class="bb-bars__label">Burnet</span><span class="bb-bars__bar"></span><span class="bb-bars__value">141</span></li>
    <li style="--v: .59"><span class="bb-bars__label">Gillespie</span><span class="bb-bars__bar"></span><span class="bb-bars__value">97</span></li>
  </ol>
</section>
```

## When to use

- On an explorer or a dashboard, where a chart, its controls and its notes work as one tool.
- To set two or more tools apart when they sit side by side.
- For the details of what is picked, beside a map or chart: `.bb-panel--compact`.

## When not to use

- In a report or an article. A [chart](page:charts/figure) or table stands on the page there, with no box, and headings and space separate the parts.
- For one thing in a set that opens something. Use a [card](page:components/card).
- For a number alone. Use a [stat](page:components/stat).
- Inside another panel. Use a heading or a rule.

## The head

`.bb-panel__head` puts the title at the left and one more thing at the right, in `.bb-panel__tools`. They share a line while both fit; otherwise the tools go under the title. The title always keeps most of the row, so a count stays beside it on a phone and a wide control moves down.

### A count or a link

```html demo
<section class="bb-panel">
  <div class="bb-panel__head">
    <h3>Closest races</h3>
    <p class="bb-panel__tools">12 of 58</p>
  </div>
  <p>The list goes here.</p>
</section>
```

### Several controls

Put them all in one `.bb-panel__tools`. A labeled `.bb-control` and a segmented control line up at the bottom. When there are more than two or three, give them their own row with a [controls bar](page:components/controls-bar).

```html demo
<section class="bb-panel">
  <div class="bb-panel__head">
    <div><h3>The long view</h3><p class="bb-panel__dek">US field production of crude oil, a month at a time.</p></div>
    <div class="bb-panel__tools">
      <div class="bb-control"><label class="bb-control__label" for="overlay">Compare with</label><select class="bb-field__control bb-select" id="overlay"><option>Nothing</option><option>Price</option><option>Rigs</option></select></div>
      <div class="bb-seg" role="group" aria-label="Range"><button type="button" aria-pressed="true">All</button><button type="button" aria-pressed="false">Since 2005</button></div>
    </div>
  </div>
  <p>The chart goes here.</p>
</section>
```

A chart with its own title uses `.bb-chart__head` instead. See [figure](page:charts/figure).

## Compact and scrolling

`--compact` has less padding, for a side panel. `--scroll` caps the height at `--bb-panel-max` and scrolls inside, for a long detail beside a map. When it prints, all of it shows.

```html demo
<div class="bb-panel bb-panel--compact bb-panel--scroll" style="--bb-panel-max: 9rem" tabindex="0" role="region" aria-label="Largest hospital districts">
  <h3>Largest districts</h3>
  <dl class="bb-kv bb-kv--ruled">
    <div><dt>Harris County<span class="bb-subline">Harris Health</span></dt><dd>$1,073M</dd></div>
    <div><dt>Dallas County<span class="bb-subline">Parkland Health</span></dt><dd>$890M</dd></div>
    <div><dt>Bexar County<span class="bb-subline">University Health</span></dt><dd>$672M</dd></div>
    <div><dt>Tarrant County<span class="bb-subline">JPS Health Network</span></dt><dd>$525M</dd></div>
  </dl>
</div>
```

Property tax levied for 2024. Tables, [row lists](page:components/row-list) and stacked bars in a panel match its surface on their own, so sticky heads and gaps don't show the page color.

## Section

`.bb-section` heads a group of panels with an `<h2>` and a `.bb-section__dek`. Lay the panels out with `.bb-split` (side by side until they get too narrow; `--main` for a wide one beside a narrow one) and `.bb-stack` (a column with the same gap). See [layout](page:foundations/layout).

```html demo
<section class="bb-section">
  <h2>Where the money goes</h2>
  <p class="bb-section__dek">One hospital district, 2024. Made-up numbers.</p>
  <div class="bb-split bb-split--main">
    <div class="bb-panel bb-panel--compact"><h3>Revenue to spending</h3><p>The main chart.</p></div>
    <div class="bb-stack">
      <div class="bb-panel bb-panel--compact"><h3>Net income</h3><dl class="bb-kv bb-kv--ruled"><div><dt>2023</dt><dd>$212M</dd></div><div><dt>2024</dt><dd class="bb-neg">−$41M</dd></div></dl></div>
      <div class="bb-panel bb-panel--compact"><h3>Largest districts</h3><p>A short list.</p></div>
    </div>
  </div>
</section>
```

Use a section when a page has several groups of panels. A page with three or four panels needs only the panels. `.bb-panel__head` also works at the top of a section, when a control there changes every panel in it.

## Accessibility

- Give each panel a heading, and make it a `<section>` with `aria-labelledby` so it can be found in a list of regions.
- Keep the heading levels in order: `<h2>` for a panel on the page, `<h3>` for one inside a section.
- A `--scroll` panel with nothing to focus in it needs `tabindex="0"`, `role="region"` and an `aria-label`, or a keyboard can't scroll it.
- The tools come after the title in the HTML, so they are read in that order when they wrap.

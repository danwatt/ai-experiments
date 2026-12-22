---
title: Sources and methods
nav: Sources and methods
summary: The numbered list of sources that ends a report, and the folded text on how the numbers were made.
keywords: references, bibliography, endnotes, methodology, how we did this, data sources, details
classes: bb-sources, bb-methods
react: Sources, Methods
related: components/notes-and-citations, components/source-cells, components/caveat, patterns/cite-sources, components/page-footer
---

```html thumb
<ol class="bb-sources" style="width:14rem;margin:0;font:var(--text-control)"><li>Census Bureau, <a>table P1</a>. <span class="bb-sources__meta">2020.</span></li><li>ERCOT, <a>hourly load</a>. <span class="bb-sources__meta">2023.</span></li></ol>
```

```html demo open
<ol class="bb-sources">
  <li id="src-count">U.S. Census Bureau, <a href="https://data.census.gov/table/DECENNIALPL2020.P1">2020 Census, table P1</a>. <span class="bb-sources__meta">Population by county. Published Aug 12, 2021.</span></li>
  <li id="src-load">ERCOT, <a href="https://www.ercot.com/gridinfo/load/load_hist">hourly load data archives</a>. <span class="bb-sources__meta">Hourly demand for the grid, 2023.</span></li>
</ol>
```
```jsx
<Sources items={[
  { id: "src-count", title: "U.S. Census Bureau, 2020 Census, table P1", href: "https://data.census.gov/table/DECENNIALPL2020.P1", meta: "Population by county. Published Aug 12, 2021." },
  { id: "src-load", title: "ERCOT, hourly load data archives", href: "https://www.ercot.com/gridinfo/load/load_hist", meta: "Hourly demand for the grid, 2023." },
]} />
```

## When to use

- **Sources:** at the end of every report and explorer that uses data.
- **Methods:** when a careful reader would ask how you got from the source to the number.

## When not to use

- For the source of one chart. Name it in the chart's [source line](page:charts/figure) too, so it travels with a screenshot.
- For a limit that changes how to read a finding. Put it in a [caveat](page:components/caveat), in the open.
- For who made the page and when it was updated. Use the [page footer](page:components/page-footer).

## Sources

- Give each entry who published it, what it is with a link, and a muted line with the table, the page or the date you read it.
- Link to the table or the document itself, not to the agency's front page.
- Give each `<li>` an id, such as `src-count`. [Footnote markers](page:components/notes-and-citations#footnote-markers) point at it, and `footnotes()` adds the way back.
- The entry a reader jumps to is highlighted.
- On paper each link prints its address after it.
- Put it under an `<h2>` that says "Sources".

## Methods

Methods go above the sources, folded, so they don't stand between the story and its end. Open them with `open` when the methods are the point.

```html demo open
<details class="bb-methods">
  <summary>How we did this</summary>
  <div class="bb-methods__body">
    <p>Growth is the 2020 count less the 2010 count, divided by the 2010 count. County lines did not change between the two.</p>
    <p>A county shrank if its 2020 count is lower, by any amount.</p>
  </div>
</details>
```
```jsx
<Methods>
  <p>Growth is the 2020 count less the 2010 count, divided by the 2010 count. County lines did not change between the two.</p>
  <p>A county shrank if its 2020 count is lower, by any amount.</p>
</Methods>
```

- Say what you did in the order you did it, with the formula in words.
- List what you left out and why, and where the script and the data are.
- [`printReady()`](page:components/print-and-share) opens it when the page is printed. Without that a folded section prints as one line.

## Accessibility

- An `<ol>` keeps the numbers in the page, so they are read out and match the markers.
- `<details>` opens with Enter or Space and says whether it is open, with no script.
- Link text says where it goes: "2020 Census, table P1", not "here". The ↩ link is named "Back to text".

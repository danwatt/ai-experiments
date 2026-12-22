---
title: On this page
summary: Links to a page's sections with the one being read marked, as a column or a row that sticks to the top.
keywords: table of contents, toc, jump links, section nav, scrollspy, anchor, sticky nav
classes: bb-toc
js: bluebonnet-report.js: toc
related: components/section-links, components/navbar, components/tabs, components/side-nav, components/report-layout
---

```html thumb
<div class="bb-toc" style="width:10rem"><div class="bb-toc__title">On this page</div><ul><li><a>Results</a></li><li><a aria-current="true">Close races</a></li><li><a>Sources</a></li></ul></div>
```

Scroll the box, or pick a link.

```html demo flush
<div id="pane" style="height: 18rem; overflow: auto; scroll-padding-top: 4rem" tabindex="0" role="region" aria-label="Example dashboard">
  <nav class="bb-toc bb-toc--row bb-toc--sticky" aria-label="Dashboard sections" id="row">
    <ul>
      <li><a href="#x-margins">Margins</a></li>
      <li><a href="#x-shifts">Voting-method shifts</a></li>
      <li><a href="#x-close">Close races</a></li>
      <li><a href="#x-compare">Compare</a></li>
      <li><a href="#x-map">Precinct map</a></li>
      <li><a href="#x-all">All results</a></li>
    </ul>
  </nav>
  <section class="ex" id="x-margins"><h3>Margins</h3><p>How far ahead each winner finished.</p></section>
  <section class="ex" id="x-shifts"><h3>Voting-method shifts</h3><p>Early votes against Election Day votes.</p></section>
  <section class="ex" id="x-close"><h3>Close races</h3><p>The ten smallest gaps.</p></section>
  <section class="ex" id="x-compare"><h3>Compare</h3><p>Up to three races side by side.</p></section>
  <section class="ex" id="x-map"><h3>Precinct map</h3><p>Who led in each precinct.</p></section>
  <section class="ex" id="x-all"><h3>All results</h3><p>Every contest on the ballot.</p></section>
</div>
```
```js run
import { toc } from "./dist/1.2/bluebonnet-report.js";

// This example scrolls in a box. On a page, toc(nav) is enough.
toc(document.getElementById("row"), { scroller: document.getElementById("pane") });
```
```js run hidden
// Move only the example's box, not this page.
document.addEventListener("click", (e) => {
  const link = e.target.closest("#pane a, #rail a"), pane = link?.closest("#pane, #rail");
  if (!pane) return;
  e.preventDefault();
  const to = document.querySelector(link.hash);
  pane.scrollTop += to.getBoundingClientRect().top - pane.getBoundingClientRect().top - (parseFloat(getComputedStyle(pane).scrollPaddingTop) || 0);
});
```
```css hidden
.ex { min-height: 11rem; padding: var(--space-4) var(--space-3); border-bottom: var(--rule-hair); }
.ex > h3 { margin-top: 0; }
#rail .ex { min-height: 9rem; }
```

## When to use

- On a page with four or more sections that readers move between: a dashboard, a long report, a reference page.
- As a row at the top of a dashboard, and for any page on a phone. As a column beside a report on wide screens.

## When not to use

- For links to other pages. Use a [navbar](page:components/navbar) or a [side navigation](page:components/side-nav).
- To show one part and hide the rest. Use [tabs](page:components/tabs).
- On a page that fits in two or three screens. The headings are enough.

## A row at the top

`bb-toc--row` is one line that scrolls sideways when it doesn't fit, with a fade at the edge where there is more. `toc()` keeps the marked link in view. Add `bb-toc--sticky` to keep the row at the top; jumps then stop just below it.

Put it inside the page's main column, after the header. A sticky row stays only as long as the element around it is on screen, and it can't stick inside anything with `overflow: hidden`.

```html
<main class="bb-container">
  <header class="bb-head bb-head--compact">…</header>
  <nav class="bb-toc bb-toc--row bb-toc--sticky" aria-label="On this page">
    <ul><li><a href="#margins">Margins</a></li><li><a href="#map">Precinct map</a></li></ul>
  </nav>
  <section id="margins">…</section>
  <section id="map">…</section>
</main>
```

### With the page's name

A `bb-toc__title` in a row stays at the left while the links scroll. Use it for a short name that should stay in sight, such as a bill number.

```html demo
<nav class="bb-toc bb-toc--row" aria-label="Bill sections" style="max-width: 26rem">
  <p class="bb-toc__title">SB 1349</p>
  <ul>
    <li><a href="#when-to-use" aria-current="true">Timeline</a></li>
    <li><a href="#when-to-use">Amendments</a></li>
    <li><a href="#when-to-use">Record votes</a></li>
    <li><a href="#when-to-use">Vote matrix</a></li>
    <li><a href="#when-to-use">Members</a></li>
    <li><a href="#when-to-use">Bill text</a></li>
  </ul>
</nav>
```

## A column beside the text

The column is the plain form. Leave the list out and `toc()` fills it from the headings. A long heading wraps; give it a shorter link with `data-toc`. On a phone there is no room beside the text, so the list goes above it and stays there.

```html demo flush
<div id="rail" style="height: 18rem; overflow: auto; padding: var(--space-4)" tabindex="0" role="region" aria-label="Example report">
  <div class="with-rail">
    <nav class="bb-toc bb-toc--sticky" aria-label="Report sections" id="column"><p class="bb-toc__title">On this page</p></nav>
    <div>
      <section class="ex"><h3 id="y-remade">How wind and solar remade the Texas grid</h3><p>Together they now make about a third of the power.</p></section>
      <section class="ex"><h3 id="y-coal" data-toc="Coal">Coal fell by more than half as gas, wind and solar took its place</h3><p>Plants closed and the rest ran less.</p></section>
      <section class="ex"><h3 id="y-summer">Summer evenings</h3><p>Demand stays high after the sun goes down.</p></section>
      <section class="ex"><h3 id="y-sources">Sources</h3><p>ERCOT fuel mix reports.</p></section>
    </div>
  </div>
</div>
```
```js run
import { toc } from "./dist/1.2/bluebonnet-report.js";

const pane = document.getElementById("rail");
toc(document.getElementById("column"), { headings: "h3[id]", root: pane, scroller: pane });
```
```css demo
.with-rail { --bb-toc-top: var(--space-4); display: grid; grid-template-columns: 12rem minmax(0, 1fr); gap: var(--space-5); }
@media (max-width: 600px) {
  .with-rail { grid-template-columns: minmax(0, 1fr); }
  .with-rail .bb-toc { position: static; }
}
```

On a page the default is every `h2` with an `id` inside `<main>`. Any element works: `headings: "main section[data-toc]"` lists the sections of a dashboard by the short names you gave them.

## With something else pinned

When another bar is stuck to the top, set `--bb-toc-top` on `:root` to its height. The row sticks below it, jumps stop below both, and `toc()` marks the right section. A sticky [controls bar](page:components/controls-bar#controls-that-stay-at-the-top) is an example.

```css
:root { --bb-toc-top: 3.5rem; }
```

For a column, which sets no scroll padding, tell `toc()` the height in pixels with `offset`, or give `<html>` a `scroll-padding-top`.

## What it does by itself

- **Hidden sections.** A link hides while its section has `hidden` or isn't drawn, and comes back with it. A link into a closed `<details>` stays, because browsers open the details when a link leads into it.
- **Sections side by side.** They start at the same height, so the one the reader picked is marked, or the first.
- **A short last section.** At the bottom of the page the last section is marked, or the one the reader picked, even if it never got to the top.
- **Order.** The mark follows the page, not the order of the links.
- **Content drawn later.** It checks again when the page changes height.

Written by hand with no script, the links work and nothing is marked. So a page opened from disk still has its navigation.

## With filters in the address

The links change the `#` part of the address. If the page keeps its view there with `urlState(defaults, { hash: true })`, a jump would wipe it. Keep the view in the query string, which is the default.

## Accessibility

- A `<nav>` with an `aria-label` that says what it is: "On this page", or "Dashboard sections".
- Plain links in a list, so Tab, Enter and the back button work. In a row, a link that takes the focus scrolls into view.
- The section being read has `aria-current="true"`, shown by a bar as well as color.
- The row is 40px tall and is left out in print.

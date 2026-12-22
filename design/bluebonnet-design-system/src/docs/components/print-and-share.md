---
title: Print and share
summary: What happens on paper, and the card, link and image a page is passed around with.
keywords: printing, pdf, paper, handout, og:image, social card, open graph, preview, link, screenshot, permalink
classes: bb-noprint, bb-og
js: bluebonnet-report.js: printReady
related: components/copy-and-download, components/sources, helpers/url-state, components/report-layout, charts/figure
---

```html thumb
<div style="width:200px;height:105px;overflow:hidden;box-shadow:var(--shadow-1)"><div class="bb-og" style="zoom:.1667"><div class="bb-og__kicker">Census · Texas</div><div class="bb-og__title">Texas grew by 4 million people in ten years</div><div class="bb-og__foot"><div><span class="bb-og__figure">15.9%</span></div><div>Aug 20, 2021</div></div></div></div>
```

```html demo open
<div class="bb-noprint" style="margin-bottom: var(--space-3)">
  <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" id="print-page">Print</button>
</div>
<details class="bb-methods">
  <summary>How we did this</summary>
  <div class="bb-methods__body"><p>Growth is the 2020 count less the 2010 count, divided by the 2010 count.</p></div>
</details>
```
```js run
import { printReady } from "./dist/1.2/bluebonnet-report.js";

printReady(); // folded sections open for the printout and close again after
document.getElementById("print-page").addEventListener("click", () => print());
```

## When to use

- `printReady()` on every report that folds its methods or its data tables.
- `.bb-noprint` on anything that is only useful on a screen.
- A social card for any page you expect people to pass around.

## When not to use

- For a page laid out for one sheet of paper. Start from the [brief template](root:templates/brief.html).
- To give someone the numbers. Offer a [CSV](page:components/copy-and-download).

## What printing does

You get this with no work, on any page that links the stylesheet:

- White paper and the light palette, whatever theme is on screen.
- Navigation, controls, chart tools, toasts, pagination, download links and the ↩ links in the sources are left out.
- Figures, tables, stat rows, takeaways and caveats don't split across pages, and a heading stays with what follows it.
- A table that scrolls on screen prints in full.
- Each link in the [sources](page:components/sources) prints its address after it.
- Margin notes print as asides under their paragraph.

Two things are up to you: call `printReady()`, and put `.bb-noprint` on your own buttons. Check the result with your browser's print preview.

### See it without printing

The button sends the same signal the browser does before and after it prints.

```html demo
<button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" id="print-sim" aria-pressed="false">Simulate printing</button>
<details class="bb-methods"><summary>How we did this</summary><div class="bb-methods__body"><p>A county shrank if its 2020 count is lower, by any amount.</p></div></details>
<details class="bb-methods"><summary>Data table</summary><div class="bb-methods__body"><p>Harris 4,731,145. Dallas 2,613,539. Tarrant 2,110,640.</p></div></details>
```
```js run
const sim = document.getElementById("print-sim");
sim.addEventListener("click", () => {
  const on = sim.getAttribute("aria-pressed") !== "true";
  dispatchEvent(new Event(on ? "beforeprint" : "afterprint"));
  sim.setAttribute("aria-pressed", String(on));
});
```

## Social card

`.bb-og` is a fixed 1200 × 630 px card, the size sites use when they preview a link. It is drawn smaller here.

```html demo closed flush
<div class="card-fit">
  <div class="bb-og">
    <p class="bb-og__kicker">Census · Texas</p>
    <p class="bb-og__title">Texas grew by 4 million people in ten years</p>
    <div class="bb-og__foot">
      <div><span class="bb-og__figure">15.9%</span><br>growth, 2010 to 2020</div>
      <div style="text-align: right">U.S. Census Bureau<br>Aug 20, 2021</div>
    </div>
  </div>
</div>
```
```css hidden
.card-fit { container-type: inline-size; }
.card-fit > .bb-og { zoom: .24; margin-inline: auto; }
@container (min-width: 22rem) { .card-fit > .bb-og { zoom: .29; } }
@container (min-width: 37.5rem) { .card-fit > .bb-og { zoom: .5; } }
@container (min-width: 45rem) { .card-fit > .bb-og { zoom: .6; } }
```

1. Copy the [card template](root:templates/og-card.html) and put in your topic, finding and one figure.
2. Open it in a window at least 1200 px wide and take a screenshot of the card.
3. Save it beside the page and name it in the page's `<head>`. The address has to be complete, with the domain.

```html
<meta property="og:title" content="Texas grew by 4 million people in ten years">
<meta property="og:description" content="143 of its 254 counties lost people all the same.">
<meta property="og:image" content="https://example.com/census/og-card.png">
<meta name="twitter:card" content="summary_large_image">
```

- The title is the finding, in about 60 characters. It breaks at about 18 a line.
- One figure. A card is seen at a third of its size, so leave out anything smaller than the text in the foot.

## Other ways to share

- **A link to this view.** Keep the filters in the address with [`urlState()`](page:helpers/url-state) and add a [`copyLink()`](page:components/copy-and-download) button.
- **A picture of a chart.** [`figureTools()`](page:charts/figure) adds buttons that save a figure as a PNG with its title and source, and its data as a CSV.
- **The rows on screen.** [`downloadCSV()`](page:components/copy-and-download) saves them.

## Accessibility

- Printing keeps what doesn't depend on color: names, numbers, signs. Check a chart in black and white before you hand it out.
- A social card is a picture. Say the same thing in `og:title` and `og:description`, and add `og:image:alt`.
- Don't hide something with `.bb-noprint` that the text refers to.

---
title: Accessibility
summary: Contrast for every color pair, and what a page still has to do itself.
keywords: a11y, contrast, WCAG, AA, screen reader, keyboard, focus, colorblind, alt text, aria, reduced motion, bb-sr-only
classes: bb-sr-only
track: bb-sr-only
related: foundations/color, foundations/states, charts/choosing-colors, foundations/writing
---

Components handle contrast, focus rings, target size and reduced motion. The rest depends on what you put in them.

## What your page has to do

- **Name things.** One `<h1>`, then headings in order. A visible label on every field. An `aria-label` on a button with only an icon.
- **Don't rely on color.** Add a word, a letter, a sign or a pattern. Status, parties, gains and losses, and chart series all need it.
- **Describe each chart.** The title says the finding. The `aria-label` on the plot says what it draws. A [data table](page:charts/figure) under it gives the numbers to everyone.
- **Work from the keyboard.** Use `<button>` for actions and `<a href>` for places. What a pointer can hover, a key should reach.
- **Leave the focus ring on.**
- **Let text grow.** Don't fix the height of a box with text in it. Check the page at 200% zoom and at 375px wide.
- **Set the language:** `<html lang="en">`.

## Contrast, checked live

Every pair the components use, worked out from the colors on this page. Pick another palette in the header to check that one.

<div id="contrast"><p>This table is drawn by a script. If it stays empty, open the page through a web server.</p></div>

```js run hidden
import { contrastTable } from "./docs/tokens.js";
contrastTable(document.getElementById("contrast"));
```

When you mix your own pair, check it the same way: 4.5 to 1 for text, 3 to 1 for the edges of controls and for marks in a chart. On a fill that comes from data, [`.bb-on-swatch`](page:foundations/color#text-on-a-color) picks readable text for you.

## Text for screen readers only

`.bb-sr-only` hides text from the screen and keeps it for a screen reader. Use it when the screen makes something obvious that the markup doesn't. Prefer visible text when it helps everyone.

```html demo
<table class="bb-table">
  <thead><tr><th>County</th><th class="bb-num">Reports</th><th><span class="bb-sr-only">Open</span></th></tr></thead>
  <tbody><tr><td>Llano</td><td class="bb-num">41</td><td><a href="#">Open<span class="bb-sr-only"> Llano County</span></a></td></tr></tbody>
</table>
```

## Telling people something changed

A sighted reader sees a count change after a filter. Put the count in an element with `role="status"` and a screen reader says it. [Toasts](page:components/toast) and [alerts](page:components/alert) do this on their own.

```html
<p role="status">14 of 254 counties</p>
```

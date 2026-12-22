---
title: Space, rules and shape
nav: Space, rules, shape
summary: The steps for gaps, the lines that separate things, corners, shadows and control heights.
keywords: spacing, gap, padding, margin, radius, corners, border, hairline, shadow, elevation, control height, bb-rule
classes: bb-rule
track: bb-rule
related: foundations/layout, foundations/states, foundations/typography
---

```js run hidden
import { scaleTable } from "./docs/tokens.js";
for (const f of ["spacing", "rule", "radius", "size", "shadow"]) scaleTable(document.getElementById(`t-${f}`), f);
```

## Space

Steps of 4px. Lay out groups with flex or grid and a `gap` from this list, rather than margins on each item. Click a name to copy it.

```html demo
<div style="display:flex;flex-wrap:wrap;gap:var(--space-2)">
  <button class="bb-btn bb-btn--secondary" type="button">County</button>
  <button class="bb-btn bb-btn--secondary" type="button">District</button>
</div>
```

<div id="t-spacing"><p>These tables are drawn from tokens.json. If they stay empty, open the page through a web server.</p></div>

## Rules

Separate things with lines, not boxes. The weight says what kind of break it is: heavy opens a table or a group of figures, thin closes it, a hairline sits between rows, and the double rule closes a report header once per page. Use the tokens rather than writing a border yourself.

```html demo
<p>Rainfall was below normal in every month.</p>
<hr class="bb-rule">
<p>The reservoirs tell a different story.</p>
```

<div id="t-rule"></div>

## Corners

Nearly square. Nothing on the page is rounder than 4px, apart from radio buttons, dots and pill chips.

<div id="t-radius"></div>

## Control heights

Fields, buttons and toolbars take their height from three properties, so controls in a row line up. [Compact density](page:foundations/states#density) lowers all three.

<div id="t-size"></div>

## Shadows

Only for things that float above the page. A [panel](page:components/panel) or [card](page:components/card) has a line around it instead.

<div id="t-shadow"></div>

---
title: Color
summary: Which color to use for what: text, surfaces, actions, status, parties and text on a color.
keywords: tokens, swatches, brand, accent, highlight, status, success, warning, danger, democrat, republican, party, dark mode, contrast, aliases, bluebonnet, paintbrush, firewheel, winecup
classes: bb-on-swatch
track: bb-on-swatch
related: foundations/palettes, charts/choosing-colors, foundations/accessibility, patterns/party-results
---

```css hidden
.flowers { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 2px; margin-bottom: var(--space-5); border-radius: var(--radius-md); overflow: hidden; }
.flowers > div { display: flex; flex-direction: column; justify-content: flex-end; min-height: 11rem; padding: var(--space-4); font: var(--text-control); font-weight: 400; }
.flowers b { font: var(--text-h3); }
@media (max-width: 40rem) { .flowers { grid-template-columns: 1fr 1fr 1fr; } .flowers > div { min-height: 7rem; padding: var(--space-3); } .flowers > div:first-child { grid-column: 1 / -1; } .flowers b { font-size: 17px; } }
.dots { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.dots .bb-on-swatch { display: grid; place-items: center; width: 36px; height: 36px; border-radius: var(--radius-pill); background: var(--bb-swatch); font: var(--text-ui); font-weight: 600; }
```

<div class="flowers">
<div style="background:var(--brand-fill);color:var(--on-brand-fill)"><b>Brand</b>Links, primary buttons, focus, the selected tab</div>
<div style="background:var(--accent-fill);color:var(--on-accent-fill)"><b>Accent</b>One thing per screen</div>
<div style="background:var(--highlight);color:var(--on-highlight)"><b>Highlight</b>Fills only</div>
<div style="background:var(--accent-2);color:var(--surface-raised)"><b>Accent 2</b>Visited links</div>
</div>

Blue does the work. The other three are accents: on any one screen, the brand color should outweigh them combined.

## Use the token, not the hex

Every color is a custom property with a value for light and one for dark. Name the job, and the theme and [palette](page:foundations/palettes) take care of the rest.

```css
.my-note {
  color: var(--ink-muted);
  background: var(--surface-raised);
  border: 1px solid var(--line);
}
```

In the tables below, click a name to copy it as `var(--name)`, or a value to copy the hex. Where there are two values, light comes first, then dark. They are the ones on this page now, so they change with the palette in the header.

```js run hidden
import { colorTable, strip } from "./docs/tokens.js";
const $ = (id) => document.getElementById(id), seq = (p, n) => Array.from({ length: n }, (_, i) => `${p}-${i + 1}`);
colorTable($("t-surfaces"), ["surface", "surface-raised", "surface-sunken", "line", "line-strong"]);
colorTable($("t-text"), ["ink", "ink-muted", "link-visited"]);
colorTable($("t-brand"), ["brand", "brand-deep", "brand-soft", "on-brand", "brand-fill", "brand-fill-deep", "on-brand-fill", "accent", "accent-soft", "on-accent", "accent-fill", "on-accent-fill", "highlight", "on-highlight", "accent-2"]);
colorTable($("t-status"), ["success", "success-soft", "warning", "warning-soft", "danger", "danger-soft", "on-danger"]);
colorTable($("t-party"), ["party-dem", "party-rep", "party-dem-text", "party-rep-text", "on-party"]);
colorTable($("t-map"), ["map-land", "map-water", "map-road", "map-boundary", "map-label"]);
colorTable($("t-story"), ["chart-focus", "chart-context", "chart-band", "chart-annotation", "chart-other"]);
strip($("s-series"), seq("chart", 8), { gap: true });
strip($("s-seq"), seq("chart-seq", 7));
strip($("s-div"), seq("chart-div", 7));
```

## Surfaces and lines

- The page is `surface`. Fields, menus, dialogs and [panels](page:components/panel) are `surface-raised`. Code and folded methods are `surface-sunken`.
- In a report, don't give a section its own fill. Separate it with a [rule](page:foundations/space#rules) and space.
- `line` is only for decoration. Anything a person operates has a `line-strong` edge, which holds 3 to 1.

<div id="t-surfaces"><p>These tables are drawn from tokens.json. If they stay empty, open the page through a web server.</p></div>

## Text

Body text is `ink`. Captions, hints and sources are `ink-muted`. Both hold at least 4.5 to 1 on all three surfaces, in every palette. A visited link takes its own color: a bluebonnet's white spot turns wine red once a bee has been to it, and links do the same.

<div id="t-text"></div>

## Brand and accents

- `brand` is the only color for primary actions, links, the selected tab and the focus ring. Use `brand-deep` for the hover and pressed look, `brand-soft` behind selected rows.
- `brand-fill` is the brand as a fill: the primary button, a checked box, and the picked chip, segment or page. It is the same color as `brand` except in the light themes of Barton Springs, Aspen and Columbine, where the fill is a bright green, gold or periwinkle and `brand` is a darker color that can be read as text. Pair it with `on-brand-fill`, and use `brand-fill-deep` for its hover.
- `accent` is one highlighted action or marker per screen. It never means an error.
- `accent-fill` is the accent as a fill: the accent button and the short bar above a kicker. It is the same color as `accent` except in Big Sky, where the fill is yellow and `accent` is navy (gold in the dark theme) so it can be read as text, and in Centennial, where the fill is the flag's red and `accent` is a darker or paler one. Pair it with `on-accent-fill`.
- `highlight` is a fill with `on-highlight` text, never a text color.
- Text on a fill uses that fill's own `on-` token. In the dark theme the fills get lighter and the text on them turns dark, so white is not always right.

<div id="t-brand"></div>

### Older names

Pages written before palettes use flower names. They still work and point at the roles above. New code uses the roles.

| Role | Older name |
| --- | --- |
| `brand`, `brand-deep`, `brand-soft`, `on-brand` | `bluebonnet`, `bluebonnet-deep`, `bluebonnet-soft`, `on-bluebonnet` |
| `accent`, `accent-soft`, `on-accent` | `paintbrush`, `paintbrush-soft`, `on-paintbrush` |
| `highlight`, `on-highlight` | `firewheel`, `on-firewheel` |
| `accent-2` | `winecup` |

## Status

Good, careful and bad have their own colors, the same in every palette, each with a soft ground. Always add an icon or a word, because the color alone doesn't reach every reader.

```html demo row
<span class="bb-badge bb-badge--success"><span class="bb-badge__dot"></span>Open</span>
<span class="bb-badge bb-badge--warning"><span class="bb-badge__dot"></span>Low water</span>
<span class="bb-badge bb-badge--danger"><span class="bb-badge__dot"></span>Closed</span>
```

<div id="t-status"></div>

## Parties

Party colors belong to the data, so no palette changes them. Fill bars, dots and map areas with `party-dem` and `party-rep`. Write numbers and names in the `-text` versions, which are readable on every surface. Always add a letter or a word, and never let `chart-1` and `chart-2` stand in for the parties: those change with the palette. These are the 2024 presidential results in Texas. [Election results](page:patterns/party-results) has more.

```html demo row
<span class="bb-badge bb-badge--dem">DEM</span>
<span class="bb-badge bb-badge--rep">REP</span>
<b style="color:var(--party-dem-text)">D 42.5%</b>
<b style="color:var(--party-rep-text)">R 56.1%</b>
```

<div id="t-party"></div>

## Text on a color

When a number sits on a color that comes from data, `.bb-on-swatch` picks black or white, whichever reads better, at 4.5 to 1 or more on any solid color. It follows the theme and palette. In SVG, put it on the `<g>` and give the text `fill="currentColor"`.

```html demo
<div class="dots">
  <span class="bb-on-swatch" style="--bb-swatch:var(--chart-1)">1</span>
  <span class="bb-on-swatch" style="--bb-swatch:var(--chart-2)">2</span>
  <span class="bb-on-swatch" style="--bb-swatch:var(--chart-3)">3</span>
  <span class="bb-on-swatch" style="--bb-swatch:var(--chart-4)">4</span>
  <span class="bb-on-swatch" style="--bb-swatch:var(--chart-10)">5</span>
</div>
```
```css demo
.dots { display: flex; gap: var(--space-2); }
.dots .bb-on-swatch { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: var(--bb-swatch); }
```

## Charts and maps

Data has its own colors, picked so neighbors stay apart for colorblind readers. Don't paint data with the interface colors. [Choosing chart colors](page:charts/choosing-colors) says which to use when.

<p>Series, in order</p>
<div id="s-series"></div>

<p>Low to high</p>
<div id="s-seq"></div>

<p>Around a center</p>
<div id="s-div"></div>

<p>One series that matters, and what stands around it</p>
<div id="t-story"></div>

<p>The base map</p>
<div id="t-map"></div>

## The dark theme

A night sky over the same field: grounds go blue-black and each color lightens so it still reads as text. Reports print in light whatever the screen shows. A [theme switch](page:components/theme-switch) lets the reader choose; without one, the page follows their system.

To force one theme on the page or on part of it:

```html
<html lang="en" data-theme="light">
```

---
title: Palettes
summary: Twenty-five sets of colors for the same components. Each has light and dark, chart colors, ramps and map colors.
keywords: theme, data-palette, crude, grid, docket, newsprint, blueprint, chisos, pecan, marfa, ballot, capitol, homecoming, piney woods, marquee, harvest, prairie, big sky, beautyberry, fiesta, barton springs, primrose, aspen, columbine, centennial, colorado, print, colorblind, colors
related: foundations/color, charts/choosing-colors, get-started/editor-themes, get-started/contributing
---

```css hidden
.docs-main ul.pals { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr)); gap: var(--space-8) var(--space-6); max-width: none; margin: var(--space-4) 0 0; padding: 0; list-style: none; }
.pal { margin: 0; scroll-margin-top: var(--space-4); }
.pal__pair { display: grid; grid-template-columns: 1fr 1fr; border: var(--rule-hair); border-radius: var(--radius-md); overflow: hidden; }
.pal__half { display: grid; gap: var(--space-2); padding: var(--space-3); background: var(--surface); color: var(--ink); font: 600 15px/20px var(--font-display); }
.pal__text span { font: var(--text-caption); color: var(--ink-muted); }
.pal__fills { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 2px; height: 28px; }
.pal__half .strip { height: 12px; }
.pal__head { display: flex; align-items: center; gap: var(--space-2); margin: var(--space-3) 0 var(--space-1); }
.docs-main .pal__head h3 { margin: 0; }
.pal__head .bb-btn { margin-left: auto; }
.pal p { margin: 0; font: var(--text-small); color: var(--ink-muted); }
.specs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: var(--space-3); }
.spec { display: grid; gap: var(--space-4); align-content: start; min-width: 0; padding: var(--space-4); background: var(--surface); color: var(--ink); border: var(--rule-hair); border-radius: var(--radius-md); }
.spec p.text-label { margin: 0 0 var(--space-1); color: var(--ink-muted); }
.spec .strip { height: 20px; }
.spec__roles { display: grid; grid-template-columns: repeat(auto-fill, minmax(4.75rem, 1fr)); gap: var(--space-3) var(--space-2); font: var(--text-caption); font-size: 12px; line-height: 15px; }
.spec__roles > div { min-width: 0; }
.spec__roles i { display: block; height: 28px; margin-bottom: 3px; border: var(--rule-hair); border-radius: var(--radius-sm); }
.spec__roles b { display: block; font-weight: 600; }
.spec__roles code { padding: 0; background: none; font-size: 11px; color: var(--ink-muted); }
.spec p.spec__note { margin: var(--space-1) 0 0; font: var(--text-caption); color: var(--ink-muted); }
.spec__two { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); }
.spec__map { display: block; width: 100%; height: 92px; border: var(--rule-hair); border-radius: var(--radius-sm); }
```

Link the palette after the main stylesheet and name it on `<html>`. Nothing else on the page changes: every component already reads the [color roles](page:foundations/color#brand-and-accents). Light, dark and following the system keep working inside it.

```html
<html lang="en" data-palette="crude">
<link rel="stylesheet" href="dist/1.2/bluebonnet.css">
<link rel="stylesheet" href="dist/1.2/palettes/crude.css">
```

## Choose one

Pick by subject. If nothing fits, stay with Bluebonnet.

| The page is about | Use |
| --- | --- |
| Elections and anything with two parties | Ballot: the party colors are the only strong ones on the page |
| The legislature, agencies, budgets | Capitol, or Docket for courts and records |
| Oil and gas; power and live feeds | Crude; Grid |
| Schools | Homecoming |
| Farms, history, small towns | Harvest, Pecan |
| Parks, water, land | Piney Woods, Prairie |
| Springs, rivers, swimming | Barton Springs |
| Gardens, native plants, health, libraries | Beautyberry |
| Food, festivals, San Antonio | Fiesta |
| Family history, faith, memoir | Primrose |
| Colorado: water, land, mountains, and maps with party colors | Aspen |
| Colorado: wildflowers, trails, mountain towns | Columbine |
| Colorado: state government and history, but not elections | Centennial |
| Weather, travel, flying | Big Sky |
| How something works, diagrams | Blueprint |
| Maps and 3D, dark first | Marfa |
| Music, events, games, dark first | Marquee |
| A handout for a black-and-white printer | Print |

## Every palette

Each card shows the palette in light and dark: the brand, accent, highlight and second accent, then the first eight chart colors, then the low-to-high ramp. **Try it** puts this whole site in it, as the picker in the header does.

<ul class="pals" id="pals"><li>These cards are drawn from tokens.json. If they stay empty, open the page through a web server.</li></ul>

```js run hidden
import { paletteCards, paletteSpec } from "./docs/tokens.js";
paletteCards(document.getElementById("pals"));
paletteSpec(document.getElementById("spec"));
```

## The whole palette

The palette this site is in now, with its values. Pick another above to see it here.

<div class="specs" id="spec"></div>

## What changes and what stays

- **Changes:** surfaces, lines, text, the brand and accent roles, chart series and ramps, the base map, code colors, and the tint of shadows.
- **Stays:** `success`, `warning` and the party colors. `danger` stays too, except where a palette's brand would be mistaken for it: Fiesta makes it a burnt orange, and Primrose an orange in the dark theme.
- **Charts:** `chart-1` is the palette's brand (its `brand-fill`, if it sets one) and `chart-2` its accent (its `accent-fill`, if it sets one). The low-to-high ramp runs in the brand color, the two-sided ramp from accent to brand.
- **Canvas, 3D and tile maps** read colors once. Redraw them with [`onThemeChange()`](page:helpers/theme-and-size), which also fires when the palette changes.
- **Print** has grays for its first four series. Past four, use patterns or labels.
- **Editors and terminals:** each palette also comes as a [code theme](page:get-started/editor-themes).

## One part of a page

`data-palette` works on any element, and the innermost one wins. `data-palette="bluebonnet"` brings a section back to the default. For a page that switches between palettes, link `palettes/all.css`, which holds them all.

```html demo
<section data-palette="docket" style="padding:var(--space-4);background:var(--surface);color:var(--ink)">
  <p>This section is in Docket. <a href="#">Its links</a> and buttons follow.</p>
  <button class="bb-btn bb-btn--primary" type="button">Open the filing</button>
</section>
```

## How the colors are checked

A palette ships only when `palettes.py` passes it, in both themes. Text pairs need 4.5 to 1 and control edges 3 to 1. Chart colors that sit next to each other must stay apart for full color vision and for the two common kinds of red-green color blindness. Among any two of the first eight, some pairs do look alike to some readers, in Bluebonnet too. That is why the order matters: use series colors in order. [Contributing](page:get-started/contributing#add-a-palette) covers making a new one.

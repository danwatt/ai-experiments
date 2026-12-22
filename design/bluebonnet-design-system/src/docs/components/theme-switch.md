---
title: Theme switch
summary: Auto, Light and Dark buttons that remember the reader's choice and apply it before the page paints.
keywords: dark mode, light mode, color scheme, appearance, night, toggle
classes: bb-theme
js: bluebonnet-report.js: themeToggle
track: bb-theme-key, themeToggle, bluebonnet-theme.js
related: components/segmented, components/report-header, components/navbar, helpers/theme-and-size, foundations/palettes
---

```html thumb
<div class="bb-seg"><button aria-pressed="false">Auto</button><button aria-pressed="true">Light</button><button aria-pressed="false">Dark</button></div>
```

```html demo nocode flush
<iframe title="A page with a theme switch" style="display: block; width: 100%; height: 12rem; border: 0" srcdoc='<!doctype html><html lang="en" style="overflow: hidden"><link rel="stylesheet" href="./dist/1.2/bluebonnet.css"><div class="bb-container"><header class="bb-head bb-head--compact"><div class="bb-seg bb-head__tools" data-bb-theme-key="bluebonnet-docs-example"></div><script src="./dist/1.2/bluebonnet-theme.js"></script><h1 class="bb-head__title">Texas power by the hour</h1><p class="bb-head__dek">The switch changes this frame only.</p></header></div></html>'></iframe>
```

```html
<header class="bb-head bb-head--compact">
  <div class="bb-seg bb-head__tools" data-bb-theme-key="my-page-theme"></div>
  <script src="./dist/1.2/bluebonnet-theme.js"></script>
  <h1 class="bb-head__title">Texas power by the hour</h1>
</header>
```

The plain script goes straight after the element. It draws the buttons and applies the saved theme while the page is still loading, so nothing flashes. It handles the clicks too, so a page needs nothing else, even one opened from disk.

## When to use

- On every page that stands alone: a report, a dashboard, a tool.
- First in the [report header](page:components/report-header) with `bb-head__tools`, which puts it at the top right, or in `bb-nav__end` of a [navbar](page:components/navbar).

## When not to use

- On a page inside another page, such as an embedded chart. Let it follow the page around it.
- On a page with only one look, such as a social card. Set `data-theme` on `<html>` and leave the switch out.
- For another preference, such as density. [`prefToggle()`](page:components/segmented#a-choice-the-page-remembers) is the same switch for any attribute.

## Colors that need redrawing

Everything styled with the tokens follows by itself. A canvas, a 3D scene or a chart drawn with resolved colors has to be drawn again. Call `themeToggle()` with an `onChange`: it takes the buttons over from the plain script, and also runs when the system switches while the reader is on Auto. Use the same key in both.

```js
import { themeToggle } from "./dist/1.2/bluebonnet-report.js";

themeToggle(document.querySelector("[data-bb-theme-key]"), { key: "my-page-theme", onChange: drawMap });
```

If the code that draws doesn't own the switch, use [`onThemeChange()`](page:helpers/theme-and-size). It hears any change, whatever made it.

## A page that starts dark

`data-bb-theme-default` is the theme before the reader picks one. It isn't saved, so a reader who never touches the switch gets the new default if you change it.

```html
<div class="bb-seg" data-bb-theme-key="night-map-theme" data-bb-theme-default="dark"></div>
<script src="./dist/1.2/bluebonnet-theme.js"></script>
```

## Choosing the key

The key names the choice in the reader's browser. Use one key for pages that belong together, so they share it. Use a different one for each separate project on the same address, or they will change each other.

## Accessibility

- The group is named "Color theme". Set your own `aria-label` to change it.
- Three buttons with `aria-pressed`, and the arrow keys move between them.
- Auto follows the system setting, and is the start for everyone. Don't take it out.

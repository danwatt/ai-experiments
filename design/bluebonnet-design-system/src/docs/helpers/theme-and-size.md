---
title: Theme and size
summary: Read a color from script, and draw again when the theme, the palette or the width changes.
keywords: dark mode, isDark, css variable, custom property, canvas, webgl, resize, redraw, prefers-color-scheme, palette, breakpoint
js: bluebonnet-report.js: cssVar, isDark, onThemeChange, onResize
related: components/theme-switch, foundations/color, foundations/palettes, explainers/canvas, charts/choosing-colors
---

HTML and SVG follow the theme by themselves when you color them with `var(--chart-1)`. A canvas or a 3D scene can't: it needs the color itself, read once and read again when it changes. It also has to be told its width. These four functions do that.

Switch the theme or the palette at the top of this page, or make the window narrower, and the canvas is drawn again.

```html demo
<canvas id="canvas" height="150" style="display: block; width: 100%" role="img" aria-label="Power generated in ERCOT in 2025, in billion kilowatt-hours: gas 200.6, wind 114.9, solar 67.8, coal 63.0, nuclear 41.9"></canvas>
<p class="bb-chart__note" id="log"></p>
```
```js run
import { cssVar, isDark, onThemeChange, onResize, fmt } from "./dist/1.2/bluebonnet-report.js";

const rows = [["Gas", 200.6], ["Wind", 114.9], ["Solar", 67.8], ["Coal", 63.0], ["Nuclear", 41.9]];
const canvas = document.getElementById("canvas"), log = document.getElementById("log");

function draw(why) {
  const w = canvas.clientWidth, h = 150, sharp = devicePixelRatio || 1;
  canvas.width = Math.round(w * sharp);
  canvas.height = Math.round(h * sharp);
  const g = canvas.getContext("2d");
  g.scale(sharp, sharp);
  g.font = `14px ${cssVar("--font-ui")}`;
  g.textBaseline = "middle";
  const left = 60, room = w - left - 48;
  rows.forEach(([name, v], i) => {
    const y = (i + 0.5) * (h / rows.length), len = (v / rows[0][1]) * room;
    g.fillStyle = cssVar(name === "Solar" ? "--chart-focus" : "--chart-context");
    g.fillRect(left, y - 7, len, 14);
    g.fillStyle = cssVar("--ink");
    g.fillText(name, 0, y);
    g.fillText(fmt.num(v, { digits: 1 }), left + len + 6, y);
  });
  log.textContent = `Drawn on ${why}. ${isDark() ? "Dark" : "Light"} theme, ${w}px wide, --chart-focus is ${cssVar("--chart-focus")}.`;
}
draw("load");
onThemeChange(() => draw("a theme change"));
onResize(() => draw("a new width"));
```

## Which one to use

| When | Use |
| --- | --- |
| A canvas or a library needs a color, a font or a size | `cssVar("--chart-1")` |
| A picture, a map style or a blend differs in the dark | `isDark()` |
| Something was drawn with resolved colors | `onThemeChange(fn)` |
| Something was laid out from a width | `onResize(fn)` |

Try CSS first. `var()` in an SVG element's `style`, `light-dark()`, a container query or a grid often removes the need for any of them.

## Colors

`cssVar()` reads the value where the page is now, so call it while you draw and don't keep the result. It returns text, with no conversion: a hex color, a font stack, `"16px"`.

A section with its own palette has its own values. Pass an element in it as the second argument:

```js
cssVar("--chart-1", document.querySelector('[data-palette="crude"]'));
```

`isDark()` looks at `data-theme` on `<html>`, which the [theme switch](page:components/theme-switch) sets, and then at the system's setting.

## Changes

`onThemeChange()` calls your function when any of these changes: the system's setting, `data-theme`, or `data-palette` on `<html>`. The new values are ready by then.

`onResize()` waits until the width has held still for 150 milliseconds, and ignores changes of 40 pixels or less. A phone's address bar sliding away changes only the height, so it doesn't count. To follow one box, and not the window, use the browser's `ResizeObserver`.

Both return a function that stops them. Call it when you take the drawing off the page:

```js
const stop = onThemeChange(draw);
// later
stop();
```

## What already does this

- [Charts](page:charts) drawn with `chart()`, the [base maps](page:maps/base-map) and the HTML components follow both by themselves.
- [`canvasStage()`](page:explainers/canvas) follows its own width. Colors are up to you: `canvasColors()` reads all the tokens at once, from `onThemeChange()`.
- [MapLibre](page:maps/maplibre) maps follow the theme with `followTheme(map)`. [Leaflet](page:maps/leaflet) swaps its background, but your own marks need `onThemeChange()`.

`bluebonnet-tiles.js` has its own copy of `onThemeChange()`, so a page with only a map doesn't need a second file.

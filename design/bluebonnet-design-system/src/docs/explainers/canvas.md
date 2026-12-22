---
title: Drawing on a canvas
nav: Canvas
summary: Helpers for hand-drawn canvas pictures: a sharp stage, token colors, text, shapes, map views and easing.
keywords: canvas, animation, camera, zoom, easing, tween, retina, dpr, hidpi, halo, callout, map, explainer, deep link
js: bluebonnet-canvas.js: canvasStage, canvasColors, rgba, canvasFont, canvasText, canvasPath, canvasDot, canvasLine, canvasCard, canvasPanel, canvasPill, bounds, fitView, lerpView, project, clamp, lerp, ramp, smooth, easeOut, easeInOut, span, seekFromURL
related: explainers/player, helpers/theme-and-size, helpers/geometry, charts/hand-drawn
---

```html thumb
<svg viewBox="0 0 208 100" style="width:13rem" aria-hidden="true"><rect width="208" height="100" rx="4" style="fill:var(--surface-sunken)"/><path d="M14 70 40 24 92 16 128 40 118 84 60 90Z" style="fill:var(--surface-raised);stroke:var(--line-strong)"/><path d="M80 60 L132 34" style="stroke:var(--ink-muted);stroke-dasharray:3 3"/><circle cx="80" cy="60" r="4" style="fill:var(--brand)"/><rect x="130" y="14" width="66" height="36" rx="4" style="fill:var(--surface-raised);stroke:var(--line)"/><path d="M138 26h34M138 37h48" style="stroke:var(--ink-muted);stroke-width:3;stroke-linecap:round"/></svg>
```

```html demo
<div class="bb-player" id="hays">
  <div class="bb-player__stage" style="--bb-player-ratio: 2 / 1; --bb-player-min-h: 260px">
    <canvas role="img" aria-label="Map of Texas that zooms in to Hays County, between Austin and San Antonio, and then counts its people in 2010 and 2020"></canvas>
    <button class="bb-player__start" type="button">
      <span class="bb-player__disc"><svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span>
      <span class="bb-player__label">Play explainer</span>
      <span class="bb-player__hint">No sound · 0:17</span>
    </button>
  </div>
  <div class="bb-player__controls">
    <button class="bb-btn bb-btn--quiet bb-btn--icon" type="button" data-bb-player="prev" aria-label="Previous chapter"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="2.5" height="14" rx="1"/><path d="M19 5.9v12.2a.9.9 0 0 1-1.4.75L9 12.75a.9.9 0 0 1 0-1.5l8.6-6.1a.9.9 0 0 1 1.4.75z"/></svg></button>
    <button class="bb-btn bb-btn--secondary bb-btn--icon" type="button" data-bb-player="play" aria-label="Play">
      <svg data-bb-icon="play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>
      <svg data-bb-icon="pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" hidden><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>
      <svg data-bb-icon="replay" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" hidden><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/></svg>
    </button>
    <button class="bb-btn bb-btn--quiet bb-btn--icon" type="button" data-bb-player="next" aria-label="Next chapter"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="16.5" y="5" width="2.5" height="14" rx="1"/><path d="M5 5.9v12.2a.9.9 0 0 0 1.4.75l8.6-6.1a.9.9 0 0 0 0-1.5L6.4 5.15A.9.9 0 0 0 5 5.9z"/></svg></button>
    <span class="bb-player__time">0:00 / 0:00</span>
    <div class="bb-player__scrub"><div class="bb-player__ticks"></div><input class="bb-slider" type="range" aria-label="Seek"></div>
  </div>
  <div class="bb-player__caption" aria-live="polite" style="--bb-player-caption-h: 7rem">
    <p class="bb-player__kicker"></p>
    <p class="bb-player__title"></p>
    <p class="bb-player__line"></p>
  </div>
</div>
<ol class="bb-player__chapters"></ol>
```
```js run
import { player, fmt, onThemeChange } from "./dist/1.2/bluebonnet-report.js";
import { canvasStage, canvasColors, canvasPath, canvasDot, canvasText, canvasPanel, bounds, fitView, lerpView, project,
  span, ramp, lerp, clamp, easeInOut, seekFromURL } from "./dist/1.2/bluebonnet-canvas.js";
import texas from "./dist/1.2/maps/texas.js";

// "M1,2L3,4Z" to lists of [x, y]
const lines = (d) => d.split("M").filter(Boolean).map((part) => part.replace("Z", "").split("L").map((xy) => xy.split(",").map(Number)));
const state = lines(texas.outline), hays = lines(texas.counties["48209"].d), roads = lines(texas.roads.i);

const C = canvasColors(), W = 1000, H = 500;
const stage = canvasStage(document.querySelector("#hays canvas"), { width: W, height: H, onResize: () => p?.draw() });
const whole = fitView(bounds(state.flat()), [40, 20, W - 40, H - 20]);
const close = fitView(bounds(hays.flat()), [W * 0.1, H * 0.1, W * 0.6, H * 0.8], { max: 4 });

function render(t, scene, { index }) {
  const ctx = stage.ctx, u = clamp(stage.w / 700, 0.8, 1.2);
  const zoom = index === 0 ? 0 : index === 1 ? span(t, 0.5, 4, easeInOut) : 1;
  const view = project(lerpView(whole, close, zoom));
  const at = (point) => { const [x, y] = view(point); return [stage.X(x), stage.Y(y)]; };
  ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
  ctx.clearRect(0, 0, stage.w, stage.h);

  for (const ring of state) { canvasPath(ctx, ring, { closed: true, at }); ctx.fillStyle = C.raised; ctx.fill(); ctx.strokeStyle = C.lineStrong; ctx.stroke(); }
  for (const road of roads) { canvasPath(ctx, road, { at }); ctx.strokeStyle = C.line; ctx.lineWidth = 1 + zoom; ctx.stroke(); }
  ctx.lineWidth = 1;
  for (const ring of hays) { canvasPath(ctx, ring, { closed: true, at }); ctx.fillStyle = C.blue; ctx.fill(); }
  for (const [name, x, y, , rank] of texas.cities) if (rank === 1) {
    const [cx, cy] = at([x, y]);
    canvasDot(ctx, cx, cy, 3 * u, { fill: C.ink });
    canvasText(ctx, name, cx + 7 * u, cy - 5 * u, { size: 13 * u, weight: 600, halo: C.raised });
  }
  if (index === 2) {
    const width = 210 * u, count = lerp(157107, 241067, span(t, 1, 4));
    canvasPanel(ctx, stage.w - width - 14, 14, width, [
      { t: "Hays County", size: 14, weight: 600 },
      { t: "2010", right: fmt.num(157107), rweight: 400 },
      { t: "2020", right: fmt.num(Math.round(count)), rcolor: C.blue },
    ], { k: u, alpha: ramp(t, 0, 0.6) });
  }
}

const p = player(document.getElementById("hays"), {
  keys: "player",
  render,
  scenes: [
    { title: "Texas in 2020", length: 4, caption: "Texas had 29.1 million people, 4 million more than in 2010." },
    { title: "Down Interstate 35", length: 6, settle: 4, caption: "Hays County sits between Austin and San Antonio." },
    { title: "One county's decade", length: 7, settle: 4, caption: "It had 157,107 people in 2010 and 241,067 in 2020, a gain of 53%." },
  ],
});
seekFromURL(p);
onThemeChange(() => { canvasColors(C); p.draw(); });
```

Everything comes from `bluebonnet-canvas.js`: the stage, the colors, the map view and its move, the labels and the panel. [The player](page:explainers/player) runs the clock. Counts are from the 2010 and 2020 censuses.

## When to use

- For an explainer that moves over a map, or draws hundreds of dots or more on every frame.
- For any canvas that should match the page: its fonts, its colors, its dark theme.

## When not to use

- For a still picture or a few moving shapes. Use SVG with [theme colors](page:foundations/color), which follow the theme and print sharply.
- For a chart with an axis and a tooltip. Use a [chart](page:charts).
- For a map the reader pans and clicks. Use a [Bluebonnet map](page:maps/base-map).

## The stage

`canvasStage()` keeps the canvas the size of its box and sharp on dense screens. You lay out in a space of your own, such as 1000 by 500, and it is fitted in and centered. There are two ways to draw in it:

```js
const stage = canvasStage(canvas, { width: 1000, height: 500, onResize: draw });

// in CSS pixels: text keeps its size, and places go through X() and Y()
stage.ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
canvasDot(stage.ctx, stage.X(500), stage.Y(250), 4, { fill: C.blue });

// in design units: everything scales with the stage
stage.ctx.setTransform(stage.k, 0, 0, stage.k, stage.ox * stage.dpr, stage.oy * stage.dpr);
canvasDot(stage.ctx, 500, 250, 4, { fill: C.blue });
```

Use the first when there are labels, because text that scales gets too small on a phone. `onResize` runs when the box changes and once the web fonts load, so draw there.

## Colors and fonts

A canvas can't read `var(--ink)`. `canvasColors()` reads the tokens into plain colors, and the drawing functions use them for their defaults. Read them again when the theme changes, then redraw:

```js
import { onThemeChange } from "./dist/1.2/bluebonnet-report.js";
import { canvasColors, canvasFont, rgba } from "./dist/1.2/bluebonnet-canvas.js";

const C = canvasColors();
onThemeChange(() => { canvasColors(C); draw(); });

// see-through, for an area under a line
ctx.fillStyle = rgba(C.blue, 0.2);
// size, weight, and "display" or "mono" for another face; then measure
canvasFont(ctx, 13, 600);
const width = ctx.measureText("Hays").width;
```

`C.dark` says whether the theme is dark. `C.fonts` holds the three font stacks.

## Shapes and text

Each function draws one thing and leaves the canvas as it found it. A `halo` in the color of the ground keeps a label readable over lines.

```html demo
<div style="overflow-x: auto" tabindex="0" role="region" aria-label="Canvas shapes">
  <canvas id="shapes" style="display: block; width: 100%; min-width: 640px; height: 300px" role="img" aria-label="Examples: an outline, two dots, a dashed line, plain and haloed text, a card, a panel and four status pills"></canvas>
</div>
```
```js run
import { onThemeChange } from "./dist/1.2/bluebonnet-report.js";
import { canvasStage, canvasColors, canvasPath, canvasDot, canvasLine, canvasText, canvasCard, canvasPanel, canvasPill, rgba } from "./dist/1.2/bluebonnet-canvas.js";

const C = canvasColors();
const stage = canvasStage(document.getElementById("shapes"), { width: 660, height: 300, onResize: draw });

function draw() {
  const { ctx } = stage;
  ctx.setTransform(stage.k, 0, 0, stage.k, stage.ox * stage.dpr, stage.oy * stage.dpr);
  ctx.clearRect(-stage.ox / stage.scale, -stage.oy / stage.scale, stage.w / stage.scale, stage.h / stage.scale);

  canvasPath(ctx, [[20, 110], [60, 24], [160, 14], [200, 80], [150, 130]], { closed: true });
  ctx.fillStyle = rgba(C.blue, 0.15); ctx.fill();
  ctx.strokeStyle = C.lineStrong; ctx.lineWidth = 1; ctx.stroke();
  canvasLine(ctx, [110, 80], [262, 50], { stroke: C.muted, dash: [4, 4] });
  canvasDot(ctx, 110, 80, 5, { fill: C.blue });
  canvasDot(ctx, 60, 90, 5, { stroke: C.ink, lineWidth: 1.5 });
  canvasText(ctx, "Over a line", 126, 78, { size: 14, weight: 600, halo: C.surface });

  canvasCard(ctx, 262, 20, 150, 62);
  canvasText(ctx, "A card", 278, 46, { size: 15, weight: 600 });
  canvasText(ctx, "with two lines of text", 278, 66, { size: 13, color: C.muted });

  canvasPanel(ctx, 440, 20, 200, [
    { t: "A panel", weight: 600, size: 15 },
    { t: "Rows with a", right: "value" },
    { t: "indented", indent: 10, color: C.muted, right: "24", rfam: "mono", rweight: 400 },
    { lh: 6 },
    { t: "and a gap above" },
  ]);

  ["blue", "success", "danger", "neutral"].forEach((tone, i) => canvasPill(ctx, 80 + i * 130, 210, tone, { tone, size: 15 }));
  canvasText(ctx, "Display face", 24, 274, { size: 26, weight: 600, fam: "display" });
  canvasText(ctx, "SPACED LABEL", 220, 274, { size: 12, weight: 600, spacing: 1, color: C.muted });
  canvasText(ctx, "mono 0:42", 360, 274, { size: 15, fam: "mono" });
}
draw();
onThemeChange(() => { canvasColors(C); draw(); });
```

`canvasPath()` only traces. Fill or stroke it yourself, as above.

## Map views and camera moves

A view says which part of a map is on the stage, and how large. Make one per stop, then blend two of them for the move.

```js
// the box to fit it in: left, top, right, bottom
const whole = fitView(bounds(state), [40, 20, 960, 480]);
// no larger than 4 times
const close = fitView(bounds(county), [100, 50, 600, 400], { max: 4 });
const view = project(lerpView(whole, close, span(t, 0.5, 4, easeInOut)));
canvasPath(ctx, county, { closed: true, at: (point) => view(point) });
```

The [county maps](page:maps/base-map) that come with Bluebonnet hold outlines as SVG paths. The first example on this page has the one-line function that turns them into points. For areas, centers and point-in-shape tests, see [geometry](page:helpers/geometry).

## Timing

Times are in seconds into a scene. `ramp()` turns a stretch of them into 0 to 1, an easing shapes it, and `lerp()` turns that into a size, a place or a count. `span()` does the first two in one step.

```html demo
<canvas id="eases" style="display:block; width:100%; height:150px" role="img" aria-label="Four curves from 0 to 1. ramp is straight, smooth is a soft S, easeOut rises fast and levels off, easeInOut is a sharper S."></canvas>
```
```js run
import { onThemeChange } from "./dist/1.2/bluebonnet-report.js";
import { canvasStage, canvasColors, canvasPath, canvasLine, canvasText, ramp, smooth, easeOut, easeInOut, lerp } from "./dist/1.2/bluebonnet-canvas.js";

const C = canvasColors(), curves = { ramp: (t) => ramp(t, 0, 1), smooth, easeOut, easeInOut };
const stage = canvasStage(document.getElementById("eases"), { width: 100, fit: "width", onResize: draw });

function draw() {
  const { ctx, w } = stage, cell = w / 4;
  ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
  ctx.clearRect(0, 0, w, stage.h);
  Object.entries(curves).forEach(([name, ease], i) => {
    const left = i * cell + 4, right = (i + 1) * cell - 12, bottom = 112, top = 12;
    canvasLine(ctx, [left, bottom], [right, bottom], { stroke: C.line });
    canvasPath(ctx, Array.from({ length: 41 }, (_, k) => [lerp(left, right, k / 40), lerp(bottom, top, ease(k / 40))]));
    ctx.strokeStyle = C.blue; ctx.lineWidth = 2; ctx.stroke();
    canvasText(ctx, name, left, 134, { size: 13, weight: 600 });
  });
}
draw();
onThemeChange(() => { canvasColors(C); draw(); });
```

| Call | At 1 s | At 2.5 s | At 3 s | At 4 s |
| --- | --- | --- | --- | --- |
| `ramp(t, 2, 4)` | 0 | 0.25 | 0.5 | 1 |
| `span(t, 2, 4)` | 0 | 0.156 | 0.5 | 1 |
| `span(t, 2, 4, easeOut)` | 0 | 0.578 | 0.875 | 1 |
| `span(t, 2, 4, easeInOut)` | 0 | 0.125 | 0.5 | 1 |
| `lerp(10, 50, ramp(t, 2, 4))` | 10 | 20 | 30 | 50 |

- `easeOut` suits things that arrive: a dot, a card, a label.
- `easeInOut` suits a camera, which should start and stop gently.
- `clamp(x, 0, 1)` keeps a number in range, such as a text size that follows the width of the stage.

## A link to a moment

`seekFromURL(player)` opens the player at the time in the address, paused: `#t=9` or `?t=9`. To follow links on the same page too, call it again on `hashchange`.

```js
seekFromURL(p);
addEventListener("hashchange", () => seekFromURL(p));
```

With `?frame` in the address it also puts the class `frame-only` on `<html>`. Use it in your own CSS to hide all but the stage, for a clean screenshot.

## Accessibility

- A canvas is one picture to a screen reader. Give it `role="img"` and an `aria-label` that says what it shows.
- Put the numbers and names that matter in the page as well: in the caption, a sentence or a [table](page:components/table).
- Nothing drawn on a canvas can take focus. Controls belong outside it, as buttons.
- Draw text at 12 CSS pixels or more at 375px wide.
- When the reader asks for less motion, draw the end of a move and skip the way there. [The player](page:explainers/player#drawing-a-moment) passes `info.reduced`.

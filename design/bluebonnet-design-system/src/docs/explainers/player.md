---
title: Player
summary: A frame for a narrated, animated explainer, with a play bar, captions and chapters, and the script that runs it.
keywords: animation, video, narration, audio, captions, chapters, scrub, play, pause, timeline, story, explainer
classes: bb-player
js: bluebonnet-report.js: player
related: explainers/canvas, components/slider, components/year-picker, helpers/theme-and-size
---

```html thumb
<div class="bb-player" style="width:13rem"><div class="bb-player__stage" style="--bb-player-ratio:13/5"><span class="bb-player__start"><span class="bb-player__disc" style="width:36px;height:36px"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span></span></div><div style="padding:.35rem .6rem;display:flex;gap:.5rem;align-items:center;border-top:1px solid var(--line)"><span class="bb-player__time" style="min-width:0">0:08</span><div class="bb-player__scrub" style="min-height:0;flex:1"><div class="bb-player__ticks"><i style="left:35%"></i><i style="left:70%"></i></div><input class="bb-slider" type="range" value="20" tabindex="-1" aria-label="Seek"></div></div></div>
```

```html demo
<div class="bb-player" id="bloom">
  <div class="bb-player__stage" style="--bb-player-ratio: 5 / 2; --bb-player-min-h: 170px">
    <svg viewBox="0 0 500 200" role="img" aria-label="Dots for survey sites, turning from gray to the brand color as a bloom moves north from Llano"></svg>
    <button class="bb-player__start" type="button">
      <span class="bb-player__disc"><svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span>
      <span class="bb-player__label">Play explainer</span>
      <span class="bb-player__hint">No sound · 0:22</span>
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
    <button class="bb-btn bb-btn--secondary bb-btn--icon" type="button" data-bb-player="captions" aria-pressed="true" aria-label="Captions"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 10.5a2 2 0 1 0 0 3M17 10.5a2 2 0 1 0 0 3"/></svg></button>
  </div>
  <div class="bb-player__caption" aria-live="polite" style="--bb-player-caption-h: 8rem">
    <p class="bb-player__kicker"></p>
    <p class="bb-player__title"></p>
    <p class="bb-player__line"></p>
  </div>
</div>
<ol class="bb-player__chapters"></ol>
```
```js run
import { player, rng } from "./dist/1.2/bluebonnet-report.js";

const svg = document.querySelector("#bloom svg"), random = rng(11);
// each site opens at a moment from 0 to 1: the south first. A made-up survey.
const sites = Array.from({ length: 60 }, () => {
  const x = 20 + random() * 460, y = 16 + random() * 168;
  return { x, y, opens: Math.min(0.98, 0.06 + ((184 - y) / 168) * 0.8 + random() * 0.14) };
});
svg.innerHTML = sites.map((s) => `<circle cx="${s.x}" cy="${s.y}"/>`).join("");
const dots = [...svg.children];

const scenes = [
  { title: "The first blue", length: 6, bloom: [0, 0.15], caption: "The first bluebonnets open around Llano in early March." },
  { title: "The wave north", length: 10, bloom: [0.15, 1], cues: [
    { start: 0, text: "From there the bloom moves north, a little each day." },
    { start: 5, text: "By early April it reaches the prairie towns." },
  ] },
  { title: "Counting it", length: 6, bloom: [1, 1], caption: "Volunteers log each site the day its first flowers open." },
];

player(document.getElementById("bloom"), {
  scenes,
  keys: "player",
  render(t, scene) {
    const [from, to] = scene.bloom, now = from + (to - from) * Math.min(1, t / scene.length);
    dots.forEach((dot, i) => {
      const open = now >= sites[i].opens;
      dot.setAttribute("r", open ? 5 : 2.5);
      dot.style.fill = open ? "var(--brand)" : "var(--line-strong)";
    });
  },
});
```

The page gives `player()` its scenes and a `render()` function. The player does the rest: the clock, the time and slider, the chapter list, the caption, the buttons and the keys. This survey is made up.

## When to use

- For a process that has an order: how something spreads, how a method works, step by step.
- When words and picture have to move together, with or without a recorded voice.
- For a story of about 30 seconds to 5 minutes, cut into scenes with a point each.

## When not to use

- When one still picture says it. Use a [chart](page:charts) or a [map](page:maps) with a [takeaway](page:components/takeaway).
- To play through years on a chart or map. Use a [year picker](page:components/year-picker) or a [range](page:components/slider) with a play button.
- For a filmed video. Use a `<video>` with its own controls.

## Drawing a moment

`render(t, scene, info)` draws the picture `t` seconds into a scene. Work everything out from those numbers, and keep nothing from the frame before. Then the slider, the chapters and the arrow keys all work with no more code, because each only moves the clock.

- Put what a scene needs on the scene itself, like `bloom` above.
- SVG suits up to a few hundred shapes, and its colors follow the theme by themselves. For more, or for a camera move over a map, [draw on a canvas](page:explainers/canvas).
- `info.reduced` is true when the reader asks for less motion. Draw the end of the move in place of the move.
- A canvas has to be drawn again after a resize or a theme change. Call `draw()` on the player.

## Scenes and captions

A scene needs a `title` and a `length` in seconds, or a `start` on the timeline. For the caption, give one of `caption` (text), `html`, or `cues`, a list of lines with the second each one starts at. `chapter` is a shorter label for the chapter list.

`settle` is the second when a scene's move is over. When the reader pauses or steps to the scene, the clock runs on to there and stops, so nobody is left looking at a half-finished picture.

```js
const scenes = [
  { title: "How a county is cut into tracts", chapter: "Tracts", start: 0, settle: 4, caption: "…" },
  { title: "What the Census counts", start: 14.5, html: "About <b>4,000 people</b> live in each." },
];
player(el, { scenes, duration: 30, render, poster: 8, idle: "Press play to start." });
```

`poster` picks the moment drawn under the start button, and `idle` is the caption until then. Without a `.bb-player__start` button, the first scene shows at once.

## Buttons

Any button inside the player works once it is marked with `data-bb-player`. Leave out the ones you don't need. This one steps by 5 seconds, numbers its chapters, and has a speed button. `data-bb-label` puts the state of the play button in words.

```html demo
<div class="bb-player" id="steps">
  <div class="bb-player__stage" style="--bb-player-ratio: 6 / 1; --bb-player-min-h: 90px">
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true"><rect y="0" height="100" width="0" style="fill: var(--brand-soft)"/></svg>
  </div>
  <div class="bb-player__controls">
    <button class="bb-btn bb-btn--primary bb-btn--sm" type="button" data-bb-player="play"><span data-bb-label>Play</span></button>
    <button class="bb-btn bb-btn--quiet bb-btn--sm" type="button" data-bb-player="prev">Back 5 s</button>
    <button class="bb-btn bb-btn--quiet bb-btn--sm" type="button" data-bb-player="next">On 5 s</button>
    <span class="bb-player__time">0:00 / 0:00</span>
    <div class="bb-player__scrub"><div class="bb-player__ticks"></div><input class="bb-slider" type="range" aria-label="Seek"></div>
    <button class="bb-btn bb-btn--quiet bb-btn--sm" type="button" data-bb-player="rate" title="Speed">1×</button>
  </div>
</div>
<ol class="bb-player__chapters"></ol>
```
```js run
import { player } from "./dist/1.2/bluebonnet-report.js";

const bar = document.querySelector("#steps rect");
player(document.getElementById("steps"), {
  scenes: [{ title: "Filed", length: 12 }, { title: "Heard", length: 10 }, { title: "Passed", length: 8 }],
  step: 5,
  numbers: "index",
  chapterPlays: false,
  keys: "player",
  render: (t, scene, info) => bar.setAttribute("width", (info.time / info.total) * 600),
});
```

- The play button can hold three icons, marked `data-bb-icon="play"`, `"pause"` and `"replay"`. The player shows the right one. Start the other two with `hidden`.
- The mute button takes `"sound"` and `"muted"` icons. Give it and the captions button an `aria-pressed`, which is also their starting state.
- With steps by scene, the previous and next buttons turn off at the ends. `restartAfter: 3` makes previous go to the start of the scene first, once the reader is 3 seconds in.

## Narration

Give each scene an `audio` clip, or give the player one clip for the whole timeline, with a `start` on each scene and a `duration`.

```js
const p = player(el, {
  render,
  scenes: [
    { title: "The first blue", length: 9.4, audio: "audio/1.mp3", cues: [{ start: 0, text: "…" }] },
    { title: "The wave north", length: 12.1, audio: "audio/2.mp3", caption: "…" },
  ],
  onAudioError: () => { document.getElementById("sound-note").hidden = false; },
});
```

- While a clip plays, it sets the clock. The picture follows the voice, and a scene waits for its clip to finish.
- When a clip is shorter than its scene, the clock runs on alone.
- Some servers can't start a clip partway through. After a jump, the clip then stays quiet until the next one, and the captions carry on.
- When a clip fails to load, narration turns off, the picture plays on, and `onAudioError` runs.
- `p.audio = false` turns narration off. `p.setScenes(other)` swaps in another set, such as a longer silent version, and stays at the same point.

Say on the start button whether there is sound, and how long it runs.

## Links to a moment

`seekFromURL(p)` from [`bluebonnet-canvas.js`](page:explainers/canvas#a-link-to-a-moment) opens the player at the time in the address, such as `#t=95`.

## On a phone

- Under 600px the slider takes its own row above the buttons.
- `--bb-player-min-h` keeps a wide stage tall enough to read. The drawing then has to fit two shapes: check it at 375px.
- Set `--bb-player-caption-h` to the height of the longest caption, so the chapter list doesn't jump.
- Text inside an SVG shrinks with it. Put words in the caption instead.

## Accessibility

- Everything the voice says is in the captions. The caption box is `aria-live="polite"`, so each line is read out.
- Describe the whole picture in one `aria-label` on the `svg` or `canvas`, with `role="img"`.
- Space or K plays and pauses. The left and right arrows step. In a field, a slider or a segmented control, those keys keep their own job.
- By default the keys work anywhere on the page. Use `keys: "player"` when the page has more than one player or much else to read.
- `autoplay` does nothing when the reader asks for less motion. It is better left off for everyone.
- The slider says its time and chapter, and the current chapter button has `aria-current="true"`.

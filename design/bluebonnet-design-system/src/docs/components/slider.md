---
title: Slider and range
nav: Slider
summary: A slider for trying values, and a two-thumb range for a span of years.
keywords: range, year range, timeline, play, scrubber, min max, thumb
classes: bb-slider, bb-range
js: bluebonnet-report.js: yearRange
related: components/year-picker, components/field, components/controls-bar, explainers/player
---

```html thumb
<div class="bb-range" style="width:12rem"><span class="bb-range__out">1960–2020</span><div class="bb-range__track" style="--from:.3;--to:1"><span class="bb-range__fill"></span><input class="bb-slider" type="range" min="0" max="10" value="3" tabindex="-1" aria-label="From"><input class="bb-slider" type="range" min="0" max="10" value="10" tabindex="-1" aria-label="To"></div></div>
```

```html demo
<div class="bb-field">
  <label class="bb-field__label" for="least">Counties with at least <output id="least-out">1,000,000</output> people</label>
  <input class="bb-slider" id="least" type="range" min="600000" max="4800000" step="100000" value="1000000">
  <p class="bb-field__hint" id="least-hint"></p>
</div>
```
```js run
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const people = [4731145, 2613539, 2110640, 2009324, 1290188, 1064465, 906422, 870781, 865657, 822779, 620443, 609017]; // 2020 Census
const slider = document.getElementById("least");
const draw = () => {
  document.getElementById("least-out").textContent = fmt.num(+slider.value);
  document.getElementById("least-hint").textContent = `${people.filter((n) => n >= +slider.value).length} of 254 counties`;
};
slider.addEventListener("input", draw);
draw();
```

## When to use

- A slider when the reader is trying values to see what changes, and each step redraws quickly.
- `yearRange()` to narrow a chart, map or count to a span of years.

## When not to use

- For an exact number. Use a [field](page:components/field) with `type="number"`.
- For one year from a list. Use a [year picker](page:components/year-picker).
- For three or four settings. Use a [segmented control](page:components/segmented).
- For moving through an animation. The [player](page:explainers/player) has its own scrubber.

## A range of years

`yearRange()` builds two sliders on one track inside an empty element. If one thumb is dragged past the other, they move together. `step` can be more than one year: the census comes every ten.

```html demo
<div class="bb-control"><span class="bb-control__label">Censuses</span><div id="span" style="max-width: 20rem"></div></div>
<ol id="span-bars"></ol>
```
```js run
import { yearRange, bars, fmt } from "./dist/1.2/bluebonnet-report.js";

// Census counts: https://www.tsl.texas.gov/ref/abouttx/census.html
const texas = [[1950, 7711194], [1960, 9579677], [1970, 11196730], [1980, 14229191], [1990, 16986335], [2000, 20851820], [2010, 25145561], [2020, 29145505]]
  .map(([year, people]) => ({ year, people }));
const draw = ([from, to]) => bars(document.getElementById("span-bars"), texas.filter((d) => d.year >= from && d.year <= to),
  { label: (d) => String(d.year), value: "people", format: (v) => fmt.compact(v), max: 30e6, ariaLabel: "People in Texas" });

draw(yearRange(document.getElementById("span"), { min: 1950, max: 2020, from: 1980, step: 10, label: "Censuses", onChange: draw }).get());
```

## With a play button

`play: true` adds a button that slides the range a step at a time to the last year, keeping its width. A range of one year steps year by year. Moving a thumb or pressing the button again stops it; from the end it starts over. Use it where change over time is the point, such as a map. The range has to work without it.

```html demo
<div id="years" style="max-width: 20rem"></div>
<p>Texas had <b id="years-out"></b> people.</p>
```
```js run
import { yearRange, fmt } from "./dist/1.2/bluebonnet-report.js";

const texas = { 1950: 7711194, 1960: 9579677, 1970: 11196730, 1980: 14229191, 1990: 16986335, 2000: 20851820, 2010: 25145561, 2020: 29145505 };
const draw = ([from, to]) => {
  document.getElementById("years-out").textContent = from === to ? fmt.num(texas[from]) : `${fmt.num(texas[from])} to ${fmt.num(texas[to])}`;
};
draw(yearRange(document.getElementById("years"), { min: 1950, max: 2020, from: 1950, to: 1950, step: 10, label: "Census", play: true, interval: 900, onChange: draw }).get());
```

## Showing the value

A slider doesn't show its own value. Put it in the label or in an `<output>` beside it, and update it on `input`, not on `change`, so it moves with the thumb. `yearRange()` does this for you.

## Accessibility

- Sliders are the browser's own: arrow keys, Page Up and Down, Home and End work.
- Each slider needs a label. `yearRange()` names its thumbs from `label`: "Years, from" and "Years, to".
- Round the steps so that every value can be reached with the arrow keys.
- The range is announced as it changes, except while it plays.
- The track is 24px tall. Leave room above and below on phones.

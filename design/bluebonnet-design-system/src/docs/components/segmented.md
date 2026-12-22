---
title: Segmented control
nav: Segmented
summary: Two to six options joined in one row, with one picked: a measure, a sort order, a time grain.
keywords: toggle group, button group, radio, switch, measure, sort order, density
classes: bb-seg
js: bluebonnet-report.js: segmented, prefToggle
react: Segmented
related: components/chips, components/select, components/choice, components/theme-switch, helpers/url-state
---

```html thumb
<div class="bb-seg"><button aria-pressed="true">Share</button><button aria-pressed="false">Votes</button><button aria-pressed="false">Turnout</button></div>
```

```html demo
<div class="bb-seg" aria-label="Measure" id="measure">
  <button data-value="people" aria-pressed="true">People</button>
  <button data-value="density">Per square mile</button>
</div>
<ol id="ranking"></ol>
```
```js run
import { segmented, bars, fmt } from "./dist/1.2/bluebonnet-report.js";

const rows = [
  { county: "Harris", people: 4731145, area: 1707 },
  { county: "Dallas", people: 2613539, area: 873 },
  { county: "Tarrant", people: 2110640, area: 864 },
  { county: "Bexar", people: 2009324, area: 1240 },
];
const value = { people: (r) => r.people, density: (r) => r.people / r.area };
const draw = (m) => bars(document.getElementById("ranking"), [...rows].sort((a, b) => value[m](b) - value[m](a)),
  { label: "county", value: value[m], format: (v) => fmt.num(v), ariaLabel: "Four largest counties, 2020" });

draw(segmented(document.getElementById("measure"), { onChange: draw }).value);
```
```jsx
<Segmented label="Measure" value={measure} onChange={setMeasure}
  options={[{ value: "people", label: "People" }, { value: "density", label: "Per square mile" }]} />
```

## When to use

- To change what a chart, table or map shows, when there are two to six short options and one is always on.
- When readers should see every option at once.

## When not to use

- For more than six options. Use a [select](page:components/select), or [chips](page:components/chips) when seeing them all matters.
- When several can be on. Use [chips](page:components/chips) or [checkboxes](page:components/choice).
- To move between different views, each with its own content. Use [tabs](page:components/tabs).
- For on and off. Use a [checkbox](page:components/choice).

## Without a script

Radio buttons in the same row look the same and keep their own state. Use them in a form, or when the page already listens for `change`.

```html demo
<div class="bb-seg" role="radiogroup" aria-label="Units">
  <label><input type="radio" name="unit" value="share" checked><span>Share of power</span></label>
  <label><input type="radio" name="unit" value="twh"><span>TWh</span></label>
</div>
```

## On a phone

The row wraps when it is too narrow, and the options grow to fill each line. Short labels keep it on one.

```html demo
<div class="bb-seg" aria-label="Vote method" id="method" style="max-width: 15rem">
  <button data-value="total" aria-pressed="true">All votes</button>
  <button data-value="early">Early in person</button>
  <button data-value="day">Election Day</button>
  <button data-value="mail">By mail</button>
</div>
```
```js run
import { segmented } from "./dist/1.2/bluebonnet-report.js";
segmented(document.getElementById("method"));
```

## A choice the page remembers

`prefToggle()` draws the options, sets an attribute on `<html>` and keeps the choice for the next visit. Use it for how the page looks, not for what it shows: a filter belongs in the [address](page:helpers/url-state), where a link can carry it. The [theme switch](page:components/theme-switch) is one of these, ready made. The density switch at the top of this documentation is another. This one spaces out the text on this whole page.

```html demo
<div id="spacing"></div>
```
```js run
import { prefToggle } from "./dist/1.2/bluebonnet-report.js";

prefToggle(document.getElementById("spacing"), {
  key: "bluebonnet-docs-spacing",
  attr: "data-spacing",
  label: "Line spacing",
  options: [["normal", "Normal"], ["wide", "Wide"]],
});
```
```css demo
[data-spacing="wide"] :is(p, li) { line-height: 2.1; }
```

The first option is the page's normal look, so picking it removes the attribute.

## Accessibility

- Name the group with `aria-label`, or `aria-labelledby` when it has a visible label. `segmented()` adds `role="group"`.
- The arrow keys move the pick, and each button is also a tab stop. The picked one has `aria-pressed="true"`.
- The picked option is filled and bolder, so it doesn't depend on color.
- It is 36px tall. Compact density makes it 32px; don't use that on phones.

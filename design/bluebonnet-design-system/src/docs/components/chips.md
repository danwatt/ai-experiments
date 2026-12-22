---
title: Chips
summary: A run of separate toggle buttons, for more choices than one joined control can hold.
keywords: pills, tags, filter, toggle, multi-select, facets
classes: bb-chips
related: components/segmented, components/year-picker, components/choice, components/on-this-page
---

```html thumb
<div class="bb-chips" style="max-width:13rem"><button class="bb-chip" aria-pressed="true">Wind</button><button class="bb-chip" aria-pressed="true">Solar</button><button class="bb-chip" aria-pressed="false">Gas</button><button class="bb-chip" aria-pressed="false">Coal</button><button class="bb-chip" aria-pressed="false">Nuclear</button></div>
```

```html demo
<div class="bb-chips" role="group" aria-label="Fuels to show" id="fuels">
  <button class="bb-chip" type="button" aria-pressed="true">Wind</button>
  <button class="bb-chip" type="button" aria-pressed="true">Solar</button>
  <button class="bb-chip" type="button" aria-pressed="false">Natural gas</button>
  <button class="bb-chip" type="button" aria-pressed="false">Coal</button>
  <button class="bb-chip" type="button" aria-pressed="false">Nuclear</button>
  <button class="bb-chip" type="button" aria-pressed="false">Hydro</button>
</div>
```
```js run
document.getElementById("fuels").addEventListener("click", (e) => {
  const chip = e.target.closest(".bb-chip");
  if (chip) chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
});
```

## When to use

- For filters where any number can be on at once: fuels, regions, types of crash.
- For one choice from about seven or more short options, when seeing them all helps.
- For a long run of years or chapters. [`yearPicker()`](page:components/year-picker) draws the chips for years.

## When not to use

- For two to six options where one is always picked. Use a [segmented control](page:components/segmented).
- For more than about twenty options, or long names. Use a [search with suggestions](page:components/search).
- For links to the sections of a page. Use [On this page](page:components/on-this-page), which marks where the reader is.
- To label something. That is a [badge](page:components/badge), which isn't a button.

## One at a time

`segmented()` works on a group of chips too: give each a `data-value`, and one is pressed at a time.

```html demo
<div class="bb-chips bb-chips--pill" aria-label="City" id="cities">
  <button class="bb-chip" data-value="Houston" aria-pressed="true">Houston</button>
  <button class="bb-chip" data-value="San Antonio">San Antonio</button>
  <button class="bb-chip" data-value="Dallas">Dallas</button>
  <button class="bb-chip" data-value="Austin">Austin</button>
  <button class="bb-chip" data-value="Fort Worth">Fort Worth</button>
  <button class="bb-chip" data-value="El Paso">El Paso</button>
</div>
<p id="city-out" role="status">Showing Houston</p>
```
```js run
import { segmented } from "./dist/1.2/bluebonnet-report.js";

segmented(document.getElementById("cities"), {
  onChange: (city) => { document.getElementById("city-out").textContent = `Showing ${city}`; },
});
```

`bb-chips--pill` rounds the ends. It means nothing different; pick one shape for a page.

## On one line

`bb-chips--scroll` keeps a long run on one line that scrolls sideways, so it doesn't push the chart down on a phone.

```html demo
<div class="bb-chips bb-chips--scroll" role="group" aria-label="Fiscal year" style="max-width: 22rem">
  <button class="bb-chip" type="button" aria-pressed="false">FY2017</button>
  <button class="bb-chip" type="button" aria-pressed="false">FY2018</button>
  <button class="bb-chip" type="button" aria-pressed="false">FY2019</button>
  <button class="bb-chip" type="button" aria-pressed="false">FY2020</button>
  <button class="bb-chip" type="button" aria-pressed="false">FY2021</button>
  <button class="bb-chip" type="button" aria-pressed="false">FY2022</button>
  <button class="bb-chip" type="button" aria-pressed="false">FY2023</button>
  <button class="bb-chip" type="button" aria-pressed="true">FY2024</button>
</div>
```

When the pick can start out of sight, scroll it into view once: `chip.scrollIntoView({ block: "nearest", inline: "center" })`.

## With a series color

A dot ties a chip to its line or bar in the chart. Set the color with `--bb-swatch`. On a pressed chip the dot sits on the brand fill, so check that it still shows.

```html demo
<div class="bb-chips" role="group" aria-label="Lines to show">
  <button class="bb-chip" type="button" aria-pressed="false"><i class="bb-chip__dot" style="--bb-swatch: var(--chart-1)"></i>Harris County</button>
  <button class="bb-chip" type="button" aria-pressed="false"><i class="bb-chip__dot" style="--bb-swatch: var(--chart-2)"></i>Dallas County</button>
  <button class="bb-chip" type="button" aria-pressed="false"><i class="bb-chip__dot" style="--bb-swatch: var(--chart-3)"></i>Tarrant County</button>
</div>
```

## Accessibility

- Put the chips in an element with `role="group"` and an `aria-label` that says what they filter. `segmented()` adds the role.
- `aria-pressed` on every chip, `"false"` too, so a screen reader knows it is a toggle.
- Each chip is a tab stop. With `segmented()`, the arrow keys also move the pick.
- Chips are 32px tall. Keep them a wrap or a scroll away from other small targets on phones.

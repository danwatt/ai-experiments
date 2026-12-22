---
title: Choosing chart colors
nav: Choosing colors
summary: Which colors to use for series, for the one that matters, for amounts, and for values around a center.
keywords: palette, categorical, sequential, diverging, ramp, color blind, contrast, party colors, outliers, percentile
js: bluebonnet-charts.js: categorical, focus, story, palette, extendedPalette, other, sequential, diverging, theme, quantile, robustDomain
needs: charts
related: foundations/palettes, foundations/color, maps/area-colors, maps/legends-and-panel, patterns/party-results
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true"><g><rect x="10" y="10" width="22" height="22" rx="3" fill="var(--chart-1)"/><rect x="36" y="10" width="22" height="22" rx="3" fill="var(--chart-2)"/><rect x="62" y="10" width="22" height="22" rx="3" fill="var(--chart-3)"/><rect x="88" y="10" width="22" height="22" rx="3" fill="var(--chart-4)"/><rect x="114" y="10" width="22" height="22" rx="3" fill="var(--chart-5)"/><rect x="140" y="10" width="22" height="22" rx="3" fill="var(--chart-6)"/><rect x="166" y="10" width="22" height="22" rx="3" fill="var(--chart-7)"/><rect x="192" y="10" width="22" height="22" rx="3" fill="var(--chart-8)"/></g><g><rect x="10" y="44" width="29" height="22" fill="var(--chart-seq-1)"/><rect x="39" y="44" width="29" height="22" fill="var(--chart-seq-2)"/><rect x="68" y="44" width="29" height="22" fill="var(--chart-seq-3)"/><rect x="97" y="44" width="29" height="22" fill="var(--chart-seq-4)"/><rect x="126" y="44" width="29" height="22" fill="var(--chart-seq-5)"/><rect x="155" y="44" width="29" height="22" fill="var(--chart-seq-6)"/><rect x="184" y="44" width="30" height="22" fill="var(--chart-seq-7)"/></g><g><rect x="10" y="78" width="29" height="22" fill="var(--chart-div-1)"/><rect x="39" y="78" width="29" height="22" fill="var(--chart-div-2)"/><rect x="68" y="78" width="29" height="22" fill="var(--chart-div-3)"/><rect x="97" y="78" width="29" height="22" fill="var(--chart-div-4)"/><rect x="126" y="78" width="29" height="22" fill="var(--chart-div-5)"/><rect x="155" y="78" width="29" height="22" fill="var(--chart-div-6)"/><rect x="184" y="78" width="30" height="22" fill="var(--chart-div-7)"/></g></svg>
```

```html demo plain
<figure class="bb-chart">
  <h2 class="bb-chart__title">Solar passed coal in 2025</h2>
  <p class="bb-chart__note">Electricity made on the ERCOT grid, in terawatt-hours a year, 2015 to 2025</p>
  <div class="bb-seg" id="color-mode" role="group" aria-label="Color">
    <button type="button" aria-pressed="true" data-mode="one">One line matters</button>
    <button type="button" aria-pressed="false" data-mode="all">All matter equally</button>
  </div>
  <div class="bb-chart__plot" id="modes" style="--bb-plot-h:280px" data-label="Electricity from wind, solar, coal and nuclear on the ERCOT grid, 2015 to 2025. Solar passes coal in 2025."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a></p>
</figure>
```
```js run
import { categorical, focus } from "./dist/1.2/bluebonnet-charts.js";
import { chart, lineChart, tipText, valueAxis, yearAxis } from "./dist/1.2/bluebonnet-marks.js";

const fuels = {
  Wind: [40.8, 53.1, 62.2, 69.8, 76.7, 87.1, 95.4, 107.3, 108.0, 111.7, 114.9],
  Solar: [0.4, 0.8, 2.3, 3.2, 4.4, 8.7, 15.7, 24.2, 32.4, 48.2, 67.8],
  Coal: [97.7, 101.1, 115.1, 93.2, 77.9, 68.5, 74.8, 71.5, 61.7, 58.3, 63.0],
  Nuclear: [39.4, 42.1, 38.5, 41.1, 41.3, 41.5, 40.3, 41.7, 40.7, 38.7, 41.9],
};
const names = Object.keys(fuels);
const rows = names.flatMap((fuel) => fuels[fuel].map((twh, i) => ({ fuel, year: 2015 + i, twh })));

function draw(mode) {
  chart("modes", lineChart(rows, {
    x: "year", y: "twh", z: "fuel", labels: true,
    color: mode === "one" ? focus(names, "Solar") : categorical(names),
    xAxis: ({ width }) => yearAxis(2015, 2025, { width }),
    yAxis: valueAxis({ label: "Terawatt-hours" }),
    tip: tipText((d) => `${d.fuel}, ${d.year}: ${d.twh} terawatt-hours`),
  }));
}
draw("one");
document.getElementById("color-mode").addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  for (const b of button.parentElement.children) b.setAttribute("aria-pressed", String(b === button));
  draw(button.dataset.mode);
});
```

## When to use

| The color says | Use |
| --- | --- |
| This is the one to look at | `focus()`: the story color for it, gray for the rest. Start here. |
| Which series is which | `categorical()`: the series colors, in order |
| How much | `sequential`: one hue, light to dark |
| How far above or below a center | `diverging`: two hues with gray between |
| Democrat or Republican | The [party tokens](page:patterns/party-results) |

## When not to use

- To decorate. One series needs one color, and a heading or label already says what it is.
- For good and bad. Use the `success`, `warning` and `danger` tokens with an icon or a word, as in a [badge](page:components/badge).
- For text. Set names and numbers in ink, and put a swatch beside them.
- As the only way to tell things apart. Label lines at their ends, and give every chart a tip and a table.

## Series colors

Eight colors in a fixed order. `categorical(names)` hands them out from the first, so give it every name, in the same order, even when the chart shows only some. Then a name keeps its color when the reader filters.

```html demo
<div class="bb-legend" id="series-swatches"></div>
```
```js run
import { legend, palette } from "./dist/1.2/bluebonnet-charts.js";

legend("series-swatches", palette.map((color, i) => ({ label: `chart-${i + 1}`, color })));
```

- Don't skip a color or go around again. The order keeps neighbors apart, for readers with and without color blindness.
- Colors follow the name, not its rank. A place shouldn't change color because it moved up.
- In scatter plots, maps and small multiples, where any two colors can end up side by side, stop at three, plus gray.
- An "Other" group takes gray: `categorical(names, { other: "Other" })`. It doesn't use up a color.

## More than eight

Slots 9 to 12 are there for stacks and for lines with labels. Pass `{ extended: true }`. Each looks a lot like one of the first eight, so never use them in a scatter plot, a map, or lines that depend on a legend. Always add a tip and a data table.

```html demo
<div class="bb-legend" id="extra-colors"></div>
```
```js run
import { extendedPalette, legend, other } from "./dist/1.2/bluebonnet-charts.js";

legend("extra-colors", [
  ...extendedPalette.slice(8).map((color, i) => ({ label: `chart-${i + 9}`, color })),
  { label: "chart-other", color: other },
]);
```

Past twelve, fold the smallest into "Other" or use [small multiples](page:charts/small-multiples). `chart-13` to `chart-16` are only for maps that color neighboring areas. A script there picks them so that no two that touch look alike. See [area colors](page:maps/area-colors).

## One story

`focus(names, "Solar")` gives one name the story color and the rest gray. Pass a list for two or three. A second takes `chart-1` and a third `chart-3`. Label the focus series on the chart, and let the title say why it matters.

`story` holds the same colors for marks you draw yourself: `focus`, `context`, `band` for shading, `annotation` for notes, `reference` for lines, and `ink`.

## Ramps

Seven steps each. The sequential ramp runs from light to dark, and in the dark theme from dark to light, so the largest values always stand out from the page. The diverging ramp has gray in the middle, so "near the center" never looks like a value.

```html demo stack
<div class="bb-legend" id="ramp-seq"></div>
<div class="bb-legend" id="ramp-div"></div>
```
```js run
import { bins, rampLegend } from "./dist/1.2/bluebonnet-map.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

rampLegend(document.getElementById("ramp-seq"), {
  title: "People in jail per 1,000 residents", noData: false,
  bins: bins([], { breaks: [0.5, 1, 1.5, 2, 2.5, 3] }), format: (v) => String(v),
});
rampLegend(document.getElementById("ramp-div"), {
  title: "Change in population, percent", noData: false,
  bins: bins([], { breaks: [-10, -5, -1, 1, 5, 10], scheme: "diverging" }), format: (v) => fmt.change(v, { digits: 0 }),
});
```

- Cut at round numbers you choose, with TanStack's `scaleThreshold` in a chart or `bins()` on a [map](page:maps/legends-and-panel). Six cuts make seven colors.
- Use the diverging ramp only when the center means something: zero, a normal, an even split. The low side is paintbrush, the orange-red, in the default palette. Turn the ramp around when high is the bad side, or the hot one.
- Give a ramp a [legend](page:maps/legends-and-panel) with the measure and its unit.

## Outliers

One extreme value can stretch a ramp until everything else is the same pale color. `robustDomain()` finds ends that leave out the most extreme few percent. `quantile()` gives one of those points, or a median.

```js
import { quantile, robustDomain } from "./dist/1.2/bluebonnet-charts.js";

const prices = [21, 1483, 20, 30, 25, 41, 41, 40, 44, 51, 39, 28];   // 2021, by month
quantile(prices, 0.5);                                               // 39
robustDomain(prices, { clip: 0.9 });                                 // [21, 44]
robustDomain([-3, 2, 5, 48], { symmetric: true, clip: 0.7, step: 5 }); // [-5, 5]
```

The [heat strip](page:charts/heat-strip#rows-the-reader-can-pick) page shows the difference it makes. Values past the ends take the end colors, so say in the note what the largest one was.

## TanStack without a recipe

The recipes set the colors for you. When you call `defineChart` yourself, pass `theme`, or TanStack uses only six colors.

```js
import { defineChart, lineY } from "@tanstack/charts";
import { categorical, theme } from "./dist/1.2/bluebonnet-charts.js";

const definition = defineChart({
  marks: [lineY(rows, { x: "year", y: "twh", z: "fuel", color: "fuel" })],
  color: categorical(["Wind", "Solar", "Coal"]),
  theme,
});
```

## Accessibility

- In both themes the order of the first eight keeps each color distinct from the next one under the two common kinds of red-green color blindness.
- `chart-4`, `chart-8`, `chart-10` and `chart-11` have less than 3 to 1 contrast on a light page. Label those series directly, or make sure the table is there.
- Changing the [palette](page:foundations/palettes) changes the series colors, but not the party colors.
- Look at the chart in gray before you ship it. If it stops making sense, it needs labels.

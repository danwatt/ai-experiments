---
title: Stat
summary: One number with the comparison that gives it meaning, alone or in a row of three or four.
keywords: kpi, metric, number, figure, tile, big number, delta, change, meter, sparkline, dashboard, stat strip
classes: bb-stats, bb-stat
js: bluebonnet-report.js: stats, statHTML
react: Stat, StatStrip
related: charts/sparkline, components/facts, components/key-value-list, components/takeaway, helpers/format-numbers
---

```html thumb
<div class="bb-stats" style="width:14rem;grid-template-columns:1fr 1fr"><div class="bb-stat" style="padding:8px"><div class="bb-stat__label">Growth</div><div class="bb-stat__value" style="font-size:24px;line-height:28px">15.9%</div><div class="bb-stat__compare"><b>7.4%</b> for the US</div></div><div class="bb-stat" style="padding:8px"><div class="bb-stat__label">Shrank</div><div class="bb-stat__value" style="font-size:24px;line-height:28px">143</div><div class="bb-stat__compare">of 254</div></div></div>
```

```html demo closed
<div id="census-stats" role="group" aria-label="Texas, 2010 to 2020"></div>
```
```js run
import { stats, sparkline } from "./dist/1.2/bluebonnet-report.js";

// Growth per decade in percent, the 1900s to the 2010s
const growth = [27.8, 19.7, 24.9, 10.1, 20.2, 24.2, 16.9, 27.1, 19.4, 22.8, 20.6, 15.9];

stats(document.getElementById("census-stats"), [
  { label: "Growth in ten years", value: "15.9%", focus: true, compare: "The slowest since the <b>1930s</b>",
    spark: sparkline(growth, { label: "Growth per decade from the 1900s to the 2010s, ending near its lowest" }) },
  { label: "Share of US growth", value: "17.6%", meter: { v: 0.176, ref: 0.081 }, compare: "The tick marks its <b>8.1%</b> share of the people in 2010" },
  { label: "Counties that shrank", value: "143", compare: "<b>56%</b> of 254 counties" },
]);
```
```jsx
<StatStrip label="Texas, 2010 to 2020">
  <Stat label="Growth in ten years" value="15.9%" focus compare={<>The slowest since the <b>1930s</b></>}
    spark={{ values: growth, label: "Growth per decade from the 1900s to the 2010s, ending near its lowest" }} />
  <Stat label="Share of US growth" value="17.6%" meter={{ value: 0.176, ref: 0.081 }}
    compare={<>The tick marks its <b>8.1%</b> share of the people in 2010</>} />
  <Stat label="Counties that shrank" value="143" compare={<><b>56%</b> of 254 counties</>} />
</StatStrip>
```

## When to use

- At the top of a report, three or four in a row, for the figures the story rests on.
- Alone, beside text or in a panel, for the one figure that part is about.

## When not to use

- For a number with nothing to compare it to. Put it in a sentence.
- For the details of one selected thing. Use [facts](page:components/facts) or a [key and value list](page:components/key-value-list).
- For more than about four. A table or a [bar list](page:components/bars) is easier to compare.

## In HTML

`stats()` writes this for you. By hand it is a few lines per figure.

```html demo open
<div class="bb-stats" role="group" aria-label="Tarrant County">
  <div class="bb-stat">
    <p class="bb-stat__label">People, 2020</p>
    <p class="bb-stat__value">2.11<span class="bb-stat__unit">million</span></p>
    <p class="bb-stat__compare"><b>Third</b> of 254 counties</p>
  </div>
  <div class="bb-stat">
    <p class="bb-stat__label">Growth since 2010</p>
    <p class="bb-stat__value">16.7%</p>
    <p class="bb-stat__compare"><b>15.9%</b> for the state</p>
  </div>
</div>
```

## Ways to compare

Every stat needs a comparison. Pick the one that answers "is that a lot?"

### In words

`compare` is the plainest and works for most. Bold the figure being compared.

### A change

`delta` adds an arrow and, if you ask for it, a color. `tone` says whether the change is good or bad, and up is not always good: more road deaths is `danger`. When it isn't clear-cut, leave `tone` out and the change stays gray.

```html demo closed
<div id="delta-stats" role="group" aria-label="Examples of a change"></div>
```
```js run
import { stats } from "./dist/1.2/bluebonnet-report.js";

stats(document.getElementById("delta-stats"), [
  { label: "Peak demand", value: "85.5", unit: "GW", delta: { dir: "up", text: "7% from 80.1 GW in 2022" }, note: "ERCOT, August 10, 2023" },
  { label: "Reports filed", value: "1,030", delta: { dir: "up", text: "24% from 828 last year", tone: "success" }, note: "Made-up figure" },
  { label: "Roads closed", value: "3", delta: { dir: "up", text: "2 more than last week", tone: "danger" }, note: "Made-up figure" },
]);
```
```jsx
<Stat label="Peak demand" value="85.5" unit="GW" trend="up" delta="7% from 80.1 GW in 2022" note="ERCOT, August 10, 2023" />
<Stat label="Reports filed" value="1,030" trend="up" tone="success" delta="24% from 828 last year" />
<Stat label="Roads closed" value="3" trend="up" tone="danger" delta="2 more than last week" />
```

### A meter

`meter` draws a bar filled to the value with a tick at a reference, both as a share from 0 to 1. Say what the tick is in `compare`. In React the pair is `value` and `ref`; in `stats()` it is `v` and `ref`.

### A sparkline

`spark` shows the trend behind the number. See [sparkline](page:charts/sparkline) for its options, such as a shaded normal range.

### The one that matters

`focus` draws the meter and the sparkline in the story color. Use it on one stat, the one the page leads with.

## Alone

On its own a stat opens with a heavy rule. `statHTML()` returns one as a string.

```html demo closed
<div id="one-stat" style="max-width: 16rem"></div>
```
```js run
import { statHTML } from "./dist/1.2/bluebonnet-report.js";

document.getElementById("one-stat").innerHTML = statHTML({
  label: "Harris County", value: "4.73", unit: "million", compare: "<b>16%</b> of everyone in Texas",
});
```

## Writing it

- The label names the measure, the value is the number and `unit` holds the unit: "85.5" and "GW", not "85.5GW".
- Round to what the reader needs. 29.1 million, not 29,145,505.
- A row fits as many as there is room for, 11rem each. On a phone they stack, so put the most important one first.
- Use a true minus sign (−). [`fmt`](page:helpers/format-numbers) does it for you, and `.bb-neg` colors a loss.

## Accessibility

- Give the row `role="group"` and an `aria-label` that says what the figures are about.
- The arrow is hidden from screen readers and replaced by "Up" or "Down". `stats()`, `statHTML()` and `Stat` add those words.
- The meter is hidden from screen readers, so `compare` has to say the same thing.
- Give a sparkline a `label` that says what it shows. Without one it counts as decoration.

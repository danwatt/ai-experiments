---
title: Diverging bars
summary: Labeled bars that run left or right from a center line, for margins, changes, and over or under a benchmark.
keywords: butterfly, tornado, margin, swing, change, above below, over under, positive negative, lollipop, dot, party lead
classes: bb-bars-diverging
js: bluebonnet-report.js: bars
related: components/bars, components/stacked-bars, patterns/party-results, helpers/format-numbers
track: bb-bars--diverging
since: 1.2.38
---

```html thumb
<ol class="bb-bars bb-bars--diverging" style="margin:0;width:13rem;grid-template-columns:3.2rem 1fr 2.4rem"><li style="--v:.95"><span class="bb-bars__label">Hays</span><span class="bb-bars__bar"></span><span class="bb-bars__value">+53</span></li><li style="--v:.47"><span class="bb-bars__label">Travis</span><span class="bb-bars__bar"></span><span class="bb-bars__value">+26</span></li><li style="--v:-.38"><span class="bb-bars__label">Loving</span><span class="bb-bars__bar"></span><span class="bb-bars__value">−22</span></li></ol>
```

```html demo open
<ol class="bb-bars bb-bars--diverging" aria-label="Change in population, 2010 to 2020">
  <li class="bb-bars__ends"><span>Lost people</span><span>Gained people</span></li>
  <li style="--v:1"><span class="bb-bars__label">Hays</span><span class="bb-bars__bar"></span><span class="bb-bars__value">+53.4%</span></li>
  <li style="--v:.68"><span class="bb-bars__label">Collin</span><span class="bb-bars__bar"></span><span class="bb-bars__value">+36.1%</span></li>
  <li style="--v:.49"><span class="bb-bars__label">Travis</span><span class="bb-bars__bar"></span><span class="bb-bars__value">+26.0%</span></li>
  <li style="--v:.07"><span class="bb-bars__label">Nueces</span><span class="bb-bars__bar"></span><span class="bb-bars__value">+3.8%</span></li>
  <li style="--v:-.04"><span class="bb-bars__label">Potter</span><span class="bb-bars__bar"></span><span class="bb-bars__value">−2.1%</span></li>
  <li style="--v:-.4"><span class="bb-bars__label">Presidio</span><span class="bb-bars__bar"></span><span class="bb-bars__value">−21.6%</span></li>
  <li style="--v:-.43"><span class="bb-bars__label">Terrell</span><span class="bb-bars__bar"></span><span class="bb-bars__value">−22.8%</span></li>
</ol>
```
```jsx
<Bars
  label="Change in population, 2010 to 2020"
  rows={[{ label: "Hays", value: 53.4 }, { label: "Nueces", value: 3.8 }, { label: "Presidio", value: -21.6 }]}
  diverging
  ends={["Lost people", "Gained people"]}
  format={(v) => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(1) + "%"}
/>
```

`--v` is the row's value as a share of the longest bar, from −1 to 1. Its sign picks the side and the color, so nothing else on the row changes. Counts are from the 2010 and 2020 censuses.

## When to use

- For a value with a real zero or a benchmark in the middle: a margin, a change, over or under an average.
- When which side a row falls on is the point, and how far is the detail.
- For up to about 20 rows. Longer lists go in a `.bb-bars-scroll`.

## When not to use

- When every value is above zero. Use [bars](page:components/bars).
- For a start and an end value per row. Use a dumbbell in [stacked bars](page:components/stacked-bars).
- For parts of a whole, such as each party's share of one race. Use a [share bar](page:components/share-bar).
- When the reader needs an axis with ticks, or several series. Use a [bar chart](page:charts/columns-and-bars).

## From data

`bars()` draws the same list from an array. Set `diverging: true`, and it finds the scale: the largest value on either side fills its half, and zero stays in the center. `format` defaults to `fmt.change`, which writes a plus sign or a true minus sign.

```html demo
<ol id="pop"></ol>
```
```js run
import { bars, fmt } from "./dist/1.2/bluebonnet-report.js";

const counties = [
  { county: "Hays", y2010: 157107, y2020: 241067 },
  { county: "Travis", y2010: 1024266, y2020: 1290188 },
  { county: "Jefferson", y2010: 252273, y2020: 256526 },
  { county: "Wichita", y2010: 131500, y2020: 129350 },
  { county: "Presidio", y2010: 7818, y2020: 6131 },
  { county: "Loving", y2010: 82, y2020: 64 },
];
bars(document.getElementById("pop"), counties, {
  label: "county",
  value: (r) => r.y2020 / r.y2010 - 1,
  format: (v) => fmt.change(v, { unit: "%" }),
  sub: (r) => `${fmt.num(r.y2020)} people`,
  diverging: true,
  ends: ["Lost people", "Gained people"],
  ariaLabel: "Change in population, 2010 to 2020",
});
```

## Party margins

Pass `colors` as below zero, then above. `fmt.margin` counts a Democratic lead as positive, so Republicans go left. To put Democrats on the left, turn the value around and leave the text alone: `value: (r) => -r.margin, format: (v, r) => fmt.margin(r.margin)`, with the ends and colors swapped too.

A row with no value says why in place of its bar. A close race still shows a sliver of color on its side, and the number is always in its own column.

```html demo
<ol id="house"></ol>
```
```js run
import { bars, fmt } from "./dist/1.2/bluebonnet-report.js";

// Tarrant County canvass, November 2026: Democratic minus Republican share of all votes
const races = [
  { name: "House District 92", margin: 0.3391 },
  { name: "House District 96", margin: 0.0548 },
  { name: "House District 94", margin: 0.0498 },
  { name: "House District 97", margin: 0.0181 },
  { name: "House District 93", margin: 0.0109 },
  { name: "House District 91", margin: -0.0527 },
  { name: "House District 99", margin: -0.0581 },
  { name: "House District 98", margin: -0.1978 },
  { name: "House District 90", margin: null },
];
bars(document.getElementById("house"), races, {
  label: "name",
  value: "margin",
  format: (v) => fmt.margin(v),
  diverging: true,
  ends: ["More Republican", "Even", "More Democratic"],
  colors: ["var(--party-rep)", "var(--party-dem)"],
  na: "No Republican ran",
  ariaLabel: "Margin in each Texas House race",
});
```

In HTML, set the two colors on the list: `style="--bb-bars-neg: var(--party-rep); --bb-bars-pos: var(--party-dem)"`.

## Dots

`mark: "dot"` (or `.bb-bars--dots`) puts a dot at the value on a thin line. Use it when the distance from a benchmark is small and a bar would look like an amount. A value of exactly zero is a gray dot on the center line.

```html demo
<ol id="ticket"></ol>
```
```js run
import { bars, fmt } from "./dist/1.2/bluebonnet-report.js";

// Democratic share of the two-party vote in Tarrant County, against the middle of the eight statewide races (57.0%)
const offices = [
  { office: "U.S. senator", points: 2.8 },
  { office: "Railroad commissioner", points: 0.7 },
  { office: "Governor", points: 0.3 },
  { office: "Attorney general", points: 0 },
  { office: "Agriculture commissioner", points: -0.7 },
  { office: "Comptroller", points: -0.8 },
  { office: "Land commissioner", points: -0.9 },
];
bars(document.getElementById("ticket"), offices, {
  label: "office",
  value: "points",
  format: (v) => fmt.change(v, { unit: "pts", zero: "Same" }),
  diverging: true,
  mark: "dot",
  max: 3,
  ends: ["Behind the ticket", "Ahead of the ticket"],
  ariaLabel: "Democratic share against the middle statewide race",
});
```

## Focus, estimates and a second mark

`focus` draws one row in the story color and the rest in gray. With your own `colors`, the row keeps the color of its side, so a picked race stays blue or red. `est` hatches a row that is an estimate; say so in the note. A `.bb-bars__ref` bar takes a mark at `--at`, on the same −1 to 1 scale, for last year's value or a target.

```html demo
<ol class="bb-bars bb-bars--diverging bb-bars--focus" aria-label="Rain against normal, sample data">
  <li class="bb-bars__ends"><span>Drier</span><span>Normal</span><span>Wetter</span></li>
  <li class="is-focus" style="--v:.7"><span class="bb-bars__label">Llano</span><span class="bb-bars__bar bb-bars__ref"><i class="bb-bars__mark" style="--at:-.3"></i></span><span class="bb-bars__value">+7.0 in</span></li>
  <li style="--v:.25"><span class="bb-bars__label">Austin</span><span class="bb-bars__bar bb-bars__ref"><i class="bb-bars__mark" style="--at:.4"></i></span><span class="bb-bars__value">+2.5 in</span></li>
  <li class="is-est" style="--v:-.45"><span class="bb-bars__label">Marfa (est.)</span><span class="bb-bars__bar bb-bars__ref"><i class="bb-bars__mark" style="--at:-.6"></i></span><span class="bb-bars__value">−4.5 in</span></li>
</ol>
<p class="bb-chart__note">Upright tick: the year before. Hatched: estimated. Made-up numbers.</p>
```

## Rows to pick

`onPick` turns each label into a button that covers its row. Redraw with `focus` to show the choice. After a redraw, the keyboard focus goes back to the same row.

```html demo
<ol id="pick"></ol>
<p id="picked" role="status">Pick a county.</p>
```
```js run
import { bars, fmt } from "./dist/1.2/bluebonnet-report.js";

const list = [
  { county: "Collin", change: 0.361 },
  { county: "Nueces", change: 0.038 },
  { county: "Potter", change: -0.021 },
  { county: "Terrell", change: -0.228 },
];
function draw(focus) {
  bars(document.getElementById("pick"), list, {
    label: "county", value: "change", format: (v) => fmt.change(v, { unit: "%" }), diverging: true, focus,
    ariaLabel: "Change in population, 2010 to 2020",
    onPick: (r) => { document.getElementById("picked").textContent = `${r.county}: ${fmt.change(r.change, { unit: "%" })}`; draw(r.county); },
  });
}
draw();
```

## Scale and labels

- Use one scale for every list a reader compares. Pass the same `max` to each. A value past `max` fades at the end of its bar.
- Name both sides with `ends`. Say what the side means ("Lost people"), not "negative".
- Sort by value, so the rows cross the center line once.
- Under 520px each label moves above its bar, and a center label is left out.
- Print the scale in the ends when it helps: `ends: ["R +40", "Even", "D +40"]`.

## Accessibility

- Direction never depends on color: the side, the sign in the value and the end labels all say it.
- Keep the sign in the value (`+3.8%`, `−2.1%`, `D +5.5`), because the bar itself is hidden from screen readers. The ends are read as "left, Lost people" and "Gained people, right".
- Use a true minus sign (−), as `fmt` does. A hyphen is often skipped when read aloud.
- Rows to pick are real buttons: Tab reaches each, and Enter or Space picks it. The one in focus has `aria-current="true"`.
- The default colors and the party colors stay apart for the common kinds of color blindness, in light and dark.

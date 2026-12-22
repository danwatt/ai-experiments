---
title: Sankey diagram
nav: Sankey
summary: Shows how a total splits and flows from one set of groups to the next, such as money in and money out.
keywords: flow diagram, budget, money flow, alluvial, energy
classes: bb-sankey
js: bluebonnet-report.js: sankey
related: components/stacked-bars, charts/area, charts/tips-and-legends, components/segmented
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true"><g fill-opacity=".4"><path d="M30 8C70 8 70 14 104 14V54C70 54 70 48 30 48Z" fill="var(--chart-1)"/><path d="M30 56C70 56 70 54 104 54V76C70 76 70 78 30 78Z" fill="var(--chart-2)"/><path d="M30 86C70 86 70 76 104 76V92C70 92 70 102 30 102Z" fill="var(--chart-3)"/><g fill="var(--ink-muted)"><path d="M112 14C150 14 150 8 188 8V54C150 54 150 58 112 58Z"/><path d="M112 58C150 58 150 64 188 64V96C150 96 150 92 112 92Z"/></g></g><rect x="22" y="8" width="8" height="40" rx="2" fill="var(--chart-1)"/><rect x="22" y="56" width="8" height="22" rx="2" fill="var(--chart-2)"/><rect x="22" y="86" width="8" height="16" rx="2" fill="var(--chart-3)"/><g fill="var(--ink-muted)"><rect x="104" y="14" width="8" height="78" rx="2"/><rect x="188" y="8" width="8" height="46" rx="2"/><rect x="188" y="64" width="8" height="32" rx="2"/></g></svg>
```

```html demo plain
<figure class="bb-chart" id="fig-budget">
  <h2 class="bb-chart__title">Property taxes pay for a quarter of Parkland’s budget</h2>
  <p class="bb-chart__note">Money in and out of Parkland Health, the Dallas County Hospital District, in the year ending September 2024</p>
  <div class="bb-sankey" id="budget"></div>
  <p class="bb-chart__source">Source: Dallas County Hospital District, audited financial statements, 2024</p>
</figure>
```
```js run
import { dataTable, fmt, sankey, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const usd = (v) => fmt.money(v * 1e6);
const money = [
  ["Patient revenue", 1487.6, "var(--chart-1)"], ["Property tax", 816.4, "var(--chart-2)"],
  ["Extra Medicaid payments", 586.2, "var(--chart-3)"], ["Other operations", 278.3, "var(--chart-4)"],
  ["Investments and grants", 136.0, "var(--chart-5)"],
];
const spending = [["Salaries and benefits", 1737.2], ["Supplies and services", 1276.8], ["Depreciation and interest", 149.2], ["Saved", 141.3]];
const total = money.reduce((sum, [, v]) => sum + v, 0);

sankey(document.getElementById("budget"), {
  nodes: [
    ...money.map(([label, , color]) => ({ id: label, label, col: 0, color })),
    { id: "all", label: null, col: 1 },
    ...spending.map(([label]) => ({ id: label, label, col: 2 })),
  ],
  links: [
    ...money.map(([label, value]) => ({ source: label, target: "all", value })),
    ...spending.map(([label, value]) => ({ source: "all", target: label, value })),
  ],
  columns: [200, 440, 690], height: 340, minSlot: 26, align: "center",
  header: `${usd(total)} in all`, format: usd,
  label: "Money into Parkland Health from five sources, and out to salaries, supplies, depreciation and savings",
  tip: (d) => (d.link
    ? tipHTML({ title: d.target.label ?? d.source.label, value: usd(d.value), sub: `${fmt.pct(d.value / total, { digits: 0 })} of the total` })
    : tipHTML({ title: d.label ?? "All money", value: usd(d.value), sub: `${fmt.pct(d.share, { digits: 0 })} of the total` })),
});

const rows = [...money.map(([item, value]) => ({ side: "In", item, value })), ...spending.map(([item, value]) => ({ side: "Out", item, value }))];
document.getElementById("fig-budget").insertAdjacentHTML("beforeend", dataTable(rows, [
  { key: "side", label: "In or out" }, { key: "item", label: "Item" },
  { key: "value", label: "Amount", numeric: true, format: usd },
], { caption: "Parkland Health, year ending September 2024" }));
```

## When to use

- When the reader needs both the split and the path: which source feeds which use.
- For one year, or for a few years the reader steps through with a control.

## When not to use

- For a split with no path. A [stacked bar](page:components/stacked-bars) is smaller and easier to read.
- For change over time. Use an [area chart](page:charts/area) or [stacked columns](page:charts/columns-and-bars).
- When most of the bands are thin. Group them until about a dozen are left.

## Picking out one flow

Give the nodes and links that don't matter `dim: true` and draw again. A [segmented control](page:components/segmented) is a good way to choose. This one also uses `link: "stroke"` and labels on one line, which suit many thin bands.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title">Most planned power is still being studied</h3>
  <p class="bb-chart__note">Gigawatts asking to join the ERCOT grid by type and stage, November 2026</p>
  <div class="bb-seg" id="pick-type" role="group" aria-label="Type of power">
    <button type="button" aria-pressed="true" data-type="">All</button>
    <button type="button" aria-pressed="false" data-type="Battery">Battery</button>
    <button type="button" aria-pressed="false" data-type="Solar">Solar</button>
    <button type="button" aria-pressed="false" data-type="Gas">Gas</button>
    <button type="button" aria-pressed="false" data-type="Wind">Wind</button>
  </div>
  <div class="bb-sankey" id="stages" style="--bb-sankey-min:520px"></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/mp/data-products/data-product-details?id=PG7-200-ER">ERCOT GIS report</a></p>
</figure>
```
```js run
import { palette } from "./dist/1.2/bluebonnet-charts.js";
import { fmt, sankey, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const stages = ["In study", "Agreement signed", "Funded", "Energized"];
const queue = { Battery: [119.0, 13.6, 19.7, 3.0], Solar: [88.9, 14.1, 37.3, 12.6], Gas: [71.0, 11.0, 6.3, 0.1], Wind: [28.6, 4.0, 11.6, 5.0] };
const types = Object.keys(queue);
const gw = (v) => `${fmt.num(v)} GW`;

function draw(only) {
  const dim = (type) => Boolean(only) && type !== only;
  sankey(document.getElementById("stages"), {
    nodes: [
      ...types.map((type, i) => ({ id: type, label: type, col: 0, color: palette[i], dim: dim(type) })),
      ...stages.map((stage) => ({ id: stage, label: stage, col: 1 })),
    ],
    links: types.flatMap((type) => stages.map((stage, i) => ({ source: type, target: stage, value: queue[type][i], dim: dim(type) }))),
    width: 700, height: 300, columns: [130, 510], link: "stroke", labels: "inline", gap: 18, format: gw,
    label: "Planned power by type and by stage",
    tip: (d) => (d.link
      ? tipHTML({ title: `${d.source.label}, ${d.target.label.toLowerCase()}`, value: gw(d.value), sub: `${fmt.pct(d.share, { digits: 0 })} of ${d.source.label.toLowerCase()}` })
      : tipHTML({ title: d.label, value: gw(d.value) })),
  });
}
draw("");
document.getElementById("pick-type").addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  for (const b of button.parentElement.children) b.setAttribute("aria-pressed", String(b === button));
  draw(button.dataset.type);
});
```

## Laying it out

- `columns` sets where each column starts. Leave room on both sides for the longest label.
- `minSlot: 26` gives thin blocks enough room for a label on two lines. `spread` adds space between them when there is some to spare.
- To compare years, pass the biggest year's total as `max`. Then a smaller year draws smaller. Add `fit: true` to trim the space left over.
- Color the side the story is about, and leave the other side gray. A band takes its source's color.
- `labelIf` leaves out labels on the thinnest blocks. The tip still names them.

## On phones

The drawing keeps its proportions, and its labels stay readable down to `--bb-sankey-min`. Under that the box scrolls sideways. For a diagram with two columns and short labels, set it lower.

## Accessibility

- The diagram is one picture to a screen reader. Say in `label` what flows from where to where, and put the numbers in a table: `dataTable()` folds one under the figure.
- The tip follows the pointer only. Nothing in it should be missing from the labels and the table.
- Labels have an outline in the page's color, so they read over the bands.

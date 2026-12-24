---
title: Diagram
summary: Flowcharts, table diagrams and sequence diagrams written in D2, in the page's palette.
keywords: d2, d2lang, flowchart, flow chart, architecture, sequence diagram, erd, entity relationship, sql, boxes and arrows, mermaid, graphviz, process
classes: bb-diagram
js: bluebonnet-report.js: diagram
related: charts/figure, charts/sankey, components/timeline, components/code-block, foundations/palettes
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110" aria-hidden="true" style="font-family:var(--font-ui)"><g fill="none" stroke="var(--brand)" stroke-width="2"><path d="M70 55H88M142 47C152 47 146 25 157 25"/></g><path d="M142 63C152 63 146 85 157 85" fill="none" stroke="var(--ink-muted)"/><g fill="var(--brand)"><path d="M86 50L95 55L86 60ZM155 20L164 25L155 30Z"/></g><path d="M155 80L164 85L155 90Z" fill="var(--ink-muted)"/><g stroke="var(--line-strong)" fill="var(--surface-raised)"><rect x="12" y="41" width="58" height="28" rx="4"/><rect x="165" y="71" width="44" height="28" rx="4"/></g><rect x="95" y="41" width="47" height="28" rx="4" fill="var(--brand-soft)" stroke="var(--brand)" stroke-width="2"/><rect x="165" y="11" width="44" height="28" rx="4" fill="var(--success-soft)" stroke="var(--success)"/><g font-size="12" font-weight="600" fill="var(--ink)" text-anchor="middle"><text x="41" y="59">Filed</text><text x="118" y="59">Vote</text><text x="187" y="29">Law</text><text x="187" y="89">Dead</text></g></svg>
```

```html demo plain
<figure class="bb-chart">
  <h2 class="bb-chart__title">A House bill needs both chambers and the governor</h2>
  <p class="bb-chart__note">The usual path of a Texas House bill. Not shown: two-thirds of each chamber can override a veto.</p>
  <div class="bb-diagram" id="bill" data-src="./diagrams/examples/bill.svg"></div>
  <p class="bb-chart__source">Source: <a href="https://tlc.texas.gov/docs/legref/legislativeprocess.pdf">Texas Legislative Council, The Legislative Process in Texas</a></p>
</figure>
```
```js run
import { diagram } from "./dist/1.2/bluebonnet-report.js";

diagram(document.getElementById("bill"));
```

Change the palette or the theme at the top of this page. The diagram follows, because its colors are the page's own.

You write the diagram as text in [D2](https://d2lang.com), and a script draws it once. The page loads an SVG and needs no D2.

## When to use

- For steps with branches, such as how a bill passes or how a claim is appealed.
- For what connects to what: the parts of a system, or the tables in a database.
- For who asks whom, in order, when the back and forth is the point.

## When not to use

- For amounts. A [Sankey](page:charts/sankey) draws how much flows, not only where.
- For dates in order. Use a [timeline](page:components/timeline).
- For steps with no branches. A numbered list is shorter and works everywhere.
- For more than about 15 shapes. Split it in two, or leave out what the reader doesn't need.

## Draw one

1. Write a `.d2` file beside the page. Start with a comment that says in words what it shows, then bring in Bluebonnet's look:

   ```d2 file=permit.d2
   # alt: A permit request goes to review. It is approved, or sent back to be fixed.
   ...@bluebonnet

   request: Request {class: step}
   review: Review {class: focus}
   approved: Approved {class: good}

   request -> review {class: main}
   review -> approved: complete {class: main}
   review -> request: missing papers {class: maybe}
   ```

2. Draw it. This needs Docker and nothing else, and writes `permit.svg`:

   ```sh
   design/bluebonnet-design-system/diagrams/render.sh permit.d2
   ```

3. Put it on the page, as in the example at the top. Commit both files.

Draw again only when the `.d2` file changes. A new palette needs nothing.

## Shapes and lines

Give a shape or a line a class. A shape with none is a plain box, and a line with none is thin and gray.

| Class | For |
| --- | --- |
| `step` | An ordinary step or part |
| `focus` | The one the diagram is about |
| `strong` | The same, louder: filled with the brand color. One at most |
| `accent` | Something to notice that isn't the focus |
| `good`, `bad` | How it ends, when one end is better |
| `decision` | A question. Label each line out of it with an answer |
| `store`, `file` | Saved data; a file |
| `outside` | Something someone else runs |
| `group` | A box around several shapes |
| `note` | Words with no box |
| `main` | A line on the usual path |
| `maybe` | A line for a reply, or a step that doesn't always happen |
| `stop` | A line to a bad end |

```html demo
<div class="bb-diagram" id="map-build"></div>
```
```js run
import { diagram } from "./dist/1.2/bluebonnet-report.js";

diagram(document.getElementById("map-build"), { src: "./diagrams/examples/map-build.svg" });
```
```d2 file=map-build.d2
# alt: How the Bluebonnet base maps are built. Shapes from the Census Bureau and roads and water from Natural Earth are
#   downloaded by fetch.py into a raw folder that isn't committed. Three scripts turn them into texas.js, tarrant.js and
#   dfw.js. A page loads one of those files, and basemap() draws it.
...@bluebonnet

census: Census Bureau\nshapes {class: outside}
earth: Natural Earth\nroads and water {class: outside}
fetch: fetch.py {class: step}
raw: raw/ {class: store}
scripts: build_texas.py\nbuild_tarrant.py\nbuild_dfw.py {class: step; height: 62}
maps: texas.js\ntarrant.js\ndfw.js {class: file}
draw: basemap() {class: focus}

census -> fetch
earth -> fetch
fetch -> raw: downloads once
raw -> scripts
scripts -> maps: writes {class: main}
maps -> draw: your page loads one {class: main}
```

For a color no class has, use a token: `style.stroke: ${bb.chart-3}`. Every [color token](page:foundations/color) works. Any other color stops the script, because it would stay the same in every palette. A class of your own can't set `stroke-width` or `font-size`; put those on the shape.

Boxes fit one or two lines of text. Give a box with three `height: 62`, and 18 more for each line after that.

## Tables

D2's `sql-table` shape draws the tables in a database and how they join. This one is made up.

```html demo
<div class="bb-diagram" id="schools"></div>
```
```js run
import { diagram } from "./dist/1.2/bluebonnet-report.js";

diagram(document.getElementById("schools"), { src: "./diagrams/examples/schools.svg" });
```
```d2 file=schools.d2
# alt: Three tables. A district has many campuses. A campus has one rating for each year.
...@bluebonnet
direction: right

districts: {
  shape: sql-table
  district_id: int {constraint: primary-key}
  name: text
  county: text
}
campuses: {
  shape: sql-table
  campus_id: int {constraint: primary-key}
  district_id: int {constraint: foreign-key}
  name: text
  grades: text
}
ratings: {
  shape: sql-table
  campus_id: int {constraint: foreign-key}
  year: int
  rating: text
}
campuses.district_id -> districts.district_id
ratings.campus_id -> campuses.campus_id
```

## Who asks whom

`shape: sequence-diagram` at the top of the file puts each party in a column and the messages in order, down the page. This one is made up too.

```html demo
<div class="bb-diagram" id="county-click"></div>
```
```js run
import { diagram } from "./dist/1.2/bluebonnet-report.js";

diagram(document.getElementById("county-click"), { src: "./diagrams/examples/county-click.svg" });
```
```d2 file=county-click.d2
# alt: What happens when a reader picks a county. The page draws a placeholder and asks for the county's file. The file
#   comes back, and the page draws the chart and puts the county in the address.
...@bluebonnet
shape: sequence-diagram

reader: Reader
page: Page
files: Data files

reader -> page: picks Llano County {class: main}
page -> reader: shows a placeholder {class: maybe}
page -> files: asks for 48299.json
files -> page: 16 years of reports {class: maybe}
page -> page: puts the county\nin the address
page -> reader: draws the chart {class: main}
```

## In every palette

One file, four palettes. Nothing is drawn again.

```html demo flush
<div class="palettes">
  <div data-palette="big-sky" data-theme="light"><div class="bb-diagram"></div></div>
  <div data-palette="crude" data-theme="dark"><div class="bb-diagram"></div></div>
  <div data-palette="marfa" data-theme="light"><div class="bb-diagram"></div></div>
  <div data-palette="blueprint" data-theme="dark"><div class="bb-diagram"></div></div>
</div>
```
```js run
import { diagram } from "./dist/1.2/bluebonnet-report.js";

for (const box of document.querySelectorAll(".palettes .bb-diagram")) diagram(box, { src: "./diagrams/examples/map-build.svg" });
```
```css demo
.palettes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); }
.palettes > div { min-width: 0; padding: var(--space-4); background: var(--surface); }
```

## Light up a part

Every shape and line keeps its name from the `.d2` file in `data-id`. A shape inside a group is `house.vote`. `diagram()` resolves with the SVG, so a page can find one and change it:

```js
const svg = await diagram(box, { src: "bill.svg" });
svg.querySelector('[data-id="house.vote"] rect').style.fill = "var(--highlight)";
```

## Outside a page

In an `<img>`, a slide or an email there is no page to take colors from. An ordinary SVG shows the default light palette there. To fix it to another, name it. The file gets a background and its fonts too:

```sh
design/bluebonnet-design-system/diagrams/render.sh --palette crude --theme dark bill.d2
```

That writes `bill.crude-dark.svg`.

## What doesn't follow the palette

- **Code.** D2 colors it with its own scheme, so the script stops. Put the code in a [code block](page:components/code-block).
- **Icons and pictures** keep their own colors.
- **Sketch mode** hasn't been tried with Bluebonnet.

## On phones

Diagrams run down the page unless the file says `direction: right`. Leave it that way when you can: one that is up to three shapes across fits a phone. A wider one shrinks to 80% of its size, then its box scrolls sideways. `--bb-diagram-min` changes how far it shrinks.

## Accessibility

- The diagram is one picture to a screen reader, and the `# alt:` comment is what it says. The script won't draw a file without one. Tell what leads to what, in order, not what it looks like.
- Don't let color say something alone. Label the lines out of a decision, and name the ends.
- When the reader has to act on the steps, put them in the text as a list too.

---
title: Build an explorer
summary: A page where people look things up: controls, one chart, the picked row in detail, and the table under it.
keywords: dashboard, data explorer, interactive, tool, lookup, master detail, filters, url state, csv, selection
related: components/controls-bar, components/panel, components/facts, components/table-from-rows, helpers/url-state, patterns/filter-a-chart, patterns/map-with-detail
---

People open an explorer with a question about one thing: their district, their county, one year. Let them find it fast, see it next to the others, and take the numbers or a link away with them.

```html demo flush
<div class="page">
  <header class="bb-head bb-head--compact">
    <p class="bb-head__kicker">Data explorer</p>
    <h1 class="bb-head__title">Tarrant County's school districts, 2016 to 2025</h1>
    <p class="bb-byline"><span class="bb-stamp">Data through fiscal 2025</span><span>Texas Education Agency</span></p>
  </header>

  <div class="bb-controls bb-controls--sticky">
    <div class="bb-control"><span class="bb-control__label" id="measure-l">Compare</span>
      <div class="bb-seg" id="measure" aria-labelledby="measure-l"><button data-value="students">Students</button><button data-value="revenue">Revenue per student</button></div></div>
    <div class="bb-control"><label class="bb-control__label" for="year">Fiscal year</label>
      <select class="bb-field__control bb-select" id="year"></select></div>
    <div class="bb-controls__end">
      <button class="bb-btn bb-btn--quiet bb-btn--sm" type="button" id="reset">Reset</button>
      <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" id="share">Copy link</button>
    </div>
  </div>

  <div class="bb-split bb-split--main">
    <figure class="bb-chart bb-chart--unnumbered">
      <h2 class="bb-chart__title" id="title"></h2>
      <p class="bb-chart__note" id="note"></p>
      <ol id="ranking"></ol>
    </figure>
    <section class="bb-panel bb-panel--compact" id="detail" aria-live="polite" style="--bb-spark-w: 10rem"></section>
  </div>

  <div class="bb-tablebar">
    <p>All 16 districts. Pick a row to see it above.</p>
    <button class="bb-download" type="button" id="csv">Download CSV</button>
  </div>
  <div class="bb-table-wrap"><table id="table"></table></div>

  <footer class="bb-foot">
    <p>Source: <a href="https://tea.texas.gov/about-tea/state-funding/state-funding-reports-and-data/peims-single-file-financial-data-downloads">Texas Education Agency, district actual financial data</a>. Revenue is audited, from every fund, and not adjusted for inflation. Money from selling bonds isn't revenue. Charter schools aren't included.</p>
  </footer>
</div>
```
```js run
import { bars, copyLink, esc, factsHTML, fmt, sparkline, table, urlState, yearPicker } from "./dist/1.2/bluebonnet-report.js";

const YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
const DISTRICTS = [
  { id: "220901", name: "Arlington", students: [63167, 62085, 61020, 59783, 59453, 56783, 55594, 56101, 54713, 53309], revenue: [10586, 10882, 11151, 11524, 12320, 13071, 14917, 15627, 15918, 15900] },
  { id: "220902", name: "Birdville", students: [24245, 23767, 23607, 23518, 23503, 22673, 22447, 22581, 22163, 22219], revenue: [10798, 11010, 11577, 12146, 12914, 13067, 14096, 14644, 16957, 16375] },
  { id: "220904", name: "Everman", students: [5609, 5874, 5822, 6166, 6018, 5644, 5457, 5349, 5137, 5016], revenue: [10906, 11264, 11773, 11970, 13204, 14419, 15924, 15843, 15925, 16504] },
  { id: "220905", name: "Fort Worth", students: [86869, 87233, 86039, 84332, 82704, 76754, 74326, 72637, 70903, 70184], revenue: [11026, 11158, 11609, 11805, 12574, 14669, 16142, 17323, 16993, 16678] },
  { id: "220906", name: "Grapevine-Colleyville", students: [13768, 13804, 13924, 13885, 14171, 13890, 13930, 13733, 13536, 13502], revenue: [13965, 15783, 17937, 18773, 18562, 19782, 19311, 19491, 17749, 18468] },
  { id: "220907", name: "Keller", students: [34099, 34570, 34856, 34999, 35167, 34279, 34336, 34012, 33169, 31986], revenue: [10380, 10986, 11057, 11519, 12179, 12680, 12878, 13120, 14522, 15074] },
  { id: "220908", name: "Mansfield", students: [33738, 34262, 34983, 35198, 35582, 35063, 35240, 35661, 35759, 35272], revenue: [11510, 10535, 11079, 11531, 12089, 12393, 13240, 13631, 14350, 14640] },
  { id: "220910", name: "Lake Worth", students: [3296, 3503, 3347, 3367, 3593, 3309, 3632, 3447, 3232, 3243], revenue: [11606, 11652, 12748, 13552, 13099, 16270, 15305, 16754, 16893, 18190] },
  { id: "220912", name: "Crowley", students: [15050, 15185, 15203, 15686, 15965, 15717, 16227, 16712, 16929, 16976], revenue: [11190, 11806, 12715, 12616, 13911, 14377, 15423, 15521, 17915, 17607] },
  { id: "220914", name: "Kennedale", students: [3134, 3126, 3118, 3068, 2967, 2878, 2836, 2850, 2823, 2751], revenue: [11003, 11335, 11675, 11937, 12612, 14276, 14301, 15338, 17031, 17590] },
  { id: "220915", name: "Azle", students: [6229, 6330, 6481, 6567, 6793, 6668, 6864, 7065, 7197, 7288], revenue: [9444, 9208, 10252, 11002, 11420, 11876, 12892, 13437, 15088, 15567] },
  { id: "220916", name: "Hurst-Euless-Bedford", students: [22780, 23065, 23364, 23624, 23756, 22884, 22814, 22865, 23156, 23198], revenue: [10224, 10670, 10909, 11426, 12063, 12263, 13428, 13496, 14644, 15035] },
  { id: "220917", name: "Castleberry", students: [4044, 4002, 3904, 3780, 3641, 3616, 3636, 3701, 3737, 3844], revenue: [11128, 11584, 11601, 12683, 13445, 13774, 15702, 16707, 16437, 17755] },
  { id: "220918", name: "Eagle Mountain-Saginaw", students: [19158, 19591, 19251, 19994, 20963, 21155, 22381, 23119, 23369, 23898], revenue: [10365, 10739, 11333, 12217, 12801, 13584, 14220, 15223, 15915, 15772] },
  { id: "220919", name: "Carroll", students: [8056, 8190, 8341, 8344, 8509, 8318, 8382, 8464, 8280, 8094], revenue: [14663, 16139, 17258, 18846, 18501, 18942, 19386, 21183, 19900, 20482] },
  { id: "220920", name: "White Settlement", students: [6697, 6794, 6842, 6836, 6971, 6690, 6981, 6943, 6877, 6808], revenue: [9966, 10393, 10618, 11471, 11177, 12387, 13660, 14671, 15124, 14933] },
];
const MEASURES = {
  students: { name: "students", format: (v) => fmt.num(v) },
  revenue: { name: "revenue per student", format: (v) => "$" + fmt.num(v) },
};
// One top value per measure for every year, so the bars can be compared when the year changes.
for (const [key, m] of Object.entries(MEASURES)) m.max = Math.max(...DISTRICTS.flatMap((d) => d[key]));

// 1. The state, with its defaults.
const START = { measure: "students", year: 2025, district: "220905" };
const view = urlState(START);
if (!YEARS.includes(view.state.year)) view.write({ year: START.year });
if (!DISTRICTS.some((d) => d.id === view.state.district)) view.write({ district: START.district });
if (!MEASURES[view.state.measure]) view.write({ measure: START.measure });

// 2. The controls and clicks change the state. They draw nothing.
const pick = (d) => view.set({ district: d.id });
const year = yearPicker("year", { years: YEARS, value: view.state.year, label: (y) => fmt.fy(y), onChange: (y) => view.set({ year: y }) });
view.bind({ measure: "measure", year });
document.getElementById("reset").addEventListener("click", () => view.set(START));
copyLink(document.getElementById("share"));

const list = table(document.getElementById("table"), {
  columns: [], className: "bb-table--compact", sort: { key: "students", asc: false },
  rowId: (d) => d.id, onRow: pick,
});
document.getElementById("csv").addEventListener("click", () => list.csv(`tarrant-districts-${view.state.year}.csv`));

// 3. One function draws everything from the state.
function draw(s) {
  const i = YEARS.indexOf(s.year), m = MEASURES[s.measure], fy = fmt.fy(s.year);
  const rows = [...DISTRICTS].sort((a, b) => b[s.measure][i] - a[s.measure][i]);
  const d = rows.find((r) => r.id === s.district), rank = rows.indexOf(d) + 1;
  const change = (r, key) => r[key][i] / r[key][0] - 1;

  document.getElementById("title").textContent = rank === 1
    ? `${d.name} had the most ${m.name} in ${fy}`
    : `${d.name} was ${fmt.ordinal(rank)} of ${rows.length} in ${m.name} in ${fy}`;
  document.getElementById("note").textContent = `${fmt.cap(m.name)} by district, ${fy}. Pick a district to follow it.`;
  bars(document.getElementById("ranking"), rows, {
    label: "name", value: (r) => r[s.measure][i], format: m.format, max: m.max,
    focus: d.name, onPick: pick, ariaLabel: `${fmt.cap(m.name)} by district, ${fy}`,
  });

  document.getElementById("detail").innerHTML = `<h3>${esc(d.name)}</h3>` + factsHTML([
    { label: `Students, ${fy}`, value: fmt.num(d.students[i]), note: i ? `${fmt.change(change(d, "students"), { unit: "%", digits: 0 })} since FY2016` : "" },
    { label: `Revenue per student, ${fy}`, value: "$" + fmt.num(d.revenue[i]), note: i ? `${fmt.change(change(d, "revenue"), { unit: "%", digits: 0 })} since FY2016` : "" },
    { label: `${fmt.cap(m.name)}, FY2016 to FY2025`, value: `<span style="color:var(--chart-1)">${sparkline(d[s.measure], { label: `From ${m.format(d[s.measure][0])} to ${m.format(d[s.measure].at(-1))}` })}</span>` },
  ]);

  list.update(rows, {
    highlight: (r) => r.id === d.id,
    columns: [
      { key: "name", label: "District", rowHeader: true },
      { key: "students", label: `Students<span class="bb-unit">${fy}</span>`, value: (r) => r.students[i], format: (v) => fmt.num(v) },
      { key: "change", label: 'Change<span class="bb-unit">since FY2016</span>', value: (r) => change(r, "students"), format: (v) => fmt.change(v, { unit: "%", digits: 1 }) },
      { key: "revenue", label: `Revenue per student<span class="bb-unit">${fy}</span>`, value: (r) => r.revenue[i], format: (v) => "$" + fmt.num(v) },
    ],
  });
}
view.subscribe(draw);
draw(view.state);
```
```css hidden
.page { padding: var(--space-4); }
```

Change something, then look at the address of this page. Reload it, and the view is still there.

## The parts, in order

| Part | What it does |
| --- | --- |
| [Compact header](page:components/report-header#compact) | Names the data and says how old it is. Two or three lines, so the chart is on the first screen |
| [Controls](page:components/controls-bar) | What to compare, which year. Straight above what they change |
| The chart | Everything at once, with the picked one in the story color |
| [Detail](page:components/facts) | The picked one's own numbers, beside the chart |
| [Table](page:components/table-from-rows) | Every number behind the chart, sortable, with a CSV |
| [Footer](page:components/page-footer) | The source, what the numbers leave out, the code |

Put the chart first. Text about the data goes under it or on another page. On a page people come back to, an introduction is in the way.

## Hold the state in one object

The view is a small object: what is measured, which year, which district. Every control and every click changes that object, and nothing else. One function reads it and draws the page.

- Don't let a control draw. When a click on a bar and a click on a row both call `view.set()`, the chart, the panel and the table can't disagree.
- Draw everything each time. A few hundred rows redraw faster than you can see, and there is no half-updated page to find later.
- Work out what follows from the state, such as the rank or the sorted rows, inside the function. Don't store it.
- Check the state once at the start. People shorten and edit links, so a year or a district from the address may not exist.

[`urlState()`](page:helpers/url-state) keeps the object in the address and calls your function after each change. A setting at its default stays out of the address.

## Start with something picked

An empty detail panel that says "Pick a district" wastes the best spot on the page. Start with the largest, the total, or the one most readers will want. A reader who sees one filled in knows what a click will do.

When there is a real summary, show that instead: the state, the county, all sixteen together. Then picking the same thing twice clears the pick and brings the summary back.

## Make it easy to pick

- The bar, the row in the table and the point on a map all pick the same thing. `onPick` in `bars()` and `onRow` in `table()` make them buttons for the keyboard too.
- The picked one looks picked in every place: the story color in the chart, a tint in the table.
- With more than about 20 things, add a [search field](page:components/search). Nobody finds one county in 254 by looking.
- Say what a click does, once, in the note under the title.

## Say what is shown

Write the title from the state, so it always says what the chart shows: "Fort Worth had the most students in FY2025". A fixed title is wrong as soon as someone changes the year. Put the filters that are on into the note, or in a [notice](page:components/notice) when they hide something. [Filter a chart](page:patterns/filter-a-chart) has more on this.

## Give them the numbers

- The table has the same rows as the chart, with more columns.
- The CSV has the rows on show, with full values and plain column names. Put the filters in the file name.
- "Copy link" copies the view, not just the page. Put it with the controls.

## Phones

- The split becomes one column: chart, detail, table. Keep the chart short enough that the detail isn't a long scroll away. With a long list or a map, use a [map panel](page:maps/legends-and-panel), which comes up from the bottom after a tap.
- `bb-controls--sticky` lets go under 640px, where a bar of controls would cover the chart. If one control matters all the way down, such as a month, keep that one in view and let the rest scroll.
- Four columns fit in the table. With more, use [cards](page:components/table#on-a-phone) or hide the least useful with `.bb-hide-sm`.
- Anything that shows on hover needs a tap as well. Put the numbers that matter in the detail, not only in a tip.

## When to keep the controls in view

Use `bb-controls--sticky` when the bar drives more than one screen of charts and is one line high. If the controls and the chart fit on one screen, leave it off.

## Common mistakes

- **Too many controls.** Each one at least doubles the number of views. Start with the two or three that change the answer, and fold the rest under [More filters](page:components/controls-bar#more-filters).
- **A control far from its chart.** If it drives one panel only, it belongs in that [panel's head](page:components/panel).
- **Scales that jump.** If the longest bar is always full length, a year of losses looks like the year before. Set `max` for all the years.
- **Colors that follow the rank.** The leader is blue, then someone else leads and turns blue. Color belongs to the district, not to its place.
- **A blank chart.** Say that nothing matches, and how to get back. See [empty and loading](page:patterns/empty-and-loading).
- **No default.** The page opens on six empty menus.

## See one

- [US oil and gas](https://danwatt.github.io/ai-experiments/data/us-oil-gas/): one month drives every panel, and the detail starts on the whole country.
- [Tarrant County Schools](https://danwatt.github.io/ai-experiments/schools/tarrant-county-schools-fable-5.2-medium/): three views that share a district, a year and a unit, with a link for each.
- [Texas Interconnection Queue](https://danwatt.github.io/ai-experiments/data/ercot-queue-opus-5.5-high/#explore): an explorer inside a report.
- The [explorer template](root:templates/explorer.html): lines and a year range, on sample data.

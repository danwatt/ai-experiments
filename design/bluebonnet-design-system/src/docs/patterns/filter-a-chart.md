---
title: Filter a chart
summary: A bar of controls that changes one chart and one table, with a line that says what is shown and a way back.
keywords: controls, segmented, search, year, dropdown, reset, clear filters, steady scale, count, no results
related: components/controls-bar, components/segmented, components/year-picker, components/search, components/notice, helpers/url-state, patterns/build-an-explorer, patterns/empty-and-loading
---

A filter helps when readers want different parts of the same data. It also hides things. After every change the reader should be able to tell what is shown, what is left out, and how to get everything back.

```html demo
<div class="bb-controls">
  <div class="bb-control"><span class="bb-control__label" id="show-l">Districts</span>
    <div class="bb-seg" id="show" aria-labelledby="show-l"><button data-value="all">All</button><button data-value="yes">With a hospital</button><button data-value="no">Without</button></div></div>
  <div class="bb-control"><label class="bb-control__label" for="year">Tax year</label>
    <select class="bb-field__control bb-select" id="year"></select></div>
  <div class="bb-control bb-control--grow"><label class="bb-control__label" for="find">Find a district or county</label>
    <input class="bb-field__control bb-search" id="find" type="search" placeholder="Rankin, El Paso" autocomplete="off"></div>
  <div class="bb-controls__end"><button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" id="reset">Reset</button></div>
</div>

<figure class="bb-chart bb-chart--unnumbered">
  <h2 class="bb-chart__title" id="title"></h2>
  <p class="bb-chart__note" id="note" role="status"></p>
  <ol id="rates"></ol>
  <p class="bb-empty" id="none" hidden>No district here has that in its name or county. Check the spelling, or press Reset to see all 20.</p>
  <p class="bb-chart__source">Source: <a href="https://comptroller.texas.gov/taxes/property-tax/rates/">Texas Comptroller, special district rates and levies</a></p>
</figure>
<div class="bb-table-wrap"><table id="table"></table></div>
```
```js run
import { bars, fmt, table, urlState, yearPicker } from "./dist/1.2/bluebonnet-report.js";

const YEARS = [2021, 2022, 2023, 2024, 2025];
// The 20 hospital districts that levied the most in 2025. Rate is dollars per $100 of taxable value, levy is $ millions.
const DISTRICTS = [
  { name: "Harris County", county: "Harris", hospital: true, rate: [0.1616, 0.1483, 0.1434, 0.1635, 0.1876], levy: [836.1, 861.8, 929.8, 1073.4, 1272.5] },
  { name: "Dallas County", county: "Dallas", hospital: true, rate: [0.2550, 0.2358, 0.2195, 0.2120, 0.2120], levy: [768.6, 819.2, 839.7, 889.6, 954.7] },
  { name: "University Health", county: "Bexar", hospital: true, rate: [0.2762, 0.2762, 0.2762, 0.2762, 0.2762], levy: [546.0, 628.5, 694.0, 671.6, 688.4] },
  { name: "Tarrant County", county: "Tarrant", hospital: true, rate: [0.2244, 0.2244, 0.1945, 0.1825, 0.1650], levy: [523.2, 590.6, 559.3, 524.9, 492.6] },
  { name: "Travis County", county: "Travis", hospital: false, rate: [0.1118, 0.0987, 0.1007, 0.1080, 0.1180], levy: [265.7, 287.7, 322.1, 351.9, 385.3] },
  { name: "R. E. Thomason", county: "El Paso", hospital: true, rate: [0.2581, 0.2352, 0.2356, 0.2195, 0.2409], levy: [130.8, 136.0, 150.2, 155.6, 183.1] },
  { name: "Montgomery County", county: "Montgomery", hospital: false, rate: [0.0567, 0.0502, 0.0498, 0.0497, 0.0473], levy: [38.7, 43.2, 47.5, 51.5, 52.4] },
  { name: "Midland Memorial", county: "Midland", hospital: true, rate: [0.1086, 0.0814, 0.0731, 0.0763, 0.0737], levy: [43.3, 44.7, 43.9, 46.8, 49.9] },
  { name: "Ector County", county: "Ector", hospital: true, rate: [0.1500, 0.1099, 0.0887, 0.1004, 0.2133], levy: [23.7, 19.6, 18.7, 21.3, 48.8] },
  { name: "Nueces County", county: "Nueces", hospital: false, rate: [0.1115, 0.0988, 0.0852, 0.0892, 0.0895], levy: [39.4, 39.7, 41.2, 42.4, 42.9] },
  { name: "Reeves County", county: "Reeves", hospital: true, rate: [0.2500, 0.1266, 0.1168, 0.1113, 0.1247], levy: [35.2, 37.9, 39.8, 39.1, 40.4] },
  { name: "Lubbock County", county: "Lubbock", hospital: true, rate: [0.1032, 0.1032, 0.1032, 0.0997, 0.0997], levy: [26.6, 30.2, 34.0, 35.4, 36.6] },
  { name: "Rankin", county: "Upton", hospital: true, rate: [0.2056, 0.2056, 0.1839, 0.2107, 0.2645], levy: [13.2, 26.5, 28.9, 29.9, 35.8] },
  { name: "Martin County", county: "Martin", hospital: true, rate: [0.2600, 0.1291, 0.1170, 0.1319, 0.1286], levy: [23.4, 25.5, 28.0, 31.5, 35.3] },
  { name: "Hunt County Memorial", county: "Hunt", hospital: true, rate: [0.2358, 0.2090, 0.1978, 0.2004, 0.2072], levy: [19.9, 22.3, 26.0, 29.1, 32.9] },
  { name: "Andrews County", county: "Andrews", hospital: true, rate: [0.5570, 0.3628, 0.2753, 0.2621, 0.3138], levy: [25.5, 25.0, 24.9, 26.9, 29.2] },
  { name: "Parker County", county: "Parker", hospital: false, rate: [0.1051, 0.1051, 0.0922, 0.0895, 0.0841], levy: [19.4, 21.2, 23.8, 24.9, 25.8] },
  { name: "Matagorda County", county: "Matagorda", hospital: true, rate: [0.2913, 0.2899, 0.2638, 0.2399, 0.2288], levy: [15.7, 17.0, 17.6, 18.5, 23.6] },
  { name: "Pecos County Memorial", county: "Pecos", hospital: true, rate: [null, null, 0.4000, 0.4345, 0.4150], levy: [null, null, 23.6, 23.9, 22.4] },
  { name: "Palo Pinto", county: "Palo Pinto", hospital: true, rate: [0.3535, 0.3041, 0.3021, 0.2991, 0.3072], levy: [13.4, 16.0, 16.7, 18.6, 20.6] },
];
const cents = (v) => fmt.num(v * 100, { digits: 1 }) + "¢";
const TOP = Math.max(...DISTRICTS.flatMap((d) => d.rate));   // the same scale for every year and every filter

const START = { show: "all", year: 2025, find: "" };
const view = urlState(START);
if (!YEARS.includes(view.state.year)) view.write({ year: START.year });
const year = yearPicker("year", { years: YEARS, value: view.state.year, onChange: (y) => view.set({ year: y }) });
view.bind({ show: "show", year, find: "find" });
document.getElementById("reset").addEventListener("click", () => view.set(START));

const list = table(document.getElementById("table"), {
  columns: [], sort: { key: "rate", asc: false }, className: "bb-table--compact",
  empty: "No district matches.",
});

function draw({ show, year, find }) {
  const i = YEARS.indexOf(year), q = find.trim().toLowerCase();
  const found = DISTRICTS.filter((d) =>
    (show === "all" || d.hospital === (show === "yes")) && `${d.name} ${d.county} County`.toLowerCase().includes(q));
  const rows = found.filter((d) => d.rate[i] != null).sort((a, b) => b.rate[i] - a.rate[i]);
  const missing = found.filter((d) => d.rate[i] == null);
  const group = { all: "", yes: " with a hospital", no: " without a hospital" }[show];

  document.getElementById("title").textContent = !rows.length ? "Nothing to show"
    : rows.length === 1 ? `${rows[0].name} taxed ${cents(rows[0].rate[i])} per $100 in ${year}`
      : `${rows[0].name} had the highest rate in ${year}, at ${cents(rows[0].rate[i])}`;
  document.getElementById("note").textContent = `Property tax per $100 of taxable value. Showing ${rows.length} of ${DISTRICTS.length} large hospital districts${group}${q ? `, matching “${find.trim()}”` : ""}.`
    + (missing.length ? ` ${missing.map((d) => d.name).join(", ")} has no figure for ${year}.` : "");
  document.getElementById("none").hidden = found.length > 0;
  bars(document.getElementById("rates"), rows, {
    label: "name", value: (d) => d.rate[i], format: cents, max: TOP, ariaLabel: `Hospital district tax rates, ${year}`,
  });
  list.update(found, { columns: [
    { key: "name", label: "District", rowHeader: true },
    { key: "county", label: "County", className: "bb-hide-sm" },
    { key: "rate", label: `Rate<span class="bb-unit">per $100, ${year}</span>`, value: (d) => d.rate[i], format: cents },
    { key: "levy", label: `Levy<span class="bb-unit">$ millions, ${year}</span>`, value: (d) => d.levy[i], format: (v) => fmt.num(v, { digits: 1 }) },
  ] });
}
view.subscribe(draw);
draw(view.state);
```

Go from 2021 to 2025. Andrews County's bar shrinks by almost half, and the others can be compared with it, because every state has the same scale.

## The parts, in order

1. The [controls bar](page:components/controls-bar), straight above the chart. The control that changes the most comes first, Reset last.
2. The title, rewritten for each state.
3. The note, with the unit and what is shown.
4. The chart.
5. The table, with the same rows. The filter applies to both, always.

## Choose the controls

| The reader picks | Use |
| --- | --- |
| One of two to five short options | [Segmented control](page:components/segmented) |
| One of more, or long names | [Select](page:components/select) |
| A year | [Year picker](page:components/year-picker): a select, or chips for up to ten years |
| Several at once | [Chips](page:components/chips) or checkboxes |
| A range | [Two-ended slider](page:components/slider) |
| One name out of many | [Search with suggestions](page:components/search), which picks one |
| Every name with some letters in it | A search box, which narrows the list as they type |

Call the first option "All", and start on it. A page that opens with something already filtered out has to say so in a [notice](page:components/notice).

## Filter, or point it out

If the reader wants to see how one thing compares, taking the others away is the wrong move. Keep them all and draw the one in the story color: `focus` in `bars()` and `lineChart()`. Filter when the others are clutter, or when there are too many to read.

| The reader asks | Do |
| --- | --- |
| How does Tarrant County compare? | Point it out |
| Which districts have no hospital? | Filter |
| Is it the same without the big four? | Filter, and say the big four are out |

## Say what is shown

- **In the title.** Write it from the rows on screen. If that is too hard to do well, use a plain label that is always true: "Tax rate by hospital district, 2025".
- **In the note.** Give the count out of the total: "4 of 20". Give it `role="status"`, so a screen reader hears it change.
- **In a [notice](page:components/notice)** when a filter leaves out something the reader could miss, such as small counties or a partial year.
- **In the file name** of the CSV.

If the chart shows shares, say what they are a share of. After a filter, "30%" could be of the rows on screen or of all of them. Keep it one or the other for every state. All of them is usually what people expect.

## Keep the scale steady

When the scale follows the data, every state looks alike: the longest bar is always full length. Work out the top value once, over every year and every filter, and pass it each time.

- `max` in [`bars()`](page:components/bars), `domain` in [`valueAxis()`](page:charts/axes), `breaks` in [`bins()`](page:maps/choropleth#choose-the-steps).
- Keep the color of each thing too. Pass [`categorical()`](page:charts/choosing-colors) the full list of names, not the ones left after the filter.
- Keep the order of the parts in a stack.
- A new measure is a new scale. Changing dollars to percent should change the axis.

Let the scale change when the filtered rows would be too small to read. A chart of the four smallest districts on Harris County's scale is four slivers. Then say so in the note: "Scale changed to fit".

## Give a way back

- One **Reset** button puts every control back, search box included.
- It resets the filters only. It keeps the sort, the theme and the picked row.
- When nothing matches, say how to widen the search. See [empty and loading](page:patterns/empty-and-loading).

## Common mistakes

- **The chart is filtered and the table isn't**, or the stats above are not. Everything under the controls follows them. What doesn't belongs above them.
- **The title still says "all".** It was true when the page opened.
- **Missing rows vanish.** Pecos County has no rate for 2021. The note says so, and the table has a dash. Otherwise a reader takes it for a filter.
- **A Go button.** Redraw as each control changes. Wait for a button only when a change takes seconds.
- **Search that wants an exact name.** Match any part, ignore capitals, and accept the county as well as the district.

## See one

- [Texas Public Hospitals](https://danwatt.github.io/ai-experiments/data/texas-public-hospitals-opus-5.5-medium/): a search and a checkbox over the full table, with the levies used here.
- [Texas Interconnection Queue](https://danwatt.github.io/ai-experiments/data/ercot-queue-opus-5.5-high/#explore): five controls for a map, a chart and a table, with a notice when they show one county.
- [Tarrant County 2026 Election](https://danwatt.github.io/ai-experiments/midterms/tarrant-2026/): filters over 87 races, with a count and a reset.

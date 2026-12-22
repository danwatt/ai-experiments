---
title: Estimates and gaps
summary: Show what isn't final, isn't finished or isn't there, so no one takes a gap for a zero or a guess for a count.
keywords: missing data, no data, null, zero, preliminary, provisional, partial year, year to date, revised, restated, projection, uncertainty, hatch
needs: charts
related: charts/annotations, charts/line, components/badge, components/notes-and-citations, components/caveat, maps/choropleth, patterns/empty-and-loading, patterns/cite-sources
---

Real data has holes. A month isn't settled, a year isn't over, a district didn't report. Each of those looks like news if you draw it like the rest. Make it look different, and say why next to it.

```html demo plain
<figure class="bb-chart" id="fig-months">
  <h2 class="bb-chart__title">Solar made 22% more through November than in the same months of 2025</h2>
  <p class="bb-chart__note">Solar electricity on the ERCOT grid, terawatt-hours a month. October and November 2026 are first settlements and can still change. December isn't out yet.</p>
  <div class="bb-legend bb-legend--inline" id="months-key"></div>
  <div class="bb-chart__plot" id="months" style="--bb-plot-h: 280px" data-label="Solar electricity by month, 2025 and 2026. Every month of 2026 through November is above the same month of 2025. There is no figure for December 2026."></div>
  <p class="bb-chart__source">Source: <a href="https://www.ercot.com/gridinfo/generation">ERCOT fuel mix report</a>, through November 2026</p>
</figure>
```
```js run
import { legend, story } from "./dist/1.2/bluebonnet-charts.js";
import { barChart, chart, figureData, hatch, tipText, valueAxis } from "./dist/1.2/bluebonnet-marks.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const solar = {
  2025: [3.34, 3.69, 5.18, 5.31, 6.55, 6.97, 7.25, 7.42, 6.96, 6.18, 4.89, 4.07],
  2026: [4.57, 5.39, 6.77, 5.77, 7.88, 8.02, 9.66, 10.05, 8.06, 6.33, 5.22, null],   // null, not 0
};
const rows = MONTHS.flatMap((month, i) => ["2025", "2026"].map((year) => ({
  month, year, twh: solar[year][i], early: year === "2026" && i >= 9,
})));
const colors = { domain: ["2025", "2026"], range: [story.context, "var(--chart-1)"] };

legend("months-key", [
  { label: "2025", color: story.context },
  { label: "2026", color: "var(--chart-1)" },
  { label: "2026, not final", color: "var(--chart-1)", shape: "hatch" },
]);
chart("months", barChart(rows.filter((d) => d.twh != null), {
  x: "month", y: "twh", z: "year", group: true, color: colors, domain: MONTHS,
  fill: (d) => (d.early ? hatch() : colors.range[colors.domain.indexOf(d.year)]),
  valueAxis: valueAxis({ label: "Terawatt-hours" }),
  tip: tipText((d) => `${d.month} ${d.year}: ${fmt.num(d.twh, { digits: 1 })} terawatt-hours${d.early ? ", not final" : ""}`),
}));
figureData("fig-months", MONTHS.map((month, i) => ({ month, a: solar[2025][i], b: solar[2026][i], status: i === 11 ? "Not out yet" : i >= 9 ? "Not final" : "" })), [
  { key: "month", label: "Month" }, { key: "a", label: "2025", numeric: true }, { key: "b", label: "2026", numeric: true }, { key: "status", label: "2026 status" },
], { caption: "Solar electricity, terawatt-hours", name: "ercot-solar-by-month" });
```

Three things are marked: two months that can change, one that isn't there, and a year that isn't over. The headline compares eleven months with the same eleven.

## Know which kind you have

| What happened | Show | Say |
| --- | --- | --- |
| It was measured, and it was zero | `0`, the lowest color, a bar with no length | 0 |
| No one counted, or no one published it | A dash, a gap in the line, the map's land color | "No count in 1971" |
| There is nothing to count there | Words in place of the number | "No Republican ran" |
| It was held back: too few, or not reliable | A dash | "Fewer than 10 students" |
| It isn't out yet | A dash, or an empty place on the axis | "December isn't out yet" |
| It is out but not final | The number, hatched or with a badge | "Preliminary" |
| Someone worked it out from other numbers | The number, marked, and rounded | "About 31.3 million, an estimate" |

The reason matters as much as the mark. "No data" makes a reader wonder. "The district didn't report" answers them.

## Zero and missing in a table

Leave a missing value out of the row, or give it `null`. [`table()`](page:components/table-from-rows) prints an en dash, sorts it last in both directions, and writes an empty cell in the CSV. Put the reason in a note under the table.

```html demo
<div class="bb-table-wrap"><table id="taxes"></table></div>
<p class="bb-chart__note">Millions of dollars. <b>2022</b> for Harris Health is seven months long, because it moved the end of its year from February to September. A year's tax counts in the year it is levied for, so almost none falls in those months. <b>2021</b> for JPS was restated in its 2022 report, and the later figure is used. UMC Lubbock's audits from before 2019 couldn't be found online.</p>
```
```js run
import { fmt, table } from "./dist/1.2/bluebonnet-report.js";

const YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024];
const taxes = [
  { system: "Harris Health", 2018: 739.022, 2019: 767.515, 2020: 780.713, 2021: 814.846, 2022: 2.237, 2023: 822.755, 2024: 874.155 },
  { system: "JPS", 2018: 380.265, 2019: 413.858, 2020: 460.128, 2021: 479.150, 2022: 513.773, 2023: 574.072, 2024: 538.554 },
  { system: "UMC Lubbock", 2018: null, 2019: 23.267, 2020: 24.006, 2021: 25.839, 2022: 29.329, 2023: 32.880, 2024: 35.819 },
];
const SHORT = '<span class="bb-badge bb-badge--sm bb-badge--prelim">7 months</span>';
table(document.getElementById("taxes"), {
  caption: "Property tax, by fiscal year",
  className: "bb-table--compact",
  columns: [
    { key: "system", label: "District", rowHeader: true },
    ...YEARS.map((y) => ({ key: String(y), label: String(y), format: (v, r) => fmt.num(v, { digits: 1 }) + (y === 2022 && r.system === "Harris Health" ? ` ${SHORT}` : "") })),
  ],
}).update(taxes);
```

- Never type a 0 for something you don't know. It pulls down every average and every total after it.
- Say so when a total has a part missing: "five of six districts".
- An average of the years you have isn't an average of all the years. Say which ones went in.

## Missing years in a chart

- **Lines** break. `gaps: true` in [`lineChart()`](page:charts/line#missing-years) dashes across the hole. A solid line there claims to know what happened.
- **Columns** leave an empty place. Give the axis every year with `domain`, or the gap closes up and no one sees it.
- **Maps** keep the land color, with the reason in the [legend](page:maps/choropleth#missing-values): `noData: "Not surveyed"`.
- **Bars** in a ranking leave the row out, and the note says who is missing. In [diverging bars](page:components/diverging-bars), `na` puts the reason where the bar would be.

If what was counted changed along the way, that is a gap too. ERCOT's monthly report has figures for storage only from January 2022. Mark the year with a [reference line](page:charts/annotations) and don't compare across it.

## A year that isn't over

Eleven months next to twelve looks like a drop. Pick one:

- **Compare the same months**, as the example does. This is nearly always the best choice.
- **Hatch the unfinished year** and say how far it goes: "2026 runs through November". It works when the short year is already higher. See [estimates on a chart](page:charts/annotations#estimates).
- **Leave it out**, and say so. Best when it has only a month or two.

Don't scale eleven months up to twelve. December isn't an average month, least of all for solar.

## Preliminary numbers

- Hatch the bar with `hatch()`, or mark the row with [`bb-badge--prelim`](page:components/badge). Say what would make it final, and when that is.
- Don't put a preliminary number in the headline if a small change would make it wrong. "Solar passed coal" is safe at 78 against 57. It wouldn't be at 63.1 against 63.0.
- In the CSV, give the status its own column. Hatching doesn't survive a download.

## Estimates and projections

- Say "about", and round to what the method can support. 31.3 million, not 31,290,831.
- Give the range if there is one, in the text and as a band with [`uncertainty()`](page:charts/annotations#estimates).
- A projection is a dashed line from the last real point, with a name and a date: "ERCOT's forecast, made in April".
- When counts and estimates share a table, mark the estimates, not the counts. See [`.bb-est`](page:components/notes-and-citations).

## When numbers are revised

Agencies change old numbers. Use the newest figure for every year, and take them all from the newest file if you can. Two editions in one line can make a step that never happened.

If a revision changes something you have already published, put a dated note at the top. Say whether a finding changed.

```html demo open
<p class="bb-update"><b>Updated Dec 10, 2026.</b> ERCOT settled its figures for September. Solar for the year so far is 0.1 terawatt-hours higher. No finding changed.</p>
```

That is a made-up revision. If it was your mistake and not theirs, use [`bb-update--correction`](page:components/caveat#update-and-correction).

## Common mistakes

- **A zero that means "we don't know".** Check what the source uses for missing: 0, -1, 999, a blank, a star.
- **The gap is only in the methods.** Put it where the reader sees the number.
- **One hatch for two meanings.** If a bar is both unfinished and not final, say it in words.
- **Gray for no data and gray for the middle.** On a [diverging map](page:maps/choropleth#change-around-a-middle), the middle is gray. Give missing areas the land color and their own entry in the legend.
- **Five decimal places on an estimate.**

## See one

- [Texas Jails, Prisons and City Crime](https://danwatt.github.io/ai-experiments/data/tx-justice-opus-5.5-low/): jail counts with missing years, counties left off the map and the reason for each.
- [Texas Public Hospitals](https://danwatt.github.io/ai-experiments/data/texas-public-hospitals-opus-5.5-medium/): a seven-month year, marked in every chart it appears in.
- [DFW Election-Day Gas Prices](https://danwatt.github.io/ai-experiments/data/election-gas-prices-sonnet-5.5-high/): preliminary prices with a badge.

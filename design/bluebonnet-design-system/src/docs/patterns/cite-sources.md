---
title: Cite sources
summary: Link each number to where it came from, list the sources, say how old the data is, and leave notes for the next refresh.
keywords: citation, reference, footnote, attribution, provenance, source link, data date, refresh, update, readme
related: components/sources, components/source-cells, components/notes-and-citations, components/page-footer, components/report-header, charts/figure, patterns/estimates-and-gaps
---

A reader who doubts a number should be able to check it in one click. It helps you too. A number you can't link to anything is a number to look up again.

```html demo
<p style="margin-top: 0"><span class="bb-stamp">Data through fiscal 2024</span></p>
<h2 style="margin-top: var(--space-3)">Property tax covers a smaller share of what JPS spends</h2>
<p>The Tarrant County Hospital District, which runs JPS, took in <a class="bb-cite" href="https://www.jpshealthnet.org/sites/default/files/2024-12/Tarrant-Co-Hosp-Dist-JPS-Health-Network-2024-FS.pdf#page=14">$538.6 million</a> in property tax in fiscal 2024. That equals 34% of its operating expenses, down from 40% in 2020.<sup class="bb-fn"><a href="#src-audits"></a></sup></p>

<div class="bb-table-wrap"><table id="jps"></table></div>
<p class="bb-chart__note">Millions of dollars, years ending September 30. The share is worked out here, from the two columns before it. Click a number to see the page it is on.</p>

<h3>Sources</h3>
<ol class="bb-sources">
  <li id="src-audits">JPS Health Network, <a href="https://www.jpshealthnet.org/sites/default/files/2024-12/Tarrant-Co-Hosp-Dist-JPS-Health-Network-2024-FS.pdf">audited financial statements, fiscal 2024</a>, and the reports for <a href="https://www.jpshealthnet.org/sites/default/files/2023-01/JPS-Health-Network-Financial-Statements-2022.pdf">2022</a> and <a href="https://www.jpshealthnet.org/sites/default/files/2022-03/JPS-Health-Network-Financial-Statement-Year-Ended-2021-and-2020.pdf">2021</a>. <span class="bb-sources__meta">Revenue and expenses for the whole district.</span></li>
</ol>

<footer class="bb-foot">
  <p>Figures were typed in from the audits and checked against their totals. JPS has posted its recent audits between December and March.</p>
  <ul class="bb-foot__links">
    <li><a href="https://github.com/danwatt/ai-experiments/tree/master/data/texas-public-hospitals-opus-5.5-medium">Code and data</a></li>
    <li><a href="https://danwatt.github.io/ai-experiments/data/texas-public-hospitals-opus-5.5-medium/README.html">How to refresh it</a></li>
  </ul>
</footer>
```
```js run
import { fmt, footnotes, sourceCells, table } from "./dist/1.2/bluebonnet-report.js";

const SITE = "https://www.jpshealthnet.org/sites/default/files/";
const REPORTS = {
  2021: { name: "fiscal 2021 and 2020", href: SITE + "2022-03/JPS-Health-Network-Financial-Statement-Year-Ended-2021-and-2020.pdf" },
  2022: { name: "fiscal 2022 and 2021", href: SITE + "2023-01/JPS-Health-Network-Financial-Statements-2022.pdf" },
  2024: { name: "fiscal 2024 and 2023", href: SITE + "2024-12/Tarrant-Co-Hosp-Dist-JPS-Health-Network-2024-FS.pdf" },
};
// Each row keeps the report and the PDF page it was read from.
const rows = [
  { year: 2020, tax: 460.128, spent: 1145.737, report: 2021, page: 15 },
  { year: 2021, tax: 479.150, spent: 1227.208, report: 2022, page: 18 },
  { year: 2022, tax: 513.773, spent: 1375.353, report: 2024, page: 8 },
  { year: 2023, tax: 574.072, spent: 1493.202, report: 2024, page: 14 },
  { year: 2024, tax: 538.554, spent: 1599.740, report: 2024, page: 14 },
];
const LINES = { tax: "Property tax revenue", spent: "Total operating expenses" };
const millions = (v) => fmt.num(v, { digits: 1 });

table(document.getElementById("jps"), {
  caption: "JPS property tax and spending",
  className: "bb-table--compact",
  columns: [
    { key: "year", label: "Fiscal year", rowHeader: true, text: true, format: (v) => String(v) },
    { key: "tax", label: "Property tax", format: millions, src: (r) => `${r.year}/tax` },
    { key: "spent", label: "Operating expenses", format: millions, src: (r) => `${r.year}/spent` },
    { key: "share", label: "Tax as a share", value: (r) => r.tax / r.spent, format: (v) => fmt.pct(v, { digits: 0 }) },
  ],
}).update(rows);

sourceCells((el) => {
  const [year, line] = el.dataset.src.split("/");
  const row = rows.find((r) => r.year === +year), report = REPORTS[row.report];
  return {
    title: `JPS audited statements, ${report.name}`,
    lines: [`PDF page ${row.page}: ${LINES[line]}.`],
    links: [{ href: `${report.href}#page=${row.page}`, label: "Open that page (PDF)" }],
  };
});
footnotes();
```

The page number sits in the data, next to the figure. The link in the pop-up is built from it.

## Choose how to cite

| What you are citing | Use |
| --- | --- |
| One number in a sentence | [`.bb-cite`](page:components/notes-and-citations): the number is the link |
| A sentence, or a claim with no number | [Footnote marker](page:components/notes-and-citations) to the source list |
| A figure, or a table from one file | The [source line](page:charts/figure) under it |
| A table where each number has its own page | [Source cells](page:components/source-cells) |
| A number you worked out | The [methods](page:components/sources#methods), or a note under the table. Cite what went into it |
| Everything on the page, from one source | The [page footer](page:components/page-footer), once |
| The map under the data | The source line: "Base map: US Census Bureau, Natural Earth" |

One of these per number is enough. A sentence with a linked number, a marker and a note is hard to read.

## Write the source

An entry in the [source list](page:components/sources) says who published it, what it is called, and which part you used. Link the name of the thing.

> ERCOT, [Generation Interconnection Status report](https://www.ercot.com/mp/data-products/data-product-details?id=PG7-200-ER). November 2026, published December 1, 2026. Large and small generator sheets.

- **Go to the original.** Cite the agency, not the news story or the site that copied it.
- **Link to the closest place you can.** The table, not the agency's front page. For a PDF, add `#page=14` to the address, and count pages the way the PDF viewer does.
- **If the file may move, link the page that lists it as well.** Agencies rename files every year. If it is already gone, link the copy in the Internet Archive and say so.
- **If there is no link**, say how you got it: a records request, a phone call, a printed report. Give the date.

## Say how old it is

Three dates can matter. Most pages need two.

| Date | Where it goes |
| --- | --- |
| How far the data goes: "Data through November 2026" | The [byline or a stamp](page:components/report-header#data-stamp), near the title |
| When you published | The byline |
| When you downloaded it | The footer or the source entry, for data that gets revised |

On an explorer that people come back to, put the first one in a stamp at the top. If the source has newer numbers than the page, say that in the stamp too, with `bb-stamp--stale`.

## Notes for the next refresh

You will be back in a year with none of this in your head. Write it down in a README beside the data, while you still know it.

```text
# Texas public hospitals: refreshing the data

Run      docker compose run --rm build        fetches, checks and writes data.js
New data CMS cost reports, the Comptroller's tax levies, each hospital's audit. Three schedules.

By hand  Audited figures are typed in from PDFs, one file per hospital in audited/.
         Copy last year's block, fill it in, and add the PDF's address.
Checks   check.py stops if a year doesn't add up. locate_pages.py finds the page numbers.

Then     Update the headline, the short version and the byline date. They are written by hand.
         Compare last year's numbers with the new file. Agencies revise them.
```

- Fetching and shaping the data are scripts, kept with the page. If a step has to be done by hand, the notes say which and how.
- Have the script stop when something looks wrong: a column that moved, a total that doesn't add up, fewer rows than last time.
- List the sentences that have numbers typed into them. Those are the ones that go stale.
- Keep large downloads out of the repository. Keep the small file the page loads, and the script that makes it.

## Common mistakes

- **"Source: Census."** Which table, and which year?
- **A link to a search page or a dashboard** that opens on something else for the next person.
- **Sources for the text and none for the chart.** People share charts on their own. Each one carries its source line.
- **A number no one can find.** You added three columns and rounded. Say so in the note.
- **A date that says when the page was built.** It looks fresh, and the data in it is two years old.
- **Links that look like footnotes to nowhere.** Call `footnotes()` after the text is on the page, and click through each one.

## See one

- [Texas Public Hospitals](https://danwatt.github.io/ai-experiments/data/texas-public-hospitals-opus-5.5-medium/): every figure in the tables opens its page in an audit or its row in a file. The [README](https://danwatt.github.io/ai-experiments/data/texas-public-hospitals-opus-5.5-medium/README.html) says what is still done by hand.
- [Texas Interconnection Queue](https://danwatt.github.io/ai-experiments/data/ercot-queue-opus-5.5-high/): linked numbers, footnotes and page numbers for typed-in figures.

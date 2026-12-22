---
title: Source cells
summary: Numbers that show where they came from. Hover for the document and page, click for the links.
keywords: provenance, citation, data-src, audit trail, reference, hover source, link to source, footnote
classes: bb-src
js: bluebonnet-report.js: sourceCells
related: components/table, components/table-from-rows, components/sources, components/notes-and-citations, patterns/cite-sources
---

```html thumb
<div style="width:13rem"><table class="bb-table bb-table--compact"><tbody><tr><td>Parkland</td><td class="bb-num"><span style="text-decoration:underline dotted;text-underline-offset:3px">816.4</span></td></tr></tbody></table><div style="margin-top:6px;padding:6px 8px;background:var(--surface-raised);border:var(--border-control);border-radius:var(--radius-sm);font:var(--text-caption)"><b>Audited statements</b><br>PDF page 14</div></div>
```

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--nums">
  <caption>Hospital district budgets, fiscal 2024</caption>
  <thead><tr><th scope="col">District</th><th scope="col">Property tax<span class="bb-unit">$ millions</span></th><th scope="col">Operating expenses<span class="bb-unit">$ millions</span></th></tr></thead>
  <tbody>
    <tr><th scope="row">Parkland</th><td data-src="parkland/tax">816.4</td><td data-src="parkland/expenses">3,135.4</td></tr>
    <tr><th scope="row">JPS</th><td data-src="jps/tax">538.6</td><td data-src="jps/expenses">1,599.7</td></tr>
  </tbody>
</table></div>
```
```js run
import { sourceCells } from "./dist/1.2/bluebonnet-report.js";

const FILES = {
  parkland: { name: "Parkland Health", page: 14, href: "https://app.fac.gov/dissemination/report/pdf/2024-09-GSAFAC-0000351037" },
  jps: { name: "JPS Health Network", page: 14, href: "https://www.jpshealthnet.org/sites/default/files/2024-12/Tarrant-Co-Hosp-Dist-JPS-Health-Network-2024-FS.pdf" },
};
const LINES = { tax: "Property tax revenue", expenses: "Total operating expenses" };

sourceCells((el) => {
  const [id, line] = el.dataset.src.split("/");
  const f = FILES[id];
  return f && {
    title: `${f.name}, audited statements, FY2024`,
    lines: [`PDF page ${f.page}: ${LINES[line]}.`],
    links: [{ href: f.href, label: "Open the audit (PDF)" }],
  };
});
```

## When to use

- In a table of figures copied from documents, where each number has its own page.
- When readers may doubt a number, or need to check it: budgets, audits, election returns.

## When not to use

- When the whole table comes from one file. One link in the [caption or sources](page:components/sources) is enough.
- For a claim in a sentence. Use a [footnote marker](page:components/notes-and-citations).
- For a number you worked out. Say how in the [methods](page:components/sources#methods), and give the numbers it came from their own sources.

## Setting it up

Put a `data-src` on each number that has a source, with whatever key your data uses. Then call `sourceCells()` once with a function that turns an element into its source. Return null when there is none, and nothing opens.

It keeps watching the page, so tables drawn or redrawn later work without another call. In [`table()`](page:components/table-from-rows), the `src` of a column writes the attribute:

```js
{ key: "tax", label: "Property tax", format: millions, src: (r) => `${r.id}/tax` }
```

It works outside tables too. Put `data-src` on a `span` in a sentence, or on a value in a [key-value list](page:components/key-value-list). Where rows can be clicked, a click on a sourced number opens the source and not the row.

## What to say

- **Title:** who published it, what it is, and the year.
- **Lines:** the page, the table and the name of the line, as the document prints them. Someone with the PDF open should find the number in seconds.
- **Links:** the document itself, not a landing page. A PDF link can end in `#page=14`.
- Match the document's own words, even when your column has a plainer name.

## Accessibility

- Each number takes a tab stop. Focus shows the preview, Enter or Space opens the dialog, and Escape closes either one.
- The preview is only a hint: links are in the dialog, where a keyboard and a phone can reach them. A tap opens the dialog.
- After the dialog closes, focus returns to the number.
- Every sourced number adds a tab stop, so a table with hundreds of them is slow to tab through. Keep other controls before the table.

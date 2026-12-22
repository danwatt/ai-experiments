---
title: Report layout
summary: The page grid for a report: a reading column, wide figures, side notes, and numbers for figures and tables.
keywords: article, grid, page, column, measure, wide, full bleed, figure numbers, numbered sections, margin
classes: bb-report
related: components/report-header, components/notes-and-citations, components/panel, foundations/layout, patterns/write-a-report, components/print-and-share
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110"><rect x="70" y="8" width="80" height="9" fill="var(--ink)"/><g fill="var(--line-strong)"><rect x="70" y="24" width="80" height="3"/><rect x="70" y="30" width="76" height="3"/><rect x="70" y="36" width="58" height="3"/></g><g fill="var(--accent)"><rect x="158" y="24" width="10" height="1"/></g><g fill="var(--line)"><rect x="158" y="28" width="36" height="2.5"/><rect x="158" y="33" width="28" height="2.5"/></g><rect x="26" y="46" width="168" height="26" fill="var(--brand-soft)" stroke="var(--brand)" stroke-width=".75"/><g fill="var(--line-strong)"><rect x="70" y="79" width="80" height="3"/><rect x="70" y="85" width="62" height="3"/></g><rect x="0" y="94" width="220" height="14" fill="var(--surface-sunken)" stroke="var(--line)" stroke-width=".75"/></svg>
```

```html demo nocode flush
<div class="frame-bar"><div class="bb-seg" id="frame-width" role="group" aria-label="Width of the example">
  <button type="button" data-value="1200">Wide screen</button><button type="button" data-value="390">Phone</button>
</div></div>
<div class="frame" id="frame"></div>
```
```css hidden
.frame-bar { padding: var(--space-3); }
.frame { overflow: hidden; border-top: var(--rule-hair); }
.frame iframe { display: block; border: 0; transform-origin: 0 0; }
```
```js run hidden
import { segmented, onThemeChange } from "./dist/1.2/bluebonnet-report.js";
// The example runs the code shown under it, in a frame, so its page grid can't reach this page.
const box = document.getElementById("frame"), code = document.querySelector("#report-code code"), root = document.documentElement;
const src = (code.dataset.source ?? code.textContent).replaceAll('"./', '"' + document.body.dataset.root);
const frame = Object.assign(document.createElement("iframe"), { title: "Example report", srcdoc: "<!doctype html><base target='_blank'>" + src });
let width = box.clientWidth < 560 ? 390 : 1200;
function fit() {
  const page = frame.contentDocument?.documentElement;
  if (!page) return;
  for (const a of ["data-theme", "data-palette"]) root.hasAttribute(a) ? page.setAttribute(a, root.getAttribute(a)) : page.removeAttribute(a);
  const scale = Math.min(1, box.clientWidth / width);
  frame.style.width = width + "px";
  frame.style.height = "10px";
  const tall = page.scrollHeight;
  frame.style.height = tall + "px";
  frame.style.transform = `translateX(${Math.max(0, (box.clientWidth - width * scale) / 2)}px) scale(${scale})`;
  box.style.height = tall * scale + "px";
}
frame.addEventListener("load", () => { fit(); frame.contentDocument.fonts?.ready.then(fit); });
segmented(document.getElementById("frame-width"), { value: String(width), onChange: (v) => { width = +v; fit(); } });
new ResizeObserver(fit).observe(box);
onThemeChange(fit);
box.append(frame);
```

The example is this page, drawn smaller. Switch it to a phone to see everything take one column and the side note move under its paragraph.

<div id="report-code">

```html
<link rel="stylesheet" href="./dist/1.2/bluebonnet.css">
<article class="bb-report bb-report--numbered">
  <header class="bb-head bb-head--compact">
    <h1 class="bb-head__title">Texas grew by 4 million people in ten years</h1>
  </header>

  <h2>Four counties took more than a third of the growth</h2>
  <p>Harris, Tarrant, Bexar and Collin counties added 1.5 million people between them. Every child of the report sits in this column, 40rem wide, which holds about 65 characters a line.
    <span class="bb-margin"><b>A margin note</b> sits beside its paragraph on wide screens and under it on narrow ones.</span></p>

  <figure class="bb-chart bb-wide">
    <h3 class="bb-chart__title">Harris County added the most people</h3>
    <p class="bb-chart__note">People added, 2010 to 2020. This figure has the class bb-wide.</p>
    <ol class="bb-bars">
      <li style="--v:1"><span class="bb-bars__label">Harris</span><span class="bb-bars__bar"></span><span class="bb-bars__value">638,686</span></li>
      <li style="--v:.47"><span class="bb-bars__label">Tarrant</span><span class="bb-bars__bar"></span><span class="bb-bars__value">301,606</span></li>
      <li style="--v:.46"><span class="bb-bars__label">Bexar</span><span class="bb-bars__bar"></span><span class="bb-bars__value">294,551</span></li>
      <li style="--v:.44"><span class="bb-bars__label">Collin</span><span class="bb-bars__bar"></span><span class="bb-bars__value">282,124</span></li>
    </ol>
  </figure>

  <h2>Most counties shrank</h2>
  <p>Of 254 counties, 143 lost people. A table with a caption gets its own number.</p>
  <div class="bb-table-wrap">
    <table class="bb-table">
      <caption>Growth in the two censuses</caption>
      <thead><tr><th scope="col">Years</th><th scope="col" class="bb-num">Texas</th><th scope="col" class="bb-num">United States</th></tr></thead>
      <tbody>
        <tr><th scope="row">2000 to 2010</th><td class="bb-num">20.6%</td><td class="bb-num">9.7%</td></tr>
        <tr><th scope="row">2010 to 2020</th><td class="bb-num">15.9%</td><td class="bb-num">7.4%</td></tr>
      </tbody>
    </table>
  </div>
  <div class="bb-full" style="padding: var(--space-6) var(--gutter); background: var(--surface-sunken); text-align: center">bb-full runs edge to edge, for a map or a photo.</div>
</article>
```

</div>

## When to use

- For a page people read from top to bottom: a report, an article, a brief.
- For a map or an explorer that has a fair amount of text around it.

## When not to use

- For an app-like page of panels and controls. Use a container and [panels](page:components/panel); see [layout](page:foundations/layout).
- Inside another column or a card. The grid expects the whole width of the window.
- For a one-page handout. The [brief template](root:templates/brief.html) is laid out to fit one sheet.

## Widths

| Class on a direct child | Width | For |
| --- | --- | --- |
| none | 40rem | Text, small charts, short tables |
| `.bb-wide` | 68rem | Figures and tables that need room |
| `.bb-full` | Edge to edge | A map or a photo |

- `.bb-stats`, `.bb-controls` and `.bb-code` are wide without a class.
- The grid looks at direct children only. A figure inside a `<section>` or a wrapper stays in the text column.
- On a phone every width is the same, less a 20px gutter. `.bb-full` has no gutter, so add padding to any text in it.

## Figure, table and section numbers

- Every `.bb-chart` title gets "Fig. 1", "Fig. 2" in order. Every table with a `<caption>` gets "Table 1". A [code block](page:components/code-block) with a title gets "Listing 1".
- Refer to them by number in the text: "in Fig. 2". The numbers are drawn by the stylesheet, so check your references after you move a figure.
- `.bb-chart--unnumbered` and `.bb-table--unnumbered` leave one out. A data table folded under a chart is never numbered.
- `.bb-report--numbered` numbers the `<h2>` headings. Use it when the text or the readers refer to sections.

## The parts, in order

1. The [header](page:components/report-header).
2. An [update or correction](page:components/caveat#update-and-correction), if there is one.
3. The [short version](page:components/takeaway).
4. A [row of stats](page:components/stat).
5. The body: sections under `<h2>`, figures between paragraphs, [margin notes and footnotes](page:components/notes-and-citations).
6. A [caveat](page:components/caveat), near the finding it limits or here.
7. The [methods](page:components/sources#methods), folded.
8. The [sources](page:components/sources).

The [article template](root:templates/article.html) is a full report with all of them, on sample data. [Write a report](page:patterns/write-a-report) walks through it.

## Accessibility

- Use an `<article>`, with one `<h1>` in the header and `<h2>` and `<h3>` in order below it.
- Numbers drawn by the stylesheet are read by most screen readers, but don't count on it. A link to a figure should say its title too.
- The reading order is the source order at every width. A margin note is read at the end of its paragraph.

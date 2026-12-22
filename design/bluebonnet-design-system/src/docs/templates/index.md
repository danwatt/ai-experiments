---
title: Templates
summary: Six whole pages to copy: a report, a data explorer, a one-page brief, a form, empty states and a social card.
keywords: starter, example, boilerplate, article, explorer, dashboard, brief, one pager, form, empty state, og image, social card, link preview
classes: bb-og
track: bb-og
related: patterns/write-a-report, patterns/build-an-explorer, patterns/empty-and-loading, get-started/install
---

```css hidden
.tpl-bar { display: flex; flex-wrap: wrap; gap: var(--space-3); margin: var(--space-4) 0 var(--space-3); }
.tpl-stage { overflow: hidden; border: var(--border-control); border-radius: var(--radius-md); background: var(--surface-sunken); }
.tpl-stage iframe { display: block; width: 100%; height: min(46rem, 80vh); margin-inline: auto; border: 0; background: var(--surface); transform-origin: 0 0; }
.og-stage { overflow: hidden; aspect-ratio: 1200 / 630; border: var(--border-control); border-radius: var(--radius-md); }
.og-stage iframe { display: block; width: 1200px; height: 630px; border: 0; transform-origin: 0 0; }
```

Each is one HTML file, with its script and data beside it and no build step. The data in them is made up: replace all of it, the sources too.

| Template | Start here for |
| --- | --- |
| [Article](root:templates/article.html) | An analysis people read from top to bottom, with figures, notes and sources |
| [Explorer](root:templates/explorer.html) | A page people work with: filters, a chart, a table, and a view they can share by link |
| [Brief](root:templates/brief.html) | One finding for someone in a hurry. Prints on one sheet |
| [Form](root:templates/form.html) | Asking for something, with hints and errors |
| [Empty and loading](root:templates/empty.html) | What a page shows before it has data, or when there isn't any |
| [Social card](root:templates/og-card.html) | The picture a link shows when it is shared |

## Look through them

<div class="tpl-bar"><div class="bb-seg" role="group" aria-label="Template" id="tpl-pick"><button type="button" data-value="article" aria-pressed="true">Article</button><button type="button" data-value="explorer" aria-pressed="false">Explorer</button><button type="button" data-value="brief" aria-pressed="false">Brief</button><button type="button" data-value="form" aria-pressed="false">Form</button><button type="button" data-value="empty" aria-pressed="false">Empty</button></div><div class="bb-seg" role="group" aria-label="Preview width" id="tpl-size"><button type="button" data-value="375" aria-pressed="false">Phone</button><button type="button" data-value="768" aria-pressed="false">Tablet</button><button type="button" data-value="1180" aria-pressed="true">Desktop</button></div></div>
<div class="tpl-stage" id="tpl-stage"><iframe id="tpl-frame" title="Article template" src="root:templates/article.html"></iframe></div>

```js run hidden
import { onThemeChange, segmented } from "./dist/1.2/bluebonnet-report.js";
const frame = document.getElementById("tpl-frame"), stage = document.getElementById("tpl-stage"), base = frame.getAttribute("src").replace("article.html", "");
const og = document.getElementById("og-frame");
let width = 1180;
if (stage.clientWidth < 600) {
  width = 375;
  document.querySelectorAll("#tpl-size button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === "375")));
}
// Draw the page at its real width and shrink it to fit.
const fit = () => {
  const box = stage.clientWidth, k = Math.min(1, box / width), h = Math.min(736, innerHeight * .8);
  Object.assign(frame.style, { width: `${width}px`, height: `${h / k}px`, transform: `scale(${k})`, marginLeft: `${Math.max(0, (box - width) / 2)}px` });
  stage.style.height = `${h}px`;
  og.style.transform = `scale(${og.parentElement.clientWidth / 1200})`;
};
// The previews follow the theme and density of this page.
const dress = () => [frame, og].forEach((f) => {
  const from = document.documentElement, to = f.contentDocument?.documentElement;
  if (to) ["data-theme", "data-density"].forEach((a) => { from.hasAttribute(a) ? to.setAttribute(a, from.getAttribute(a)) : to.removeAttribute(a); });
});
segmented(document.getElementById("tpl-pick"), { onChange: (v) => { frame.src = `${base}${v}.html`; frame.title = `${v} template`; } });
segmented(document.getElementById("tpl-size"), { onChange: (v) => { width = +v; fit(); } });
[frame, og].forEach((f) => f.addEventListener("load", dress));
onThemeChange(dress);
new ResizeObserver(fit).observe(stage);
fit();
dress();
```

## Use one

1. Copy the file out of `templates/` to your own folder. The article, explorer and brief also need `sample-data.js` until you have your own data.
2. Point the stylesheet and script links at the version folder. [Install](page:get-started/install) has the addresses.
3. Keep the import map in the article, explorer and brief as it is. The [charts](page:charts) need all of it.
4. Replace the title, the text, the data and the sources. Delete the parts you don't need.

[Write a report](page:patterns/write-a-report) and [Build an explorer](page:patterns/build-an-explorer) explain the choices behind the first two.

## Social card

A fixed 1200 × 630 frame. Put in the finding and one number, take a picture of the frame at that size, and name the picture in your page's `<head>`. Keep the title to about 18 characters a line, since most people see it small.

<div class="og-stage"><iframe id="og-frame" title="Social card template" src="root:templates/og-card.html" loading="lazy"></iframe></div>

```html
<meta property="og:image" content="https://example.com/river-levels/card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The Guadalupe is at half its usual June flow">
```

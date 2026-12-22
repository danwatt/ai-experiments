---
title: Copy and download
summary: Lets readers take away a link to what they see, or the rows behind it as a CSV file.
keywords: share, export, csv, clipboard, permalink, copy link, save data
classes: bb-download
js: bluebonnet-report.js: copyLink, downloadCSV, toCSV
related: helpers/url-state, charts/figure, components/table, components/code-block, components/print-and-share
---

```html thumb
<div style="display:grid;gap:var(--space-3);justify-items:start"><button class="bb-btn bb-btn--secondary bb-btn--sm">Copy link</button><button class="bb-download">Download these rows (CSV)</button></div>
```

```html demo open row
<button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" id="share">Copy link to this view</button>
<button class="bb-download" type="button" id="csv">Download these counties (CSV)</button>
```
```js run
import { copyLink, downloadCSV } from "./dist/1.2/bluebonnet-report.js";

const rows = [
  { county: "Harris", people: 4731145, area: 1707 },
  { county: "Dallas", people: 2613539, area: 873 },
  { county: "Tarrant", people: 2110640, area: 864 },
  { county: "Bexar", people: 2009324, area: 1240 },
];
copyLink(document.getElementById("share"));
document.getElementById("csv").addEventListener("click", () => downloadCSV(rows, "texas-counties-2020.csv"));
```

## When to use

- `copyLink()` on any page that keeps its filters in the address with [`urlState()`](page:helpers/url-state), so the link opens the same view.
- `downloadCSV()` under a table or chart, for the rows on screen after the reader's filters.
- `.bb-download` for the data behind a figure. It is quieter than a button, so it can sit under every table.

## When not to use

- For a chart as an image, or a chart's own CSV. [`figureTools()`](page:charts/figure) adds both buttons to a figure.
- For a block of code. [Code blocks](page:components/code-block) have their own copy button.
- As the main action of a page. Use a [button](page:components/button).

## Pick and name the columns

Without a list of columns, the file has every field of the first row. Pass `cols` to choose, order and label them. A `key` can be a function of the row. Values are written raw, so a number stays a number in a spreadsheet: put the unit in the label, not in the value. `toCSV()` gives the same text without the download.

```html demo
<pre id="csv-text"></pre>
```
```js run
import { toCSV } from "./dist/1.2/bluebonnet-report.js";

const rows = [
  { county: "Harris", people: 4731145, area: 1707 },
  { county: "Dallas", people: 2613539, area: 873 },
];
document.getElementById("csv-text").textContent = toCSV(rows, [
  { key: "county", label: "County" },
  { key: "people", label: "People, 2020" },
  { key: (r) => Math.round(r.people / r.area), label: "People per square mile" },
]);
```

Name the file after the data and its year, such as `texas-counties-2020.csv`. It will be found in a Downloads folder months later.

## A file that already exists

Use a link with `download`. The class is the same.

```html demo
<a class="bb-download" href="./tokens.json" download>Bluebonnet tokens (JSON)</a>
```

## Copy something other than the address

`url` returns whatever should go on the clipboard, read at the moment of the click. Here it is a citation.

```html demo
<p id="cite">U.S. Census Bureau, 2020 Census, table P1.</p>
<button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" id="copy-cite">Copy citation</button>
```
```js run
import { copyLink } from "./dist/1.2/bluebonnet-report.js";

copyLink(document.getElementById("copy-cite"), {
  url: () => document.getElementById("cite").textContent,
  done: "Copied",
});
```

`copyLink()` replaces the button's text while it says "Link copied", so give it a button with text only, no icon.

## Accessibility

- Say what is copied or downloaded and in what format: "Download these counties (CSV)".
- `copyLink()` changes the button's label and also says "Link copied" in a status region, so a screen reader hears it without losing its place.
- `.bb-download` is only as tall as its text. Give it a line of its own on phones.
- Both are left out when the page is printed.

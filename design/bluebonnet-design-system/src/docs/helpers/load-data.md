---
title: Load data
summary: Fetch a JSON or CSV file, show what is happening while it loads, and say so when it fails.
keywords: fetch, loadJSON, csv, parse csv, json, async, loading state, error handling, cache, retry, data file, promise
js: bluebonnet-report.js: loadJSON
related: components/loading, components/alert, components/empty-state, components/copy-and-download, patterns/empty-and-loading
---

`loadJSON()` fetches a file once. Every later call for the same address gets the same data, so two charts can ask for it without a second download.

```html demo
<div id="tokens" aria-live="polite">
  <p role="status"><span class="bb-spinner" aria-hidden="true"></span> Loading the design tokens</p>
</div>
```
```js run
import { loadJSON, kvHTML } from "./dist/1.2/bluebonnet-report.js";

const { spacing } = await loadJSON("./tokens.json");
document.getElementById("tokens").innerHTML = kvHTML(
  spacing.tokens.slice(0, 5).map((t) => [t.name, t.value]),
  { title: "Spacing tokens, from tokens.json", ruled: true },
);
```

A page has to come from a web server for this to work. Opened straight from the disk, the browser blocks the request.

## When it fails

`loadJSON()` rejects when the server answers with an error, which `fetch()` alone does not. The message holds the address and the status. Catch it, say what is missing in plain words, and offer another try. A failed load is forgotten, so calling again fetches again.

```html demo
<button class="bb-btn bb-btn--secondary" type="button" id="try">Load a file that isn't there</button>
<div id="result" style="margin-top: var(--space-3)"></div>
```
```js run
import { loadJSON, alertHTML, esc } from "./dist/1.2/bluebonnet-report.js";

const result = document.getElementById("result");
async function show() {
  result.innerHTML = '<p role="status"><span class="bb-spinner" aria-hidden="true"></span> Loading</p>';
  try {
    const rows = await loadJSON("./maps/not-here.json");
    result.textContent = `${rows.length} rows`;
  } catch (err) {
    result.innerHTML = alertHTML({ tone: "danger", title: "The county figures didn't load.", body: `Check your connection and try again. <small>${esc(err.message)}</small>` });
  }
}
document.getElementById("try").addEventListener("click", show);
```

- Keep the heading, the controls and the text on the page. Only the part that needs the data should say it failed.
- Wrap the drawing code in the same `try`, or a mistake there looks like a page that never finishes loading.
- Finding no rows is not an error. Show an [empty state](page:components/empty-state).

## Several files

Start them together, and wait for them all.

```js
const [counties, votes] = await Promise.all([
  loadJSON("data/counties.json"),
  loadJSON("data/votes.json"),
]);
```

For a large file that only one view needs, call `loadJSON()` when that view opens. The second visit is instant.

## Data that changes

The first answer is kept until the page is reloaded. For a file that is updated while people read, such as election returns, pass `cache: false` and fetch it on a timer:

```js
setInterval(async () => {
  draw(await loadJSON("results.json", { cache: false }));
}, 60_000);
```

The browser may still keep its own copy, depending on what the server allows.

## CSV

There is no CSV reader in Bluebonnet. The best place to read a CSV is the script that prepares the data: turn it into JSON once, with real numbers and short field names, and load that. It is smaller, faster and easier to check.

When you have to read one in the page, and no value in it holds a comma or a quote, this is enough:

```js
async function loadCSV(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const [head, ...lines] = (await res.text()).trim().split(/\r?\n/).map((line) => line.split(","));
  return lines.map((cells) => Object.fromEntries(head.map((name, i) => [name, cells[i]])));
}

const rows = (await loadCSV("ercot-monthly.csv"))
  .map((r) => ({ month: r.date, wind: +r.wind, solar: +r.solar }));
```

Every value comes in as text. Turn numbers into numbers right away, as above, because [`fmt`](page:helpers/format-numbers#missing-and-negative-numbers) treats text as missing. An empty cell becomes 0 that way, so test for `""` first if the file has gaps. For names with commas in them, use a library that reads quotes, such as d3-dsv.

To give readers a CSV, use [`downloadCSV()`](page:components/copy-and-download).

## Small data

A table of up to a few dozen rows can sit in the script itself, as in most examples on these pages. The page then opens from the disk, has nothing to wait for and nothing that can fail.

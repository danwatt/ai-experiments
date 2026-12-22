---
title: Empty and loading
summary: What to put where a chart or table would be while it loads, when it fails, and when there is nothing to show.
keywords: no results, zero results, blank slate, nothing found, spinner, skeleton, error, failed, retry, offline, wording, status
related: components/empty-state, components/loading, components/alert, components/notice, helpers/load-data, patterns/filter-a-chart, patterns/estimates-and-gaps
---

A blank space where a chart should be has four meanings: wait, it broke, nothing matches, or you haven't picked anything. The reader can't tell which. Put words there. Say what is going on and what to do next.

```html demo
<div class="bb-seg" id="state" role="group" aria-label="State of the example" style="margin-bottom: var(--space-4)">
  <button type="button" data-value="loading">Loading</button><button type="button" data-value="failed">Failed</button><button type="button" data-value="start">Nothing yet</button><button type="button" data-value="none">Nothing found</button><button type="button" data-value="ready">Loaded</button>
</div>

<div class="bb-control" style="margin-bottom: var(--space-3)"><label class="bb-control__label" for="find">Find a county</label>
  <div style="width: fit-content"><input class="bb-field__control bb-search bb-field__control--inline" id="find" type="search" autocomplete="off"></div></div>
<figure class="bb-chart bb-chart--unnumbered">
  <h2 class="bb-chart__title">People by county</h2>
  <p class="bb-chart__note">2020 census</p>
  <div id="box" style="min-height: 13rem; margin-top: var(--space-3)"></div>
</figure>
```
```js run
import { alertHTML, bars, esc, fmt, segmented } from "./dist/1.2/bluebonnet-report.js";

const DATA = [["Harris", 4731145], ["Dallas", 2613539], ["Tarrant", 2110640], ["Bexar", 2009324], ["Travis", 1290188], ["Collin", 1064465]]
  .map(([county, people]) => ({ county, people }));
const box = document.getElementById("box"), find = document.getElementById("find");

const show = {
  loading() {
    box.setAttribute("aria-busy", "true");
    box.innerHTML = `<p class="bb-sr-only" role="status">Loading the county figures</p>`
      + [100, 58, 48, 45, 32, 28].map((w) => `<span class="bb-skeleton" style="width: ${w}%; height: 1.1rem; margin-bottom: var(--space-3)" aria-hidden="true"></span>`).join("");
  },
  failed() {
    box.innerHTML = alertHTML({
      tone: "danger", title: "The county figures didn't load",
      body: `<p>Check your connection and try again. The figures are also on the <a href="https://data.census.gov/table/DECENNIALPL2020.P1">Census Bureau's site</a>.</p>
        <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" data-do="retry">Try again</button>`,
    });
  },
  start() {
    box.innerHTML = `<p class="bb-empty">Type a county's name to see how many people live there, or <button class="bb-btn bb-btn--quiet bb-btn--sm" type="button" data-do="all">show all six</button></p>`;
  },
  none() {
    box.innerHTML = `<p class="bb-empty" role="status">No county here is called “${esc(find.value)}”. Check the spelling, or <button class="bb-btn bb-btn--quiet bb-btn--sm" type="button" data-do="all">show all six</button></p>`;
  },
  ready(rows = DATA) {
    box.innerHTML = "<ol></ol>";
    bars(box.firstChild, rows, { label: "county", value: "people", format: (v) => fmt.num(v), max: DATA[0].people, ariaLabel: "People by county, 2020" });
  },
};

const states = segmented(document.getElementById("state"), { onChange: set });
function set(name) {
  box.removeAttribute("aria-busy");
  find.disabled = name === "loading" || name === "failed";
  find.value = name === "none" ? "Tarant" : "";
  show[name]();
  states.set(name);
}
find.addEventListener("input", () => {
  const rows = DATA.filter((d) => d.county.toLowerCase().includes(find.value.trim().toLowerCase()));
  rows.length ? show.ready(rows) : show.none();
  states.set(rows.length ? "ready" : "none");
});
box.addEventListener("click", (e) => {
  const act = e.target.closest("[data-do]")?.dataset.do;
  if (act === "all") { set("ready"); find.focus(); }
  if (act === "retry") { set("loading"); setTimeout(() => { set("ready"); find.focus(); }, 1200); }   // a stand-in for fetching again
});
set("loading");
```

One box, five states. Its title, its note and its height stay the same in all of them, so nothing around it moves.

## The five states

| State | Use | It has to say |
| --- | --- | --- |
| Loading | [Skeleton or spinner](page:components/loading) | That something is on its way |
| Failed | [Alert](page:components/alert) with `bb-alert--danger` | What is missing, and how to try again |
| Nothing yet | [Empty state](page:components/empty-state) | What to pick or type |
| Nothing found | Empty state | What was looked for, and how to widen it |
| Not in the data | Empty state, or a [notice](page:components/notice) | Why it isn't there |

Avoid the third one where you can. A page that opens on the largest county, or on the whole state, shows what it does. See [start with something picked](page:patterns/build-an-explorer#start-with-something-picked).

## What to write

| Situation | Write | Not |
| --- | --- | --- |
| A search with a typo | No county here is called "Tarant". Check the spelling, or show all six. | No results |
| Filters that leave nothing | No wind projects in Harris County. Pick another type, or clear the county. | 0 items match your criteria |
| A year before the data starts | Shale rig counts start in 2013. Pick a later year. | No data available |
| One place with no figure | Not surveyed in 2026. | N/A |
| Not out yet | December figures aren't out yet. | Coming soon! |
| A file that didn't load | The county figures didn't load. Check your connection and try again. | Oops! Something went wrong |
| A long wait | Loading 254 counties | Please wait |

- Name the thing: the county figures, the map, the 2026 results.
- Then say what to do. If there is nothing to do, say why it is that way.
- No apology and no joke. The reader wants the chart.
- Leave out codes and addresses, or put them last and small, for whoever will fix it.

## While it loads

- **Keep the title, the note and the controls on the page.** Only the part that needs the data waits.
- **Hold the height.** Give the box a `min-height` close to the finished chart's, or the page jumps under the reader's thumb.
- **Under about a third of a second, show nothing.** A skeleton that flashes by is worse than a short wait.
- **A skeleton when you know the shape**, a spinner with words when you don't.
- **When a filter changes, keep the old chart** until the new one is ready. Don't blank it.
- Small data can sit in the script. Then there is nothing to wait for, and the page works from a file on disk. See [load data](page:helpers/load-data#small-data).

## When it fails

[`loadJSON()`](page:helpers/load-data#when-it-fails) rejects when the file is missing or the server is down. Catch it, and put the alert where the chart would be.

```js
async function start() {
  show.loading();
  try {
    draw(await loadJSON("data/counties.json"));
  } catch {
    show.failed();   // the button calls start() again
  }
}
```

- Fail in parts. If the map's file is missing, the table still works. Say "The map didn't load. The table has the same figures."
- If a live update fails, keep the last good numbers and put a [stamp](page:components/report-header#data-stamp) on them: "Last updated 9:40 pm. The county's site isn't answering."
- Link to the source, so a reader in a hurry can get the number there.

## When nothing matches

- Repeat what the reader typed or picked. They may see the typo.
- Offer the way back as a button: "show all six", "clear the filters".
- Empty the table and the chart together. Hide the axes and the legend: an empty grid looks like a chart that broke.
- Turn off what can't work. A CSV of no rows shouldn't download.

[`table()`](page:components/table-from-rows) prints its `empty` text by itself. For a chart, check the rows before you draw.

## Say it to everyone

- "Nothing found" goes in an element with `role="status"`, so a screen reader hears it as the reader types. Put it on the page empty at the start if you can. Some screen readers miss one that arrives with its text.
- A failure uses `role="alert"`, which `alertHTML()` sets.
- Put `aria-busy="true"` on the box while it loads, and take it off after.
- After "show all" or "Try again", put the focus somewhere useful. The button the reader pressed is gone.

## Common mistakes

- **An error for something that isn't one.** A county with no projects is an answer: "No projects".
- **A zero for "not loaded yet".** Stats that count up from 0 are wrong until they finish.
- **A spinner that never stops.** If the load can fail, the page has to say so.
- **"Try again" for something that will never work**, such as a year that isn't in the data.
- **An empty map.** With nothing to shade, still draw the counties, roads and cities, and say why it is blank.

## See one

- [Texas Interconnection Queue](https://danwatt.github.io/ai-experiments/data/ercot-queue-opus-5.5-high/#explore): the titles of the map and the chart change to say that no projects match.
- [US oil and gas](https://danwatt.github.io/ai-experiments/data/us-oil-gas/): go back before 2013, and the rig count says when its series starts in place of a number.
- [Tarrant County 2026 Election](https://danwatt.github.io/ai-experiments/midterms/tarrant-2026/): filters that can leave no races, with words for each.

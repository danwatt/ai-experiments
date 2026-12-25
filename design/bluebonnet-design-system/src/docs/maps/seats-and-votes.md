---
title: Seats and electoral votes
nav: Seats and votes
summary: A hexagon for each House seat or electoral vote, so a state is as big as its weight in Washington.
keywords: election map, electoral college, congress, house of representatives, district map, hex cartogram, tilegram, president, midterms, 435, 538
js: bluebonnet-map.js: tileBase
related: patterns/party-results, maps/tile-grid, maps/sized-areas, maps/choropleth, components/share-bar
since: 1.2.43
track: us-seats.js
---

```html thumb
<svg viewBox="0 0 220 110" width="220" height="110"><g style="stroke:var(--surface);stroke-width:1.5"><g style="fill:var(--party-dem)"><path d="M72 14l10 6v11l-10 6-10-6V20zM92 14l10 6v11l-10 6-10-6V20zM82 32l10 6v11l-10 6-10-6V38zM62 32l10 6v11l-10 6-10-6V38zM72 50l10 6v11l-10 6-10-6V56z"/></g><g style="fill:var(--party-rep)"><path d="M112 14l10 6v11l-10 6-10-6V20zM132 14l10 6v11l-10 6-10-6V20zM102 32l10 6v11l-10 6-10-6V38zM122 32l10 6v11l-10 6-10-6V38zM142 32l10 6v11l-10 6-10-6V38zM92 50l10 6v11l-10 6-10-6V56zM112 50l10 6v11l-10 6-10-6V56zM132 50l10 6v11l-10 6-10-6V56zM102 68l10 6v11l-10 6-10-6V74zM122 68l10 6v11l-10 6-10-6V74z"/></g></g></svg>
```

```html demo plain
<figure class="bb-chart">
  <h2 class="bb-chart__title" id="ev-title">Trump won the 2024 election with 312 electoral votes to Harris's 226</h2>
  <p class="bb-chart__note">Each hexagon is one electoral vote. Maine and Nebraska split theirs by district.</p>
  <div id="ev-map"></div>
  <ul class="bb-legend__items" id="ev-key" style="display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-5); margin-top: var(--space-3)"></ul>
  <p class="bb-chart__source">Source: <a href="https://www.archives.gov/electoral-college/2024">National Archives</a></p>
</figure>
```
```js run
import { electors } from "./dist/1.2/maps/tiles/us-seats.js";
import { basemap } from "./dist/1.2/bluebonnet-map.js";
import { tipHTML } from "./dist/1.2/bluebonnet-report.js";

const harris = "CA CO CT DC DE HI IL MA MD ME ME-01 MN NE-02 NH NJ NM NY OR RI VA VT WA".split(" ");
const votes = (id) => (Array.isArray(electors.tiles[id][1]) ? electors.tiles[id][1].length : 1);
const side = (id) => (harris.includes(id) ? { name: "Harris (D)", fill: "var(--party-dem)" } : { name: "Trump (R)", fill: "var(--party-rep)" });

const map = basemap(document.getElementById("ev-map"), electors, {
  labelledby: "ev-title",
  tip: (id) => tipHTML({ title: electors.tiles[id][0], value: side(id).name, lines: [`${votes(id)} electoral ${votes(id) === 1 ? "vote" : "votes"}`] }),
});
map.fill((id) => side(id).fill);

const count = {};
for (const id of Object.keys(electors.tiles)) count[side(id).name] = (count[side(id).name] || 0) + votes(id);
document.getElementById("ev-key").innerHTML = [["Trump (R)", "var(--party-rep)"], ["Harris (D)", "var(--party-dem)"]]
  .map(([n, c]) => `<li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch: ${c}"></span>${n}: ${count[n]}</li>`).join("");
```

`maps/tiles/us-seats.js` holds two [tile layouts](page:maps/tile-grid), `electors` and `seats`. They go into [`basemap()`](page:maps/base-map) and [`choropleth()`](page:maps/choropleth) like any other. A line goes around each state.

## When to use

- When seats or electoral votes are what is being won. On a true map the emptiest states look like the biggest prizes.
- To show the balance and the place at once.

## When not to use

- When only the total matters. A [share bar](page:components/share-bar) with the two numbers is quicker to read.
- For the vote itself. Use [diverging bars](page:components/diverging-bars) for margins, or a [sized map](page:maps/sized-areas) with votes as the size.
- For where a district's lines run. A hexagon only says roughly where a district is in its state.
- For the Senate or governors, where each state counts the same. Use a [tile grid](page:maps/tile-grid).

## A hexagon per House seat

Ids are the state and the district, such as `TX-12`. A state's only seat is `00`, as in Census files.

```html demo plain
<figure class="bb-chart">
  <h3 class="bb-chart__title" id="house-title">The House of Representatives by party</h3>
  <p class="bb-chart__note" id="house-note"></p>
  <div id="house-map"></div>
  <ul class="bb-legend__items" id="house-key" style="display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-5); margin-top: var(--space-3)"></ul>
  <p class="bb-chart__source">Source: <a href="https://github.com/unitedstates/congress-legislators">unitedstates/congress-legislators</a>. District positions: US Census Bureau, 118th Congress</p>
</figure>
```
```js run
import { seats } from "./dist/1.2/maps/tiles/us-seats.js";
import { basemap } from "./dist/1.2/bluebonnet-map.js";
import { fmt, tipHTML } from "./dist/1.2/bluebonnet-report.js";

const house = await (await fetch(new URL("./src/docs/data/house.json", import.meta.url))).json();   // { date, seats: { "TX-01": "R", … } }
const party = { R: ["Republican", "var(--party-rep)"], D: ["Democrat", "var(--party-dem)"], I: ["Independent", "var(--chart-other)"] };
const holder = (id) => party[house.seats[id]];

const map = basemap(document.getElementById("house-map"), seats, {
  labelledby: "house-title",
  tip: (id) => tipHTML({ title: seats.tiles[id][0], value: holder(id)?.[0] ?? "Vacant" }),
});
map.fill((id) => holder(id)?.[1]);

document.getElementById("house-note").textContent = `Each hexagon is a seat. Members in office on ${fmt.date(house.date)}.`;
const ids = Object.keys(seats.tiles), n = (k) => ids.filter((id) => house.seats[id] === k).length;
document.getElementById("house-key").innerHTML = [...Object.entries(party).map(([k, [name, c]]) => [name, c, n(k)]), ["Vacant", "var(--map-land)", ids.filter((id) => !house.seats[id]).length]]
  .filter((d) => d[2]).map(([name, c, count]) => `<li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch: ${c}"></span>${name}: ${count}</li>`).join("");
```

## What to know

- Counts come from the 2020 census. They hold for the House through the 2030 election and for president in 2024 and 2028.
- Districts sit by their place in the 118th Congress (2023 and 2024). Several states have redrawn lines since. The numbers and the count stay right, but a district may have moved within its state.
- In `electors` a state is one area of several hexagons, so it takes one color. Maine and Nebraska are in parts: `ME` is the two statewide votes, and `ME-01` and `ME-02` are the districts. Nebraska works the same way.
- In `seats` each hexagon is an area. To color whole states, look up `id.slice(0, 2)`.
- A state's name hides where it doesn't fit, which on a phone is most of them. The tip still has it.
- `groups` in a layout makes the line around a state. Use it in a layout of your own, such as counties by region.

Use the party colors, which are the same in every palette. [Party results](page:patterns/party-results) covers wording, calls and ties.

## Accessibility

- Write the totals in words, in the title or beside the map. Red and blue alone don't say who won.
- The map reads to a screen reader as one image. Link to a table of the results.
- Hexagons aren't tab stops. Pair the map with a [search field](page:components/search) for districts.

---
title: Map with detail
summary: A shaded map with a base layer, a legend, the picked place in detail, and a list that shares the pick.
keywords: choropleth, county map, side panel, selection, two-way, zoom, bottom sheet, linked list, basemap, roads, cities
related: maps/base-map, maps/choropleth, maps/legends-and-panel, components/row-list, components/search, patterns/build-an-explorer, patterns/party-results
---

A map answers "where" and "what about my county". It is bad at "how much" and "which is the most". So put the numbers beside it, for the place the reader picks, and a ranked list under it. Picking in one picks in all of them.

```html demo flush
<div class="page">
  <figure class="bb-chart bb-chart--unnumbered">
    <h2 class="bb-chart__title" id="map-title">Pecos County has twice as much power planned as any other</h2>
    <p class="bb-chart__note">Power plants and batteries asking to connect to the ERCOT grid, megawatts by county, November 30, 2026</p>
    <div class="bb-control" style="margin-block: var(--space-4)">
      <label class="bb-control__label" for="find">Find a county</label>
      <div style="width: fit-content"><input class="bb-field__control bb-search bb-field__control--inline" id="find" type="text" placeholder="All counties" autocomplete="off"></div>
    </div>
    <div class="bb-mapgrid">
      <div id="map"></div>
      <div class="bb-mapgrid__side">
        <div id="legend"></div>
        <div id="detail"></div>
      </div>
    </div>
    <h3>The ten counties with the most</h3>
    <ol class="bb-list" id="top" style="--bb-list-cols: auto minmax(0, 1fr) auto auto"></ol>
    <p class="bb-chart__source">Source: <a href="https://www.ercot.com/mp/data-products/data-product-details?id=PG7-200-ER">ERCOT, Generation Interconnection Status report</a>, published December 1, 2026. Base map: US Census Bureau, Natural Earth</p>
  </figure>
</div>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { bins, choropleth } from "./dist/1.2/bluebonnet-map.js";
import { combobox, esc, factsHTML, fmt, tipHTML, urlState } from "./dist/1.2/bluebonnet-report.js";

// By county: projects, then megawatts of solar, batteries, wind, gas and everything else.
const QUEUE = {
  48001: [9, 338, 518, 0, 3789, 0], 48003: [8, 252, 1118, 642, 0, 0], 48005: [5, 181, 327, 0, 1200, 0], 48009: [6, 309, 500, 0, 0, 0], 48011: [5, 504, 1043, 1705, 0, 0],
  48013: [17, 1408, 731, 0, 0, 0], 48015: [14, 352, 1892, 0, 1485, 0], 48019: [2, 125, 201, 0, 0, 0], 48021: [12, 263, 730, 0, 3822, 0], 48023: [6, 1106, 0, 785, 0, 0],
  48025: [10, 773, 625, 268, 0, 0], 48027: [12, 821, 1439, 0, 1777, 0], 48029: [21, 152, 4631, 0, 34, 0], 48031: [1, 0, 154, 0, 0, 0], 48033: [19, 4652, 1392, 12, 0, 0],
  48035: [3, 175, 208, 0, 0, 0], 48039: [53, 2516, 5747, 1744, 827, 0], 48041: [2, 0, 150, 0, 1022, 0], 48043: [2, 126, 103, 0, 0, 0], 48045: [5, 912, 411, 641, 495, 0],
  48047: [4, 464, 415, 0, 0, 0], 48049: [9, 858, 1246, 0, 0, 0], 48053: [4, 83, 312, 0, 0, 0], 48055: [16, 181, 833, 0, 3505, 0], 48057: [7, 972, 348, 0, 0, 0],
  48059: [7, 820, 410, 340, 2228, 0], 48061: [28, 908, 2741, 300, 4508, 80], 48065: [4, 439, 572, 606, 0, 0], 48069: [7, 1110, 553, 641, 0, 0], 48071: [2, 0, 171, 0, 697, 0],
  48073: [3, 0, 151, 0, 1174, 0], 48075: [3, 170, 100, 0, 0, 0], 48077: [4, 1055, 811, 0, 0, 0], 48081: [5, 424, 384, 0, 0, 0], 48083: [7, 1405, 342, 0, 0, 0],
  48085: [4, 0, 723, 0, 0, 0], 48089: [14, 394, 1268, 0, 122, 0], 48091: [2, 0, 666, 0, 0, 0], 48093: [10, 920, 1998, 0, 0, 0], 48095: [10, 1705, 812, 379, 0, 0],
  48097: [6, 0, 968, 180, 0, 0], 48099: [1, 0, 52, 0, 0, 0], 48101: [6, 404, 323, 502, 0, 0], 48103: [15, 2370, 1870, 0, 0, 0], 48105: [9, 604, 725, 615, 0, 0],
  48107: [1, 0, 0, 252, 0, 0], 48109: [4, 588, 0, 740, 0, 0], 48113: [9, 0, 817, 0, 0, 50], 48115: [9, 662, 251, 849, 0, 0], 48117: [11, 3169, 207, 1777, 1101, 0],
  48119: [2, 77, 34, 0, 0, 0], 48121: [1, 0, 201, 0, 0, 0], 48123: [5, 616, 356, 0, 0, 0], 48125: [9, 1102, 922, 293, 0, 0], 48127: [11, 307, 862, 0, 0, 0],
  48131: [14, 1388, 964, 306, 694, 0], 48133: [12, 891, 450, 16, 0, 0], 48135: [21, 2523, 1532, 0, 0, 0], 48139: [26, 1661, 3152, 0, 898, 50], 48143: [3, 207, 457, 0, 0, 0],
  48145: [7, 552, 60, 0, 0, 0], 48147: [4, 0, 610, 180, 991, 0], 48149: [4, 200, 816, 0, 0, 0], 48151: [13, 1706, 240, 1438, 2992, 0], 48155: [5, 983, 309, 302, 0, 0],
  48157: [9, 0, 1837, 0, 0, 0], 48159: [7, 505, 209, 0, 1660, 0], 48161: [24, 1715, 1377, 0, 4246, 0], 48163: [4, 402, 402, 0, 0, 0], 48167: [10, 0, 1693, 1029, 14, 0],
  48171: [3, 150, 299, 0, 0, 0], 48173: [18, 1059, 1007, 973, 370, 0], 48175: [12, 1246, 465, 0, 655, 0], 48177: [6, 844, 33, 0, 0, 0], 48179: [3, 703, 0, 1205, 0, 0],
  48181: [4, 403, 314, 0, 570, 0], 48185: [14, 948, 1695, 0, 1746, 50], 48187: [17, 618, 836, 0, 2460, 0], 48189: [3, 512, 0, 0, 1201, 0], 48193: [1, 0, 0, 0, 0, 0],
  48197: [8, 1381, 607, 206, 0, 0], 48201: [27, 0, 5403, 0, 500, 50], 48207: [20, 2715, 1222, 575, 0, 0], 48209: [5, 0, 75, 0, 72, 0], 48213: [7, 101, 1292, 0, 0, 0],
  48215: [26, 724, 2480, 234, 250, 0], 48217: [21, 1364, 1985, 331, 2800, 0], 48221: [3, 148, 106, 0, 306, 0], 48223: [14, 1281, 989, 0, 0, 0], 48225: [8, 687, 942, 0, 0, 0],
  48227: [17, 402, 2111, 254, 0, 0], 48231: [8, 203, 991, 0, 104, 0], 48233: [2, 565, 0, 0, 0, 0], 48235: [1, 0, 150, 0, 0, 0], 48237: [17, 2261, 2638, 534, 2546, 0],
  48239: [6, 403, 426, 0, 0, 0], 48245: [1, 0, 0, 0, 1298, 0], 48247: [9, 1187, 0, 1746, 0, 0], 48249: [5, 153, 123, 0, 0, 0], 48251: [2, 426, 203, 0, 0, 0],
  48253: [17, 3064, 1502, 0, 0, 0], 48255: [13, 1111, 766, 0, 0, 0], 48257: [16, 1106, 974, 0, 0, 0], 48259: [1, 0, 101, 0, 0, 0], 48261: [4, 609, 178, 523, 0, 0],
  48263: [9, 1370, 746, 0, 0, 0], 48265: [1, 0, 123, 0, 0, 0], 48267: [2, 251, 306, 0, 0, 0], 48269: [4, 401, 0, 911, 0, 0], 48271: [9, 743, 202, 0, 0, 0],
  48273: [2, 265, 75, 0, 0, 0], 48275: [11, 1542, 602, 352, 0, 0], 48277: [23, 2994, 799, 397, 545, 1232], 48281: [10, 836, 906, 0, 0, 0], 48283: [7, 925, 586, 197, 0, 0],
  48285: [1, 0, 310, 0, 0, 0], 48289: [12, 1162, 813, 0, 3962, 0], 48293: [9, 857, 207, 0, 0, 0], 48297: [5, 381, 261, 0, 0, 0], 48299: [1, 0, 201, 0, 0, 0],
  48301: [2, 0, 201, 0, 44, 0], 48303: [2, 0, 236, 0, 0, 0], 48307: [3, 400, 351, 0, 0, 0], 48309: [17, 887, 1681, 297, 223, 0], 48311: [1, 262, 0, 0, 0, 0],
  48313: [4, 201, 613, 0, 0, 0], 48317: [3, 0, 492, 0, 0, 0], 48321: [23, 2210, 1725, 241, 0, 1337], 48323: [7, 510, 988, 0, 0, 0], 48325: [7, 211, 745, 0, 0, 0],
  48327: [2, 91, 204, 0, 0, 0], 48329: [6, 134, 610, 0, 0, 0], 48331: [29, 3496, 2757, 0, 2138, 0], 48333: [8, 455, 776, 302, 0, 0], 48335: [17, 2180, 4028, 1290, 0, 0],
  48337: [4, 301, 713, 0, 0, 0], 48339: [1, 0, 217, 0, 0, 0], 48343: [1, 0, 0, 0, 166, 0], 48345: [2, 0, 0, 600, 0, 0], 48347: [4, 862, 100, 0, 0, 0],
  48349: [26, 3187, 737, 741, 0, 0], 48353: [18, 1348, 917, 1134, 1026, 0], 48355: [12, 668, 1132, 0, 351, 0], 48363: [2, 209, 0, 0, 0, 0], 48367: [4, 602, 1620, 0, 0, 0],
  48371: [59, 8772, 1955, 5669, 5886, 0], 48379: [1, 0, 176, 0, 0, 0], 48383: [3, 0, 308, 310, 0, 0], 48387: [4, 201, 130, 0, 0, 0], 48389: [27, 2364, 951, 1031, 4612, 152],
  48391: [1, 397, 0, 0, 0, 0], 48393: [1, 0, 0, 0, 251, 0], 48395: [18, 1209, 2548, 0, 0, 0], 48397: [1, 0, 125, 0, 0, 0], 48399: [8, 1231, 569, 0, 0, 0],
  48401: [5, 429, 511, 0, 0, 0], 48409: [26, 2183, 2300, 1327, 840, 0], 48413: [14, 1585, 780, 1549, 0, 0], 48415: [17, 2870, 1923, 265, 0, 0], 48417: [2, 204, 206, 0, 0, 0],
  48423: [1, 0, 201, 0, 0, 0], 48425: [2, 171, 0, 0, 495, 0], 48427: [20, 1841, 1172, 999, 0, 0], 48429: [3, 102, 51, 148, 0, 0], 48431: [5, 412, 0, 574, 0, 0],
  48433: [2, 664, 0, 0, 0, 0], 48435: [2, 0, 307, 0, 0, 0], 48437: [7, 904, 504, 641, 0, 0], 48439: [3, 0, 664, 0, 0, 0], 48441: [13, 2188, 777, 377, 0, 0],
  48447: [5, 503, 123, 283, 0, 0], 48451: [13, 1291, 1160, 559, 0, 0], 48453: [8, -53, 684, 0, 0, 0], 48461: [18, 1812, 1672, 1240, 888, 0], 48463: [3, 221, 2, 0, 0, 0],
  48465: [3, 372, 103, 0, 0, 0], 48467: [8, 272, 714, 0, 0, 0], 48469: [17, 649, 1551, 277, 1585, 1320], 48473: [5, 358, 566, 0, 0, 0], 48475: [11, 264, 725, 0, 2248, 0],
  48479: [19, 1642, 1644, 986, 0, 0], 48481: [42, 3874, 3045, 200, 1452, 0], 48483: [1, 0, 0, 0, 1300, 0], 48485: [12, 752, 1698, 0, 0, 0], 48487: [21, 2262, 835, 146, 5208, 0],
  48489: [4, 0, 101, 686, 0, 0], 48491: [2, 0, 10, 0, 449, 0], 48493: [15, 1613, 1499, 0, 403, 0], 48495: [3, 0, 207, 407, 10, 0], 48497: [10, 126, 3651, 0, 21, 0],
  48503: [8, 1034, 1171, -27, 0, 0], 48505: [27, 2283, 2034, 1974, 0, 0], 48507: [4, 80, 530, 0, 0, 0],
};
const TYPES = ["Solar", "Batteries", "Wind", "Gas", "Other"];
const counties = Object.entries(texas.counties).map(([fips, c]) => {
  const [projects, ...mw] = QUEUE[fips] ?? [0];
  return { fips, name: c.name, projects, mw, total: projects ? mw.reduce((a, b) => a + b, 0) : null };
});
const by = Object.fromEntries(counties.map((c) => [c.fips, c]));
const listed = counties.filter((c) => c.projects).sort((a, b) => b.total - a.total);
const gw = (mw) => (mw >= 1000 ? `${fmt.num(mw / 1000, { digits: 1 })} GW` : `${fmt.num(mw)} MW`);
const projects = (n) => (n === 1 ? "1 project" : `${fmt.num(n)} projects`);

// The page owns the pick, so a link can open on a county and the list and the map can share it.
const view = urlState({ county: null });
if (!by[view.state.county]) view.write({ county: null });
const pick = (fips) => view.set({ county: fips });

const map = choropleth(document.getElementById("map"), texas, {
  labelledby: "map-title",
  zoom: true,
  value: (fips) => by[fips].total,
  scale: bins([], { breaks: [250, 1000, 2500, 5000] }),
  legend: { el: document.getElementById("legend"), title: "Megawatts planned", format: (v) => fmt.num(v), noData: "No projects" },
  tip: (fips) => tipHTML({ title: `${by[fips].name} County`, value: by[fips].projects ? gw(by[fips].total) : "", lines: [by[fips].projects ? projects(by[fips].projects) : "No projects"] }),
  panel: { el: document.getElementById("detail"), html: detail },
  selected: view.state.county,
  onSelect: pick,
});

function detail(fips) {
  if (!fips) {
    return `<h3 class="bb-mapgrid__title">All of Texas</h3>` + factsHTML([
      ["Planned", gw(listed.reduce((t, c) => t + c.total, 0))],
      ["Projects", fmt.num(listed.reduce((t, c) => t + c.projects, 0))],
      ["Counties with a project", `${listed.length} of ${counties.length}`],
    ]) + "<p>Pick a county to see what is planned there.</p>";
  }
  const c = by[fips], place = listed.indexOf(c) + 1;
  return `<h3 class="bb-mapgrid__title">${esc(c.name)} County</h3>` + (!c.projects ? "<p>No projects in ERCOT's report. Some counties are on other grids.</p>"
    : factsHTML([
      { label: "Planned", value: gw(c.total), note: `${projects(c.projects)}, ${fmt.ordinal(place)} of ${listed.length} counties` },
      ...TYPES.map((type, i) => c.mw[i] > 0 && [type, gw(c.mw[i])]),
    ]));
}

const find = combobox(document.getElementById("find"), {
  items: [...counties].sort((a, b) => a.name.localeCompare(b.name)), label: (c) => c.name,
  meta: (c) => (c.projects ? gw(c.total) : "none"), normalize: (q) => q.replace(/ county$/, ""),
  onPick: (c) => { pick(c.fips); map.map.zoom.zoomTo(c.fips); },
  onClear: () => { pick(null); map.map.zoom.reset(); },
});

const top = document.getElementById("top");
top.innerHTML = `<li class="bb-list__head"><span>#</span><span>County</span><span class="bb-num">Projects</span><span class="bb-num">Planned</span></li>`
  + listed.slice(0, 10).map((c, i) => `<li><button class="bb-list__row" type="button" data-fips="${c.fips}">
    <span class="bb-list__lead">${i + 1}</span><span class="bb-list__name">${esc(c.name)}</span>
    <span class="bb-num">${c.projects}</span><span class="bb-list__value">${gw(c.total)}</span></button></li>`).join("");
top.addEventListener("click", (e) => {
  const row = e.target.closest("[data-fips]");
  if (row) pick(row.dataset.fips === view.state.county ? null : row.dataset.fips);
});

function show({ county }) {
  map.update({ selected: county });
  find.set(county ? by[county] : null);
  for (const row of top.querySelectorAll("[data-fips]")) row.setAttribute("aria-pressed", String(row.dataset.fips === county));
}
view.subscribe(show);
show(view.state);
```
```css hidden
.page { padding: var(--space-4); }
```

Pick a county on the map, in the search or in the list. The other two follow, and so does the address.

## The parts, in order

1. The title, with the finding, and a note with the measure, the unit and the date.
2. A [search field](page:components/search). It is how most people find their county, and the only way with a keyboard.
3. The [map](page:maps/choropleth), as wide as you can give it.
4. Beside it, the [legend](page:maps/legends-and-panel), then the [detail](page:components/facts). Under it on a phone.
5. A [list](page:components/row-list) or a [table](page:components/table-from-rows) of the same places, in order.
6. The source of the data, and of the base map.

## Decide whether it is a map

- If the ranking is the finding, put the list first and make the map small, or leave it out.
- If the values mostly follow population, the map shows where people live. Divide by people, or draw [points](page:maps/points) sized by the count.
- If there are fewer than about ten places, a [bar chart](page:components/bars) says more.

The example shades a total, which a rule of thumb says not to do. It works because power plants go where there is land and wire, not where people are, and because the question is how much is planned here.

## Always draw roads and cities

People find a place by the towns and highways near it. A map of blank county shapes makes them guess. `choropleth()` and `basemap()` draw highways, water and city names for you.

- Keep them on when the map is small. `cities: { label: 1, dots: 1 }` leaves only the largest names.
- With pale fills and many small areas, such as precincts, use `roads: "strong"`.
- If you draw your own SVG, add both yourself, in the `map-road` and `map-label` colors.

## Choose the steps

- Pick breaks people can remember, and check how many counties fall in each step. The ones here are 250, 1,000, 2,500 and 5,000.
- Use the same breaks on every map of the measure, and for every year.
- "No projects" has its own entry in the legend. It isn't the lowest step, and it isn't "No data" when you know why it is empty.

## Share one pick

The map, the search and the list each call `pick()`. It changes the state, and one function brings all three up to date. That is the same rule as in [build an explorer](page:patterns/build-an-explorer#hold-the-state-in-one-object).

- Pass `onSelect` to `choropleth()`, and the map stops keeping the pick itself. Send it back with `update({ selected })`.
- Set `aria-pressed` on every row of the list. A list longer than the screen should bring the picked row into view: `row.scrollIntoView({ block: "nearest" })`.
- Picking the same place again clears it. So does the panel's close button on a phone.
- A list of the top ten won't have most counties in it. That is fine: the detail gives the place in the order, "57th of 193". For all of them, use a table.

## Write the detail

- Start with a heading. It names the sheet on a phone.
- The first number is the one the map shows, with its place among the others.
- Then the parts of it, or a few related numbers. Leave out what is zero.
- With nothing picked, show the totals for the whole map and say what to do.
- With nothing there, say so in words. An empty panel looks broken.

## Zoom

Set `zoom: true` when places are too small to tap or to tell apart. Texas has 254 counties, and on a phone some are only a few pixels wide.

- Move the map only when the reader asked to go somewhere. The search calls `zoomTo()`. A tap on the map or in the list leaves the view where it is.
- Don't zoom in on a pick from the address. Show the whole state with the county outlined, so the reader sees where it is.
- For streets, use [MapLibre](page:maps/maplibre) instead.

## Phones

- The detail drops under the map. After a tap it comes up from the bottom, so the numbers are never off the screen. `choropleth()` does this when you pass `panel`.
- One finger scrolls the page, until the map is zoomed in.
- The list and the search are the easy ways to pick with a thumb. Don't hide them on small screens.

## Common mistakes

- **No base layer.** The most common one.
- **The number is only in the tip.** A tip is gone when the pointer moves, and on a phone it covers the map. Put it in the detail too.
- **The scale fits itself to each year.** The colors change, and nothing in the data has.
- **Red to green.** Many people can't tell them apart, and it says good and bad. Use the ramp from [`bins()`](page:maps/choropleth#choose-the-steps).
- **A county shaded for almost no data.** Three people out of four is 75%. Set a floor, leave those out, and say so in the legend: "Fewer than 50 people".
- **The map alone.** Without a list or a table, a reader who can't see the colors gets nothing.

## See one

- [Texas Interconnection Queue](https://danwatt.github.io/ai-experiments/data/ercot-queue-opus-5.5-high/#explore): this map with filters, a chart and every project in a table.
- [Texas School District Finances](https://danwatt.github.io/ai-experiments/schools/texas-isd-statewide-opus-5.5-high/): 1,019 districts, with a map, a search and a ranking.
- [Texas temperatures](https://danwatt.github.io/ai-experiments/data/texas-temperature-opus-5.5-high/): a panel that becomes a sheet on phones.

# Bluebonnet JavaScript components: task list

Goal: move JavaScript that pages copy between each other into Bluebonnet, as a middle layer over the
libraries we use (TanStack Charts, Leaflet, MapLibre, the SVG base map). A component takes the data,
shapes it for the library and applies Bluebonnet styling, so a page passes rows and options instead of
wiring the library by hand.

Each task is done when the component is in `dist/1.2/`, typed in the matching `.d.ts`, shown on
`index.html`, listed in `CHANGELOG.md`, and the pages named under it use it.

Survey: Dec 19, 2026. Line numbers drift; search for the named function.

## Open decision

- [x] **Hand-drawn SVG charts in the schools and retirement pages.** Decided (a): TanStack. Done on the school
  pages with `stackedColumns`, `seriesLines`, `scatterChart`. Left: the Tarrant Sankey (no TanStack layout;
  keep hand SVG), HTML `.bb-bars` builders (`hbars`), the retirement pages (moved to their own repo).

## Tier 1

- [x] **1. `chart(el, definition, { height, label, id, ...host })`** in `bluebonnet-marks.js` (it needs
  `mountChart`; `bluebonnet-charts.js` stays dependency-free). Mounts a
  TanStack chart, destroys the one already in `el`, `null` clears. Height from `el.clientHeight`
  (`--bb-plot-h`), label from `data-label`.
  - Done: ercot-queue, ercot-renewables, texas-public-hospitals, texas-temperature, templates (explorer leak
    fixed, article, brief), `charts.js`.
  - Left: patent `drawBars()` loads TanStack with `import()` and no Bluebonnet JS; move it when the page
    takes up Bluebonnet's chart modules.
- [x] **2. `table(el, { columns, sort, onRow, highlight, total, limit, more, ... })`** in
  `bluebonnet-report.js`. Sortable heads (`sortHeaders`), clickable rows (`clickableRows`), source
  cells (`sourceCells`), nulls sort last and show a dash, `.bb-cellbar`, a fixed-order mode.
  - Done: fort-worth-area-schools (meals, all schools), tarrant-county-schools (schools view: meals, all
    schools), texas-isd-statewide `drawTable`, texas-public-hospitals all-hospitals table, ercot-queue
    projects table. The three school pages' main scripts became ES modules for this.
  - Left: tarrant-county-schools county and district views (`drawTable`, `drawMeals` there), hospitals
    `detailTable`/`auditDetail` (years as columns), midterms governor and president `table()`,
    election-gas-prices tables, patent (about 11 static tables), retirement tables (classic scripts; see 17).
- [x] **3. `tipHTML({ title, value, rows, lines, note })`, `tipRow()` and `cssVar(name)`** in `bluebonnet-report.js`. Tooltip
  HTML in the `bb-tip__*` classes; read a token's computed value.
  - Done: `trow` in fort-worth, tarrant-county, texas-isd is now a one-line alias of `tipRow` (its 40-odd
    call sites kept); tips in ercot-queue, hospitals, temperature, the Tarrant federal map, `index.html` maps.
  - Left: midterms, election-gas, retirement tips; the `css = v => getComputedStyle(...)` copies in the
    schools pages and race-map (swap for `cssVar` with item 11).
- [x] **4. `choropleth(el, base, { value, scale, legend, tip, panel, selected, onSelect })`** in
  `bluebonnet-map.js`. `basemap` + `fill` + `select` + `rampLegend` + `mapPanel`, pick again to clear.
  Returns `{ update, map, panel }`.
  - Done: ercot-queue, texas-public-hospitals, texas-temperature (county map; its panel stays its own
    because the detail loads async), tarrant-county (federal map), texas-isd-statewide, `index.html` demo.
  - Left: the Tarrant district map in `index.html`'s second demo is a plain `basemap` (no data to shade).

## Tier 2: TanStack recipes

- [x] **5. Axis and tooltip presets** in `bluebonnet-marks.js`: `valueAxis()`, `yearAxis()`, `yearTicks()`,
  `monthPos()`, `tipText()`, `tipRows()`.
  - Done: ercot-queue, hospitals, temperature, renewables (annual), explorer and article templates.
  - Left: renewables mix, month, duck, battery and price charts (width-dependent pixel maths around
    `niceTop`; they use `yearTicks`/`monthPos` but keep their own scales and tooltips), patent.
- [x] **6. `lineChart(rows, { x, y, z, focus, labels, gaps, crosshair, xAxis, yAxis, tip, before, after })`.**
  - Done: ercot-queue trend, renewables annual, hospitals trend grid, temperature days and nights,
    explorer, article.
  - Left: renewables `timeChart` (duck, battery; newest year drawn heavier), temperature main chart
    (dots, a 10-year line and a trend line with a pinned tooltip), article small multiples (point scale).
- [x] **7. `barChart(rows, { x, y, z, horizontal, stack, offset, domain, fill, zero, valueAxis, bandAxis })`.**
  One function; `stack` makes the stacked version.
  - Done: ercot-queue ×3, hospitals net income, uncompensated care and district levies, temperature
    stations, `charts.js` sightings.
  - Left: hospitals revenue and audit charts (bars plus a line and dots on one band; they use
    `valueAxis`/`tipRows`), renewables month comparison (grouped), patent ×2, `charts.js` rain.
- [x] **8. `legend(el, colors)`** in `bluebonnet-charts.js`.
  - Done: ercot-renewables (6 legends).
  - Left: hospitals' 4 legends are static HTML and fine as they are; patent, schools, election-gas,
    midterms build legends by hand.
- [x] **9. `figureData(fig, rows, cols, { caption, name, csv })`**, and `figureTools()` no longer doubles up.
  - Done: ercot-queue ×4, temperature main, article Fig. 1.
- [x] **10. `quantile()` and `robustDomain(values, { clip, symmetric, step, min })`** in `bluebonnet-charts.js`.
  - Done: fort-worth, tarrant-county (map scale, rank bars), texas-isd (map scale, revenue bars),
    temperature (map, heat strip, dot bins), hospitals audit strip.

## Tier 3: Leaflet and small helpers

- [x] **11. `leafletMap()`, `leafletOutlines()`, `leafletPoints()`** in `bluebonnet-tiles.js`, and
  `mapPanel().set(html, key)`.
  - Done: fort-worth and tarrant-county (map setup, outlines, school markers, panel); their `css` helper
    and texas-isd's are `cssVar` now.
  - Left: race-map is generated by `tools/race-map`; change the generator, not the page.
- [x] **12. `pointLayer()`** in `bluebonnet-map.js`.
  - Done: temperature (stations on the county map, the station map and its pick ring), ercot-queue
    data-center pins.
- [x] **13. `stats(el, tiles)` / `statHTML()` and `kvList(el, items, { onPick })` / `kvHTML()`** in
  `bluebonnet-report.js`.
  - Done: stats on ercot-queue, temperature, article template; kv lists on hospitals (grid cards, map side
    lists).
  - Left: stats on hospitals, renewables, election-gas and the schools pages; kv panels in fort-worth,
    tarrant-county and texas-isd (long hand-built panels, worth moving one at a time). The hospitals side
    list keeps its own key handling (`wireSide`), since it mixes rows and buttons.

## Tier 4: two pages each

- [ ] **14. `bluebonnet-3d.js`** (stage, fly-to, dot density, palette). midterms governor and president,
  about 300 shared lines.
- [ ] **15. `bluebonnet-canvas.js`** (DPR sizing, easing, text halo, `#t=` deep link). topology-simplify
  and zip-radius-voronoi explainers.
- [ ] **16. MapLibre `tileMap` / `themedPaint` / `layerPopups`.** Only race-map today
  (irving-frost-marathon is generated from it). Wait for a second tile-map page.

## Adoption only (no new component)

- [ ] **17. Retirement pages (8):** switch to ES modules, then `themeToggle` (7 hand copies) and
  `bluebonnet-theme.js`, `fmt`, `segmented`, `floatingTip`, `heatStrip` (four-funds grid), `figurePNG`
  (social share).
- [ ] **18. Local formatters to `fmt.*`:** schools pages (`money`, `shortMoney`, `P`, `pct`, `pts`,
  `ordinal`, `fyLabel`), hospitals, election-gas, patent.
- [ ] **19. Small swaps:** `slots()` for hand band scales (ercot-queue, ercot-renewables, patent,
  `charts.js`); `themeToggle` in ercot-renewables; `onThemeChange` in temperature (misses the in-page
  switch); `urlState` in election-gas and midterms; `combobox` in the governor page; `sparkline` in
  hospitals; `zeroLine()` in `charts.js`; `continuous()` in texas-isd, fort-worth, tarrant-county.

## Tier 5: page JavaScript sweep (Dec 19, 2026)

Goal: page JS only parses data and sets up shared components. Ranked by lines removed and pages touched;
line counts are estimates from a read-through. Retirement pages left out (moved to their own repo).

- [ ] **20. `table()` options:** `groups` (colspan heads), `rowGroups`, `heat` columns (`--bb-heat`, `is-inv`),
  `transpose` (years as columns), `window` (focus rows with "⋯" gaps), `widths`. ~40 string-built tables:
  tarrant-county, texas-isd, hospitals, renewables, temperature, election-gas, patent, governor, president,
  templates. ~450 lines, 12 pages.
- [ ] **21. Remaining raw or hand charts onto recipes:** `areaChart` (stacked area), grouped bars and value
  labels on `barChart`, a "newest year heavier" emphasis on lines, hollow "preliminary" points. renewables
  (mix, focus, time, price ~200 lines), election-gas SVG chart (74), patent bars (35), `charts.js` docs (40),
  article small multiples. ~400 lines, 5 pages.
- [x] **22. `stackedBars(el, rows, { series, share, window, tip, onPick })`** in report.js: the HTML `.bb-bars`
  stacked builder (`hbars`), rank bars, dumbbells; absorbs `niceMax` and `windowRows`. ~215 lines, 3 schools pages.
  Done: `stackedBars` (stacked, share, `variant: "dumbbell"`, `clip`, `window`, `head`, `columns`), `windowRows`,
  `niceTicks`. Fort Worth, Tarrant (county bars, dumbbell, school ranks) and Texas ISD (both bar lists, dumbbell).
- [x] **23. Export `esc`; adopt `fmt`** and add `fmt.sy` (2024-25), `fmt.yy` (’24), `fmt.clock`, `fmt.margin`.
  Local formatters on 14 pages (tarrant-county defines `money` three times). ~200 lines.
  Done, plus `fmt.cap`, a free unit and `zero` on `fmt.change`, `fmt.tick` using K from 1,000. Schools pages keep
  one-line `money`/`P`/`pct` names over `fmt`; election-gas left alone (a model-comparison run).
- [ ] **24. `urlState` hash/path mode and `bind()`** to write state back to controls on load and `hashchange`.
  Hand hash code on fort-worth, tarrant-county, texas-isd, hospitals, election-gas, governor, president;
  write-back on queue and temperature. ~120 lines, 9 pages.
- [ ] **25. Controls: `select()`, `yearPicker({ years, keys, variant })`, `tabs()`, radio `segmented`.** Hand
  `setSeg`, year chips with arrow-key stepping (three schools pages), selects (renewables, hospitals,
  temperature, election-gas), tabs (patent, election-gas). ~190 lines, 9 pages.
- [x] **26. Adopt `stats`, `kvHTML`/`kvList`, `legend`, `tipHTML` where still hand-built;** add `factsHTML()`
  for `.bb-facts`, a dotted swatch and `note` on `legend`. Schools pages, renewables, hospitals,
  election-gas, queue, temperature, duck, patent, governor, president, brief. ~250 lines, 13 pages.
  Done: `factsHTML()`, `.bb-legend__swatch--dots`, `tipHTML({ sub })`, `legend()` without a color. Still
  hand-built: brief template tiles (static markup), renewables year swatches in a table cell, temperature's
  station-count legend line, the schools map tips (`trow`), Tarrant's Sankey tips (moves with #27).
- [ ] **27. `sankey(svg, { ins, outs, format, tip })`** (the `bb-sankey__*` CSS exists): hospitals and
  tarrant-county. ~200 lines.
- [ ] **28. Theme toggles:** `themeToggle`/`bluebonnet-theme.js` on renewables, duck, hospitals (inline
  pre-paint copy), docs page; `prefToggle()` for the density switch. ~80 lines, 4 pages.
- [ ] **29. Redraw:** `chart()` re-mounts on size change and `fonts.ready`; `onResize(fn)` for HTML views;
  drop temperature's `narrow()` threading. ~50 lines, 7 pages.
- [ ] **30. Schools map scaffolding:** `continuous()` with end tokens, log and split diverging domains; static
  import of map.js instead of the lazy race-guarded one; fold tarrant's second module script in. ~90 lines.
- [ ] **31. Small helpers:** `copyText`, `dialog`/`toast`, `downloadBlob`, `loadJSON` with a stale-response
  guard, `multiples(el, items)`, seeded `rng` and point-in-polygon, `figureData({ pivot })`, `fill(root,
  values)` for `[data-k]` slots, `alertHTML`, `swatchHTML`.
- Also: tarrant-county's schools view (~340 lines) is a near copy of fort-worth; after 22–26 a shared
  schools-explorer module would remove the rest. Items 14 and 15 (3D, canvas) are ~600 and ~250 lines.

## Out of scope

- `schools/fwisd-budget-*` and `schools/tarrant-isd-compare-*` copy the schools SVG kit but don't load
  Bluebonnet; fwisd-budget is a model-comparison set (isolation).
- `data/irving-frost-marathon` is generated by `tools/race-map`; change race-map instead.
- `ercot-renewables/duck.js` is a D3 scrollytelling SVG on `player()`.

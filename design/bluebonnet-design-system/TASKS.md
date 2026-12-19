# Bluebonnet JavaScript components: task list

Goal: move JavaScript that pages copy between each other into Bluebonnet, as a middle layer over the
libraries we use (TanStack Charts, Leaflet, MapLibre, the SVG base map). A component takes the data,
shapes it for the library and applies Bluebonnet styling, so a page passes rows and options instead of
wiring the library by hand.

Each task is done when the component is in `dist/1.2/`, typed in the matching `.d.ts`, shown on
`index.html`, listed in `CHANGELOG.md`, and the pages named under it use it.

Survey: Dec 19, 2026. Line numbers drift; search for the named function.

## Open decision

- [ ] **Hand-drawn SVG charts in the schools and retirement pages** (stacked columns, line charts with a
  crosshair, about 400 copied lines). (a) Move them onto the TanStack recipes (6, 7), one chart stack,
  as CLAUDE.md asks for new charts; or (b) add a hand-SVG kit (`el`, `svgRoot`, `niceTicks`, `yAxis`,
  `linePath`, `hoverColumns`, `stackedColumns`, `lineChart`). Leaning (a).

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

## Out of scope

- `schools/fwisd-budget-*` and `schools/tarrant-isd-compare-*` copy the schools SVG kit but don't load
  Bluebonnet; fwisd-budget is a model-comparison set (isolation).
- `data/irving-frost-marathon` is generated by `tools/race-map`; change race-map instead.
- `ercot-renewables/duck.js` is a D3 scrollytelling SVG on `player()`.

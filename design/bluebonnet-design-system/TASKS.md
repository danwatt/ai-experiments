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

- [ ] **5. Axis and tooltip presets:** `yValue({ label, format, zero })`, `xYears(from, to, { width })`,
  `monthPos("2024-03")`, `tip.simple(fn)`, `tip.group({ key, title, rows })`. About 25 y-axis and 12
  tooltip copies across the TanStack pages.
- [ ] **6. `lineChart(el, rows, { x, y, z, focus, endLabels, emphasize, refs, gaps })`.** ercot-queue
  trend, ercot-renewables annual/duck/batt/price, hospitals small multiples, temperature nights,
  explorer, article.
- [ ] **7. `stackedBars()` / `barChart()`.** ercot-queue ×3, hospitals ×4, temperature stations, patent ×2,
  `charts.js`.
- [ ] **8. `legend(el, colors)`** from the `{ domain, range }` that `categorical()`/`focus()` return.
  ercot-renewables `legend()`, hospitals' 4 static legends, patent, schools, election-gas, midterms.
- [ ] **9. `figureData(fig, rows, cols, { caption, name })`:** data table and figure tools, safe on every
  redraw (`figureTools` doubles up today). ercot-queue ×4, temperature ×2, article.
- [ ] **10. `robustDomain(values, { clip, symmetric, log })`** for `continuous()`. fort-worth,
  tarrant-county, texas-isd, temperature.

## Tier 3: Leaflet and small helpers

- [ ] **11. `leafletMap()` / `leafletPoints()` / `leafletOutlines()` and `panel.set()`.** fort-worth and
  tarrant-county share about 80 lines (12 differ).
- [ ] **12. `pointLayer()` on the SVG base map.** temperature stations, ercot-queue data-center pins.
- [ ] **13. `stats(el, tiles)` and `kvList(el, items, { onPick })`.** Stat tiles on 6 pages; the clickable
  key/value list on hospitals and texas-isd.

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

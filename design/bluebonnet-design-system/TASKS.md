# Bluebonnet JavaScript components: task list

Goal: move JavaScript that pages copy between each other into Bluebonnet, as a middle layer over the
libraries we use (TanStack Charts, Leaflet, MapLibre, the SVG base map). A component takes the data,
shapes it for the library and applies Bluebonnet styling, so a page passes rows and options instead of
wiring the library by hand.

Each task is done when the component is in `dist/1.2/`, typed in the matching `.d.ts`, its classes described in a
`@doc` block, shown on its own docs page (`src/docs/`), listed in `CHANGELOG.md`, and the pages named under it use it.
(Tiers 1 to 6 name the old docs pages and scripts, such as `charts.html` and `charts.js`; release 1.2.38 replaced them.)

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

- [x] **14. `bluebonnet-3d.js`** (stage, fly-to, dot density, palette). midterms governor and president,
  about 300 shared lines.
  Done: `cameraRig(THREE, { camera, controls, stage, width, height, onFly })` (tilt/low/top presets that fit a
  narrow stage, `fly`, `flyTo`, `tick` for the frame loop, `[data-cam]` buttons, `viewRect`), `dotTexture`,
  `ease`; `rng` and `insideRings` in report.js. The tower meshes, GPU picking and dot generation differ
  between the pages (counties vs precincts, a float height texture) and stay with them.
- [x] **15. `bluebonnet-canvas.js`** (DPR sizing, easing, text halo, `#t=` deep link). topology-simplify
  and zip-radius-voronoi explainers.
  Done: `canvasStage(canvas, { width, height, fit, extra, observe, onResize })`, `canvasColors()`,
  `canvasFont`/`canvasText` (halo, letter spacing), `rgba`, `clamp`/`lerp`/`ramp`/`smooth`/`easeOut`/
  `easeInOut`/`span`, and `seekFromURL(player)`. Both explainers use them; their scenes stay their own.
- [ ] **16. MapLibre `tileMap` / `themedPaint` / `layerPopups`.** Only race-map today
  (irving-frost-marathon is generated from it). Wait for a second tile-map page. Still waiting (Dec 19): race-map
  is isolated, and no Bluebonnet page uses MapLibre.

## Adoption only (no new component)

- [x] **17. Retirement pages (8):** moved to their own repo (danwatt/half-wrong); not tracked here.
  Was: switch to ES modules, then `themeToggle` (7 hand copies) and
  `bluebonnet-theme.js`, `fmt`, `segmented`, `floatingTip`, `heatStrip` (four-funds grid), `figurePNG`
  (social share).
- [x] **18. Local formatters to `fmt.*`:** schools pages (`money`, `shortMoney`, `P`, `pct`, `pts`,
  `ordinal`, `fyLabel`), hospitals, election-gas, patent.
  Done: the schools aliases were already one-line `fmt` calls; what was left was hand `toFixed` and `"$" +`
  formatting. Tarrant (Sankey tips, meals tiles and charts, district tiles, meals table), Texas ISD (`kMoney`,
  the recapture scatter's ticks) and patent (24 `toFixed` percents and decimals, `mb`) use `fmt.pct`, `fmt.num`,
  `fmt.money`, `fmt.compact`, `fmt.tick`, `fmt.unit`, `fmt.yy`. Hospitals had none. Skipped: election-gas
  (model-comparison set, isolation).
- [x] **19. Small swaps:** `slots()` for hand band scales (ercot-queue, ercot-renewables, patent,
  `charts.js`); `themeToggle` in ercot-renewables; `onThemeChange` in temperature (misses the in-page
  switch); `urlState` in election-gas and midterms; `combobox` in the governor page; `sparkline` in
  hospitals; `zeroLine()` in `charts.js`; `continuous()` in texas-isd, fort-worth, tarrant-county.
  Since done by Tier 5: themeToggle in renewables, urlState in the midterms pages, `continuous()` on the three
  schools pages, and the renewables, patent and `charts.js` band scales (now `barChart`).
  Done: `onThemeChange` in temperature (repaints on a `data-theme` switch too); `combobox` replaces the governor
  page's `<datalist>` (biggest counties first, kept in step with map and table picks). Nothing left to swap:
  ercot-queue has no hand band scale, hospitals no hand sparkline, `charts.js` no hand zero rule. Skipped:
  `urlState` in election-gas (isolation).

## Tier 5: page JavaScript sweep (Dec 19, 2026)

Goal: page JS only parses data and sets up shared components. Ranked by lines removed and pages touched;
line counts are estimates from a read-through. Retirement pages left out (moved to their own repo).

- [x] **20. `table()` options:** `groups` (colspan heads), `rowGroups`, `heat` columns (`--bb-heat`, `is-inv`),
  `transpose` (years as columns), `window` (focus rows with "⋯" gaps), `widths`. ~40 string-built tables:
  tarrant-county, texas-isd, hospitals, renewables, temperature, election-gas, patent, governor, president,
  templates. ~450 lines, 12 pages.
  Done: `groups`, `heat` columns, `window` (and `top`), `pinned` rows, `total` arrays, plus `tableHTML()` for
  static statements (years as columns, `bb-table__sub`/`is-muted` rows, `data-src` cells). Texas ISD (heat,
  reimbursement, drops, recapture ranks), Tarrant (county tables, district statements), hospitals (summary,
  statement, audit), renewables (shape, months), temperature stations, governor and president counties.
  Left: patent's styled `table.num` lists, election-gas (model-comparison run).
- [x] **21. Remaining raw or hand charts onto recipes:** `areaChart` (stacked area), grouped bars and value
  labels on `barChart`, a "newest year heavier" emphasis on lines, hollow "preliminary" points. renewables
  (mix, focus, time, price ~200 lines), election-gas SVG chart (74), patent bars (35), `charts.js` docs (40),
  article small multiples. ~400 lines, 5 pages.
  Done: `areaChart()`, `barChart({ group, labels })`, `lineChart({ emphasis, stroke })`, `multiples()`, and
  `before`/`after` that take one mark or a function of the plot size. Renewables (mix, focus month, daily
  shapes, price), patent bars, `charts.js` (lines, rain, annotations, budget, gap, capped) and the article's
  small multiples. Left raw on purpose: the docs heatmap and projected-range demos (they show plain TanStack
  marks); election-gas (model-comparison run). No page has hollow "preliminary" points, so none were added.
- [x] **22. `stackedBars(el, rows, { series, share, window, tip, onPick })`** in report.js: the HTML `.bb-bars`
  stacked builder (`hbars`), rank bars, dumbbells; absorbs `niceMax` and `windowRows`. ~215 lines, 3 schools pages.
  Done: `stackedBars` (stacked, share, `variant: "dumbbell"`, `clip`, `window`, `head`, `columns`), `windowRows`,
  `niceTicks`. Fort Worth, Tarrant (county bars, dumbbell, school ranks) and Texas ISD (both bar lists, dumbbell).
- [x] **23. Export `esc`; adopt `fmt`** and add `fmt.sy` (2024-25), `fmt.yy` (’24), `fmt.clock`, `fmt.margin`.
  Local formatters on 14 pages (tarrant-county defines `money` three times). ~200 lines.
  Done, plus `fmt.cap`, a free unit and `zero` on `fmt.change`, `fmt.tick` using K from 1,000. Schools pages keep
  one-line `money`/`P`/`pct` names over `fmt`; election-gas left alone (a model-comparison run).
- [x] **24. `urlState` hash/path mode and `bind()`** to write state back to controls on load and `hashchange`.
  Hand hash code on fort-worth, tarrant-county, texas-isd, hospitals, election-gas, governor, president;
  write-back on queue and temperature. ~120 lines, 9 pages.
  Done: `hash`, `path`, `names`, `parse`, live `state`, `write(patch)` (no notify), `bind()` for segs, radios,
  selects, inputs and control apis. All seven pages but election-gas; hash links now also follow the back
  button and edited hashes.
- [x] **25. Controls: `select()`, `yearPicker({ years, keys, variant })`, `tabs()`, radio `segmented`.** Hand
  `setSeg`, year chips with arrow-key stepping (three schools pages), selects (renewables, hospitals,
  temperature, election-gas), tabs (patent, election-gas). ~190 lines, 9 pages.
  Done as `bindControls(state, { key: control }, { onChange })` (segs, radios by group name, selects,
  checkboxes, text inputs, control apis; `urlState.bind` uses it), `yearPicker()` (select or chips, arrow
  keys, a changing year list) and `tabs()`. Schools pages lost `setSeg`, `seg()` and their key handlers;
  renewables' radios and selects, patent's tabs. Hospitals' few selects stay (they read the DOM directly).
- [x] **26. Adopt `stats`, `kvHTML`/`kvList`, `legend`, `tipHTML` where still hand-built;** add `factsHTML()`
  for `.bb-facts`, a dotted swatch and `note` on `legend`. Schools pages, renewables, hospitals,
  election-gas, queue, temperature, duck, patent, governor, president, brief. ~250 lines, 13 pages.
  Done: `factsHTML()`, `.bb-legend__swatch--dots`, `tipHTML({ sub })`, `legend()` without a color. Still
  hand-built: brief template tiles (static markup), renewables year swatches in a table cell, temperature's
  station-count legend line, the schools map tips (`trow`), Tarrant's Sankey tips (moves with #27).
- [x] **27. `sankey(svg, { ins, outs, format, tip })`** (the `bb-sankey__*` CSS exists): hospitals and
  tarrant-county. ~200 lines.
  Done as `sankey(svg, { nodes, links, columns, link: "ribbon" | "stroke", labels: "stacked" | "inline",
  minSlot, spread, align, max, fit, header, tip })` with the shared floating tip. Hospitals (two-sided ribbons,
  now with hover tips) and Tarrant (three columns, fixed scale, federal highlight).
- [x] **28. Theme toggles:** `themeToggle`/`bluebonnet-theme.js` on renewables, duck, hospitals (inline
  pre-paint copy), docs page; `prefToggle()` for the density switch. ~80 lines, 4 pages.
  Done: `prefToggle()` (themeToggle is built on it), `isDark()`; renewables and duck share `ercot-theme` through
  `bluebonnet-theme.js` (Auto now leaves `data-theme` off), hospitals lost its copy, the docs page uses both.
- [x] **29. Redraw:** `chart()` re-mounts on size change and `fonts.ready`; `onResize(fn)` for HTML views;
  drop temperature's `narrow()` threading. ~50 lines, 7 pages.
  Done: `chart(el, (width) => definition, { height: (width) => … })` rebuilds past a 40px width change; every
  chart re-mounts once when the fonts load. `onResize(fn)` on the three schools pages; temperature's charts
  take the width, renewables lost its `fonts.ready` redraw.
- [x] **30. Schools map scaffolding:** `continuous()` with end tokens, log and split diverging domains; static
  import of map.js instead of the lazy race-guarded one; fold tarrant's second module script in. ~90 lines.
  Done: `continuous(domain, { from, mid, to, mix, split, log })` (also returns `ticks`); Fort Worth, Tarrant and
  Texas ISD dropped their color functions and gradients, import map.js (and the Texas map) statically, and
  Tarrant's federal-share map moved into the main script.
- [x] **31. Small helpers:** `copyText`, `dialog`/`toast`, `downloadBlob`, `loadJSON` with a stale-response
  guard, `multiples(el, items)`, seeded `rng` and point-in-polygon, `figureData({ pivot })`, `fill(root,
  values)` for `[data-k]` slots, `alertHTML`, `swatchHTML`.
  Done: `loadJSON` (once per URL, retried after a failure; temperature), `multiples` (article), `rng` and
  `insideRings` (3D pages, ZIP explainer), `alertHTML` (hospitals flags). Skipped, each with one or no
  Bluebonnet user: `copyText` (docs only), `dialog`/`toast` (hospitals' source dialog is its own), `downloadBlob`
  (judicial rolloff doesn't load Bluebonnet), `fill()` (patent's one-line `setK`), `figureData({ pivot })` and
  `swatchHTML` (legends are static markup).
- [x] Also: tarrant-county's schools view (~340 lines) was a near copy of fort-worth's.
  Done: `schools/shared/schools-explorer.js` (`schoolsExplorer({ data, state, district, names, short, colors,
  prefix, controls, onRender, ... })`) owns the values, map, panel, ranks, trend, meals and schools tables and
  tiles. It sits with the schools pages, not in Bluebonnet, because it knows their data shape. Fort Worth's
  page went from 504 to 208 lines; Tarrant's Schools view from ~305 lines to ~20.

## Tier 6: second sweep (Dec 19, 2026)

- [x] **32. 3D scene kit.** `mapStage`, `stageColors`, `labelLayer`, `dotField` in `bluebonnet-3d.js`; the
  governor page's own `insideRing` gave way to `insideRings`. Both 3D pages use them.
- [x] **33. Last raw TanStack charts.** Hospitals `cMain`/`cAudit` and temperature's main chart are recipes
  (`barChart`, `scatterChart` with `pointLine`); the queue uses `legend: true`; renewables uses
  `refLine({ strong })` and `valueAxis`; the article template uses `pointLine` and `slots({ point })`. Only the
  docs page's own heatmap and range demos stay raw.
- [x] **34. Canvas basics.** Paths, dots, lines, cards, text panels, status pills and fitted views in
  `bluebonnet-canvas.js`; ring area and centroid in `bluebonnet-report.js`. The topology and ZIP explainers use
  them (about 40 lines each).

## Tier 7: seven parts and a page per component (Dec 22, 2026)

- [x] **35. Row list.** `.bb-list`: name, note and value per row, as links, buttons or plain text.
  Done: tarrant-2026 (early-to-day swings, closest races, map contests, race rows).
- [x] **36. Diverging bars.** `bars(…, { diverging: true, ends, colors, mark: "dot", na })` and
  `.bb-bars--diverging`. Done: tarrant-2026 (margin butterfly, benchmark), as markup, since that page has to open
  from disk where modules don't load.
- [x] **37. Map zoom.** `mapZoom()` and `basemap(…, { zoom: true })`. Done: tarrant-2026, corn-vs-solar (with
  `oneFinger: false`). d3 stays in corn-vs-solar for its Sankey, projection and color scale.
- [x] **38. Timeline.** `.bb-timeline` for dated events, `.bb-timerows` and `timeAxis()` for spans. Done: tx-lege
  bill history, garden-map's year, texas-temperature's station records.
- [x] **39. Card.** `.bb-cards`, `.bb-card`. Done: tarrant-2026 highlights, tx-lege's report list.
  Left: the site's landing page, whose scripts select `.card` and whose cards have a shadow and a frosted footer.
- [x] **40. Panel head and page footer.** `.bb-panel__head`, `.bb-panel__tools`, `.bb-foot`. Done: tarrant-2026,
  us-oil-gas, corn-vs-solar, garden-map, zip-radius-voronoi. Left: hospitals and tx-justice, whose footer also
  holds the source list; it would have to move out first.
- [x] **41. On this page.** `.bb-toc` and `toc()`. Done: tarrant-2026, tx-lege, and these docs.
- [x] **42. Documentation.** One page per component from `src/docs/`, built by `docs.py`; options tables from the
  `.d.ts` files and `@doc` comments; "Used in" links from the demos; `tests/docs.html` opens every page at two
  widths and lists script errors and overflow.

Small things found and not done: a CSV reader in `bluebonnet-report.js`; bars that show in forced colors (the
numbers do); `labelLayer()` hiding labels behind towers; an option for `lineChart()` end labels to keep apart;
two city names that overlap at 3× on the DFW map; party text on a hovered row in Newsprint light and Blueprint
dark, at 4.3 to 4.5:1.

## Out of scope

- `schools/fwisd-budget-*` and `schools/tarrant-isd-compare-*` copy the schools SVG kit but don't load
  Bluebonnet; fwisd-budget is a model-comparison set (isolation).
- `data/irving-frost-marathon` is generated by `tools/race-map`; change race-map instead.
- `ercot-renewables/duck.js` is a D3 scrollytelling SVG on `player()`.

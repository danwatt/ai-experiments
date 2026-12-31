# Changelog

## 1.2.47 · Three palettes for Colorado · Dec 31, 2026

- New palette: Aspen, aspen gold with a blue-spruce accent, for Colorado, mountains, rivers and public land. The gold and spruce stay clear of the party colors, so it works on maps that show both. The gold is under 2 to 1 on the page and on map land in the light theme, so give a thin gold line a dark outline.
- New palette: Columbine, pale periwinkle with an alpine-paintbrush rose accent, for wildflowers, trails and mountain towns. The periwinkle is under 3 to 1 on the page in the light theme, so use it for bars and areas and not for thin lines.
- New palette: Centennial, the Colorado flag's navy and red, for state government and history. Both colors read as party colors, so keep it off election and district maps.
- Editor themes: 50 in all, IntelliJ plugin 1.2.9, VS Code extension 1.2.7.

## 1.2.46 · Sparklines take their color · Dec 29, 2026

- `.bb-spark`: the line now takes the text color of what it sits in, as documented. It was always `chart-1`, so a `focus` stat, a highlighted row and a `color` on the parent had no effect. A sparkline with no color set around it is now the color of the text; set `color: var(--chart-1)` on its parent for the old look.

## 1.2.45 · Four palettes for the gaps in the color wheel · Dec 29, 2026

- New palette: Beautyberry, berry purple with a leaf-green accent, for gardens, native plants, health and libraries.
- New palette: Fiesta, papel-picado crimson with a turquoise accent, for festivals, food and San Antonio. Its `danger` is a burnt orange, so a delete button doesn't look like the primary one.
- New palette: Barton Springs, bright spring green with a redbud-magenta accent, for springs, rivers and swimming. The bright green is 2.1 to 1 on the page in the light theme, so use `chart-1` for bars and areas and not for thin lines.
- New palette: Primrose, dusty rose with an evergreen accent, for family history, faith and memoir. In the dark theme its `danger` is orange.
- `brand-fill`, `brand-fill-deep` and `on-brand-fill`: new tokens for the primary button, a checked box, the picked chip, segment and page, the play buttons, numbered marks in code and the bar on `.bb-og`. They follow `brand`, `brand-deep` and `on-brand` unless a palette sets them, so a palette can have a bright button and still have a brand that reads as text. Only Barton Springs sets them; every other palette looks the same.
- Editor themes: 44 in all, IntelliJ plugin 1.2.8, VS Code extension 1.2.6.

## 1.2.44 · Search boxes at compact density · Dec 24, 2026

- `.bb-search` and `.bb-combobox`: at compact density the text no longer runs under the magnifier or the clear button.

## 1.2.43 · The United States, sized maps, seats and votes · Dec 24, 2026

- `maps/us.js`: new. A base map of the 50 states and D.C. with Interstates, lakes and cities, and Alaska and Hawaii as insets. `project()` places points in the insets.
- `sizedBase()`: new. Redraws any base map with a circle or square per area, sized by a value, for `choropleth()` or `basemap()`. A second value can set the color.
- `maps/tiles/us-seats.js`: new. `seats` has a hexagon per House seat and `electors` one per electoral vote, with a line around each state. Maine's and Nebraska's districts are apart.
- `tileLines()`: new. A small line in each tile of a map, on one scale or each on its own, with `at` to mark a point.
- Tile layouts take an area of several tiles, and `groups` to outline and name sets of tiles. `tileBase()` returns both.
- `basemap()`: `labels` works on true maps that carry the room for them, and words that don't fit hide.
- Wellhead to Water draws its state map with `choropleth()` and `squares`.

## 1.2.42 · Square and hex tile maps · Dec 24, 2026

- `maps/tiles/`: new. Layouts that give every place an equal tile, each as `squares` and `hexes`. `us.js` has the 50 states and D.C.; `tx.js` and the other 49 have a state's counties, solved by `maps/build_tiles.py` so that true neighbors stay side by side where they can.
- `basemap()` and `choropleth()` take a tile layout in place of a base map, with the same scale, legend, tip, panel and pick. `labels` writes a name, or a name and a value, on each tile in black or white to suit its color.
- `tileBase()`: new. A layout as base map data, for the middle of each tile.
- `.bb-map--tiles`, `.bb-map__labels` and `.bb-map__label`: new, for the above.

## 1.2.41 · Diagrams in the page's palette · Dec 24, 2026

- `diagram()` and `.bb-diagram`: new. Flowcharts, table diagrams and sequence diagrams written in [D2](https://d2lang.com). `diagrams/render.sh` draws a `.d2` file as an SVG whose colors are the page's tokens, so one file follows every palette, light and dark. It runs in Docker, uses Bluebonnet's fonts, has classes such as `focus`, `store` and `group`, and stops on a color that isn't a token or a file with no text alternative. `--palette` and `--theme` fix the colors for use outside a page.

## 1.2.40 · Big Sky turns yellow · Dec 22, 2026

- Big Sky: lemon yellow is the secondary color in place of dark gold. `highlight` is lemon in both themes, `accent` is navy in light and gold in dark, and `chart-2` is yellow. The brand, neutrals and map colors are the same. Chart series after the second change order, `chart-focus` is the brand blue in light, and the two-sided ramp runs from yellow to blue. `chart-2` is 1.9 to 1 on white, so use it for bars and areas and not for thin lines on a light page.
- `accent-fill` and `on-accent-fill`: new tokens for the accent button and the short bars on `.bb-head__kicker`, `.bb-takeaway` and `.bb-og__kicker`. They follow `accent` and `on-accent` unless a palette sets them, so a palette can have a yellow button and still have an accent that reads as text. Only Big Sky sets them; every other palette looks the same.
- Editor themes: Big Sky's function names are navy in light and gold in dark. IntelliJ plugin 1.2.7, VS Code extension 1.2.5.

## 1.2.39 · A link to every part of a page · Dec 22, 2026

- `anchors()` and `.bb-anchor`: new. A small link icon after every heading, figure title and table in a report. A click puts the link in the address and copies it. It works on titles and tables a script redraws, keeps settings that live after the `#` (`#year=2024&at=results`), and opens a `<details>` around the part it goes to. `--bb-anchor-top` makes jumps stop below something pinned at the top. From the Half-Wrong site.
- `urlState()` with `hash: true` drops a section link from the address when a setting changes. `#results` used to turn into `#results=&year=2024`.

## 1.2.38 · A page for every component, and seven new parts · Dec 22, 2026
The documentation is one page per component, in the order most design systems use: an example, when to use it, when not to, variants, classes and options, accessibility, the demos that use it and what changed. Every release now has its own number.

- `.bb-list`: new. A list of things to open or pick, one per row, where the whole `.bb-list__row` is a button, a link or a `summary`. Columns line up across rows and are set with `--bb-list-cols` (`--bb-list-cols-sm` on phones). Parts: `.bb-list__head`, `.bb-list__lead`, `.bb-list__name`, `.bb-list__value`, `.bb-list__below` and `.bb-list__detail`. `.bb-list--arrows` marks rows that go somewhere, and `.bb-list--scroll` scrolls inside `--bb-list-max-h`.
- `.bb-bars--diverging`: new. Draws a `.bb-bars` list left and right of a center line. `--v` runs from −1 to 1 and its sign picks the side and the color. `.bb-bars__ends` names each side, `.bb-bars--dots` draws a dot on a stem in place of the bar, `.bb-bars__na` says why a row has no bar, and `--bb-bars-neg` and `--bb-bars-pos` change the colors, such as to the party colors.
- `bars()` takes `diverging`, `ends`, `colors`, `mark: "dot"` and `na` for them, and for any list `sub` (a line under the label) and `onPick` (each row is a button, and focus stays on it after a redraw). In HTML, a `<button>` as the `.bb-bars__label` makes the whole row a target. React `Bars` takes the same options.
- `fmt.margin()` writes a tie as "Even". It used to say "D +0.0".
- `.bb-subline` inside a `.bb-bars__label` ends in an ellipsis when it doesn't fit. It was cut off with no sign that text was missing.
- `basemap()` takes `zoom: true` or an object of options. Buttons, ⌘ or Ctrl with the scroll wheel, pinch, drag and the keyboard zoom and pan the map. Lines, dots and names keep their size, more city names appear up close, and dragging never picks a county. The map returned has `map.zoom`, so code can call `map.zoom.zoomTo("48439")`. It is off unless you ask for it, and `oneFinger: false` keeps a one-finger swipe scrolling the page on a map that opens zoomed in.
- `mapZoom()`: new. Adds the same zoom to an SVG map a page draws itself, with `max`, `margin`, `layer`, `controls` and `onZoom`. `.bb-mapzoom` styles the buttons and the hint; `.bb-map__more` marks the city names that show only once a map is zoomed in.
- `.bb-timeline`: new. Dated events down a line, with a mark for where things stand (`aria-current="step"`), events still to come (`.is-pending`), routine steps (`.is-minor`) and repeated dates (`.is-same-day`).
- `.bb-timerows`: new. Spans of time as bars on a shared axis, with groups, lanes, single moments and a line for today, or a dashed `.bb-timerows__line` (`.is-est`) for an average date. `.bb-timerows__track--mini` is one small track for a table cell.
- `timeAxis()`: new. Turns dates into positions for a `.bb-timerows`, picks its ticks (days, months or years) and adds today's line.
- `.bb-cards` and `.bb-card`: new. A grid of separate things to open or act on, with one real link (`.bb-card__link`) that covers the card, or the card itself as a button. Parts: `.bb-card__media`, `.bb-card__label`, `.bb-card__value`, `.bb-card__title`, `.bb-card__text`, `.bb-card__meta` and `.bb-card__action`. Not for boxing a section or a lone number.
- `.bb-panel__head` and `.bb-panel__tools`: new. A panel's title at the left and its controls, link or count at the right. The tools wrap under the title on phones.
- `.bb-foot`: new. A page footer: small text under a thin rule, with `.bb-foot__links` for a line of links.
- `.bb-toc` and `toc()`: new. On this page: links to a page's sections with the one being read marked, as a side column or a `.bb-toc--row` that scrolls sideways, `.bb-toc--sticky` if it should stay in view. The links can be in any order, a link hides while its section is hidden, and a sticky row makes jumps stop below it.
- `.bb-dot--ring`: new. An open circle. `factsHTML()` already accepted `shape: "ring"` but drew a filled dot.
- `stackedColumns()` and `seriesLines()`: `axisLabel` writes the measure and its unit along the value axis.
- `seriesLines()` names a series by its `key` when it has no `label`. The end label and tip used to read "undefined".
- `lineChart()` draws `points` when `gaps` is on too, so a year with a gap on both sides still shows.
- `scatterChart()`: the focus row's label is upright and bold, like `endLabels()`, and stays clear of a large dot.
- `slopeChart()` spaces its labels by the whole axis, so names that finish close together no longer touch.
- `floatingTip()` keeps a tip on the mark that has keyboard focus when the page scrolls. Tabbing to a mark that was off screen used to hide its tip.
- `stackedBars()`: after a pick redraws the list, the keyboard focus stays on the same row. The tip also shows on keyboard focus, and the picked row's button has `aria-current`.
- `.bb-table`: the tint of a hovered or `.is-highlight` row covers a `<th scope="row">` too. In `.bb-table--compact` and `.bb-table--heat`, row names are the same size as the numbers beside them, and the `.bb-table__sub` indent works. In `.bb-table--sticky`, rows no longer show through a gap between two rows of heads, and a total's name in `tfoot` lines up with its numbers.
- `.bb-cellbar`: `--bb-cellbar-value` keeps room for the number, so the bars in a column all start at the same place. `table()` works it out for a column with `bar: true`. With no rows, `table()` keeps a `rowHeader` column's head at the left.
- `data-heat`: a last column of shaded cells keeps its numbers off the edge of the shade. `.bb-txt` in a cell that also has `.bb-num` keeps the text at the left.
- `.bb-combobox` around a `.bb-field__control--inline` input is as wide as the input, so the clear button sits inside it.
- `.bb-legend` or `.bb-seg` right under a figure's note or head has a little space above it.
- `.bb-panel--scroll` prints in full. It used to be cut off at its scroll height.
- `.bb-tilemap` keeps Bluebonnet's colors for the credits and buttons when a page loads Leaflet's or MapLibre's stylesheet after Bluebonnet's. In the dark theme the credits had been light text on white.
- `maplibreStyle()` leaves highway shields as the style draws them. In the dark theme their numbers were light on white.
- `copyButtons()` copies the code as it was written. Before, it also picked up callout numbers, `$` prompts and diff signs. `bluebonnet-code.js` has type definitions.
- **Documentation**: `docs.py` builds the pages in `docs/` from `src/docs/`. Options come from the comments in the `.d.ts` files and classes from `@doc` blocks in the stylesheet, and the build lists anything undocumented. Old addresses redirect. `tests/docs.html` opens every page and lists script errors, overflow and dead links.

## 1.2.37 · Strong roads · Dec 21, 2026

- `basemap(el, data, { roads: "strong" })` draws highways dark, in `map-label` on a `surface` casing, for light or
  mid-tone fills where the quiet `map-road` ones get lost. The class is `.bb-map__roads--strong`, and it works on a
  `.bb-map__roads` group in any SVG: those paths now keep their line width when the SVG scales. From the Tarrant 2026
  precinct map.

## 1.2.36 · Party colors, a switch that works alone, and fixes · Dec 21, 2026

- Party colors: `party-dem` and `party-rep` for bars and maps, `party-dem-text` and `party-rep-text` for numbers and
  names, `on-party` for text on a fill. They are the same in every palette, and `palettes.py` checks them against all
  of them. `.bb-badge--dem` and `.bb-badge--rep` are the badges; `--solid` fills them. From the Tarrant 2026 and Texas
  Lege pages.
- `bluebonnet-theme.js` handles clicks and arrow keys itself, so the theme switch works with no other script, including
  on a page opened from disk. `themeToggle()` still takes over when a page calls it. The file can now be pasted into a
  page as it is (its comment used to hold a closing script tag).
- `.bb-bars`: rows share the list's columns, so a long value no longer shortens its own row's bar.
- `.bb-neg` and `.bb-pos` now color a `.bb-stat__value`.
- Tables with a highlighted row, and `.bb-table--rows`, pad their outer columns so text stays off the edge of the tint.
- `.bb-stats` can be a list (`<ol class="bb-stats">`) without the stats after the first sitting 4px low.
- `chart-context` reads as a gray in the dark themes of Blueprint, Marfa and Homecoming; it was blue or purple.

## 1.2.35 · Text on data colors · Dec 21, 2026

- `.bb-on-swatch` sets text black or white, whichever reads better on `--bb-swatch`, and follows the theme and
  palette. For numbers on markers and map circles, in HTML or SVG (`fill="currentColor"`). From the Garden Map.
- A pressed `.bb-btn` in `.bb-stage__tools` shows its pressed tint; the toolbar's own background used to hide it.

## 1.2.34 · Merged header rows · Dec 20, 2026

- `table({ sections: { by, label, total } })` draws merged header rows: rows that share a key go in their own
  `<tbody>` under a `.bb-group` row (`<th scope="rowgroup" colspan>`), sorted within the section, and
  `total(key, rows)` closes each section with an `.is-total` row drawn through the columns. A
  `.bb-group__note` after the label is a lighter note in sentence case.
- Columns take `className` (on the head and every cell, such as a rule between column groups) and
  `attrs(v, row)` (more cell attributes, such as `tabindex` or `data-*`).
- `clickableRows()` gives `.bb-group` rows no tab stop, and they take no hover tint or pointer.

## 1.2.33 · Big Sky · Dec 20, 2026

- New palette: Big Sky, azure blue on a cool white with lemon highlights, a deep gold accent for text and a
  red second accent. Bright yellow stays in `highlight` (fills behind dark text) in light mode, since yellow
  text can't reach 4.5:1 on white; dark mode uses it for the accent too. Passes the `palettes.py` checks.
  Editor themes: 36 in all, IntelliJ plugin 1.2.6, VS Code extension 1.2.4.

## 1.2.32 · Harvest and Prairie · Dec 20, 2026

- Two palettes for the yellow-green gap between Pecan and Piney Woods: Harvest (field-corn mustard, sky
  blue, tassel gold) and Prairie (new-grass green, Indian blanket red-orange, sunflower, bluebonnet blue).
  Both pass the `palettes.py` checks; Prairie's first eight series have the fewest confusable pairs of any
  palette. Editor themes: 34 in all, IntelliJ plugin 1.2.5, VS Code extension 1.2.3.

## 1.2.31 · Four more palettes · Dec 20, 2026

- New palettes: Capitol (granite red, statehouse navy, brass), Homecoming (purple and gold), Piney Woods
  (loblolly green, rust, creek blue) and Marquee (dark-first neon pink and cyan). Each passes the same
  `palettes.py` checks as the first ten and gets the same editor themes: 30 in all, in the IntelliJ plugin
  (1.2.4) and the VS Code extension (1.2.2).
- The plugin and extension descriptions list the palettes from `tokens.json` instead of by hand.

## 1.2.30 · Palettes in the editor themes · Dec 20, 2026

- Every palette builds into the highlight.js themes, IntelliJ schemes, iTerm2 presets, the IntelliJ plugin
  (1.2.3) and the VS Code extension (1.2.1): Bluebonnet Crude Light, Bluebonnet Crude Dark and so on, 22 themes in all.
- Palettes get their own `code-*` colors from `palettes.py`: keywords in the brand, the rest from the palette's
  accents or Bluebonnet's code colors, each 4.5:1 on every code ground. Code on a palette page follows them.
- Terminal colors keep their hue in every palette, with lightness fitted to the palette's background.
- The syntax page has per-palette downloads, and its terminal preview follows the palette picker.
- Crude's dark `ink-muted` is a touch lighter so it reads on the selection color.

## 1.2.29 · Palettes and role tokens · Dec 20, 2026

- Ten palettes: Crude, Grid, Docket, Newsprint and Blueprint (taken from the oil and gas, ERCOT renewables,
  judicial roll-off, Texas Lege and patent pages) and Chisos, Pecan, Marfa, Ballot and Print. Link
  `dist/1.2/palettes/<id>.css` after `bluebonnet.css` and set `data-palette="<id>"` on `<html>` or any element;
  light, dark, Auto, nested `data-theme` and print keep working, and the innermost palette wins.
  `palettes/all.css` has them all; `palettes/bluebonnet.css` brings a section back to the default.
- Role tokens: `brand`, `brand-deep`, `brand-soft`, `on-brand`, `accent`, `accent-soft`, `on-accent`, `highlight`,
  `on-highlight`, `accent-2`. The flower tokens are now aliases of them, and every component uses the roles.
  New badge modifiers `bb-badge--brand`, `--accent`, `--highlight`, `--accent-2`; the `Badge` tone type takes them.
- Each palette's `chart-1` and `chart-2` are its brand and accent. The other series colors, the ramps and the map
  lines are derived by the new `palettes.py`, which also checks contrast and the colorblind neighbor rule for every
  palette (`python3 palettes.py`).
- `onThemeChange()` and the tile map's theme follower also fire when `data-palette` changes.
- Docs: a Palettes page, a palette picker in the header of every page, and the contrast table on Foundations
  checks the palette in use.
- Tokens Studio export: one set per palette and theme.

## 1.2.28 · Fixes found while building the demos · Dec 20, 2026

- `pointLayer()`: `mark: "ring"` drew nothing; it's now hollow, and `fill` colors its outline. Marks with no `fill`
  or `className` take `--chart-1` with a `--surface` halo (`.bb-map__point`, `.bb-map__ring`, zero specificity).
- `scatterChart()`: with `r` as a function the focus dot got a NaN radius and vanished; it's now `r(d) + 3`.
- `endLabels()` takes `domain`, and `seriesLines()` passes its axis and a new `gap`, so the focus and reference
  labels no longer crowd when those lines finish close together.
- New `nudgeDepth(material, share)` in `bluebonnet-3d.js` draws point sprites 1% nearer the camera, so dots sitting
  on a roof or the ground keep their lower half in a tilted view.
- `canvasStage()` doc comment: the design-units `setTransform` example now includes the `ox`/`oy` offset.
- `.bb-bars__bar > i` sizing is scoped to `.bb-bars--stacked`. `.bb-bars__ref` now places a `.bb-dot` or a new
  `.bb-bars__mark` tick at `--at` along the bar, with a halo.
- `.is-muted` grays a row's `th[scope="row"]` too.
- `.bb-table--sticky` sticks the whole `thead`, so a `.bb-table__groups` row and the column heads stay stacked;
  groups cells scroll sideways with their columns instead of sticking over the next group.
- `.bb-controls--sticky` takes `--bb-controls-bg`, which `.bb-panel` sets to `--surface-raised`.

## 1.2.27 · Docs split into pages, a live demo for everything · Dec 19, 2026

- The one long specimen page is now twelve: an overview (`index.html`) and pages for foundations, components,
  report parts, tables and bars, controls, charts, maps, explainers and 3D, templates, code and the changelog.
  They share a header (`docs/nav.js`, a `.bb-nav` list that scrolls sideways on phones), the theme and density
  switches, an on-this-page list and the code under each specimen (`docs/site.js`). Links to the old
  `index.html#h-…` sections forward to the page each moved to.
- Every export of `dist/1.2/*.js` is now called in live page code, and every `bb-` class renders on some page:
  new demos for the canvas and 3D kits (a canvas explainer with a camera move, a lazy three.js county map), the
  chart recipes (`areaChart`, `stackedColumns`, `seriesLines`, `scatterChart`, `multiples`, `hatch`, `pointLine`,
  `figureData`/`figurePNG`), a live `sankey()`, `pointLayer`/`pin` and Leaflet street maps, `stackedBars`,
  `sortHeaders`, CSV and JSON helpers, `urlState`/`bindControls`/`yearPicker`/`tabs`, stats, alerts, rules,
  print helpers, the social card, toasts, and `splitLines`/`parseRanges` on the code page.
- `showcase.js` now only draws the React specimens; template previews and the changelog have their own small
  scripts and don't load React.

## 1.2.26 · Scroll boxes show that they scroll · Dec 19, 2026

- `.bb-table-wrap--scroll` shows that it scrolls on its own, with no scroll bar: while rows are hidden below, the
  last visible rows fade over a closing rule with a "Scroll the table for more ↓" line (`--bb-scroll-label` rewords
  it); rows under the sticky head give the head a shadow; hidden columns shade the side they are on, along the
  sticky first column. The cues come from scroll-driven animations, so they appear only when the box really
  overflows, and not at all in browsers without them. The fade uses `--bb-table-bg`, so it matches a card.
- Scrolling past either end of the box carries on to the page (`overscroll-behavior: contain` is gone).

## 1.2.25 · 3D stage kit, canvas shapes, the last raw charts · Dec 19, 2026

- `bluebonnet-3d.js` gains `mapStage()` (renderer, lights, z-up camera, orbit controls, resize), `stageColors()`,
  `labelLayer()` (screen labels with overlap boxes, a top pin and page-supplied occlusion) and `dotField()` (the
  seeded, zoom-stable dot-density layer). The governor and president 3D pages drop their own setup, palette,
  resize, label placement and dot generation (governor 651 to 534 lines).
- `bluebonnet-canvas.js` gains shapes (`canvasPath`, `canvasDot`, `canvasLine`, `canvasCard`, `canvasPanel`,
  `canvasPill`) and views (`bounds`, `fitView`, `lerpView`, `project`). The topology and ZIP explainers use them.
- `bluebonnet-report.js`: `insideRings` takes `[x, y]` point rings too; new `ringArea` and `ringCentroid`.
- Marks: `pointLine()` (a line with dots, or dots alone), `refLine({ strong })`, `slots({ point })`,
  `scatterChart({ z, color, stroke, chartFocus })` and a `legend` option on every recipe. Hospitals, temperature,
  the ERCOT queue and renewables pages and the article template no longer build raw TanStack charts.

## 1.2.24 · Page JavaScript sweep: tables, URL state, controls, Sankey, 3D, canvas · Dec 19, 2026

The rest of Tier 5 in `TASKS.md` (20, 21, 24, 25, 27–31) and Tier 4 items 14 and 15: pages keep their data
parsing and hand the rest to Bluebonnet.

- `table()` takes `groups` (a colgroup head row), `heat` columns (`--bb-heat`, `is-inv`), `window` (the focus
  row with "⋯ n more" gaps), `pinned` rows and array totals. `tableHTML(head, rows)` writes static statements
  (years across, `bb-table__sub` and `is-muted` rows, `data-src` cells). Texas ISD, Tarrant, hospitals,
  renewables, temperature and the 3D midterm pages use them.
- `urlState()` gains `hash` and `path` modes, `names`, `parse`, a live `state`, `write(patch)` (no notify) and
  `bind()`; it follows `hashchange` and the back button. `bindControls(state, { key: control }, { onChange })`
  keeps segs, radio groups, selects, checkboxes, text inputs and control apis in step with state.
  `yearPicker()` (a select or chips, arrow keys), `tabs()` (roles, roving tabindex) and `prefToggle()`
  (`themeToggle` is built on it) round out the controls; `isDark()` is exported.
- `sankey(svg, { nodes, links, columns, link, labels, max, fit, tip })`: the hospitals and Tarrant flows.
- `chart(el, (width) => definition, { height: (width) => … })` rebuilds when the width changes, and every chart
  re-mounts once the web fonts load. `onResize(fn)` for HTML views.
- `continuous(domain, { from, mid, to, mix, split, log })` with `ticks`; the three schools maps lost their color
  functions and import `bluebonnet-map.js` up front.
- Recipes: `areaChart()`, `barChart({ group, labels })`, `lineChart({ emphasis, stroke })`, `multiples()`, and
  `before`/`after` that take one mark or a function of the plot size. Renewables, patent, `charts.js` and the
  article template use them.
- Small helpers: `loadJSON`, `rng`, `insideRings`, `alertHTML`.
- Adoption (`TASKS.md` 18, 19): Tarrant, Texas ISD and patent format numbers with `fmt` instead of `toFixed`;
  temperature repaints through `onThemeChange`; the governor page's county search is a `combobox`.
- The Fort Worth and Tarrant schools views share `schools/shared/schools-explorer.js`, built on these modules.
- New `bluebonnet-3d.js` (three.js passed in): `cameraRig()` presets and fly-to tweens, `dotTexture()`, `ease`.
  The governor and president 3D pages use it.
- New `bluebonnet-canvas.js`: `canvasStage()`, `canvasColors()`, `canvasText()` with a halo, easing and
  `seekFromURL(player)`. The topology and ZIP-radius explainers use it.
- CSS: `.bb-table tr.bb-table__sub`, `tr.is-muted`, `thead .bb-table__groups th`.

## 1.2.23 · Formats, HTML stacked bars, facts · Dec 19, 2026

Items 22, 23 and 26 of `TASKS.md`: less page JavaScript on the data and schools pages.

- `stackedBars(el, rows, { series, head, focus, share, clip, window, columns, tip, onPick })` in `bluebonnet-report.js` draws the `.bb-bars--stacked` list with its axis, tips and picking; `variant: "dumbbell"` takes `from`/`to`. `windowRows(sorted, focus, { max, edge, around })` cuts a long list (tables too) and `niceTicks(top, count)` gives round axis steps. The three schools pages drop their own `hbars`, rank bars, dumbbells, `niceMax`, `ticks` and `windowRows`.
- `esc` is exported. `fmt` gains `sy` (2024-25), `yy` (’24), `clock` (7:30 am, noon), `margin` (D +4.2) and `cap`; `fmt.change` takes any unit word ("pts", "°F") and `zero`; `fmt.tick` switches to K at 1,000 ($2.5K, not $2,500). Local formatters and `esc` copies on the schools, ERCOT, hospitals, temperature, patent and midterm pages now call these.
- `factsHTML(items)` for `.bb-facts` (with a dot before the label via `swatch`); the queue, temperature and docs map panels use it.
- `tipHTML({ sub })`: a line under the value. The governor and president 3D tips use `tipHTML`.
- `legend()`: a `dots` swatch (`.bb-legend__swatch--dots`) for a dotted reference line, and no color needed. The schools, duck and midterm pages use it instead of their own legend builders; the Texas ISD "Texas" swatch was empty before.
- Stat tiles and key–value panels on the schools pages, hospitals and renewables go through `stats()` and `kvHTML()`/`kvList()`; the Texas ISD county ranks use `kvList({ onPick })`.

## 1.2.22 · Series charts on TanStack · Dec 19, 2026

The hand-drawn SVG charts on the school pages move onto TanStack Charts; Bluebonnet now has one chart stack.

- `stackedColumns(xs, series, { selected, xFormat, format, axisFormat, total })`, `seriesLines(xs, series, { focus, ref, clip, min, max, selected })` and `seriesRows()` in `bluebonnet-marks.js` take the `{ key, label, color, values }` series the school pages keep.
- `scatterChart(rows, { focus, fill, focusFill, label, xAxis, yAxis })`, plus `scaleLog()` and `scaleSqrt()` (TanStack ships neither).
- `chart(el, def, { onPick })` answers a click, Enter or Space on a mark with its datum. Without a label, charts default to `aria-label="Chart"` instead of failing.
- Axis tick, end-label and tooltip formats may return numbers.
- Fort Worth, Tarrant (all three views) and Texas ISD use them: stacked columns by year, panel lines, many-district lines with click-to-follow, the recapture trend and the wealth/recapture scatter. The Tarrant Sankey stays hand-drawn.

## 1.2.21 · Leaflet maps, base-map points, stats, key–value lists · Dec 19, 2026

Tier 3 of `TASKS.md`.

- `leafletMap(L, el, { onBlankClick })`, `leafletOutlines(L, group, shapes)` and `leafletPoints(L, group, items, { latLng, radius, fill, selected, tip, onPick })` in `bluebonnet-tiles.js`: the Leaflet setup, district outlines and school markers the Fort Worth and Tarrant pages each wrote out. Colors may be tokens; `bluebonnet-tiles.js` now imports `bluebonnet-report.js`.
- `mapPanel().set(html, key)`: the summary, a new pick, or the same pick updated in place without lifting the sheet again.
- `pointLayer(layer, points, { id, mark, r, fill, className, title, label, labelLeft, group })` in `bluebonnet-map.js` for markers on the SVG base map. The temperature station maps and the ERCOT data-center pins use it.
- `statHTML()`/`stats(el, tiles)` and `kvHTML()`/`kvList(el, items, { onPick })` in `bluebonnet-report.js`. The ERCOT queue and temperature stat rows, the article template, and the hospitals grid and map side lists use them.
- The Fort Worth, Tarrant and Texas ISD pages read tokens with `cssVar`.

## 1.2.20 · Chart recipes, axes, tooltips, figure data, legend · Dec 19, 2026

Tier 2 of `TASKS.md`: the TanStack chart code pages wrote by hand, now in Bluebonnet.

- `lineChart(rows, { x, y, z, focus, labels, gaps, crosshair, xAxis, yAxis, tip, before, after })` and `barChart(rows, { x, y, z, horizontal, stack, offset, domain, fill, valueAxis, bandAxis, zero, tip })` in `bluebonnet-marks.js` return a whole definition with the theme, focus mode, end labels, band slots and stack borders set. Other options go to `defineChart`; axes may be functions of `{ width }`.
- Axis presets `valueAxis({ label, format, count, values, domain, nice })`, `yearAxis(from, to, { pad, values, step, width })`, `yearTicks()` and `monthPos("2024-03")`. Tooltip presets `tipText((d) => …)` and `tipRows((d, points) => ({ title, rows }))`, where a row is `[label, value, color]`, an object or a note string.
- `figureData(fig, rows, cols, { caption, name, csv })`: the folded data table and the PNG/CSV buttons, safe on every redraw (the table is replaced and stays open if it was). `figureTools()` now updates its buttons on a second call instead of adding more.
- `legend(el, colors)`, `quantile(values, p)` and `robustDomain(values, { clip, symmetric, step, min })` in `bluebonnet-charts.js`.
- New typings: `bluebonnet-charts.d.ts` and `bluebonnet-marks.d.ts`.
- ERCOT queue (all four charts), Texas hospitals (trend grid, small bars, district levies, detail tooltips, audit strip scale), Texas temperature (days and nights, stations, data tables, map and heat-strip scales), ERCOT renewables (annual share, legends, year ticks), the Fort Worth, Tarrant and Texas ISD scales, the explorer and article templates and the docs' stacked bars use them. Color-scale ends computed with `quantile` can move slightly where pages used a different percentile rounding.

## 1.2.19 · Chart mount, table, tips, choropleth · Dec 19, 2026

JavaScript the pages copied between each other, now in Bluebonnet (see `TASKS.md` for what's next).

- `chart(el, definition, { height, label, id })` in `bluebonnet-marks.js` mounts a TanStack chart and destroys the one already in the box, so redraws don't leave pointer listeners and tooltips behind. Height from `--bb-plot-h`, label from `data-label`. The ERCOT queue, ERCOT renewables, Texas hospitals and Texas temperature pages, the templates and `charts.js` use it; the explorer template no longer leaks a chart on every filter change.
- `table(el, { columns, sort, onRow, highlight, total, limit, more, … })` in `bluebonnet-report.js`: a `.bb-table` drawn from rows, with sortable heads (`sortHeaders`), clickable rows (`clickableRows`), `data-src` cells for `sourceCells`, `.bb-cellbar` columns, a total row and "Show all N". Nulls show a dash and sort last. `update(rows)` redraws and keeps the sort; `csv()` downloads. The Fort Worth, Tarrant and Texas ISD school pages, the hospitals table and the ERCOT queue table use it. Typed in `bluebonnet-report.d.ts`.
- `tipHTML({ title, value, rows, lines, note })` and `tipRow(label, value, { color, total })`: the inside of a `.bb-tip`. `cssVar(name)` reads a token's computed value.
- `choropleth(el, base, { value, scale, legend, tip, panel, selected, onSelect })` in `bluebonnet-map.js`: `basemap` + `fill` + `select` + `rampLegend` + `mapPanel` in one call, with a pick that clears when picked again. Takes `bins()`, `continuous()` or any `{ color, domain, gradient }`. The ERCOT queue, hospitals, temperature, Tarrant federal-share and Texas ISD maps use it. Typed in `bluebonnet-map.d.ts`.
- The three school pages' main scripts are ES modules now, importing `bluebonnet-report.js` directly instead of through `import()` promises.

## 1.2.18 · Sortable heads, map legend row · Dec 19, 2026

- `sortHeaders()` in `bluebonnet-report.js`: sortable column heads for redrawn tables. The schools pages and hospitals use it.
- `.bb-maplegend` (`__ramp`, `__key`, `__list`, `--points`) and `--bb-ramp-nodata` for the no-data swatch.
- Under 52rem, a `.bb-panel--scroll` map detail grows with its content instead of scrolling.
- `.bb-tilemap` popups: bold lead, paragraph spacing, 32px close button.
- `.bb-dot--diamond`.

## 1.2.17 · Labels, IDs, icons, field groups · Dec 19, 2026

- `.bb-label`, `.bb-id`, `.bb-icon` and `.bb-control__group` (`--fill`).
- `[hidden]` always hides, in the base layer; the per-part `[hidden]` rules are gone.

## 1.2.16 · Player script · Dec 19, 2026

- `player(el, { scenes, render })` in `bluebonnet-report.js` runs a `.bb-player`: the clock, play/pause/replay, prev/next, time, scrub and ticks, chapters, the caption (text, HTML or timed cues), Space/K and arrow keys, speed, mute and captions buttons, and narration clips (one per scene or one for the whole timeline) that drive the clock and fall back to it when the server can't seek. Reduced motion turns off autoplay. Types in `bluebonnet-report.d.ts`. From the topology, ZIP radius and ERCOT duck-curve explainers, which now use it.
- `.bb-btn > svg[hidden]` hides any button icon swapped with the hidden attribute, not only in icon buttons.

## 1.2.15 · Plot and map heights, player options · Dec 19, 2026

- `--bb-plot-h` / `--bb-plot-h-sm` on `.bb-chart__plot`.
- `--bb-tilemap-h` / `-md` / `-sm` on `.bb-tilemap`, and `.bb-tilemap--framed`.
- Player: the stage takes an SVG as well as a canvas, `--bb-player-min-h` (a floor for phones), `--bb-player-stage-bg`, and a `.bb-player__title` in the caption (from the ERCOT duck-curve page).

## 1.2.14 · Tables of figures, dots, SVG charts · Dec 19, 2026

- `.bb-dot` (`--square`, `--sm`, `--bb-dot-size`): a colored dot before a label; `.bb-dots` groups several into one key.
- `.bb-table--nums` (with `.bb-txt`), `.bb-table--wraphead` (`--bb-th-min`) and `.bb-tablebar`.
- `.bb-chart__svg`, `.bb-axis`, `.bb-grid` for hand-drawn SVG charts.
- `.bb-control--grow`, `.bb-field__control--inline` (`--bb-field-w`).
- `.bb-combobox--wide`; `combobox()` takes `clearable: false`.

## 1.2.13 · Small utilities · Dec 19, 2026

- `.bb-muted` (muted ink) and `.bb-hide-sm` (left out under 600px).
- `.bb-stage__tools--start`: a second set of stage tools in the top-left corner; `.bb-stage__tools[hidden]` hides.
- `onThemeChange(fn)` is now in `bluebonnet-report.js` too (`bluebonnet-tiles.js` keeps its own copy so it can be inlined).

## 1.2.12 · Heat tables, sources, stage · Dec 19, 2026

- `.bb-table--heat`: cells shaded by `--bb-heat` (0–1) in `--bb-heat-color`, `.is-inv` for light text.
- `sourceCells(lookup)` and `.bb-src`: numbers that show their source on hover or focus and open a dialog with the links on click or Enter (from the Texas public hospitals page).
- `.bb-stage` with `__tools`, `__hint`, `__loading`, `__fill`, `__label` and `--grab`: a ruled box for a 3D view or tile map.
- `.bb-sharebar` (`__labels`, `--thin`): one bar split into its parts.
- `.bb-bars-scroll`: a wrapper that scrolls a long bar list under its sticky axis, keeping its place across redraws.
- `.bb-badge--sm`: a small tag inside a table cell or bar label.
- `.bb-halo`: a halo around SVG text; `.bb-panel` sets `--bb-halo` to the raised surface.

## 1.2.11 · Small parts from the punch list · Dec 19, 2026

- `.is-total` rows in a `.bb-table`: a bold total kept in the body; in `.bb-table--rows` it has no pointer and `clickableRows()` skips it.
- `clickableRows()` puts focus back on the picked row (same first `data-*` value) when the pick re-renders the table.
- `.bb-table--nowrap`: body cells on one line, heads still wrap.
- `--bb-table-max-h` on `.bb-table-wrap--scroll` (or a parent) sets the scroll box's height. Page overrides of `max-height` no longer beat the print rule.
- `.bb-pos`: a rise, the pair of `.bb-neg`.
- `.bb-legend__swatch.is-faded`: a series switched off or drawn faint.
- `.bb-controls__row--end`: a field and its button lined up on the field.
- `mapPanel(el, { desktopClose: true })`: the close button shows beside a pick on wide screens too.

## 1.2.10 · Keyboard rows, compact head · Dec 19, 2026

- `.bb-head--compact`: a smaller page head (24–36px title up to 48ch, body-size dek, tighter spacing) for tools, maps, explorers and long titles. The brief template uses it, and replaces the title overrides several pages carried.
- Fix: compact tables (`.bb-table--compact`, `[data-density="compact"]`) keep their first and last columns flush with the table edges, like full-size tables.
- Fix: in a sticky `.bb-table--rows`, the focus ring shows on the sticky first cell too.
- `data-bb-theme-default="dark"` (or `"light"`) on the theme switch, read by `bluebonnet-theme.js` and `themeToggle()` (also its `fallback` option): the theme before the reader picks one, without saving it.
- `clickableRows(root)` in `bluebonnet-report.js`: rows of every `.bb-table--rows` get a tab stop, and Enter or Space clicks them, including rows rendered later.

## 1.2.9 · Shared parts from the demos · Dec 19, 2026
From a scan of the CSS that pages using Bluebonnet still carry on their own.

- `.bb-table--rows`: rows that open a detail or move a map get a pointer and a focus ring; `.is-gap` rows in any `.bb-table`. Replaces page rules on eight demos.
- Dumbbell rows in `.bb-bars--stacked`: `.bb-bars__from`, `.bb-bars__to`, `.bb-bars__link` on `--from`/`--to`, and `.bb-bars__na`, with `.bb-legend__swatch--ring`. From the Tarrant County and Texas schools pages.
- `.bb-player` (`__stage`, `__start`, `__disc`, `__controls`, `__time`, `__scrub`, `__ticks`, `__caption`, `__kicker`, `__line`, `__chapters`, `__n`): the frame for a narrated canvas explainer. From the topology and ZIP radius explainers.
- `.bb-btn--icon` (square icon-only button) and `.bb-badge--winecup`.
- `floatingTip()`: measures the tip before placing it, so near the right edge it keeps its full width, and `showFor()` flips above the element instead of over it. `show()` takes an optional `yAbove`.

## 1.2.8 · Explorer parts · Dec 19, 2026

- `.bb-split--main` (3:2 main and side columns) and `.bb-stack` (a column of panels).
- `.bb-section` with `__dek`: a heading over a group of panels.
- `.bb-head__tools`: the theme switch or a share button at the top right of a page head.
- `.bb-subline` (muted second line in a cell or row) and `.bb-neg` (negative amounts).
- `.bb-sankey` (`__flow`, `__link`, `__label`, `__value`, `__total`, `.is-dim`): styles for a Sankey the page draws.
- Heat strip: `--bb-heatstrip-label` and the new `--bb-heatstrip-label-sm` can be set on a parent; `.bb-heatstrip__foot` lines a legend up with the cells.
- `.bb-panel` headings (`h2` or `h3`) share one spacing, and `.bb-legend__swatch` fills from `--bb-swatch`.
- `.bb-panel` (`__dek`, `--compact`, `--scroll`): a boxed section for explorers, where a chart and its controls work as one tool. Reports keep unboxed figures.
- `.bb-bars--stacked`: stacked ranking bars with an axis (`.bb-bars__axis`, `.bb-bars__ticks`), gridlines in a `.bb-bars__track`, parts as `<i>` in `.bb-bars__bar`, and `.is-total`, `.is-focus`, `.is-over`, `.is-gap` rows. Labels can be buttons; `.bb-bars__rank` holds a rank. `--bb-bars-value` fixes the value column so bars share a scale (the plain `.bb-bars` gains it too).
- `.bb-chips` / `.bb-chip` (`--scroll`, `--pill`, `__dot`): separate toggle buttons for long runs of choices.
- `.bb-alert--plain` with `--paintbrush` and `--neutral`: a tinted note without an icon.
- `.bb-kv` (`--ruled`, `--interactive`, `__title`): label and value rows.
- `.bb-container`, `.bb-split`, `.bb-empty`.
- `themeToggle()` in `bluebonnet-report.js`, and `bluebonnet-theme.js`, a plain script that draws the switch and applies the saved theme before the first paint.

## 1.2.7 · Schools additions · Dec 19, 2026

- `.bb-tip__kv` rows (label left, value right, optional `.bb-tip__swatch`) and `--total`, for tips that list several values.
- `.bb-controls--sticky`: controls that stay at the top of the viewport while the charts scroll; static under 640px.

## 1.2.6 · Fixes · Dec 19, 2026
Fixes in `dist/1.2/`, from an audit of the CSS that pages carry on their own.

- **`space-5` (20px)** added to the spacing scale. `.bb-mapgrid__side` and three pages already used it, so their gaps were falling back to zero.
- **`.bb-seg` wraps** onto more rows when it doesn't fit, as on phones. The separators are now hairlines on each item's left and top edges, so wrapped rows keep a full grid. Items stretch to fill each row.
- **Margin notes** anchor to their own paragraph at any depth inside `.bb-report`, not only to its direct children. Text a script fills into a wrapper no longer needs a page rule.
- **Sticky table headers** no longer leave a sliver above them where scrolled rows show through, and the rule under the header now stays with it. `.bb-table--sticky` uses separate borders (spacing 0) instead of collapsed ones.
- **Base layer:** `box-sizing: border-box` on every element, and transitions and animations finish at once when the reader asks for reduced motion. Elements with padding and a set width or height are now that size in total; on the specimen page, the flower swatches and code blocks were adjusted to keep their size.

## 1.2.5 · Chart helpers · Dec 19, 2026
Added inside `dist/1.2/`; nothing that was there changes.

- **`zeroLine()`**, **`gapLine()`** and **`slots()`** in `bluebonnet-marks.js`: a solid baseline at zero, a line that breaks at missing values with a dashed bridge, and a band scale that keeps empty categories in place. From the Texas Public Hospitals charts.
- **`fmt.tick()`** in `bluebonnet-report.js`: compact axis ticks with trailing zeros dropped ($1.2B, $500M). Typed in `bluebonnet-report.d.ts`.
- **`capAbove()`**, **`offScale()`** and **`noteBadges()`** in `bluebonnet-marks.js`, with **`chartNotes()`** in `bluebonnet-report.js` and **`.bb-chartnotes`** in `bluebonnet.css`: a capped y axis for one extreme value, a marker and label for what runs past it, and numbered badges keyed to a list of notes under the chart. From the Texas Grid Transition price chart.
- The specimen's annotation section shows every helper above.

## 1.2.4 · Area colors · Dec 19, 2026
Added to `tokens.json` and the files built from it in `dist/1.2/`; slots 1–12 don't change.

- **`chart-13` to `chart-16`**: Comal teal, Mexican hat red-brown, spiderwort indigo and cenizo green, for maps of up to 16 areas. Picked by a search for the colors farthest from the first twelve in both themes, then ordered so 12 to 16 pass the series neighbor checks. Each is 3:1 or better on light `surface`. Use them with an assignment that keeps touching areas apart (README, Color).
- **`maps/area_colors.py`** (new): finds which areas of a map touch, checks an assignment of series colors against the neighbor checks and searches for one. Reads GeoJSON or a map module such as `tarrant.js`.
- **Chart text.** TanStack charts (`svg.ts-chart`) get `--font-ui` and tabular figures from the base layer, so a chart outside a `.bb-chart` figure no longer inherits the serif body.
- **README: moving a page from 1.1 to 1.2.** `--font-body` changed from sans to serif, so controls written with `var(--font-body)` or `font: inherit` turn serif after the move; the section lists what to change and how to find it.

## 1.2.3 · Report and map additions · Dec 18, 2026
Added inside `dist/1.2/`; nothing that was there changes.

- **`heatStrip()`** in `bluebonnet-report.js`: rows of colored cells, one per year, on a shared axis, with a tip per cell and row labels that pick a row. `.bb-heatstrip` in `bluebonnet.css`.
- **Play.** `yearRange({ play: true })` adds a play button that slides the range to the last year; the api gains `play()`, `stop()` and `playing`. `.bb-range--play`.
- **`markerLegend()`** in `bluebonnet-map.js`: color dots and nested size circles with leaders, drawn like the map's markers. `.bb-markerlegend`.
- **Specimen page.** A heat strip, a playable year range and marker legends.

## 1.2.2 · Maps add-on · Dec 18, 2026
Added inside `dist/1.2/`; `bluebonnet.css` gains the new classes and nothing that was there changes, except that `.bb-tip` paragraphs lose their margins.

- **Texas base map**, `maps/texas.js`: 254 counties with names and label points, the state outline, Interstates and U.S. highways, and 27 cities in three label tiers, in Albers equal-area page pixels with the projection constants. Built by `maps/build_texas.py` from US Census (us-atlas) and Natural Earth files; `docker compose run --rm build` in `maps/`.
- **`bluebonnet-map.js`** (new): `basemap()` draws the map with hover outline, floating tip, pick and selection, and `under`/`over` layers for your marks; `pin()` keeps a mark's screen size; `project()` places a longitude and latitude. `bins()` (cut points, quantiles or equal steps, sequential or diverging), `continuous()` (theme-following `color-mix()` colors) and `rampLegend()`. `mapPanel()` turns the side panel's detail into a bottom sheet on phones. Typed in `bluebonnet-map.d.ts`.
- **CSS.** `.bb-map` layers on the `map-*` tokens with non-scaling lines and labels, `.bb-ramp` legends labeled at the breaks with a no-data swatch, and `.bb-mapgrid` with `__side`, `__title`, `__detail` and the sheet.
- **Specimen page.** The schematic map is now Texas, with a stepped and a continuous measure, the side panel and code, plus Tarrant County and a MapLibre street map.
- **Water.** `texas.js` adds `water` (the Gulf, lakes and the main rivers, from Natural Earth) and `basemap()` draws it in `map-water`, the Gulf fading out at the frame; `water: false` turns it off.
- **Tarrant County base map**, `maps/tarrant.js`: 21 school districts clipped to the county, keyed by Census GEOID (= NCES LEAID) with the share inside the county, TIGER highways, lakes, the Trinity and city labels. Built by `maps/build_tarrant.py`. `basemap()` reads `areas` as well as `counties`.
- **`bluebonnet-tiles.js`** (new): `maplibreStyle()` recolors OpenFreeMap's vector tiles with the `map-*` tokens, `followTheme()` repaints them on a theme change, `leafletTiles()` picks Esri gray canvas tiles by theme with labels above your layers, `tileColors()` and `onThemeChange()`. `.bb-tilemap` styles MapLibre and Leaflet controls, popups, tooltips, scale and attribution. Typed in `bluebonnet-tiles.d.ts`.

## 1.2.1 · Code add-on · Dec 18, 2026
Added inside `dist/1.2/`; nothing that was there changes.

- **Code colors.** Six tokens, `code-keyword`, `code-string`, `code-number`, `code-comment`, `code-function` and `code-type`, taken from the danwatt.org WordPress theme. Each is at least 4.5:1 on `surface`, `surface-raised`, `surface-sunken`, `bluebonnet-soft`, `success-soft` and `danger-soft` in both themes.
- **`bluebonnet-code.css`** (new): the `.bb-code` block (bar with language, file and copy, line numbers, highlighted, added and deleted lines, callouts and notes, shell prompts, "Listing N" in reports), `.tk-*` classes for hand-tagged code, and highlight.js scopes mapped to the tokens.
- **`bluebonnet-code.js`** (new): `highlightBlocks`, `highlight`, `splitLines` and `copyButtons`, for highlight.js output with one element per line.
- **Themes for other tools**, written by `build.py` from the same mapping (`code_themes.py`): highlight.js `bluebonnet-light.css` and `bluebonnet-dark.css`, and IntelliJ color schemes plus a theme plugin on Islands Light and Islands Dark, in `themes/`.
- **VS Code extension**, `themes/vscode/bluebonnet-theme.vsix`: Bluebonnet Light and Dark, with syntax, workbench and terminal colors from the same tokens.
- **iTerm2 presets**, `themes/iterm/Bluebonnet Dark.itermcolors` and `Bluebonnet Light.itermcolors`. Dark uses chart series for the normal ANSI colors and text tokens for the bright ones; light the other way round. The IntelliJ consoles now use the same sixteen (plugin 1.2.2).
- **Syntax highlighting page** (`syntax.html`): every language in both themes side by side, your own code, the contrast table and the scope map.

## 1.2.0 · Reports and analysis · Dec 1, 2026
Bluebonnet is now built for data analysis, reporting and commentary. 1.2 lives in `dist/1.2/`; `dist/bluebonnet.css` and the other top-level `dist/` files stay at 1.1 for pages that link them, and `dist/1.1/` is a pinnable copy.

- **New look.** Source Serif 4 for everything you read (headlines, body, notes) and IBM Plex Sans Condensed for everything you operate or compare (controls, tables, chart labels, figures), replacing Bricolage Grotesque and Public Sans. A cool near-white ground, a slate dark theme with warm chalk text, and corners of 2 to 4px.
- **Rules, not cards.** Tables open with a heavy ink rule and close with a thin one; header rows lose their fill. `.bb-stat` is a figure under a rule instead of a boxed tile, and `.bb-stats` is a ruled strip with hairlines between columns. Charts are figures with no box.
- **Report layout.** `.bb-report` sets a 40rem reading column with `.bb-wide` and `.bb-full` breakouts, numbers figures and tables ("Fig. 1", "Table 1"), and with `--numbered` numbers sections. `.bb-margin` puts notes in the margin on wide screens.
- **Report header.** `.bb-head` with kicker (small caps, a paintbrush rule above), headline, dek, `.bb-byline` and a closing double rule. `.bb-stamp` for "data as of".
- **Commentary.** `.bb-takeaway`, `.bb-caveat`, `.bb-update` (and `--correction`), `.bb-pullquote`, `.bb-est` for estimates and `.bb-badge--prelim`.
- **Sources.** `.bb-fn` footnote markers, `.bb-cite` for a number linked to its source, `.bb-sources`, `.bb-methods` and `.bb-download`.
- **Tables.** Units under headers (`.bb-unit`), `tfoot` totals, `.is-highlight` rows, `--sticky` header and first column in `.bb-table-wrap--scroll`, `--cards` rows on phones, `.bb-cellbar` bars in cells and `data-heat` cells on the sequential ramp.
- **Charts.** `.bb-bars` labeled bars in plain HTML, `.bb-multiples` small multiples, `.bb-spark` sparklines, legend swatches shaped like their marks (line, dash, dot, band, hatch, reference).
- **The story color.** New tokens `chart-focus` (paintbrush), `chart-context`, `chart-band` and `chart-annotation`, and `focus()` in `bluebonnet-charts.js`.
- **`bluebonnet-marks.js`** (new): `refLine`, `span`, `callout`, `endLabels`, `uncertainty` and `hatch` annotations, drawn as decorative marks so they never take a tooltip; `slopeChart` and `dumbbellChart` recipes; `figureTools` and `figurePNG` for a PNG with title and source, and CSV.
- **`bluebonnet-report.js`** (new): `fmt` number formats with true minus signs, `sparkline`, `bars`, `dataTable`, `downloadCSV`, `urlState` for shareable views, `copyLink`, `segmented`, `yearRange`, `combobox`, `footnotes` and `printReady`, typed in `bluebonnet-report.d.ts`.
- **Controls.** `.bb-controls` toolbar, `--grid` for dense filter panels with `__row` and `__more`, `.bb-seg` segmented control, `.bb-slider`, `.bb-range` year range, `.bb-search` and `.bb-combobox`, a search field with its own suggestion list. `.bb-notice` for one-line notes about the current view.
- **Selected-row details and tips.** `dl.bb-facts` for labeled values, `.bb-tip` and `floatingTip()` for hand-drawn SVG charts, `tr.is-prelim` hatched rows, and legend swatches for marker shapes (`--square`, `--diamond`, `--hollow`).
- **Print.** Reports print in the light palette whatever the screen theme, without controls, with figures kept whole and source URLs printed.
- **React.** `StatStrip`, `Sparkline`, `ReportHeader`, `Takeaway`, `Caveat`, `Update`, `Methods`, `Sources`, `Cite`, `Segmented` and `Bars`; `Stat` takes `compare`, `meter`, `spark` and `focus`.
- **Templates.** An analysis article, a data explorer, a one-page brief and a social card replace the trail dashboard.
- **Specimen page.** Opens with the sample report and a version table, then report parts and annotations, each with code.
- Type styles `text-dek`, `text-kicker`, `text-quote`, `text-ui`, `text-data`, `text-input`, `text-control`, `text-caption` and `text-figure`; tokens `space-10`, `space-16`, `measure-text`, `measure-wide` and `gutter`.
- **Tokens all the way down.** Every type style is also a `font` shorthand variable (`font: var(--text-label)`, with `--text-label-tracking` where it has tracking), and the stylesheet uses them instead of pixel sizes. New `rule-hair`, `rule-thin`, `rule-heavy`, `rule-double`, `border-control`, `focus-ring` and `focus-offset` tokens, and control heights `control-h`, `control-h-md` and `control-h-sm`. Compact density now redefines those variables instead of overriding each component. Hardcoded pixel values in the stylesheet fell from 424 to 198, most of what's left being 1–4px geometry.

## 1.1 · Nov 27, 2026
- Added `Select`, `Dialog`, `Tooltip`, `Popover`, `Pagination`, `Navbar`, `Breadcrumbs`, `SideNav`, `Toast` and `Toaster`, `Stat`, `Legend`, `Skeleton` and `Spinner`. Each has a plain HTML version.
- `Table` columns take `sortable`, with controlled or uncontrolled sorting and `aria-sort` on the header. `Table` also takes `compact`.
- `Button` takes `loading`. Buttons with `aria-pressed="true"` get a selected style.
- `data-density="compact"` on `<html>` or any container tightens buttons, fields, tabs, tables and tiles.
- Five `map-*` tokens for the base map: land, water, road, boundary and label.
- `.is-hover` and `.is-focus` force those states on every control, for specimens and visual tests.
- The specimen page gained a states matrix, a contrast checker, do and don't pairs, a map specimen, three template pages with phone, tablet and desktop previews, copy buttons on swatches, and code under every component.
- Light `paintbrush` darkened from `#c93f24` to `#bb3a20` so paintbrush text on `paintbrush-soft` reaches 4.5:1 (it was 4.14:1, found by the new contrast checker). Dark theme is unchanged.
- `build.py` also writes `dist/tailwind.preset.js` and `dist/tokens.figma.json`.

## 1.0
- Tokens for color, type, space, radii and shadow, in light and dark.
- Classless base layer and seven components: `Button`, `Field`, `Choice`, `Badge`, `Alert`, `Tabs`, `Table`.
- Chart colors for TanStack Charts: eight series, four opt-in, a sequential ramp and a diverging ramp.

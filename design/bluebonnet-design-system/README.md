# Bluebonnet design system

A design system for data analysis, reporting and commentary, in the colors of a Texas roadside in April: bluebonnet blue for everything that matters, with Indian paintbrush, firewheel gold and winecup used sparingly, the way they grow scattered through a field of blue. Paintbrush also marks the one thing a chart is about.

Version 1.2 reads like a printed report: serif text, ruled tables and figures, margin notes, numbered figures, sources at the end. It also has the parts an analysis needs: annotated charts, numbers with their comparisons, estimates marked as estimates, and views you can share by link.

Bluebonnet follows the Pico CSS approach. A classless base layer makes plain semantic HTML (`h1`–`h3`, `p`, `a`, `code`, `pre`, `hr`, `small`) look right with no classes, and a short set of `bb-` components covers controls. Every base rule sits inside `:where()`, so it has zero specificity and any class you write wins.

- **Docs and specimens:** [index.html](index.html), the overview, links to a page per area: [foundations](foundations.html), [components](components.html), [report parts](report.html), [tables and bars](tables.html), [controls](controls.html), [charts](charts.html), [maps](maps.html), [explainers and 3D](explainers.html), [templates](templates.html), [code](syntax.html) and the [changelog](changelog.html). Every exported function and `bb-` class has a live demo on one of them.
- **Claude design system:** [Bluebonnet on claude.ai](https://claude.ai/artifact/ErAUuMP6rR6fDjwrewPu7m) (private until shared). Point Claude at it when you want a page built in this style.

## Versions

Each version has its own folder under `dist/`, so a page never changes under you. Link the folder you built against.

| Folder | Version | Notes |
| --- | --- | --- |
| `dist/1.2/` | 1.2 | Reports and analysis. The current version. |
| `dist/1.1/` | 1.1 | Interface components on Public Sans and Bricolage Grotesque. |
| `dist/*.css`, `dist/*.js` | 1.1 | Frozen for pages that already link them. 1.1 only added to 1.0, so 1.0 pages work too. Move them to a numbered folder when you're ready; don't rebuild these files. |

`python3 build.py` writes into `dist/<version>/`, with the version taken from `tokens.json`. The JavaScript in each folder is hand-maintained there. To change an older version, edit its files in place; its source is in git history.

### Moving a page from 1.1 to 1.2

Change the stylesheet link, then check the type. **`--font-body` was a sans in 1.1 and is the serif in 1.2.** The base layer already puts buttons, fields, selects and tables in `--font-ui`, but only at zero specificity, so any rule of the page's own wins:

- `font: … var(--font-body)` or `var(--font-display)` on a control, label, figure, legend or tooltip: change it to `var(--font-ui)`.
- `font: inherit` on buttons, selects or inputs: they now inherit the serif body. Add `font-family: var(--font-ui)` after it.
- A page that set its own sans on `body` and dropped it for Bluebonnet's: tiles, legends, side panels and tips that inherited it are serif now. Give their containers `font-family: var(--font-ui)`.
- Chart libraries that read the font from CSS (`getComputedStyle`, `css("--font-body")`) need `--font-ui`.

Keep the serif for what you read: headings, intro, subtitles, callouts, notes in sentences, sources. To find the candidates:

```sh
grep -nE 'font-(body|display)|font: inherit' page.html page.js
```

In the browser, list what is still serif: `[...document.querySelectorAll('button, select, input, label, td, th, svg text')].filter(e => /Serif/.test(getComputedStyle(e).fontFamily))`.

## Use it

Plain HTML: link one stylesheet. It includes the tokens, the classless base layer and the `bb-` component classes, and loads the fonts from Google Fonts.

```html
<link rel="stylesheet" href="dist/1.2/bluebonnet.css">

<button class="bb-btn bb-btn--primary">Save report</button>
<span class="bb-badge bb-badge--success"><span class="bb-badge__dot"></span>Peak bloom</span>
```

The theme follows the OS. Set `data-theme="light"` or `data-theme="dark"` on `<html>` to force one.

React 18: load React, then `dist/1.2/bluebonnet.js`, which assigns `window.Bluebonnet`.

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js"></script>
<script src="dist/1.2/bluebonnet.js"></script>
<script>
  const { Button, Alert } = window.Bluebonnet;
</script>
```

Only need the variables (for Tailwind, another component library, or native apps)? Use `dist/1.2/bluebonnet-tokens.css`, or read `tokens.json` directly.

Reports and charts: two ES modules sit beside the stylesheet. `bluebonnet-report.js` has no dependencies (number formats, sparklines, HTML bars, data tables, CSV, URL state, controls, a combobox, footnotes, print). `bluebonnet-marks.js` adds annotations and chart recipes to TanStack Charts and needs an import map; copy the one in `templates/article.html`.

```js
import { fmt, sparkline, urlState, footnotes } from "./dist/1.2/bluebonnet-report.js";
import { refLine, span, callout, endLabels, figureTools } from "./dist/1.2/bluebonnet-marks.js";
import { theme, focus } from "./dist/1.2/bluebonnet-charts.js";
```

## Files

| Path | What |
| --- | --- |
| `tokens.json` | Source of truth for the current version: colors per theme, type styles, spacing, radii, layout widths, shadows, each with a usage note. |
| `src/components.css` | Classless base layer and `bb-` component styles. Edit this, not `dist/`. |
| `dist/1.2/bluebonnet.css` | Built: tokens + `src/components.css`. |
| `dist/1.2/bluebonnet-tokens.css` | Built: custom properties and `text-*` classes only. |
| `dist/1.2/bluebonnet.js`, `bluebonnet.d.ts` | React components and their prop types: the 1.1 set plus `StatStrip`, `Sparkline`, `ReportHeader`, `Takeaway`, `Caveat`, `Update`, `Methods`, `Sources`, `Cite`, `Segmented` and `Bars`. |
| `dist/1.2/bluebonnet-charts.js` | Chart colors for TanStack Charts: `palette`, `extendedPalette`, `theme`, `categorical()`, `focus()`, `story`, `dash`, `sequential`, `diverging`. |
| `dist/1.2/bluebonnet-marks.js` | Annotations and recipes for TanStack Charts: `refLine`, `span`, `callout`, `endLabels`, `zeroLine`, `gapLine`, `slots`, `capAbove`, `offScale`, `noteBadges`, `uncertainty`, `hatch`, `slopeChart`, `dumbbellChart`, `figureTools`, `figurePNG`. |
| `dist/1.2/bluebonnet-report.js` | No dependencies: `fmt`, `sparkline`, `bars`, `dataTable`, `sortHeaders`, `toCSV`, `downloadCSV`, `urlState`, `copyLink`, `segmented`, `yearRange` (with `play`), `combobox`, `heatStrip`, `floatingTip`, `footnotes`, `printReady`, `player`. Types in `bluebonnet-report.d.ts`. |
| `dist/1.2/bluebonnet-map.js` | Maps, no chart library: `basemap`, `project`, `pin`, `bins`, `continuous`, `rampLegend`, `markerLegend`, `mapPanel`. Types in `bluebonnet-map.d.ts`. |
| `dist/1.2/maps/texas.js` | The Texas base map: 254 counties, the state outline, Interstates, U.S. highways, the Gulf, lakes, rivers and cities, in page pixels. Built by `maps/build_texas.py`. |
| `dist/1.2/maps/tarrant.js` | Tarrant County: 21 school districts (Census GEOID), highways, lakes, the Trinity and cities. Built by `maps/build_tarrant.py`. |
| `dist/1.2/bluebonnet-tiles.js` | Street maps: `maplibreStyle` and `followTheme` (OpenFreeMap tiles in the `map-*` tokens), `leafletTiles` (gray raster tiles by theme), `tileColors`. Types in `bluebonnet-tiles.d.ts`. |
| `maps/` | Scripts that build the base maps from US Census and Natural Earth files: `docker compose run --rm build` in that folder. See [maps/README.md](maps/README.md). |
| `dist/1.2/tailwind.preset.js`, `tokens.figma.json` | Tailwind preset whose values are `var()` references, and the Tokens Studio (Figma) export. |
| `dist/1.1/`, `dist/*` | Version 1.1, frozen. |
| `templates/` | An analysis article, a data explorer, a one-page brief, a social card, a form and empty states, all on 1.2, with invented data in `sample-data.js`. |
| `index.html` and the other top-level `.html` pages | The 1.2 docs: one page per area (overview, foundations, components, report parts, tables, controls, charts, maps, explainers, templates, code, changelog). Each specimen is live markup with its code underneath. |
| `docs/` | Shared by the docs pages only: `nav.js` (header and page list, drawn while the page parses), `site.js` (theme and density switches, the code under each specimen, the on-this-page list), `tokens.js` (swatches, type, spacing and map tokens from `tokens.json`), `site.css` (page layout). |
| `showcase.js`, `charts.js` | Live React specimens for `components.html` and `foundations.html`; the TanStack chart specimens for `charts.html`. |
| `components/README.md` | Usage guidelines for each component. |
| `src/code.css`, `code_themes.py` | Code blocks and the syntax color mapping. `build.py` turns them into `dist/1.2/bluebonnet-code.css`, `themes/highlightjs/` and `themes/intellij/`. |
| `dist/1.2/bluebonnet-code.css`, `bluebonnet-code.js` | Code block add-on: `.bb-code`, `.tk-*` spans and highlight.js colors on the `code-*` tokens; a module that highlights blocks line by line and wires copy buttons. |
| `themes/` | The code colors for other tools: highlight.js theme files, IntelliJ schemes and plugin, a VS Code extension and iTerm2 presets. See [themes/README.md](themes/README.md). |
| `syntax.html` | The syntax highlighting specimen. |
| `build.py` | Rebuilds `dist/<version>/*.css`, the palettes, the Tailwind preset and the Figma tokens from `tokens.json` and `src/`. |
| `palettes.py`, `dist/1.2/palettes/` | Other palettes: `palettes.py` derives each palette's chart series, ramps and map lines and checks contrast and colorblind neighbors; `build.py` writes `palettes/<id>.css` and `palettes/all.css`. See [Palettes](#palettes). |
| `palettes.html` | The palettes specimen: every palette in light and dark, with its checks. |

After changing `tokens.json` or `src/components.css`, run `python3 build.py`. Keep the Claude design system in step by sending the same `tokens.json`, `components.css` (as `bundle.css`) and `dist/1.2/bluebonnet.js` (as `bundle.js`).

## Content fundamentals

- Write in plain, friendly English, the way a knowledgeable neighbor would explain it. Address the reader as "you"; the product says "we" only when a person on the team is speaking.
- Sentence case for everything: headings, buttons, tabs, labels. "Save report", not "Save Report".
- Lead with the fact, then the detail: "Peak bloom is about 10 days out." Then where the reports came from.
- Use real units and formats: "38.2 mi", "Mar 30, 2026", "2.5 acres". Numbers are digits, never spelled out in data. Negative numbers take a true minus sign (−), changes take a plus sign, percentage-point changes say "pp". `fmt` in `bluebonnet-report.js` does all of this.
- Every number comes with what it's compared to: "10 days before the Apr 6 average", not just "Mar 27". A number without a comparison is a fact, not a finding.
- Headlines and chart titles state the finding ("Peak bloom came 10 days early"), not the topic ("Peak bloom timing"). The dek and chart note carry the measure and the units.
- Say what the data can't show, in a `.bb-caveat`, near the finding it limits. Mark estimates and preliminary figures where they appear, not only in the methods.
- Corrections and updates go at the top with a date, in `.bb-update`. Say what changed and whether any finding changed.
- Errors say what happened and how to fix it, with no apology: "The photo is larger than 20 MB. Choose a smaller file and try again."
- No emoji in UI copy. No "y'all", cowboy hats or lone stars as decoration; the Texas character comes from the colors and the content, not costume.

## Color

- Ground every page in `surface`, a cool near-white. Inputs, menus and dialogs sit on `surface-raised`; code and the chart shading use `surface-sunken` and `chart-band`. Panels on the page don't get their own fill: separate them with rules and space.
- Body text is `ink`. Secondary text is `ink-muted`. Both read at 6:1 or better on all three surfaces in both themes.
- `bluebonnet` is the brand and the only color for primary actions, links, the selected tab and the focus ring. Hover and pressed states use `bluebonnet-deep`. Text on a bluebonnet fill is `on-bluebonnet`.
- Keep the wildflower accents rare. On any one screen, `bluebonnet` should outweigh all other hues combined.
  - `paintbrush` (Indian paintbrush) is the one warm accent: a single highlighted action per screen (`Button variant="accent"`), a "featured" marker.
  - `firewheel` (the gold tip of the Indian blanket) is a fill only, with `on-firewheel` text. It is also the text-selection color.
  - `winecup` is, through `link-visited`, the color of visited links. A bluebonnet's white banner spot turns wine-red once a bee has visited it; links do the same.
- Status colors are separate from the flowers: `success`, `warning` and `danger`, each on its `-soft` ground. Never use `paintbrush` to mean an error. Status always carries an icon or a word as well as color.
- Borders: `line` for hairline dividers, `line-strong` for anything a person operates (inputs, checkboxes, secondary buttons). `line-strong` holds 3:1 against both surfaces.
- Dark theme is a night sky over the same field: grounds go to deep blue-black, and each flower lightens so it keeps 4.5:1 as text. Fills that lighten take dark `on-` text, which is why every fill has its own `on-` token.
- Charts have their own `chart-*` tokens; see [Charts](#charts). The flowers appear there in chart-safe steps, so don't paint data with the UI tokens.

## Palettes

Bluebonnet in other colors: same tokens, same components. Link the palette after `bluebonnet.css` and name it on `<html>`; Auto, Light and Dark keep working inside it.

```html
<html lang="en" data-palette="crude">
<link rel="stylesheet" href="…/dist/1.2/bluebonnet.css">
<link rel="stylesheet" href="…/dist/1.2/palettes/crude.css">
```

| Palette | `data-palette` | For |
| --- | --- | --- |
| Crude | `crude` | Oil amber on near-black, gas blue accent. From the oil and gas report (`data/us-oil-gas/`). |
| Grid | `grid` | Control-room slate, cyan and amber. Energy, utilities, live feeds. From ERCOT renewables. |
| Docket | `docket` | Courthouse slate-teal and brass on cream. Courts, budgets, public records. From the judicial roll-off page. |
| Newsprint | `newsprint` | Black ink, one spot red. Brand is the ink. From Texas Lege and election gas prices. |
| Blueprint | `blueprint` | Cyanotype blue with red pencil; drafting vellum in light. Explainers and diagrams. From the patent explainer. |
| Chisos | `chisos` | Big Bend dusk: terracotta, violet, Rio Grande teal. |
| Pecan | `pecan` | Hill Country ranch: pecan brown, denim, hay gold. History, agriculture, county pages. |
| Marfa | `marfa` | Night sky, dark-first: indigo and star gold. Maps and 3D. |
| Ballot | `ballot` | Graphite and bronze, so party colors are the only saturated hues. Series keep blues and reds out of the first eight. |
| Capitol | `capitol` | Capitol-granite red on limestone, statehouse navy accent, brass highlight. The legislature, agencies, budgets. From Texas Lege. |
| Homecoming | `homecoming` | Purple and gold with a mum-ribbon rose. School districts and campus report cards. From the Texas schools pages. |
| Piney Woods | `piney-woods` | Deep loblolly green (not sage), rust and creek blue on warm paper. Parks, trails, water, land use. |
| Marquee | `marquee` | Dark-first neon: hot pink, electric cyan, bulb yellow on a black stage. Music, events, games. |
| Harvest | `harvest` | Field-corn mustard on cream, sky blue accent, tassel gold. Olive-gold rather than Crude's orange or Pecan's brown. Agriculture, crops, rural counties. From Corn vs. solar. |
| Prairie | `prairie` | New-grass green, Indian blanket red-orange, sunflower gold, bluebonnet blue. Land, parks, conservation, county pages. |
| Big Sky | `big-sky` | Azure blue on a cool white, lemon highlights, deep gold accent, red second accent. Weather, travel, aviation, outdoor events. |
| Print | `print` | Black, white and grays for handouts. Series 1–4 are grays; past that, use patterns. |
| Bluebonnet | `bluebonnet` | The default. Only needed to bring a section of a themed page back to it. |

- **Role names.** The colors live in `brand`, `brand-deep`, `brand-soft`, `on-brand`, `accent`, `accent-soft`, `on-accent`, `highlight`, `on-highlight` and `accent-2`. The flower tokens (`bluebonnet`, `paintbrush`, `firewheel`, `winecup` and their `-deep`, `-soft` and `on-` forms) are aliases of those, so pages written before palettes keep working. Components use the roles; so should new code. Badges take `bb-badge--brand`, `--accent`, `--highlight` and `--accent-2` (the flower modifiers still work).
- **What a palette sets.** Hand-picked: the surfaces, lines, inks, the roles above and `map-land`/`map-water`. Derived by `palettes.py`: `chart-1` to `chart-16`, `chart-other`, the story colors, both ramps, map roads, boundaries and labels, and light-mode shadows tinted with the palette's ink. Also derived: the six `code-*` colors, keywords in the brand and the rest from the palette's accents or Bluebonnet's code colors, each fitted to 4.5:1 on every ground code sits on and kept apart from the others. Status colors (`success`, `warning`, `danger`) and party colors (`party-dem`, `party-rep`) stay Bluebonnet's in every palette, and every palette is checked against them.
- **Party colors.** `party-dem` and `party-rep` fill bars, map areas and dots; `party-dem-text` and `party-rep-text` are for numbers and names; `on-party` is text on a fill. Never stand in `chart-1` and `chart-2` for the parties: those follow the palette. Always add a letter or a word, as in `<span class="bb-badge bb-badge--rep">REP</span>` (add `--solid` for a filled letter in a dense table). Ballot leaves them the only saturated hues on the page.
- **Editor themes.** Every palette also builds into the highlight.js, IntelliJ, VS Code and iTerm2 themes in `themes/` (Bluebonnet Crude Light, Bluebonnet Crude Dark…); the IntelliJ plugin and VS Code extension hold them all. See [themes/README.md](themes/README.md).
- **Series colors.** `chart-1` is the palette's brand and `chart-2` its accent, moved into the lightness band charts use. The other fourteen come from the palette's highlight and `accent-2`, then Bluebonnet's sixteen series colors, minus any a colorblind reader would confuse with the first two, ordered by a search so every neighbor pair passes in both themes (OKLab ΔE ≥ 15, and ≥ 8 under protanopia and deuteranopia) with as few confusable pairs as possible among the first eight. No palette has more of those than Bluebonnet itself.
- **Nesting.** `data-palette` works on any element and the innermost one wins, so a page can show one section in another palette.
- **Charts that read colors once** (canvas, 3D, tile maps) repaint through `onThemeChange()`, which also fires when `data-palette` changes.
- **Adding one:** an entry in `palettes.list` in `tokens.json` with the hand-picked values, then `python3 palettes.py --fill` (derive), `python3 palettes.py` (check until every palette says ok) and `python3 build.py`. Add it to the picker list in `docs/nav.js`.

## Charts

### Series colors

Eight series colors in a fixed order, plus four more you opt into. Assign them in order, starting at `chart-1`, and never skip or cycle.

| Token | Flower | Light | Dark |
| --- | --- | --- | --- |
| `chart-1` | bluebonnet | `#3149a3` | `#5f80e0` |
| `chart-2` | paintbrush | `#bb3a20` | `#e36045` |
| `chart-3` | agave | `#0a938e` | `#079a94` |
| `chart-4` | firewheel | `#e2a520` | `#bf8909` |
| `chart-5` | winecup | `#8e2a6b` | `#b6508e` |
| `chart-6` | live oak | `#448335` | `#58994a` |
| `chart-7` | verbena | `#7750b1` | `#835cbe` |
| `chart-8` | primrose | `#dc7d94` | `#d2748b` |
| `chart-9` | mesquite (opt-in) | `#848f1e` | `#798205` |
| `chart-10` | blue sky (opt-in) | `#50a9d9` | `#439ccc` |
| `chart-11` | lantana (opt-in) | `#f28e42` | `#d67523` |
| `chart-12` | horsemint (opt-in) | `#a864a2` | `#9b5896` |
| `chart-13` | Comal (area maps) | `#19615b` | `#599d9a` |
| `chart-14` | Mexican hat (area maps) | `#7e3123` | `#ab594a` |
| `chart-15` | spiderwort (area maps) | `#564c91` | `#867dc8` |
| `chart-16` | cenizo (area maps) | `#5e7b5b` | `#7a9977` |
| `chart-other` | | `#8f95ad` | `#666c8a` |

- Light `chart-1`, `chart-2` and `chart-5` are the UI's `bluebonnet`, `paintbrush` and `winecup`. The other steps were picked so that every series sits in one lightness band and holds its color. That is why the dark steps are deeper than the dark UI flowers.
- The order is what keeps neighbors apart. Each adjacent pair stays distinct under protanopia and deuteranopia simulation (OKLab ΔE ≥ 11 in both themes, target 8) and for full color vision (ΔE ≥ 18, floor 15). For example, the old order (paintbrush next to winecup) fell below the floor in dark mode.
- **Eight by default, twelve when you opt in.** `chart-9` to `chart-12` were added after slot 8 without changing slots 1–8, and every neighbor pair from 8 through 12 passes the same checks in both themes. Each of them has a near-twin among the first eight, though: lantana reads like paintbrush or firewheel to colorblind readers, horsemint like winecup in dark mode, mesquite like live oak, blue sky like agave. Over all twelve, 11 of 66 pairs look alike in light mode and 18 of 66 in dark, against 4 of 28 and 8 of 28 for the first eight. So:
  - Use slots 9–12 only in stacked bars and areas, where each segment sits beside its neighbors in a fixed order, or in line charts with every line labeled directly. Never in scatterplots, maps or unlabeled lines.
  - Give every chart that uses them a tooltip and a data table.
  - Ask for them on purpose: `categorical(domain, { extended: true })`. Without it, `categorical()` throws past eight, and with it, past twelve.
  - Past twelve, fold the rest into Other (`chart-other`) or use small multiples.
- **Sixteen for area maps.** `chart-13` to `chart-16` let a map tell up to 16 named areas apart (school districts, councils), as outlines or light fills. They pass the neighbor checks as series 12 to 16, and all four are at least 3:1 on light `surface`. They don't fix the crowding, though: over all sixteen, 30 of 120 pairs look alike in light mode and 54 in dark. What makes them work is the assignment. Give touching areas colors that pass the neighbor checks (ΔE ≥ 15, and ≥ 8 under protanopia and deuteranopia, in both themes), name the area in every tip and table, and keep a key. `maps/area_colors.py` finds which areas touch (in a GeoJSON file or a map module such as `maps/tarrant.js`), checks an assignment and searches for one: `python3 maps/area_colors.py dist/1.2/maps/tarrant.js --search`. Not for scatterplots or points: any two of them can meet there.
- Scatterplots, maps and small multiples put any two colors side by side, not just neighbors. Only the first three slots stay distinct in every pairing, so cap those forms at three series plus Other.
- `chart-4` firewheel, `chart-8` primrose, `chart-10` blue sky and `chart-11` lantana are under 3:1 on light grounds. A chart that uses them needs direct labels or a data table.
- Color follows the entity, not its rank. If a filter removes Hill Country, Coastal Bend keeps its color; fix the domain with `categorical()`.
- Series colors are for identity only. A series that means good or bad (error rate, pass/fail) uses `success`, `warning` and `danger`, always with an icon or a word.
- Text never takes a series color. Values, labels and legends stay `ink` or `ink-muted`; the mark beside them carries the color.

### The story color

Most charts in a report are about one thing. Draw that series in `chart-focus` (paintbrush) and everything else in `chart-context` (a quiet gray-blue): `color: focus(domain, "Llano")`. Label the focus series directly and say in the title why it matters. Up to three focus series are allowed: the second and third take `chart-1` and `chart-3`. Use the full categorical palette only when every series matters equally.

### Annotations

Put the commentary on the chart. `bluebonnet-marks.js` draws annotations in their own tokens so they never read as data:

- `refLine(value, { label, at })`: a dashed `line-strong` rule for an average, a target or a threshold.
- `span(from, to, { y, label })`: a `chart-band` shading for a period (a drought, a policy, a forecast window), always labeled.
- `callout(datum, { x, y, text, labelX, labelY })`: a ring on one point and an italic note, with a leader line when the note sits away from it.
- `endLabels(rows, { x, y, z, focus })`: labels at the end of each line, nudged apart. Use them instead of a legend for four lines or fewer.
- `zeroLine()`: a solid `line-strong` baseline at zero for bars or lines that go negative (net income, battery charging). Put it first in `marks`.
- `gapLine(rows, { x, y, z, at })`: a line that breaks where a value is missing and bridges the break with a dashed `dash.projected` stretch, so a left-out year reads as a gap, not a straight run. `bridge: false` breaks with no dash.
- `capAbove(values)`, `offScale(rows, { x, y, cap, format })`: when one value (a storm, a news day) would flatten the rest, cap the y axis above the next-largest value, set `clip: true`, and mark what runs past the top with a triangle and its value.
- `noteBadges(notes, { x, y, plot })` with `chartNotes(ol, notes)` from `bluebonnet-report.js`: numbered badges on the chart keyed to a list under it (`.bb-chartnotes`), for spikes that need a sentence and a source. In a responsive chart, pass `plot: { height, margin, domain }` so badges sit just above their points and stay inside the plot.
- `uncertainty(rows, { x, low, high })`: a shaded range. Draw projected stretches with `strokeDasharray: dash.projected` and estimated bars with `hatch()`.

Annotation text is italic `chart-annotation` (ink-muted). Annotations are TanStack decorative marks, so they set the scales but never take a tooltip or focus. Give tooltips a `format` that reads as a sentence: "2005: Apr 3 (middle half Mar 28–Apr 10)".

`figureTools(figure, { rows, name })` adds PNG and CSV buttons. The PNG includes the figure number, title, note and source, so a chart pasted into a slide still says where it came from.

### Ramps

- `chart-seq-1` to `chart-seq-7` are a single bluebonnet hue for magnitude (counts, rates, heatmaps), from low to high. Step 6 is `bluebonnet`. In dark mode the ramp runs dark to light, so low values recede into the night ground.
- `chart-div-1` to `chart-div-7` run from paintbrush to a neutral gray at `chart-div-4` to bluebonnet, for values around a real center: change from normal, above or below a target. Put the bad or "less" side on paintbrush. Never use a hue at the midpoint.
- Bin ramps with a threshold scale and fixed cut points, so the same value gets the same color in every chart.

### Marks and layout

- Lines 2px. Bars and stacked segments get a 1px `surface-raised` stroke so neighbors separate, and 2px rounding on the value end only.
- Grid and axes stay quiet: TanStack draws them in `currentColor` at low opacity, so put the chart inside `.bb-chart` (which sets `color: var(--ink)`).
- With two or more series, show a legend. With four or fewer, also label the lines directly. One series needs no legend; the title names it.
- Write the title as the finding ("Peak bloom moves north through April"), with the measure and units in the note below it. Inside `.bb-report`, figures and tables are numbered for you ("Fig. 3", "Table 1"); refer to them by number in the text.
- A chart is a figure on the page, not a card: no border, no fill, the title hanging left. The exception is an explorer (a dashboard of linked controls and charts, not an article): there `.bb-panel` boxes each section so its controls, chart and notes read as one tool.
- Small multiples (`.bb-multiples`) share one scale; say so in the note. For labeled bars a phone can read, use `.bb-bars` in plain HTML instead of a chart.
- Every chart gets a tooltip and a data table (`<details>` under the plot), so no value depends on color alone.
- One y-axis per chart. Two measures with different units go in two charts.

### Maps

`bluebonnet-map.js` draws a Texas county map in plain SVG from `maps/texas.js`, with the base layer on the `map-*` tokens: county lines, the state outline, Interstates and U.S. highways with a casing, the Gulf, lakes and rivers, and city labels with a halo. Lines and labels keep their screen size, so a phone gets the same 13px labels and hairline counties as a desktop, and narrow maps (under 480px drawn) keep only the eight largest cities' names.

```html
<div class="bb-mapgrid">
  <div id="map"></div>
  <div class="bb-mapgrid__side"><div id="legend"></div><div id="detail"></div></div>
</div>
<script type="module">
import texas from "./dist/1.2/maps/texas.js";
import { basemap, bins, rampLegend, mapPanel, pin } from "./dist/1.2/bluebonnet-map.js";
import { fmt } from "./dist/1.2/bluebonnet-report.js";

const b = bins(Object.values(mw), { breaks: [100, 300, 600, 1200, 2500, 5000] });
const panel = mapPanel(document.getElementById("detail"), { onClose: () => pick(null) });
const map = basemap(document.getElementById("map"), texas, {
  labelledby: "map-title",
  tip: (fips) => `<p class="bb-tip__title">${texas.counties[fips].name} County</p><p class="bb-tip__value">${mw[fips] ?? 0} MW</p>`,
  onPick: (fips) => pick(fips),
});
map.fill((fips) => b.color(mw[fips]));                 // null leaves map-land: no data
map.over.innerHTML = pin(...map.project(-97.74, 30.27), '<circle r="4"/>', 'data-id="48453"');
rampLegend(document.getElementById("legend"), { title: "Capacity, MW", bins: b, format: fmt.compact, noData: "None" });
</script>
```

A tip that lists several values uses rows: `<p class="bb-tip__kv"><span><i class="bb-tip__swatch" style="--bb-swatch:var(--chart-1)"></i>Local</span><b>$9,120</b></p>`, with `bb-tip__kv--total` on a sum row (a hairline above it) and `bb-tip__note` for a hint such as "Click to follow".

- **Areas** carry `data-id` (the county FIPS). So does any mark you add with that attribute, so `tip` and `onPick` work on points too. `fill()` takes a function or an object of colors; `select()` outlines a county in `--bb-map-selected` (ink by default; set it to `var(--chart-focus)` when the map is on the sequential ramp and the pick is the story).
- **Your marks** go in `map.under` (below the city labels: stations, dots) or `map.over` (above them: callouts you can click). Wrap them with `pin(x, y, svg)` so they keep their screen size; `map.project(lon, lat)` places them. Draw the inner SVG in screen pixels around 0,0.
- **Bins.** `bins(values, { breaks })` for cut points that mean something (the same value gets the same color on every map); `{ n: 5 }` for quantiles rounded to two figures; `{ method: "equal", scheme: "diverging" }` for equal steps around `center`. Seven steps at most, one per ramp token. `continuous(domain, { scheme })` when steps would hide the gradient; its colors are `color-mix()` of the ramp tokens, so they follow the theme.
- **Legend.** `rampLegend()` labels the breaks between steps (not the steps), ticks a continuous bar, and adds a `map-land` no-data swatch. Every choropleth gets one, beside the map in `.bb-mapgrid__side`.
- **Legend row.** `.bb-maplegend` lays a ramp (`.bb-maplegend__ramp`), a marker key (`.bb-maplegend__key`) and a list of keys on its own line (`.bb-maplegend__list`) in a row under a map, wrapping on a phone. `--points` makes the no-data key a dot, for maps that draw places as dots; `--bb-ramp-nodata` colors it.
- **Side panel.** `.bb-mapgrid` puts a 17rem column (`--bb-mapgrid-side`) beside the map and drops it below on screens under 52rem, where a `.bb-panel--scroll` detail grows with its content instead of scrolling. `mapPanel(el)` runs the detail part: `show()` for the statewide summary, `open()` for a picked county, which on a narrow screen rises as a sheet from the bottom with a close button and Escape. `mapPanel(el, { desktopClose: true })` shows the close button beside a pick on wide screens too. Keep a county search (`combobox`) in the controls: areas aren't keyboard stops, so the search is how a keyboard picks one.
- **Roads.** Interstates and U.S. highways draw in the quiet `map-road`. On light or mid-tone fills with pale lines between many small areas (precincts), those get lost: `roads: "strong"` draws them in `map-label` on a `surface` casing. Keep the default over the dark end of a ramp, where the quiet roads stand out more. `roads: false` leaves them out. In your own SVG, use the `.bb-map__casing` and `.bb-map__road` paths (`--i` for Interstates) in a `<g class="bb-map__roads bb-map__roads--strong">` above the areas, as the Tarrant 2026 precinct map does.
- **Water.** The Gulf, the larger reservoirs and the main rivers draw in `map-water` (Gulf under the areas, lakes and rivers over the fills). `water: false` leaves them out; `water: { rivers: false }` drops one.
- **Tarrant County.** `maps/tarrant.js` has the county's school districts as `areas`, keyed by the Census GEOID that is also the NCES district id, so `basemap(el, tarrant, …)` works like Texas. `tarrant.areas[id].share` is the part of a district inside the county.
- **Other places.** `maps/build_texas.py` (from national files) and `maps/build_tarrant.py` (from Census and TIGER files, with shapely) are the patterns for another base map: Albers equal-area fitted to the area, the constants written as `proj` so build scripts and `project()` agree.

#### Street maps

For streets and neighborhoods, use MapLibre or Leaflet with `bluebonnet-tiles.js` and put `.bb-tilemap` on the map's container, which styles the zoom buttons, popups, tooltips, scale and attribution.

Popups get a bold lead (`<b>`), short paragraphs and a 32px close button.

```js
import { maplibreStyle, followTheme, tileColors } from "./dist/1.2/bluebonnet-tiles.js";
const map = new maplibregl.Map({ container: "map", style: await maplibreStyle(), center, zoom });
followTheme(map, { onChange: (c) => map.setPaintProperty("stops", "circle-stroke-color", c.land) });

import { leafletTiles } from "./dist/1.2/bluebonnet-tiles.js";
leafletTiles(L, map);  // Esri light or dark gray base, labels in a pane above your layers
```

`maplibreStyle()` fetches OpenFreeMap's Positron and recolors land, water, roads, rail, boundaries and labels with the current theme's `map-*` tokens (MapLibre can't read CSS variables, so `tileColors()` resolves them); `followTheme()` repaints when the theme changes. Raster tiles can't be recolored, so `leafletTiles()` picks the gray canvas closest to the tokens and swaps it with the theme. Credit OpenFreeMap, OpenMapTiles and OpenStreetMap (or Esri) in the sources.

### With TanStack Charts

`dist/bluebonnet.css` maps TanStack's `--ts-chart-1` to `--ts-chart-6` palette slots and its tooltip variables onto Bluebonnet tokens, so a chart on a Bluebonnet page is styled with no extra setup. In 1.2 the base layer also sets chart text (`svg.ts-chart`) in `--font-ui` with tabular figures, inside a `.bb-chart` figure or not. When every category must keep its slot, such as a year with no data, use `slots(years)` from `bluebonnet-marks.js` (a `scaleBand` instance with the domain set); passing the `scaleBand` factory lets the chart take its domain from the data, and the empty year closes up. Format money ticks with `fmt.tick(v, { unit: "$" })` from `bluebonnet-report.js`: $1.2B, $500M, $0. To use all eight series colors and fixed domains, import the helper:

```js
import { colorLegend, defineChart, lineY, mountChart } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { tooltip } from "@tanstack/charts/tooltip";
import { categorical, theme } from "./dist/bluebonnet-charts.js";

const chart = defineChart({
  marks: [lineY(rows, { x: "week", y: "reports", z: "region", strokeWidth: 2 })],
  scales: {
    x: { scale: () => scalePoint().padding(0.1) },
    y: { scale: scaleLinear, nice: true, grid: true, axis: { label: "Reports per week" } },
  },
  color: categorical(["Hill Country", "Brazos Valley", "Coastal Bend"], { legend: colorLegend() }),
  focus: "group-x",
  theme,
  tooltip,
});

mountChart(document.querySelector("#reports"), { definition: chart, height: 320, ariaLabel: "Field reports per week by region" });
```

```html
<figure class="bb-chart">
  <h3 class="bb-chart__title">Peak bloom moves north through April</h3>
  <p class="bb-chart__note">Field reports per week by region.</p>
  <div class="bb-chart__plot" id="reports"></div>
  <p class="bb-chart__source">Source: Texas wildflower field reports</p>
</figure>
```

In React, pass the same definition to `<Chart definition={chart} height={320} ariaLabel="…" />` from `@tanstack/charts/react`. For ramps, use `scaleThreshold` from `d3-scale` with `range: sequential` or `range: diverging`. The tokens are CSS `var()` references, so a chart switches with the page theme without being rebuilt. `charts.js` has all four demo charts: a line chart, a stacked bar chart, a heatmap and diverging bars.

## Typography

Two voices, one for reading and one for data.

- **Source Serif 4** (`--font-display` and `--font-body`) for anything you read: headlines, body, the dek, margin notes, sources. `text-h1` (40/44) for headlines; `.bb-head__title` scales up to 48px. `text-h2` for sections, `text-h3` for subsections. Body text is 18/29 at `text-body`; keep lines near 65 characters, which `measure-text` (40rem) does for you.
- **IBM Plex Sans Condensed** (`--font-ui`) for anything you operate or compare: buttons, fields, tabs, table cells, axis labels, tooltips, stat figures. Condensed figures fit more columns and read as data. Tabular figures are on wherever this font is.
- **IBM Plex Mono** (`--font-mono`) for code, coordinates and IDs.
- `text-kicker` is small caps in the serif: the topic and place above a headline. `text-label` is the uppercase sans eyebrow for column headers and stat labels. Write both in sentence case and let CSS set the caps.
- `text-dek` (21/31) is the summary under a headline. `text-figure` (36/40, condensed, semibold) is the number in a stat.
- Fonts load from Google Fonts through the `@import` at the top of `bluebonnet.css`. Each family has a fallback (Iowan Old Style or Georgia, Arial Narrow), so nothing breaks offline.

## Reports

A report is an `<article class="bb-report">`. Every child sits in the reading column; add `.bb-wide` to a figure or table to break out to 68rem, `.bb-full` for edge to edge. `.bb-stats` and `.bb-controls` are wide by default.

1. **Header.** `.bb-head`: kicker, headline (the finding), dek (one or two sentences), `.bb-byline` with author, published date and "data as of". It closes with a double rule. `.bb-head--compact` is the smaller head for tools, maps, explorers and long titles: 24–36px title up to 48ch, body-size dek, less space above and below.
2. **Update or correction**, if any, dated, in `.bb-update`.
3. **The short version.** `.bb-takeaway` with three or four findings. Someone who reads only this should get the story.
4. **Stat strip.** `.bb-stats`, three or four figures, each with its comparison (`.bb-stat__compare`), a meter against a reference, or a sparkline.
5. **Body.** Sections under `h2`, figures between paragraphs. Add `bb-report--numbered` to number sections almanac-style. Margin notes (`.bb-margin`, at the end of a paragraph) sit beside it on screens 72rem and up, and under it on smaller ones. Footnote markers (`.bb-fn`) point at sources; `.bb-cite` links a number in the text straight to its source.
6. **Caveat.** `.bb-caveat`: what the data doesn't show.
7. **Methods.** `.bb-methods`, folded.
8. **Sources.** `.bb-sources`, numbered. `footnotes()` numbers the markers to match and adds back links.

Data explorers add `.bb-controls` (segmented control, year range, search; `--grid` when there are more than four; `--sticky` to keep them at the top while the charts scroll, static on phones) and keep the view in the URL with `urlState()`, so a link reopens the same filters. Notes about the current view ("Gillespie County routes start in 2004") go under the controls in `.bb-notice`, and a selected row's details in a `dl.bb-facts`. Give them a "Copy link to this view" button (`copyLink`) and a CSV download for the rows on screen.

Explorer parts, for app-like pages that aren't a `.bb-report`:

- `.bb-container` centres the page with the gutter (`--bb-container`, 1180px by default); `.bb-split` puts panels side by side until they'd be narrower than `--bb-split-min` (24rem). `.bb-split--main` makes it a wide main column beside a narrower one (3:2, one column under 56rem), and `.bb-stack` stacks panels in a column with the same gap.
- `.bb-section` (`h2` and `.bb-section__dek`) heads a group of panels or charts; `.bb-head__tools` floats the theme switch or a share button at the top right of the page head.
- `.bb-chips` (`--scroll` for one sideways-scrolling line, `--pill` for rounded) holds separate `.bb-chip` toggle buttons with `aria-pressed`, for a long run of years or filters where a joined `.bb-seg` would be too wide. `.bb-chip__dot` adds a series color.
- `.bb-alert--plain` is a tinted note with no icon (bluebonnet; `--paintbrush` or `--neutral` for others) for the sentence beside a chart the reader shouldn't miss. Empty ones hide themselves.
- `.bb-panel` boxes a section of an explorer on the raised surface, with `.bb-panel__dek` under its heading; `--compact` and `--scroll` (`--bb-panel-max`) for a side panel. Tables and stacked bars inside it match its surface on their own.
- `.bb-subline` is the muted second line under a name in a cell or list row; `.bb-neg` colors a negative amount (keep the minus sign).
- `.bb-sankey` wraps a Sankey the page draws: filled `.bb-sankey__flow` bands or stroked `.bb-sankey__link`s, `.bb-sankey__label` with a `.bb-sankey__value` tspan, `.bb-sankey__total`, and `.is-dim` for what's out of focus. It scrolls sideways under `--bb-sankey-min`.
- `.bb-kv` lists a label and its number per row (`--ruled`, `--interactive`, with `.bb-kv__title` above); `.bb-empty` is the "No data for this year" line inside a chart or map box.
- `.bb-bars--stacked` turns `.bb-bars` into a ranking of stacked bars on a shared axis: `.bb-bars__axis` and `.bb-bars__ticks` (`--at` from 0 to 1), `.bb-bars__track` with `.bb-bars__grid` lines, parts as `<i style="--v; --bb-swatch">` inside `.bb-bars__bar`, and rows marked `.is-total`, `.is-focus`, `.is-over` (fades past the axis) or `.is-gap`. Set `--bb-bars-value` so every row's bar gets the same width.
- `.bb-bars__from`, `.bb-bars__to` and `.bb-bars__link` inside a `.bb-bars__track` draw a dumbbell (`--from`, `--to` from 0 to 1 on the track): the start an open ring in `--bb-bars-from` (ink-muted), the end a dot in `--bb-swatch`. `.bb-bars__na` says why a row has no values. In a legend, `.bb-legend__swatch--ring` is the start.
- `.bb-table--rows` is for tables whose rows open a detail or move a map: rows get a pointer and a focus ring (give them `tabindex="0"` and an Enter handler). Mark the row on show elsewhere with `.is-highlight`; `.is-gap` is a "⋯ 40 more" row and `.is-total` a total row kept in the body ("All 180 schools"), neither a pick. `clickableRows(document)` in `bluebonnet-report.js` gives every other row a tab stop and makes Enter or Space click it, including rows the page renders later; when the pick re-renders the table, focus goes back to the row with the same first `data-*` value.
- `sortHeaders(box, { get, set, firstAsc })` in `bluebonnet-report.js` runs sortable column heads for a table the page redraws into `box`: `th(key, label, cls)` builds each head (a `.bb-sort` button, `aria-sort` on the sorted column), clicks are caught once on `box`, and focus goes back to the clicked head after the redraw. A new column starts descending unless `firstAsc(key)` says otherwise.
- `.bb-table--nowrap` keeps body cells on one line (heads still wrap). Set `--bb-table-max-h` on a `.bb-table-wrap--scroll`, or any parent, for a shorter or taller scroll box.
- `.bb-table--heat` shades each cell by `--bb-heat` (0 to 1 within its column) in `--bb-heat-color` (bluebonnet by default); add `.is-inv` to the darker cells (above about .6) for light text, and leave totals unshaded. `.bb-badge--sm` is a small tag inside a cell or bar label ("CEP", "est.").
- `sourceCells(lookup)` in `bluebonnet-report.js` links numbers to their source, as every data page should: mark cells `data-src`, and `lookup(el)` returns `{ title, lines, links }`. Hover or focus shows a preview, click or Enter a dialog with the links; cells get `.bb-src` and a tab stop.
- `.bb-bars-scroll` around a long `.bb-bars--stacked` list scrolls it in its own box under its sticky axis (`--bb-bars-max-h`); the box keeps its scroll position when the page redraws the list. `.bb-sharebar` splits one bar into its parts (`--v` and `--bb-swatch` on each `span`), with `.bb-sharebar__labels` under it and `--thin` for a second bar. `.bb-halo` puts a halo around SVG text drawn over lines.
- `.bb-stage` holds a 3D view or tile map: a ruled full-width box (`--bb-stage-h`, `--bb-stage-h-sm`) with `__tools` top right (`__tools--start` top left), `__hint` bottom left, `__loading`, `__fill` for a map div, `__label`s placed by script, and `--grab` for a draggable canvas. A `.bb-btn` in `__tools` can be a toggle (`aria-pressed`), such as labels on or off.
- `.bb-muted` sets secondary text in the muted ink; `.bb-hide-sm` leaves something out on phones (under 600px).
- `.bb-label` is a small uppercase label above what it names; `.bb-id` sets an ID or code in monospace; `.bb-icon` is a line icon at text size (spaced by the button's gap inside a `.bb-btn`).
- `.bb-control__group` puts several fields in one control, joined by muted words ("from … to …", a `.bb-seg` and its select); `--fill` shares the control's width.
- The `hidden` attribute always hides (`[hidden] { display: none !important }` in the base layer), whatever display a class gives the element.
- `.bb-dot` is a colored dot before a label (`--bb-swatch`; `--square`, `--diamond`, `--sm`, `--bb-dot-size`); `.bb-dots` groups several into one key.
- `.bb-on-swatch` sets text black or white, whichever reads better on `--bb-swatch`, at 4.5:1 or more on any solid color in every theme and palette. Use it for numbers on markers and map circles; it leaves the fill to you, and SVG text inside takes it with `fill="currentColor"`.
- `.bb-table--nums` right-aligns every column after the first (`.bb-txt` opts one out); `.bb-table--wraphead` lets long column heads wrap (`--bb-th-min`); `.bb-tablebar` is the line above or below a table (a count left, buttons right).
- `.bb-chart__svg` scales a hand-drawn SVG chart to its box; `.bb-axis` and `.bb-grid` draw its axis and gridlines in the chart tokens.
- `--bb-plot-h` (and `--bb-plot-h-sm` under 600px) gives a `.bb-chart__plot` a fixed height, for charts that fill their box (`mountChart` reads it).
- `--bb-tilemap-h` (with `-md` under 900px and `-sm` under 600px) sets a `.bb-tilemap`'s height; `.bb-tilemap--framed` gives a map that stands on its own a hairline frame and keeps Leaflet's panes under sticky bars.
- `.bb-control--grow` takes the rest of a `.bb-controls` row; `.bb-field__control--inline` is a field that sits beside other things (`--bb-field-w`, full width on phones).
- `.bb-combobox--wide` lets the suggestions run wider than the field; `combobox(input, { clearable: false })` never shows the × button.
- `onThemeChange(fn)` in `bluebonnet-report.js` calls `fn` when the OS setting or `data-theme` on `<html>` changes, for canvases and 3D scenes that read colors once.
- `.bb-pos` pairs with `.bb-neg`: a rise in bluebonnet where a fall is red. `.bb-legend__swatch.is-faded` fades the swatch of a series that is off or drawn faint. `.bb-controls__row--end` lines a button up with the field beside it rather than the field's label.
- `.bb-player` is the frame for a narrated explainer drawn on a canvas or an SVG: `__stage` (16:9, `--bb-player-ratio`; `--bb-player-min-h` sets a floor for phones, `--bb-player-stage-bg` its background) with a `__start` overlay (`__disc`, `__label`, `__hint`), `__controls` with `__time` and a `__scrub` (a `.bb-slider` over chapter `__ticks`), a `__caption` (`__kicker`, `__line`; `.is-off` hides the line and keeps the height) and a `__chapters` list whose current button has `aria-current="true"` (`__n` for its time). A caption can start with a `.bb-player__title`.
- `player(el, { scenes, render })` in `bluebonnet-report.js` runs a `.bb-player`. One clock drives everything, and `render(t, scene, info)` draws any moment from it (t is seconds into the scene), so seeking, scrubbing and chapters just move the clock. Scenes take a `title`, a `length` or a `start`, and a caption: `caption` (text), `html`, or `cues: [{ start, text }]` timed to the narration; `chapter` relabels it in the list, `settle` is where its move ends (paused or stepped to, the clock still runs there) and `audio` is a narration clip that starts with it. For one clip across the whole timeline pass `audio` (a URL or an `<audio>`) and `duration` to the player. A playing clip drives the clock, re-synced when they drift; where the server can't seek inside a clip (no range requests) the clip stays quiet and the clock runs alone, and a clip that fails calls `onAudioError`. The player fills in the time, scrub, ticks, chapters, kicker (`kicker(scene, i, n)`, default "Chapter 2 of 8"), title and line, and wires buttons marked `data-bb-player="play | prev | next | mute | captions | rate"` (icons `data-bb-icon="play | pause | replay | sound | muted"`, a visible `data-bb-label`), Space or K, and the arrow keys (`step: "scene"` or seconds; `keys: "player"` keeps them inside the player). Other options: `poster` (the time drawn under the start button), `idle` (the caption before the first play), `autoplay` (never under reduced motion), `restartAfter`, `chapterPlays`, `numbers: "index"`, `onScene`, `onEnd`. It returns `play`, `pause`, `seek`, `go`, `prev`, `next`, `draw` (after a resize or a theme change) and `setScenes(scenes, { keep })` for another data set or narration on or off.
- `.bb-btn--icon` is a square, icon-only button (with `aria-label`); `.bb-badge--winecup` is a fourth flower badge.
- A heat strip's label column (`--bb-heatstrip-label`, `--bb-heatstrip-label-sm` on phones) can be set on a parent, so its legend in a `.bb-heatstrip__foot` lines up with the cells.
- `themeToggle(el, { key, onChange })` in `bluebonnet-report.js` renders the Auto / Light / Dark switch and remembers the choice. So the switch and the saved theme are there before the first paint, give the element `data-bb-theme-key` and put the plain script `bluebonnet-theme.js` right after it; that script handles the buttons too, so a page with nothing to redraw needs no `themeToggle`, even opened from disk; when a page does call it, `themeToggle` takes the buttons over. `data-bb-theme-default="dark"` on the element starts a page dark (or light) until the reader picks.

Printing: reports print in the light palette whatever the screen theme. Controls and tools drop out, figures don't split across pages, folded methods and data tables open (`printReady()`), and source links print their address. A brief (`templates/brief.html`) is laid out to fit one sheet.

### Type in CSS

Every style is also a custom property holding a `font` shorthand, so components never write pixel sizes:

```css
.my-note { font: var(--text-caption); color: var(--ink-muted); }
.my-label { font: var(--text-label); letter-spacing: var(--text-label-tracking); text-transform: uppercase; }
```

Set `font-weight` after the shorthand when you need a different weight. Styles with tracking have a matching `-tracking` variable.

| Style | Size | Use |
| --- | --- | --- |
| `--text-label` | 12/16 sans 600 | Column headers, stat labels, eyebrows (uppercase) |
| `--text-caption` | 13/18 sans | Sources, tooltips, legends, compact tables, badges |
| `--text-control` | 14/20 sans 500 | Small buttons, segmented controls, hints, byline |
| `--text-ui` | 15/20 sans 500 | Buttons, tabs, nav links |
| `--text-data` | 15/22 sans | Table cells, chart notes, alerts |
| `--text-input` | 16/22 sans | Fields and selects (16px so phones don't zoom) |
| `--text-figure` | 36/40 sans 600 | The number in a stat |
| `--text-small`, `--text-body`, `--text-dek` | 15/23, 18/29, 21/31 serif | Notes, body, summary |
| `--text-kicker`, `--text-h3`, `--text-h2`, `--text-h1`, `--text-quote` | serif | Kicker, headings, pull quotes |

## Space, shape and depth

- Spacing runs on a 4px base: `space-1` 4, `space-2` 8, `space-3` 12, `space-4` 16, `space-5` 20, `space-6` 24, `space-8` 32, `space-10` 40, `space-12` 48, `space-16` 64. Lay out groups with flex or grid `gap` using these steps instead of margins.
- Page gutters are at least `space-4` on phones and `space-6` from tablet width up.
- Corners are nearly square: `radius-sm` (2px) for checkboxes, badges and bars; `radius-md` (3px) for buttons, inputs and alerts; `radius-lg` (4px) for dialogs and popovers; `radius-pill` for radios and dots.
- Separate things with rules, not boxes, and use the rule tokens rather than writing borders: `--rule-heavy` (2px ink) opens a table, a stat strip, a takeaway or a figure group; `--rule-thin` (1px ink) closes a table header and a table; `--rule-hair` (1px line) separates rows; `--rule-double` closes a report header. `--border-control` is the edge of anything a person operates.
- Control heights: `--control-h` (40px) for buttons and fields, `--control-h-md` (36px) for toolbar fields, segmented controls, page buttons and nav links, `--control-h-sm` (32px) for small buttons. Compact density lowers all three. Shadows are only for things that float above the page: `shadow-1` for menus and popovers, `shadow-2` for dialogs.

## States and motion

- Focus: `outline: var(--focus-ring); outline-offset: var(--focus-offset)`, a solid 2px `bluebonnet` outline with a 2px offset on every interactive element. It reads at 3:1 or better on every surface in both themes. Never remove it.
- Hover darkens fills to `bluebonnet-deep` or tints quiet controls with `bluebonnet-soft`. Disabled is 50% opacity with a not-allowed cursor.
- Motion is limited to 120ms color transitions. Nothing slides, bounces or fades in. Honor `prefers-reduced-motion` by turning transitions off.

## Iconography

- Bluebonnet ships no icon set or logo. Set the name "Bluebonnet" in `--font-display` at weight 700 where a mark is needed.
- For product icons, use Lucide at 20px with a 1.75px stroke, colored with `currentColor` so they follow the text token. Pair every icon that carries meaning with a visible word or an `aria-label`.
- The four alert glyphs (info, success, warning, danger) are built into `Alert` as filled 20px SVGs.
- No emoji as icons or decoration.

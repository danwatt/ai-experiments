# Bluebonnet components

Usage guidelines for the React components in `dist/bluebonnet.js`. Prop types are in `dist/bluebonnet.d.ts`; class names are in `src/components.css`.

## Button

Buttons start an action on the current page; links go somewhere else.

- Use `primary` for the main action of a view, one per form or dialog.
- Use `accent` (paintbrush) at most once per screen, for the action you most want people to notice, such as starting a trip or a sign-up. It never sits next to a `primary` button.
- Use `secondary` beside a primary action, `quiet` for cancel and low-stakes actions, `danger` only for actions that delete or cannot be undone.
- Label with a verb and an object: "Save report", "Delete sighting". Sentence case, no trailing punctuation.
- The consumer provides `children` (the label) and `onClick`. Pass `type="submit"` inside forms; the default is `type="button"`.
- Don't disable a button to explain a problem. Leave it enabled and show the reason with a `Field` error or an `Alert`.

## Field

A labeled text input or textarea with optional hint and error message.

- Always pass `label`. Placeholders are examples, never labels.
- Put format rules in `hint` before someone types ("Use acres, like 2.5"), not only in the error.
- `error` says what is wrong and how to fix it: "Enter a number above 0." It appears in `danger` with an icon, so it does not rely on color.
- The consumer provides `value`/`onChange` (or `defaultValue`) and any native input props; `id` is generated if you don't pass one.
- Set `multiline` for anything longer than a sentence.

## Choice

A checkbox or radio button with its label, styled in bluebonnet when checked.

- Use `type="checkbox"` for independent yes/no options and `type="radio"` for one choice from a short list (2 to 6). Longer lists use a select.
- Wrap a radio set in an element with `role="radiogroup"` and an `aria-label`, and give every radio the same `name`.
- Labels state the positive option: "Email me when peak bloom is reported", not "Don't email me".
- The consumer provides `checked`/`onChange` (or `defaultChecked`), `name` and `value`.

## Badge

A small label for status or category, set in 12px semibold.

- Status tones (`success`, `warning`, `danger`) take `dot` so state is not carried by color alone, and their text names the state ("Peak bloom", "Road closed").
- `bluebonnet`, `paintbrush` and `firewheel` are for categories and "New" markers, not for status.
- Keep badge text to one to three words. Badges are not buttons; don't attach click handlers.

## Alert

A tinted message block with an icon, for page-level feedback.

- `info` for context, `success` after an action completes, `warning` for something to check before continuing, `danger` when something failed.
- `title` is one sentence that makes sense alone. The body explains what to do next.
- `warning` and `danger` render with `role="alert"` and are announced immediately; the others use `role="status"`.
- The whole block is tinted. Don't add a colored side stripe or border.
- The consumer provides `title` and optional `children`; dismissing is the consumer's job.

## Tabs

Switches between sibling views of the same content, with arrow-key navigation.

- Use for 2 to 6 views that share a context (Map, Sightings, Season). For steps in a process, use headings or a stepper instead.
- Labels are one or two words, nouns, sentence case.
- The consumer provides `items` (`id`, `label`, `content`) and a `label` for the tab list. Pass `value` and `onChange` to control it, or `defaultId` to let it manage itself.
- Left/Right arrows move between tabs, Home and End jump to the ends.

## Table

A bordered data table with an uppercase header row and tabular figures.

- Pass `numeric` on columns of numbers so they right-align; all cells already use tabular figures.
- Use `caption` to say what the table shows and for when ("Sightings, week of Mar 30, 2026").
- Put units in the header ("Route miles"), not in every cell.
- Pass `compact` (or add `bb-table--compact` to the `table`) for dense data people scan or compare: rows drop from 47px to about 29px (with badges) and type from 15px to 13px. Keep the default for tables with buttons or links in cells, and for anything read on a phone.
- The consumer provides `columns` (`key`, `label`, optional `numeric` and `render`) and `rows` (give each an `id`). Wide tables scroll sideways inside their own border.

## Select

A native `<select>` in the same frame as `Field`: label above, optional hint, optional error.

- Use it for four to about twelve options. Fewer than four: radio buttons. More: a searchable list.
- `placeholder` adds a hidden first option ("Choose a county"). Do not use it as the label.
- Pass `options` (strings or `{ value, label }`), or `<option>` children if you need groups.

## Button states, spinner and skeleton

- `loading` on `Button` shows a spinner, sets `aria-busy` and disables the button. Keep the label so it says what is happening ("Saving…").
- `Spinner` is for a wait of unknown length that fills a small space. Give it a `label`. Under a second, show nothing.
- `Skeleton` stands in for content that has a known shape (text lines, an avatar). Put `aria-busy` on the region and let the skeleton stay `aria-hidden`. Prefer it to a spinner when the layout is predictable.
- Both stop animating under `prefers-reduced-motion`.

## Dialog

The native `<dialog>` element, opened with `showModal()`, so focus is trapped, Escape closes it, and focus returns to the button that opened it.

- Title says the decision ("Delete this report?"). Body says what will happen. Buttons repeat the verb ("Delete report"), not "OK".
- Primary action last. A destructive action uses the danger button; "Keep report" is quiet.
- One dialog at a time. Never open one from another.
- The consumer controls `open` and sets it to false in `onClose` (Escape, backdrop click, your buttons).

## Tooltip and popover

- `Tooltip` is a short label for a control that has no room for text, never essential information. One sentence fragment, no links. It shows on hover and keyboard focus and Escape dismisses it.
- `Popover` is a small panel opened by a button: filters, a menu of settings. It closes on Escape and when you click outside. Anything the person must read or decide belongs in a `Dialog` or on the page.
- Neither works on touch alone, so never hide the only route to a task behind either.

## Pagination

- Use it when a list has more than about 20 rows and people look for a specific one. Otherwise scroll.
- Say where you are ("Showing 1–3 of 15"). The current page has `aria-current="page"`.
- Changing the sort goes back to page 1. Keep the focus on the control that was pressed.
- `Table` sorts its own rows when uncontrolled. For paging, own `sort` yourself, sort all rows, then slice a page.

## Navigation

- `Navbar`: the top level, three to six links, the current one has `aria-current="page"`. Put a single button on the right at most.
- `SideNav`: one per section, with plain headings. A badge is a count, not a decoration.
- `Breadcrumbs`: only when pages nest three or more deep. The last item is the current page and is not a link.
- Links are real `<a href>` elements. Do not use buttons for navigation.

## Toast

A short message about something that already happened and needs no answer ("Report saved").

- Keep toasts in state and render them with `Toaster`, which announces them politely. Danger and warning toasts use `role="alert"`.
- They dismiss after 6 seconds, pausing while hovered or focused. Pass `duration: 0` for one that carries an action, such as "Try again".
- Never put the only copy of an error in a toast. Show it in the form too.
- At most three at once; the oldest goes first.

## Stat and StatStrip

A number with the comparison that gives it meaning, for the top of a report. In 1.2 a stat is a figure under a rule, not a boxed tile. Put three or four in a `StatStrip` (`.bb-stats`), which draws one ruled strip with hairlines between them.

- Label names the measure, the value is the number, `unit` holds the unit.
- Every stat needs a comparison. Use `compare` for the reference in words ("**10 days** before the Apr 6 average"), `meter` (`{ value, ref }`, both 0 to 1) to show the value against a typical level, or `spark` for the trend behind it.
- `trend` says the direction (an arrow plus hidden text). `tone` says whether that is good: more reports is `success`, more closures is `danger`. Up is not always good, so leave `tone` off when it isn't clear-cut.
- `focus` draws the meter and sparkline in the story color. Use it on the one stat the report leads with.

## Report pieces

`ReportHeader`, `Update`, `Takeaway`, `Caveat`, `Methods`, `Sources` and `Cite` are the parts of a report in reading order. Each has a plain HTML version (`.bb-head`, `.bb-update`, `.bb-takeaway`, `.bb-caveat`, `.bb-methods`, `.bb-sources`, `.bb-fn`); the order and the writing rules are in [Reports](../README.md#reports).

- `ReportHeader`: `title` is the finding. `kicker` is topic · place. `byline` is a list of parts (author, published, data as of), joined with middots.
- `Update`: `date` and `correction`. Say what changed and whether any finding changed.
- `Takeaway`: three or four `items`; `ordered` for numbered findings.
- `Caveat`: what the data doesn't show. Put it near the finding it limits.
- `Sources`: `{ id, title, href, meta }` per source. `Cite` puts a numbered marker in the text that links to a source `id`.
- Margin notes have no component: put `<span class="bb-margin">` at the end of a paragraph inside `.bb-report`.

## Segmented

One choice from two to six options, all visible: region, measure, time grain. `options`, `value`, `onChange` and a `label` for the group. Arrow keys move between options. For more than six, use `Select`. Keep the selected option in the URL with `urlState()` so a link reopens the same view.

## Bars

Labeled horizontal bars in plain HTML, for ranked lists that must read on a phone. `rows` of `{ label, value, estimate }`, a `format` for the values, and `focus` for the row the text is about (paintbrush; the rest go to context gray). Estimated rows are hatched; say so in the note. Use a TanStack chart instead when you need axes, a tooltip or more than about 15 rows.

## Sparkline

A trend without axes: in a table cell, beside a number in text, under a stat. Always give `label` when it carries meaning ("Peak day since 2000, ending at its lowest"). `band` shades a normal range. It draws in `currentColor`, so set the color on its parent: `chart-1`, or `chart-focus` for the series the text is about. Never use a sparkline alone for a number the reader needs exactly.

## Legend

For maps and charts drawn without TanStack's own legend. In plain HTML, swatches come shaped like their marks: `--line`, `--dash`, `--dot`, `--square`, `--diamond`, `--band`, `--hatch`, `--ref`; add `--hollow` to a shape for an estimate. Set the color with `--bb-swatch`. Pass `items` for categories or `ramp` with `min` and `max` for a scale, and `noData` for the gray swatch. State the measure in `title`, including units ("Share of roadside in bloom"). Bin a ramp at round numbers.

## Density

Comfortable is the default. Set `data-density="compact"` on `<html>`, or on one container such as a data panel, to tighten buttons (32px), fields, tabs, tables and tiles. Do not use compact on a phone: touch targets fall under 44px.

`Table` also takes `compact` on its own, for one dense table in an otherwise comfortable page.

## State classes

Add `is-hover` or `is-focus` to a component to force that state without a pointer. They exist for the specimen page and for screenshot tests; do not use them in product code.

## Chart (CSS only)

A frame for a TanStack Charts plot: `figure.bb-chart` with `bb-chart__title`, `bb-chart__note`, `bb-chart__plot` (the mount point) and `bb-chart__source`. There is no React component; mount the chart with `mountChart` or TanStack's own `<Chart>`.

- The title states the finding. The note gives the measure, units and date range.
- `.bb-chart` sets `color: var(--ink)`, which TanStack uses for axes, ticks and grid.
- Put a `<details class="bb-chart__table">` with a `Table` under the plot, so every value can be read without color.
- Up to eight series by default. Stacked bars and directly labeled lines can opt into twelve with `categorical(domain, { extended: true })`.
- Colors, series limits and ramps are covered in [Charts](../README.md#charts).
- Inside `.bb-report` the title gets its figure number. Add `.bb-chart--unnumbered` to skip it.
- Put annotations on the chart with `bluebonnet-marks.js` and PNG and CSV buttons in `.bb-chart__tools` with `figureTools()`. Wrap the title, note and tools in `.bb-chart__head` so the tools sit to the right.

## Table additions (1.2, CSS only)

- `.bb-unit` inside a `th` puts the unit under the header: `Reports<span class="bb-unit">2026</span>`.
- `<th scope="row">` for the first cell of each row; `tfoot` for totals; `tr.is-highlight` for the row the text is about.
- `.bb-table--sticky` in a `.bb-table-wrap--scroll` keeps the header and first column in view.
- `.bb-table--cards` turns rows into cards under 600px. Give every `td` a `data-label`.
- `.bb-cellbar` (with `--v` from 0 to 1) draws a bar beside a number; `data-heat="1"` to `"7"` fills a cell from the sequential ramp with readable text on every step.
- Mark estimates with `.bb-est` on the cell and a `.bb-badge--prelim` on the row header.
- `tr.is-prelim` hatches a row whose values are all preliminary, matching the `--hatch` legend swatch. Keep the badge in the row so the status is also in words.
- `<tr class="bb-group"><th scope="colgroup" colspan="…">` starts a group of rows inside `tbody` ("Region", "Reports by county").

## Dense controls, notices, facts and the floating tip (1.2, CSS only)

- `.bb-controls--grid` lays a filter panel out in equal columns (13rem minimum, set `--bb-control-min` to change it). Each control is a `<label class="bb-control">` with a `.bb-control__label` span and the field; selects fill their cell. A disabled field dims its label.
- `.bb-controls__row` is a full-width line inside the controls for checkboxes and segmented toggles. `<details class="bb-controls__more">` holds settings most readers can skip.
- `.bb-notice` is a one-line note about the current view under the controls ("2 preliminary counties hidden"). `--warning` when the view shows something provisional. Use `.bb-alert` for errors and anything that needs action, `.bb-update` for dated changes to the report.
- `dl.bb-facts` lists labeled values for one selected thing: a `<div>` per fact with `dt` and `dd`, and `dd.bb-facts__note` for a qualifier under the value.
- `.bb-tip` is a floating tip for hand-drawn SVG charts, styled like the TanStack tooltip: `.bb-tip__title`, `.bb-tip__value`, `.bb-tip__row`, `.bb-tip__note`. `floatingTip()` in `bluebonnet-report.js` creates one and returns `show(html, x, y)`, `showFor(el, html)` for keyboard focus, and `hide()`.

## Heat strip (1.2, CSS and `heatStrip()`)

Rows of colored cells, one per year (or month), on one time axis. Use it for a long run of one measure split a few ways, such as the whole year and each season, where a line chart would be a tangle. A row per place works too, up to about a dozen.

- Color the cells with `continuous()` or `bins()`, against a baseline that means something (each row's own 20th-century average), and put a `rampLegend()` under it.
- The first row can be the summary (`size: "lg"`); `gap: true` sets a row apart. With `onSelect`, row labels are buttons (`aria-pressed`) that pick what the chart below shows.
- Every cell gets a tip; cells aren't keyboard stops, so give the same values in a chart or a table.

## Play (1.2, `yearRange({ play: true })`)

A play button left of the year range that slides it a step at a time to the last year, keeping its width; a single year steps year by year. From the end it starts over. Dragging a thumb or pressing the button stops it. Use it where each step redraws quickly (a map, a filtered count) and change over time is the point; the range still works without it. The output stops announcing while it plays.

## Combobox (1.2, CSS and `combobox()`)

A search field with its own suggestion list, for picking one thing from many: a county, a district, a school. Use it instead of a `<datalist>`, which many browsers never show and which can't order matches or show a second column. For six options or fewer use `Segmented`; for a short fixed list a reader scans, use `Select`.

```html
<label class="bb-control__label" for="county">Show one county</label>
<div class="bb-combobox"><input class="bb-field__control bb-search" id="county" type="text" placeholder="All counties"></div>
```

```js
import { combobox, fmt } from "./dist/1.2/bluebonnet-report.js";
const pick = combobox(document.getElementById("county"), {
  items: counties,                       // in the order matches should appear (largest first, say)
  label: (c) => c.name, meta: (c) => `${fmt.compact(c.pop)} people`,
  normalize: (q) => q.replace(/ county$/, ""), clearLabel: "Show all counties",
  onPick: (c) => show(c), onClear: () => show(null),
});
pick.set(county); // when the choice comes from elsewhere (a table row, the URL); doesn't call onPick
```

- Labels that start with the query come first, then labels that contain it, with the matched part in bold. Focus on an empty field lists `defaults` (the first `limit` items, 10 unless set), so put the likeliest picks first.
- Up and down move, Enter picks, Escape closes the list and then leaves the field. Enter on an empty field clears the choice. Leaving the field puts the current choice back.
- `combobox()` adds `.bb-combobox__list` (`role="listbox"`) and the `.bb-combobox__clear` (×) button when the markup lacks them, and sets `role="combobox"`, `aria-expanded`, `aria-controls` and `aria-activedescendant` on the input. Keep a visible label; the list takes its name from it.
- `meta` is plain text at the right of each suggestion (`.bb-combobox__meta`): one number that helps tell similar names apart.

## Map, ramp legend and map panel (1.2, CSS and `bluebonnet-map.js`)

A county map of Texas in plain SVG, for showing where. Use it when place is the finding; when the ranking is the finding, a `Bars` list or a sorted table reads faster, and a map can sit beside it.

- `basemap(el, texas, opts)` draws `.bb-map`: areas, outline, roads, city labels. Give it `labelledby` (the figure title), a `tip` and an `onPick`. Fill with `bins()` steps on `chart-seq` for magnitude, or `chart-div` (odd `n`, or `continuous()`) for change around a real center. Missing values stay `map-land`; say what they mean in the legend's `noData` ("Not surveyed", "No projects"), not "No data" when you know why.
- `roads: "strong"` when readers need the highways to find their place and light or mid-tone fills bury them. Leave the default when large areas take the dark end of a ramp (the quiet roads read better there), or when the fill is the whole story.
- `rampLegend()` goes beside every choropleth, titled with the measure and units. Prefer cut points that mean something and round numbers over raw quantiles.
- `markerLegend()` goes beside a map of point markers: `items` for what each color means (pass the map's radius as `r` so the dots match), `sizes` for sized markers (three values, smallest to largest, with the same `r(value)` the map uses). Not for areas: that's `rampLegend()`.
- `.bb-mapgrid` holds the map and `.bb-mapgrid__side` (legend, toggles, details). `mapPanel()` on the details: `show()` the statewide summary, `open()` a picked county. On phones that becomes a bottom sheet; its close button and Escape call `onClose`, which should clear the pick.
- Areas aren't keyboard stops (254 tab stops is no help). Pair the map with a county `combobox` and a table, so every value is reachable without a pointer and without reading color.
- Marks you add (`pin()`) carry `data-id` to share the tip and pick. Keep them few: a map with a choropleth and more than one kind of mark needs a legend item for each.
- `maps/tarrant.js` works the same way for Tarrant County's school districts. Shade a district by its own figures, not by the county's: `share` says how much of it lies outside.

## Street maps (1.2, CSS and `bluebonnet-tiles.js`)

MapLibre or Leaflet, for when the reader needs streets: a race course, a parking lot, a school's attendance zone. For counties or districts statewide, the SVG base map is lighter and reads faster.

- Put `.bb-tilemap` on the map's container. Use `maplibreStyle()` for MapLibre (the base takes the `map-*` tokens) and `followTheme(map)` so it repaints with the theme; color your own layers from `tileColors()` or the chart tokens in its `onChange`.
- Leaflet: `leafletTiles(L, map)`. Place names sit in a pane above your layers so markers never hide them.
- Popups and tooltips take `.bb-tip__title` for the name; keep them to a few lines, the way `.bb-tip` does.
- Turn on `cooperativeGestures` on touch screens, so a page scroll doesn't get caught in the map.

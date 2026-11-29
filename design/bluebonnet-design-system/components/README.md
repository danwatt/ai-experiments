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

## Stat

A single number with its label, for the top of a report.

- Label names the measure, the value is the number, `unit` holds the unit.
- `trend` says the direction (an arrow plus hidden text). `tone` says whether that is good: more reports is `success`, more closures is `danger`. Up is not always good.
- Put the comparison in `delta` ("8 more than last week"), not a bare percentage.

## Legend

For maps and charts drawn without TanStack's own legend. Pass `items` for categories or `ramp` with `min` and `max` for a scale, and `noData` for the gray swatch. State the measure in `title`, including units ("Share of roadside in bloom"). Bin a ramp at round numbers.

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

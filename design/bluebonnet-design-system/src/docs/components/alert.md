---
title: Alert
summary: A tinted message about the page or something the reader just did, with what to do next.
keywords: message, banner, callout, error, warning, success, info, note, alertHTML
classes: bb-alert
js: bluebonnet-report.js: alertHTML
react: Alert
related: components/notice, components/toast, components/caveat, components/empty-state
---

```html thumb
<div class="stack" style="gap:8px;width:14rem"><div class="bb-alert bb-alert--info" style="padding:8px 12px"><svg class="bb-alert__icon" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4.2a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2ZM11.2 14H8.8v-1.4h.6V10h-.6V8.8h1.8v3.8h.6Z"/></svg><div class="bb-alert__title">Fiscal years start in fall</div></div><div class="bb-alert bb-alert--danger" style="padding:8px 12px"><svg class="bb-alert__icon" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm.9 12.6H9.1v-1.8h1.8Zm0-3.2H9.1V5.6h1.8Z"/></svg><div class="bb-alert__title">The file didn't load</div></div></div>
```

```html demo
<div class="bb-alert bb-alert--danger" role="alert">
  <svg class="bb-alert__icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm.9 12.6H9.1v-1.8h1.8Zm0-3.2H9.1V5.6h1.8Z"/></svg>
  <div>
    <p class="bb-alert__title">The county file didn't load</p>
    <div class="bb-alert__body">The connection dropped partway. Reload the page to try again.</div>
  </div>
</div>
```
```jsx
<Alert tone="danger" title="The county file didn't load">
  The connection dropped partway. Reload the page to try again.
</Alert>
```

## When to use

- Something failed, and the reader has to do something about it.
- An action finished and the result stays relevant, such as a report that was saved with a warning.
- The reader needs a piece of context before the numbers make sense.

## When not to use

- For a note about what the current filters show. Use a [notice](page:components/notice), which is lighter and stacks.
- For what the data can't tell you. Use a [caveat](page:components/caveat).
- For a quick confirmation that needs no answer. Use a [toast](page:components/toast).
- For a problem with one form field. Put it on the [field](page:components/field).

## Variants

### Tones

`info` for context, `success` after something finishes, `warning` for something to check before going on, `danger` when something failed. `alertHTML()` writes the markup and picks the icon.

```html demo closed
<div id="four-tones" style="display: grid; gap: var(--space-3)"></div>
```
```js run
import { alertHTML } from "./dist/1.2/bluebonnet-report.js";

document.getElementById("four-tones").innerHTML = [
  alertHTML({ tone: "info", title: "Fiscal years start in September", body: "FY2024 runs from September 1, 2023 to August 31, 2024." }),
  alertHTML({ tone: "success", title: "All 254 counties loaded", body: "Every county has a 2010 and a 2020 count." }),
  alertHTML({ tone: "warning", title: "The 2020 count ended late", body: "It closed on October 15, not July 31. Compare dates before you compare rates." }),
  alertHTML({ tone: "danger", title: "The photo is larger than 20 MB", body: "Choose a smaller file and try again." }),
].join("");
```
```jsx
<Alert tone="info" title="Fiscal years start in September">FY2024 runs from September 1, 2023 to August 31, 2024.</Alert>
<Alert tone="success" title="All 254 counties loaded">Every county has a 2010 and a 2020 count.</Alert>
<Alert tone="warning" title="The 2020 count ended late">It closed on October 15, not July 31.</Alert>
<Alert tone="danger" title="The photo is larger than 20 MB">Choose a smaller file and try again.</Alert>
```

### With an action

A small secondary button can go at the end of the body, when one click might fix it.

```html demo closed
<div id="retry"></div>
```
```js run
import { alertHTML } from "./dist/1.2/bluebonnet-report.js";

document.getElementById("retry").innerHTML = alertHTML({
  tone: "danger", title: "Couldn't load the election returns",
  body: `<p>The server didn't answer.</p><button class="bb-btn bb-btn--secondary bb-btn--sm" type="button">Try again</button>`,
});
```

### Plain note

`--plain` is a tint and nothing else: no icon, no title, no grid. Use it for the one sentence beside a chart the reader shouldn't miss. Add `--paintbrush` or `--neutral` for another tint. An empty one hides itself, so a script can clear it.

```html demo
<div class="bb-alert bb-alert--plain"><b>Harris County</b> added 638,686 people from 2010 to 2020, 16% of the state's growth.</div>
<div class="bb-alert bb-alert--plain bb-alert--paintbrush"><b>Fort Bend County</b> grew 41%, to 822,779 people.</div>
<div class="bb-alert bb-alert--plain bb-alert--neutral">Counts are for April 1 of each census year.</div>
```

## Writing the message

- The title is one sentence that makes sense alone. The body says what to do next.
- Say what happened and how to fix it, with no apology: "The photo is larger than 20 MB. Choose a smaller file and try again." Not "Oops! Something went wrong."
- The whole block is tinted. Don't add a colored stripe or a border.
- There is no close button. If the message can be dismissed, removing it is up to your page.

## Accessibility

- `role="alert"` is read out as soon as it appears. Keep it for failures. `role="status"` waits for a pause, and `role="note"` isn't announced at all.
- `alertHTML()` uses `alert` for `danger` and `note` for the rest. In React, `warning` is an `alert` too, and `info` and `success` are a `status`. Pass `role` to change it.
- A role only announces what changes after the page loads. An alert that is there from the start is read in its place in the page.
- The icon is hidden from screen readers, so the title has to say what kind of message it is.

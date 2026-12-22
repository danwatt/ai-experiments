---
title: Typography
summary: Serif for what you read, condensed sans for what you operate or compare, mono for code.
keywords: fonts, source serif, ibm plex sans condensed, ibm plex mono, type scale, text-h1, text-caption, headings, font-ui, font-body, tabular figures, bb-muted, bb-label, bb-id
classes: text-utilities
related: foundations/writing, foundations/space, get-started/versions
---

```css hidden
.voices { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); gap: var(--space-6); margin-bottom: var(--space-6); }
.voices > div { border-top: var(--rule-heavy); padding-top: var(--space-3); }
.voices p { margin: 0; }
.voices p:first-child { font-size: 27px; line-height: 36px; white-space: nowrap; }
.voices p + p { margin-top: var(--space-2); font: var(--text-control); font-weight: 400; color: var(--ink-muted); }
```

<div class="voices">
<div><p style="font-family:var(--font-display);font-weight:600">The river is low</p><p>Source Serif 4, for reading: headlines, body text, notes, sources. <code>--font-display</code>, <code>--font-body</code></p></div>
<div><p style="font-family:var(--font-ui);font-weight:600">1,204 ft, −3.1%</p><p>IBM Plex Sans Condensed, for operating and comparing: controls, tables, chart labels, figures. <code>--font-ui</code></p></div>
<div><p style="font-family:var(--font-mono);font-size:22px">30.27° N</p><p>IBM Plex Mono, for code, coordinates and IDs. <code>--font-mono</code></p></div>
</div>

Condensed figures fit more columns and line up, because every digit in the sans is the same width. Plain HTML gets the right one without a class: buttons, fields and tables are already sans.

## Use a style

Each style is a custom property that holds a whole `font` shorthand, so your CSS never names a pixel size. Set a different weight after it. Styles with letter spacing have a `-tracking` property to go with them.

```css
.my-note { font: var(--text-caption); color: var(--ink-muted); }
.my-total { font: var(--text-data); font-weight: 600; }
.my-label {
  font: var(--text-label);
  letter-spacing: var(--text-label-tracking);
  text-transform: uppercase;
}
```

Each is also a class of the same name, such as `class="text-dek"`. In the lists below, click a name to copy it as a custom property.

```js run hidden
import { typeList } from "./docs/tokens.js";
typeList(document.getElementById("t-display"), "Display");
typeList(document.getElementById("t-text"), "Text");
typeList(document.getElementById("t-ui"), "Interface and data");
typeList(document.getElementById("t-code"), "Code");
```

## Headings and display

<div id="t-display"><p>These lists are drawn from tokens.json. If they stay empty, open the page through a web server.</p></div>

## Running text

Keep lines near 65 characters. Paragraphs and lists stop at `measure-text` (40rem) on their own.

<div id="t-text"></div>

## Interface and data

<div id="t-ui"></div>

## Code

<div id="t-code"></div>

## Secondary text, labels and IDs

```html demo
<p class="bb-label">Nearest gauge</p>
<p>Guadalupe River at Spring Branch <span class="bb-muted">Comal County</span> <span class="bb-id">08167500</span></p>
```

## Rules

- Write kickers and labels in sentence case. The CSS sets the capitals.
- Text in a field is 16px, so phones don't zoom in when it gets focus.
- Don't set your own sans on `body`. Controls and tables already have one, and everything else should be the serif.
- `font: inherit` on a button or field gives it the serif. Add `font-family: var(--font-ui)` after it.
- Fonts come from Google Fonts. Each has a fallback (Iowan Old Style or Georgia, Arial Narrow, Menlo), so a page still reads well offline.

---
title: Section links
summary: A small icon after each heading, figure and table that copies a link straight to it.
keywords: anchor, permalink, heading link, deep link, hash, share a chart, link to a table, copy link
classes: bb-anchor
js: bluebonnet-report.js: anchors
related: components/on-this-page, components/copy-and-download, helpers/url-state, components/report-layout
---

```html thumb
<h3 style="margin:0">Results <a class="bb-anchor is-hover" style="margin-right:0"></a></h3>
```

Point at the heading or the table, then click the icon.

```html demo
<div id="linked">
  <h3 id="x-people">Where people live</h3>
  <p>Four counties hold about four in ten Texans.</p>
  <div class="bb-table-wrap"><table class="bb-table bb-table--nums" id="x-counties">
    <caption>Largest counties, 2020</caption>
    <thead><tr><th scope="col">County</th><th scope="col">People</th></tr></thead>
    <tbody><tr><th scope="row">Harris</th><td>4,731,145</td></tr><tr><th scope="row">Dallas</th><td>2,613,539</td></tr></tbody>
  </table></div>
</div>
```
```js run
import { anchors } from "./dist/1.2/bluebonnet-report.js";

// On a page with a .bb-report, anchors() is enough.
anchors(document.getElementById("linked"));
```

## When to use

- On a report people will quote or argue about, so they can send someone to one chart or table.
- On a long reference page.

## When not to use

- To share the settings of a view. Use [`copyLink()`](page:components/copy-and-download).
- To move around the page. Use [on this page](page:components/on-this-page).

## Ids

Write an `id` on every heading, figure and table that people may link to. A table can use the id of its `bb-table-wrap`. When there is none, `anchors()` makes one from the title, and that link breaks when the title changes.

A figure gets one link, after its title. A table gets it after its caption, or after its first column head when it has no caption.

## With settings in the address

When a page keeps its settings after the `#`, with [`urlState(defaults, { hash: true })`](page:helpers/url-state) or its own code, the link carries both: `#year=2024&at=results`. The page's own links, such as `<a href="#results">`, keep the settings too.

## Under a pinned bar

Set `--bb-anchor-top` on the report, a little taller than the bar, so a jump stops below it.

```css
.bb-report { --bb-anchor-top: 6rem; }
```

## Accessibility

- Each link is named after its title, such as "Copy link to “Results”". A screen reader hears "Link copied" after a click.
- The icon shows on keyboard focus, and is always faintly visible on touch screens.
- The link is a real one, so it can be opened in a new tab or copied from the browser's menu.

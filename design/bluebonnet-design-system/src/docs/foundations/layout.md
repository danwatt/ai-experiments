---
title: Layout
summary: How wide a page and its text should be, where it breaks on small screens, and what can stick.
keywords: width, measure, columns, grid, gutter, breakpoints, responsive, phone, mobile, container, split, sidebar, sticky, bb-wide, bb-full, hide on phones
classes: bb-container, bb-split, bb-hide-sm
track: bb-container, bb-split
related: components/report-layout, patterns/build-an-explorer, patterns/write-a-report, foundations/space
---

There are two kinds of page. A **report** is read from top to bottom: use [`.bb-report`](page:components/report-layout), which keeps text in one column and lets figures run wider. An **explorer** is worked with: use `.bb-container`, and set panels side by side.

## A report: three widths

Every child of `.bb-report` sits in the text column. `.bb-wide` breaks out to the wide column, `.bb-full` runs to the edges of the window. Stat strips and controls are wide without asking. This one is drawn small; the real text column is 40rem and the wide one 68rem.

```html demo flush
<article class="bb-report" style="--measure-text:17rem;--measure-wide:28rem;padding-block:var(--space-6)">
  <p class="mini">Text column, about 65 characters</p>
  <div class="mini bb-wide">Wide: figures and tables</div>
  <p class="mini">Text column</p>
  <div class="mini bb-full">Full: a map or a photo, to the edges</div>
</article>
```
```css demo hidden
.mini { margin: 0 0 var(--space-3); padding: var(--space-3); background: var(--brand-soft); color: var(--ink); font: var(--text-control); }
.mini.bb-wide, .mini.bb-full { padding-block: var(--space-6); }
```

| Token | Value | For |
| --- | --- | --- |
| `--measure-text` | 40rem | The reading column. Paragraphs, lists and quotes stop here on their own, on any page. |
| `--measure-wide` | 68rem | Figures and tables that break out. Margin notes end here too. |
| `--gutter` | 20px | The least space between content and the edge of the window. |

## An explorer: panels side by side

`.bb-container` centers the page at up to 1180px with side gutters: 16px on phones, 24px from 768px. `.bb-split` puts [panels](page:components/panel) in equal columns and stacks them before they get too narrow. `.bb-split--main` makes one column wider. No media query needed in your page.

```html demo
<div class="bb-split bb-split--main">
  <section class="bb-panel">
    <h3>Queue by county</h3>
    <p>The map or the main chart.</p>
  </section>
  <div class="bb-stack">
    <section class="bb-panel"><h3>Filters</h3></section>
    <section class="bb-panel"><h3>Selected county</h3></section>
  </div>
</div>
```

Group panels under a heading with [`.bb-section`](page:components/panel). For a map with a side panel, use the [map layout](page:maps/legends-and-panel), which turns the panel into a bottom sheet on phones.

## Breakpoints

Most parts have none: grids wrap when their columns get too narrow. These are the widths where the stylesheet does change something.

| Width | What changes |
| --- | --- |
| up to 480px | A strip of [stats](page:components/stat) becomes a list |
| up to 600px | Growing controls take the full width, charts and maps use their phone height, `.bb-hide-sm` hides |
| up to 640px | A sticky [controls bar](page:components/controls-bar) lets go, panels get less padding |
| 768px and up | The container's gutter grows to 24px |
| up to 56rem (896px) | `.bb-split--main` becomes one column |
| 72rem (1152px) and up | Margin notes move beside the text |

- Check every page at 375px. Nothing should scroll sideways except a table or chart inside its own box.
- Wrap a wide table in `.bb-table-wrap`, so the table scrolls and the page doesn't.
- `.bb-hide-sm` drops a detail on phones. Use it for a tag or a long column that repeats something.
- Keep controls in the same place as the page changes, so a thumb doesn't have to hunt.

```html demo
<p>Llano <span class="bb-muted bb-hide-sm">(preliminary)</span></p>
```

## Sticky things

Pin one thing at a time: the controls of a long explorer, or the table heads, or the list of sections. When a sticky list sits under something else that is pinned, tell it how tall that is with `--bb-toc-top`. Set it on `<html>` and headings can use it too, so a link to a section doesn't land under the bar.

```css
html { --bb-toc-top: 3.5rem; scroll-padding-top: calc(var(--bb-toc-top) + var(--space-4)); }
```

- [Controls bar](page:components/controls-bar): `.bb-controls--sticky`, at the top on wide screens only.
- [On this page](page:components/on-this-page): `.bb-toc--sticky`, a side rail or a row.
- [Table](page:components/table): heads and first column stick inside a scrolling box.

Leaving things off the printed page is covered in [Print and share](page:components/print-and-share).

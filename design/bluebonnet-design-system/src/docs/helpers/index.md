---
title: Helpers
summary: Small functions for the work between the data and the page: numbers as text, the address, files, themes and shapes.
---

These draw nothing. They format, load, remember and measure, so every page does those things the same way. All of them come from one file with no build step and no other library:

```js
import { fmt, loadJSON, urlState } from "./dist/1.2/bluebonnet-report.js";
```

Take what you need and leave the rest. A page that only formats a few numbers needs only `fmt`.

| When you need to | Use | Page |
| --- | --- | --- |
| Write a number, a date or a change | `fmt` | [Format numbers](page:helpers/format-numbers) |
| Put a name from data into HTML | `esc()` | [Format numbers](page:helpers/format-numbers#text-from-data) |
| Give each view its own link | `urlState()` | [View in the address](page:helpers/url-state) |
| Tie controls to your own state | `bindControls()` | [View in the address](page:helpers/url-state#without-the-address) |
| Load a data file | `loadJSON()` | [Load data](page:helpers/load-data) |
| Read a color in script, or redraw when it changes | `cssVar()`, `onThemeChange()`, `onResize()` | [Theme and size](page:helpers/theme-and-size) |
| Scatter dots in a county, or find its middle | `rng()`, `insideRings()`, `ringCentroid()` | [Geometry](page:helpers/geometry) |
| Offer the data as a file, or copy a link | `downloadCSV()`, `copyLink()` | [Copy and download](page:components/copy-and-download) |

Functions that draw something are on that component's page. [Table from rows](page:components/table-from-rows) has `table()`, for one.

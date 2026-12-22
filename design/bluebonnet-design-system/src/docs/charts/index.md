---
title: Charts
summary: Which chart answers which question, and three ways to draw it: plain HTML, TanStack Charts, or your own SVG.
---

## Start with the question

| The reader asks | Open |
| --- | --- |
| How did it change over time? | [Line](page:charts/line), or [area](page:charts/area) when a total and its parts both matter |
| Which places have the most? | [Columns and bars](page:charts/columns-and-bars), or [bars in HTML](page:components/bars) for a short list |
| What is it made of? | [Stacked bar](page:components/stacked-bars) for one total, [stacked columns](page:charts/columns-and-bars#stacked-columns-over-time) for a few |
| What changed between two years? | [Slope or dumbbell](page:charts/slope-and-dumbbell), or [diverging bars](page:components/diverging-bars) for the change alone |
| Do two numbers go together? | [Scatter](page:charts/scatter) |
| Where does the money come from, and where does it go? | [Sankey](page:charts/sankey) |
| Is the pattern the same everywhere? | [Small multiples](page:charts/small-multiples), or a [heat strip](page:charts/heat-strip) for many rows |
| Is this one number going up or down? | [Sparkline](page:charts/sparkline) |
| Where is it? | [Maps](page:maps) |

If the answer is one number, use a [stat](page:components/stat). If readers will look up their own row, use a [table](page:components/table-from-rows).

## Three ways to draw

**Plain HTML.** [Bars](page:components/bars), [stacked bars](page:components/stacked-bars) and [diverging bars](page:components/diverging-bars) are lists with a little CSS. They need no library, long names wrap, and they print well. Use them for up to about fifteen rows with no axis.

**TanStack Charts.** For anything with an axis, a tip or more rows. `bluebonnet-marks.js` has a recipe for each common chart, such as `lineChart()` and `barChart()`, and `chart()` puts it on the page. The page needs an import map for the library. [Install](page:get-started/install) has it to copy.

**Your own SVG.** For a shape none of the recipes draw. [Draw your own SVG](page:charts/hand-drawn) shows how to keep the same axes, colors and tip. [Sankey](page:charts/sankey), [heat strip](page:charts/heat-strip) and [sparkline](page:charts/sparkline) are drawn this way for you, and need no library.

## Every chart

- The title says what was found. The note under it says what is measured, in what unit, where and when. A source line comes last. See [figure](page:charts/figure).
- One y axis. Two units make two charts.
- One series in the story color and the rest gray, unless they all matter equally. See [choosing colors](page:charts/choosing-colors).
- A tip and a data table. `figureData()` writes the table and the PNG and CSV buttons.
- Colors are tokens, so charts follow the theme and palette without being drawn again. Try the switches at the top of this page.

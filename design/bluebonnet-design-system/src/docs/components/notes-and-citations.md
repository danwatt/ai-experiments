---
title: Notes and citations
summary: Side notes, footnote markers, numbers that link to their source, and the mark for an estimate.
keywords: margin note, sidenote, footnote, endnote, reference, citation, superscript, estimate, est., source link
classes: bb-margin, bb-fn, bb-cite, bb-est
js: bluebonnet-report.js: footnotes
react: Cite
related: components/sources, components/source-cells, components/report-layout, patterns/cite-sources, patterns/estimates-and-gaps
---

```html thumb
<div style="width:14rem;font:var(--text-small)"><div style="margin:0">Texas had 29.1 million people<sup class="bb-fn"><a>1</a></sup> and <a class="bb-cite">254 counties</a>.</div><span class="bb-margin" style="margin-bottom:0;font:var(--text-caption)"><b>Counted</b> on April 1.</span></div>
```

```html demo open
<div id="noted">
  <p>Texas had 29.1 million people on the day of the 2020 census,<sup class="bb-fn"><a href="#src-2020"></a></sup> up from <a class="bb-cite" href="https://data.census.gov/table/DECENNIALPL2010.P1">25,145,561</a> ten years before.<sup class="bb-fn"><a href="#src-2010"></a></sup>
    <span class="bb-margin"><b>Census day</b> is April 1. People are counted where they usually live, so students count in their college town.</span></p>
  <ol class="bb-sources">
    <li id="src-2010">U.S. Census Bureau, <a href="https://data.census.gov/table/DECENNIALPL2010.P1">2010 Census, table P1</a>.</li>
    <li id="src-2020">U.S. Census Bureau, <a href="https://data.census.gov/table/DECENNIALPL2020.P1">2020 Census, table P1</a>.</li>
  </ol>
</div>
```
```js run
import { footnotes } from "./dist/1.2/bluebonnet-report.js";

footnotes(document.getElementById("noted")); // or footnotes() for the whole page
```
```jsx
<p>Texas had 29.1 million people on the day of the 2020 census<Cite source="src-2020" n={2} />.</p>
<Sources items={[
  { id: "src-2010", title: "2010 Census, table P1", href: "https://data.census.gov/table/DECENNIALPL2010.P1" },
  { id: "src-2020", title: "2020 Census, table P1", href: "https://data.census.gov/table/DECENNIALPL2020.P1" },
]} />
```

## When to use

- **Footnote marker:** a statement or a figure that rests on a source in the [list](page:components/sources) at the end.
- **Cited number:** the number is the thing to check, and one click should show it at the source.
- **Margin note:** a definition or an aside that helps some readers and would slow the rest.
- **Estimate:** any number in the text that wasn't counted or reported.

## When not to use

- For many numbers in a table. Use [source cells](page:components/source-cells), which show the source on hover and link on click.
- For the source of a chart. Put it in the chart's [source line](page:charts/figure).
- For something the reader needs to follow the argument. Put it in the paragraph, not in a note.
- For a limit of the data. Use a [caveat](page:components/caveat).

## Footnote markers

Write the marker as a `<sup class="bb-fn">` around an empty link to the source's id. `footnotes()` gives each marker the number its source has in the list, not the order of the markers, so the numbers match the list even if you reorder it. It also adds a ↩ link from each source back to the first place that uses it.

- Put the marker after the punctuation.
- Use the same id twice for the same source. Both markers get the same number.
- Call it once, after any script has filled in the text. A second call on another part of the page would repeat the ids it gives to markers.
- The React `Cite` doesn't work out the number. Pass the source's place in the list as `n`.
- Without a script, write the number in the link yourself.

## Cited number

`.bb-cite` makes the number itself the link, in the color of the text with a dotted underline. Link to the page, table or PDF page that shows it.

```html demo
<p>Tarrant County had <a class="bb-cite" href="https://data.census.gov/table/DECENNIALPL2020.P1?g=050XX00US48439">2,110,640</a> people in 2020.</p>
```

## Margin notes

Put a `<span class="bb-margin">` last in its paragraph. Inside a [report](page:components/report-layout) on a screen 72rem or wider it moves to the right margin, level with the top of the paragraph. On a narrower screen, and anywhere outside a report, it is an indented aside under the paragraph, as in the example at the top.

- Keep it to two or three sentences. A long note runs past its paragraph and into the next note.
- One per paragraph.
- A bold word or two at the start says what it is about.
- Its paragraph has to be as wide as the text column. A note in a table cell or a narrow box would land in the wrong place.

## Estimates

`.bb-est` sets an estimated number in italics with a dotted underline. In a table put it on the cell, where it is italic and muted. Write "est." or "about" beside it as well.

```html demo
<p>Texas had <span class="bb-est">about 31.3 million</span> people in July 2024, a Census Bureau estimate.</p>
<div class="bb-table-wrap"><table class="bb-table bb-table--compact bb-table--unnumbered" style="max-width: 24rem">
  <thead><tr><th scope="col">Year</th><th scope="col" class="bb-num">People</th></tr></thead>
  <tbody>
    <tr><th scope="row">2020</th><td class="bb-num">29,145,505</td></tr>
    <tr><th scope="row">2024 <span class="bb-badge bb-badge--sm bb-badge--prelim">est.</span></th><td class="bb-num bb-est">31,290,831</td></tr>
  </tbody>
</table></div>
```

[Estimates and gaps](page:patterns/estimates-and-gaps) covers the same thing in charts and legends.

## Accessibility

- `footnotes()` and `Cite` give each marker the name "Source 2", so it isn't read as a loose number. A marker written by hand needs its own `aria-label`.
- The ↩ link is named "Back to text".
- A margin note is read at the end of its paragraph, where it stands in the source.
- Italics and underlines aren't read aloud. The word "est." or "about" carries the meaning.

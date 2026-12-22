---
title: Badge
summary: A word or two that marks a status, a category, a party or a preliminary number.
keywords: tag, label, pill, status, count, preliminary, estimate, democrat, republican, party
classes: bb-badge
react: Badge
related: components/chips, components/table, patterns/estimates-and-gaps, patterns/party-results
---

```html thumb
<div class="row" style="justify-content:center;gap:8px;max-width:13rem"><span class="bb-badge bb-badge--success"><span class="bb-badge__dot"></span>Open</span><span class="bb-badge bb-badge--danger"><span class="bb-badge__dot"></span>Closed</span><span class="bb-badge bb-badge--prelim">Prelim</span><span class="bb-badge bb-badge--highlight">New</span><span class="bb-badge bb-badge--rep">REP</span><span class="bb-badge bb-badge--dem">DEM</span></div>
```

```html demo row
<span class="bb-badge bb-badge--success"><span class="bb-badge__dot"></span>Open</span>
<span class="bb-badge bb-badge--warning"><span class="bb-badge__dot"></span>High water</span>
<span class="bb-badge bb-badge--danger"><span class="bb-badge__dot"></span>Road closed</span>
```
```jsx
<Badge tone="success" dot>Open</Badge>
<Badge tone="warning" dot>High water</Badge>
<Badge tone="danger" dot>Road closed</Badge>
```

## When to use

- To show the state of a thing in a list, a table or a heading: open, closed, passed, failed.
- To mark a number as preliminary or estimated where it appears.
- To name a party beside a candidate, a member or a bill.
- For a count beside a link in a [side navigation](page:components/side-nav).

## When not to use

- For something to press. A badge has no click. Use a [chip](page:components/chips) or a [button](page:components/button).
- For a sentence. One to three words is the limit. Use a [notice](page:components/notice).
- On every row of a table with the same word. Say it once in the note above the table.

## Variants

### Status

`success`, `warning` and `danger` take a dot, and the words name the state. Color alone fails for a reader who can't tell red from green, and in bright sun.

```html demo row
<span class="bb-badge bb-badge--success"><span class="bb-badge__dot"></span>Passed</span>
<span class="bb-badge bb-badge--danger"><span class="bb-badge__dot"></span>Failed</span>
<span class="bb-badge bb-badge--neutral">Not yet voted</span>
```

### Category

Four colors from the palette and a gray, for kinds of things and for "New" or "Featured". They carry no judgment, so don't use them for a status. The older flower names (`--bluebonnet`, `--paintbrush`, `--firewheel`, `--winecup`) still work.

```html demo row
<span class="bb-badge bb-badge--brand">Reservoir</span>
<span class="bb-badge bb-badge--accent">Featured</span>
<span class="bb-badge bb-badge--highlight">New</span>
<span class="bb-badge bb-badge--accent-2">River</span>
<span class="bb-badge bb-badge--neutral">Archived</span>
```
```jsx
<Badge tone="brand">Reservoir</Badge>
<Badge tone="accent">Featured</Badge>
<Badge tone="highlight">New</Badge>
<Badge tone="accent-2">River</Badge>
<Badge>Archived</Badge>
```

### Preliminary

A dashed edge and no fill, the same mark charts use for uncertain values. Put it beside the number or in the row's heading. Say what makes the number preliminary in the note under the table.

```html demo
<p>Texas had 31.3 million residents in 2024 <span class="bb-badge bb-badge--prelim">Estimate</span>, up from a count of 29.1 million in 2020.</p>
```

### Party

`--dem` and `--rep` are the same blue and red in every palette. Always write the letter or the word. Don't use chart colors for a party, since those change with the palette. Add `--solid` for a filled letter in a dense table.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--unnumbered">
  <thead><tr><th scope="col">Governor, 2022</th><th scope="col">Party</th><th scope="col" class="bb-num">Votes</th><th scope="col" class="bb-num">Share</th></tr></thead>
  <tbody>
    <tr><th scope="row">Greg Abbott</th><td><span class="bb-badge bb-badge--rep">REP</span></td><td class="bb-num">4,437,099</td><td class="bb-num">54.8%</td></tr>
    <tr><th scope="row">Beto O'Rourke</th><td><span class="bb-badge bb-badge--dem">DEM</span></td><td class="bb-num">3,553,656</td><td class="bb-num">43.9%</td></tr>
  </tbody>
</table></div>
```

```html demo row
<span class="bb-badge bb-badge--sm bb-badge--rep bb-badge--solid">R</span>
<span class="bb-badge bb-badge--sm bb-badge--dem bb-badge--solid">D</span>
```

### In a table cell or a bar label

`--sm` is a light tag that sits after a name without making the row taller.

```html demo
<div class="bb-table-wrap"><table class="bb-table bb-table--compact bb-table--unnumbered">
  <thead><tr><th scope="col">Campus</th><th scope="col" class="bb-num">Students</th></tr></thead>
  <tbody>
    <tr><th scope="row">Lincoln Elementary <span class="bb-badge bb-badge--sm bb-badge--neutral">CEP</span></th><td class="bb-num">512</td></tr>
    <tr><th scope="row">Travis Middle</th><td class="bb-num">788 <span class="bb-badge bb-badge--sm bb-badge--prelim">est.</span></td></tr>
  </tbody>
</table></div>
```

Made-up campuses. CEP is the federal program that serves free meals to every student at a school.

## Accessibility

- A screen reader reads only the words, so the words must carry the meaning. The dot is decoration.
- Abbreviations such as REP and CEP need the full word somewhere near: a column head, a note, or an `<abbr title>`.
- Text is at least 4.5:1 on its tint in every palette, in light and dark.

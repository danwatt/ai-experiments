---
title: Notice
summary: One muted line about what is on screen right now, such as what the filters leave out.
keywords: note, hint, filter note, hidden rows, banner, provisional
classes: bb-notice
related: components/alert, components/controls-bar, components/caveat, patterns/filter-a-chart
---

```html thumb
<div style="width:14rem"><div class="bb-notice"><b>111 counties</b> hidden: they grew.</div><div class="bb-notice bb-notice--warning">2025 is an estimate.</div></div>
```

```html demo
<p class="bb-notice"><b>8 counties</b> have fewer than 1,000 residents, so one family moving away shows up in the rate.</p>
```

## When to use

- Under a row of controls, to say what the current choice hides, adds or changes.
- To say that the period on screen starts late or stops early.
- For up to three such lines at once. They stack without shouting.

## When not to use

- When something failed or needs an answer. Use an [alert](page:components/alert).
- For a limit of the data that holds whatever the filters say. Use a [caveat](page:components/caveat).
- For a dated change to the report. Use an [update](page:components/caveat#update-and-correction).
- When the chart is blank because of the choice. Say so in the chart's place with an [empty state](page:components/empty-state).

## Variants

### Warning

`--warning` is for a view that shows something provisional or odd. The edge takes the warning color and the text turns to ink.

```html demo
<p class="bb-notice">Showing 12 of 254 counties. <b>Loving County</b> is always included.</p>
<p class="bb-notice bb-notice--warning"><b>2021 to 2024</b> are Census Bureau estimates, not a count.</p>
```

### Under a filter

Keep an empty, hidden notice under the controls. Fill it and show it when the choice calls for one.

```html demo
<label class="bb-choice"><input type="checkbox" id="only-large"><span class="bb-choice__text">Only counties over 1 million people</span></label>
<p class="bb-notice" id="large-note" role="status"></p>
```
```js run
const box = document.getElementById("only-large"), note = document.getElementById("large-note");
function draw() {
  note.hidden = !box.checked;
  note.innerHTML = box.checked ? "<b>248 counties</b> are hidden. The six left hold 47% of the state's population." : "";
}
box.addEventListener("change", draw);
draw();
```

## Accessibility

- A notice that changes with a control should have `role="status"`, so the change is read out. Leave the role off one that never changes.
- Put the words that matter in the text. The edge color is only a second cue.

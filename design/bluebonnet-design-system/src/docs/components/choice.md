---
title: Checkbox and radio
nav: Checkbox and radio
summary: On or off, or one of a short list, with the whole line as the target.
keywords: checkbox, radio button, switch, toggle, option, tick box, choice
classes: bb-choice
react: Choice
related: components/segmented, components/chips, components/select, components/controls-bar
---

```html thumb
<div style="display:grid;gap:var(--space-2)"><label class="bb-choice"><input type="checkbox" checked tabindex="-1"><span class="bb-choice__text">Show estimates</span></label><label class="bb-choice"><input type="radio" checked tabindex="-1"><span class="bb-choice__text">Peak</span></label><label class="bb-choice"><input type="radio" tabindex="-1"><span class="bb-choice__text">Budding</span></label></div>
```

```html demo open stack
<label class="bb-choice"><input type="checkbox" checked><span class="bb-choice__text">Show preliminary counties</span></label>
<label class="bb-choice"><input type="checkbox"><span class="bb-choice__text">Include unopposed races</span></label>
```
```jsx
<Choice label="Show preliminary counties" defaultChecked />
<Choice label="Include unopposed races" />
```

## When to use

- A checkbox for one setting that is on or off, or for several that don't depend on each other.
- Radio buttons in a form, for one choice from two to six options.

## When not to use

- For one of a few options above a chart. Use a [segmented control](page:components/segmented), which takes one line.
- For a long list. Use a [select](page:components/select) or a [search](page:components/search).
- For many filters that can all be on. [Chips](page:components/chips) take less room.
- To do something at once, such as delete. Use a [button](page:components/button).

There is no separate switch. A checkbox does the same job and everyone knows it.

## One of a set

Give every radio the same `name`, and put them in a `<fieldset>` with a `<legend>` that asks the question. Start with one picked, unless a wrong default would do harm.

```html demo
<fieldset style="border: 0; margin: 0; padding: 0">
  <legend class="bb-field__label" style="padding: 0; margin-bottom: var(--space-2)">Bloom stage</legend>
  <label class="bb-choice"><input type="radio" name="stage" value="budding"><span class="bb-choice__text">Budding</span></label>
  <label class="bb-choice"><input type="radio" name="stage" value="peak" checked><span class="bb-choice__text">Peak</span></label>
  <label class="bb-choice"><input type="radio" name="stage" value="seed"><span class="bb-choice__text">Gone to seed</span></label>
</fieldset>
```
```jsx
<div role="radiogroup" aria-label="Bloom stage">
  <Choice type="radio" name="stage" value="budding" label="Budding" />
  <Choice type="radio" name="stage" value="peak" label="Peak" defaultChecked />
  <Choice type="radio" name="stage" value="seed" label="Gone to seed" />
</div>
```

## With a hint

The hint says what the setting does when the label can't.

```html demo
<label class="bb-choice"><input type="checkbox" checked><span class="bb-choice__text">Email me when peak bloom is reported</span><span class="bb-choice__hint">At most one email a week, March to May.</span></label>
```
```jsx
<Choice label="Email me when peak bloom is reported" hint="At most one email a week, March to May." defaultChecked />
```

## Disabled

```html demo stack
<label class="bb-choice"><input type="checkbox" disabled><span class="bb-choice__text">Satellite greenness</span></label>
<label class="bb-choice"><input type="checkbox" checked disabled><span class="bb-choice__text">Field reports</span></label>
```

## Writing

- Say what happens when it is on: "Email me when…", not "Don't email me".
- Sentence case, no period. Keep it to a line.

## Accessibility

- The input is the browser's own, so Space toggles a checkbox and the arrow keys move between radios.
- The `<label>` wraps the input: a click anywhere on the line counts, and the name needs no `for`.
- The hint is inside the label, so a screen reader reads it as part of the name. Keep it short.
- For an on or off setting that takes effect at once, you may add `role="switch"` to the checkbox. It looks the same and is read as "on" or "off".

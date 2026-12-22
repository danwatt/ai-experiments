---
title: Select
summary: A native dropdown in the same frame as a field, for one choice from a short fixed list.
keywords: dropdown, picker, menu, options, combo
classes: bb-select
react: Select
related: components/segmented, components/search, components/field, components/year-picker
---

```html thumb
<div class="bb-field" style="width:12rem"><span class="bb-field__label">Metro area</span><select class="bb-field__control bb-select" tabindex="-1" aria-label="Metro area"><option>San Antonio</option></select></div>
```

```html demo open
<div class="bb-field">
  <label class="bb-field__label" for="metro">Metro area</label>
  <select class="bb-field__control bb-select" id="metro">
    <option>Austin</option>
    <option>Dallas–Fort Worth</option>
    <option>El Paso</option>
    <option>Houston</option>
    <option>San Antonio</option>
  </select>
</div>
```
```jsx
<Select label="Metro area"
  options={["Austin", "Dallas–Fort Worth", "El Paso", "Houston", "San Antonio"]} />
```

## When to use

- For one choice from about four to twelve options the reader can name.
- In a tight [controls bar](page:components/controls-bar), where the options don't need to be seen side by side.

## When not to use

- For two to six short options. A [segmented control](page:components/segmented) shows them all, and picking takes one click. In a form, use [radio buttons](page:components/choice).
- For a long list, such as 254 counties. Use a [search with suggestions](page:components/search).
- For actions or links. A select only sets a value.

## Nothing picked yet

A hidden, disabled first option asks for a choice without being one. It isn't a label, so keep the label. The hint and the error work as they do on a [field](page:components/field).

```html demo
<div class="bb-field">
  <label class="bb-field__label" for="county">County</label>
  <select class="bb-field__control bb-select" id="county" aria-describedby="county-hint">
    <option value="" disabled selected hidden>Choose a county</option>
    <option>Blanco</option>
    <option>Burnet</option>
    <option>Gillespie</option>
    <option>Llano</option>
  </select>
  <p class="bb-field__hint" id="county-hint">Where you saw the bloom.</p>
</div>
```
```jsx
<Select label="County" placeholder="Choose a county" hint="Where you saw the bloom."
  options={["Blanco", "Burnet", "Gillespie", "Llano"]} />
```

## Groups

Use `<optgroup>` when the options come in kinds. The browser draws the headings.

```html demo
<div class="bb-field">
  <label class="bb-field__label" for="race">Race</label>
  <select class="bb-field__control bb-select" id="race">
    <optgroup label="Statewide"><option>Governor</option><option>U.S. Senator</option></optgroup>
    <optgroup label="Tarrant County"><option>County judge</option><option>District clerk</option></optgroup>
  </select>
</div>
```
```jsx
<Select label="Race">
  <optgroup label="Statewide"><option>Governor</option><option>U.S. Senator</option></optgroup>
  <optgroup label="Tarrant County"><option>County judge</option><option>District clerk</option></optgroup>
</Select>
```

## Order and width

- Sort by what the reader looks for: names A to Z, years newest first, sizes in order.
- A select fills its box. In a controls bar it takes the width of its longest option, so keep options short.

## Accessibility

- It is the browser's own control: arrow keys, typing to jump and the phone's picker all work.
- Give it a `<label for>`, or an `aria-label` when a neighbor's label covers both, as in [2010] to [2025].
- Redrawing on `change` is fine. Don't move the page or the focus.

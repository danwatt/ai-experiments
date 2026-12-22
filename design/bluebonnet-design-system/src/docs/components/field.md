---
title: Field
summary: A labeled text input, number or textarea, with a hint and room for an error.
keywords: input, text box, textarea, form, validation, error message, number
classes: bb-field
react: Field
related: components/select, components/choice, components/search, components/controls-bar
---

```html thumb
<div class="bb-field" style="width:12rem"><span class="bb-field__label">Patch size (acres)</span><input class="bb-field__control" value="2.5" tabindex="-1" aria-label="Patch size"><p class="bb-field__hint">An estimate is fine.</p></div>
```

```html demo open
<div class="bb-field">
  <label class="bb-field__label" for="acres">Patch size (acres)</label>
  <input class="bb-field__control" id="acres" inputmode="decimal" placeholder="2.5" aria-describedby="acres-hint">
  <p class="bb-field__hint" id="acres-hint">Use acres, like 2.5. An estimate is fine.</p>
</div>
```
```jsx
<Field label="Patch size (acres)" inputMode="decimal" placeholder="2.5"
  hint="Use acres, like 2.5. An estimate is fine." />
```

## When to use

- When the reader types something only they know: a size, a name, a note.
- For a number that has to be exact. A [slider](page:components/slider) is for trying values.

## When not to use

- For a value from a known list. Use a [select](page:components/select), or a [search with suggestions](page:components/search) when the list is long.
- To filter a table or chart. A [search field](page:components/search) has the magnifier, and a [controls bar](page:components/controls-bar) holds it.
- For yes or no. Use a [checkbox](page:components/choice).

## With an error

Leave the button on and say what is wrong when the reader tries. The message says how to fix it, and the hint stays. Type a number above 0 to clear this one.

```html demo
<div class="bb-field bb-field--invalid" id="size">
  <label class="bb-field__label" for="size-in">Patch size (acres)</label>
  <input class="bb-field__control" id="size-in" inputmode="decimal" value="0" aria-invalid="true" aria-describedby="size-hint size-err">
  <p class="bb-field__hint" id="size-hint">Use acres, like 2.5.</p>
  <p class="bb-field__error" id="size-err"><svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm.9 12.6H9.1v-1.8h1.8Zm0-3.2H9.1V5.6h1.8Z"/></svg>Enter a number above 0.</p>
</div>
```
```js run
const field = document.getElementById("size"), input = document.getElementById("size-in"), error = document.getElementById("size-err");
input.addEventListener("input", () => {
  const bad = !(parseFloat(input.value) > 0);
  field.classList.toggle("bb-field--invalid", bad);
  error.hidden = !bad;
  input.setAttribute("aria-invalid", String(bad));
});
```
```jsx
<Field label="Patch size (acres)" inputMode="decimal" hint="Use acres, like 2.5."
  value={acres} onChange={(e) => setAcres(e.target.value)}
  error={parseFloat(acres) > 0 ? undefined : "Enter a number above 0."} />
```

## Longer text

Use a `<textarea>` for anything longer than a sentence. The reader can drag it taller.

```html demo
<div class="bb-field">
  <label class="bb-field__label" for="notes">What did you see?</label>
  <textarea class="bb-field__control" id="notes" rows="3"></textarea>
</div>
```
```jsx
<Field label="What did you see?" multiline rows={3} />
```

## In a row

A field fills its box. `bb-field__control--inline` gives it a width of its own, so it can sit beside a count or a button. Set `--bb-field-w` to change it. On phones it takes the full width.

```html demo row
<input class="bb-field__control bb-field__control--inline" type="number" aria-label="Rows to show" value="25" min="5" max="254" style="--bb-field-w: 6rem">
<span>of 254 counties</span>
```

## Disabled

A disabled field can't be read by keyboard. Prefer leaving it out, or show the value as text.

```html demo
<div class="bb-field">
  <label class="bb-field__label" for="route">Route</label>
  <input class="bb-field__control" id="route" value="Set by the county" disabled>
</div>
```

## Writing

- The label names the thing: "Patch size (acres)". Put the unit there.
- A placeholder is an example, never the label. It is gone once someone types.
- Put the format in the hint before anyone types, not only in the error.
- An error says how to fix it: "Enter a number above 0", not "Invalid value".

## Accessibility

- Every control needs a `<label for>`. The React component makes the ids when you don't pass one.
- Link the hint and the error with `aria-describedby`, and set `aria-invalid="true"` while there is an error.
- The error has an icon and words, so it doesn't depend on red.
- Type is 16px, so phones don't zoom in on focus. Set `inputmode` or `type` to bring up the right keyboard.

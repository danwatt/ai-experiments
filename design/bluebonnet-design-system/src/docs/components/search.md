---
title: Search
summary: A field with a magnifier, to filter what is on the page or to pick one thing from hundreds.
keywords: combobox, autocomplete, typeahead, suggestions, filter, county picker, find
classes: bb-search, bb-combobox
js: bluebonnet-report.js: combobox
related: components/select, components/field, components/controls-bar, patterns/filter-a-chart
---

```html thumb
<div style="width:12rem"><input class="bb-field__control bb-search" value="Tar" tabindex="-1" aria-label="County"><ul class="bb-combobox__list" style="position:static;margin-top:4px;box-shadow:none;font-size:13px"><li aria-selected="true" style="padding:2px 12px"><span><mark>Tar</mark>rant</span></li></ul></div>
```

```html demo
<label class="bb-control__label" for="find">Show one county</label>
<input class="bb-field__control bb-search bb-field__control--inline" id="find" type="text" placeholder="All counties">
<p id="found" role="status">Showing all counties.</p>
```
```js run
import { combobox, fmt } from "./dist/1.2/bluebonnet-report.js";

const counties = [["Harris", 4731145], ["Dallas", 2613539], ["Tarrant", 2110640], ["Bexar", 2009324], ["Travis", 1290188],
  ["Collin", 1064465], ["Denton", 906422], ["Hidalgo", 870781], ["El Paso", 865657], ["Fort Bend", 822779],
  ["Montgomery", 620443], ["Williamson", 609017], ["Cameron", 421017], ["Brazoria", 372031], ["Bell", 370647],
].map(([name, people]) => ({ name, people }));
const say = (text) => { document.getElementById("found").textContent = text; };

combobox(document.getElementById("find"), {
  items: counties,                       // in the order matches should appear: largest first
  label: (c) => c.name,
  normalize: (q) => q.replace(/ county$/, ""),
  clearLabel: "Show all counties",
  onPick: (c) => say(`${c.name} County: ${fmt.num(c.people)} people in 2020.`),
  onClear: () => say("Showing all counties."),
});
```

## When to use

- `combobox()` to pick one thing from many: a county, a district, a school, a power plant.
- A plain search field to filter the rows or cards on the page as the reader types.
- Beside every [county map](page:maps/base-map). Areas on a map aren't keyboard stops, so the search is how a keyboard picks one.

## When not to use

- For six options or fewer. Use a [segmented control](page:components/segmented).
- For a short fixed list a reader can scan. Use a [select](page:components/select).
- For free text that isn't a search. Use a [field](page:components/field).

Don't use a `<datalist>` for suggestions. Many browsers never show it, and it can't put the likeliest match first or show a second column.

## With a second column

`meta` puts a short text at the right of each suggestion: one number or place that tells similar names apart. `bb-combobox--wide` on the box lets the list run wider than a short field. With `clearable: false` something is always picked, and `set()` shows the first pick without calling `onPick`.

```html demo
<div class="bb-control"><label class="bb-control__label" for="versus">Compare Tarrant with</label>
  <div class="bb-combobox bb-combobox--wide" style="width: 11rem"><input class="bb-field__control bb-search" id="versus" type="text"></div></div>
<p id="versus-out" role="status"></p>
```
```js run
import { combobox, fmt } from "./dist/1.2/bluebonnet-report.js";

const others = [["Dallas", 2613539, "Dallas–Fort Worth"], ["Collin", 1064465, "Dallas–Fort Worth"], ["Denton", 906422, "Dallas–Fort Worth"],
  ["Harris", 4731145, "Houston"], ["Fort Bend", 822779, "Houston"], ["Bexar", 2009324, "San Antonio"], ["Travis", 1290188, "Austin"],
].map(([name, people, metro]) => ({ name, people, metro }));
const show = (c) => {
  document.getElementById("versus-out").textContent = `Tarrant had ${fmt.num(2110640)} people in 2020. ${c.name} had ${fmt.num(c.people)}.`;
};
const pick = combobox(document.getElementById("versus"), {
  items: others,
  label: (c) => c.name,
  meta: (c) => `${c.metro} · ${fmt.compact(c.people)}`,
  clearable: false,
  onPick: show,
});
pick.set(others[0]);
show(others[0]);
```

## Filter what's on the page

Use `type="search"` with no suggestions, filter on `input`, and say how many are left.

```html demo
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3)">
  <input class="bb-field__control bb-search bb-field__control--inline" id="q" type="search" autocomplete="off" aria-label="Filter counties" placeholder="Filter counties">
  <span id="q-count" role="status"></span>
</div>
<ul id="q-list"></ul>
```
```js run
import { esc } from "./dist/1.2/bluebonnet-report.js";

const names = ["Bastrop", "Bell", "Bexar", "Blanco", "Brazoria", "Brazos", "Burnet"];
const q = document.getElementById("q");
const draw = () => {
  const hits = names.filter((n) => n.toLowerCase().includes(q.value.trim().toLowerCase()));
  document.getElementById("q-list").innerHTML = hits.map((n) => `<li>${esc(n)}</li>`).join("");
  document.getElementById("q-count").textContent = hits.length ? `${hits.length} of ${names.length}` : `No county matches “${q.value.trim()}”`;
};
q.addEventListener("input", draw);
draw();
```

## How the suggestions work

- Matching ignores case. Names that start with the text come first, then names that contain it, each in the order of `items`.
- An empty field lists the first `limit` items when it takes focus, so put the likeliest first, or pass `defaults`.
- Leaving the field without picking puts the current choice back.
- `items` can be a function, for a list that loads later or changes with another control.
- When the choice comes from somewhere else, such as a click on the map or the address, call `set(item)`. It doesn't call `onPick`.

## Accessibility

- Keep a visible label with `for`. `combobox()` names the list from it.
- Up and Down move through the list, Enter picks, and Escape closes the list and then leaves the field. Enter on an empty field clears the choice.
- `combobox()` sets `role="combobox"`, `aria-expanded`, `aria-controls` and `aria-activedescendant`, so a screen reader hears each suggestion while the focus stays in the field.
- Say the result in a `role="status"` line, because the change is usually somewhere else on the page.

---
title: States, motion and density
nav: States and motion
summary: What hover, focus, on, disabled and error look like on every control, how things move, and the compact size.
keywords: hover, focus ring, active, disabled, loading, invalid, selected, animation, transition, reduced motion, compact, data-density, is-hover, is-focus
classes: states
related: foundations/accessibility, components/button, components/field, foundations/space
---

```css hidden
.st td, .st th { vertical-align: middle; }
.st .bb-field { width: 5.5rem; }
.st :is(td, th) { padding-right: var(--space-3); }
.st .bb-choice { white-space: nowrap; }
```

Every control has these built in. A page doesn't add anything to get them.

## Buttons

<div class="bb-table-wrap"><table class="bb-table bb-table--unnumbered st"><thead><tr><th scope="col">Button</th><th scope="col">Rest</th><th scope="col">Hover</th><th scope="col">Focus</th><th scope="col">Disabled</th><th scope="col">Loading</th></tr></thead>
<tbody>
<tr><th scope="row">Primary</th><td><button class="bb-btn bb-btn--primary" type="button">Save</button></td><td><button class="bb-btn bb-btn--primary is-hover" type="button">Save</button></td><td><button class="bb-btn bb-btn--primary is-focus" type="button">Save</button></td><td><button class="bb-btn bb-btn--primary" type="button" disabled>Save</button></td><td><button class="bb-btn bb-btn--primary bb-btn--loading" type="button" disabled aria-busy="true"><span class="bb-spinner" aria-hidden="true"></span>Saving</button></td></tr>
<tr><th scope="row">Accent</th><td><button class="bb-btn bb-btn--accent" type="button">Save</button></td><td><button class="bb-btn bb-btn--accent is-hover" type="button">Save</button></td><td><button class="bb-btn bb-btn--accent is-focus" type="button">Save</button></td><td><button class="bb-btn bb-btn--accent" type="button" disabled>Save</button></td><td><button class="bb-btn bb-btn--accent bb-btn--loading" type="button" disabled aria-busy="true"><span class="bb-spinner" aria-hidden="true"></span>Saving</button></td></tr>
<tr><th scope="row">Secondary</th><td><button class="bb-btn bb-btn--secondary" type="button">Save</button></td><td><button class="bb-btn bb-btn--secondary is-hover" type="button">Save</button></td><td><button class="bb-btn bb-btn--secondary is-focus" type="button">Save</button></td><td><button class="bb-btn bb-btn--secondary" type="button" disabled>Save</button></td><td><button class="bb-btn bb-btn--secondary bb-btn--loading" type="button" disabled aria-busy="true"><span class="bb-spinner" aria-hidden="true"></span>Saving</button></td></tr>
<tr><th scope="row">Quiet</th><td><button class="bb-btn bb-btn--quiet" type="button">Save</button></td><td><button class="bb-btn bb-btn--quiet is-hover" type="button">Save</button></td><td><button class="bb-btn bb-btn--quiet is-focus" type="button">Save</button></td><td><button class="bb-btn bb-btn--quiet" type="button" disabled>Save</button></td><td><button class="bb-btn bb-btn--quiet bb-btn--loading" type="button" disabled aria-busy="true"><span class="bb-spinner" aria-hidden="true"></span>Saving</button></td></tr>
<tr><th scope="row">Danger</th><td><button class="bb-btn bb-btn--danger" type="button">Save</button></td><td><button class="bb-btn bb-btn--danger is-hover" type="button">Save</button></td><td><button class="bb-btn bb-btn--danger is-focus" type="button">Save</button></td><td><button class="bb-btn bb-btn--danger" type="button" disabled>Save</button></td><td><button class="bb-btn bb-btn--danger bb-btn--loading" type="button" disabled aria-busy="true"><span class="bb-spinner" aria-hidden="true"></span>Saving</button></td></tr>
</tbody></table></div>

## Fields and choices

<div class="bb-table-wrap"><table class="bb-table bb-table--unnumbered st"><thead><tr><th scope="col">Field</th><th scope="col">Rest</th><th scope="col">Hover</th><th scope="col">Focus</th><th scope="col">On</th><th scope="col">Disabled</th><th scope="col">Error</th></tr></thead>
<tbody>
<tr><th scope="row">Input</th><td><span class="bb-field"><input class="bb-field__control" value="Llano" aria-label="County"></span></td><td><span class="bb-field"><input class="bb-field__control is-hover" value="Llano" aria-label="County"></span></td><td><span class="bb-field"><input class="bb-field__control is-focus" value="Llano" aria-label="County"></span></td><td></td><td><span class="bb-field"><input class="bb-field__control" value="Llano" aria-label="County" disabled></span></td><td><span class="bb-field bb-field--invalid"><input class="bb-field__control" value="Llano" aria-label="County" aria-invalid="true"></span></td></tr>
<tr><th scope="row">Select</th><td><span class="bb-field"><select class="bb-field__control bb-select" aria-label="County"><option>Llano</option></select></span></td><td><span class="bb-field"><select class="bb-field__control bb-select is-hover" aria-label="County"><option>Llano</option></select></span></td><td><span class="bb-field"><select class="bb-field__control bb-select is-focus" aria-label="County"><option>Llano</option></select></span></td><td></td><td><span class="bb-field"><select class="bb-field__control bb-select" aria-label="County" disabled><option>Llano</option></select></span></td><td><span class="bb-field bb-field--invalid"><select class="bb-field__control bb-select" aria-label="County" aria-invalid="true"><option>Llano</option></select></span></td></tr>
<tr><th scope="row">Checkbox</th><td><label class="bb-choice"><input type="checkbox"><span class="bb-choice__text">Llano</span></label></td><td><label class="bb-choice is-hover"><input type="checkbox"><span class="bb-choice__text">Llano</span></label></td><td><label class="bb-choice is-focus"><input type="checkbox"><span class="bb-choice__text">Llano</span></label></td><td><label class="bb-choice"><input type="checkbox" checked><span class="bb-choice__text">Llano</span></label></td><td><label class="bb-choice"><input type="checkbox" disabled><span class="bb-choice__text">Llano</span></label></td><td></td></tr>
<tr><th scope="row">Radio</th><td><label class="bb-choice"><input type="radio"><span class="bb-choice__text">Llano</span></label></td><td><label class="bb-choice is-hover"><input type="radio"><span class="bb-choice__text">Llano</span></label></td><td><label class="bb-choice is-focus"><input type="radio"><span class="bb-choice__text">Llano</span></label></td><td><label class="bb-choice"><input type="radio" checked><span class="bb-choice__text">Llano</span></label></td><td><label class="bb-choice"><input type="radio" disabled><span class="bb-choice__text">Llano</span></label></td><td></td></tr>
</tbody></table></div>

## Navigation

<div class="bb-table-wrap"><table class="bb-table bb-table--unnumbered st"><thead><tr><th scope="col">Navigation</th><th scope="col">Rest</th><th scope="col">Hover</th><th scope="col">Focus</th><th scope="col">On</th><th scope="col">Disabled</th></tr></thead>
<tbody>
<tr><th scope="row">Tab</th><td><span role="tablist" aria-label="Sample"><button class="bb-tabs__tab" type="button" role="tab" aria-selected="false">Sightings</button></span></td><td><span role="tablist" aria-label="Sample"><button class="bb-tabs__tab is-hover" type="button" role="tab" aria-selected="false">Sightings</button></span></td><td><span role="tablist" aria-label="Sample"><button class="bb-tabs__tab is-focus" type="button" role="tab" aria-selected="false">Sightings</button></span></td><td><span role="tablist" aria-label="Sample"><button class="bb-tabs__tab" type="button" role="tab" aria-selected="true">Sightings</button></span></td><td></td></tr>
<tr><th scope="row">Navbar link</th><td><a class="bb-nav__link" href="#navigation">Reports</a></td><td><a class="bb-nav__link is-hover" href="#navigation">Reports</a></td><td><a class="bb-nav__link is-focus" href="#navigation">Reports</a></td><td><a class="bb-nav__link" href="#navigation" aria-current="page">Reports</a></td><td></td></tr>
<tr><th scope="row">Side nav link</th><td><a class="bb-sidenav__link" href="#navigation">Reports</a></td><td><a class="bb-sidenav__link is-hover" href="#navigation">Reports</a></td><td><a class="bb-sidenav__link is-focus" href="#navigation">Reports</a></td><td><a class="bb-sidenav__link" href="#navigation" aria-current="page">Reports</a></td><td></td></tr>
<tr><th scope="row">Page</th><td><button class="bb-page" type="button">3</button></td><td><button class="bb-page is-hover" type="button">3</button></td><td><button class="bb-page is-focus" type="button">3</button></td><td><button class="bb-page" type="button" aria-current="page">3</button></td><td><button class="bb-page" type="button" disabled>3</button></td></tr>
<tr><th scope="row">Chip</th><td><button class="bb-chip" type="button">County</button></td><td><button class="bb-chip is-hover" type="button">County</button></td><td><button class="bb-chip is-focus" type="button">County</button></td><td><button class="bb-chip" type="button" aria-pressed="true">County</button></td><td><button class="bb-chip" type="button" disabled>County</button></td></tr>
</tbody></table></div>

- **Hover** darkens a fill to its deep color, or tints a quiet control with the soft one.
- **Focus** is a solid 2px brand outline, 2px off the control. It reads at 3 to 1 or better on every surface. Never remove it.
- **On** always has more than a color: a rule, an edge or a weight.
- **Disabled** is half as strong, with a "not allowed" pointer. Say nearby why it is disabled.

The browser's own controls and anything with a `tabindex` get the focus ring too. If your CSS has taken it away from something, put it back:

```css
.my-control:focus-visible { outline: var(--focus-ring); outline-offset: var(--focus-offset); }
```

## Showing a state

`.is-hover` and `.is-focus` draw a state without a pointer or keyboard, for documentation and visual tests. That's how the tables above are made. On a [stat](page:components/stat), a [bar](page:components/bars) or a [small multiple](page:charts/small-multiples), `.is-focus` means something else: the one the page is about.

```html demo row
<button class="bb-btn bb-btn--primary is-hover" type="button">Save</button>
<button class="bb-btn bb-btn--primary is-focus" type="button">Save</button>
```

## Motion

Colors change over 120ms. A dialog, a toast and a hint appear in under 200ms. Nothing else on the page moves on its own, apart from a spinner while something loads.

When the reader's system asks for less motion, the stylesheet turns transitions and animations off for the whole page, including yours. Scripts have to ask for themselves:

```js
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
```

A running explainer needs a way to stop it. The [player](page:explainers/player) has one.

## Density

`data-density="compact"` on `<html>`, or on any part of the page, makes controls 32px tall instead of 40px, and tightens tables, fields and figures. Use it for a tool with many controls, mostly on a desktop. Leave reports and anything for a phone at the normal size: small targets are hard to hit.

```html demo
<div data-density="compact" class="bb-controls">
  <div class="bb-control">
    <label class="bb-field__label" for="dens-county">County</label>
    <select class="bb-field__control bb-select" id="dens-county"><option>Llano</option><option>Burnet</option></select>
  </div>
  <button class="bb-btn bb-btn--secondary" type="button">Reset</button>
</div>
```

For one small button or field, use its own `--sm` class instead.

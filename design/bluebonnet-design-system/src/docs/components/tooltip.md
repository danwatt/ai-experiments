---
title: Tooltip and popover
nav: Tooltip and popover
summary: A tooltip adds a few words to a control. A popover opens a small panel of settings from a button.
keywords: hover, hint, menu, dropdown, popup, filters, title attribute, floating
classes: bb-tooltip, bb-popover
react: Tooltip, Popover
related: components/dialog, charts/tips-and-legends, components/button, components/choice
---

```html thumb
<div style="padding-top:2rem"><span class="bb-tooltip is-hover"><button class="bb-btn bb-btn--secondary bb-btn--icon"><svg class="bb-icon" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button><span class="bb-tooltip__tip">Zoom in</span></span></div>
```

```html demo row
<span class="bb-tooltip">
  <button class="bb-btn bb-btn--secondary bb-btn--icon" type="button" aria-label="Zoom in" aria-describedby="tip-zoom"><svg class="bb-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
  <span class="bb-tooltip__tip" role="tooltip" id="tip-zoom">Or press +</span>
</span>
<span class="bb-tooltip">
  <a class="bb-btn bb-btn--secondary" href="#" aria-describedby="tip-map">Road map</a>
  <span class="bb-tooltip__tip" role="tooltip" id="tip-map">Opens in a new tab</span>
</span>
```
```jsx
<Tooltip text="Or press +"><Button variant="secondary" className="bb-btn--icon" aria-label="Zoom in"><PlusIcon /></Button></Tooltip>
<Tooltip text="Opens in a new tab"><Button variant="secondary">Road map</Button></Tooltip>
```

## When to use

- **Tooltip:** a few extra words for a control, such as its shortcut or what its icon means.
- **Popover:** a few settings that belong to one button and would crowd the page, such as which columns to show.

## When not to use

- For anything the reader has to know. A tooltip doesn't show on a touch screen. Put the words on the page.
- For the values in a chart. Use a [chart tip](page:charts/tips-and-legends).
- For something to read closely or decide. Use a [dialog](page:components/dialog).
- For the setting the page depends on. A closed popover is easy to miss, so keep the main controls on the page.

## Popover

The button opens and closes the panel. Escape closes it and returns to the button, and so does a click anywhere else. Near the right edge of the page add `--end`, so the panel opens to the left and stays on screen.

```html demo
<div style="display: flex; justify-content: space-between; gap: var(--space-3)">
  <div class="bb-popover">
    <button class="bb-btn bb-btn--secondary" type="button" aria-expanded="false" aria-controls="pop-regions">Regions</button>
    <div class="bb-popover__panel" id="pop-regions" role="dialog" aria-label="Regions" hidden>
      <label class="bb-choice"><input type="checkbox" checked><span class="bb-choice__text">Gulf Coast</span></label>
      <label class="bb-choice"><input type="checkbox" checked><span class="bb-choice__text">Hill Country</span></label>
      <label class="bb-choice"><input type="checkbox"><span class="bb-choice__text">Panhandle</span></label>
    </div>
  </div>
  <div class="bb-popover bb-popover--end">
    <button class="bb-btn bb-btn--quiet" type="button" aria-expanded="false" aria-controls="pop-columns">Columns</button>
    <div class="bb-popover__panel" id="pop-columns" role="dialog" aria-label="Columns" hidden>
      <label class="bb-choice"><input type="checkbox" checked><span class="bb-choice__text">Population</span></label>
      <label class="bb-choice"><input type="checkbox"><span class="bb-choice__text">Square miles</span></label>
    </div>
  </div>
</div>
```
```js run
document.querySelectorAll(".bb-popover > button").forEach((button) => {
  const pop = button.parentElement, panel = button.nextElementSibling;
  const set = (open) => { panel.hidden = !open; button.setAttribute("aria-expanded", String(open)); };
  button.addEventListener("click", () => set(panel.hidden));
  document.addEventListener("pointerdown", (e) => { if (!pop.contains(e.target)) set(false); });
  pop.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { set(false); button.focus(); } });
});
```
```jsx
<Popover label="Regions">
  <Choice label="Gulf Coast" defaultChecked />
  <Choice label="Hill Country" defaultChecked />
  <Choice label="Panhandle" />
</Popover>
<Popover label="Columns" align="end" variant="quiet">…</Popover>
```

Open, they look like this:

```html demo nocode
<div inert style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--space-5) var(--space-10); padding-top: var(--space-8)">
  <span class="bb-tooltip is-hover" style="margin-left: var(--space-6)"><span class="bb-btn bb-btn--secondary">Road map</span><span class="bb-tooltip__tip">Opens in a new tab</span></span>
  <div class="bb-popover" style="flex: 0 0 15rem; margin-bottom: 9rem">
    <span class="bb-btn bb-btn--secondary">Regions</span>
    <div class="bb-popover__panel">
      <label class="bb-choice"><input type="checkbox" checked><span class="bb-choice__text">Gulf Coast</span></label>
      <label class="bb-choice"><input type="checkbox" checked><span class="bb-choice__text">Hill Country</span></label>
      <label class="bb-choice"><input type="checkbox"><span class="bb-choice__text">Panhandle</span></label>
    </div>
  </div>
</div>
```

## Closing a tooltip with Escape

The tip needs no script to show. To let Escape hide it, set `data-dismissed` on the wrapper and take it off again when the pointer or focus comes back. The React `Tooltip` does this for you.

```js run
document.querySelectorAll(".bb-tooltip").forEach((t) => {
  t.addEventListener("keydown", (e) => { if (e.key === "Escape") t.dataset.dismissed = ""; });
  for (const type of ["mouseenter", "focusout"]) t.addEventListener(type, () => { delete t.dataset.dismissed; });
});
```

## Writing the tip

- One short phrase, no period and no links. The reader can't move into a tip to click.
- Don't repeat the label. If the words are the label, show them on the page.

## Accessibility

- The tip shows on keyboard focus as well as hover, so wrap something that takes focus: a button or a link.
- `aria-describedby` on the control names the tip's id, and the tip has `role="tooltip"`. An icon button still needs its own `aria-label`.
- A popover's button carries `aria-expanded` and `aria-controls`. The panel has `role="dialog"` and a name.
- Keep a closed panel `hidden`, so its controls aren't in the tab order.

---
title: Dialog
summary: A box over the page that asks for one decision before anything else happens.
keywords: modal, confirm, popup, overlay, lightbox, showModal
classes: bb-dialog
react: Dialog
related: components/tooltip, components/alert, components/toast, components/source-cells
---

```html thumb
<div style="width:13rem;background:var(--surface-raised);border:var(--border-control);border-radius:var(--radius-lg);box-shadow:var(--shadow-2);padding:12px 14px"><div style="margin:0 0 4px;font:var(--text-ui);font-weight:600">Delete this view?</div><div style="margin:0 0 8px;font:var(--text-caption);color:var(--ink-muted)">You can't undo this.</div><div class="row" style="justify-content:flex-end;gap:6px"><button class="bb-btn bb-btn--quiet bb-btn--sm">Keep</button><button class="bb-btn bb-btn--danger bb-btn--sm">Delete</button></div></div>
```

```html demo
<button class="bb-btn bb-btn--danger" type="button" id="ask-delete">Delete view…</button>
<span id="delete-result" role="status"></span>

<dialog class="bb-dialog" id="delete-view" aria-labelledby="delete-view-title">
  <div class="bb-dialog__head"><h2 class="bb-dialog__title" id="delete-view-title">Delete this saved view?</h2></div>
  <div class="bb-dialog__body"><p>“Tarrant County, 2010 to 2020” will be gone from your list. You can't undo this.</p></div>
  <form class="bb-dialog__foot" method="dialog">
    <button class="bb-btn bb-btn--quiet" value="keep">Keep view</button>
    <button class="bb-btn bb-btn--danger" value="delete">Delete view</button>
  </form>
</dialog>
```
```js run
const dialog = document.getElementById("delete-view");
document.getElementById("ask-delete").addEventListener("click", () => { dialog.returnValue = ""; dialog.showModal(); });
// A click on the dimmed page behind it closes it too.
dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener("close", () => {
  document.getElementById("delete-result").textContent = dialog.returnValue === "delete" ? "View deleted." : "View kept.";
});
```
```jsx
const [open, setOpen] = useState(false);

<Button variant="danger" onClick={() => setOpen(true)}>Delete view…</Button>
<Dialog open={open} onClose={() => setOpen(false)} title="Delete this saved view?"
  actions={<>
    <Button variant="quiet" onClick={() => setOpen(false)}>Keep view</Button>
    <Button variant="danger" onClick={remove}>Delete view</Button>
  </>}>
  <p>“Tarrant County, 2010 to 2020” will be gone from your list. You can't undo this.</p>
</Dialog>
```

```css hidden
/* The docs page takes the bottom margin off the last thing in an example, which would push the dialog down. */
.demo__stage > dialog.bb-dialog:modal { margin: auto; }
```

Open, it looks like this:

```html demo nocode
<div role="img" aria-label="An open dialog titled Delete this saved view, with the buttons Keep view and Delete view" style="padding: var(--space-6) var(--space-4); background: rgb(14 16 22 / .55)">
  <dialog class="bb-dialog" open inert style="position: static; width: min(32rem, 100%); animation: none">
    <div class="bb-dialog__head"><p class="bb-dialog__title">Delete this saved view?</p></div>
    <div class="bb-dialog__body"><p>“Tarrant County, 2010 to 2020” will be gone from your list. You can't undo this.</p></div>
    <div class="bb-dialog__foot">
      <button class="bb-btn bb-btn--quiet" type="button">Keep view</button>
      <button class="bb-btn bb-btn--danger" type="button">Delete view</button>
    </div>
  </dialog>
</div>
```

## When to use

- To confirm something that deletes, sends or can't be undone.
- For a short choice that has to be made before the page goes on.
- For a few details about one thing, opened from it, when leaving the page would lose the reader's place. [Source cells](page:components/source-cells) do this for the source of a number.

## When not to use

- For a message with nothing to decide. Use an [alert](page:components/alert) or a [toast](page:components/toast).
- For filters and settings the reader changes while looking at the page. Use a [popover](page:components/tooltip#popover) or put them on the page.
- For a long form. Give it a page.
- On top of another dialog. One at a time.

## More than a sentence

A long body scrolls between the title and the buttons, which stay in view. The dialog never grows past the window. On a phone it is as wide as the screen, less a margin.

```html demo closed
<button class="bb-btn bb-btn--secondary" type="button" onclick="document.getElementById('about-count').showModal()">About the count</button>
<dialog class="bb-dialog" id="about-count" aria-labelledby="about-count-title">
  <div class="bb-dialog__head"><h2 class="bb-dialog__title" id="about-count-title">About the 2020 count</h2></div>
  <div class="bb-dialog__body" tabindex="0">
    <p>The census counts everyone living in the United States on April 1 of a year ending in 0.</p>
    <p>In 2020 most households answered online, by phone or by mail. Census takers visited the rest. The visits were planned to end on July 31 and ended on October 15.</p>
    <p>The Census Bureau checks its own count with a separate survey. For Texas it found that 1.92% of people were missed.</p>
    <p>The published counts are not adjusted for that. Rates that divide by population, such as crashes per 100,000 people, come out a little high.</p>
  </div>
  <form class="bb-dialog__foot" method="dialog"><button class="bb-btn bb-btn--secondary">Close</button></form>
</dialog>
```

## Writing it

- The title asks for the decision: "Delete this saved view?"
- The body says what will happen, in a sentence or two.
- The buttons repeat the verb: "Delete view", not "OK". The way out says what stays: "Keep view".
- The main action goes last. A destructive one is a danger button, and the way out is quiet.
- End the label of the button that opens a dialog with an ellipsis: "Delete view…"

## Accessibility

- Open it with `showModal()`, not by adding `open`. The browser then keeps focus inside, closes it on Escape, and returns focus to the button that opened it.
- Focus starts on the first thing in the dialog that can take it. With the way out first, a stray Enter deletes nothing.
- Name it with `aria-labelledby` and the id of its title.
- Give a body that scrolls `tabindex="0"`, so arrow keys can scroll it.
- The page behind is dimmed and can't be reached until the dialog closes.
- It fades in over 0.14 seconds, and not at all for readers who ask for less motion.

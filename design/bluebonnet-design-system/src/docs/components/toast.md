---
title: Toast
summary: A short message in the corner about something that just happened and needs no answer.
keywords: snackbar, notification, message, undo, toaster, saved
classes: bb-toast
react: Toast, Toaster
related: components/alert, components/dialog, components/notice
---

```html thumb
<div class="bb-toast bb-toast--success" style="width:14rem;padding:8px 8px 8px 12px;gap:8px"><svg class="bb-toast__icon" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-1.2 11.4L5.4 10l1.1-1.1 2.3 2.3 4.7-4.7 1.1 1.1Z"/></svg><div><div class="bb-toast__title">View saved</div><div class="bb-toast__body">Tarrant County</div></div><button class="bb-toast__close">×</button></div>
```

```html demo
<button class="bb-btn bb-btn--primary" type="button" id="save-view">Save view</button>
<div class="bb-toaster" id="toaster" aria-live="polite"></div>
```
```js run
const toaster = document.getElementById("toaster");
const CHECK = "M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-1.2 11.4L5.4 10l1.1-1.1 2.3 2.3 4.7-4.7 1.1 1.1Z";

function toast(title, body, ms = 6000) {
  if (toaster.children.length >= 3) toaster.firstChild.remove(); // three at most, the oldest goes first
  const el = document.createElement("div");
  el.className = "bb-toast bb-toast--success";
  el.innerHTML = `<svg class="bb-toast__icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="${CHECK}"/></svg>
    <div><p class="bb-toast__title">${title}</p><p class="bb-toast__body">${body}</p></div>
    <button class="bb-toast__close" type="button" aria-label="Dismiss">×</button>`;
  let timer;
  const wait = () => { clearTimeout(timer); timer = setTimeout(() => el.remove(), ms); };
  const hold = () => clearTimeout(timer);
  el.addEventListener("mouseenter", hold);
  el.addEventListener("focusin", hold);
  el.addEventListener("mouseleave", wait);
  el.addEventListener("focusout", wait);
  el.querySelector(".bb-toast__close").addEventListener("click", () => { hold(); el.remove(); });
  toaster.append(el);
  wait();
}
document.getElementById("save-view").addEventListener("click", () => toast("View saved", "Tarrant County, 2010 to 2020."));
```
```jsx
// Keep the toasts in state. The Toaster draws them, times them and tells you when one should go.
const [toasts, setToasts] = useState([]);
const push = (t) => setToasts((list) => [...list.slice(-2), { id: Date.now(), ...t }]);

<Button onClick={() => push({ tone: "success", title: "View saved", message: "Tarrant County, 2010 to 2020." })}>Save view</Button>
<Toaster toasts={toasts} onDismiss={(id) => setToasts((list) => list.filter((t) => t.id !== id))} />
```

The toast shows at the bottom right of the window and leaves after 6 seconds.

## When to use

- To confirm something that finished: saved, copied, sent, deleted.
- To offer a way back for a few seconds, such as Undo.
- For news from the background, such as fresh data that has loaded.

## When not to use

- As the only place an error shows. The reader may not see it in time. Use an [alert](page:components/alert) or the [field](page:components/field), with or without a toast.
- When there is something to decide. Use a [dialog](page:components/dialog).
- When the page already shows the result, such as a row that appears in the table.
- For a copied link. [`copyLink()`](page:components/copy-and-download) says so in the button itself.

## Variants

### Tones

No tone means information. `--success`, `--warning` and `--danger` color the edge and the icon. These are drawn in place; on a page they go inside a `.bb-toaster`.

```html demo stack
<div class="bb-toast bb-toast--success" role="status">
  <svg class="bb-toast__icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-1.2 11.4L5.4 10l1.1-1.1 2.3 2.3 4.7-4.7 1.1 1.1Z"/></svg>
  <div><p class="bb-toast__title">View deleted</p><p class="bb-toast__body">Tarrant County, 2010 to 2020.</p><div class="bb-toast__actions"><button class="bb-btn bb-btn--quiet bb-btn--sm" type="button">Undo</button></div></div>
  <button class="bb-toast__close" type="button" aria-label="Dismiss">×</button>
</div>
<div class="bb-toast bb-toast--warning" role="alert">
  <svg class="bb-toast__icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 2.2 1.6 17h16.8ZM10.9 14.6H9.1v-1.8h1.8Zm0-3H9.1V7.4h1.8Z"/></svg>
  <div><p class="bb-toast__title">The photo has no location</p><p class="bb-toast__body">Add the county by hand before you send it.</p></div>
  <button class="bb-toast__close" type="button" aria-label="Dismiss">×</button>
</div>
<div class="bb-toast bb-toast--danger" role="alert">
  <svg class="bb-toast__icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm.9 12.6H9.1v-1.8h1.8Zm0-3.2H9.1V5.6h1.8Z"/></svg>
  <div><p class="bb-toast__title">Upload failed</p><p class="bb-toast__body">The photo is larger than 20 MB.</p><div class="bb-toast__actions"><button class="bb-btn bb-btn--quiet bb-btn--sm" type="button">Try again</button></div></div>
  <button class="bb-toast__close" type="button" aria-label="Dismiss">×</button>
</div>
```
```jsx
<Toast tone="success" title="View deleted" onDismiss={close} action={{ label: "Undo", onClick: undo }}>Tarrant County, 2010 to 2020.</Toast>
<Toast tone="warning" title="The photo has no location" onDismiss={close}>Add the county by hand before you send it.</Toast>
<Toast tone="danger" title="Upload failed" duration={0} onDismiss={close} action={{ label: "Try again", onClick: retry }}>The photo is larger than 20 MB.</Toast>
```

## How long it stays

- 6 seconds, and the clock stops while the pointer or the focus is on it.
- A failure with a button, such as "Try again", stays until it is dismissed. In React pass `duration={0}`.
- Three at once is the limit. The oldest goes first.
- On a phone a toast is as wide as the screen, less a margin. Toasts are left out of print.

## Accessibility

- Put the empty `.bb-toaster` on the page from the start, with `aria-live="polite"`. A toast added to it is then read out without moving focus.
- `warning` and `danger` toasts take `role="alert"`, which interrupts.
- The × needs `aria-label="Dismiss"`.
- Never put something in a toast that can't be reached another way. A keyboard reader may not get there in time.
- The slide in is dropped for readers who ask for less motion.

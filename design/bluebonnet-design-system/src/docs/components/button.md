---
title: Button
summary: Starts an action on this page. For going somewhere else, use a link.
keywords: submit, save, delete, cta, icon button, loading
classes: bb-btn
react: Button
related: components/segmented, components/chips, components/dialog
---

```html thumb
<div class="row"><button class="bb-btn bb-btn--primary">Save report</button><button class="bb-btn bb-btn--secondary">Export</button></div>
```

```html demo open row
<button class="bb-btn bb-btn--primary" type="button">Save report</button>
<button class="bb-btn bb-btn--secondary" type="button">Export CSV</button>
<button class="bb-btn bb-btn--quiet" type="button">Cancel</button>
```
```jsx
<Button onClick={save}>Save report</Button>
<Button variant="secondary">Export CSV</Button>
<Button variant="quiet">Cancel</Button>
```

## When to use

- To save, send, delete, download, or change what this page shows.
- `primary` for the main action of a view, once per form or dialog.
- `secondary` beside a primary action; `quiet` for cancel and other low-stakes actions.

## When not to use

- To go to another page. Use a link, even if it has to look like a button: `.bb-btn` works on an `<a href>`.
- To pick one of a few options that stay picked. Use a [segmented control](page:components/segmented).
- For a long run of filters. Use [chips](page:components/chips).

## Variants

### Accent and danger

`accent` is for the one action you most want people to notice, such as starting a trip. Use it at most once per screen and never beside a `primary` button. `danger` is only for actions that delete or can't be undone.

```html demo row
<button class="bb-btn bb-btn--accent" type="button">Plan a drive</button>
<button class="bb-btn bb-btn--danger" type="button">Delete report</button>
```
```jsx
<Button variant="accent">Plan a drive</Button>
<Button variant="danger">Delete report</Button>
```

### Small, icon only, toggle

A small button is 32px tall. An icon-only button is square and needs an `aria-label`. A button with `aria-pressed` stays tinted while it is on.

```html demo row
<button class="bb-btn bb-btn--secondary bb-btn--sm" type="button">Copy link</button>
<button class="bb-btn bb-btn--secondary bb-btn--icon" type="button" aria-label="Zoom in"><svg class="bb-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
<button class="bb-btn bb-btn--secondary" type="button" aria-pressed="true">Labels</button>
```

### Loading and disabled

While it works, a loading button shows a spinner and can't be pressed again. Keep the label and let it say what is happening.

```html demo row
<button class="bb-btn bb-btn--primary bb-btn--loading" type="button" aria-busy="true" disabled><span class="bb-spinner" aria-hidden="true"></span>Saving…</button>
<button class="bb-btn bb-btn--primary" type="button" disabled>Save report</button>
```
```jsx
<Button loading>Saving…</Button>
<Button disabled>Save report</Button>
```

## Writing the label

- A verb and its object: "Save report", "Delete sighting". Sentence case, no period.
- Don't disable a button to explain a problem. Leave it on and show the reason in the [field](page:components/field) or an [alert](page:components/alert).

## Accessibility

- Use a real `<button>`; Enter and Space work without any script. Set `type="button"` unless it submits a form.
- Icon-only buttons need an `aria-label` that names the action, not the picture.
- Text on every fill is at least 4.5:1 in every palette. The focus ring shows on keyboard focus only.
- Default buttons are 40px tall. Under 44px, leave space around them on phones.

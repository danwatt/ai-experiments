---
title: Loading
summary: A spinner or gray placeholder shapes that hold the place of something still on its way.
keywords: spinner, skeleton, placeholder, progress, wait, busy, shimmer
classes: bb-spinner, bb-skeleton
react: Spinner, Skeleton
related: components/empty-state, components/button, patterns/empty-and-loading, helpers/load-data
---

```html thumb
<div style="display:flex;align-items:center;gap:14px;width:13rem"><span class="bb-spinner bb-spinner--lg"></span><div style="flex:1"><span class="bb-skeleton" style="width:50%;height:14px"></span><span class="bb-skeleton bb-skeleton--text"></span><span class="bb-skeleton bb-skeleton--text" style="width:70%"></span></div></div>
```

```html demo
<div id="county-card" aria-busy="true" style="min-height: 7rem">
  <span class="bb-skeleton" style="width: 40%; height: 1.4em" aria-hidden="true"></span>
  <span class="bb-skeleton bb-skeleton--text" aria-hidden="true"></span>
  <span class="bb-skeleton bb-skeleton--text" style="width: 60%" aria-hidden="true"></span>
</div>
<button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" id="card-toggle">Finish loading</button>
```
```js run
const card = document.getElementById("county-card"), toggle = document.getElementById("card-toggle"), blank = card.innerHTML;
toggle.addEventListener("click", () => {
  const done = card.getAttribute("aria-busy") === "true";
  card.setAttribute("aria-busy", String(!done));
  card.innerHTML = done ? "<h3 style='margin-top: 0'>Tarrant County</h3><p>2,110,640 people in 2020, up 17% from 2010. Fort Worth is the county seat.</p>" : blank;
  toggle.textContent = done ? "Load again" : "Finish loading";
});
```
```jsx
<div aria-busy={loading}>
  {loading
    ? <><Skeleton width="40%" height="1.4em" /><Skeleton lines={2} /></>
    : <CountyCard />}
</div>
```

## When to use

- **Skeleton:** when you know the shape of what is coming, such as lines of text, a card or a photo. The page doesn't jump when it arrives.
- **Spinner:** when you don't know how long it will take and the space is small: in a button, beside a line of text.

## When not to use

- For a wait under a second. Show nothing. A flash of gray is worse than a short pause.
- When nothing is coming. Use an [empty state](page:components/empty-state).
- When loading failed. Take the skeleton away and show an [alert](page:components/alert) with a way to try again.

## Spinner

Put words beside it that say what is loading. On its own it needs hidden text and `role="status"`.

```html demo row
<span class="bb-spinner" aria-hidden="true"></span> <span role="status">Loading 254 counties…</span>
<span class="bb-spinner bb-spinner--lg" role="status"><span class="bb-sr-only">Loading the map</span></span>
```
```jsx
<Spinner label={null} /> <span role="status">Loading 254 counties…</span>
<Spinner size="lg" label="Loading the map" />
```

### In a button

The spinner takes the button's text color. Keep the label, and let it say what is happening.

```html demo row
<button class="bb-btn bb-btn--primary bb-btn--loading" type="button" aria-busy="true" disabled><span class="bb-spinner" aria-hidden="true"></span>Saving…</button>
<button class="bb-btn bb-btn--secondary bb-btn--loading" type="button" aria-busy="true" disabled><span class="bb-spinner" aria-hidden="true"></span>Loading…</button>
```
```jsx
<Button loading>Saving…</Button>
<Button variant="secondary" loading>Loading…</Button>
```

## Skeleton

Build it from blocks about the size of the real thing. `--text` is one line high, `--circle` is round, and a plain block takes the width and height you give it.

```html demo
<div aria-busy="true" style="display: flex; gap: var(--space-4); align-items: flex-start">
  <span class="bb-skeleton bb-skeleton--circle" style="width: 48px; height: 48px; flex: none" aria-hidden="true"></span>
  <div style="flex: 1">
    <span class="bb-skeleton bb-skeleton--text" style="width: 35%" aria-hidden="true"></span>
    <span class="bb-skeleton bb-skeleton--text" aria-hidden="true"></span>
    <span class="bb-skeleton bb-skeleton--text" style="width: 60%" aria-hidden="true"></span>
  </div>
</div>
```
```jsx
<Skeleton shape="circle" width={48} height={48} />
<Skeleton width="35%" />
<Skeleton lines={2} />
```

### Where a chart will be

One block, as tall as the chart, holds the space so the text below stays put.

```html demo
<div aria-busy="true"><span class="bb-skeleton" style="height: 12rem" aria-hidden="true"></span></div>
```

## Accessibility

- Put `aria-busy="true"` on the region that is loading, and take it off when the content is in.
- Skeleton shapes are `aria-hidden`. If the wait is long, add a line of real text that says what is loading.
- Give a lone spinner `role="status"` and hidden text in a `.bb-sr-only`. Beside visible words, hide the spinner instead.
- For readers who ask for less motion, the skeleton stops moving and the spinner turns slowly.

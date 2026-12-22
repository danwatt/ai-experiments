---
title: Breadcrumbs
summary: Where a page sits in a site that nests, as a short trail of links back up.
keywords: trail, path, hierarchy, location
classes: bb-crumbs
react: Breadcrumbs
related: components/navbar, components/side-nav
---

```html thumb
<div class="bb-crumbs"><ol><li><a>Texas</a></li><li><a>Tarrant</a></li><li><a aria-current="page">Precinct 1005</a></li></ol></div>
```

```html demo open
<nav class="bb-crumbs" aria-label="Breadcrumb">
  <ol>
    <li><a href="#">Texas</a></li>
    <li><a href="#">Tarrant County</a></li>
    <li><a aria-current="page">Fort Worth ISD</a></li>
  </ol>
</nav>
```
```jsx
<Breadcrumbs items={[
  { label: "Texas", href: "/" },
  { label: "Tarrant County", href: "/tarrant" },
  { label: "Fort Worth ISD" },
]} />
```

## When to use

- When pages nest three or more deep and readers land in the middle, from a search or a shared link.
- When going up a level is useful: from a school to its district, from a county to the state.

## When not to use

- On a site with one or two levels. The [navbar](page:components/navbar) says enough.
- For the steps of a process, or for the pages a reader came through. The trail shows where the page is, not how they got there.
- As the only way to move around. The [side navigation](page:components/side-nav) says what else is here.

## Writing

- Use each page's own short name. The last item is the page on show, and isn't a link.
- Put it above the page title.

## On a phone

The trail wraps. If it is long, drop middle levels rather than shortening the names.

## Accessibility

- An `<ol>` in a `<nav aria-label="Breadcrumb">`, so a screen reader says how deep the page is.
- The last item is an `<a>` with `aria-current="page"` and no `href`, so it isn't a tab stop.
- The slashes are drawn by the stylesheet. Don't type them in the text.

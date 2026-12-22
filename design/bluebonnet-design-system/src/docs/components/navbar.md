---
title: Navbar
summary: The bar across the top of a site: its name, the top-level pages and at most one button.
keywords: header, top navigation, menu, site header, topbar
classes: bb-nav
react: Navbar
related: components/side-nav, components/breadcrumbs, components/on-this-page, components/tabs, components/theme-switch
---

```html thumb
<div class="bb-nav" style="width:15rem;padding-inline:var(--space-2)"><span class="bb-nav__brand" style="font-size:16px">Trails</span><ul class="bb-nav__links"><li><a class="bb-nav__link" aria-current="page" style="padding:0 var(--space-2)">Overview</a></li><li><a class="bb-nav__link" style="padding:0 var(--space-2)">Routes</a></li></ul></div>
```

```html demo flush
<nav class="bb-nav" aria-label="Main">
  <a class="bb-nav__brand" href="#">Bluebonnet Trails</a>
  <ul class="bb-nav__links">
    <li><a class="bb-nav__link" href="#" aria-current="page">Overview</a></li>
    <li><a class="bb-nav__link" href="#">Reports</a></li>
    <li><a class="bb-nav__link" href="#">Routes</a></li>
  </ul>
  <div class="bb-nav__end"><button class="bb-btn bb-btn--secondary bb-btn--sm" type="button">Sign in</button></div>
</nav>
```
```jsx
<Navbar brand="Bluebonnet Trails" brandHref="/"
  links={[
    { label: "Overview", href: "/", current: true },
    { label: "Reports", href: "/reports" },
    { label: "Routes", href: "/routes" },
  ]}>
  <Button size="sm" variant="secondary">Sign in</Button>
</Navbar>
```

## When to use

- On a site with three to six top-level pages, on every page.
- On a small site of one or two pages, with only the name and the [theme switch](page:components/theme-switch), so it looks like part of a set.

## When not to use

- For links to the sections of one page. Use [On this page](page:components/on-this-page), which marks the section being read.
- For a report or a dashboard that stands alone. The [report header](page:components/report-header) has the title and a place for the theme switch.
- For more than about six pages. Group them and use a [side navigation](page:components/side-nav).

## With only a name

The end of the bar holds one thing: a button, or the theme switch.

```html demo flush
<nav class="bb-nav" aria-label="Site">
  <a class="bb-nav__brand" href="#">ERCOT fuel mix</a>
  <div class="bb-nav__end"><a class="bb-btn bb-btn--quiet bb-btn--sm" href="#">All experiments</a></div>
</nav>
```

## On a phone

The links wrap onto a second line under the name. Three or four short labels fit on one. There is no menu button: with so few links, showing them is quicker than hiding them.

The bar scrolls away with the page. Keep it that way on phones, where the screen is short. If the page needs something pinned, pin what the reader uses while reading, such as [On this page](page:components/on-this-page) or a [controls bar](page:components/controls-bar#controls-that-stay-at-the-top).

## Accessibility

- Links are real `<a href>` elements in a list, in a `<nav>` with an `aria-label`. Don't use buttons to go places.
- `aria-current="page"` marks the page on show. It is underlined, so it doesn't depend on color.
- When a page has more than one `<nav>`, give each its own label: "Main", "Section", "On this page".
- Links are 36px tall.

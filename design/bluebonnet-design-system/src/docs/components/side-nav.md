---
title: Side navigation
summary: A column of links to the pages of one section, in groups, with the current page marked.
keywords: sidebar, menu, tree, section navigation, vertical nav
classes: bb-sidenav
react: SideNav
related: components/navbar, components/breadcrumbs, components/on-this-page
---

```html thumb
<div class="bb-sidenav" style="width:11rem"><div class="bb-sidenav__heading">Field reports</div><a class="bb-sidenav__link" aria-current="page" style="padding-block:4px">This week</a><a class="bb-sidenav__link" style="padding-block:4px">Last week</a></div>
```

```html demo
<nav class="bb-sidenav" aria-label="Section">
  <p class="bb-sidenav__heading">Field reports</p>
  <a class="bb-sidenav__link" href="#" aria-current="page">This week <span class="bb-badge bb-badge--neutral">42</span></a>
  <a class="bb-sidenav__link" href="#">Last week</a>
  <a class="bb-sidenav__link" href="#">Season</a>
  <p class="bb-sidenav__heading">Reference</p>
  <a class="bb-sidenav__link" href="#">Counties</a>
  <a class="bb-sidenav__link" href="#">Bloom stages</a>
</nav>
```
```jsx
<SideNav sections={[
  { heading: "Field reports", links: [
    { label: "This week", href: "/week", current: true, badge: "42" },
    { label: "Last week", href: "/last" },
    { label: "Season", href: "/season" },
  ] },
  { heading: "Reference", links: [
    { label: "Counties", href: "/counties" },
    { label: "Bloom stages", href: "/stages" },
  ] },
]} />
```

## When to use

- In a section with more pages than fit across the top. This documentation uses one.
- With one per section, beside the content on wide screens.

## When not to use

- For three to six top-level pages. Use a [navbar](page:components/navbar).
- For the sections of the page on show. Use [On this page](page:components/on-this-page).
- For filters. A list of options that changes what's shown is a [controls bar](page:components/controls-bar) or a [row list](page:components/row-list).

## Groups and counts

- A heading is plain text, not a link. Leave it out when there is one group.
- A badge at the right of a link is a count of what is there. Don't use one to decorate.

## On a phone

It is up to 15rem wide and doesn't fold by itself. On narrow screens put it in a `<details>` above the content, closed, with the current page in the summary.

```html demo
<details style="max-width: 15rem">
  <summary>Field reports: This week</summary>
  <nav class="bb-sidenav" aria-label="Section menu">
    <a class="bb-sidenav__link" href="#" aria-current="page">This week</a>
    <a class="bb-sidenav__link" href="#">Last week</a>
    <a class="bb-sidenav__link" href="#">Season</a>
  </nav>
</details>
```

## Accessibility

- Use a `<nav>` with an `aria-label` that differs from the other navigation on the page.
- `aria-current="page"` marks the page on show, with a tint and a bar.
- Every link is a tab stop. On a long list, put a "Skip to content" link first on the page.

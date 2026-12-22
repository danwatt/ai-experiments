---
title: Pagination
summary: Page numbers for a long list, with Previous and Next and the current page marked.
keywords: pager, pages, next, previous, paging, load more
classes: bb-pagination
react: Pagination
related: components/table, components/table-from-rows, components/search
---

```html thumb
<div class="bb-pagination"><ul class="bb-pagination__list"><li><a class="bb-page">1</a></li><li><a class="bb-page" aria-current="page">2</a></li><li><a class="bb-page">3</a></li><li><span class="bb-page bb-page--gap">…</span></li><li><a class="bb-page">9</a></li></ul></div>
```

```html demo
<p>Showing 26–50 of 254 counties</p>
<nav class="bb-pagination" aria-label="County pages">
  <a class="bb-page" href="#" rel="prev">Previous</a>
  <ul class="bb-pagination__list">
    <li><a class="bb-page" href="#" aria-label="Page 1">1</a></li>
    <li><a class="bb-page" href="#" aria-label="Page 2" aria-current="page">2</a></li>
    <li><a class="bb-page" href="#" aria-label="Page 3">3</a></li>
    <li><span class="bb-page bb-page--gap">…</span></li>
    <li><a class="bb-page" href="#" aria-label="Page 11">11</a></li>
  </ul>
  <a class="bb-page" href="#" rel="next">Next</a>
</nav>
```
```jsx
<p>Showing 26–50 of 254 counties</p>
<Pagination label="County pages" page={page} pageCount={11} onChange={setPage} />
```

## When to use

- When a list has more than about 20 rows and people look for one of them, in an order they know.
- When the rows come from a server a page at a time.

## When not to use

- For about 20 rows or fewer. Let the page scroll.
- For data a reader compares or sorts. A [table from rows](page:components/table-from-rows) shows the top rows with a "more" button, and scrolls the rest in its own box.
- When readers know the name. Give them a [search](page:components/search).

## Pages drawn by a script

Use `<button>`s when the page doesn't reload. Previous and Next are disabled at the ends. Leave out the middle numbers: the first, the last and the ones beside the current page are enough.

```html demo
<p id="where" role="status"></p>
<nav class="bb-pagination" aria-label="Letters" id="pager"></nav>
```
```js run
const names = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), size = 4, last = Math.ceil(names.length / size);
const pager = document.getElementById("pager");
const draw = (page) => {
  const near = [...Array(last).keys()].map((i) => i + 1).filter((n) => n === 1 || n === last || Math.abs(n - page) <= 1);
  const step = (n, text) => `<button class="bb-page" type="button" data-page="${n}"${n < 1 || n > last ? " disabled" : ""}>${text}</button>`;
  pager.innerHTML = step(page - 1, "Previous") + '<ul class="bb-pagination__list">' + near.map((n, i) =>
    (i && n - near[i - 1] > 1 ? '<li><span class="bb-page bb-page--gap">…</span></li>' : "")
    + `<li><button class="bb-page" type="button" data-page="${n}" aria-label="Page ${n}"${n === page ? ' aria-current="page"' : ""}>${n}</button></li>`).join("") + "</ul>" + step(page + 1, "Next");
  document.getElementById("where").textContent = `Showing ${names.slice((page - 1) * size, page * size).join(", ")}`;
};
pager.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-page]");
  if (!b) return;
  const same = b.textContent;
  draw(+b.dataset.page);
  [...pager.querySelectorAll("button:not(:disabled)")].find((x) => x.textContent === same)?.focus(); // keep the focus where it was
});
draw(1);
```

The React component does the same and skips the same numbers.

## What else to do

- Say where the reader is: "Showing 26–50 of 254 counties".
- Changing the sort or a filter goes back to page 1.
- To page a React `Table`, keep the sort yourself, sort all the rows, then slice one page.

## Accessibility

- A `<nav>` with an `aria-label` that names the list. The current page has `aria-current="page"`.
- Label the numbers "Page 3", since a bare number says little on its own.
- Keep the focus on the control that was pressed when the list redraws.
- Page buttons are 36px.

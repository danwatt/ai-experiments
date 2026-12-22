---
title: Row list
summary: Things to open or pick, one per row, with a number at the right. The whole row is the button or link.
keywords: clickable rows, ranking, leaderboard, master detail, accordion, expandable, disclosure, menu, list group, picker
classes: bb-list
related: components/table-from-rows, components/key-value-list, components/card, components/bars, patterns/map-with-detail
---

```html thumb
<div class="bb-list" style="width:14rem;margin:0"><div class="bb-list__row"><span class="bb-list__name">State House 93</span><span class="bb-list__value">1.09</span></div><div class="bb-list__row" aria-current="true"><span class="bb-list__name">State House 97</span><span class="bb-list__value">1.81</span></div><div class="bb-list__row"><span class="bb-list__name">State Senate 9</span><span class="bb-list__value">2.56</span></div></div>
```

```html demo
<ul class="bb-list">
  <li><button class="bb-list__row" type="button">
    <span class="bb-list__name">State Representative, District 93<span class="bb-subline">Lomick (D) leads by 844 votes</span></span>
    <span class="bb-list__value">1.09 pts</span>
  </button></li>
  <li><button class="bb-list__row" type="button">
    <span class="bb-list__name">State Representative, District 97<span class="bb-subline">McLaughlin (D) leads by 1,462 votes</span></span>
    <span class="bb-list__value">1.81 pts</span>
  </button></li>
  <li><button class="bb-list__row" type="button">
    <span class="bb-list__name">State Senator, District 9<span class="bb-subline">Rehmet (D) leads by 8,768 votes</span></span>
    <span class="bb-list__value">2.56 pts</span>
  </button></li>
</ul>
```

The closest contested races in Tarrant County, November 2026. The muted second line is a `.bb-subline`.

## When to use

- For things the reader can open or pick: races, counties, stations, bills. A few, or a few dozen.
- When each has one number, or two, worth seeing before it is opened.
- Beside a map or chart, as the way to pick with a keyboard or a thumb what is small or crowded there.

## When not to use

- To compare three or more numbers down their columns, or to sort. Use a [table with clickable rows](page:components/table-from-rows).
- For labels and numbers that open nothing. Use a [key and value list](page:components/key-value-list).
- When the lengths of the bars are the point. Use [bars](page:components/bars); a bar's label can be a button too.
- For things with a picture or a sentence each. Use [cards](page:components/card).
- To pick one of a few short options. Use a [segmented control](page:components/segmented).

## What a row does

### Goes to another page

Make the row a link. `.bb-list--arrows` adds an arrow, so the row reads as a way in on a phone, where there is no hover.

```html demo
<ul class="bb-list bb-list--arrows">
  <li><a class="bb-list__row" href="https://capitol.texas.gov/BillLookup/History.aspx?LegSess=89R&amp;Bill=HB128">
    <span class="bb-list__name">HB 128<span class="bb-subline">Sister-city agreements with foreign governments</span></span>
    <span class="bb-list__value">50<span class="bb-subline">actions</span></span>
  </a></li>
  <li><a class="bb-list__row" href="https://capitol.texas.gov/BillLookup/History.aspx?LegSess=89R&amp;Bill=SB17">
    <span class="bb-list__name">SB 17<span class="bb-subline">Buying of land by certain foreign individuals and companies</span></span>
    <span class="bb-list__value">148<span class="bb-subline">actions</span></span>
  </a></li>
</ul>
```

### Opens in place

Use `<details>`: the `<summary>` is the row and `.bb-list__detail` is what it opens. No script. Give the `<details>` elements the same `name` if opening one should close the others.

```html demo
<ul class="bb-list">
  <li><details open>
    <summary class="bb-list__row"><span class="bb-list__name">Governor</span><span class="bb-list__value" style="color: var(--party-dem-text)">D +14.24</span></summary>
    <div class="bb-list__detail"><dl class="bb-kv">
      <div><dt>Gina Hinojosa (D)</dt><dd>411,965</dd></div>
      <div><dt>Greg Abbott (R)</dt><dd>307,838</dd></div>
    </dl></div>
  </details></li>
  <li><details>
    <summary class="bb-list__row"><span class="bb-list__name">County Judge</span><span class="bb-list__value" style="color: var(--party-dem-text)">D +12.83</span></summary>
    <div class="bb-list__detail"><dl class="bb-kv">
      <div><dt>Alisa Simmons (D)</dt><dd>403,298</dd></div>
      <div><dt>Tim O'Hare (R)</dt><dd>311,569</dd></div>
    </dl></div>
  </details></li>
</ul>
```

When a script has to load or draw the detail, use a `<button class="bb-list__row" aria-expanded="false" aria-controls="…">` with a hidden `.bb-list__detail` after it in the same `<li>`. Switch `aria-expanded` and `hidden` together. It gets the same + and −.

### Picks what is shown elsewhere

A picked row keeps its tint and gets a bar at the left. Set `aria-pressed` on every button in the list, `true` on one.

```html demo
<ul class="bb-list" id="stations">
  <li><button class="bb-list__row" type="button" aria-pressed="true"><span class="bb-list__name">Burnet</span><span class="bb-list__value">29.4 in</span></button></li>
  <li><button class="bb-list__row" type="button" aria-pressed="false"><span class="bb-list__name">Fredericksburg</span><span class="bb-list__value">26.1 in</span></button></li>
  <li><button class="bb-list__row" type="button" aria-pressed="false"><span class="bb-list__name">Llano</span><span class="bb-list__value">24.8 in</span></button></li>
</ul>
<p id="station" role="status">Showing Burnet.</p>
```
```js run
const list = document.getElementById("stations");
list.addEventListener("click", (e) => {
  const row = e.target.closest(".bb-list__row");
  if (!row) return;
  list.querySelectorAll(".bb-list__row").forEach((r) => r.setAttribute("aria-pressed", String(r === row)));
  document.getElementById("station").textContent = `Showing ${row.querySelector(".bb-list__name").textContent}.`;
});
```

Made-up rainfall. In a list of links, mark the page being shown with `aria-current="true"` instead.

## Columns

The rows share their columns, so numbers line up whatever the names do. The default is a name and a value. For anything else, list a width per cell in `--bb-list-cols`: `auto` for a number, `minmax(0, 1fr)` for the part that takes the room left.

### Rank, name and two numbers

The header line comes first in the list. Its cells follow the same columns; `.bb-num` puts a heading over right-aligned numbers.

```html demo
<ol class="bb-list" style="--bb-list-cols: auto minmax(0, 1fr) auto auto">
  <li class="bb-list__head"><span>#</span><span>Race</span><span class="bb-num">Votes apart</span><span class="bb-num">To flip</span></li>
  <li><button class="bb-list__row" type="button"><span class="bb-list__lead">1</span><span class="bb-list__name">State Representative, District 93</span><span class="bb-num">844</span><span class="bb-list__value">423</span></button></li>
  <li><button class="bb-list__row" type="button"><span class="bb-list__lead">2</span><span class="bb-list__name">State Representative, District 97</span><span class="bb-num">1,462</span><span class="bb-list__value">732</span></button></li>
  <li><button class="bb-list__row" type="button"><span class="bb-list__lead">3</span><span class="bb-list__name">United States Representative, District 6</span><span class="bb-num">2,194</span><span class="bb-list__value">1,098</span></button></li>
</ol>
```

### A bar or a dot

Any small graphic can be a cell. Give its column a width, because a bar has none of its own. A `.bb-dot` as the lead ties the row to a series or a map.

```html demo
<ul class="bb-list" style="--bb-list-cols: auto minmax(0, 1fr) minmax(5rem, 1.5fr) auto">
  <li><button class="bb-list__row" type="button"><i class="bb-list__lead bb-dot" style="--bb-swatch: var(--chart-1)"></i><span class="bb-list__name">Harris</span><span class="bb-bars__bar" style="--v: 1; background: var(--chart-1)"></span><span class="bb-list__value">4.73M</span></button></li>
  <li><button class="bb-list__row" type="button"><i class="bb-list__lead bb-dot" style="--bb-swatch: var(--chart-2)"></i><span class="bb-list__name">Dallas</span><span class="bb-bars__bar" style="--v: .552; background: var(--chart-2)"></span><span class="bb-list__value">2.61M</span></button></li>
  <li><button class="bb-list__row" type="button"><i class="bb-list__lead bb-dot" style="--bb-swatch: var(--chart-3)"></i><span class="bb-list__name">Tarrant</span><span class="bb-bars__bar" style="--v: .446; background: var(--chart-3)"></span><span class="bb-list__value">2.11M</span></button></li>
</ul>
```

### Four cells, two lines on a phone

Set `--bb-list-cols-sm` to the phone's columns and mark the cell that should drop under the name `.bb-list__below`. The other cells stack at the right. Hide the header line with `.bb-hide-sm`, since its columns are gone.

```html demo
<ul class="bb-list" style="--bb-list-cols: minmax(0, 1.4fr) minmax(0, 1fr) auto auto; --bb-list-cols-sm: minmax(0, 1fr) auto">
  <li class="bb-list__head bb-hide-sm"><span>Office</span><span>Leading</span><span class="bb-num">Margin</span><span class="bb-num">Votes cast</span></li>
  <li><button class="bb-list__row" type="button"><span class="bb-list__name">United States Senator</span><span class="bb-list__below"><span class="bb-badge bb-badge--dem">DEM</span> James Talarico</span><span class="bb-list__value">19.27 pts</span><span class="bb-num">730,260</span></button></li>
  <li><button class="bb-list__row" type="button"><span class="bb-list__name">State Representative, District 91</span><span class="bb-list__below"><span class="bb-badge bb-badge--rep">REP</span> David Lowe</span><span class="bb-list__value">5.27 pts</span><span class="bb-num">62,788</span></button></li>
</ul>
```

## A long list in a small space

`.bb-list--scroll` caps the height at `--bb-list-max-h`. Prefer showing the first ten or twelve with a "Show all 58" [button](page:components/button) under them: a list that scrolls inside a page that scrolls is awkward on a phone.

```html demo
<ul class="bb-list bb-list--scroll" style="--bb-list-max-h: 9rem">
  <li class="bb-list__head"><span>County</span><span class="bb-num">People, 2020</span></li>
  <li><button class="bb-list__row" type="button"><span class="bb-list__name">Harris</span><span class="bb-list__value">4,731,145</span></button></li>
  <li><button class="bb-list__row" type="button"><span class="bb-list__name">Dallas</span><span class="bb-list__value">2,613,539</span></button></li>
  <li><button class="bb-list__row" type="button"><span class="bb-list__name">Tarrant</span><span class="bb-list__value">2,110,640</span></button></li>
  <li><button class="bb-list__row" type="button"><span class="bb-list__name">Bexar</span><span class="bb-list__value">2,009,324</span></button></li>
</ul>
```

## Good to know

- Order the rows by the number at the right, and say so in the heading over the list.
- Names wrap instead of being cut off. Put the detail that makes a name long in the `.bb-subline`.
- Color a value only when the color means something, and keep the sign or letter: `.bb-neg`, or a party color with a D or R.
- Use only text elements (`<span>`, `<i>`, `<b>`) inside a button or link row. A second button can't go in there: put it in the detail.
- When nothing matches, show an [empty state](page:components/empty-state) instead of the list.

## Accessibility

- The whole row is one button or link, so Tab stops once per row and Enter works. A screen reader reads the cells in order as the name.
- Header cells aren't tied to the cells under them the way a table's are. If a number means nothing without its heading, put the unit in the row.
- Rows are at least 44px tall on a touch screen, also in compact density.
- Safari drops the word "list" from a `<ul>` with no bullets. Add `role="list"` if the count of items matters.
- In forced colors a picked row gets an outline, because its tint goes away.

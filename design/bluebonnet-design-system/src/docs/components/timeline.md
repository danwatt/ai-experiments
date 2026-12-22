---
title: Timeline
summary: Dated events down a line, or spans of time as bars on a shared axis, with a line for today.
keywords: gantt, history, milestones, schedule, steps, progress, bill history, events, calendar, seasons, bloom, terms, periods, today
classes: bb-timeline, bb-timerows
js: bluebonnet-report.js: timeAxis
related: components/table, components/bars, charts/line, helpers/format-numbers
track: bb-timeline, bb-timerows, timeAxis
since: 1.2.38
---

```html thumb
<ul class="bb-timerows" role="list" style="--bb-start:1;--bb-end:13;--bb-timerows-label:3.6rem;margin:0;width:13.2rem"><li class="bb-timerows__axis" aria-hidden="true"><span style="--bb-at:4">Apr</span><span style="--bb-at:7">Jul</span><span style="--bb-at:10">Oct</span></li><li class="bb-timerows__row"><span class="bb-timerows__label">Lupine</span><span class="bb-timerows__track"><span class="bb-timerows__bar" style="--bb-from:3;--bb-to:6"></span></span></li><li class="bb-timerows__row"><span class="bb-timerows__label">Mallow</span><span class="bb-timerows__track"><span class="bb-timerows__bar" style="--bb-from:5;--bb-to:12"></span></span></li><li class="bb-timerows__row"><span class="bb-timerows__label">Aster</span><span class="bb-timerows__track"><span class="bb-timerows__bar" style="--bb-from:9;--bb-to:12"></span></span></li></ul>
```

```html demo open
<ol class="bb-timeline" role="list" aria-label="Dates for the 90th Texas Legislature">
  <li>
    <time class="bb-timeline__date" datetime="2026-11-03">Nov 3, 2026</time>
    <div class="bb-timeline__body"><p class="bb-timeline__title">General election</p></div>
  </li>
  <li aria-current="step">
    <time class="bb-timeline__date" datetime="2026-11-09">Nov 9, 2026</time>
    <div class="bb-timeline__body"><p class="bb-timeline__title">Bill filing opens</p><p class="bb-timeline__meta">Open now, as of December 2026</p></div>
  </li>
  <li class="is-pending">
    <time class="bb-timeline__date" datetime="2027-01-12">Jan 12, 2027</time>
    <div class="bb-timeline__body"><p class="bb-timeline__title">Session to convene</p></div>
  </li>
  <li class="is-pending">
    <time class="bb-timeline__date" datetime="2027-03-12">Mar 12, 2027</time>
    <div class="bb-timeline__body"><p class="bb-timeline__title">Bill filing to close</p><p class="bb-timeline__meta">Later bills need permission or an exception</p></div>
  </li>
  <li class="is-pending">
    <time class="bb-timeline__date" datetime="2027-05-31">May 31, 2027</time>
    <div class="bb-timeline__body"><p class="bb-timeline__title">Last day of the session</p></div>
  </li>
</ol>
```

There are two forms. **Events** (`.bb-timeline`) list what happened and when, one mark per date. **Spans** (`.bb-timerows`) draw how long things lasted, one row per thing, on a shared axis. Both are plain HTML.

## When to use

- Events: for a history or a process where the order matters, such as a bill, a project or a correction log.
- Spans: to compare when things ran and where they overlap, such as terms in office, seasons or a station's years of record.
- Spans in a table cell: to show gaps in a record beside its numbers.

## When not to use

- When events carry several values each. Use a [table](page:components/table) with a date column.
- When the value over time is the story. Use a [line chart](page:charts/line).
- For how long each thing took, with no dates. Use [bars](page:components/bars).
- For steps the reader is working through. Number them in an ordered list.

## Newest first

Add `reversed` to the `<ol>` when the newest event comes first. `.is-minor` quiets a routine step, and `.is-same-day` hides a repeated date. `--bb-swatch` colors a mark. Here each chamber has a color, and a badge names it.

```html demo
<ol class="bb-timeline" role="list" reversed aria-label="History of House Bill 128, newest first">
  <li>
    <time class="bb-timeline__date" datetime="2025-06-20">Jun 20, 2025</time>
    <div class="bb-timeline__body"><p class="bb-timeline__title">Signed by the governor</p><p class="bb-timeline__meta">In effect from September 1, 2025</p></div>
  </li>
  <li class="is-minor">
    <time class="bb-timeline__date" datetime="2025-05-28">May 28, 2025</time>
    <div class="bb-timeline__body"><p class="bb-timeline__title">Sent to the governor</p></div>
  </li>
  <li style="--bb-swatch: var(--chart-2)">
    <time class="bb-timeline__date" datetime="2025-05-25">May 25, 2025</time>
    <div class="bb-timeline__body"><p class="bb-timeline__title">Passed the Senate <span class="bb-badge">Senate</span></p><p class="bb-timeline__meta">29 to 2</p></div>
  </li>
  <li style="--bb-swatch: var(--chart-1)">
    <time class="bb-timeline__date" datetime="2025-04-30">Apr 30, 2025</time>
    <div class="bb-timeline__body"><p class="bb-timeline__title">Passed the House <span class="bb-badge">House</span></p><p class="bb-timeline__meta">104 to 32</p></div>
  </li>
  <li class="is-minor is-same-day">
    <time class="bb-timeline__date" datetime="2025-04-30">Apr 30, 2025</time>
    <div class="bb-timeline__body"><p class="bb-timeline__title">Read a third time</p></div>
  </li>
  <li class="is-minor">
    <time class="bb-timeline__date" datetime="2025-03-13">Mar 13, 2025</time>
    <div class="bb-timeline__body"><p class="bb-timeline__title">Filed</p></div>
  </li>
</ol>
<p class="bb-chart__note">Source: <a href="https://capitol.texas.gov/BillLookup/History.aspx?LegSess=89R&amp;Bill=HB128">Texas Legislature Online</a>. Some steps left out.</p>
```

## Spans of time

Each row places its bars with plain numbers between `--bb-start` and `--bb-end`. For a year, count months from 1, so the axis runs from 1 to 13 and a bar through the end of May ends at 6. `.bb-timerows__axis--periods` sets each label beside its line, because a month is a stretch and not a moment.

```html demo
<ul class="bb-timerows" role="list" style="--bb-start:1;--bb-end:13" aria-label="Months in bloom">
  <li class="bb-timerows__axis bb-timerows__axis--periods" aria-hidden="true"><span style="--bb-at:1">Jan</span><span style="--bb-at:3">Mar</span><span style="--bb-at:5">May</span><span style="--bb-at:7">Jul</span><span style="--bb-at:9">Sep</span><span style="--bb-at:11">Nov</span></li>
  <li class="bb-timerows__row"><span class="bb-timerows__label">Texas bluebonnet</span><span class="bb-timerows__track"><span class="bb-timerows__bar" style="--bb-from:3;--bb-to:6">March to May</span></span></li>
  <li class="bb-timerows__row"><span class="bb-timerows__label">Indian blanket</span><span class="bb-timerows__track"><span class="bb-timerows__bar" style="--bb-from:5;--bb-to:9">May to August</span></span></li>
  <li class="bb-timerows__row"><span class="bb-timerows__label">Turk's cap</span><span class="bb-timerows__track"><span class="bb-timerows__bar" style="--bb-from:5;--bb-to:12">May to November</span></span></li>
  <li class="bb-timerows__row"><span class="bb-timerows__label">Aromatic aster</span><span class="bb-timerows__track"><span class="bb-timerows__bar" style="--bb-from:9;--bb-to:12">September to November</span></span></li>
</ul>
<p class="bb-chart__note">Source: Lady Bird Johnson Wildflower Center plant database.</p>
```

## From dates

`timeAxis(from, to)` does the arithmetic when the data holds dates. It returns the axis with sensible ticks, and `span(from, to)` for each bar. A whole year, month or day as an end runs to its last moment, so a term that ends in `"1998"` covers all of 1998. `today: true` adds today's line when today is on the axis. For something still going on, end its bar at `new Date()`.

```html demo
<ul class="bb-timerows" role="list" id="terms" aria-label="Governors of Texas, 1979 to January 2027"></ul>
```
```js run
import { timeAxis } from "./dist/1.2/bluebonnet-report.js";

const governors = [
  { name: "Bill Clements", terms: [["1979-01-16", "1983-01-18"], ["1987-01-20", "1991-01-15"]] },
  { name: "Mark White", terms: [["1983-01-18", "1987-01-20"]] },
  { name: "Ann Richards", terms: [["1991-01-15", "1995-01-17"]] },
  { name: "George W. Bush", terms: [["1995-01-17", "2000-12-21"]] },
  { name: "Rick Perry", terms: [["2000-12-21", "2015-01-20"]] },
  { name: "Greg Abbott", terms: [["2015-01-20", "2027-01-19"]] },
];
const axis = timeAxis(1979, new Date().getFullYear() + 1, { today: true });

const list = document.getElementById("terms");
list.style = axis.style;
list.innerHTML = axis.html + governors.map((g) => `
  <li class="bb-timerows__row">
    <span class="bb-timerows__label">${g.name}</span>
    <span class="bb-timerows__track">${g.terms.map(([a, b]) =>
      `<span class="bb-timerows__bar" style="${axis.span(a, b)}">${a.slice(0, 4)} to ${b.slice(0, 4)}</span> `).join("")}</span>
  </li>`).join("");
```

## Groups, plans and moments

A row can hold more than one kind of thing. Set `--bb-lanes` on the row and `--bb-lane` on each bar to stack them. `.is-faded` is a weaker period, `.is-est` a plan, and `.bb-timerows__mark` a single moment. `.bb-timerows__line` draws a date through every row; add `.is-est` to dash it when the date is an average or a guess. A label that is a `<button>` makes its whole row a target.

A `title` on a bar or a mark shows on hover. In a row that picks, the pointer is then on the bar and not on the button, so listen for the click on the row.

```html demo
<ul class="bb-timerows" role="list" style="--bb-start:1;--bb-end:13" aria-label="Garden plan, sample data">
  <li class="bb-timerows__axis bb-timerows__axis--periods" aria-hidden="true"><span style="--bb-at:1">Jan</span><span style="--bb-at:4">Apr</span><span style="--bb-at:7">Jul</span><span style="--bb-at:10">Oct</span></li>
  <li class="bb-timerows__line is-est" style="--bb-at:3.5">Last freeze</li>
  <li class="bb-timerows__group">Shrubs</li>
  <li class="bb-timerows__row" style="--bb-lanes:2">
    <button class="bb-timerows__label" type="button">Autumn sage</button>
    <span class="bb-timerows__track">
      <span class="bb-timerows__bar" style="--bb-from:3.5;--bb-to:6">Full bloom, mid-March to May.</span>
      <span class="bb-timerows__bar is-faded" style="--bb-from:6;--bb-to:9">Some bloom, June to August.</span>
      <span class="bb-timerows__bar" style="--bb-from:9;--bb-to:12">Full bloom, September to November.</span>
      <span class="bb-timerows__bar is-est" style="--bb-from:10;--bb-to:12;--bb-lane:1;--bb-swatch:var(--chart-3)">Plan to plant, October to November.</span>
    </span>
  </li>
  <li class="bb-timerows__group">Perennials</li>
  <li class="bb-timerows__row">
    <button class="bb-timerows__label" type="button">Gregg's mistflower <span class="bb-subline">Cut back in February</span></button>
    <span class="bb-timerows__track">
      <span class="bb-timerows__mark" style="--bb-at:2.5" role="img" aria-label="Cut back in mid-February."><i class="bb-dot bb-dot--diamond" style="--bb-swatch:var(--chart-3)"></i></span>
      <span class="bb-timerows__bar" style="--bb-from:7;--bb-to:12">Full bloom, July to November.</span>
    </span>
  </li>
</ul>
<p class="bb-chart__note">Pale: some bloom. Hatched: time to plant. Diamond: cut back. Made-up plan.</p>
```

## In a table

`.bb-timerows__track--mini` stands alone in a cell. Set the axis once on the table. The dates inside each bar are read aloud, so the cell needs no other text.

```html demo flush
<table class="bb-table" style="--bb-start:1895;--bb-end:2027">
  <thead><tr><th>Station</th><th class="num">First year</th><th>Years of record, 1895 to 2026</th></tr></thead>
  <tbody>
    <tr><td>Corsicana</td><td class="num">1895</td><td><span class="bb-timerows__track bb-timerows__track--mini"><span class="bb-timerows__bar" style="--bb-from:1895;--bb-to:1898">1895 to 1897,</span> <span class="bb-timerows__bar" style="--bb-from:1901;--bb-to:1958">1901 to 1957,</span> <span class="bb-timerows__bar" style="--bb-from:1959;--bb-to:2008">1959 to 2007,</span> <span class="bb-timerows__bar" style="--bb-from:2009;--bb-to:2027">2009 to 2026</span></span></td></tr>
    <tr><td>Boerne</td><td class="num">1905</td><td><span class="bb-timerows__track bb-timerows__track--mini"><span class="bb-timerows__bar" style="--bb-from:1905;--bb-to:1916">1905 to 1915,</span> <span class="bb-timerows__bar" style="--bb-from:1917;--bb-to:1984">1917 to 1983,</span> <span class="bb-timerows__bar" style="--bb-from:1987;--bb-to:2026">1987 to 2025</span></span></td></tr>
    <tr><td>Luling</td><td class="num">1901</td><td><span class="bb-timerows__track bb-timerows__track--mini"><span class="bb-timerows__bar" style="--bb-from:1901;--bb-to:1942">1901 to 1941,</span> <span class="bb-timerows__bar" style="--bb-from:1949;--bb-to:1973">1949 to 1972,</span> <span class="bb-timerows__bar" style="--bb-from:1974;--bb-to:1977">1974 to 1976,</span> <span class="bb-timerows__bar" style="--bb-from:1982;--bb-to:2011">1982 to 2010,</span> <span class="bb-timerows__bar" style="--bb-from:2015;--bb-to:2018">2015 to 2017,</span> <span class="bb-timerows__bar" style="--bb-from:2020;--bb-to:2027">2020 to 2026</span></span></td></tr>
  </tbody>
</table>
```

The stations are real. These are the years NOAA used each one in its county temperatures.

## Dates and labels

- Write dates the same way down the list. Add the year to each when the list crosses a year.
- For an event still to come, say so in the words as well: "to convene", "expected".
- Keep event titles to a few words. Votes, places and links go in `.bb-timeline__meta`.
- Give a bar its own words with `.bb-timerows__bar--text` only when every bar is wide enough at 375px. Text that doesn't fit is cut.
- Sort spans by start date, or by group and then start date.
- Under 600px, the date moves above its event, and a row's label above its track. Nothing scrolls sideways.

## Accessibility

- Events are an ordered list, so a screen reader says how many there are. `role="list"` keeps that true in Safari, where a list with no bullets loses it.
- `aria-current="step"` marks where things stand. Use it on one event.
- Marks and lines are decoration. Pending shows as an open mark and a dotted line, so it never rests on color, but the words have to say it too.
- Put dates in every bar. They are the only thing a screen reader gets from it. The axis is `aria-hidden`.
- A line such as "Today" is read as an item before the rows. Write what it means: "Last freeze", not "3.5".
- A mark needs `role="img"` and an `aria-label` with its date.

---
title: Card
summary: One of several separate things to open or act on, in a grid. Not a box for a section or a lone number.
keywords: tile, gallery, thumbnail, insight, highlight, grid, teaser, link card
classes: bb-cards, bb-card
related: components/row-list, components/stat, components/panel, components/takeaway
---

```html thumb
<div class="bb-cards" style="width:14rem;margin:0;grid-template-columns:1fr 1fr;gap:var(--space-2)"><div class="bb-card"><span class="bb-card__media" style="aspect-ratio:16/8"></span><span class="bb-card__title" style="font-size:14px;line-height:18px">Garden map</span></div><div class="bb-card"><span class="bb-card__media" style="aspect-ratio:16/8"></span><span class="bb-card__title" style="font-size:14px;line-height:18px">Oil and gas</span></div></div>
```

```html demo
<ul class="bb-cards" style="--bb-card-min: 12rem; --bb-card-min-sm: 9rem">
  <li class="bb-card">
    <img class="bb-card__media" src="../../screenshots/projects/us-oil-gas.webp" alt="" width="640" height="400" loading="lazy">
    <h3 class="bb-card__title"><a class="bb-card__link" href="../../data/us-oil-gas/">Wellhead to water</a></h3>
    <p class="bb-card__meta">Oil and gas, monthly</p>
  </li>
  <li class="bb-card">
    <img class="bb-card__media" src="../../screenshots/projects/corn-vs-solar.webp" alt="" width="640" height="400" loading="lazy">
    <h3 class="bb-card__title"><a class="bb-card__link" href="../../data/corn-vs-solar/">One acre, two fuels</a></h3>
    <p class="bb-card__meta">Corn ethanol and solar</p>
  </li>
  <li class="bb-card">
    <img class="bb-card__media" src="../../screenshots/projects/garden-map.webp" alt="" width="640" height="400" loading="lazy">
    <h3 class="bb-card__title"><a class="bb-card__link" href="../../vision/garden-map/">Garden map</a></h3>
    <p class="bb-card__meta">Plants from a video</p>
  </li>
</ul>
```

## When to use

- For a gallery of separate things to open: demos, reports, photos.
- For a few findings that each lead to their evidence: a label, the answer, a sentence, and what a click does.
- When each thing needs a picture or a sentence. If a name and a number are enough, a [row list](page:components/row-list) is easier to scan.

## When not to use

Bluebonnet separates things with rules and space, not cards. Every card must open or do something.

- To box a section of a page. In a report, use a heading. In an explorer, use a [panel](page:components/panel).
- For numbers that open nothing. Use [stats](page:components/stat), which sit in a ruled strip.
- Around a [chart](page:charts/figure) or a table. They stand on the page.
- For the main points of a report. Use a [takeaway](page:components/takeaway).

## A finding with an action

When the whole card is one action, make the card itself the `<button>`, or the `<a>`. Use only text elements inside. The last line says what a click does, because the thin border alone doesn't.

```html demo
<div class="bb-cards" style="--bb-card-min: 13rem">
  <button class="bb-card" type="button">
    <span class="bb-card__label">Narrowest lead</span>
    <b class="bb-card__value">1.09 pts</b>
    <span class="bb-card__text">State Representative, District 93: 844 votes apart.</span>
    <span class="bb-card__action">View race →</span>
  </button>
  <button class="bb-card" type="button">
    <span class="bb-card__label">Largest vote lead</span>
    <b class="bb-card__value">140,691</b>
    <span class="bb-card__text">United States Senator, Democratic lead.</span>
    <span class="bb-card__action">View race →</span>
  </button>
  <a class="bb-card" href="#a-finding-with-an-action">
    <span class="bb-card__label">Biggest early to day shift</span>
    <b class="bb-card__value">−20.61 pts</b>
    <span class="bb-card__text">State Representative, District 97, more Republican on Election Day.</span>
    <span class="bb-card__action">See all shifts →</span>
  </a>
</div>
```

Tarrant County, November 2026.

## One link inside

When a card has a heading or more than one thing to click, keep it an `<li>` or `<article>` and put `.bb-card__link` on its main link. That link covers the card, so a click anywhere follows it. Other links and buttons still work on their own. With no picture, the link takes the link color.

```html demo
<ul class="bb-cards" style="--bb-card-min: 20rem">
  <li class="bb-card">
    <h3 class="bb-card__title"><a class="bb-card__link" href="https://capitol.texas.gov/BillLookup/History.aspx?LegSess=89R&amp;Bill=HB128">HB 128</a></h3>
    <p class="bb-card__text">Relating to certain sister-city agreements between governmental entities and foreign countries and communities.</p>
    <p class="bb-card__meta">50 actions, 4 record votes · <a href="https://capitol.texas.gov/BillLookup/Text.aspx?LegSess=89R&amp;Bill=HB128">Bill text</a></p>
  </li>
  <li class="bb-card">
    <h3 class="bb-card__title"><a class="bb-card__link" href="https://capitol.texas.gov/BillLookup/History.aspx?LegSess=89R&amp;Bill=SB17">SB 17</a></h3>
    <p class="bb-card__text">Relating to the purchase or acquisition of an interest in real property by certain aliens or foreign entities.</p>
    <p class="bb-card__meta">148 actions, 28 record votes · <a href="https://capitol.texas.gov/BillLookup/Text.aspx?LegSess=89R&amp;Bill=SB17">Bill text</a></p>
  </li>
</ul>
```

## Picked

For cards that choose what the page shows, use `aria-pressed` on `<button>` cards. For links, put `aria-current="true"` on the card or on its `.bb-card__link`.

```html demo
<div class="bb-cards" style="--bb-card-min: 12rem">
  <button class="bb-card" type="button" aria-pressed="true"><span class="bb-card__title">Fixed tilt</span><span class="bb-card__text">Panels face south and stay put.</span></button>
  <button class="bb-card" type="button" aria-pressed="false"><span class="bb-card__title">Tracking</span><span class="bb-card__text">Panels turn with the sun through the day.</span></button>
</div>
```

## Pictures

- `.bb-card__media` goes first and runs to the card's edges at 8 to 5. Set `--bb-card-ratio` on the grid for another shape. The picture is cropped to fit.
- Give images a `width` and `height`, and `loading="lazy"` below the first screen.
- With no picture, use a `<div class="bb-card__media">` with the name in it, so the row stays even.

```html demo
<ul class="bb-cards" style="--bb-card-min: 11rem; --bb-card-ratio: 16 / 9">
  <li class="bb-card">
    <div class="bb-card__media" aria-hidden="true">Seedling log</div>
    <h3 class="bb-card__title"><a class="bb-card__link" href="#pictures">Seedling log</a></h3>
    <p class="bb-card__meta"><i class="bb-dot bb-dot--sm" style="--bb-swatch: var(--chart-3)"></i>Draft</p>
  </li>
</ul>
```

## The grid

- `.bb-cards` fits as many equal columns as it can, none narrower than `--bb-card-min`. For three across a 1,180px page, set it to about 20rem.
- On phones cards take the full width. Small gallery cards read better in twos: set `--bb-card-min-sm: 9rem`.
- Cards in a row are the same height, with the last line at the bottom.
- Keep the parts and their order the same in every card of a grid.

## Accessibility

- A card is one tab stop, plus any extra links in it.
- With `.bb-card__link`, a screen reader reads only that link's text, so make it the name of the thing, not "Read more". When the card itself is the button, everything in it is read.
- The picture repeats what the heading says, so its `alt` is empty. Describe it only if it adds something.
- Use a `<ul>` for a gallery, so the number of cards is announced, and real headings in it.
- Focus draws a ring around the whole card. In forced colors a picked card gets a heavy outline.

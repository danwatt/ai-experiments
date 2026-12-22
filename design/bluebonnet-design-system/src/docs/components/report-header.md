---
title: Report header
summary: The top of a report or an explorer: topic, a headline that states the finding, a dek, who and when.
keywords: masthead, title, headline, kicker, dek, byline, date, data as of, stamp, tools
classes: bb-head, bb-byline, bb-stamp
react: ReportHeader
related: components/report-layout, components/takeaway, components/caveat, components/theme-switch, patterns/write-a-report
---

```html thumb
<div style="width:14rem;border-bottom:var(--rule-double);padding-bottom:8px"><div class="bb-head__kicker" style="margin-bottom:4px">Census · Texas</div><div style="margin:0;font:700 19px/1.1 var(--font-display)">Texas grew by 4 million people in ten years</div><div class="bb-byline" style="margin-top:6px"><span>Aug 12, 2021</span></div></div>
```

```html demo
<header class="bb-head">
  <p class="bb-head__kicker">Census · Texas</p>
  <h1 class="bb-head__title">Texas grew by 4 million people in ten years</h1>
  <p class="bb-head__dek">More than half of its counties shrank all the same. The growth went to the big metro areas and the suburbs around them.</p>
  <p class="bb-byline"><span>By <b>the data desk</b></span><span>Published <time datetime="2021-08-20">Aug 20, 2021</time></span><span>Data as of <time datetime="2021-08-12">Aug 12, 2021</time></span></p>
</header>
```
```jsx
<ReportHeader kicker="Census · Texas"
  title="Texas grew by 4 million people in ten years"
  dek="More than half of its counties shrank all the same. The growth went to the big metro areas and the suburbs around them."
  byline={[<>By <b>the data desk</b></>, "Published Aug 20, 2021", "Data as of Aug 12, 2021"]} />
```

## When to use

- At the top of every report, brief, map and explorer. Once per page.
- With `--compact` when a map, a chart or a tool should be on screen without scrolling, or when the title is long.

## When not to use

- For a heading inside the page. Use an `<h2>`, or a section heading in an [explorer](page:patterns/build-an-explorer).
- For the site's name and links. That is the [navbar](page:components/navbar), above it.

## Variants

### Compact

The title is 24 to 36px instead of 32 to 48px and runs up to 48 characters, the dek is body size, and there is less space above and below.

```html demo
<header class="bb-head bb-head--compact">
  <p class="bb-head__kicker">Data explorer</p>
  <h1 class="bb-head__title">Population of Texas counties, 2010 and 2020</h1>
  <p class="bb-head__dek">All 254 counties, from two census counts.</p>
  <p class="bb-byline"><span class="bb-stamp">Data as of Aug 12, 2021</span><span>U.S. Census Bureau</span></p>
</header>
```
```jsx
<ReportHeader className="bb-head--compact" kicker="Data explorer"
  title="Population of Texas counties, 2010 and 2020"
  dek="All 254 counties, from two census counts."
  byline={[<span className="bb-stamp">Data as of Aug 12, 2021</span>, "U.S. Census Bureau"]} />
```

### Tools at the top right

`.bb-head__tools`, first in the head, floats to the right of the kicker. Use it for a [theme switch](page:components/theme-switch) or a [copy link](page:components/copy-and-download) button. A `.bb-seg` can be the tools box itself.

```html demo
<header class="bb-head bb-head--compact">
  <div class="bb-head__tools"><button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" id="head-copy">Copy link</button></div>
  <p class="bb-head__kicker">Census · Texas</p>
  <h1 class="bb-head__title">143 of 254 counties lost people</h1>
</header>
<header class="bb-head bb-head--compact">
  <div class="bb-head__tools bb-seg" id="head-view" role="group" aria-label="View"><button type="button" data-value="map" aria-pressed="true">Map</button><button type="button" data-value="table" aria-pressed="false">Table</button></div>
  <p class="bb-head__kicker">Data explorer</p>
  <h1 class="bb-head__title">Change by county</h1>
</header>
```
```js run
import { copyLink, segmented } from "./dist/1.2/bluebonnet-report.js";

copyLink(document.getElementById("head-copy"));
segmented(document.getElementById("head-view"), { onChange: (view) => console.log(view) });
```

### Data stamp

`.bb-stamp` says how fresh the numbers are. It fits in the byline, or under a chart or a table that is refreshed on its own. `--stale` turns the dot to the warning color. Say so in words too.

```html demo row
<span class="bb-stamp">Data as of Dec 1, 2026</span>
<span class="bb-stamp bb-stamp--stale">Last updated Mar 3, 2026. The source has newer numbers.</span>
```

## Writing it

- **Kicker:** topic · place. A few words, in sentence case. The small caps are drawn for you.
- **Title:** what you found, not the topic. "Texas grew by 4 million people in ten years", not "Texas population trends". For a tool that has no finding, name the data and the years.
- **Dek:** one or two sentences with the measure, the place and the second most important fact.
- **Byline:** who, when it was published, and "Data as of". Put dates in a `<time>`. The dots between the parts are added for you.
- Up to about 22 characters fit on a line of a full-size title. If it breaks over four lines, shorten it or use `--compact`.

## Accessibility

- The title is the page's `<h1>`, and the only one.
- The dots in the byline are drawn by the stylesheet. Screen readers may read them as "dot", so don't type your own as well.
- The tools come first in the source, so the keyboard reaches them before the text. Keep them to one or two.

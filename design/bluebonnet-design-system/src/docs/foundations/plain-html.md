---
title: Plain HTML
summary: What you get from the stylesheet with no classes at all, and how to override it.
keywords: classless, base, reset, defaults, semantic html, element styles, body, links, lists, blockquote, details, kbd
related: foundations/typography, components/report-layout, get-started/install
---

Link the stylesheet and write ordinary HTML. Headings, text, links, lists, quotes, code and rules come out styled, in light and dark. Start here and add classes only where you need them.

```html demo
<h1>Guadalupe River</h1>
<p>The river rises in <strong>Kerr County</strong> and runs about 230 miles to the coast. Canyon Lake, <a href="#">finished in 1964</a>, holds back floods for the towns below it.</p>
<h2>Before you go</h2>
<ul>
  <li>Check the flow at the Spring Branch gauge, <code>08167500</code>.</li>
  <li>Leave no glass on the river in New Braunfels.</li>
</ul>
<blockquote>The gauge reports every 15 minutes, so check it the morning you go.</blockquote>
<details>
  <summary>What does <abbr title="cubic feet per second">cfs</abbr> mean?</summary>
  <p>The volume of water that passes a point each second.</p>
</details>
<hr>
<small>River data: <a href="https://waterdata.usgs.gov/">USGS</a>.</small>
```

## What each element gets

| Element | Style |
| --- | --- |
| `body` | Serif text on the page color. No margin, no width: put the content in [`.bb-report` or `.bb-container`](page:foundations/layout). |
| `h1` to `h4` | The heading styles, with space above. |
| `p`, `ul`, `ol`, `dl`, `blockquote` | Stop at 40rem, so lines stay readable. |
| `a` | Brand color, underlined. A visited link takes its own color. |
| `code`, `kbd`, `samp`, `pre` | Monospace. `code` and `pre` sit on the sunken surface. |
| `button`, `input`, `select`, `textarea` | The sans, and nothing else. Add [`.bb-btn`](page:components/button) or [`.bb-field__control`](page:components/field). |
| `table` | The sans with even digits and collapsed borders. Add [`.bb-table`](page:components/table) for lines and padding. |
| `hr`, `small`, `figure`, `summary`, `abbr` | A hairline; muted small text; no margin; a pointer; a dotted underline. |
| Anything focused | The focus ring. |

## Overriding it

Every one of these rules sits in `:where()`, which gives it no weight. A single class or element selector in your page wins, in any order, with no `!important`.

```css
p { max-width: none; }
.intro a { text-decoration: none; }
```

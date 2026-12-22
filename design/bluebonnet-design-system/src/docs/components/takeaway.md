---
title: Takeaway
summary: The findings in three or four lines at the top of a report, for the reader who stops there.
keywords: summary, short version, key points, tldr, findings, highlights, executive summary
classes: bb-takeaway
react: Takeaway
related: components/report-header, components/stat, components/caveat, patterns/write-a-report
---

```html thumb
<aside class="bb-takeaway" style="width:14rem;padding-bottom:8px;font:var(--text-control)"><div class="bb-takeaway__label">The short version</div><ul><li>Texas grew 15.9%.</li><li>143 counties shrank.</li></ul></aside>
```

```html demo open
<aside class="bb-takeaway" aria-label="The short version">
  <p class="bb-takeaway__label">The short version</p>
  <ul>
    <li>Texas grew by 4.0 million people from 2010 to 2020, more than any other state.</li>
    <li>The rate, 15.9%, was the slowest since the 1930s.</li>
    <li>143 of 254 counties lost people. Harris County alone added 638,686.</li>
  </ul>
</aside>
```
```jsx
<Takeaway items={[
  "Texas grew by 4.0 million people from 2010 to 2020, more than any other state.",
  "The rate, 15.9%, was the slowest since the 1930s.",
  "143 of 254 counties lost people. Harris County alone added 638,686.",
]} />
```

## When to use

- Under the [header](page:components/report-header) of a report with more than two or three sections.
- Someone who reads only this should get the story.

## When not to use

- On a short piece with one finding. The headline already says it.
- For figures side by side. Use a [row of stats](page:components/stat), under the takeaway.
- For what the data can't show. Use a [caveat](page:components/caveat).
- To repeat the headings of the page. Use [on this page](page:components/on-this-page).

## Variants

### Numbered

Use an `<ol>` when the text refers to a finding by its number, or when they come in order.

```html demo
<aside class="bb-takeaway" aria-label="Three findings">
  <p class="bb-takeaway__label">Three findings</p>
  <ol>
    <li>The state grew twice as fast as the country.</li>
    <li>Most of the growth went to a few metro areas.</li>
    <li>Most rural counties shrank.</li>
  </ol>
</aside>
```
```jsx
<Takeaway ordered label="Three findings" items={[
  "The state grew twice as fast as the country.",
  "Most of the growth went to a few metro areas.",
  "Most rural counties shrank.",
]} />
```

### One paragraph

When the findings make one argument, a paragraph reads better than a list.

```html demo
<aside class="bb-takeaway" aria-label="The short version">
  <p class="bb-takeaway__label">The short version</p>
  <p style="margin: 0">Texas added 4.0 million people in ten years, and most of its counties had no part in it. The growth went to the big metro areas and their suburbs.</p>
</aside>
```

## Writing it

- Three or four findings, one sentence each, the most important first.
- Each one is a full statement with its number and what it is compared to. "15.9%, the slowest since the 1930s", not "Growth slowed".
- Use the same figures as the body, rounded the same way.
- Keep doubt with the claim it belongs to: "about 58 (estimate)".

## Accessibility

- An `<aside>` with an `aria-label` is a landmark, so a screen reader can jump to it. Use the same words as the visible label.
- The dashes and numbers are drawn by the stylesheet. The list is a real `<ul>` or `<ol>`, so its length is still read out.

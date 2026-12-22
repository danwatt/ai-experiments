---
title: Page footer
summary: Closes a page: who made it, where the data came from, when it was updated.
keywords: footer, colophon, credits, attribution, methodology, about
classes: bb-foot
related: components/sources, components/notes-and-citations, components/caveat, patterns/cite-sources
---

```html thumb
<div class="bb-foot" style="width:14rem;margin:0;font-size:12px;line-height:17px"><p>Data: EIA, updated Dec 1, 2026.</p><ul class="bb-foot__links"><li>Code</li><li>Prompt</li><li>All demos</li></ul></div>
```

```html demo
<footer class="bb-foot">
  <p>Data: <a href="https://www.eia.gov/opendata/">US Energy Information Administration</a>, monthly, downloaded December 1, 2026. Recent months are preliminary.</p>
  <ul class="bb-foot__links">
    <li><a href="https://github.com/danwatt/ai-experiments">Code</a></li>
    <li><a href="https://danwatt.github.io/ai-experiments/data/us-oil-gas/prompt.html">Prompt</a></li>
    <li><a href="https://danwatt.github.io/ai-experiments/">All demos</a></li>
  </ul>
</footer>
```

## When to use

- At the end of every page that shows data and isn't an article: an explorer, a dashboard, a tool, an index.
- For the source, the date of the data, short notes on method, and links to the code or the prompt.

## When not to use

- For the numbered sources of an article. Those go in [sources](page:components/sources), where each footnote links to its entry and back. An article can have both: `.bb-sources` first, then a footer with the date and links.
- For the source of one chart. Put it under the [chart](page:charts/figure), where the reader needs it.
- For a limit the reader has to know to read the page right. Use a [caveat](page:components/caveat) near the top.

## With notes on method

Paragraphs, lists and a small heading need no classes. Keep it to what a careful reader would check.

```html demo
<footer class="bb-foot">
  <h2>Source and method</h2>
  <p>Countywide counts come from the <a href="https://www.tarrantcountytx.gov/en/elections/past-election-information/2026-archives/november-3--2026--joint-general-and-special-election-results.html">Tarrant County canvass</a> of November 17, 2026: 87 party-labeled races, 58 of them contested.</p>
  <ul>
    <li>Margin is the leader's votes minus the runner-up's, as a share of all valid votes in the race.</li>
    <li>One voter can vote in many races, so don't add votes across them.</li>
  </ul>
</footer>
```

If the notes run past a screen on a phone, fold them into [methods](page:components/notes-and-citations) above the footer and keep the footer short.

## Accessibility

- Use one `<footer>`, outside `<main>`, so screen readers list it as the page's footer.
- Links keep their color and underline. Say where each one goes.

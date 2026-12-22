---
title: Code block
summary: Code on a page, with a language bar, a copy button, line numbers, marked lines and callouts.
keywords: syntax highlighting, highlight.js, snippet, listing, diff, terminal, shell, pre, copy, tk-kw
classes: bb-code, tk
js: bluebonnet-code.js: highlightBlocks, copyButtons, highlight, toLines, splitLines, parseRanges
related: get-started/editor-themes, components/copy-and-download, components/report-layout, foundations/typography
---

```html thumb
<figure class="bb-code" style="width:13.5rem;margin:0"><div class="bb-code__frame"><div class="bb-code__bar" style="min-height:26px"><span class="bb-code__lang">Python</span></div><pre class="bb-code__body" style="padding:6px 0;font-size:12px;line-height:18px"><code><span class="bb-code__line"><span class="tk-kw">def</span> <span class="tk-fn">growth</span>(a, b):</span><span class="bb-code__line is-hl">    <span class="tk-kw">return</span> b / a - <span class="tk-num">1</span></span></code></pre></div></figure>
```

```html demo
<figure class="bb-code bb-code--numbered" data-hl="2-4">
  <figcaption class="bb-code__title">The median peak</figcaption>
  <div class="bb-code__frame">
    <div class="bb-code__bar">
      <span class="bb-code__lang">Kotlin</span><span class="bb-code__file">src/main/kotlin/Bloom.kt</span>
      <div class="bb-code__tools"><button type="button" class="bb-code__btn" data-bb-copy hidden><span>Copy</span></button></div>
    </div>
    <pre class="bb-code__body" tabindex="0"><code class="language-kotlin">fun List&lt;Bloom&gt;.medianPeak(): DayOfYear? {
    if (isEmpty()) return null // no reports yet
    val days = map { it.peak.dayOfYear }.sorted()
    return DayOfYear(days[days.size / 2])
}</code></pre>
  </div>
</figure>
```

Link the code stylesheet after the main one. Then run highlight.js and the copy buttons once:

```html
<link rel="stylesheet" href="./dist/1.2/bluebonnet.css">
<link rel="stylesheet" href="./dist/1.2/bluebonnet-code.css">
<script type="module">
  import hljs from "https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.13.0/es/highlight.min.js";
  import { highlightBlocks, copyButtons } from "./dist/1.2/bluebonnet-code.js";
  highlightBlocks(document, { hljs });
  copyButtons();
</script>
```

Don't load a highlight.js theme as well. The colors come from Bluebonnet, so code follows the page's theme and palette.

## When to use

- For code, a config file or a command that the reader will read closely or copy.
- For the lines that changed in a file.
- For a query or a formula, when the methods depend on it.

## When not to use

- For a name or a command inside a sentence. Use `<code>`, which needs no class.
- For a few plain lines on a page with no code stylesheet. `<pre>` looks right by itself.
- For data. Use a [table](page:components/table).

## Marks and numbers

- `data-hl="2-4"` on the figure or the `<code>` marks lines. Lists and ranges work: `"3,5-7"`.
- `--numbered` shows line numbers. To start at line 9, set `style="--bb-start: 8"` on the figure.
- `--wrap` wraps long lines instead of scrolling them. With numbers on, a wrapped line stays clear of the number column.

```html demo
<figure class="bb-code bb-code--numbered bb-code--wrap" style="--bb-start: 8" data-hl="2">
  <div class="bb-code__frame">
    <div class="bb-code__bar"><span class="bb-code__lang">SQL</span><span class="bb-code__file">growth.sql</span></div>
    <pre class="bb-code__body" tabindex="0"><code class="language-sql">select county, pop_2020, pop_2010,
  round(100.0 * (pop_2020 - pop_2010) / pop_2010, 1) as growth_pct -- rounded once, here, so the page and the chart agree
from counties
order by growth_pct desc;</code></pre>
  </div>
</figure>
```

`data-hl` counts from the first line shown, whatever number it carries.

## Without a script

Tag the words yourself with the `.tk-` classes and wrap each line in a `.bb-code__line`. Leave off the `language-` class, so `highlightBlocks()` leaves the block alone. The next three examples are written this way.

### Diff

Mark a line `.is-add` or `.is-del` and start every line with a `.bb-code__sign`.

```html demo closed
<figure class="bb-code">
  <div class="bb-code__frame">
    <div class="bb-code__bar"><span class="bb-code__lang">Kotlin</span><span class="bb-code__file">Bloom.kt</span></div>
    <pre class="bb-code__body" tabindex="0"><code><span class="bb-code__line"><span class="bb-code__sign"> </span><span class="tk-kw">data class</span> <span class="tk-type">Bloom</span>(</span><span class="bb-code__line is-del"><span class="bb-code__sign">−</span>    <span class="tk-kw">val</span> peak: <span class="tk-type">Int</span>,</span><span class="bb-code__line is-add"><span class="bb-code__sign">+</span>    <span class="tk-kw">val</span> peak: <span class="tk-type">LocalDate</span>,</span><span class="bb-code__line is-add"><span class="bb-code__sign">+</span>    <span class="tk-kw">val</span> reports: <span class="tk-type">Int</span> = <span class="tk-num">0</span>, <span class="tk-com">// counted, not verified</span></span><span class="bb-code__line"><span class="bb-code__sign"> </span>)</span></code></pre>
  </div>
</figure>
```

### Shell session

The prompt can't be selected, and output is muted.

```html demo closed
<figure class="bb-code">
  <div class="bb-code__frame">
    <div class="bb-code__bar"><span class="bb-code__lang">Shell</span></div>
    <pre class="bb-code__body" tabindex="0"><code><span class="bb-code__line"><span class="bb-code__prompt">$ </span>python3 docs.py components/code-block</span><span class="bb-code__line bb-code__out">docs: 108 pages, 1 files changed, 0 problems in components/code-block</span></code></pre>
  </div>
</figure>
```

### Callouts

A `.bb-code__mark` at the end of a line matches a numbered note under the block. `.bb-code__source` credits the code.

```html demo closed
<figure class="bb-code">
  <div class="bb-code__frame">
    <div class="bb-code__bar"><span class="bb-code__lang">Python</span></div>
    <pre class="bb-code__body" tabindex="0"><code><span class="bb-code__line"><span class="tk-kw">def</span> <span class="tk-fn">median_peak</span>(reports: <span class="tk-type">list</span>[<span class="tk-type">Report</span>]) -&gt; <span class="tk-type">float</span> | <span class="tk-num">None</span>:</span><span class="bb-code__line">    days = [r.day_of_year <span class="tk-kw">for</span> r <span class="tk-kw">in</span> reports <span class="tk-kw">if</span> r.verified]<span class="bb-code__mark">1</span></span><span class="bb-code__line">    <span class="tk-kw">return</span> <span class="tk-fn">median</span>(days) <span class="tk-kw">if</span> days <span class="tk-kw">else</span> <span class="tk-num">None</span><span class="bb-code__mark">2</span></span></code></pre>
  </div>
  <ol class="bb-code__notes">
    <li>Preliminary reports are left out until a second observer confirms them.</li>
    <li>No verified reports means no peak yet, not a peak on day zero.</li>
  </ol>
  <p class="bb-code__source">Adapted from a sample script.</p>
</figure>
```

## Colors

Six colors mark the structure. Everything else stays ink: variables, parameters, operators, punctuation. Keywords are semibold and comments italic, so code still reads in grayscale.

| Class | Token | Marks |
| --- | --- | --- |
| `.tk-kw` | `code-keyword` | Keywords, storage |
| `.tk-str` | `code-string` | Strings, regular expressions |
| `.tk-num` | `code-number` | Numbers, literals, constants, escapes |
| `.tk-com` | `code-comment` | Comments and doc comments |
| `.tk-fn` | `code-function` | Functions, attributes, JSON keys, CSS properties |
| `.tk-type` | `code-type` | Types, classes, annotations, tags, built-ins |

Each is at least 4.5:1 on the page, on the block, and on a marked, added or removed line, in every palette and both themes. The same colors are made into [themes for editors, terminals and other sites](page:get-started/editor-themes).

## Your own highlighter

`toLines()` takes highlighted HTML from any tool and wraps each line. It closes and reopens a span that runs over a line break, such as a block comment. `splitLines()` is the same without the wrapping, and `parseRanges()` turns `"1-4, 8"` into line numbers.

```html demo closed
<figure class="bb-code bb-code--numbered">
  <div class="bb-code__frame">
    <div class="bb-code__bar"><span class="bb-code__lang">TypeScript</span><span class="bb-code__file">peak.ts</span></div>
    <pre class="bb-code__body" tabindex="0"><code id="own-lines"></code></pre>
  </div>
</figure>
```
```js run
import { toLines, parseRanges } from "./dist/1.2/bluebonnet-code.js";

const html = `<span class="tk-com">/**
 * Day of year of the median peak,
 * or null before the first report.
 */</span>
<span class="tk-kw">export function</span> <span class="tk-fn">medianPeak</span>(days: <span class="tk-type">number</span>[]) {
  <span class="tk-kw">if</span> (days.length === <span class="tk-num">0</span>) <span class="tk-kw">return</span> <span class="tk-num">null</span>;
  <span class="tk-kw">const</span> sorted = [...days].sort((a, b) =&gt; a - b);
  <span class="tk-kw">return</span> sorted[Math.floor(sorted.length / <span class="tk-num">2</span>)];
}`;
document.getElementById("own-lines").innerHTML = toLines(html, { hl: parseRanges("1-4, 8") });
```

## In a report

A code block takes the wide column by itself, and a titled one is numbered "Listing 1". On paper long lines wrap and the buttons are left out.

## Accessibility

- Give the `<pre>` `tabindex="0"`, so arrow keys can scroll a long line.
- Line numbers, prompts and diff signs aren't selected when the reader copies by hand.
- A diff shows added and removed lines by sign as well as by color.
- Start the copy button `hidden`. `copyButtons()` shows it, so a page without scripts has no dead button.
- "Copied" replaces the button's label for a moment. If the browser blocks copying, it says "Press Ctrl+C".

---
title: Pull quote
summary: A sentence set large between two rules, to slow the reader down on the words that matter.
keywords: blockquote, quotation, callout, testimony, cite
classes: bb-pullquote
related: components/takeaway, components/report-layout, foundations/typography
---

```html thumb
<blockquote class="bb-pullquote" style="width:13.5rem;margin:0;padding:10px 0;font-size:18px;line-height:23px"><p>“A general diffusion of knowledge being essential…”</p><footer>Texas Constitution</footer></blockquote>
```

```html demo open
<blockquote class="bb-pullquote">
  <p>“A general diffusion of knowledge being essential to the preservation of the liberties and rights of the people…”</p>
  <footer>Texas Constitution, article 7, section 1</footer>
</blockquote>
```

## When to use

- For a quote from a person or a document that carries the point better than a summary.
- For one line from the piece itself that is worth seeing twice. Leave the attribution out.

## When not to use

- For the findings. Use a [takeaway](page:components/takeaway).
- For a long passage. Use a plain `<blockquote>` in the text, which needs no class.
- More than once or twice in a report. Each one stops the reader.

## Writing it

- One or two sentences, up to about 25 words. Mark a cut with an ellipsis (…).
- Type the quotation marks yourself, as curly quotes.
- Put who said it and what they are to the story in a `<footer>`. For a person that is their role, and their name only if it is public.
- In a [report](page:components/report-layout) it sits in the text column. Lines are balanced, so no single word is left on the last one.

## Accessibility

- Use a `<blockquote>`, so a screen reader says that it is a quote.
- A line repeated from the text is read twice. That is fine once. If you do it often, add `aria-hidden="true"` to the repeats.

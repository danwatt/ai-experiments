---
title: Icons
summary: How to draw an icon that lines up with text and takes its color. Bluebonnet doesn't ship an icon set.
keywords: svg, lucide, symbol, glyph, logo, currentColor, bb-icon
classes: bb-icon
track: bb-icon
related: components/button, components/alert, foundations/accessibility
---

Use [Lucide](https://lucide.dev) icons, pasted into the page as inline SVG with `.bb-icon`. They come out at 20px with a 1.75px stroke, in the color of the text around them, so they follow the theme and palette.

```html demo row
<button class="bb-btn bb-btn--secondary" type="button"><svg class="bb-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>Download CSV</button>
<span><svg class="bb-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z"/></svg> Llano County</span>
```

- Keep the icon's own `viewBox="0 0 24 24"` and drop its `width`, `height`, `stroke` and `fill`.
- Set another size with `width` and `height` in your CSS.

## A button with only an icon

It needs a name for people who can't see the icon. Add a [tooltip](page:components/tooltip) if the icon isn't obvious.

```html demo row
<button class="bb-btn bb-btn--secondary bb-btn--icon" type="button" aria-label="Close"><svg class="bb-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
```

## Rules

- An icon beside a word is decoration: `aria-hidden="true"`. An icon alone gets an `aria-label` on its button or link.
- Don't use an icon as the only sign of a status. Pair it with a word.
- No emoji as icons.
- [Alerts](page:components/alert), [sort arrows](page:components/table), and [download links](page:components/copy-and-download) bring their own.
- There is no logo. Where a page needs a mark, set the name in `--font-display` at weight 700.

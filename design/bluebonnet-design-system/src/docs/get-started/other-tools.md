---
title: Other tools
summary: Bluebonnet's colors, type and spacing in Tailwind, in Figma, or read straight from a file.
keywords: tailwind, preset, figma, tokens studio, tokens.json, design tokens, css variables, json, native apps
related: foundations/color, get-started/editor-themes, get-started/install
---

All of these are built from `tokens.json`, so they match the stylesheet of the same release.

## Any page, without the components

`bluebonnet-tokens.css` has the custom properties, the `text-*` classes and both themes, and nothing else. Use it beside another component library. It names the fonts but doesn't load them.

```html
<link rel="stylesheet" href="./dist/1.2/bluebonnet-tokens.css">
```

```css
.card {
  background: var(--surface-raised);
  border: var(--rule-hair);
  padding: var(--space-4);
}
```

[Palettes](page:foundations/palettes) work with it the same way.

## Tailwind

The preset adds the colors, fonts, spacing, corners, shadows and text widths as utilities. Its values are `var()` references, so light, dark and palettes keep working. Link `bluebonnet-tokens.css` too, or they have nothing to refer to.

```js file=tailwind.config.js
module.exports = {
  presets: [require("./dist/1.2/tailwind.preset.js")],
  content: ["./src/**/*.html"],
};
```

```html
<p class="bg-surface-raised text-ink-muted p-bb-4">Eight counties</p>
```

Spacing keys start with `bb-`, so Tailwind's own scale stays as it is.

The preset is in the format of Tailwind 3. In Tailwind 4, load a config file with `@config`.

## Figma

`tokens.figma.json` is for the [Tokens Studio](https://tokens.studio) plugin. Import the file, then turn on the `global` set with either `light` or `dark`. Each palette has a pair of sets of its own, such as `crude-light` and `crude-dark`.

## tokens.json

The source of all of it. Read it to make files for a tool that isn't here.

```js run hidden
import { tokens } from "./docs/tokens.js";
const t = tokens.color.tokens.find((x) => x.name === "brand");
document.querySelector("#tok-sample code").textContent = JSON.stringify({ color: { tokens: [t] } }, null, 2);
```

<pre id="tok-sample"><code>{ "color": { "tokens": [ { "name": "brand", … } ] } }</code></pre>

| Key | What's in it |
| --- | --- |
| `color.tokens` | Every color in light and dark, with what it's for |
| `type.groups` | Text styles: size, line height, weight, tracking |
| `spacing`, `radius`, `shadow`, `rule`, `size`, `layout` | The other scales |
| `density` | The values compact density changes |
| `palettes.list` | Each palette's name, purpose and own color values |
| `release` | The release the file belongs to |

---
title: Versions
summary: What the version numbers promise, and moving a page from 1.1 to 1.2.
keywords: release, semver, upgrade, migrate, 1.1, 1.0, breaking changes, public sans, bricolage grotesque, frozen, pin
related: get-started/install, foundations/typography, get-started/contributing
---

A page links a folder, such as `dist/1.2/`. The folder holds the latest release of that version: 1.2.36, then 1.2.37, and so on.

- **A release inside a folder adds or fixes.** It doesn't rename or remove a class, a function or an option, or change a default. A page that links the folder gets the fixes and keeps working.
- **Anything that would break a page starts a new folder.** The old one stays where it is, frozen.

| Folder | What it is |
| --- | --- |
| `dist/1.2/` | The current version. Reports and analysis: serif text, ruled tables, charts, maps. |
| `dist/1.1/` | Frozen. Interface components on Public Sans and Bricolage Grotesque, with boxed tables. |
| `dist/bluebonnet.css` and the other files directly in `dist/` | A copy of 1.1 for the first pages that linked them. Frozen. 1.1 only added to 1.0, so pages from then work too. |

The release number is in the header of this site and in `tokens.json`. The [changelog](page:changelog) says what each one added. To keep a page from ever changing, copy the folder next to it.

## Move a page from 1.1 to 1.2

Change the link, then check the type. One thing is different enough to need work: **`--font-body` was a sans in 1.1. In 1.2 it is the serif.**

```html
<link rel="stylesheet" href="dist/1.2/bluebonnet.css">
```

Buttons, fields and tables get the sans on their own, unless the page's CSS says otherwise. Look for these:

| In the page's CSS | Change it to |
| --- | --- |
| `var(--font-body)` or `var(--font-display)` on a control, label, figure, legend or tip | `var(--font-ui)` |
| `font: inherit` on a button, select or input | Keep it, and add `font-family: var(--font-ui)` after it |
| Panels, tiles and legends that took a sans from `body` | `font-family: var(--font-ui)` on their container |
| A script that reads `--font-body` for a chart library | Read `--font-ui` |

Leave the serif on what people read: headings, introductions, notes in full sentences, sources.

To find the places:

```sh
grep -nE 'font-(body|display)|font: inherit' page.html page.js
```

Then list what is still serif, in the browser's console:

```js
[...document.querySelectorAll("button, select, input, label, td, th, svg text")]
  .filter((e) => /Serif/.test(getComputedStyle(e).fontFamily));
```

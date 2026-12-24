# Bluebonnet design system

A design system for data analysis, reporting and commentary, in the colors of a Texas roadside in April. Pages read like a printed report: serif text, ruled tables and figures, margin notes, sources at the end. It also has the controls, charts and maps an interactive page needs. Plain HTML, CSS and JavaScript modules, with React versions of the interface components. No build step for the pages that use it.

**Documentation: [index.html](index.html).** One page per component, with live examples, code, options and the demos that use it.

| Section | What's there |
| --- | --- |
| [Get started](docs/get-started/index.html) | Install, React, versions, other tools, contributing |
| [Foundations](docs/foundations/index.html) | Color, palettes, type, space, writing, states, accessibility |
| [Components](docs/components/index.html) | Actions, forms, navigation, feedback, tables and lists, report parts |
| [Charts](docs/charts/index.html) | Colors, figures, axes, tips, annotations, and a page per chart type |
| [Maps](docs/maps/index.html) | The base map with zoom, area colors, points, legends, tile maps |
| [Explainers and 3D](docs/explainers/index.html) | Step-through player, canvas, 3D stage |
| [Patterns](docs/patterns/index.html) | How the parts go together: reports, explorers, sources, estimates, missing data |
| [Helpers](docs/helpers/index.html) | Number formats, view state in the URL, loading data |
| [Templates](docs/templates/index.html) | Whole pages to copy |
| [Changelog](docs/changelog/index.html) | Every release |

## Use it

```html
<link rel="stylesheet" href="dist/1.2/bluebonnet.css">

<button class="bb-btn bb-btn--primary">Save report</button>
```

```js
import { fmt, table, sparkline } from "./dist/1.2/bluebonnet-report.js";
```

Semantic HTML looks right with no classes. The theme follows the operating system; `data-theme="light"` or `"dark"` on `<html>` forces one. [Install](docs/get-started/install.html) lists every file and what it is for.

## Versions

Pages link a folder, such as `dist/1.2/`. The folder is the major and minor version, and holds the latest release of it (`release` in `tokens.json`, such as 1.2.41). A release within a folder adds and fixes; it doesn't break a page that already links it. Anything that would break one starts a new folder.

| Folder | Notes |
| --- | --- |
| `dist/1.2/` | Current. |
| `dist/1.1/` | Interface components on Public Sans and Bricolage Grotesque. Frozen. |
| `dist/*.css`, `dist/*.js` | A copy of 1.1 for pages that link them. Frozen. |

## Work on it

| Path | What it is |
| --- | --- |
| `tokens.json` | Every color, size and type style, the palettes, and the version |
| `src/components.css`, `src/code.css` | The stylesheet, with a `@doc` block describing each component's classes |
| `dist/1.2/*.js`, `*.d.ts` | The JavaScript modules and their types. Written by hand, here |
| `src/docs/` | The documentation, a Markdown file per page. [How to write one](src/docs/README.md) |
| `build.py` | Builds the stylesheets, palettes, other tools' files, editor themes and documentation |
| `docs.py` | Builds only the documentation, and lists anything undocumented |
| `palettes.py`, `code_themes.py` | Used by `build.py`: palettes with their contrast checks, and editor themes |
| `tests/docs.html` | Opens every documentation page and lists script errors, overflow and dead links |
| `maps/` | Scripts that build the base-map data from Census and Natural Earth files, in Docker. [How](maps/README.md) |
| `diagrams/` | Draws D2 diagrams in Bluebonnet's colors, in Docker. [How](diagrams/README.md) |
| `templates/` | Whole pages to copy |

```bash
python3 build.py
```

Python 3, no packages. Everything in `docs/`, plus the generated files in `dist/1.2/` and `themes/`, is rebuilt; edit the sources instead. A change to a component is finished when its types, `@doc` block, documentation page and `CHANGELOG.md` entry say so, and the pages that needed it use it.

Keep the [Bluebonnet design system on claude.ai](https://claude.ai/artifact/ErAUuMP6rR6fDjwrewPu7m) in step (private until shared): it holds its own copy of `tokens.json`, `components.css` and `bluebonnet.js`.

---
title: Install
summary: The link tags to copy, what each file does, and using Bluebonnet from another site or from disk.
keywords: link, script, stylesheet, cdn, github pages, setup, import, module, fonts, google fonts, offline, file, theme script, import map
related: get-started/react, get-started/versions, foundations/plain-html, components/theme-switch
---

There is nothing to install. Link the stylesheet and write HTML.

```html file=page.html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>River levels</title>
<link rel="stylesheet" href="https://danwatt.github.io/ai-experiments/design/bluebonnet-design-system/dist/1.2/bluebonnet.css">
<body>
<main class="bb-report">
  <h1>The Guadalupe is low for June</h1>
  <p>Plain HTML already looks right. Add classes where you need them.</p>
</main>
```

## Where to link it from

| Your page is | Link |
| --- | --- |
| In this repository, two folders down | `../../design/bluebonnet-design-system/dist/1.2/bluebonnet.css` |
| Anywhere else | The address above. The scripts work from there too. |
| Somewhere that must keep working on its own | A copy of the whole `dist/1.2/` folder. The files find each other by relative path, so keep them together. |

The folder name is the version. See [Versions](page:get-started/versions) for what can change inside it.

## Add a script when you need one

Each script is a JavaScript module. Import what the page uses.

```html
<script type="module">
  import { fmt, table } from "./dist/1.2/bluebonnet-report.js";
</script>
```

| File | What it does |
| --- | --- |
| `bluebonnet.css` | Everything visual: tokens, plain HTML, components |
| `bluebonnet-report.js` | [Number formats](page:helpers/format-numbers), [tables](page:components/table-from-rows), [bars](page:components/bars), [controls](page:components/controls-bar), [view state](page:helpers/url-state), [diagrams](page:components/diagram), [the player](page:explainers/player) |
| `bluebonnet-marks.js` | [Charts](page:charts) and notes on them. Needs TanStack Charts, through an import map |
| `bluebonnet-charts.js` | [Chart colors](page:charts/choosing-colors) for a chart you build yourself |
| `bluebonnet-map.js` | [Base maps](page:maps/base-map), [shaded areas](page:maps/choropleth), [points](page:maps/points). Needs a file from `maps/` |
| `maps/us.js`, `texas.js`, `tarrant.js`, `dfw.js` | The shapes, roads, water and cities for those maps |
| `maps/tiles/us.js`, `tx.js` and the other states | Square and hex [tile layouts](page:maps/tile-grid) of the states, and of each state's counties |
| `maps/tiles/us-seats.js` | A hexagon per [House seat and electoral vote](page:maps/seats-and-votes) |
| `bluebonnet-tiles.js` | Street maps in Bluebonnet's colors. Needs [MapLibre](page:maps/maplibre) or [Leaflet](page:maps/leaflet) |
| `bluebonnet-canvas.js` | [Drawing on a canvas](page:explainers/canvas) |
| `bluebonnet-3d.js` | [3D scenes](page:explainers/stage). Needs three.js |
| `bluebonnet-code.css`, `bluebonnet-code.js` | [Code blocks](page:components/code-block) with highlighting. Needs highlight.js |
| `bluebonnet-theme.js` | The [light and dark switch](page:components/theme-switch) |
| `bluebonnet.js` | [React components](page:get-started/react). Needs React 18 |
| `palettes/crude.css` and 17 more, `palettes/all.css` | Other [palettes](page:foundations/palettes). Needs `bluebonnet.css` |
| `bluebonnet-tokens.css` | The custom properties and type classes alone, with no components and no fonts |
| `tailwind.preset.js`, `tokens.figma.json` | For [other tools](page:get-started/other-tools) |

Each `.js` file has a `.d.ts` beside it with its types, so an editor can complete options and show what they do.

### Charts need an import map

`bluebonnet-marks.js` draws with [TanStack Charts](https://tanstack.com/charts), which it doesn't bundle. Put an import map in the `<head>`, before any module script. The one in the [article template](root:templates/article.html) is complete: copy it whole.

## Light and dark

The page follows the reader's system with no script. To let them choose, add the [theme switch](page:components/theme-switch). Its script is a plain one, placed right after the switch, so the saved choice applies before the page shows.

```html
<div data-bb-theme-key="river-levels-theme"></div>
<script src="./dist/1.2/bluebonnet-theme.js"></script>
```

## Fonts

The stylesheet loads Source Serif 4, IBM Plex Sans Condensed and IBM Plex Mono from Google Fonts. Offline, or where that is blocked, the page falls back to fonts the reader has, and nothing breaks. `bluebonnet-tokens.css` names the fonts but doesn't load them.

To start the fonts sooner, add these above the stylesheet:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
```

## Opening a page from disk

Styles, the theme switch and the React file work on a page you double-click. Modules don't: browsers refuse to load them from a `file://` address. Serve the folder instead, then open the address it prints.

```sh
python3 -m http.server
```

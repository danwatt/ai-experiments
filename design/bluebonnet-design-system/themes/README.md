# Bluebonnet code themes for other tools

Built by `python3 build.py` (from `tokens.json` through `code_themes.py`). Don't edit these files by hand: change the tokens or the mapping and rebuild. The [syntax highlighting page](../syntax.html) shows them.

The six colors came from the danwatt.org WordPress theme ([danwatt-bluebonnet-wordpress-theme](https://github.com/danwatt/danwatt-bluebonnet-wordpress-theme), `assets/css/theme.css`), where they were the `--code-*` site tokens.

| Token | Light | Dark | Colors |
| --- | --- | --- | --- |
| `code-keyword` | `#3149a3` | `#8fa4ff` | keywords, semibold |
| `code-string` | `#2c6e2f` | `#8fd18a` | strings, regular expressions |
| `code-number` | `#8e2a6b` | `#e58ac4` | numbers, literals, constants, escapes |
| `code-comment` | `#5a5f78` | `#9c978a` | comments, italic |
| `code-function` | `#0b6661` | `#5ccfc6` | functions, attributes, keys, CSS properties |
| `code-type` | `#6a3fa8` | `#b9a0f0` | types, classes, annotations, tags, built-ins |

Everything else (variables, parameters, operators, punctuation) is `ink`.

## Palettes

Every [Bluebonnet palette](../palettes.html) builds into every format here, in light and dark: `highlightjs/bluebonnet-<palette>-{light,dark}.css`, `intellij/Bluebonnet <Palette> {Light,Dark}.icls`, `iterm/Bluebonnet <Palette> {Light,Dark}.itermcolors`, and themes named Bluebonnet <Palette> Light and Dark inside the IntelliJ plugin and the VS Code extension. The palettes are Crude, Grid, Docket, Newsprint, Blueprint, Chisos, Pecan, Marfa, Ballot, Capitol, Homecoming, Piney Woods, Marquee, Harvest, Prairie, Big Sky, Beautyberry, Fiesta, Barton Springs, Primrose, Aspen, Columbine, Centennial and Print.

- Code colors are the palette's `code-*` tokens, derived by `palettes.py`: keywords in the palette's brand, functions, numbers, strings and types from its accents or the six colors above, each fitted to 4.5:1 on `surface`, `surface-raised`, `surface-sunken`, `brand-soft` (the selection), `success-soft` and `danger-soft`. Print keeps everything ink except gray strings and comments.
- Grounds, selection, focus and buttons use the palette's tokens in the same places as Bluebonnet's.
- ANSI colors keep their hue (red stays red): the colored ones are the Bluebonnet ones below with their lightness moved until each has at least the contrast it has on Bluebonnet's background; black, white and bright black and white are the palette's neutrals.

All 50 VS Code themes were checked with a script: every syntax color clears 4.5:1 on the editor, the current line and the selection.

## highlight.js

`highlightjs/bluebonnet-light.css` and `bluebonnet-dark.css` follow highlight.js's theme format (`src/styles/`), on `surface-sunken`, and pass its checker with no warnings:

```bash
node tools/checkTheme.js src/styles/bluebonnet-light.css
```

To offer them upstream: fork [highlightjs/highlight.js](https://github.com/highlightjs/highlight.js), copy both files into `src/styles/`, run the checker, and open a PR. Don't touch `CHANGES.md` (maintainers write it). The project asks for an `Assisted-by:` trailer when a change was tool-assisted (`docs/ai-contributions.md`).

On a Bluebonnet page, use `dist/1.2/bluebonnet-code.css` instead: same colors as `var(--code-*)`, so code follows the page theme.

## IntelliJ IDEA and other JetBrains IDEs

- `intellij/bluebonnet-intellij.jar`: a plugin with Bluebonnet Light and Bluebonnet Dark, plus a light and dark theme for each palette, on Islands Light and Islands Dark (2025.3 and later). Install with Settings › Plugins › ⚙ › Install Plugin from Disk, then pick the theme in Settings › Appearance & Behavior › Appearance.
- `intellij/updatePlugins.xml`: a custom plugin repository listing the jar on GitHub Pages. A plugin installed from disk shows "Cannot update plugin. Choose where it was installed from" until some repository lists it. Add `https://danwatt.github.io/ai-experiments/design/bluebonnet-design-system/themes/intellij/updatePlugins.xml` in Settings › Plugins › ⚙ › Manage Plugin Repositories, then use "Choose where to get updates from" (or Find Action › Initialize Missing Plugin Update Sources). To ship a new version, bump `PLUGIN_PATCH` in `code_themes.py`, rebuild and push.
- `intellij/Bluebonnet Light.icls`, `Bluebonnet Dark.icls`: the editor colors alone, for any recent JetBrains IDE. Settings › Editor › Color Scheme › ⚙ › Import Scheme. They inherit from Default and Darcula.
- `intellij/bluebonnet-*.theme.json`: the UI theme sources packed into the jar.

Light editors are white (`surface-raised`) with `surface-sunken` around the islands; dark editors are `surface` with the darker `surface-sunken` around them. Selection is `bluebonnet-soft`, search hits `warning-soft`, errors a `danger` wave, warnings a `firewheel` wave, TODOs `paintbrush`.

Checked by loading the jar in a sandboxed IntelliJ IDEA 2026.3 (separate config and plugin folders): the plugin and both themes load with no warnings, and the IDE fetches `updatePlugins.xml` once it is set as a repository.

## VS Code

`vscode/bluebonnet-theme.vsix`: one extension with Bluebonnet Light and Bluebonnet Dark, plus a light and dark theme for each palette. `vscode/` also holds it unpacked (`package.json`, `themes/*-color-theme.json`).

1. Install: Extensions view › ⋯ › Install from VSIX…, or `code --install-extension bluebonnet-theme.vsix`.
2. Preferences: Color Theme (⌘K ⌘T) › Bluebonnet Light or Bluebonnet Dark.
3. To update, install a newer `.vsix` over it. It isn't on the Marketplace or Open VSX; publishing needs a publisher account there and `vsce publish` / `ovsx publish` with this file.

Syntax uses TextMate scopes (`VSC_TOKENS` in `code_themes.py`) in the same roles as highlight.js and IntelliJ: keywords bold, comments italic, variables, properties, operators and punctuation in `ink`. Semantic highlighting stays on, and VS Code maps semantic tokens onto those scopes; library functions take `code-type`, as highlight.js colors built-ins, and statics are italic, as in IntelliJ. The workbench uses the IntelliJ grounds: editor `surface-raised` (light) or `surface` (dark), sidebar, tabs, title and status bars on `surface-sunken`, selection `bluebonnet-soft`, focus and the active tab `bluebonnet`. The terminal takes the iTerm2 colors below.

All text colors clear 4.5:1 on their grounds, syntax colors on the editor, the current line and the selection. Checked by installing the `.vsix` into a throwaway VS Code profile (`--user-data-dir`, `--extensions-dir`): it installs as `danwatt.bluebonnet-theme@1.2.0`.

The `.vsix` is built with Python's `zipfile` in the layout `vsce` writes (`[Content_Types].xml`, `extension.vsixmanifest`, `extension/`), so the build needs no Node. Bump `VSCODE_PATCH` when the themes change.

## iTerm2

`iterm/Bluebonnet Dark.itermcolors` and `iterm/Bluebonnet Light.itermcolors`. Import with Settings › Profiles › Colors › Color Presets… › Import…, then pick the preset from the same menu. VS Code's terminal and the IntelliJ console use the same sixteen colors.

Dark: `ink` on `surface`, selection `bluebonnet-soft`, links `bluebonnet`. The eight normal ANSI colors are chart series (4.8 to 5.8:1 on the background) and the bright ones are text tokens (7.5:1 and up), so every normal and bright pair differs:

| | Black | Red | Green | Yellow | Blue | Magenta | Cyan | White |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Normal | `line-strong` | `chart-2` | `chart-6` | `chart-4` | `chart-1` | `chart-8` | `chart-3` | `ink-muted` |
| Bright | `code-comment` | `paintbrush` | `success` | `firewheel` | `bluebonnet` | `winecup` | `code-function` | `ink` |

Black is 3.9:1, as dark themes usually leave it; bright black, which shells use for dim text, is 6.2:1.

Light: `ink` on `surface-raised` (white). Normal colors are text tokens (6.4:1 and up); bright ones are lighter accents and chart series:

| | Black | Red | Green | Yellow | Blue | Magenta | Cyan | White |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Normal | `ink` | `danger` | `success` | `warning` | `bluebonnet` | `winecup` | `code-function` | `ink-muted` |
| Bright | `code-comment` | `paintbrush` | `chart-6` | `chart-4` | `bluebonnet-deep` | `code-type` | `chart-3` | `line-strong` |

Bright yellow is 2.2:1 and bright cyan 3.8:1; bright yellow on white is always hard to read. Bright white is `line-strong` (4.2:1) rather than true white, so text printed in it still shows.

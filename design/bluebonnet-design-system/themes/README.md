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

## highlight.js

`highlightjs/bluebonnet-light.css` and `bluebonnet-dark.css` follow highlight.js's theme format (`src/styles/`), on `surface-sunken`, and pass its checker with no warnings:

```bash
node tools/checkTheme.js src/styles/bluebonnet-light.css
```

To offer them upstream: fork [highlightjs/highlight.js](https://github.com/highlightjs/highlight.js), copy both files into `src/styles/`, run the checker, and open a PR. Don't touch `CHANGES.md` (maintainers write it). The project asks for an `Assisted-by:` trailer when a change was tool-assisted (`docs/ai-contributions.md`).

On a Bluebonnet page, use `dist/1.2/bluebonnet-code.css` instead: same colors as `var(--code-*)`, so code follows the page theme.

## IntelliJ IDEA and other JetBrains IDEs

- `intellij/bluebonnet-intellij.jar`: a plugin with two themes, Bluebonnet Light and Bluebonnet Dark, on Islands Light and Islands Dark (2025.3 and later). Install with Settings › Plugins › ⚙ › Install Plugin from Disk, then pick the theme in Settings › Appearance & Behavior › Appearance.
- `intellij/updatePlugins.xml`: a custom plugin repository listing the jar on GitHub Pages. A plugin installed from disk shows "Cannot update plugin. Choose where it was installed from" until some repository lists it. Add `https://danwatt.github.io/ai-experiments/design/bluebonnet-design-system/themes/intellij/updatePlugins.xml` in Settings › Plugins › ⚙ › Manage Plugin Repositories, then use "Choose where to get updates from" (or Find Action › Initialize Missing Plugin Update Sources). To ship a new version, bump `PLUGIN_PATCH` in `code_themes.py`, rebuild and push.
- `intellij/Bluebonnet Light.icls`, `Bluebonnet Dark.icls`: the editor colors alone, for any recent JetBrains IDE. Settings › Editor › Color Scheme › ⚙ › Import Scheme. They inherit from Default and Darcula.
- `intellij/bluebonnet-*.theme.json`: the UI theme sources packed into the jar.

Light editors are white (`surface-raised`) with `surface-sunken` around the islands; dark editors are `surface` with the darker `surface-sunken` around them. Selection is `bluebonnet-soft`, search hits `warning-soft`, errors a `danger` wave, warnings a `firewheel` wave, TODOs `paintbrush`.

Checked by loading the jar in a sandboxed IntelliJ IDEA 2026.3 (separate config and plugin folders): the plugin and both themes load with no warnings, and the IDE fetches `updatePlugins.xml` once it is set as a repository.

## iTerm2

`iterm/Bluebonnet Dark.itermcolors`: a dark color preset. Import with Settings › Profiles › Colors › Color Presets… › Import…, then pick Bluebonnet Dark from the same menu.

`ink` on `surface`, selection `bluebonnet-soft`, links `bluebonnet`. The eight normal ANSI colors are chart series (4.8 to 5.8:1 on the background) and the bright ones are text tokens (7.5:1 and up), so every normal and bright pair differs:

| | Black | Red | Green | Yellow | Blue | Magenta | Cyan | White |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Normal | `line-strong` | `chart-2` | `chart-6` | `chart-4` | `chart-1` | `chart-8` | `chart-3` | `ink-muted` |
| Bright | `code-comment` | `paintbrush` | `success` | `firewheel` | `bluebonnet` | `winecup` | `code-function` | `ink` |

Black is 3.9:1, as dark themes usually leave it; bright black, which shells use for dim text, is 6.2:1. The IntelliJ dark scheme's console uses the same sixteen. There is no light preset yet: add `"light"` to the iTerm loop in `code_themes.py` after giving the light ANSI set distinct bright colors.

---
title: Editor and terminal themes
nav: Editor themes
summary: Bluebonnet's code colors for VS Code, IntelliJ, iTerm2 and highlight.js, in every palette.
keywords: vs code, vscode, intellij, jetbrains, iterm2, terminal, ansi, highlight.js, color scheme, syntax, plugin, vsix, icls
related: components/code-block, foundations/palettes, get-started/other-tools
---

```css hidden
.dl { display: flex; flex-wrap: wrap; gap: var(--space-2); margin: var(--space-3) 0 var(--space-4); }
.eds { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr)); gap: var(--space-3); margin: var(--space-4) 0; }
.eds pre { margin: 0; padding: var(--space-4); border: var(--rule-hair); border-radius: var(--radius-md); color: var(--ink); }
.eds pre[data-theme="light"] { background: var(--surface-raised); }
.eds pre[data-theme="dark"] { background: var(--surface); }
.eds .k { color: var(--code-keyword); font-weight: 600; } .eds .s { color: var(--code-string); } .eds .n { color: var(--code-number); }
.eds .c { color: var(--code-comment); font-style: italic; } .eds .f { color: var(--code-function); } .eds .t { color: var(--code-type); }
```

<div class="eds">
<pre data-theme="light"><code><span class="c"># Percent change since the census</span>
<span class="k">def</span> <span class="f">change</span>(row: <span class="t">list</span>) -> <span class="t">float</span>:
    then, now = row[<span class="n">0</span>], row[<span class="n">1</span>]
    <span class="k">return</span> <span class="n">100</span> * (now / then - <span class="n">1</span>)</code></pre>
<pre data-theme="dark"><code><span class="c"># Percent change since the census</span>
<span class="k">def</span> <span class="f">change</span>(row: <span class="t">list</span>) -> <span class="t">float</span>:
    then, now = row[<span class="n">0</span>], row[<span class="n">1</span>]
    <span class="k">return</span> <span class="n">100</span> * (now / then - <span class="n">1</span>)</code></pre>
</div>

Six colors, plus plain ink for everything else, the same in every tool. Each holds 4.5 to 1 on the editor's background, the current line and the selection. All 18 [palettes](page:foundations/palettes) come in light and dark. For code on a web page, use the [code block](page:components/code-block) instead.

| Color | Colors in | Looks like |
| --- | --- | --- |
| `code-keyword` | Keywords, in bold | <b style="color:var(--code-keyword)">return</b> |
| `code-string` | Strings, regular expressions | <span style="color:var(--code-string)">"Llano"</span> |
| `code-number` | Numbers, constants, escapes | <span style="color:var(--code-number)">254</span> |
| `code-comment` | Comments, in italic | <i style="color:var(--code-comment)"># estimate</i> |
| `code-function` | Functions, attributes, keys, CSS properties | <span style="color:var(--code-function)">change()</span> |
| `code-type` | Types, classes, tags, built-ins | <span style="color:var(--code-type)">float</span> |

## VS Code

One extension with every theme.

<p class="dl"><a class="bb-btn bb-btn--primary" href="root:themes/vscode/bluebonnet-theme.vsix" download>Extension (.vsix)</a></p>

1. In the Extensions view, open the ⋯ menu, choose **Install from VSIX…** and pick the file. Or run the command below.
2. Press ⌘K ⌘T (Ctrl+K Ctrl+T) and pick Bluebonnet Light, Bluebonnet Dark, or a palette such as Bluebonnet Crude Dark.
3. It isn't on the Marketplace, so it doesn't update itself. Install a newer file over it.

```sh
code --install-extension bluebonnet-theme.vsix
```

## IntelliJ and other JetBrains editors

The plugin colors the whole window and needs version 2025.3 or later. A color scheme file changes only the editor, and works in any recent version.

<p class="dl"><a class="bb-btn bb-btn--primary" href="root:themes/intellij/bluebonnet-intellij.jar" download>Plugin (.jar)</a> <a class="bb-btn bb-btn--secondary" href="root:themes/intellij/Bluebonnet Light.icls" download>Light scheme (.icls)</a> <a class="bb-btn bb-btn--secondary" href="root:themes/intellij/Bluebonnet Dark.icls" download>Dark scheme (.icls)</a></p>

- **Plugin:** Settings › Plugins › ⚙ › Install Plugin from Disk. Then pick the theme in Settings › Appearance & Behavior › Appearance.
- **Updates:** the editor warns that it can't update a plugin installed from disk. Add the address below in Settings › Plugins › ⚙ › Manage Plugin Repositories.
- **Editor colors only:** Settings › Editor › Color Scheme › ⚙ › Import Scheme.

```text
https://danwatt.github.io/ai-experiments/design/bluebonnet-design-system/themes/intellij/updatePlugins.xml
```

## iTerm2

<p class="dl"><a class="bb-btn bb-btn--primary" href="root:themes/iterm/Bluebonnet Dark.itermcolors" download>Dark (.itermcolors)</a> <a class="bb-btn bb-btn--secondary" href="root:themes/iterm/Bluebonnet Light.itermcolors" download>Light (.itermcolors)</a></p>

In Settings › Profiles › Colors, open **Color Presets…**, choose **Import…** and pick the file. Then choose it from the same menu. The terminals inside VS Code and IntelliJ use the same sixteen colors once their themes are on.

## highlight.js, without Bluebonnet

Two plain theme files with fixed colors, for a site that doesn't use the rest.

<p class="dl"><a class="bb-btn bb-btn--secondary" href="root:themes/highlightjs/bluebonnet-light.css" download>bluebonnet-light.css</a> <a class="bb-btn bb-btn--secondary" href="root:themes/highlightjs/bluebonnet-dark.css" download>bluebonnet-dark.css</a></p>

```html
<link rel="stylesheet" href="bluebonnet-light.css" media="(prefers-color-scheme: light)">
<link rel="stylesheet" href="bluebonnet-dark.css" media="(prefers-color-scheme: dark)">
```

## Other palettes

The VS Code extension and the IntelliJ plugin already hold them all. For the others, pick one here.

<label class="bb-field"><span class="bb-field__label">Palette</span><select class="bb-field__control bb-select" id="pal"><option value="crude">Crude</option></select></label>

<p class="dl" id="pal-files" aria-live="polite"></p>

```js run hidden
import { palettes } from "./docs/tokens.js";
import { esc } from "./dist/1.2/bluebonnet-report.js";
const sel = document.getElementById("pal"), out = document.getElementById("pal-files");
const themes = new URL("themes/", new URL("../", new URL("./docs/tokens.js", import.meta.url)));
sel.innerHTML = palettes.slice(1).map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
const draw = () => {
  const p = palettes.find((x) => x.id === sel.value);
  out.innerHTML = ["Light", "Dark"].flatMap((t) => [`iterm/Bluebonnet ${p.name} ${t}.itermcolors`, `intellij/Bluebonnet ${p.name} ${t}.icls`, `highlightjs/bluebonnet-${p.id}-${t.toLowerCase()}.css`])
    .sort().map((f) => `<a class="bb-btn bb-btn--secondary bb-btn--sm" href="${encodeURI(themes.href + f)}" download>${esc(f.split("/")[1])}</a>`).join(" ");
};
sel.addEventListener("change", draw);
draw();
```

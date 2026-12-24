# D2 diagrams

Draws [D2](https://d2lang.com) diagrams in Bluebonnet's colors and fonts. Needs Docker and nothing else.

```bash
diagrams/render.sh path/to/flow.d2
```

It writes `path/to/flow.svg`. Commit both. Every color in the SVG is a CSS variable, so inside a page the diagram takes the page's palette and theme with no redrawing. How to write one and put it on a page: [the documentation](../docs/components/diagram.html).

| File | What it is |
| --- | --- |
| `render.sh` | Builds the image and runs `render.py` on the files you name, from the folder you are in. No network while it draws |
| `render.py` | Runs D2, swaps its colors for tokens and cleans up the SVG. `--palette` and `--theme` fix the colors; `--check` fails if an SVG is out of date |
| `bluebonnet.d2` | The classes (`focus`, `store`, `group`, …), line widths and text sizes |
| `examples/` | The diagrams in the documentation |

After changing `tokens.json`, `render.py` or `bluebonnet.d2`, draw the examples again: `diagrams/render.sh diagrams/examples/*.d2`. A page's diagrams don't need it when only color values change: those come from the page. The defaults inside the SVG, for a diagram opened by itself, do.

To change D2's version, edit the tag and digest in the `Dockerfile`, draw the examples again and look at them.

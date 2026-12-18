#!/usr/bin/env python3
"""Build dist/ from tokens.json and src/components.css.

  python3 build.py

Writes into dist/<version>/ (the version comes from tokens.json):
  bluebonnet-tokens.css  custom properties only (light, dark, prefers-color-scheme, print)
  bluebonnet.css         tokens + classless base + bb- components, ready to link
  tailwind.preset.js     Tailwind preset that points at the CSS variables
  tokens.figma.json      Tokens Studio (Figma) format: global, light and dark sets

Each version keeps its own folder so pages pinned to an older version never change under them.
dist/*.css and dist/*.js at the top level are 1.1, frozen for pages that link them; don't rebuild them.
The JavaScript files in dist/<version>/ (bluebonnet.js, bluebonnet-charts.js, bluebonnet-marks.js,
bluebonnet-report.js) are hand-maintained there.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
tokens = json.loads((ROOT / "tokens.json").read_text())
OUT = ROOT / "dist" / tokens["version"]

ALIAS = re.compile(r"^\{([A-Za-z0-9_.-]+)\}$")


def css_value(v):
    m = ALIAS.match(v)
    return f"var(--{m.group(1)})" if m else v


def themed(family):
    """Return {theme_id: [(name, value)]} for a color- or shadow-shaped family."""
    themes = [t["id"] for t in tokens["color"]["themes"]]
    out = {t: [] for t in themes}
    for tok in family["tokens"]:
        val = tok["value"]
        if isinstance(val, str):
            val = {themes[0]: val}
        for i, t in enumerate(themes):
            if t in val:
                out[t].append((tok["name"], css_value(val[t])))
            elif i > 0 and ALIAS.match(val[themes[0]]):
                # aliases resolve per theme, so re-declare them in later themes
                out[t].append((tok["name"], css_value(val[themes[0]])))
    return out


colors = themed(tokens["color"])
shadows = themed(tokens.get("shadow", {"tokens": []}))
light_id, dark_id = [t["id"] for t in tokens["color"]["themes"]][:2]


def decls(pairs, indent="  "):
    return "\n".join(f"{indent}--{n}: {v};" for n, v in pairs)


lines = [
    f"/* {tokens['name']} tokens — generated from tokens.json by build.py. Do not edit by hand. */",
    "",
    f':root, [data-theme="{light_id}"] {{',
    decls(colors[light_id] + shadows[light_id]),
    "  color-scheme: light;",
    "}",
    "",
    "/* Follow the OS unless a page sets data-theme explicitly. */",
    "@media (prefers-color-scheme: dark) {",
    f'  :root:not([data-theme="{light_id}"]) {{',
    decls(colors[dark_id] + shadows[dark_id], "    "),
    "    color-scheme: dark;",
    "  }",
    "}",
    "",
    f'[data-theme="{dark_id}"] {{',
    decls(colors[dark_id] + shadows[dark_id]),
    "  color-scheme: dark;",
    "}",
    "",
    "/* Reports print in the light palette whatever the screen theme. The id selector outranks the rules above. */",
    "@media print {",
    "  :root:not(#bb-never), [data-theme]:not(#bb-never) {",
    decls(colors[light_id] + shadows[light_id], "    "),
    "    color-scheme: light;",
    "  }",
    "}",
    "",
    ":root {",
]
for fam in ("spacing", "radius", "layout", "size"):
    lines.append(decls([(t["name"], t["value"]) for t in tokens.get(fam, {"tokens": []})["tokens"]]))
for key, stack in tokens["type"]["families"].items():
    lines.append(f"  --font-{key}: {stack};")
# One font shorthand per type style, so components write `font: var(--text-label)`.
for group in tokens["type"]["groups"]:
    for st in group["styles"]:
        fam = st.get("family", group["family"])
        style = "italic " if st.get("fontStyle") == "italic" else ""
        lines.append(f"  --{st['name']}: {style}{st['fontWeight']} {st['fontSize']}/{st['lineHeight']} var(--font-{fam});")
        if "letterSpacing" in st:
            lines.append(f"  --{st['name']}-tracking: {st['letterSpacing']};")
lines.append("}")
lines.append("")
# Rules and the focus ring reference color tokens, so they are declared wherever a theme can be set.
REF = re.compile(r"\{([A-Za-z0-9_.-]+)\}")
lines.append(':root, [data-theme] {')
lines.append(decls([(t["name"], REF.sub(r"var(--\1)", t["value"])) for t in tokens.get("rule", {"tokens": []})["tokens"]]))
lines.append("}")
lines.append("")
# Density: compact redefines control heights and some type sizes; components need no overrides.
compact = tokens.get("density", {}).get("compact", {})
if compact:
    styles = {st["name"]: (st, g) for g in tokens["type"]["groups"] for st in g["styles"]}
    out = []
    for name, val in compact.items():
        if name in styles:
            st, g = styles[name]
            fam = st.get("family", g["family"])
            out.append((name, f"{st['fontWeight']} {val} var(--font-{fam})"))
        else:
            out.append((name, val))
    lines.append('[data-density="compact"] {')
    lines.append(decls(out))
    lines.append("}")
    lines.append("")

# one utility class per type style
for group in tokens["type"]["groups"]:
    for st in group["styles"]:
        fam = st.get("family", group["family"])
        props = [
            f"font-family: var(--font-{fam})",
            f"font-size: {st['fontSize']}",
            f"line-height: {st['lineHeight']}",
            f"font-weight: {st['fontWeight']}",
        ]
        if "letterSpacing" in st:
            props.append(f"letter-spacing: {st['letterSpacing']}")
        if st["name"] == "text-label":
            props.append("text-transform: uppercase")
        if st["name"] == "text-kicker":
            props.append("font-variant-caps: all-small-caps")
        if st.get("fontStyle"):
            props.append(f"font-style: {st['fontStyle']}")
        if fam == "ui" or st["name"] == "text-figure":
            props.append("font-variant-numeric: tabular-nums")
        lines.append(f".{st['name']} {{ " + "; ".join(props) + "; }")

tokens_css = "\n".join(lines) + "\n"
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "bluebonnet-tokens.css").write_text(tokens_css)

components = (ROOT / "src" / "components.css").read_text()
# @import must stay first in the combined file
imports = [l for l in components.splitlines() if l.startswith("@import")]
rest = "\n".join(l for l in components.splitlines() if not l.startswith("@import")).lstrip()
combined = "\n".join(imports) + "\n\n" + tokens_css + "\n" + rest
(OUT / "bluebonnet.css").write_text(combined)
print(f"wrote {OUT.relative_to(ROOT)}/bluebonnet-tokens.css and bluebonnet.css")


# ---------- exports for other tools ----------
def resolve(name, theme):
    for tok in tokens["color"]["tokens"]:
        if tok["name"] == name:
            v = tok["value"]
            if isinstance(v, str):
                m = ALIAS.match(v)
                return resolve(m.group(1), theme) if m else v
            return v.get(theme, v[light_id])
    raise KeyError(name)


# Tailwind: every value is a var(), so the preset follows data-theme and prefers-color-scheme.
tw_colors = {t["name"]: f"var(--{t['name']})" for t in tokens["color"]["tokens"]}
tw = {
    "theme": {
        "extend": {
            "colors": tw_colors,
            "borderRadius": {t["name"].replace("radius-", ""): f"var(--{t['name']})" for t in tokens["radius"]["tokens"]},
            "spacing": {"bb-" + t["name"].replace("space-", ""): f"var(--{t['name']})" for t in tokens["spacing"]["tokens"]},
            "boxShadow": {t["name"].replace("shadow-", ""): f"var(--{t['name']})" for t in tokens.get("shadow", {"tokens": []})["tokens"]},
            "fontFamily": {k: [f"var(--font-{k})"] for k in tokens["type"]["families"]},
            "maxWidth": {t["name"]: f"var(--{t['name']})" for t in tokens.get("layout", {"tokens": []})["tokens"] if t["name"].startswith("measure")},
        }
    }
}
(OUT / "tailwind.preset.js").write_text(
    f"/* {tokens['name']} {tokens['version']} Tailwind preset, generated from tokens.json by build.py. Do not edit by hand.\n"
    f"   Load dist/{tokens['version']}/bluebonnet-tokens.css too: these values are var() references to its custom properties.\n"
    "   Spacing keys are prefixed (p-bb-4) so they do not replace Tailwind's own scale. */\n"
    "module.exports = " + json.dumps(tw, indent=2) + ";\n"
)

# Tokens Studio: one set per theme so a Figma theme can switch between them.
def studio_colors(theme):
    out = {}
    for t in tokens["color"]["tokens"]:
        v = t["value"]
        if isinstance(v, str) and ALIAS.match(v):
            val = "{color." + ALIAS.match(v).group(1) + "}"
        else:
            val = resolve(t["name"], theme)
        out[t["name"]] = {"value": val, "type": "color", "description": t.get("usage", "")}
    return {"color": out}


families = tokens["type"]["families"]
typography = {}
for group in tokens["type"]["groups"]:
    for st in group["styles"]:
        fam = st.get("family", group["family"])
        typography[st["name"]] = {
            "type": "typography",
            "value": {
                "fontFamily": families[fam].split(",")[0].strip().strip('"'),
                "fontSize": st["fontSize"].replace("px", ""),
                "lineHeight": st["lineHeight"].replace("px", ""),
                "fontWeight": str(st["fontWeight"]),
                **({"letterSpacing": st["letterSpacing"]} if "letterSpacing" in st else {}),
            },
        }
figma = {
    "global": {
        "spacing": {t["name"].replace("space-", ""): {"value": t["value"].replace("px", ""), "type": "spacing", "description": t.get("usage", "")} for t in tokens["spacing"]["tokens"]},
        "borderRadius": {t["name"].replace("radius-", ""): {"value": t["value"].replace("px", ""), "type": "borderRadius"} for t in tokens["radius"]["tokens"]},
        "typography": typography,
    },
    light_id: studio_colors(light_id),
    dark_id: studio_colors(dark_id),
    "$themes": [],
    "$metadata": {"tokenSetOrder": ["global", light_id, dark_id]},
}
(OUT / "tokens.figma.json").write_text(json.dumps(figma, indent=2) + "\n")
print(f"wrote {OUT.relative_to(ROOT)}/tailwind.preset.js and tokens.figma.json")


# ---------- code: Bluebonnet add-on stylesheet, highlight.js and IntelliJ themes ----------
import code_themes  # noqa: E402

code_themes.build(tokens, resolve, OUT, ROOT)

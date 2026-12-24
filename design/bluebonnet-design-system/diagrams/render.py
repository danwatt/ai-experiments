#!/usr/bin/env python3
"""Render .d2 files as SVG in Bluebonnet's colors and fonts. render.sh runs this in Docker.

  render.py [--check] [--palette ID] [--theme light|dark] FILE.d2 ...

By default FILE.svg is written beside FILE.d2 with every color as a CSS variable, var(--brand, #3149a3). Put inside
a page, the diagram takes the page's palette and theme. Opened by itself, or used as an <img>, it shows the default light
colors. With --palette or --theme, FILE.<palette>-<theme>.svg is written with fixed colors, a background and its fonts
inside, for a slide, a README or an email. --check writes nothing and fails if a .svg is out of date.

How: D2 only accepts real colors, so it is given a made-up one for each token (#bb0000, #bb0001, …) and for each of its
theme's numbered colors (#bc0000, …). Those are swapped for the tokens in the SVG it returns. A color left over is one the
diagram's author typed in, which wouldn't follow the palette, so it is an error.
"""
import argparse
import base64
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
TOKENS = json.loads((HERE.parent / "tokens.json").read_text())
FONTS = Path("/fonts")
FONT_FLAGS = {"regular": "regular", "italic": "italic", "semibold": "semibold", "bold": "semibold",
              "mono": "mono", "mono-bold": "mono", "mono-italic": "mono", "mono-semibold": "mono"}

# Closer together than ELK's defaults, so a diagram fits a report's text column.
ELK = ["--elk-nodeNodeBetweenLayers=44", "--elk-edgeNodeBetweenLayers=24", "--elk-padding=[top=40,left=24,bottom=24,right=24]"]

# D2's numbered theme colors: N are neutrals, B the main hue (B1 outlines, B4 to B6 fills), AA and AB two more.
THEME = {
    "N1": "ink", "N2": "ink-muted", "N3": "line-strong", "N4": "surface-raised", "N5": "surface-raised", "N6": "surface-sunken", "N7": "surface-raised",
    "B1": "line-strong", "B2": "ink", "B3": "surface-raised", "B4": "surface-sunken", "B5": "surface-raised", "B6": "surface-raised",
    "AA2": "brand", "AA4": "surface-raised", "AA5": "surface-raised", "AB4": "surface-raised", "AB5": "surface-raised",
}
LINE = "ink-muted"  # a connection with no color of its own: D2 gives it B1 or B2, the same as an outline

names = [t["name"] for t in TOKENS["color"]["tokens"]]
values = {t["name"]: t["value"] for t in TOKENS["color"]["tokens"]}
mark = {n: f"#bb{i:04x}" for i, n in enumerate(names)}
slot = {n: f"#bc{i:04x}" for i, n in enumerate(THEME)}
token_of = {v: k for k, v in mark.items()} | {v: THEME[k] for k, v in slot.items()}
LINE_SLOTS = {slot["B1"], slot["B2"]}


def color(name, palette, theme):
    """A token's hex value in a palette ("bluebonnet" is the default) and theme."""
    own = next((p["values"] for p in TOKENS["palettes"]["list"] if p["id"] == palette), {})
    v = own.get(name, values[name])
    if isinstance(v, dict):
        return v[theme]
    alias = re.fullmatch(r"\{([\w.-]+)\}", v)
    return color(alias.group(1), palette, theme) if alias else v


def theme_file():
    bb = "\n".join(f'    {n}: "{c}"' for n, c in mark.items())
    slots = "\n".join(f'      {n}: "{c}"' for n, c in slot.items())
    return ("vars: {\n  bb: {\n" + bb + "\n  }\n  d2-config: {\n    theme-overrides: {\n" + slots + "\n    }\n  }\n}\n"
            + (HERE / "bluebonnet.d2").read_text())


def run_d2(src):
    """D2's own SVG for a file, compiled in a copy of its folder with bluebonnet.d2 beside it."""
    with tempfile.TemporaryDirectory() as tmp:
        for f in src.parent.glob("*.d2"):
            shutil.copy(f, tmp)
        (Path(tmp) / "bluebonnet.d2").write_text(theme_file())
        cmd = ["d2", "--no-xml-tag", "--omit-version", "--salt", src.stem, *ELK]
        cmd += [f"--font-{flag}={FONTS / name}.ttf" for flag, name in FONT_FLAGS.items()]
        r = subprocess.run(cmd + [src.name, "out.svg"], cwd=tmp, capture_output=True, text=True)
        notes = "\n".join(l for l in r.stderr.splitlines() if not l.startswith(("success", "info:"))).replace(tmp + "/", "")
        if r.returncode:
            sys.exit(f"{src}: D2 could not draw it\n{notes}")
        if notes:
            print(f"{src}: {notes}", file=sys.stderr)
        return (Path(tmp) / "out.svg").read_text()


TAG = re.compile(r"<[a-zA-Z][^>]*>")
HEX = re.compile(r"#[0-9a-fA-F]{3,8}\b")
PAINT = re.compile(r'\b(?:fill|stroke|stop-color)(?:="|:\s*)([^";]+)')


def paint(svg, put):
    """Swap the stand-in colors for put(token)."""
    def tag(m):
        t = m.group(0)
        if f'stroke="{slot["N1"]}"' in t:  # a table's frame and row lines, which D2 draws in its text color, 2px thick
            t = t.replace(f'stroke="{slot["N1"]}"', f'stroke="{mark["line" if t.startswith("<line") else "line-strong"]}"').replace("stroke-width:2", "stroke-width:1").replace("stroke-N1", "")
        line = re.search(r'class="[^"]*\bconnection\b', t)
        return HEX.sub(lambda h: put(LINE) if line and h.group(0) in LINE_SLOTS
                       else put(token_of[h.group(0)]) if h.group(0) in token_of else h.group(0), t)
    return TAG.sub(tag, svg)


def check_colors(svg, src):
    """Stop on a color that isn't a token, since it would stay the same in every palette."""
    body = re.sub(r"<style>.*?</style>|<mask .*?</mask>", "", svg, flags=re.S)
    if 'class="light-code"' in body:
        sys.exit(f"{src}: D2 colors code blocks itself, so they can't follow the palette. Put the code in a .bb-code block instead.")
    stray = {c for t in TAG.findall(body) for c in PAINT.findall(t)
             if c not in token_of and c not in ("none", "transparent") and not c.startswith("url(")}
    if stray:
        sys.exit(f"{src}: not a Bluebonnet color: {', '.join(sorted(stray))}. Use a class or a token, such as ${{bb.brand}}.")


def alt_text(src):
    m = re.search(r"^#\s*alt:\s*(.+(?:\n#[ \t]{2,}\S.*)*)", src.read_text(), re.M)
    if not m:
        sys.exit(f"{src}: add a comment that says in words what the diagram shows: # alt: A bill goes from … to …\n"
                 "To run it over more lines, start each with # and two or more spaces.")
    return re.sub(r"\s*\n#\s+", " ", m.group(1)).strip()


def clean_class(m):
    """D2 names each group by its key in base64, then its classes. Keep the key, readable, as data-id. The
    classes go in data-class, because a name like "main" or "step" could pick up the page's own styles."""
    first, _, rest = m.group(1).partition(" ")
    try:
        key = html.unescape(base64.b64decode(first, validate=True).decode())
    except ValueError:
        return m.group(0)
    return f'<g data-id="{html.escape(key)}"' + (f' data-class="{rest}"' if rest else "") + ">"


TEXT = {"text-bold": ' font-weight="600"', "text-semibold": ' font-weight="600"', "text-italic": ' font-style="italic"',
        "text-mono": ' font-family="var(--font-mono, monospace)"'}


def clean_attrs(m):
    """D2's classes point at its own stylesheet, which is dropped: say the same with attributes."""
    return "".join(v for k, v in TEXT.items() if k in m.group(1).split())


def for_page(svg, alt):
    """The SVG a page puts inline: no fonts or styles of its own, no background, colors as variables."""
    inner = re.search(r'<svg class="[^"]*d2-svg"[^>]*viewBox="([^"]+)"[^>]*>(.*)</svg>\s*</svg>\s*$', svg, re.S)
    if not inner:
        sys.exit("D2's SVG is not laid out as expected. Was the D2 version changed?")
    box, body = inner.groups()
    w, h = box.split()[2:]
    body = re.sub(r"<style>.*?</style>", "", body, flags=re.S)
    body = re.sub(r'^\s*<rect [^>]*stroke-width="0"/>', "", body)
    body = re.sub(r'<g class="([^"]+)">', clean_class, body)
    body = paint(body, lambda n: f"var(--{n}, {color(n, 'bluebonnet', 'light')})")  # needs D2's classes, so before they go
    body = TAG.sub(lambda m: m.group(0) if m.group(0).startswith("<g data-id") else re.sub(r' class="([^"]*)"', clean_attrs, m.group(0)), body)
    role = "group" if "<a " in body else "img"  # links inside an img can't be reached
    return (f'<svg xmlns="http://www.w3.org/2000/svg" class="bb-diagram__svg" role="{role}" aria-label="{html.escape(alt)}" viewBox="{box}" '
            f'width="{w}" height="{h}" style="--bb-diagram-w:{w}px" font-family="var(--font-ui, \'IBM Plex Sans Condensed\', \'Arial Narrow\', sans-serif)" '
            f'stroke-linejoin="round">{body}</svg>\n')


def fixed(svg, alt, palette, theme):
    """The SVG for anywhere else: D2's own, with its fonts, in one palette."""
    svg = paint(svg, lambda n: color(n, palette, theme))
    svg = re.sub(r"<style>.*?</style>", lambda m: HEX.sub(lambda h: color(token_of[h.group(0)], palette, theme) if h.group(0) in token_of else h.group(0), m.group(0)), svg, flags=re.S)
    # D2's stylesheet repeats the default line color by class and would win over the attribute painted above.
    svg = re.sub(r'class="connection (?:fill|stroke)-B[12]"', 'class="connection"', svg)
    return svg.replace("<svg ", f'<svg role="img" aria-label="{html.escape(alt)}" ', 1) + "\n"


def main():
    ap = argparse.ArgumentParser(description="Render D2 diagrams in Bluebonnet's colors.")
    ap.add_argument("files", nargs="+", type=Path, metavar="FILE.d2")
    ap.add_argument("--palette", choices=["bluebonnet"] + [p["id"] for p in TOKENS["palettes"]["list"]], help="fix the colors to one palette")
    ap.add_argument("--theme", choices=["light", "dark"], help="fix the colors to one theme")
    ap.add_argument("--check", action="store_true", help="write nothing; fail if a .svg is out of date")
    a = ap.parse_args()
    stale = []
    for src in a.files:
        alt = alt_text(src)
        svg = run_d2(src)
        check_colors(svg, src)
        if a.palette or a.theme:
            palette, theme = a.palette or "bluebonnet", a.theme or "light"
            out, text = src.with_suffix(f".{palette}-{theme}.svg"), fixed(svg, alt, palette, theme)
        else:
            out, text = src.with_suffix(".svg"), for_page(svg, alt)
        if a.check:
            if not out.exists() or out.read_text() != text:
                stale.append(str(out))
        else:
            out.write_text(text)
            print(f"wrote {out} ({len(text) / 1024:.0f} KB)")
    if stale:
        sys.exit("out of date: " + ", ".join(stale))


if __name__ == "__main__":
    main()

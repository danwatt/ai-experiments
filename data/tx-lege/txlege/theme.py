"""Page shell in the Bluebonnet 1.2 design system, Capitol palette, shared by the reports and the demo index.

A report can be opened from anywhere on disk, so by default the stylesheets are copied into the page. Pages served
from this repo (demo/) link the shared files instead: pass `link`, the URL of Bluebonnet's dist/1.2/ from the page.
"""

from __future__ import annotations

import sys
from html import escape
from pathlib import Path

DIST = Path(__file__).resolve().parent.parent.parent.parent / "design" / "bluebonnet-design-system" / "dist" / "1.2"
PALETTE = "capitol"
SHEETS = ("bluebonnet.css", f"palettes/{PALETTE}.css")


def _read(name: str) -> str:
    try:
        return (DIST / name).read_text(encoding="utf-8")
    except OSError:
        print(f"  warning: {DIST / name} not found; the page will be written without it", file=sys.stderr)
        return ""


def page_open(title: str, css: str, link: str | None = None) -> str:
    """Doctype through <body>."""
    if link:
        sheets = "".join(f'<link rel=stylesheet href="{escape(link)}/{s}">' for s in SHEETS)
    else:
        sheets = "".join(f"<style>{_read(s)}</style>" for s in SHEETS)
    return (f"<!doctype html><html lang=en data-palette={PALETTE}><head><meta charset=utf-8>"
            "<meta name=viewport content='width=device-width,initial-scale=1'>"
            f"<title>{escape(title)}</title>{sheets}<style>{css}</style></head><body>")


def theme_switch(link: str | None = None) -> str:
    """Auto / Light / Dark, drawn (and the saved choice applied) before the first paint. The script needs nothing else."""
    if link:
        script = f'<script src="{escape(link)}/bluebonnet-theme.js"></script>'
    else:
        script = "<script>" + _read("bluebonnet-theme.js") + "</script>"
    return "<div class='bb-seg bb-head__tools' data-bb-theme-key=tx-lege-theme></div>" + script


def toc_script(link: str | None = None) -> str:
    """Marks the section being read in the .bb-toc. Only for pages that link Bluebonnet: a module can't be copied in and
    imported from disk, and without it the links still work, unmarked."""
    if not link:
        return ""
    return (f'<script type=module>import {{ toc }} from "{escape(link)}/bluebonnet-report.js";'
            'toc(document.querySelector(".bb-toc"));</script>')


def page_close(js: str = "") -> str:
    return (f"<script>{js}</script>" if js else "") + "</body></html>"

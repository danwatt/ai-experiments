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

# Party colors belong to the data, not the palette. A party letter is a filled badge and links are always underlined,
# so Republican red doesn't read as the palette's granite-red links.
PARTY_CSS = """
:root{--party-dem:light-dark(#3149a3,#5f80e0);--party-rep:light-dark(#bb3a20,#e36045)}
"""

# themeToggle() from bluebonnet-report.js, for pages opened from disk: browsers don't load modules over file://.
_INLINE_TOGGLE = """
document.querySelectorAll('[data-bb-theme-key]').forEach(function(seg){
  seg.addEventListener('click',function(e){
    var b=e.target.closest('button'); if(!b) return;
    var v=b.dataset.value, root=document.documentElement;
    if(v==='auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme',v);
    seg.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b)});
    try{localStorage.setItem(seg.dataset.bbThemeKey,v)}catch(_){}
  });
});
"""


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
            f"<title>{escape(title)}</title>{sheets}<style>{PARTY_CSS}{css}</style></head><body>")


def theme_switch(link: str | None = None) -> str:
    """Auto / Light / Dark, drawn (and the saved choice applied) before the first paint."""
    if link:
        script = f'<script src="{escape(link)}/bluebonnet-theme.js"></script>'
    else:
        script = "<script>" + _read("bluebonnet-theme.js").replace("</script", "<\\/script") + "</script>"
    return "<div class='bb-seg bb-head__tools' data-bb-theme-key=tx-lege-theme></div>" + script


def page_close(js: str = "", link: str | None = None) -> str:
    toggle = _INLINE_TOGGLE
    module = ""
    if link:
        toggle = ""
        module = (f'<script type=module>import {{themeToggle}} from "{escape(link)}/bluebonnet-report.js";'
                  "document.querySelectorAll('[data-bb-theme-key]')"
                  ".forEach(el=>themeToggle(el,{key:el.dataset.bbThemeKey}));</script>")
    script = f"<script>{toggle}{js}</script>" if toggle or js else ""
    return f"{script}{module}</body></html>"

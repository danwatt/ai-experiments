#!/usr/bin/env python3
"""Color palettes for Bluebonnet: other colors, same tokens and components.

A palette lives in tokens.json under "palettes". Its hand-picked colors are the neutrals (surface to
ink-muted), the brand and accent roles and the map's land and water. Everything else a chart or map needs
(chart-1 to chart-16, chart-other, the story colors, the sequential and diverging ramps, roads, boundaries,
labels and shadows) is derived from those here and written back into tokens.json, where it can be
hand-edited like any other token. A palette whose accent is too pale for text also sets accent-fill and
on-accent-fill (Big Sky's yellow), and chart-2 then follows accent-fill. One whose brand is too pale for text
sets brand-fill, brand-fill-deep and on-brand-fill the same way (Barton Springs' green), and chart-1 and the
sequential ramp then follow brand-fill. build.py turns each palette into dist/<version>/palettes/<id>.css.

  python3 palettes.py            # check every palette: contrast and the colorblind neighbor checks
  python3 palettes.py --fill     # derive the missing tokens of every palette and write them to tokens.json
  python3 palettes.py --refill   # derive them again, replacing what is there (undoes hand edits)

Series colors: chart-1 is the palette's brand (or brand-fill) and chart-2 its accent (or accent-fill), moved into the lightness band charts
use (OKLab L 0.35–0.80 in light mode, 0.55–0.75 in dark). The other fourteen come from the palette's
highlight and second accent, then Bluebonnet's sixteen validated series colors in their order, skipping any
that a colorblind reader would confuse with chart-1 or chart-2. Each slot takes the first color that passes
the neighbor check against the slot before it, in both themes: OKLab ΔE of at least 15 for full color
vision and at least 8 under protanopia and deuteranopia (Machado 2009, severity 1), the same floors as
maps/area_colors.py. Slots 3–8 also must not be confusable with any earlier slot when a color allows it.

Standard library only.
"""
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TOKENS = ROOT / "tokens.json"
sys.path.insert(0, str(ROOT / "maps"))
from area_colors import delta_e, PROTAN, DEUTAN, FLOOR, CVD_FLOOR  # noqa: E402

MODES = ("light", "dark")
# Hand-picked per palette. Every other color token a palette sets is derived.
BASE = ["surface", "surface-raised", "surface-sunken", "line", "line-strong", "ink", "ink-muted",
        "brand", "brand-deep", "brand-soft", "on-brand", "accent", "accent-soft", "on-accent",
        "highlight", "on-highlight", "accent-2", "map-land", "map-water"]
DERIVED = [f"chart-{i}" for i in range(1, 17)] + ["chart-other"] + [f"chart-seq-{i}" for i in range(1, 8)] + \
          [f"chart-div-{i}" for i in range(1, 8)] + ["chart-focus", "chart-context", "chart-band",
          "map-road", "map-boundary", "map-label"] + \
          ["code-keyword", "code-string", "code-number", "code-comment", "code-function", "code-type"]
CHART_L = {"light": (0.35, 0.80), "dark": (0.55, 0.75)}
# Code colors are text: 4.5:1 on every ground code sits on (code blocks, editors, current line, selection).
CODE_GROUNDS = ["surface", "surface-raised", "surface-sunken", "brand-soft", "success-soft", "danger-soft"]


# ---------- color math ----------
def _lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def _delin(c): return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
def rgb(h): return [int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def lum(h):
    r, g, b = (_lin(c) for c in rgb(h))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)


def to_lab(h):
    r, g, b = (_lin(c) for c in rgb(h))
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l, m, s = (math.copysign(abs(x) ** (1 / 3), x) for x in (l, m, s))
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)


def _lab_rgb(L, A, B):
    l, m, s = ((L + 0.3963377774 * A + 0.2158037573 * B) ** 3, (L - 0.1055613458 * A - 0.0638541728 * B) ** 3,
               (L - 0.0894841775 * A - 1.2914855480 * B) ** 3)
    return (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)


def from_lab(L, A, B):
    """Hex for an OKLab color, pulling chroma in until it fits sRGB."""
    for k in range(41):
        f = 1 - k / 40
        c = _lab_rgb(L, A * f, B * f)
        if all(-1e-4 <= x <= 1 + 1e-4 for x in c):
            break
    return "#" + "".join(f"{round(min(1, max(0, _delin(min(1, max(0, x))))) * 255):02x}" for x in c)


def mix(a, b, t):
    p, q = to_lab(a), to_lab(b)
    return from_lab(*(x + (y - x) * t for x, y in zip(p, q)))


def path(stops, n):
    out = []
    for i in range(n):
        t = i / (n - 1) * (len(stops) - 1)
        k = min(int(t), len(stops) - 2)
        out.append(mix(stops[k], stops[k + 1], t - k))
    return out


def with_lightness(h, lo, hi):
    L, A, B = to_lab(h)
    return h if lo <= L <= hi else from_lab(min(hi, max(lo, L)), A, B)


# ---------- neighbor checks ----------
def score(a, b):
    """Worst ratio to the floors over both themes for two {light, dark} colors: 1 or more passes."""
    return min(min(delta_e(a[m], b[m]) / FLOOR, min(delta_e(a[m], b[m], PROTAN), delta_e(a[m], b[m], DEUTAN)) / CVD_FLOOR)
               for m in MODES)


def mode_score(a, b, m):
    return min(delta_e(a, b) / FLOOR, min(delta_e(a, b, PROTAN), delta_e(a, b, DEUTAN)) / CVD_FLOOR)


def apart(first, second):
    """second with its lightness moved, per theme, until it passes the neighbor check against first."""
    out = dict(second)
    for m in MODES:
        lo, hi = CHART_L[m]
        L, A, B = to_lab(second[m])
        for k in range(31):
            tries = [from_lab(min(hi, max(lo, L + d)), A, B) for d in (k * 0.01, -k * 0.01)]
            best = max(tries, key=lambda c: mode_score(first[m], c, m))
            if mode_score(first[m], best, m) >= 1:
                out[m] = best
                break
    return out


def series(pal, base, beam=600):
    """chart-1 to chart-16 for a palette: a list of {light, dark}.

    chart-1 is the brand and chart-2 the accent (its lightness nudged if the two are too alike). The other
    fourteen are ordered by a beam search: every neighbor pair must pass; then as few confusable pairs as
    possible among chart-1..8 (after keeping the palette's "series-late" colors out of them); then the palette's own highlight and second accent early and Bluebonnet's
    order kept where it can be."""
    if pal.get("grayscale"):
        # A print palette: four grays a photocopier keeps apart, then Bluebonnet's colors for screens.
        grays = [{"light": "#000000", "dark": "#f2f2f2"}, {"light": "#8c8c8c", "dark": "#7a7a7a"},
                 {"light": "#3d3d3d", "dark": "#c4c4c4"}, {"light": "#c4c4c4", "dark": "#4a4a4a"}]
        return grays + [base[f"chart-{i}"] for i in range(5, 17)]
    v = pal["values"]
    fit = lambda name: {m: with_lightness(v[name][m], *CHART_L[m]) for m in MODES}
    c1 = fit("brand-fill" if "brand-fill" in v else "brand")
    c2 = apart(c1, fit("accent-fill" if "accent-fill" in v else "accent"))
    same = lambda a, b: min(delta_e(a[m], b[m]) for m in MODES) < 8
    late_names = set(pal.get("series-late", []))
    pool = [fit("highlight"), fit("accent-2")] + [base[f"chart-{i}"] for i in range(1, 17)]
    late_hex = [base[n]["light"] for n in late_names]
    pool = [c for c in pool if not same(c, c1) and not same(c, c2)]
    uniq = []
    for c in pool:
        if not any(same(c, u) for u in uniq):
            uniq.append(c)
    cols = [c1, c2] + uniq
    n = len(cols)
    late = [c["light"] in late_hex for c in cols]
    S = [[score(cols[i], cols[j]) if i != j else 0 for j in range(n)] for i in range(n)]
    twin = [[S[i][j] < 1 for j in range(n)] for i in range(n)]
    # state: (seq of indexes, min neighbor score, twins among the first 8, order penalty, late colors in 1-8)
    states = [((0, 1), S[0][1], int(twin[0][1]), 0, 0)]
    slots = min(16, n)
    for k in range(2, slots):
        nxt = []
        for seq, mn, tw, pen, lt in states:
            used = set(seq)
            for j in range(2, n):
                if j in used:
                    continue
                t = tw + (sum(twin[j][i] for i in seq) if k < 8 else 0)
                # palette colors (indexes 2, 3 when they survived) want slots 3-4; the rest keep pool order
                p = pen + abs(k - j) * (3 if j < 4 else 1)
                nxt.append((seq + (j,), min(mn, S[seq[-1]][j]), t, p, lt + (k < 8 and late[j])))
        nxt.sort(key=lambda s: (s[1] < 1, s[4], s[2], s[3], -s[1]))
        states = nxt[:beam]
    best = states[0][0]
    out = [cols[i] for i in best]
    spare = [base[f"chart-{i}"] for i in range(1, 17)]
    while len(out) < 16:  # fewer than sixteen distinct colors: reuse the base color that best fits the slot
        out.append(max((c for c in spare if c not in out), key=lambda c: score(c, out[-1])))
    return out


def readable(h, grounds, need=4.6):
    """h with its OKLab lightness moved (away from the grounds) until it reaches need:1 on every one."""
    L, A, B = to_lab(h)
    dark_ground = lum(grounds[0]) < 0.18
    for k in range(101):
        c = from_lab(min(1, max(0, L + (k if dark_ground else -k) * 0.005)), A, B)
        if min(contrast(c, g) for g in grounds) >= need:
            return c
    return c


def code_colors(pal, base):
    """code-* for a palette: keyword in the brand, then function, number, string and type from the palette's
    accents or Bluebonnet's code colors, each readable on every code ground and kept apart from the others
    and from ink (OKLab ΔE of 12 or more in both themes)."""
    v = pal["values"]
    every = {**base, **v}
    grounds = {m: [every[g][m] for g in CODE_GROUNDS] for m in MODES}
    fit = lambda c: {m: readable(c[m], grounds[m]) for m in MODES}
    if pal.get("grayscale"):
        ink, gray = v["ink"], fit({m: mix(v["ink"][m], v["ink-muted"][m], 0.8) for m in MODES})
        return {"code-keyword": ink, "code-string": gray, "code-number": ink, "code-function": ink, "code-type": ink,
                "code-comment": fit({m: mix(v["ink-muted"][m], v["line-strong"][m], 0.6) for m in MODES})}
    out = {"code-keyword": fit(v["brand"])}
    apart = lambda c: all(min(delta_e(c[m], o[m]) for m in MODES) >= 12 for o in [v["ink"], *out.values()])
    prefs = {
        "code-function": [v["accent"], base["code-function"], base["code-type"]],
        "code-number": [v["accent-2"], base["code-number"], base["chart-8"], base["chart-11"]],
        "code-string": [base["code-string"], v["highlight"], base["chart-9"], base["chart-6"]],
        "code-type": [base["code-type"], v["highlight"], base["chart-15"], base["chart-10"], base["code-keyword"]],
    }
    for role, options in prefs.items():
        tried = [fit(o) for o in options]
        out[role] = next((c for c in tried if apart(c)), max(tried, key=lambda c: min(
            min(delta_e(c[m], o[m]) for m in MODES) for o in [v["ink"], *out.values()])))
    out["code-comment"] = fit({m: mix(v["ink-muted"][m], v["line-strong"][m], 0.3) for m in MODES})
    return out


def quieten(h, most=0.04, to=0.03):
    """h at the same lightness with its chroma cut to `to` when it is over `most`, so a gray reads as a gray."""
    L, A, B = to_lab(h)
    c = (A * A + B * B) ** 0.5
    return from_lab(L, A * to / c, B * to / c) if c > most else h


def derive(pal, base):
    """{token: {light, dark}} for every derived token of a palette."""
    v = pal["values"]
    out = {}
    for i, c in enumerate(series(pal, base), 1):
        out[f"chart-{i}"] = c
    out["chart-focus"] = out["chart-2"]
    for m in MODES:
        g = lambda n: v[n][m]
        dark = m == "dark"
        out.setdefault("chart-other", {})[m] = mix(g("line-strong"), g("line"), 0.15 if dark else 0.35)
        out.setdefault("chart-context", {})[m] = quieten(mix(g("line-strong"), g("line"), 0.4 if dark else 0.45))
        band = mix(g("surface"), g("line"), 0.5 if dark else 0.4)
        out.setdefault("chart-band", {})[m] = band
        if "brand-fill" in v and g("brand-fill") != g("brand"):  # pale fill: through it, then down to the text color
            seq = path([g("brand-soft"), g("brand-fill"), g("brand")], 7)
        elif contrast(g("brand"), g("brand-deep")) < 1.6:  # ink-as-brand: deep adds nothing, ramp to brand
            seq = path([g("brand-soft"), g("brand")], 7)
        else:
            seq = path([g("brand-soft"), g("brand")], 6) + [g("brand-deep")]
        for i, c in enumerate(seq, 1):
            out[f"chart-seq-{i}"] = {**out.get(f"chart-seq-{i}", {}), m: c}
        mid = mix(g("surface"), g("line"), 0.7) if dark else band
        for i, c in enumerate(path([out["chart-2"][m], mid, out["chart-1"][m]], 7), 1):
            out[f"chart-div-{i}"] = {**out.get(f"chart-div-{i}", {}), m: c}
        out.setdefault("map-road", {})[m] = mix(g("line"), g("line-strong"), 0.2) if dark else g("surface-raised")
        out.setdefault("map-boundary", {})[m] = mix(g("line"), g("line-strong"), 0.5)
        out.setdefault("map-label", {})[m] = g("ink-muted")
    out.update(code_colors(pal, base))
    return out


def shadows(pal):
    """Light-mode shadows tinted with the palette's ink, like Bluebonnet's; dark ones stay black."""
    r, g, b = (round(c * 255) for c in rgb(pal["values"]["ink"]["light"]))
    return {"shadow-1": {"light": f"0 1px 2px rgba({r},{g},{b},0.08), 0 2px 6px rgba({r},{g},{b},0.06)",
                         "dark": "0 1px 2px rgba(0,0,0,0.5), 0 2px 6px rgba(0,0,0,0.35)"},
            "shadow-2": {"light": f"0 8px 24px rgba({r},{g},{b},0.16)", "dark": "0 8px 24px rgba(0,0,0,0.55)"}}


# ---------- checks ----------
TEXT_CHECKS = [  # fg, bg, minimum
    ("ink", "surface", 7), ("ink", "surface-raised", 7), ("ink-muted", "surface", 4.5), ("ink-muted", "surface-sunken", 4.5),
    ("brand", "surface", 4.5), ("brand", "surface-raised", 4.5), ("brand", "brand-soft", 4.5), ("on-brand", "brand", 4.5),
    ("on-brand", "brand-deep", 4.5), ("on-brand-fill", "brand-fill", 4.5), ("on-brand-fill", "brand-fill-deep", 4.5), ("accent", "surface-raised", 4.5), ("accent", "accent-soft", 4.5), ("on-accent", "accent", 4.5), ("on-accent-fill", "accent-fill", 4.5),
    ("on-highlight", "highlight", 4.5), ("accent-2", "surface", 4.5), ("line-strong", "surface", 3),
    ("success", "surface", 4.5), ("warning", "surface", 4.5), ("danger", "surface", 4.5),
    ("success", "success-soft", 4.5), ("warning", "warning-soft", 4.5), ("danger", "danger-soft", 4.5),
    ("danger", "surface-raised", 4.5), ("brand-deep", "surface", 4.5), ("ink-muted", "surface-raised", 4.5),
    ("ink-muted", "brand-soft", 4.5), ("ink", "brand-soft", 7), ("map-label", "map-land", 4.5), ("map-label", "map-water", 4.5), ("line-strong", "surface-raised", 3),
    *((p, s, 4.5) for p in ("party-dem-text", "party-rep-text") for s in ("surface", "surface-raised", "surface-sunken")),
    *((p, s, 3) for p in ("party-dem", "party-rep") for s in ("surface", "surface-raised")), ("on-party", "party-dem", 4.5), ("on-party", "party-rep", 4.5),
]


def base_tokens(tokens):
    raw = {t["name"]: t["value"] for t in tokens["color"]["tokens"]}

    def res(n, m):
        val = raw[n]
        if isinstance(val, str):
            a = re.match(r"^\{(.+)\}$", val)
            return res(a.group(1), m) if a else val
        return val[m]
    return {n: {m: res(n, m) for m in MODES} for n in raw}


def full(pal, base):
    """Every color token a page with this palette sees, {name: {light, dark}}."""
    v = pal["values"]
    fills = {"brand-fill": v["brand"], "brand-fill-deep": v["brand-deep"], "on-brand-fill": v["on-brand"],
             "accent-fill": v["accent"], "on-accent-fill": v["on-accent"]}  # aliases unless the palette sets them
    return {**base, **fills, **v}


def alike(cols):
    """How many pairs among these {light, dark} colors fail the checks, per mode."""
    out = {}
    for m in MODES:
        n = 0
        for i in range(len(cols)):
            for j in range(i + 1, len(cols)):
                a, b = cols[i][m], cols[j][m]
                if delta_e(a, b) < FLOOR or min(delta_e(a, b, PROTAN), delta_e(a, b, DEUTAN)) < CVD_FLOOR:
                    n += 1
        out[m] = n
    return out


def check(pal, base):
    """[(problem text)] for one palette, empty when it passes."""
    t, bad = full(pal, base), []
    for m in MODES:
        for fg, bg, need in TEXT_CHECKS:
            r = contrast(t[fg][m], t[bg][m])
            if r < need - 0.005:
                bad.append(f"{m}: {fg} on {bg} is {r:.2f}:1, needs {need}:1")
    for m in MODES:
        for k in ("keyword", "string", "number", "comment", "function", "type"):
            for g in CODE_GROUNDS:
                r = contrast(t[f"code-{k}"][m], t[g][m])
                if r < 4.495:
                    bad.append(f"{m}: code-{k} on {g} is {r:.2f}:1, needs 4.5:1")
    if not pal.get("grayscale"):
        cols = [t[f"chart-{i}"] for i in range(1, 17)]
        for i in range(15):
            s = score(cols[i], cols[i + 1])
            if s < 1:
                bad.append(f"chart-{i + 1} and chart-{i + 2} fail the neighbor check (score {s:.2f})")
    return bad


def main():
    tokens = json.loads(TOKENS.read_text())
    base = base_tokens(tokens)
    pals = tokens["palettes"]["list"]
    mode = sys.argv[1] if len(sys.argv) > 1 else "--check"
    if mode in ("--fill", "--refill"):
        for pal in pals:
            d = derive(pal, base)
            for k in DERIVED:
                if mode == "--refill" or k not in pal["values"]:
                    pal["values"][k] = d[k]
        write(tokens)
        print(f"wrote derived tokens for {len(pals)} palettes to tokens.json")
    ref = alike([base[f"chart-{i}"] for i in range(1, 9)])
    print(f"{'palette':12} alike pairs in chart-1..8 (light/dark; Bluebonnet {ref['light']}/{ref['dark']} of 28)")
    failed = 0
    for pal in pals:
        if any(k not in pal["values"] for k in DERIVED):
            print(f"{pal['id']:12} missing derived tokens: run --fill"); failed += 1; continue
        t = full(pal, base)
        a = alike([t[f"chart-{i}"] for i in range(1, 9)])
        bad = check(pal, base)
        failed += bool(bad)
        print(f"{pal['id']:12} {a['light']}/{a['dark']}" + ("" if pal.get("grayscale") else "") + ("  ok" if not bad else ""))
        for b in bad:
            print("   ", b)
    sys.exit(1 if failed else 0)


def write(tokens):
    """Rewrite only the "palettes" block of tokens.json (the last key), one value per line."""
    d = lambda o: json.dumps(o, ensure_ascii=False)
    p = tokens["palettes"]
    rows = []
    for pal in p["list"]:
        head = ",\n".join(f'        {d(k)}: {d(v)}' for k, v in pal.items() if k != "values")
        vals = ",\n".join(f"          {d(k)}: {d(v)}" for k, v in pal["values"].items())
        rows.append("      {\n" + head + ',\n        "values": {\n' + vals + "\n        }\n      }")
    block = ('  "palettes": {\n    "usage": ' + d(p["usage"]) + ',\n    "list": [\n' + ",\n".join(rows) + "\n    ]\n  }\n}\n")
    text = TOKENS.read_text()
    i = text.index('\n  "palettes": {')
    TOKENS.write_text(text[:i + 1] + block)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Give each area of a map one of Bluebonnet's series colors so that areas that touch stay apart.

Bluebonnet's 16 series colors can't all be told apart (30 of 120 pairs look alike in light mode, 54 in
dark), so a map of up to 16 named areas works only if touching areas get colors that pass the neighbor
checks in both themes: OKLab ΔE of at least 15 for full color vision, and at least 8 under protanopia
and deuteranopia (Machado 2009, severity 1). This script finds which areas touch, checks an assignment,
and searches for one.

  python3 maps/area_colors.py AREAS                          # list touching pairs
  python3 maps/area_colors.py AREAS --check '{"a": 1, …}'    # check an assignment (JSON, or a .json file)
  python3 maps/area_colors.py AREAS --search --pin a=1       # search; --pin keeps an area on a slot

AREAS is one of:
  - a GeoJSON FeatureCollection in longitude and latitude (ids from --id PROP, else the feature id);
  - a JSON object of {id: geometry} in longitude and latitude;
  - a Bluebonnet map module such as dist/1.2/maps/tarrant.js (its `areas`, or `counties`, in page pixels).
Two areas touch when three or more boundary vertices of one lie within --tol of the other's
(default 130 m, or 1.5 px for a map module). --slots caps the colors used (default 16).

Standard library only. Import it to use the same functions from another script: load_areas(),
touching(), check(), search().
"""
import argparse, itertools, json, math, random, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOKENS = ROOT / "tokens.json"
FLOOR, CVD_FLOOR = 15.0, 8.0

# ---------- color math ----------
def _lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def _rgb(h): return [_lin(int(h.lstrip("#")[i:i + 2], 16) / 255) for i in (0, 2, 4)]
def _oklab(r, g, b):
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l, m, s = (math.copysign(abs(x) ** (1 / 3), x) for x in (l, m, s))
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)
PROTAN = [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]]
DEUTAN = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]]
def _lab(h, M=None):
    c = _rgb(h)
    if M: c = [max(0, min(1, sum(M[i][j] * c[j] for j in range(3)))) for i in range(3)]
    return _oklab(*c)
def delta_e(a, b, M=None):
    """OKLab ΔE × 100 between two hex colors, optionally under a color-vision simulation matrix."""
    return 100 * math.dist(_lab(a, M), _lab(b, M))

def colors(n=16):
    """{slot: (light hex, dark hex)} for chart-1 to chart-n."""
    tok = {t["name"]: t["value"] for t in json.loads(TOKENS.read_text())["color"]["tokens"]}
    return {i: (tok[f"chart-{i}"]["light"], tok[f"chart-{i}"]["dark"]) for i in range(1, n + 1)}

def pair_score(a, b):
    """Worst ratio to the floors over both themes for two (light, dark) colors: 1 or more passes."""
    return min(min(delta_e(x, y) / FLOOR, min(delta_e(x, y, PROTAN), delta_e(x, y, DEUTAN)) / CVD_FLOOR) for x, y in zip(a, b))

# ---------- areas ----------
def _geom_vertices(g):
    if g["type"] == "Polygon": polys = [g["coordinates"]]
    elif g["type"] == "MultiPolygon": polys = g["coordinates"]
    else: raise ValueError(f"not a polygon: {g['type']}")
    return [tuple(p[:2]) for poly in polys for ring in poly for p in ring]

def _path_vertices(d):
    return [(float(x), float(y)) for x, y in re.findall(r"[ML]\s*(-?[\d.]+)[ ,](-?[\d.]+)", d)]

def load_areas(path, id_prop=None):
    """Return ({id: [(x, y), …]}, {id: name}, units) where units is "deg" or "px"."""
    text = Path(path).read_text()
    if str(path).endswith(".js"):
        data = json.loads(text[text.index("export default") + len("export default"):].strip().rstrip(";"))
        areas = data.get("areas") or data.get("counties")
        return ({k: _path_vertices(a["d"]) for k, a in areas.items()}, {k: a.get("name", k) for k, a in areas.items()}, "px")
    data = json.loads(text)
    return from_geometries(data, id_prop)

def from_geometries(data, id_prop=None):
    """Same as load_areas() for an already-parsed FeatureCollection or {id: geometry}."""
    if data.get("type") == "FeatureCollection":
        out, names = {}, {}
        for f in data["features"]:
            k = str(f["properties"][id_prop] if id_prop else f["id"])
            out[k] = _geom_vertices(f["geometry"]); names[k] = f["properties"].get("name", k)
        return out, names, "deg"
    return {k: _geom_vertices(g) for k, g in data.items()}, {k: k for k in data}, "deg"

def touching(verts, units="deg", tol=None, min_hits=3):
    """Sorted list of (a, b) pairs of areas that share a boundary."""
    if tol is None: tol = 1.5 if units == "px" else 130
    if units == "deg":
        lat = sum(y for v in verts.values() for _, y in v) / sum(len(v) for v in verts.values())
        sx, sy = 111320 * math.cos(math.radians(lat)), 110540  # metres per degree
        verts = {k: [(x * sx, y * sy) for x, y in v] for k, v in verts.items()}
    def hits(a, b):
        cells = {}
        for x, y in b: cells.setdefault((round(x / tol), round(y / tol)), []).append((x, y))
        n = 0
        for x, y in a:
            cx, cy = round(x / tol), round(y / tol)
            if any(math.hypot(x - u, y - v) < tol for i in (-1, 0, 1) for j in (-1, 0, 1) for u, v in cells.get((cx + i, cy + j), [])):
                n += 1
                if n >= min_hits: return True
        return False
    return [(p, q) for p, q in itertools.combinations(sorted(verts), 2) if hits(verts[p], verts[q])]

# ---------- assignments ----------
def _scores(cols): return {(i, j): pair_score(cols[i], cols[j]) for i in cols for j in cols if i != j}

def check(assign, pairs, cols=None):
    """Touching pairs sorted weakest first, as (score, a, b); every score ≥ 1 passes."""
    cols = cols or colors(max(assign.values()))
    sc = _scores(cols)
    return sorted((sc[(assign[a], assign[b])] if assign[a] != assign[b] else 0.0, a, b) for a, b in pairs)

def search(ids, pairs, slots=16, pin=None, restarts=120, steps=2500, seed=9):
    """Search for an assignment of chart-1 to chart-slots that maximizes the weakest touching pair.
    pin is {id: slot}. With more areas than slots, each slot is used about equally often, and the search
    keeps repeats off touching areas."""
    cols = colors(slots)
    sc = _scores(cols)
    pin = pin or {}
    free = [k for k in ids if k not in pin]
    pool = [s for s in cols if s not in pin.values()]
    rnd = random.Random(seed)
    def key(a): return sorted((sc[(a[p], a[q])] if a[p] != a[q] else 0.0) for p, q in pairs)[:3]
    best = None
    for _ in range(restarts):
        slots_ = (pool * (len(free) // max(1, len(pool)) + 1))[:len(free)]
        rnd.shuffle(slots_)
        asg = dict(zip(free, slots_)); asg.update(pin)
        cur = key(asg)
        for _ in range(steps):  # swaps only, so each slot is used at most ceil(areas / slots) times
            a, b = rnd.sample(free, 2)
            if asg[a] == asg[b]: continue
            asg[a], asg[b] = asg[b], asg[a]
            new = key(asg)
            if new >= cur: cur = new
            else: asg[a], asg[b] = asg[b], asg[a]
        if best is None or cur > best[0]: best = (cur, dict(asg))
    return dict(sorted(best[1].items()))

def report(assign, pairs, names, out=sys.stdout):
    rows = check(assign, pairs)
    cols = colors(max(assign.values()))
    print(f"{len(pairs)} touching pairs among {len(assign)} areas. Weakest:", file=out)
    for s, a, b in rows[:5]:
        x, y = cols[assign[a]], cols[assign[b]]
        detail = ", ".join(f"{t} ΔE {delta_e(p, q):.1f}, colorblind {min(delta_e(p, q, PROTAN), delta_e(p, q, DEUTAN)):.1f}"
                           for t, p, q in zip(("light", "dark"), x, y))
        print(f"  {s:5.3f}  {names.get(a, a)} (chart-{assign[a]}) / {names.get(b, b)} (chart-{assign[b]}): {detail}", file=out)
    ok = bool(rows) and rows[0][0] >= 1
    print("passes" if ok else "FAILS: a touching pair is under the floor", file=out)
    return ok

def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("areas"); ap.add_argument("--id", dest="id_prop")
    ap.add_argument("--check"); ap.add_argument("--search", action="store_true")
    ap.add_argument("--pin", action="append", default=[], help="ID=SLOT, repeatable")
    ap.add_argument("--slots", type=int, default=16); ap.add_argument("--tol", type=float)
    a = ap.parse_args(argv)
    verts, names, units = load_areas(a.areas, a.id_prop)
    pairs = touching(verts, units, a.tol)
    if a.search:
        pin = {k: int(v) for k, v in (p.split("=") for p in a.pin)}
        asg = search(sorted(verts), pairs, a.slots, pin)
        report(asg, pairs, names)
        print(json.dumps(asg))
    elif a.check:
        src = Path(a.check).read_text() if a.check.endswith(".json") else a.check
        return 0 if report({k: int(v) for k, v in json.loads(src).items()}, pairs, names) else 1
    else:
        print(f"{len(pairs)} touching pairs among {len(verts)} areas")
        for p, q in pairs: print(f"  {names.get(p, p)} / {names.get(q, q)}")
    return 0

if __name__ == "__main__":
    sys.exit(main())

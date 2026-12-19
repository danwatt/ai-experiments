#!/usr/bin/env python3
"""Check, or search for, the district colors on the schools map.

Each district gets one of Bluebonnet's 16 area-map colors (chart-1 to chart-16). Districts that touch
must stay apart in both themes, by Bluebonnet's neighbor checks: OKLab ΔE ≥ 15 for full color vision and
≥ 8 under protanopia and deuteranopia (Machado 2009, severity 1). Two districts touch when their
boundaries in index.html come within about 130 m at three or more vertices.

  python3 build/district_colors.py            # check DSLOT in index.html
  python3 build/district_colors.py --search   # search for an assignment (Fort Worth keeps chart-1)

Standard library only. --search prints a DSLOT line to paste into index.html.
"""
import itertools, json, math, random, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PAGE = HERE.parent / "index.html"
TOKENS = HERE.parents[2] / "design" / "bluebonnet-design-system" / "tokens.json"
FLOOR, CVD_FLOOR, PIN = 15.0, 8.0, ("220905", 1)  # Fort Worth ISD keeps bluebonnet

# ---- color math
def lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def rgb(h): return [lin(int(h.lstrip("#")[i:i + 2], 16) / 255) for i in (0, 2, 4)]
def oklab(r, g, b):
    l, m, s = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b,
               0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    l, m, s = (math.copysign(abs(x) ** (1 / 3), x) for x in (l, m, s))
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)
PROT = [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]]
DEUT = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]]
def lab(h, M=None):
    c = rgb(h)
    if M: c = [max(0, min(1, sum(M[i][j] * c[j] for j in range(3)))) for i in range(3)]
    return oklab(*c)
def dE(a, b, M=None): return 100 * math.dist(lab(a, M), lab(b, M))

def pair_score(a, b):
    """Worst ratio to the floors over both themes: 1 or more passes."""
    return min(min(dE(x, y) / FLOOR, min(dE(x, y, PROT), dE(x, y, DEUT)) / CVD_FLOOR) for x, y in zip(a, b))

# ---- inputs
html = PAGE.read_text()
data = json.loads(re.search(r"/\*DATA\*/window\.TC=(.*?);/\*/DATA\*/", html, re.S).group(1))
names = {d["id"]: d["short"] for d in data["districts"]}
tokens = {t["name"]: t["value"] for t in json.loads(TOKENS.read_text())["color"]["tokens"]}
COLORS = {i: (tokens[f"chart-{i}"]["light"], tokens[f"chart-{i}"]["dark"]) for i in range(1, 17)}

def vertices(g):
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    return [tuple(p) for poly in polys for ring in poly for p in ring]

def touching(a, b, tol=0.0012):
    cells = {}
    for x, y in b: cells.setdefault((round(x / tol), round(y / tol)), []).append((x, y))
    hits = 0
    for x, y in a:
        cx, cy = round(x / tol), round(y / tol)
        if any(math.hypot(x - u, y - v) < tol for i in (-1, 0, 1) for j in (-1, 0, 1) for u, v in cells.get((cx + i, cy + j), [])):
            hits += 1
            if hits >= 3: return True
    return False

V = {k: vertices(g) for k, g in data["bounds"].items()}
ADJ = [(p, q) for p, q in itertools.combinations(sorted(V), 2) if touching(V[p], V[q])]
SCORE = {(i, j): pair_score(COLORS[i], COLORS[j]) for i in COLORS for j in COLORS if i != j}

def ranked(asg): return sorted((SCORE[(asg[p], asg[q])], p, q) for p, q in ADJ)

def report(asg):
    print(f"{len(ADJ)} touching pairs among {len(V)} districts. Weakest:")
    for s, p, q in ranked(asg)[:5]:
        a, b = COLORS[asg[p]], COLORS[asg[q]]
        print(f"  {s:5.3f}  {names[p]} (chart-{asg[p]}) / {names[q]} (chart-{asg[q]}): " +
              ", ".join(f"{t} ΔE {dE(x, y):.1f}, colorblind {min(dE(x, y, PROT), dE(x, y, DEUT)):.1f}" for t, x, y in zip(("light", "dark"), a, b)))
    worst = ranked(asg)[0][0]
    print("passes" if worst >= 1 else "FAILS: a touching pair is under the floor")
    return worst >= 1

def search(restarts=120, seed=9):
    rnd = random.Random(seed)
    rest = [k for k in sorted(V) if k != PIN[0]]
    best = None
    for _ in range(restarts):
        slots = [s for s in COLORS if s != PIN[1]]
        rnd.shuffle(slots)
        asg = dict(zip(rest, slots)); asg[PIN[0]] = PIN[1]
        key = lambda a: [s for s, _, _ in ranked(a)[:3]]
        cur = key(asg)
        for _ in range(2500):
            a, b = rnd.sample(rest, 2)
            asg[a], asg[b] = asg[b], asg[a]
            new = key(asg)
            if new >= cur: cur = new
            else: asg[a], asg[b] = asg[b], asg[a]
        if best is None or cur > best[0]: best = (cur, dict(asg))
    return best[1]

if __name__ == "__main__":
    if "--search" in sys.argv:
        asg = search()
        report(asg)
        print("const DSLOT = " + json.dumps(dict(sorted(asg.items()))) + ";")
    else:
        asg = {k: int(v) for k, v in json.loads(re.search(r"const DSLOT = (\{.*?\});", html).group(1)).items()}
        sys.exit(0 if report(asg) else 1)

#!/usr/bin/env python3
"""Close the gaps where roads meet, then simplify without moving the meeting points.

    python3 junctions.py stage2.geojson stage3.geojson

Two things open gaps at junctions:
  - roads.py drops the stretch of a road that runs beside one already drawn (a divided highway's
    second carriageway, a concurrency, a downtown interchange), so the kept stretch can stop a few
    hundred metres short of the road it used to meet;
  - Douglas-Peucker simplification at 2 km moves the middle of a line by up to 2 km, so a road that
    meets another mid-line (a T) ends up beside it rather than on it.
Here every line end within SNAP_KM of another line is joined to it: the end moves (or a connector
is added) to the nearest point on that line, and that point becomes a vertex of both. Line ends
and those junction vertices are pinned, and the simplification keeps them, so roads still meet
after it.
"""
import json, math, os, sys
from collections import defaultdict

SNAP_KM = float(os.environ.get("SNAP_KM", 1.5))
TOUCH_KM = 0.03
SIMPLIFY_M = float(os.environ.get("SIMPLIFY", 2000))
CELL = 0.02  # degrees, grid for the segment index


def xy(p, lat0):  # local equirectangular km
    return (p[0] * 111.32 * math.cos(math.radians(lat0)), p[1] * 110.57)


def nearest_on_seg(p, a, b, lat0):
    P, A, B = xy(p, lat0), xy(a, lat0), xy(b, lat0)
    dx, dy = B[0] - A[0], B[1] - A[1]
    L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0, min(1, ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / L))
    q = (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]))
    Q = xy(q, lat0)
    return math.hypot(P[0] - Q[0], P[1] - Q[1]), t, q


def dp(pts, pinned, tol_km):
    """Douglas-Peucker on each stretch between pinned vertices (indices into pts)."""
    keep = sorted(set(pinned) | {0, len(pts) - 1})
    out = set(keep)
    lat0 = pts[0][1]
    for s, e in zip(keep, keep[1:]):
        stack = [(s, e)]
        while stack:
            i, j = stack.pop()
            if j <= i + 1:
                continue
            best, bi = -1, None
            for k in range(i + 1, j):
                d = nearest_on_seg(pts[k], pts[i], pts[j], lat0)[0]
                if d > best:
                    best, bi = d, k
            if best > tol_km:
                out.add(bi)
                stack += [(i, bi), (bi, j)]
    return [pts[i] for i in sorted(out)]


def main(src, dst):
    feats = json.load(open(src))["features"]
    lines = []  # [feature index, points]
    for fi, f in enumerate(feats):
        for l in f["geometry"]["coordinates"]:
            lines.append([fi, [tuple(p) for p in l]])

    def index():
        grid = defaultdict(list)
        for li, (_, pts) in enumerate(lines):
            for si, (a, b) in enumerate(zip(pts, pts[1:])):
                for cx in range(math.floor(min(a[0], b[0]) / CELL), math.floor(max(a[0], b[0]) / CELL) + 1):
                    for cy in range(math.floor(min(a[1], b[1]) / CELL), math.floor(max(a[1], b[1]) / CELL) + 1):
                        grid[(cx, cy)].append((li, si))
        return grid

    grid = index()
    r = math.ceil(SNAP_KM / 111 / CELL)

    def nearest(p, skip_li, skip_end):
        """Closest point on another line (or on this line away from this end) within SNAP_KM."""
        lat0 = p[1]
        cx, cy = math.floor(p[0] / CELL), math.floor(p[1] / CELL)
        best = (SNAP_KM, None)
        seen = set()
        for dx in range(-r, r + 1):
            for dy in range(-r, r + 1):
                for li, si in grid.get((cx + dx, cy + dy), ()):
                    if (li, si) in seen:
                        continue
                    seen.add((li, si))
                    pts = lines[li][1]
                    if li == skip_li:  # own line: ignore the stretch next to this end
                        n = len(pts) - 1
                        if (skip_end == 0 and si < 3) or (skip_end == 1 and si > n - 4):
                            continue
                    d, t, q = nearest_on_seg(p, pts[si], pts[si + 1], lat0)
                    if d < best[0]:
                        best = (d, (li, si, t, q))
        return best

    # 1. snap ends: collect inserts per line first, then apply, so indices stay valid while searching
    inserts = defaultdict(list)  # li -> [(si, t, point)]
    ends = []  # (li, which end, point)
    snapped = connectors = 0
    for li, (_, pts) in enumerate(lines):
        for which, p in ((0, pts[0]), (1, pts[-1])):
            d, hit = nearest(p, li, which)
            if hit is None:
                continue
            tli, si, t, q = hit
            inserts[tli].append((si, t, q))
            ends.append((li, which, q, d))
            if d <= TOUCH_KM:
                snapped += 1
            else:
                connectors += 1
    for li, which, q, d in ends:
        pts = lines[li][1]
        if d <= TOUCH_KM:
            pts[0 if which == 0 else -1] = q
        elif which == 0:
            pts.insert(0, q)
        else:
            pts.append(q)
    pins = defaultdict(set)
    for li, ins in inserts.items():
        pts = lines[li][1]
        # an end connector was prepended to this line: segment indices moved by one
        pre = any(e[0] == li and e[1] == 0 and e[3] > TOUCH_KM for e in ends)
        for si, t, q in sorted(ins, key=lambda x: (x[0], x[1]), reverse=True):
            k = si + 1 + (1 if pre else 0)
            if t <= 0:
                pins[li].add(("pt", q)); continue
            if t >= 1:
                pins[li].add(("pt", q)); continue
            pts.insert(k, q)
            pins[li].add(("pt", q))
    print(f"junctions: {snapped} ends touching a road, {connectors} ends joined by a connector (<= {SNAP_KM} km)", file=sys.stderr)

    # 2. simplify, keeping ends and junction points
    out_lines = defaultdict(list)
    before = after = 0
    for li, (fi, pts) in enumerate(lines):
        want = {p for kind, p in pins.get(li, ())}
        pinned = [i for i, p in enumerate(pts) if p in want]
        s = dp(pts, pinned, SIMPLIFY_M / 1000)
        before += len(pts); after += len(s)
        out_lines[fi].append([list(p) for p in s])
    for fi, f in enumerate(feats):
        f["geometry"] = {"type": "MultiLineString", "coordinates": out_lines[fi]}
    json.dump({"type": "FeatureCollection", "features": feats}, open(dst, "w"), separators=(",", ":"))
    print(f"simplify: {before:,} -> {after:,} points", file=sys.stderr)


if __name__ == "__main__":
    main(*sys.argv[1:3])

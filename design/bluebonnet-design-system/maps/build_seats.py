#!/usr/bin/env python3
"""Build dist/<version>/maps/tiles/us-seats.js: hex layouts where a state's size is its weight in Washington.

  seats     435 hexes, one per House seat: "TX-01" … "WY-00" (00 is a state's only seat, as in Census codes)
  electors  538 hexes, one per electoral vote, an area per state. Maine and Nebraska, which give a vote to the winner
            of each district, have an area for the two statewide votes ("ME") and one per district ("ME-01").

How the states are placed, the same way every run:
 1. Stretch the true map until each state's area matches its count (Dougenik, Chrisman and Niemeyer's rubber sheet, 1985).
 2. Lay hexes over it, one per seat, and share them out so each state gets its count as close to its shape as possible.
 3. Trade hexes between states until each is in one piece, compact, and beside its true neighbors.
 4. Inside a state, give each district the hex nearest its place on the 118th Congress's map (Census, 2023).
States redraw districts between censuses, so a number's hex is a guide to where it is. The counts hold through 2030.
"""
import json, math, os, random
from multiprocessing import Pool
import numpy as np
from scipy.optimize import linear_sum_assignment
from shapely import STRtree
from shapely.geometry import MultiPolygon, Point, Polygon, box, shape
from shapely.ops import unary_union
import build_tiles as T

near = lambda c: T.near("hexes", *c)
at = lambda c: T.xy("hexes", *c)


def load():
    shapes, spots = {}, {}
    codes = {r["STATEFP"]: r["STUSPS"] for r in T.reader("cb_2023_us_county_500k").iterRecords()}
    for sr in T.reader("cb_2023_us_cd118_500k").iterShapeRecords():
        st = codes.get(sr.record["STATEFP"])
        if int(sr.record["STATEFP"]) > 56:
            continue
        g = shape(sr.shape.__geo_interface__).simplify(0.01).buffer(0)
        shapes.setdefault(st, []).append(g)
        if st != "DC":
            spots[f"{st}-{sr.record['CD118FP']}"] = g.representative_point()
    return shapes, spots


def stretch(geoms, want, rounds=60):
    """Move every vertex so that areas come to match `want`."""
    total = sum(want.values())
    for _ in range(rounds):
        now = sum(g.area for g in geoms.values())
        c = {k: (g.centroid.x, g.centroid.y) for k, g in geoms.items()}
        r = {k: math.sqrt(g.area / math.pi) for k, g in geoms.items()}
        goal = {k: math.sqrt(now * want[k] / total / math.pi) for k in geoms}
        off = [max(geoms[k].area, math.pi * goal[k] ** 2) / min(geoms[k].area, math.pi * goal[k] ** 2) for k in geoms]
        damp = 1 / (1 + sum(off) / len(off))
        C = np.array([c[k] for k in geoms]); R = np.array([r[k] for k in geoms]); M = np.array([goal[k] - r[k] for k in geoms])

        def move(pts):
            p = np.asarray(pts)
            d = p[:, None, :] - C[None]
            dist = np.maximum(np.hypot(d[..., 0], d[..., 1]), 1e-9)
            q = dist / R
            f = np.where(dist > R, M * R / dist, M * q * q * (4 - 3 * q))
            return p + damp * (f[..., None] * d / dist[..., None]).sum(1)
        geoms = {k: MultiPolygon([Polygon(move(p.exterior.coords)) for p in getattr(g, "geoms", [g])]) for k, g in geoms.items()}
        geoms = {k: g if g.is_valid else unary_union([p.buffer(0) for p in g.geoms]) for k, g in geoms.items()}
    return geoms


def solve(job):
    seed, geoms, want, pairs = job
    ids = list(want)
    total = sum(want.values())
    land = unary_union(list(geoms.values())).buffer(1e-9)
    side = math.sqrt(sum(g.area for g in geoms.values()) / total / T.HEX_ROW)
    x0, y0, x1, y1 = land.bounds
    ox, oy = (seed % 4) / 4, (seed // 4 % 2) * 0.5
    cells = {}
    for r in range(int((y1 - y0) / side / T.HEX_ROW) + 4):
        for c in range(int((x1 - x0) / side) + 4):
            x, y = at((c, r))
            cells[c, r] = (x0 + (x - 1 + ox) * side, y0 + (y - 1 + oy) * side)
    h = side * T.HEX_ROW / 2
    cover = {c: land.intersection(box(x - side / 2, y - h, x + side / 2, y + h)).area for c, (x, y) in cells.items()}
    used = sorted(cells, key=lambda c: (-cover[c], c))[:total]
    if len(T.pieces(used, near)) > 1:
        used = sorted(T.bridge("hexes", used, cover, 1))
    index = {c: i for i, c in enumerate(used)}
    links = [[index[n] for n in near(c) if n in index] for c in used]
    # What a cell costs a state: how far it lies outside the stretched shape, and a little for its distance to the middle.
    cost = np.zeros((total, len(ids)))
    for j, k in enumerate(ids):
        mid = geoms[k].centroid
        for i, c in enumerate(used):
            p = Point(cells[c])
            cost[i, j] = (geoms[k].distance(p) / side) ** 2 + 0.02 * (p.distance(mid) / side) ** 2 / max(1, want[k] / math.pi)
    slots = [j for j, k in enumerate(ids) for _ in range(want[k])]
    row, col = linear_sum_assignment(cost[:, slots])
    own = [0] * total
    for i, s in zip(row, col):
        own[i] = slots[s]
    members = [{i for i in range(total) if own[i] == j} for j in range(len(ids))]
    joined = {frozenset(p) for p in pairs}
    rng = random.Random(seed)

    def split(j):
        return len(T.pieces(members[j], lambda i: links[i])) - 1

    # Count how many hex sides each pair of states shares: true neighbors should share some, strangers few.
    shared = {}
    for i in range(total):
        for n in links[i]:
            if n > i:
                key = frozenset((own[i], own[n])); shared[key] = shared.get(key, 0) + 1

    def worth(key):
        n = shared.get(key, 0)
        if len(key) == 1:
            return 0.45 * n
        return (2.2 if n else 0) if key in joined else -0.3 * n

    turns = 130000
    apart = [split(j) for j in range(len(ids))]
    for t in range(turns):
        heat = 1.3 * (1 - t / turns) ** 2 + 1e-3
        a = rng.randrange(total); ja = own[a]
        rim = [n for n in links[a] if own[n] != ja]
        if not rim:
            continue
        # Trade with a cell of a state beside this one, so both keep their count.
        jb = own[rng.choice(rim)]
        # Mostly a cell on the shared edge: that is the trade that moves a border.
        b = rng.choice(sorted(i for i in members[jb] if any(own[n] == ja for n in links[i])) if rng.random() < 0.6 else sorted(members[jb]))
        keys = {}
        for i, j in ((a, jb), (b, ja)):
            for n in links[i]:
                keys[frozenset((own[i], own[n]))] = 1
        touched = set(keys) | {frozenset((x, y)) for x in (ja, jb) for i in (a, b) for y in [own[n] for n in links[i]] + [ja, jb]}
        whole = 3 + 12 * t / turns  # a state in pieces is allowed at first, then not
        old = sum(map(worth, touched)) - cost[a, ja] - cost[b, jb] - whole * (apart[ja] + apart[jb])

        def swap(p, q):
            edges = {frozenset((i, n)) for i in (a, b) for n in links[i]}
            for e in edges:
                u, v = tuple(e); shared[frozenset((own[u], own[v]))] -= 1
            own[a], own[b] = p, q
            for e in edges:
                u, v = tuple(e); key = frozenset((own[u], own[v])); shared[key] = shared.get(key, 0) + 1
        swap(jb, ja)
        members[ja].remove(a); members[jb].remove(b); members[ja].add(b); members[jb].add(a)
        sa, sb = split(ja), split(jb)
        gain = sum(map(worth, touched)) - cost[a, jb] - cost[b, ja] - whole * (sa + sb) - old
        if gain >= 0 or rng.random() < math.exp(gain / heat):
            apart[ja], apart[jb] = sa, sb
        else:
            swap(ja, jb)
            members[ja].remove(b); members[jb].remove(a); members[ja].add(a); members[jb].add(b)
    score = sum(worth(k) for k in list(shared)) - sum(cost[i, own[i]] for i in range(total)) - 50 * sum(apart)
    kept = sum(shared.get(p, 0) > 0 for p in joined)
    return score, sum(apart), kept / len(joined), {k: [used[i] for i in sorted(members[j])] for j, k in enumerate(ids)}


def island(count, left, top, wide):
    """Alaska and Hawaii: a small block at the lower left."""
    return [(left + i % wide, top + i // wide) for i in range(count)]


def layout(pool, geoms, want, pairs):
    main = {k: v for k, v in want.items() if k not in ("AK", "HI")}
    flat = stretch(geoms, main)
    runs = pool.map(solve, [(s, flat, main, pairs) for s in range(16)])
    score, apart, kept, spots = max(runs, key=lambda r: r[0])
    assert not apart, f"in pieces: {[k for k, v in spots.items() if len(T.pieces(v, near)) > 1]}, best of {sorted(r[1] for r in runs)}"
    every = [c for v in spots.values() for c in v]
    left, bottom = min(c for c, _ in every), max(r for _, r in every)
    spots["AK"] = island(want["AK"], left, bottom - 4, 3)
    spots["HI"] = island(want["HI"], left, bottom - 1, 4)
    every = [c for v in spots.values() for c in v]
    assert len(set(every)) == sum(want.values()), "two on one hex"
    even = T.tidy("hexes", {c: c for c in every})
    return {k: [even[c] for c in v] for k, v in spots.items()}, kept


def main():
    shapes, places = load()
    lower = T.albers({k: unary_union(v) for k, v in shapes.items() if k not in ("AK", "HI")})
    lower = {k: g.simplify(0.002).buffer(0) for k, g in lower.items()}
    ids = list(lower)
    pairs = list(T.borders(lower))
    names = {k: v for k, v in ((r["STUSPS"], r["STATE_NAME"]) for r in T.reader("cb_2023_us_county_500k").iterRecords())}
    seats = {}
    for d in places:
        seats[d[:2]] = seats.get(d[:2], 0) + 1
    votes = {k: seats.get(k, 1) + 2 for k in [*lower, "AK", "HI"]}
    assert sum(seats.values()) == 435 and sum(votes.values()) == 538
    out = {}
    with Pool() as pool:
        geoms = {k: g for k, g in lower.items() if k != "DC"}
        named = [(ids[a], ids[b]) for a, b in pairs]
        for kind, want, shape_ in (("seats", seats, geoms), ("electors", votes, lower)):
            order = [k for k in want if k not in ("AK", "HI")]
            links = [(order.index(a), order.index(b)) for a, b in named if a in order and b in order]
            spots, kept = layout(pool, {k: shape_[k] for k in order}, want, links)
            print(f"{kind}: {sum(want.values())} hexes, every state in one piece, {kept:.0%} of borders kept")
            tiles = {}
            for st in sorted(spots):
                cells = spots[st]
                mine = sorted(d for d in places if d[:2] == st)
                if kind == "electors" and st not in ("ME", "NE"):
                    tiles[st] = [names[st], cells]
                    continue
                # Districts to hexes: match their spread, then move them least.
                p = np.array([[places[d].x * math.cos(math.radians(places[d].y)), -places[d].y] for d in mine])
                q = np.array([at(c) for c in cells])
                fit = lambda v: (v - v.mean(0)) / np.maximum(v.std(0), 1e-6 if len(v) > 1 else 1)
                r, c = linear_sum_assignment(((fit(p)[:, None] - fit(q)[None]) ** 2).sum(-1))
                for i, j in zip(r, c):
                    num = int(mine[i][3:])
                    tiles[mine[i]] = [f"{names[st]} {num}" if num else names[st], *cells[j]]
                if kind == "electors":
                    tiles[st] = [names[st], [cells[j] for j in range(len(cells)) if j not in set(c)]]
            out[kind] = {"name": "House seats by state" if kind == "seats" else "Electoral votes by state", "shape": "hex", "labels": True,
                         "groups": {k: names[k] for k in sorted(spots)}, "tiles": dict(sorted(tiles.items()))}
    T.write(os.path.join(T.OUT, "us-seats.js"),
            "// A hex per House seat, and a hex per electoral vote, for bluebonnet-map.js. Generated by maps/build_seats.py; do not edit by hand.\n"
            "// Counts from the 2020 census, in force through 2030. Districts: US Census Bureau, 118th Congress.\n", out)


if __name__ == "__main__":
    main()

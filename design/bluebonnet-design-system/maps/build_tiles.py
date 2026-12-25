#!/usr/bin/env python3
"""Build dist/<version>/maps/tiles/: tile layouts for basemap() and choropleth(), one equal tile per place.

  us.js     the 50 states and D.C., keyed by postal code
  tx.js …   the counties of one state, keyed by FIPS code

Each file exports `squares` and `hexes`:
  {name, shape: "square" | "hex", labels?: true, tiles: {id: [name, column, row]}, cities?: [[name, id, pop, tier, side?]]}
Hexes have a point at the top, and odd rows sit half a tile to the right.

The US layouts are the tables below, placed by hand. County layouts are solved here, the same way every run:
 1. Lay a grid over the state with about one cell per county, trying 16 offsets, and keep the cells that
    overlap the state most, exactly one per county. Join any that fell apart.
 2. Give each county a cell so the total squared distance moved is least (the Hungarian algorithm).
 3. Trade cells between counties while that puts more true neighbors side by side, keeps each neighbor in its true
    compass direction, and doesn't move them far.
Step 3 runs on the four offsets that moved counties least, and the best result wins. The script prints, for each layout, the share of true neighbors that touch.

Sources (downloaded by fetch.py): Census cartographic boundaries 2023, 1:500,000, for counties; Natural Earth
populated places for the cities. Connecticut's counties are its nine planning regions, as in Census data since 2022.

  python3 -I build_tiles.py            every state
  python3 -I build_tiles.py TX OK      some of them
"""
import json, math, os, random, sys
from multiprocessing import Pool
import numpy as np
import shapefile
from scipy.optimize import linear_sum_assignment
from shapely import STRtree
from shapely.geometry import Point, Polygon, box, shape
from shapely.ops import transform, unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GEO = os.path.join(HERE, "raw", "geo")
VERSION = json.load(open(os.path.join(ROOT, "tokens.json")))["version"]
OUT = os.path.join(ROOT, "dist", VERSION, "maps", "tiles")
HEX_ROW = math.sqrt(3) / 2  # height of a row of hexes one unit wide

# One row per line, one state per column; a dot is an empty cell.
US_SQUARES = """
AK .  .  .  .  .  .  .  .  .  .  ME
.  .  .  .  .  .  .  .  .  .  VT NH
.  WA ID MT ND MN IL WI MI NY RI MA
.  OR NV WY SD IA IN OH PA NJ CT .
.  CA UT CO NE MO KY WV VA MD DE .
.  .  AZ NM KS AR TN NC SC DC .  .
.  .  .  .  OK LA MS AL GA .  .  .
HI .  .  .  TX .  .  .  .  FL .  .
"""
US_HEXES = """
AK .  .  .  .  .  .  .  .  .  .  ME
.  .  .  .  .  .  .  .  .  VT NH .
.  WA MT ND MN WI .  MI .  NY MA RI
OR ID WY SD IA IL IN OH PA NJ CT .
CA NV UT CO NE MO KY WV MD DE .  .
.  AZ NM KS AR TN VA DC .  .  .  .
.  .  .  OK LA MS AL NC .  .  .  .
.  .  .  TX .  .  GA SC .  .  .  .
HI .  .  .  .  .  .  FL .  .  .  .
"""


def xy(kind, col, row):
    """Center of a cell, in tile widths."""
    return (col + (0.5 if row % 2 else 0), row * HEX_ROW) if kind == "hexes" else (float(col), float(row))


def near(kind, col, row):
    """The cells that share a side with this one."""
    if kind == "squares":
        return [(col + 1, row), (col - 1, row), (col, row + 1), (col, row - 1)]
    s = 0 if row % 2 else -1
    return [(col + 1, row), (col - 1, row), (col + s, row - 1), (col + s + 1, row - 1), (col + s, row + 1), (col + s + 1, row + 1)]


def grid(text):
    return {c: (x, y) for y, line in enumerate(text.strip().splitlines()) for x, c in enumerate(line.split()) if c != "."}


def reader(name):
    return shapefile.Reader(os.path.join(GEO, name, name + ".shp"), encoding="utf-8")


def albers(geoms):
    """An equal-area projection centered on these shapes. Longitudes past the date line join the west."""
    west = lambda x: np.where(np.asarray(x) > 0, np.asarray(x) - 360, x)
    geoms = {k: transform(lambda x, y: (west(x), y), g) for k, g in geoms.items()}
    b = np.array([g.bounds for g in geoms.values()])
    x0, y0, x1, y1 = b[:, 0].min(), b[:, 1].min(), b[:, 2].max(), b[:, 3].max()
    a1, a2 = math.radians(y0 + (y1 - y0) / 6), math.radians(y1 - (y1 - y0) / 6)
    lon0, lat0 = math.radians((x0 + x1) / 2), math.radians((y0 + y1) / 2)
    n = (math.sin(a1) + math.sin(a2)) / 2
    c = math.cos(a1) ** 2 + 2 * n * math.sin(a1)
    r0 = math.sqrt(c - 2 * n * math.sin(lat0)) / n

    def fwd(lon, lat):
        r = np.sqrt(c - 2 * n * np.sin(np.radians(lat))) / n
        t = n * (np.radians(west(lon)) - lon0)
        return r * np.sin(t), -(r0 - r * np.cos(t))
    return {k: transform(fwd, g).buffer(0) for k, g in geoms.items()}


def borders(geoms):
    """Pairs that share a real length of border, not just a corner."""
    ids = list(geoms)
    size = math.sqrt(sum(g.area for g in geoms.values()) / len(geoms))
    grown = [geoms[i].buffer(size * 0.004) for i in ids]
    tree, out = STRtree(grown), set()
    for a, g in enumerate(grown):
        for b in tree.query(g):
            if b > a:
                small = min(geoms[ids[a]].area, geoms[ids[b]].area)
                if g.intersection(grown[b]).area > size * 0.008 * 0.12 * math.sqrt(small):
                    out.add((a, int(b)))
    return out


def pieces(items, links):
    """Connected groups, largest first."""
    left, out = set(items), []
    while left:
        group, todo = set(), [min(left)]
        while todo:
            i = todo.pop()
            if i in left:
                left.discard(i); group.add(i); todo.extend(links(i))
        out.append(group)
    return sorted(out, key=lambda g: (-len(g), min(g)))


def bridge(kind, chosen, cover, most):
    """Join cells that fell apart where a state is thinner than a tile (western Maryland), swapping out the
    cells with the least land. `most` is how many pieces the state's own counties make."""
    chosen, links = set(chosen), lambda c: near(kind, *c)
    for _ in range(12):
        groups = pieces(chosen, links)
        if len(groups) <= most:
            break
        dist = lambda a, b: math.dist(xy(kind, *a), xy(kind, *b))
        pairs = [(dist(a, b), a, b) for g in groups[1:] for a in g for b in chosen - g]
        _, a, b = min(pairs)
        new = set()
        while b not in links(a):
            a = min(links(a), key=lambda c: (round(dist(c, b), 6), -cover.get(c, 0), c))
            new.add(a)
        chosen |= new
        for _ in new:
            now = len(pieces(chosen, links))
            chosen.remove(min((c for c in chosen - new if len(pieces(chosen - {c}, links)) <= now), key=lambda c: (cover.get(c, 0), c)))
    return chosen


def solve(kind, geoms, pairs, seed=1):
    """{id: (col, row)} for one state's counties."""
    ids = list(geoms)
    count = len(ids)
    if count == 1:
        return {ids[0]: (0, 0)}
    land = unary_union(list(geoms.values()))
    pts = np.array([[g.centroid.x, g.centroid.y] for g in geoms.values()])
    cell = 1.0 if kind == "squares" else HEX_ROW
    side = math.sqrt(land.area / count / cell)
    x0, y0, x1, y1 = land.bounds
    links = [[] for _ in ids]
    for a, b in pairs:
        links[a].append(b); links[b].append(a)
    most = len(pieces(range(count), lambda i: links[i]))
    # Unit vector from each county to each neighbor, as they really lie.
    way = {}
    for a, b in pairs:
        v = pts[b] - pts[a]
        v = v / (math.hypot(*v) or 1)
        way[a, b], way[b, a] = (float(v[0]), float(v[1])), (float(-v[0]), float(-v[1]))
    best, tries = None, []
    for step in range(16):
        ox, oy = (step % 4) / 4, (step // 4) / 4 * (1 if kind == "squares" else 2)
        cells, cover = [], []
        rows = int((y1 - y0) / side / (HEX_ROW if kind == "hexes" else 1)) + 5
        for r in range(rows):
            for c in range(int((x1 - x0) / side) + 5):
                x, y = xy(kind, c, r)
                x, y = x0 + (x - 1.5 + ox) * side, y0 + (y - 1.5 + oy) * side
                h = side * cell / 2
                cells.append((c, r, x, y))
                cover.append(land.intersection(box(x - side / 2, y - h, x + side / 2, y + h)).area)
        order = sorted(range(len(cells)), key=lambda i: (-cover[i], i))[:count]
        if len(order) < count or cover[order[-1]] <= 0:
            pool = sorted(range(len(cells)), key=lambda i: (cover[i] <= 0, land.distance(Point(cells[i][2:])), i))
            order = pool[:count]
        keep = bridge(kind, [cells[i][:2] for i in order], {c[:2]: v for c, v in zip(cells, cover)}, most)
        used = [c for c in cells if c[:2] in keep]
        assert len(used) == count
        # Match the counties' spread to the cells' before measuring how far each one moves.
        at = np.array([[x, y] for _, _, x, y in used])
        fit = (pts - pts.mean(0)) * (at.std(0) / np.where(pts.std(0) > 0, pts.std(0), 1)) + at.mean(0)
        cost = ((0.5 * (fit + pts)[:, None, :] - at[None]) ** 2).sum(-1) / side ** 2
        _, pick = linear_sum_assignment(cost)
        tries.append((float(cost[range(count), pick].sum()), step, used, cost, list(map(int, pick))))
    tries.sort(key=lambda t: t[:2])
    for _, _, used, cost, pick in tries[:4]:  # trade cells from the four offsets that move counties least
        where = {(c, r): i for i, (c, r, _, _) in enumerate(used)}
        touch = [{where[p] for p in near(kind, c, r) if p in where} for c, r, _, _ in used]
        holder = [0] * count
        for a, p in enumerate(pick):
            holder[p] = a

        spot = [xy(kind, c, r) for c, r, _, _ in used]

        def kept(a):
            t, (x, y), s = touch[pick[a]], spot[pick[a]], 0
            for b in links[a]:
                u, v = spot[pick[b]]
                u, v = u - x, v - y
                wx, wy = way[a, b]
                s += (pick[b] in t) + 0.8 * (u * wx + v * wy) / (math.hypot(u, v) or 1)
            return s
        rng = random.Random(seed)
        turns = 700 * count
        for t in range(turns):
            heat = 0.6 * (1 - t / turns) ** 2 + 1e-6
            a = rng.randrange(count)
            near_cells = list(sorted(touch[pick[a]]))
            if not near_cells:
                continue
            p = rng.choice(near_cells)
            if rng.random() < 0.3:
                p = rng.choice(sorted(touch[p]))
            b = holder[p]
            if a == b:
                continue
            pa, pb = pick[a], pick[b]
            old = kept(a) + kept(b) - 0.35 * (cost[a, pa] + cost[b, pb])
            pick[a], pick[b] = pb, pa
            gain = kept(a) + kept(b) - 0.35 * (cost[a, pb] + cost[b, pa]) - old
            if gain >= 0 or rng.random() < math.exp(gain / heat):
                holder[pa], holder[pb] = b, a
            else:
                pick[a], pick[b] = pa, pb
        total = sum(map(kept, range(count))) / 2 - 0.35 * sum(cost[a, pick[a]] for a in range(count))
        if best is None or total > best[0] + 1e-9:
            best = (total, {ids[a]: used[pick[a]][:2] for a in range(count)})
    return tidy(kind, best[1])


def tidy(kind, spots):
    """Start at column 0 and row 0. Hexes move by an even number of rows, so odd rows stay the offset ones."""
    left, top = min(c for c, _ in spots.values()), min(r for _, r in spots.values())
    if kind == "hexes" and top % 2:
        spots = {k: (c + (1 if r % 2 else 0), r + 1) for k, (c, r) in spots.items()}
        left, top = min(c for c, _ in spots.values()), top + 1
    return {k: (c - left, r - top) for k, (c, r) in spots.items()}


def touching(kind, spots, ids, pairs):
    return sum(spots[ids[b]] in near(kind, *spots[ids[a]]) for a, b in pairs) / (len(pairs) or 1)


def label(kind, spots, cities):
    """Four cities named at every width, the rest on wider maps. One crowding a bigger city to its east is named on its left."""
    out, seen = [], []
    for name, home, pop in cities:
        x, y = xy(kind, *spots[home])
        close = [bx - x for bx, by in seen if abs(by - y) < 1.2 and abs(bx - x) < 4]
        tier = 1 if not close and sum(c[3] == 1 for c in out) < 4 else 2
        out.append([name, home, pop, tier] + (["w"] if close and min(close, key=abs) >= 0 else []))
        seen.append((x, y))
    return out


def write(path, head, exports):
    with open(path, "w") as f:
        f.write(head)
        for name, value in exports.items():
            f.write(f"export const {name} = " + json.dumps(value, separators=(",", ":"), ensure_ascii=False) + ";\n")


def state_file(job):
    code, name, geoms, names, cities = job
    flat = albers(geoms)
    pairs, ids = borders(flat), list(geoms)
    out, scores = {}, []
    for kind in ("squares", "hexes"):
        spots = solve(kind, flat, pairs)
        assert len(set(spots.values())) == len(ids), f"{code} {kind}: two counties on one tile"
        scores.append(touching(kind, spots, ids, pairs))
        out[kind] = {"name": f"{name} counties", "shape": kind[:-1] if kind == "squares" else "hex",
                     "tiles": {i: [names[i], *spots[i]] for i in sorted(ids)}, "cities": label(kind, spots, cities)}
    write(os.path.join(OUT, code.lower() + ".js"),
          f"// {name}: a tile per county, for bluebonnet-map.js. Generated by maps/build_tiles.py; do not edit by hand.\n"
          "// Counties: US Census cartographic boundaries 2023. Cities: Natural Earth.\n", out)
    return code, len(ids), len(pairs), scores


def main():
    only = {a.upper() for a in sys.argv[1:]}
    os.makedirs(OUT, exist_ok=True)
    states, fips = {}, {}
    for sr in reader("cb_2023_us_county_500k").iterShapeRecords():
        r = sr.record
        if int(r["STATEFP"]) > 56:
            continue
        s = states.setdefault(r["STUSPS"], {"name": r["STATE_NAME"], "geoms": {}, "names": {}})
        fips[r["STATEFP"]] = r["STUSPS"]
        s["geoms"][r["GEOID"]] = shape(sr.shape.__geo_interface__)
        s["names"][r["GEOID"]] = r["NAME"]
    # Virginia, Maryland and others have a city and a county of one name; say which is the city.
    for sr in reader("cb_2023_us_county_500k").iterRecords():
        if sr["STUSPS"] in states and sr["LSAD"] == "25" and list(states[sr["STUSPS"]]["names"].values()).count(sr["NAME"]) > 1:
            states[sr["STUSPS"]]["names"][sr["GEOID"]] = sr["NAME"] + " (city)"

    if not only or "US" in only:
        whole = albers({k: unary_union(list(s["geoms"].values())) for k, s in states.items()})
        ids, pairs = list(whole), borders(whole)
        us = {}
        for kind, text in (("squares", US_SQUARES), ("hexes", US_HEXES)):
            spots = grid(text)
            assert set(spots) == set(states), f"US {kind}: {set(spots) ^ set(states)}"
            miss = [f"{ids[a]}-{ids[b]}" for a, b in sorted(pairs) if spots[ids[b]] not in near(kind, *spots[ids[a]])]
            print(f"US {kind}: {touching(kind, spots, ids, pairs):.0%} of {len(pairs)} borders touch. Apart: {' '.join(miss)}")
            us[kind] = {"name": "United States", "shape": "square" if kind == "squares" else "hex", "labels": True,
                        "tiles": {k: [states[k]["name"], *spots[k]] for k in sorted(spots)}}
        us["fips"] = dict(sorted(fips.items()))
        write(os.path.join(OUT, "us.js"),
              "// The 50 states and D.C., a tile each, for bluebonnet-map.js. Generated by maps/build_tiles.py; do not edit by hand.\n"
              "// `fips` turns a Census state code into the postal code the tiles use.\n", us)

    places = {}
    for sr in reader("ne_10m_populated_places_simple").iterShapeRecords():
        if sr.record["adm0_a3"] == "USA":
            places.setdefault(sr.record["adm1name"], []).append((sr.record["pop_max"], " ".join(sr.record["name"].split()).replace("Ft. ", "Fort "), Point(sr.shape.points[0])))
    jobs = []
    for code, s in sorted(states.items()):
        if code == "DC" or (only and code not in only):
            continue
        cities, taken = [], set()
        for pop, name, pt in sorted(places.get(s["name"], []), key=lambda p: (-p[0], p[1])):
            home = next((i for i, g in s["geoms"].items() if g.contains(pt)), None)
            if home and home not in taken and len(cities) < 8:
                taken.add(home)
                cities.append([name, home, int(pop)])
        jobs.append((code, s["name"], s["geoms"], s["names"], cities))
    with Pool() as pool:
        for code, n, b, (sq, hx) in pool.imap(state_file, jobs):
            print(f"{code}: {n:3} counties, {b:3} borders; touching: squares {sq:.0%}, hexes {hx:.0%}")


if __name__ == "__main__":
    main()

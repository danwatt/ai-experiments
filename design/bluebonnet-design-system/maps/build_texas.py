#!/usr/bin/env python3
"""Build dist/<version>/maps/texas.js: the Texas base map for bluebonnet-map.js.

Sources (downloaded by fetch.py into raw/geo/):
- us-atlas@3.0.1 counties-10m.json: US Census cartographic boundaries (TopoJSON), counties and states.
- Natural Earth 10m roads (Interstates and U.S. highways), populated places, ocean, lakes and rivers,
  with the North America supplements for lakes and rivers (public domain).

Projection: Albers equal-area conic with standard parallels 27.5° and 35°, centered on 31°N 100°W,
scaled so the 254 counties fill 900 px across. The constants go into the file as `proj`, so
project(lon, lat) in bluebonnet-map.js and any build script can place points on the same map.

Writes an ES module whose default export is
  {name, viewBox, proj, outline, counties: {fips: {name, d, x, y}}, roads: {i, us},
   water: {gulf, lakes, rivers}, cities: [[name, x, y, pop, tier, side?]]}
gulf and lakes are filled with fill-rule evenodd (islands are holes); rivers are lines.
Cities are Texas places of 100,000 people or more and every labeled city; tier 1 stays labeled on phones, tier 2 is labeled
on wider screens, tier 3 is a dot (suburbs that would crowd the metro labels). side "w" puts the label left of the dot.
"""
import json, math, os
import shapefile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GEO = os.path.join(HERE, "raw", "geo")
VERSION = json.load(open(os.path.join(ROOT, "tokens.json")))["version"]
OUT = os.path.join(ROOT, "dist", VERSION, "maps", "texas.js")
W = 900
PARALLELS, ORIGIN = (27.5, 35.0), (-100.0, 31.0)

# Cities labeled by default. Tier 1 keeps its label on a phone.
TIER1 = {"Houston", "San Antonio", "Dallas", "Austin", "El Paso", "Lubbock", "Amarillo", "Corpus Christi"}
TIER2 = {"Fort Worth", "Midland", "Laredo", "Brownsville", "Abilene", "Waco", "Odessa", "Wichita Falls", "Tyler", "Beaumont", "San Angelo"}
WEST = {"Fort Worth", "Odessa", "Beaumont"}  # labeled left of the dot: clear of Dallas and Midland, and inside the map

topo = json.load(open(os.path.join(GEO, "counties-10m.json")))
sx, sy = topo["transform"]["scale"]
tx, ty = topo["transform"]["translate"]


def decode(arc):
    x = y = 0
    out = []
    for dx, dy in arc:
        x += dx; y += dy
        out.append((x * sx + tx, y * sy + ty))
    return out


ARCS = [decode(a) for a in topo["arcs"]]

lat1, lat2 = map(math.radians, PARALLELS)
lon0, lat0 = map(math.radians, ORIGIN)
n = (math.sin(lat1) + math.sin(lat2)) / 2
C = math.cos(lat1) ** 2 + 2 * n * math.sin(lat1)
rho0 = math.sqrt(C - 2 * n * math.sin(lat0)) / n


def albers(lon, lat):
    lon, lat = math.radians(lon), math.radians(lat)
    rho = math.sqrt(C - 2 * n * math.sin(lat)) / n
    th = n * (lon - lon0)
    return rho * math.sin(th), -(rho0 - rho * math.cos(th))


def ring(idx):
    pts = []
    for i in idx:
        a = ARCS[i] if i >= 0 else ARCS[~i][::-1]
        pts.extend(a if not pts else a[1:])
    return pts


def rings_of(g):
    polys = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
    return [ring(r) for poly in polys for r in poly]


def dp(pts, eps):
    """Douglas-Peucker on an open polyline."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1
        L = math.hypot(dx, dy) or 1e-9
        best, bi = 0, None
        for i in range(a + 1, b):
            d = abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L
            if d > best:
                best, bi = d, i
        if bi is not None and best > eps:
            keep[bi] = True; stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]


def inside(pt, rings):
    x, y = pt
    c = False
    for r in rings:
        for (x1, y1), (x2, y2) in zip(r, r[1:] + r[:1]):
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                c = not c
    return c


counties = [g for g in topo["objects"]["counties"]["geometries"] if g["id"].startswith("48")]
state = next(g for g in topo["objects"]["states"]["geometries"] if g["id"] == "48")
tx_lonlat = rings_of(state)
county_rings = {g["id"]: [[albers(*p) for p in r] for r in rings_of(g)] for g in counties}

xs = [p[0] for rs in county_rings.values() for r in rs for p in r]
ys = [p[1] for rs in county_rings.values() for r in rs for p in r]
x0, y0 = min(xs), min(ys)
k = W / (max(xs) - x0)
H = round((max(ys) - y0) * k)


def px(p):
    return ((p[0] - x0) * k, (p[1] - y0) * k)


def path(rings, eps=0.6, closed=True):
    parts = []
    for r in rings:
        pts = [px(p) for p in r]
        if closed:
            m = len(pts) // 2  # a closed ring breaks Douglas-Peucker: simplify the halves
            pts = dp(pts[:m + 1], eps)[:-1] + dp(pts[m:], eps)
            if len(pts) < 3:
                continue
        else:
            pts = dp(pts, eps)
            if len(pts) < 2:
                continue
        parts.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + ("Z" if closed else ""))
    return "".join(parts)


def centroid(rings):
    """Area-weighted centroid of the largest ring, in page pixels."""
    best = max(rings, key=lambda r: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))))
    pts = [px(p) for p in best]
    A = cx = cy = 0
    for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
        f = x1 * y2 - x2 * y1
        A += f; cx += (x1 + x2) * f; cy += (y1 + y2) * f
    return round(cx / (3 * A), 1), round(cy / (3 * A), 1)


out_counties = {}
for g in sorted(counties, key=lambda g: g["id"]):
    x, y = centroid(county_rings[g["id"]])
    out_counties[g["id"]] = {"name": g["properties"]["name"], "d": path(county_rings[g["id"]]), "x": x, "y": y}

outline = path([[albers(*p) for p in r] for r in tx_lonlat], eps=0.5)

# Roads: Natural Earth Interstates and U.S. highways, cut to the parts inside Texas.
lons = [p[0] for r in tx_lonlat for p in r]
lats = [p[1] for r in tx_lonlat for p in r]
bbox = (min(lons), min(lats), max(lons), max(lats))
roads = {"i": [], "us": []}
sf = shapefile.Reader(os.path.join(GEO, "ne_10m_roads", "ne_10m_roads.shp"), encoding="latin-1")
fields = [f[0] for f in sf.fields[1:]]
for sr in sf.iterShapeRecords():
    rec = dict(zip(fields, sr.record))
    if rec.get("sov_a3") != "USA":
        continue
    cls = "i" if rec.get("level") == "Interstate" else "us" if rec.get("level") == "Federal" else None
    if not cls:
        continue
    bx = sr.shape.bbox
    if bx[2] < bbox[0] or bx[0] > bbox[2] or bx[3] < bbox[1] or bx[1] > bbox[3]:
        continue
    pts = sr.shape.points
    parts = list(sr.shape.parts) + [len(pts)]
    for a, b in zip(parts, parts[1:]):
        run = []
        for p in pts[a:b]:
            if inside(p, tx_lonlat):
                run.append(albers(*p))
            else:
                if len(run) > 1:
                    roads[cls].append(run)
                run = []
        if len(run) > 1:
            roads[cls].append(run)
roads = {c: path(lines, eps=0.8, closed=False) for c, lines in roads.items()}

# Cities: Texas places with 100,000 people or more in Natural Earth's metro estimate, plus every labeled city.
RENAME = {"Ft.  Worth": "Fort Worth"}  # Natural Earth's spelling
EXTRA = []
cities = []
sf = shapefile.Reader(os.path.join(GEO, "ne_10m_populated_places_simple", "ne_10m_populated_places_simple.shp"), encoding="latin-1")
fields = [f[0] for f in sf.fields[1:]]
for rec in sf.iterRecords():
    r = dict(zip(fields, rec))
    if r["adm0name"] != "United States of America" or r["adm1name"] != "Texas":
        continue
    r["name"] = RENAME.get(r["name"], r["name"])
    if r["pop_max"] >= 100000 or r["name"] in TIER1 | TIER2:
        EXTRA.append((r["name"], r["longitude"], r["latitude"], r["pop_max"]))
for name, lon, lat, pop in EXTRA:
    x, y = px(albers(lon, lat))
    tier = 1 if name in TIER1 else 2 if name in TIER2 else 3
    cities.append([name, round(x, 1), round(y, 1), int(pop), tier] + (["w"] if name in WEST else []))
cities.sort(key=lambda c: -c[3])
missing = (TIER1 | TIER2) - {c[0] for c in cities}
assert not missing, f"labeled cities missing from Natural Earth: {missing}"

# ---------- Water ----------
# Gulf: Natural Earth's ocean polygon, projected and clipped to the map frame (islands stay as holes, so
# the path is drawn with fill-rule evenodd). Lakes and rivers: kept where they touch Texas, or run within
# NEAR px of its outline (the Red River, the Sabine and the Rio Grande are the border).
NEAR = 3.0
outline_px = [[px(albers(*p)) for p in r] for r in tx_lonlat]
SEGS = [(a, b) for r in outline_px for a, b in zip(r, r[1:] + r[:1])]
CELL = 20
GRID = {}
for a, b in SEGS:
    for gx in range(int(min(a[0], b[0]) // CELL) - 1, int(max(a[0], b[0]) // CELL) + 2):
        for gy in range(int(min(a[1], b[1]) // CELL) - 1, int(max(a[1], b[1]) // CELL) + 2):
            GRID.setdefault((gx, gy), []).append((a, b))


def near_outline(p):
    best = 1e9
    for (ax, ay), (bx, by) in GRID.get((int(p[0] // CELL), int(p[1] // CELL)), []):
        dx, dy = bx - ax, by - ay
        t = max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy or 1e-9)))
        best = min(best, math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy))
    return best <= NEAR


def in_texas(lonlat, p):
    return inside(lonlat, tx_lonlat) or near_outline(p)


def clip_rect(pts, x0_, y0_, x1_, y1_):
    """Sutherland-Hodgman: clip a closed ring to a rectangle."""
    def clip(pts, keep, cross):
        out = []
        for i, cur in enumerate(pts):
            prev = pts[i - 1]
            if keep(cur):
                if not keep(prev):
                    out.append(cross(prev, cur))
                out.append(cur)
            elif keep(prev):
                out.append(cross(prev, cur))
        return out

    def at_x(x):
        return lambda a, b: (x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]))

    def at_y(y):
        return lambda a, b: (a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y)

    for keep, cross in ((lambda p: p[0] >= x0_, at_x(x0_)), (lambda p: p[0] <= x1_, at_x(x1_)),
                        (lambda p: p[1] >= y0_, at_y(y0_)), (lambda p: p[1] <= y1_, at_y(y1_))):
        if not pts:
            break
        pts = clip(pts, keep, cross)
    return pts


def ring_area(r):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))) / 2


LONLAT_BOX = (bbox[0] - 3, bbox[1] - 3, bbox[2] + 3, bbox[3] + 3)
sf = shapefile.Reader(os.path.join(GEO, "ne_10m_ocean", "ne_10m_ocean.shp"))
ocean = sf.shape(0)
parts = list(ocean.parts) + [len(ocean.points)]
gulf_rings = []
for a, b in zip(parts, parts[1:]):
    ring_ll = ocean.points[a:b]
    lo = [p[0] for p in ring_ll]; la = [p[1] for p in ring_ll]
    if max(lo) < LONLAT_BOX[0] or min(lo) > LONLAT_BOX[2] or max(la) < LONLAT_BOX[1] or min(la) > LONLAT_BOX[3]:
        continue
    r = clip_rect([px(albers(*p)) for p in ring_ll], 0, 0, W, H)
    if len(r) >= 3 and ring_area(r) > 2:
        gulf_rings.append(r)


def ring_path(rings, eps):
    parts = []
    for pts in rings:
        m = len(pts) // 2
        pts = dp(pts[:m + 1], eps)[:-1] + dp(pts[m:], eps)
        if len(pts) >= 3:
            parts.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + "Z")
    return "".join(parts)


gulf = ring_path(gulf_rings, 0.6)

lakes = []
for name in ("ne_10m_lakes", "ne_10m_lakes_north_america"):
    sf = shapefile.Reader(os.path.join(GEO, name, name + ".shp"), encoding="latin-1")
    for shp in sf.iterShapes():
        if not shp.points:
            continue
        bx = shp.bbox
        if bx[2] < bbox[0] or bx[0] > bbox[2] or bx[3] < bbox[1] or bx[1] > bbox[3]:
            continue
        sp = list(shp.parts) + [len(shp.points)]
        rings_ll = [shp.points[a:b] for a, b in zip(sp, sp[1:])]
        if not any(in_texas(p, px(albers(*p))) for p in rings_ll[0]):
            continue
        rings_px = [[px(albers(*p)) for p in r] for r in rings_ll]
        if ring_area(rings_px[0]) >= 3:  # under ~3 px² a lake is a speck
            lakes.extend(rings_px)
lakes = ring_path(lakes, 0.4)

# Rivers: the main stems of Texas's river basins and their larger tributaries, perennial reaches only.
RIVERS = {"Rio Grande", "Pecos", "Red", "Canadian", "Brazos", "Colorado", "Sabine", "Trinity", "Neches", "Nueces",
          "Guadalupe", "San Antonio", "Angelina", "Sulphur", "Big Cypress Bayou", "Frio", "Llano", "Devils",
          "Navasota", "Lampasas", "Leon", "Wichita", "Clear Fk.  Brazos", "Salt Fork Brazos", "San Jacinto",
          "Lavaca", "W.  Fk.  Trinity", "Elm Fk.  Trinity", "Prairie Dog Town Fork Red", "Double Mountain Fork Brazos"}
river_lines = []
for name in ("ne_10m_rivers_lake_centerlines", "ne_10m_rivers_north_america"):
    sf = shapefile.Reader(os.path.join(GEO, name, name + ".shp"), encoding="latin-1")
    fields = [f[0] for f in sf.fields[1:]]
    for sr in sf.iterShapeRecords():
        rec = dict(zip(fields, sr.record))
        if rec.get("name") not in RIVERS or "Intermittent" in str(rec.get("featurecla")) or not sr.shape.points:
            continue
        bx = sr.shape.bbox
        if bx[2] < bbox[0] or bx[0] > bbox[2] or bx[3] < bbox[1] or bx[1] > bbox[3]:
            continue
        sp = list(sr.shape.parts) + [len(sr.shape.points)]
        for a, b in zip(sp, sp[1:]):
            run = []
            for p in sr.shape.points[a:b]:
                q = px(albers(*p))
                if in_texas(p, q):
                    run.append(q)
                else:
                    if len(run) > 1:
                        river_lines.append(run)
                    run = []
            if len(run) > 1:
                river_lines.append(run)
rivers = "".join("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in dp(r, 0.7)) for r in river_lines if len(r) > 1)

data = {
    "name": "Texas",
    "viewBox": f"0 0 {W} {H}",
    "proj": {"type": "albers", "parallels": list(PARALLELS), "origin": list(ORIGIN), "x0": x0, "y0": y0, "k": k},
    "outline": outline,
    "counties": out_counties,
    "roads": roads,
    "water": {"gulf": gulf, "lakes": lakes, "rivers": rivers},
    "cities": cities,
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w") as f:
    f.write("// Texas base map for bluebonnet-map.js. Generated by maps/build_texas.py; do not edit by hand.\n")
    f.write("// County and state outlines: US Census cartographic boundaries via us-atlas@3.0.1.\n")
    f.write("// Roads (Interstate, U.S. highway), cities, Gulf, lakes and rivers: Natural Earth 10m, public domain.\n")
    f.write("// Albers equal-area (parallels 27.5° and 35°, origin 31°N 100°W), page pixels; `proj` holds the constants.\n")
    f.write("export default " + json.dumps(data, separators=(",", ":")) + ";\n")
print(f"{os.path.relpath(OUT, ROOT)}: {len(out_counties)} counties, {len(cities)} cities, "
      f"{os.path.getsize(OUT) // 1024} KB, viewBox {W}x{H}")

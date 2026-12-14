#!/usr/bin/env python3
"""Build basemap.js: Texas county outlines, the state outline, major highways and cities as SVG paths.

Sources (downloaded by fetch.py into raw/geo/):
- us-atlas@3.0.1 counties-10m.json: US Census cartographic boundaries (TopoJSON), counties and states.
- Natural Earth 10m roads (Interstates and U.S. highways) and populated places (public domain).

Projection: Albers equal-area conic fitted to Texas, 900 px wide. Writes
window.BASEMAP = {viewBox, outline, counties: {fips: {name, d, x, y}}, roads: {i, us}, cities: [[name, x, y, pop]]}.
"""
import json, math, os
import shapefile

HERE = os.path.dirname(os.path.abspath(__file__))
GEO = os.path.join(HERE, "raw", "geo")
W = 900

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

lat1, lat2, lat0, lon0 = map(math.radians, (27.5, 35.0, 31.0, -100.0))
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
for g in counties:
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

# Cities: Texas places with 100,000 people or more in Natural Earth's metro estimate.
cities = []
sf = shapefile.Reader(os.path.join(GEO, "ne_10m_populated_places_simple", "ne_10m_populated_places_simple.shp"), encoding="latin-1")
fields = [f[0] for f in sf.fields[1:]]
for rec in sf.iterRecords():
    r = dict(zip(fields, rec))
    if r["adm0name"] != "United States of America" or r["adm1name"] != "Texas" or r["pop_max"] < 100000:
        continue
    x, y = px(albers(r["longitude"], r["latitude"]))
    cities.append([r["name"], round(x, 1), round(y, 1), int(r["pop_max"])])
cities.sort(key=lambda c: -c[3])

with open(os.path.join(HERE, "raw", "proj.json"), "w") as f:
    json.dump({"x0": x0, "y0": y0, "k": k}, f)  # build_data.py places stations with the same projection

data = {"viewBox": f"0 0 {W} {H}", "outline": outline, "counties": out_counties, "roads": roads, "cities": cities}
with open(os.path.join(HERE, "basemap.js"), "w") as f:
    f.write("// Generated by build_basemap.py. County and state outlines: US Census cartographic boundaries via us-atlas@3.0.1.\n")
    f.write("// Roads (Interstate, U.S. highway) and cities: Natural Earth 10m, public domain. Albers equal-area, px.\n")
    f.write("window.BASEMAP = " + json.dumps(data, separators=(",", ":")) + ";\n")
print(f"basemap.js: {len(out_counties)} counties, {len(cities)} cities, "
      f"{os.path.getsize(os.path.join(HERE, 'basemap.js')) // 1024} KB, viewBox {W}x{H}")

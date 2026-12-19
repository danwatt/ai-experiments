#!/usr/bin/env python3
"""Build dist/<version>/maps/tarrant.js: a Tarrant County base map for bluebonnet-map.js.

Areas are the school districts, clipped to the county line and keyed by their Census GEOID, which is
also the NCES district id (LEAID) that TEA and NCES data use. Sources (downloaded by fetch.py into raw/geo/):
- Census cartographic boundaries, 2023, 1:500,000: counties, Texas unified school districts, Texas places.
- Census TIGER/Line 2023 for Tarrant County (48439): roads, area water, linear water.

Projection: the same Albers equal-area as texas.js (parallels 27.5° and 35°, origin 31°N 100°W), scaled
so the county fills 900 px across. project(tarrant.proj, lon, lat) places points on it.

Writes an ES module whose default export is
  {name, viewBox, proj, outline, areas: {geoid: {name, d, x, y, share}}, roads: {i, us},
   water: {lakes, rivers}, cities: [[name, x, y, pop, tier, side?]]}
share is the part of the district inside the county (Northwest, Burleson, Azle, Godley and Aledo
reach well beyond it). roads.i is limited-access highways (Interstates, tollways, freeways, MTFCC S1100);
roads.us is the other U.S. and state highways and main arterials (S1200). Cities: tier 1 stays labeled
on phones, tier 2 on wider screens, tier 3 is a dot. pop is null: the map carries no population.
"""
import json, math, os
import shapefile
from shapely.geometry import shape, mapping, LineString, MultiLineString
from shapely.ops import linemerge, unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GEO = os.path.join(HERE, "raw", "geo")
VERSION = json.load(open(os.path.join(ROOT, "tokens.json")))["version"]
OUT = os.path.join(ROOT, "dist", VERSION, "maps", "tarrant.js")
W, PAD = 900, 12
PARALLELS, ORIGIN = (27.5, 35.0), (-100.0, 31.0)
COUNTY = "48439"

# City labels. Anchors are each city's city hall (public buildings); other places sit at a point inside them.
TIER1 = {"Fort Worth": (-97.3290, 32.7487), "Arlington": (-97.1081, 32.7357)}
TIER2 = {"Mansfield", "Grapevine", "Keller", "Southlake", "North Richland Hills", "Euless", "Bedford", "Hurst",
         "Haltom City", "Colleyville", "Benbrook", "Saginaw", "Azle", "Crowley", "Watauga", "White Settlement"}
WEST = {"Benbrook", "White Settlement", "Saginaw", "Grapevine"}  # labeled left of the dot: clear of the county line and of neighbors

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


def reader(name):
    return shapefile.Reader(os.path.join(GEO, name, name + ".shp"), encoding="latin-1")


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
            keep[bi] = True
            stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]


county = next(shape(sr.shape.__geo_interface__) for sr in reader("cb_2023_us_county_500k").iterShapeRecords()
              if sr.record["GEOID"] == COUNTY)
minx, miny, maxx, maxy = county.bounds
corners = [albers(x, y) for x in (minx, maxx) for y in (miny, maxy)]
# Fit the projected county (sampled along its edge, which curves) into W px, PAD px in.
edge = [albers(*p) for p in county.exterior.coords] if county.geom_type == "Polygon" else \
       [albers(*p) for g in county.geoms for p in g.exterior.coords]
x0 = min(p[0] for p in edge); x1 = max(p[0] for p in edge)
y0 = min(p[1] for p in edge); y1 = max(p[1] for p in edge)
k = (W - 2 * PAD) / (x1 - x0)
H = round((y1 - y0) * k + 2 * PAD)
x0 -= PAD / k; y0 -= PAD / k


def px(lon, lat):
    x, y = albers(lon, lat)
    return (x - x0) * k, (y - y0) * k


def rings(g):
    polys = [g] if g.geom_type == "Polygon" else list(getattr(g, "geoms", []))
    for p in polys:
        if p.geom_type != "Polygon":
            continue
        yield p.exterior.coords
        yield from (r.coords for r in p.interiors)


def area_path(g, eps=0.5, min_area=1.5):
    out = []
    for r in rings(g):
        pts = [px(*p) for p in r]
        a = abs(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))) / 2
        if a < min_area:
            continue
        m = len(pts) // 2
        pts = dp(pts[:m + 1], eps)[:-1] + dp(pts[m:], eps)
        if len(pts) >= 3:
            out.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + "Z")
    return "".join(out)


def lines(g):
    if g.is_empty:
        return []
    if g.geom_type == "LineString":
        return [g]
    if g.geom_type in ("MultiLineString", "GeometryCollection"):
        return [x for part in g.geoms for x in lines(part)]
    return []


def line_path(geoms, eps=0.6, min_len=0):
    out = []
    for g in geoms:
        merged = linemerge(lines(g)) if lines(g) else g
        for ln in lines(merged):
            pts = dp([px(*p) for p in ln.coords], eps)
            if len(pts) > 1 and sum(math.dist(a, b) for a, b in zip(pts, pts[1:])) >= min_len:
                out.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts))
    return "".join(out)


outline = area_path(county, eps=0.4, min_area=0)

# ---------- school districts ----------
areas = {}
for sr in reader("cb_2023_48_unsd_500k").iterShapeRecords():
    g = shape(sr.shape.__geo_interface__)
    if not g.intersects(county):
        continue
    part = g.intersection(county)
    if part.area < county.area * 0.0003:  # boundary slivers from the generalized outlines
        continue
    name = sr.record["NAME"].replace(" Independent School District", " ISD")
    c = part.representative_point()
    x, y = px(c.x, c.y)
    areas[sr.record["GEOID"]] = {"name": name, "d": area_path(part), "x": round(x, 1), "y": round(y, 1),
                                 "share": round(part.area / g.area, 3)}
areas = dict(sorted(areas.items(), key=lambda kv: kv[1]["name"]))

# ---------- roads ----------
road_geoms = {"i": [], "us": []}
for sr in reader("tl_2023_48439_roads").iterShapeRecords():
    cls = {"S1100": "i", "S1200": "us"}.get(sr.record["MTFCC"])
    if cls:
        road_geoms[cls].append(shape(sr.shape.__geo_interface__))
roads = {c: line_path([unary_union(gs).intersection(county)], eps=1.0, min_len=10) for c, gs in road_geoms.items()}

# ---------- water ----------
lakes = [shape(sr.shape.__geo_interface__) for sr in reader("tl_2023_48439_areawater").iterShapeRecords()
         if sr.record["AWATER"] > 300_000]
lakes = area_path(unary_union(lakes).intersection(county), eps=0.7, min_area=4)
rivers = [shape(sr.shape.__geo_interface__) for sr in reader("tl_2023_48439_linearwater").iterShapeRecords()
          if "Trinity" in (sr.record["FULLNAME"] or "")]
rivers = line_path([unary_union(rivers).intersection(county)], eps=0.6)

# ---------- cities ----------
cities = []
for sr in reader("cb_2023_48_place_500k").iterShapeRecords():
    g = shape(sr.shape.__geo_interface__)
    name = sr.record["NAME"]
    if sr.record["LSAD"] == "57" or not g.intersects(county):  # 57: census-designated place, not a city
        continue
    inside = g.intersection(county)
    if inside.area < 0.3 * g.area:
        continue
    lon, lat = TIER1.get(name) or (lambda p: (p.x, p.y))(inside.representative_point())
    x, y = px(lon, lat)
    tier = 1 if name in TIER1 else 2 if name in TIER2 else 3
    cities.append([name, round(x, 1), round(y, 1), None, tier] + (["w"] if name in WEST else []))
cities.sort(key=lambda c: (c[4], c[0]))
missing = (set(TIER1) | TIER2) - {c[0] for c in cities}
assert not missing, f"labeled cities missing: {missing}"

data = {
    "name": "Tarrant County",
    "viewBox": f"0 0 {W} {H}",
    "proj": {"type": "albers", "parallels": list(PARALLELS), "origin": list(ORIGIN), "x0": x0, "y0": y0, "k": k},
    "outline": outline,
    "areas": areas,
    "roads": roads,
    "water": {"lakes": lakes, "rivers": rivers},
    "cities": cities,
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w") as f:
    f.write("// Tarrant County base map for bluebonnet-map.js. Generated by maps/build_tarrant.py; do not edit by hand.\n")
    f.write("// County, school districts and cities: US Census cartographic boundaries 2023 (1:500,000).\n")
    f.write("// Roads, lakes and the Trinity: US Census TIGER/Line 2023, Tarrant County.\n")
    f.write("// Albers equal-area (parallels 27.5° and 35°, origin 31°N 100°W), page pixels; `proj` holds the constants.\n")
    f.write("export default " + json.dumps(data, separators=(",", ":")) + ";\n")
print(f"{os.path.relpath(OUT, ROOT)}: {len(areas)} school districts, {len(cities)} cities, "
      f"{os.path.getsize(OUT) // 1024} KB, viewBox {W}x{H}")

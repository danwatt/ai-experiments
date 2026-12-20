#!/usr/bin/env python3
"""Build dist/<version>/maps/dfw.js: a Dallas–Fort Worth metro base map for bluebonnet-map.js.

A rectangle from Fort Worth to east Dallas and from Mansfield to Lewisville Lake, cut from four counties.
Sources (downloaded by fetch.py into raw/geo/):
- Census cartographic boundaries, 2023, 1:500,000: counties and Texas places.
- Census TIGER/Line 2023 for Tarrant (48439), Dallas (48113), Denton (48121) and Collin (48085): roads, area water,
  linear water.
- OurAirports runways.csv (public domain, compiled from FAA data): the ends of each open runway.

Projection: the same Albers equal-area as texas.js (parallels 27.5° and 35°, origin 31°N 100°W), scaled so the
rectangle fills 900 px across. project(dfw.proj, lon, lat) places points on it.

Writes an ES module whose default export is
  {name, viewBox, proj, outline, counties: {fips: {name, d, x, y}}, roads: {i, us}, water: {lakes, rivers},
   cities: [[name, x, y, pop, tier, side?]], airports: [[ident, name, x, y, [[end, x, y, end, x, y], ...]]]}
outline is the frame. roads.i is limited-access highways (MTFCC S1100), roads.us other U.S. and state highways
and main arterials (S1200). Runways are listed by their two ends, low-numbered end first ("17C" then "35C").
"""
import csv, json, math, os
import shapefile
from shapely.geometry import shape, box
from shapely.ops import linemerge, unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GEO = os.path.join(HERE, "raw", "geo")
VERSION = json.load(open(os.path.join(ROOT, "tokens.json")))["version"]
OUT = os.path.join(ROOT, "dist", VERSION, "maps", "dfw.js")
W = 900
PARALLELS, ORIGIN = (27.5, 35.0), (-100.0, 31.0)
COUNTIES = {"48439": "Tarrant", "48113": "Dallas", "48121": "Denton", "48085": "Collin"}
BBOX = (-97.52, 32.55, -96.55, 33.13)  # west, south, east, north

# Labels. Anchors for the two big cities are their city halls; other places sit at a point inside them.
TIER1 = {"Dallas": (-96.7970, 32.7763), "Fort Worth": (-97.3290, 32.7487)}
TIER2 = {"Arlington", "Irving", "Grand Prairie", "Plano", "Garland", "Mesquite", "Carrollton", "Richardson",
         "Lewisville", "Grapevine", "Mansfield", "Keller", "Duncanville", "Coppell", "Euless", "North Richland Hills"}
WEST = {"Fort Worth", "Grapevine", "Keller"}
AIRPORTS = {
    "KDFW": "Dallas/Fort Worth International", "KDAL": "Dallas Love Field", "KAFW": "Fort Worth Alliance",
    "KFTW": "Fort Worth Meacham", "KADS": "Addison", "KGKY": "Arlington Municipal", "KRBD": "Dallas Executive",
    "KGPM": "Grand Prairie Municipal",
}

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


frame = box(*BBOX)
# The rectangle curves a little in Albers: fit its projected edge into W px.
edge = [albers(*p) for p in frame.segmentize(0.01).exterior.coords]
x0 = min(p[0] for p in edge); x1 = max(p[0] for p in edge)
y0 = min(p[1] for p in edge); y1 = max(p[1] for p in edge)
k = W / (x1 - x0)
H = round((y1 - y0) * k)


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


outline = area_path(frame.segmentize(0.01), eps=0.2, min_area=0)

# ---------- counties ----------
counties = {}
for sr in reader("cb_2023_us_county_500k").iterShapeRecords():
    if sr.record["GEOID"] in COUNTIES:
        part = shape(sr.shape.__geo_interface__).intersection(frame)
        c = part.representative_point()
        x, y = px(c.x, c.y)
        counties[sr.record["GEOID"]] = {"name": COUNTIES[sr.record["GEOID"]], "d": area_path(part, eps=0.4),
                                        "x": round(x, 1), "y": round(y, 1)}

# ---------- roads and water, from each county's TIGER/Line files ----------
road_geoms = {"i": [], "us": []}
lakes, rivers = [], []
for fips in COUNTIES:
    for sr in reader(f"tl_2023_{fips}_roads").iterShapeRecords():
        cls = {"S1100": "i", "S1200": "us"}.get(sr.record["MTFCC"])
        if cls:
            road_geoms[cls].append(shape(sr.shape.__geo_interface__))
    lakes += [shape(sr.shape.__geo_interface__) for sr in reader(f"tl_2023_{fips}_areawater").iterShapeRecords()
              if sr.record["AWATER"] > 300_000]
    rivers += [shape(sr.shape.__geo_interface__) for sr in reader(f"tl_2023_{fips}_linearwater").iterShapeRecords()
               if "Trinity" in (sr.record["FULLNAME"] or "")]
roads = {c: line_path([unary_union(gs).intersection(frame)], eps=1.0, min_len=8) for c, gs in road_geoms.items()}
lakes = area_path(unary_union(lakes).buffer(0).intersection(frame), eps=0.6, min_area=3)
rivers = line_path([unary_union(rivers).intersection(frame)], eps=0.6, min_len=4)

# ---------- cities ----------
cities = []
for sr in reader("cb_2023_48_place_500k").iterShapeRecords():
    name = sr.record["NAME"]
    if sr.record["LSAD"] == "57":  # census-designated place, not a city
        continue
    g = shape(sr.shape.__geo_interface__)
    if not g.intersects(frame):
        continue
    inside = g.intersection(frame)
    if inside.area < 0.5 * g.area:
        continue
    lon, lat = TIER1.get(name) or (lambda p: (p.x, p.y))(inside.representative_point())
    x, y = px(lon, lat)
    tier = 1 if name in TIER1 else 2 if name in TIER2 else 3
    cities.append([name, round(x, 1), round(y, 1), None, tier] + (["w"] if name in WEST else []))
cities.sort(key=lambda c: (c[4], c[0]))
missing = (set(TIER1) | TIER2) - {c[0] for c in cities}
assert not missing, f"labeled cities missing: {missing}"

# ---------- airports ----------
runways = {a: [] for a in AIRPORTS}
with open(os.path.join(GEO, "ourairports_runways.csv"), newline="", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        if r["airport_ident"] in runways and r["closed"] == "0" and r["le_latitude_deg"] and r["he_latitude_deg"]:
            a = px(float(r["le_longitude_deg"]), float(r["le_latitude_deg"]))
            b = px(float(r["he_longitude_deg"]), float(r["he_latitude_deg"]))
            runways[r["airport_ident"]].append([r["le_ident"], round(a[0], 1), round(a[1], 1),
                                                r["he_ident"], round(b[0], 1), round(b[1], 1)])
airports = []
for ident, name in AIRPORTS.items():
    rw = sorted(runways[ident])
    assert rw, f"no runways for {ident}"
    pts = [(e[1], e[2]) for e in rw] + [(e[4], e[5]) for e in rw]
    airports.append([ident, name, round(sum(p[0] for p in pts) / len(pts), 1), round(sum(p[1] for p in pts) / len(pts), 1), rw])

data = {
    "name": "Dallas–Fort Worth",
    "viewBox": f"0 0 {W} {H}",
    "proj": {"type": "albers", "parallels": list(PARALLELS), "origin": list(ORIGIN), "x0": x0, "y0": y0, "k": k},
    "outline": outline,
    "counties": counties,
    "roads": roads,
    "water": {"lakes": lakes, "rivers": rivers},
    "cities": cities,
    "airports": airports,
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w") as f:
    f.write("// Dallas–Fort Worth base map for bluebonnet-map.js. Generated by maps/build_dfw.py; do not edit by hand.\n")
    f.write("// Counties and cities: US Census cartographic boundaries 2023 (1:500,000).\n")
    f.write("// Roads, lakes and the Trinity: US Census TIGER/Line 2023, Tarrant, Dallas, Denton and Collin counties.\n")
    f.write("// Runways: OurAirports (public domain, from FAA data).\n")
    f.write("// Albers equal-area (parallels 27.5° and 35°, origin 31°N 100°W), page pixels; `proj` holds the constants.\n")
    f.write("export default " + json.dumps(data, separators=(",", ":")) + ";\n")
print(f"{os.path.relpath(OUT, ROOT)}: {len(cities)} cities, {sum(len(a[4]) for a in airports)} runways, "
      f"{os.path.getsize(OUT) // 1024} KB, viewBox {W}x{H}")

#!/usr/bin/env python3
"""Build dist/<version>/maps/us.js: the 50 states and D.C. on a true map, for bluebonnet-map.js.

Sources (downloaded by fetch.py): us-atlas@3.0.1 (Census cartographic boundaries) for the states; Natural Earth 10m
for Interstates, lakes and cities.

Projection: Albers equal-area, parallels 29.5° and 45.5°, origin 37.5°N 96°W, with the lower 48 filling 1000 px.
Alaska and Hawaii are insets at the lower left, each with its own Albers. Alaska is drawn at 35% of the scale of the
rest. `proj.insets` holds their constants and the longitudes and latitudes they cover, so project() places points there too.
Borders are simplified arc by arc, so neighbors still share one line.
"""
import json, math, os
import shapefile
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, shape
from shapely.ops import linemerge, polylabel, transform, unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GEO = os.path.join(HERE, "raw", "geo")
VERSION = json.load(open(os.path.join(ROOT, "tokens.json")))["version"]
OUT = os.path.join(ROOT, "dist", VERSION, "maps", "us.js")
W, EPS = 1000, 0.7

TIER1 = {"New York", "Los Angeles", "Chicago", "Houston", "Miami", "Seattle", "Denver", "Atlanta"}
TIER2 = {"Dallas", "San Francisco", "Phoenix", "Boston", "Washington", "Minneapolis", "St. Louis", "New Orleans",
         "Salt Lake City", "Kansas City", "Detroit", "Las Vegas", "Portland", "Charlotte", "Nashville",
         "Anchorage", "Honolulu"}
WEST = {"Kansas City", "Minneapolis"}  # named on the left of the dot, clear of St. Louis and Lake Superior
POSTAL = dict(zip("01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56".split(),
                  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split()))


class Albers:
    def __init__(self, parallels, origin):
        self.parallels, self.origin, self.x0, self.y0, self.k = parallels, origin, 0, 0, 1
        a, b = map(math.radians, parallels)
        self.n = (math.sin(a) + math.sin(b)) / 2
        self.c = math.cos(a) ** 2 + 2 * self.n * math.sin(a)
        self.r0 = math.sqrt(self.c - 2 * self.n * math.sin(math.radians(origin[1]))) / self.n

    def __call__(self, lon, lat):
        if lon > 0:  # the Aleutians past the date line
            lon -= 360
        r = math.sqrt(self.c - 2 * self.n * math.sin(math.radians(lat))) / self.n
        t = self.n * math.radians(lon - self.origin[0])
        return (r * math.sin(t) - self.x0) * self.k, (-(self.r0 - r * math.cos(t)) - self.y0) * self.k

    def fit(self, pts, width=None, k=None, left=0, top=0):
        """Scale to a width, or to k, with the shapes' top left corner at left, top."""
        self.x0 = self.y0 = 0; self.k = 1
        xy = [self(*p) for p in pts]
        x, y = min(p[0] for p in xy), min(p[1] for p in xy)
        self.k = k or width / (max(p[0] for p in xy) - x)
        self.x0, self.y0 = x - left / self.k, y - top / self.k
        return (max(p[1] for p in xy) - y) * self.k

    def json(self):
        return {"type": "albers", "parallels": list(self.parallels), "origin": list(self.origin), "x0": self.x0, "y0": self.y0, "k": self.k}


topo = json.load(open(os.path.join(GEO, "counties-10m.json")))
(sx, sy), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]


def decode(arc):
    x = y = 0
    out = []
    for dx, dy in arc:
        x += dx; y += dy
        out.append((x * sx + tx, y * sy + ty))
    return out


ARCS = [decode(a) for a in topo["arcs"]]
states = {POSTAL[g["id"]]: g for g in topo["objects"]["states"]["geometries"] if g["id"] in POSTAL}
polys_of = lambda g: g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
points = lambda codes: [p for c in codes for poly in polys_of(states[c]) for i in poly[0] for p in ARCS[i if i >= 0 else ~i]]

main = Albers((29.5, 45.5), (-96.0, 37.5))
H = main.fit(points([c for c in states if c not in ("AK", "HI")]), width=W)
alaska, hawaii = Albers((55.0, 65.0), (-154.0, 50.0)), Albers((19.0, 22.0), (-157.5, 20.5))
islands = [p for p in points(["HI"]) if p[0] > -160.6]  # the main islands
hak = alaska.fit(points(["AK"]), k=main.k * 0.35, left=0, top=0)
alaska.y0 -= (H - hak + 14) / alaska.k
hhi = hawaii.fit(islands, k=main.k * 0.9, left=232, top=0)
hawaii.y0 -= (H - hhi + 8) / hawaii.k
H = round(H + 16)
proj_of = lambda code: {"AK": alaska, "HI": hawaii}.get(code, main)


def simple(i, proj, cache={}):
    key = (i, id(proj))
    if key not in cache:
        pts = [proj(*p) for p in ARCS[i]]
        closed = pts[0] == pts[-1] and len(pts) > 3
        if closed:  # a ring of one arc: simplify the halves so it doesn't collapse
            m = len(pts) // 2
            cache[key] = list(LineString(pts[:m + 1]).simplify(EPS).coords)[:-1] + list(LineString(pts[m:]).simplify(EPS).coords)
        else:
            cache[key] = list(LineString(pts).simplify(EPS).coords)
    return cache[key]


def ring(idx, proj):
    pts = []
    for i in idx:
        a = simple(i if i >= 0 else ~i, proj)
        a = a if i >= 0 else a[::-1]
        pts.extend(a if not pts else a[1:])
    return pts


def path(rings, close="Z"):
    return "".join("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in (r[:-1] if close else r)) + close for r in rings)


areas, edge = {}, {}  # edge: arc → the one state that uses it, or None
for code, g in sorted(states.items()):
    proj, keep = proj_of(code), []
    for poly in polys_of(g):
        rings = [ring(r, proj) for r in poly]
        if len(rings[0]) < 4:
            continue
        keep.append((Polygon(rings[0]).buffer(0).area, rings, [~i if i < 0 else i for r in poly for i in r]))
    top = max(k[0] for k in keep)
    if code == "HI":  # leave out the small islands far to the northwest
        keep = [k for k in keep if min(p[0] for p in k[1][0]) > 225]
    keep = [k for k in keep if k[0] >= 0.8 or k[0] == top]  # specks
    for i in (i for k in keep for i in k[2]):
        edge[i] = None if i in edge else code
    big = Polygon(max(keep, key=lambda k: k[0])[1][0]).buffer(0)
    big = max(big.geoms, key=lambda p: p.area) if isinstance(big, MultiPolygon) else big
    at = polylabel(big, 0.3)
    areas[code] = {"name": g["properties"]["name"], "d": path([r for _, rs, _ in keep for r in rs]), "x": round(at.x, 1), "y": round(at.y, 1),
                   "w": round(2 * big.exterior.distance(at) * 1.15, 1)}

land = unary_union([shape({"type": "MultiPolygon", "coordinates": [[ [p for k, i in enumerate(r) for p in ((ARCS[i] if i >= 0 else ARCS[~i][::-1])[1 if k else 0:])] for r in poly] for poly in polys_of(g)]}).buffer(0)
                    for c, g in states.items() if c not in ("AK", "HI")]).simplify(0.01)
# The outline is the border arcs only one state uses.
outline = path([simple(i, proj_of(c)) for i, c in sorted(edge.items()) if c], "")


def reader(name):
    return shapefile.Reader(os.path.join(GEO, name, name + ".shp"), encoding="utf-8", encodingErrors="replace")


lines = []
for sr in reader("ne_10m_roads").iterShapeRecords():
    if sr.record["sov_a3"] == "USA" and sr.record["level"] == "Interstate":
        g = shape(sr.shape.__geo_interface__).intersection(land)
        for part in getattr(g, "geoms", [g]):
            if part.geom_type == "LineString" and part.length:
                lines.append(LineString([main(*p) for p in part.coords]))
lines = linemerge(unary_union([LineString([(round(x, 1), round(y, 1)) for x, y in l.coords]) for l in lines]))
lines = [list(l.simplify(0.9).coords) for l in lines.geoms if l.length > 2]
roads = {"i": path(lines, ""), "us": ""}

lakes, near = [], land.buffer(0.3)
for name in ("ne_10m_lakes", "ne_10m_lakes_north_america"):
    for sr in reader(name).iterShapeRecords():
        b = sr.shape.bbox if sr.shape.points else None
        if not b or b[2] < -125 or b[0] > -66 or b[3] < 24 or b[1] > 50:
            continue
        g = shape(sr.shape.__geo_interface__).buffer(0)
        if not g.intersects(near):
            continue
        g = transform(lambda x, y: tuple(zip(*[main(a, b) for a, b in zip(x, y)])), g).simplify(EPS)
        lakes += [p for p in getattr(g, "geoms", [g]) if not p.is_empty and p.area > 25]
lakes = unary_union(lakes)
lakes = path([list(r.coords) for p in getattr(lakes, "geoms", [lakes]) for r in [p.exterior, *p.interiors]])

cities, taken = [], set()
for r in sorted(reader("ne_10m_populated_places_simple").iterRecords(), key=lambda r: -r["pop_max"]):
    name = " ".join(r["name"].split()).replace("Washington, D.C.", "Washington").replace("Ft. ", "Fort ")
    if r["adm0_a3"] != "USA" or name in taken or not (r["pop_max"] >= 1_000_000 or name in TIER1 | TIER2):
        continue
    taken.add(name)
    lon, lat = r["longitude"], r["latitude"]
    x, y = (alaska if lat > 50 else hawaii if lon < -130 else main)(lon, lat)
    tier = 1 if name in TIER1 else 2 if name in TIER2 else 3
    cities.append([name, round(x, 1), round(y, 1), int(r["pop_max"]), tier] + (["w"] if name in WEST else []))
missing = (TIER1 | TIER2) - taken
assert not missing, missing

proj = main.json()
proj["insets"] = [{"bounds": [-190, 50, -129, 72], **alaska.json()}, {"bounds": [-161, 18, -154, 23], **hawaii.json()}]
data = {"name": "United States", "viewBox": f"0 0 {W} {H}", "proj": proj, "outline": outline, "areas": areas, "roads": roads, "water": {"lakes": lakes}, "cities": cities}
with open(OUT, "w") as f:
    f.write("// United States base map for bluebonnet-map.js. Generated by maps/build_us.py; do not edit by hand.\n"
            "// States: US Census cartographic boundaries via us-atlas@3.0.1. Interstates, lakes and cities: Natural Earth.\n"
            "// Albers equal-area (parallels 29.5° and 45.5°, origin 37.5°N 96°W); Alaska, at 35% scale, and Hawaii are insets.\n")
    f.write("export default " + json.dumps(data, separators=(",", ":")) + ";\n")
print(f"us.js: {len(areas)} states, {len(lines)} Interstate lines, {len(cities)} cities, {os.path.getsize(OUT) // 1024} KB, viewBox {W}x{H}")

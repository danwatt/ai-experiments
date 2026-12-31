"""Build data.js from the files fetch_sources.py puts in .sources/, plus trace.json (the hand-traced pipeline route)."""
import base64, csv, heapq, io, json, math, struct, zipfile
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
import shapely
from PIL import Image
from shapely.geometry import LineString, MultiLineString, MultiPolygon, Polygon, box, shape

HERE = Path(__file__).resolve().parent
SRC = HERE / ".sources"
FIPS = {"Bent": "08011", "Crowley": "08025", "Kiowa": "08061", "Otero": "08089", "Prowers": "08099", "Pueblo": "08101"}
COUNTY = {v: k for k, v in FIPS.items()}
load = lambda name: json.loads((SRC / name).read_text())


# ---------- Figures 1 and 2: river, states, counties, lakes, districts, pipeline ----------

def miles(line):
    return sum(math.hypot((a[0] - b[0]) * math.cos(math.radians((a[1] + b[1]) / 2)) * 69.17, (a[1] - b[1]) * 69) for a, b in zip(line, line[1:]))


def main_stem():
    """The river file is thousands of short pieces with side channels: take the shortest path from its west end to its east end."""
    key = lambda p: (round(p[0], 5), round(p[1], 5))
    graph = defaultdict(list)
    for f in load("river.json"):
        g = f["geometry"]
        for l in g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]:
            a, b, w = key(l[0]), key(l[-1]), miles(l)
            graph[a].append((b, w, l))
            graph[b].append((a, w, l[::-1]))
    start, end = min(graph), max(graph)
    dist, prev, heap = {start: 0}, {}, [(0, start)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w, l in graph[u]:
            if d + w < dist.get(v, 1e9):
                dist[v], prev[v] = d + w, (u, l)
                heapq.heappush(heap, (d + w, v))
    pieces, u = [], end
    while u != start:
        u, l = prev[u]
        pieces.append(l)
    print(f"river: {dist[end]:.0f} miles")
    return LineString([tuple(p[:2]) for l in reversed(pieces) for p in l])


def trace_route():
    """Pixels on Reclamation's map to longitude and latitude, by least squares on 7 towns (the map is Mercator)."""
    t, towns = json.loads((HERE / "trace.json").read_text()), load("towns.json")
    px = np.array(list(t["towns"].values()), float)
    lat, lon = np.array([towns[n] for n in t["towns"]]).T
    merc = np.degrees(np.arcsinh(np.tan(np.radians(lat))))
    one = np.ones(len(px))
    sx, ox = np.linalg.lstsq(np.c_[px[:, 0], one], lon, rcond=None)[0]
    sy, oy = np.linalg.lstsq(np.c_[px[:, 1], one], merc, rcond=None)[0]
    ll = lambda l: [[round(float(x * sx + ox), 4), round(math.degrees(math.atan(math.sinh(math.radians(y * sy + oy)))), 4)] for x, y in l]
    route = {"trunk": ll(t["trunk"]), "spurs": {k: [ll(l) for l in v] for k, v in t["spurs"].items()}, "del": [ll(l) for l in t["delivery"]]}
    print(f"route: trunk {miles(route['trunk']):.0f} miles")
    return route


def map_data():
    river = main_stem()
    pts = lambda g, tol, n: [[round(x, n), round(y, n)] for x, y in g.simplify(tol).coords]
    near = river.intersection(box(-105.1, 37.5, -102.2, 39))
    if near.geom_type != "LineString":
        near = max(near.geoms, key=lambda g: g.length)

    def rings(g, tol, n, least):
        g = g.simplify(tol)
        return [[[round(x, n), round(y, n)] for x, y in p.exterior.coords]
                for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon" and p.area > least]

    def layer(name, prop, tol, n):
        return {f["properties"][prop]: rings(shape(f["geometry"]), tol, n, max(tol * tol * 20, 1e-6)) for f in load(name)}

    counties = layer("counties.json", "BASENAME", 0.003, 3)
    serve = shapely.union_all([shapely.make_valid(Polygon(r)).buffer(0.004, join_style="mitre") for c in counties.values() for r in c]).buffer(-0.004, join_style="mitre")
    serve = max(getattr(serve, "geoms", [serve]), key=lambda p: p.area)

    state = {"08": "CO", "20": "KS", "40": "OK", "05": "AR"}
    cds = lambda name: {f"{state[f['properties']['STATE']]}-{int(f['properties']['CD119'])}": shape(f["geometry"]).buffer(0) for f in load(name)}
    fine, far = cds("districts-fine.json"), cds("districts-far.json")
    simple = LineString(pts(river, 0.012, 3))
    first = {}
    for i in range(4001):
        p = simple.interpolate(i / 4000, normalized=True)
        for k, g in far.items():
            if k not in first and g.contains(p):
                first[k] = i
    along = sorted((k for k in far if simple.intersects(far[k])), key=lambda k: first.get(k, 9999))
    print("districts along the river:", *along)
    window = box(-105.2, 37.6, -102.0, 38.9)
    return {
        "river": pts(river, 0.012, 3), "near": pts(near, 0.0015, 4),
        "states": layer("states.json", "STUSAB", 0.015, 3), "counties": counties, "lakes": layer("lakes.json", "NAME", 0.002, 4),
        "avc": trace_route(),
        "cd": {k: rings(far[k], 0.012, 3, 1e-3) for k in along},
        "cdn": {k: rings(fine[k].intersection(window), 0.002, 4, 1e-3) for k in ("CO-3", "CO-4")},
        "serve": [[[round(x, 4), round(y, 4)] for x, y in serve.exterior.coords[:-1]]],
    }


def single_lines(lines, gap, tol, n):
    """Divided highways and shared routes come as several lines side by side: keep the longest, drop what runs within `gap` of it."""
    merged = shapely.line_merge(shapely.union_all(lines))
    kept = []
    for l in sorted(shapely.get_parts(merged), key=lambda l: -l.length):
        if kept:
            l = l.difference(shapely.union_all(kept).buffer(gap))
        kept += [p for p in shapely.get_parts(l) if p.geom_type == "LineString" and p.length > 3 * gap]
    return [[[round(x, n), round(y, n)] for x, y in l.simplify(tol).coords] for l in shapely.get_parts(shapely.line_merge(MultiLineString(kept)))]


def road_data():
    """Interstates for Figure 1, cut to the 4 river states; interstates and U.S. highways for Figure 2."""
    states = shapely.union_all([shapely.make_valid(shape(f["geometry"])) for f in load("states.json") if f["properties"]["STUSAB"] in ("CO", "KS", "OK", "AR")])
    far = [LineString(p) for r, parts in shapefile(SRC / "roads-world.zip")
           if r["level"] == "Interstate" and r["sov_a3"] == "USA" for p in parts if len(p) > 1]
    near = {"i": [], "us": []}
    for f in load("roads-near.json"):
        name = f["properties"]["NAME"]
        if "Bus" not in name:
            near["i" if name.startswith("I-") else "us"].append(shape(f["geometry"]).intersection(box(-105.05, 37.7, -102.2, 38.7)))
    out = {"far": single_lines([l.intersection(states) for l in far if l.intersects(states)], 0.02, 0.012, 3)}
    out |= {k: single_lines(v, 0.0007, 0.0004, 4) for k, v in near.items()}
    print("roads, lines and points:", {k: (len(v), sum(map(len, v))) for k, v in out.items()})
    return out


# ---------- Land cover: Figure 2 shading and Table 2 ----------

GROUPS = ["Grassland", "Shrub, forest, bare", "Wheat, sorghum, fallow", "Other crops", "Developed", "Water, wetland"]
# Image color to group number (1 to 6). Anything else inside the counties is another crop.
COLORS = {0xE9FFBE: 1, 0xC7D79E: 2, 0x95CE93: 2, 0xCCBFA3: 2, 0xA87000: 3, 0xBFBF7A: 3, 0xFF9E0F: 3, 0x73004C: 3, 0x9C9C9C: 5, 0x80B3B3: 6, 0x4D70A3: 6, 0xD4E3FC: 6}
CODES = {"176": 0, "152": 1, "141": 1, "142": 1, "143": 1, "131": 1, "24": 2, "23": 2, "4": 2, "29": 2, "61": 2,
         "121": 4, "122": 4, "123": 4, "124": 4, "111": 5, "190": 5, "195": 5, "112": 5}


def land_data():
    a = np.array(Image.open(SRC / "land-cover.png").convert("RGB")).astype(int)
    h, w, _ = a.shape
    x = np.linspace(-105.06, -102.03, w, endpoint=False) + 3.03 / w / 2
    y = 38.71 - (np.arange(h) + 0.5) * 1.01 / h
    inside = shapely.contains_xy(shapely.union_all([shape(f["geometry"]) for f in load("counties.json")]), *np.meshgrid(x, y))
    color = (a[..., 0] << 16) | (a[..., 1] << 8) | a[..., 2]
    g = np.full(color.shape, 4, np.uint8)
    for c, v in COLORS.items():
        g[color == c] = v
    g[~inside] = 0
    # Shrink by 3: each output pixel takes the most common group in its 3 x 3 block.
    h, w = h // 3 * 3, w // 3 * 3
    b = g[:h, :w].reshape(h // 3, 3, w // 3, 3).transpose(0, 2, 1, 3).reshape(h // 3, w // 3, 9)
    small = np.stack([(b == v).sum(-1) for v in range(7)], -1).argmax(-1).astype(np.uint8)
    png = io.BytesIO()
    Image.fromarray(small * 40).save(png, "PNG", optimize=True)

    acres = {}
    for county, text in load("land-cover.json").items():
        acres[county] = [0.0] * 6
        for line in text.splitlines()[1:]:
            p = [q.strip().strip('"') for q in line.split(",")]
            if len(p) > 2 and p[0].isdigit():
                acres[county][CODES.get(p[0], 3)] += float(p[-1])
    acres["All 6 counties"] = [sum(c) for c in zip(*acres.values())]
    print("\nTable 2, share of acres:", " | ".join(GROUPS))
    for c, v in acres.items():
        print(f"  {c:15}", *(f"{100 * q / sum(v):5.1f}%" for q in v))
    return base64.b64encode(png.getvalue()).decode()


# ---------- Presidential vote: Figure 2 shading and Table 3 ----------

def polygons(g):
    return MultiPolygon([p for q in shapely.get_parts(shapely.make_valid(g)) for p in shapely.get_parts(q) if p.geom_type == "Polygon"])


def packed(coords, scale, dx=0, dy=0):
    """Whole-number steps from point to point, which keeps data.js small."""
    out, prev, last = [], (0, 0), None
    for a, b in coords:
        q = (round(a * scale) + dx, round(b * scale) + dy)
        if q != last:
            out += [q[0] - prev[0], q[1] - prev[1]]
            prev = last = q
    return out


def vote_data():
    votes = lambda p: [int(p[n] or 0) for n in ("votes_dem", "votes_rep", "votes_total")]
    v16 = defaultdict(lambda: [0, 0, 0])
    with open(SRC / "precincts-2016.csv", encoding="utf8", errors="replace") as f:
        for r in csv.DictReader(f):
            if r["county"].title() in FIPS and "resid" in r["office"].lower():
                v, k = int((r["votes"] or "0").replace(",", "")), v16[FIPS[r["county"].title()], r["precinct"][-3:]]
                k[2] += v
                k[0] += v * ("clinton" in r["candidate"].lower())
                k[1] += v * ("trump" in r["candidate"].lower())
    v20 = {(f["properties"]["GEOID"][:5], f["properties"]["GEOID"][6:].zfill(3)): votes(f["properties"]) for f in load("precincts-2020.json")}
    p24 = load("precincts-2024.json")
    window = box(-105.0, 37.78, -102.28, 38.64)

    def shapes(features, value):
        full = [polygons(shape(f["geometry"])) for f in features]
        out = []
        for f, g in zip(features, shapely.coverage_simplify(full, 0.0007)):
            g = polygons(g).intersection(window)
            r = [packed(q.coords[:-1], 1e4, 1050000, -370000) for p in getattr(g, "geoms", [g])
                 if p.geom_type == "Polygon" and not p.is_empty for q in (p.exterior, *p.interiors)]
            k = (f["properties"]["GEOID"][:5], f["properties"]["GEOID"][-3:])
            if r:
                out.append([COUNTY[k[0]], k[1].lstrip("0"), value(f, k), r])
        return out

    totals = {y: defaultdict(lambda: [0, 0, 0]) for y in (2016, 2020, 2024)}
    rows = [(2016, k[0], v) for k, v in v16.items()] + [(2020, k[0], v) for k, v in v20.items()]
    rows += [(2024, f["properties"]["GEOID"][:5], votes(f["properties"])) for f in p24]
    for y, c, v in rows:
        for t in (totals[y][COUNTY[c]], totals[y]["All 6 counties"]):
            t[:] = [a + b for a, b in zip(t, v)]
    print("\nTable 3, votes for the Democrat, the Republican, and everyone:")
    for y, t in totals.items():
        print(f"  {y}", {c: v for c, v in sorted(t.items())})
    return [shapes(load("precinct-lines-2020.json"), lambda f, k: [v16[k], v20[k]]), shapes(p24, lambda f, k: [votes(f["properties"])])]


# ---------- Figure 3: the House override vote by district ----------

STATES = dict(zip("01 02 04 05 06 08 09 10 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56".split(),
                  "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split()))
VOTE_DAY = "2026-01-08"


def shapefile(path):
    """Minimal polygon shapefile reader: (attributes, rings) per record."""
    z = zipfile.ZipFile(path)
    name = next(n for n in z.namelist() if n.endswith(".shp"))[:-4]
    shp, dbf = z.read(name + ".shp"), z.read(name + ".dbf")
    count, head, size = struct.unpack("<IHH", dbf[4:12])
    fields, o = [], 32
    while dbf[o] != 13:
        fields.append((dbf[o:o + 11].split(b"\0")[0].decode(), dbf[o + 16]))
        o += 32
    o = 100
    for i in range(count):
        p, rec = head + i * size + 1, {}
        for f, n in fields:
            rec[f] = dbf[p:p + n].decode("utf8", "replace").strip()
            p += n
        length = struct.unpack(">i", shp[o + 4:o + 8])[0] * 2
        b = shp[o + 8:o + 8 + length]
        o += 8 + length
        parts, points = struct.unpack("<ii", b[36:44])
        starts = [*struct.unpack(f"<{parts}i", b[44:44 + 4 * parts]), points]
        c = struct.unpack(f"<{2 * points}d", b[44 + 4 * parts:44 + 4 * parts + 16 * points])
        yield rec, [[(c[2 * j], c[2 * j + 1]) for j in range(s, e)] for s, e in zip(starts, starts[1:])]


def albers(p1, p2, lon0, lat0):
    r = math.radians
    n = (math.sin(r(p1)) + math.sin(r(p2))) / 2
    c = math.cos(r(p1)) ** 2 + 2 * n * math.sin(r(p1))
    r0 = math.sqrt(c - 2 * n * math.sin(r(lat0))) / n

    def f(x, y):
        if lon0 < -140 and x > 0:
            x -= 360
        q, t = math.sqrt(c - 2 * n * math.sin(r(y))) / n, n * r(x - lon0)
        return q * math.sin(t), r0 - q * math.cos(t)
    return f


def placed(proj, x0, y0, scale):
    return lambda x, y: (lambda q: (x0 + q[0] * scale, y0 - q[1] * scale))(proj(x, y))


LOWER_48 = placed(albers(29.5, 45.5, -96, 37.5), 487, 330, 1290)
INSETS = {"02": placed(albers(55, 65, -154, 60), 118, 560, 1290 * 0.3), "15": placed(albers(8, 18, -157, 20.5), 300, 608, 1290 * 0.9)}


def override_data():
    seat = {}
    for name in ("historical", "current"):
        for p in load(f"legislators-{name}.json"):
            for t in p["terms"]:
                if t["type"] == "rep" and t["start"] <= VOTE_DAY <= t["end"]:
                    seat[p["id"]["bioguide"]] = (t["state"], t["district"], p["name"].get("official_full") or f"{p['name']['first']} {p['name']['last']}")
    cast = {}
    for v in ET.parse(SRC / "roll-call.xml").getroot().iter("recorded-vote"):
        l = v.find("legislator")
        st, d, who = seat[l.get("name-id")]
        assert st == l.get("state") and (st, d) not in cast, (st, d)
        cast[st, d] = (who, l.get("party"), v.findtext("vote"))

    def outline(rings, proj):
        rings = [r for r in rings if len(r) > 3]
        clockwise = lambda r: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:])) < 0
        solid, holes = ([shapely.make_valid(Polygon([proj(*c) for c in r])) for r in rings if clockwise(r) == want] for want in (True, False))
        g = shapely.union_all(solid)
        return polygons(g.difference(shapely.union_all(holes)) if holes else g)

    def rings(g):
        parts = sorted(g.geoms, key=lambda p: -p.area)
        parts = [p for i, p in enumerate(parts) if i == 0 or p.area > 1.2]
        out = (packed(q.coords[:-1], 10) for p in parts for q in (p.exterior, *(h for h in p.interiors if Polygon(h).area > 0.02)))
        return [r for r in out if len(r) >= 6]

    keep = [(r, g) for r, g in shapefile(SRC / "districts-us.zip") if r["STATEFP"] in STATES and r["CD119FP"] not in ("ZZ", "98")]
    full = [outline(g, INSETS.get(r["STATEFP"], LOWER_48)) for r, g in keep]
    simple = [polygons(polygons(g).intersection(box(4, -50, 960, 760))) for g in shapely.coverage_simplify(full, 0.6)]
    side = {("R", "Yea"): 0, ("R", "Nay"): 1, ("D", "Yea"): 2, ("D", "Nay"): 3}  # 4: did not vote or voted present, 5: vacant
    out, by_state = [], defaultdict(list)
    for (r, _), g in zip(keep, simple):
        st, d = STATES[r["STATEFP"]], int(r["CD119FP"])
        by_state[st].append(g)
        who, party, vote = cast.pop((st, d), ("", "", ""))
        code = side.get((party, vote), 4) if who else 5
        out.append([f"{st}-{d or 'AL'}", f"{who} ({party})" if who else "", code, vote if code == 4 else "", rings(g)])
    assert not cast, f"votes without a district: {cast}"
    n = Counter(o[2] for o in out)
    print(f"\nOverride vote: R yes {n[0]}, R no {n[1]}, D yes {n[2]}, D no {n[3]}, not voting or present {n[4]}, vacant {n[5]}")
    return [out, [rings(polygons(shapely.union_all(g).buffer(0.05).buffer(-0.05))) for g in by_state.values()]]


# ---------- Figure 4: other federally funded water projects ----------

# Key, latitude, longitude, millions of dollars from the 2025 law (0: not from that law). Coordinates are from OpenStreetMap;
# canals are marked at the stretch being repaired, or near the middle where the announcement does not say.
PROJECTS = [
    ("dmc", 37.50, -121.28, 235), ("fkc", 36.00, -119.10, 200), ("slc", 36.50, -120.40, 50), ("shasta", 40.718, -122.419, 40), ("tcc", 40.15, -122.20, 15),
    ("endaws", 47.505, -100.472, 100), ("garrison", 47.62, -101.26, 8), ("utah", 40.029, -111.713, 100), ("wyo", 42.10, -104.45, 100),
    ("idaho", 46.38, -116.976, 30), ("sd", 44.734, -103.675, 11),
    ("mt", 48.109, -105.197, 0), ("nm", 34.405, -103.205, 0), ("ok", 35.0, -97.65, 0),
]
WEST_CITIES = [("Seattle", 47.606, -122.332), ("Portland", 45.515, -122.678), ("San Francisco", 37.775, -122.419), ("Los Angeles", 34.052, -118.244), ("Las Vegas", 36.170, -115.140),
               ("Phoenix", 33.448, -112.074), ("Salt Lake City", 40.761, -111.891), ("Boise", 43.615, -116.202), ("Billings", 45.783, -108.501), ("Denver", 39.739, -104.990),
               ("Albuquerque", 35.084, -106.650), ("Fargo", 46.877, -96.790), ("Omaha", 41.257, -95.935), ("Oklahoma City", 35.468, -97.516), ("Dallas", 32.777, -96.797)]


def project_data(trunk):
    """In the same map units as Figure 3, whose state lines this map reuses."""
    west = box(-125, 30, -91, 49.5)
    lines = [LineString(p) for r, parts in shapefile(SRC / "roads-world.zip")
             if r["level"] == "Interstate" and r["sov_a3"] == "USA" for p in parts if len(p) > 1]
    roads = single_lines([l.intersection(west) for l in lines if l.intersects(west)], 0.05, 0.03, 3)
    at = lambda la, lo: [round(v, 1) for v in LOWER_48(lo, la)]
    print("projects from the 2025 law:", sum(p[3] > 0 for p in PROJECTS), "totaling", sum(p[3] for p in PROJECTS), "million; roads:", len(roads))
    return {"roads": [packed([LOWER_48(*c) for c in l], 10) for l in roads], "at": {k: [*at(la, lo), m] for k, la, lo, m in PROJECTS},
            "cities": [[n, *at(la, lo)] for n, la, lo in WEST_CITIES], "trunk": packed([LOWER_48(*c) for c in trunk], 10)}


data = {"map": map_data(), "roads": road_data(), "land": land_data(), "votes": vote_data(), "override": override_data()}
data["projects"] = project_data(data["map"]["avc"]["trunk"])
pack = lambda v: json.dumps(v, separators=(",", ":"), ensure_ascii=False)
(HERE / "data.js").write_text("// Written by build_data.py. See README.md.\nconst AVC={\n" + ",\n".join(f"{k}:{pack(v)}" for k, v in data.items()) + "\n};\n")
print(f"\nwrote data.js, {(HERE / 'data.js').stat().st_size:,} bytes")

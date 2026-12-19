"""Course + OpenStreetMap corridor -> the data the page draws.

For each course:
  * markers every mile (or km), by distance along the line, stretched so the
    line measures exactly the certified distance;
  * which OSM way each 5 m of course runs on (streets to close vs trail);
  * at-grade crossings: drivable roads the course cuts across;
  * a drive-out check for every parking lot: with the course's streets and
    crossings removed from the road graph, can a car still reach a freeway or
    the edge of the corridor?
Plus parks along the course, rail stations, restrooms, cafes and water.
"""
import collections, math, sys

from shapely import prepare
from shapely.geometry import LineString, MultiLineString, Point, Polygon
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree

from .geo import UNIT_M, Proj, angdiff, bearing, simplify
from .routes import guess_distance
from .walk import WalkGraph

CAR = {"motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link", "secondary",
       "secondary_link", "tertiary", "tertiary_link", "unclassified", "residential", "living_street", "service", "road"}
FREEWAY = {"motorway", "motorway_link"}
FOOT = {"footway", "path", "cycleway", "pedestrian", "steps", "track", "bridleway"}
STEP = 5.0  # metres between course samples
MATCH_M = 16.0  # how far a course point may sit from the OSM way it's on
PRIVATE = {"private", "no", "permit", "residents", "employees", "delivery", "military", "agricultural"}


def log(*a):
    print(*a, file=sys.stderr)


def r5(v):
    return round(v, 5)


def elevated(tags):
    return tags.get("bridge", "no") != "no" or tags.get("tunnel", "no") != "no" or tags.get("layer", "0") not in ("0", "")


def road_label(tags):
    if tags.get("name"):
        return tags["name"]
    if tags.get("ref"):
        return tags["ref"]
    h = tags.get("highway", "")
    if h in FOOT:
        return "Unnamed trail" if h in ("path", "cycleway", "track") else "Unnamed walkway"
    return "Unnamed " + ("driveway" if h == "service" else "road")


def kind_of(h):
    if h in FOOT:
        return "trail"
    if h == "service":
        return "service"
    return "road" if h in CAR else "other"


class Course:
    def __init__(self, cfg, coords, proj):
        self.cfg = cfg
        self.proj = proj
        self.xy = [proj.xy(*c) for c in coords]
        self.line = LineString(self.xy)
        prepare(self.line)
        self.length = self.line.length
        self.official = cfg["official_m"]
        self.scale = self.official / self.length

    def unit_at(self, d_map, unit_m):
        return d_map * self.scale / unit_m

    def d_for(self, u, unit_m):
        return u * unit_m / self.scale

    def samples(self):
        n = int(self.length // STEP)
        out = []
        for i in range(n + 1):
            d = min(i * STEP, self.length)
            p = self.line.interpolate(d)
            a = self.line.interpolate(max(0, d - 6))
            b = self.line.interpolate(min(self.length, d + 6))
            out.append((d, (p.x, p.y), bearing((a.x, a.y), (b.x, b.y))))
        return out

    def slice(self, d0, d1):
        pts = [self.line.interpolate(d0)]
        acc = 0.0
        for a, b in zip(self.xy, self.xy[1:]):
            if d0 < acc < d1:
                pts.append(Point(a))
            acc += math.dist(a, b)
        pts.append(self.line.interpolate(d1))
        return [(p.x, p.y) for p in pts]


def analyze(cfg, courses_in, osm):
    """courses_in: list of (course_cfg, Track). Returns the page data dict."""
    units = cfg["units"]
    U = UNIT_M[units]
    proj = Proj.around([c for _, t in courses_in for c in t.coords])
    geom_xy = lambda g: [proj.xy(p["lon"], p["lat"]) for p in g]

    def area_polygon(el):
        if el["type"] == "way":
            g = geom_xy(el.get("geometry", []))
            if len(g) >= 4 and g[0] == g[-1]:
                p = Polygon(g)
                return p if p.is_valid else p.buffer(0)
            return None
        if el["type"] == "relation":
            outer = [LineString(geom_xy(m["geometry"])) for m in el.get("members", []) if m.get("role") == "outer" and len(m.get("geometry") or []) > 1]
            inner = [LineString(geom_xy(m["geometry"])) for m in el.get("members", []) if m.get("role") == "inner" and len(m.get("geometry") or []) > 1]
            if not outer:
                return None
            o = unary_union(list(polygonize(unary_union(outer))))
            if inner:
                o = o.difference(unary_union(list(polygonize(unary_union(inner)))))
            return None if o.is_empty else o
        return None

    def feature_point(el, poly):
        if el["type"] == "node":
            return Point(proj.xy(el["lon"], el["lat"]))
        if poly is not None:
            return poly.representative_point()
        g = geom_xy(el.get("geometry", []))
        return LineString(g).interpolate(0.5, normalized=True) if len(g) > 1 else (Point(g[0]) if g else None)

    def ll_list(xys, tol=0):
        pts = simplify(list(xys), tol) if tol else list(xys)
        return [[r5(a), r5(b)] for a, b in (proj.ll(x, y) for x, y in pts)]

    def ll_pt(p):
        lon, lat = proj.ll(p.x, p.y)
        return [r5(lon), r5(lat)]

    # ---- courses ----
    courses = []
    for c_cfg, track in courses_in:
        length = sum(math.dist(a, b) for a, b in zip([proj.xy(*c) for c in track.coords], [proj.xy(*c) for c in track.coords][1:]))
        if c_cfg["distance_m"]:
            official, nice = c_cfg["distance_m"], None
        else:
            official, nice = guess_distance(c_cfg.get("long") or track.name, length)
            if abs(official - length) / official > 0.15:  # the name was misleading
                official, nice = guess_distance("", length)
        c_cfg["official_m"] = official
        c_cfg.setdefault("long", nice or f"{official / U:.1f} {units} course")
        c_cfg.setdefault("label", (nice or f"{official / U:.1f} {units}").replace("half marathon", "Half").replace("marathon", "Marathon"))
        c_cfg.setdefault("key", "".join(ch for ch in c_cfg["label"].lower() if ch.isalnum()) or f"c{len(courses)}")
        courses.append(Course(c_cfg, track.coords, proj))
        log(f"{c_cfg['key']}: {track.name!r}, drawn {length:.0f} m, official {official:.0f} m ({(official / length - 1) * 100:+.2f}%)")

    all_lines = MultiLineString([c.line for c in courses])
    prepare(all_lines)
    corridor_m = cfg["corridor_m"]
    corridor = unary_union([c.line.buffer(corridor_m, quad_segs=8) for c in courses])
    if corridor.geom_type == "MultiPolygon":
        corridor = max(corridor.geoms, key=lambda g: g.area)
    primary = courses[0]
    start_pt = Point(primary.xy[0])

    # ---- OSM highways ----
    els = osm["elements"]
    ways = [e for e in els if e["type"] == "way" and e.get("tags", {}).get("highway") in CAR | FOOT and len(e.get("geometry", [])) > 1]
    seg_geoms, seg_meta = [], []
    for w in ways:
        g = geom_xy(w["geometry"])
        for i in range(len(g) - 1):
            if g[i] != g[i + 1]:
                seg_geoms.append(LineString([g[i], g[i + 1]]))
                seg_meta.append((w, bearing(g[i], g[i + 1])))
    seg_tree = STRtree(seg_geoms)
    log(f"{len(ways)} highway ways, {len(seg_geoms)} segments")

    # Car graph; nodes keyed by coordinates (Overpass "out geom" carries no node ids).
    nodes_xy, edges, freeway_nodes = {}, [], set()
    for w in ways:
        h = w["tags"]["highway"]
        if h not in CAR:
            continue
        g = geom_xy(w["geometry"])
        ids = [(round(p["lon"], 7), round(p["lat"], 7)) for p in w["geometry"]]
        for nid, p in zip(ids, g):
            nodes_xy[nid] = p
            if h in FREEWAY:
                freeway_nodes.add(nid)
        for i in range(len(g) - 1):
            if g[i] != g[i + 1]:
                edges.append((ids[i], ids[i + 1], w, LineString([g[i], g[i + 1]])))
    edge_tree = STRtree([e[3] for e in edges])
    node_ids = list(nodes_xy)
    node_tree = STRtree([Point(nodes_xy[n]) for n in node_ids])
    edge_nodes = {n for n, p in nodes_xy.items() if all_lines.distance(Point(p)) > corridor_m - 60}
    exits = freeway_nodes | edge_nodes

    named_roads = [(LineString(geom_xy(w["geometry"])), w["tags"]["name"]) for w in ways
                   if w["tags"].get("name") and w["tags"]["highway"] in CAR - FREEWAY - {"service"}]
    named_tree = STRtree([g for g, _ in named_roads]) if named_roads else None

    # ---- parking ----
    parking = []
    for el in els:
        t = el.get("tags", {})
        if t.get("amenity") != "parking" or t.get("parking") in ("street_side", "lane", "on_kerb", "half_on_kerb"):
            continue
        poly = area_polygon(el)
        pt = feature_point(el, poly)
        if pt is None or not corridor.contains(pt):
            continue
        parking.append({"el": el, "tags": t, "poly": poly, "pt": pt, "official": None})
    entrances = [Point(proj.xy(e["lon"], e["lat"])) for e in els if e["type"] == "node" and e.get("tags", {}).get("amenity") == "parking_entrance"]
    # Race parking from the config: the OSM lot it sits in (or next to), else a point of its own.
    for rp in cfg["parking"]:
        lat, lon = rp["at"]
        p = Point(proj.xy(lon, lat))
        best = min(parking, key=lambda l: (l["poly"] or l["pt"]).distance(p), default=None)
        if best and (best["poly"] or best["pt"]).distance(p) < 60 and best["official"] is None:
            best["official"] = rp
        else:
            parking.append({"el": {"type": "node", "id": 0}, "tags": {}, "poly": None, "pt": p, "official": rp})

    # ---- walking ----
    walkg = WalkGraph(ways, geom_xy)
    speed = cfg["walk_m_per_min"]
    max_start_m = cfg["walk_max_to_start"] * speed if cfg["walk_max_to_start"] else math.inf
    max_course_m = cfg["walk_max_to_course"] * speed
    log(f"walk graph: {len(walkg.xy)} nodes; keeping lots and parks within {cfg['walk_max_to_course']:g} min of the course"
        + (f" (lots also within {cfg['walk_max_to_start']:g} min of the start)" if cfg["walk_max_to_start"] else "") + f", at {speed:.0f} m/min")

    parks_raw = []
    for el in els:
        t = el.get("tags", {})
        if t.get("leisure") not in ("park", "garden", "nature_reserve", "dog_park"):
            continue
        poly = area_polygon(el)
        if poly is None or poly.is_empty or poly.distance(all_lines) > max_course_m:
            continue  # can't be within the walk limit if it's that far as the crow flies
        parks_raw.append({"tags": t, "poly": poly})

    def origins(geom):
        """Walk nodes a person leaving this lot or park could start from, with the metres to reach them."""
        return walkg.near(geom, 20) or walkg.nearest(geom, 200)

    for lot in parking:
        lot["orig"] = origins(lot["poly"] if lot["poly"] is not None else lot["pt"])
    for pk in parks_raw:
        pk["orig"] = origins(pk["poly"])

    out = {"courses": [], "parking": [], "parks": [], "stations": [], "amenities": [], "waypoints": []}
    lot_status_all = []

    for c in courses:
        key = c.cfg["key"]
        samples = c.samples()

        # 1. The way under each sample: nearest one running the same direction.
        labels = []
        for d, p, br in samples:
            P = Point(p)
            best = None
            for j in seg_tree.query(P, predicate="dwithin", distance=MATCH_M):
                w, sb = seg_meta[j]
                if angdiff(br, sb) > 35:
                    continue
                dist = seg_geoms[j].distance(P)
                score = dist - (1.5 if w["tags"]["highway"] in CAR - {"service"} else 0)
                if best is None or score < best[0]:
                    best = (score, w)
            labels.append(best[1] if best else None)

        def lab_key(w):
            if w is None:
                return ("Unmatched", "other", None)
            return (road_label(w["tags"]), kind_of(w["tags"]["highway"]), w["tags"]["highway"])

        keys = [lab_key(w) for w in labels]
        sm = [collections.Counter(keys[max(0, i - 5): i + 6]).most_common(1)[0][0] for i in range(len(keys))]
        runs = []
        for i, k in enumerate(sm):
            if runs and runs[-1]["k"] == k:
                runs[-1]["i1"] = i
            else:
                runs.append({"k": k, "i0": i, "i1": i})
        merged = []
        for r in runs:
            if merged and ((r["i1"] - r["i0"]) * STEP < 40 or merged[-1]["k"] == r["k"]):
                merged[-1]["i1"] = r["i1"]
            else:
                merged.append(dict(r))
        segments = []
        for n, r in enumerate(merged):
            d0 = samples[r["i0"]][0]
            d1 = samples[min(r["i1"] + 1, len(samples) - 1)][0] if n < len(merged) - 1 else c.length
            name, kind, hw = r["k"]
            segments.append({"name": name, "kind": kind, "highway": hw,
                             "from": round(c.unit_at(d0, U), 2), "to": round(c.unit_at(d1, U), 2),
                             "coords": ll_list(c.slice(d0, d1), 2)})

        closed = collections.OrderedDict()
        for s in segments:
            if s["kind"] in ("road", "service") and not s["name"].startswith("Unnamed driveway"):
                e = closed.setdefault(s["name"], {"name": s["name"], "highway": s["highway"], "passes": []})
                e["passes"].append([s["from"], s["to"]])
        trails = collections.Counter()
        for s in segments:
            if s["kind"] == "trail" and not s["name"].startswith("Unnamed"):
                trails[s["name"]] += s["to"] - s["from"]

        # 2. Crossings and the edges the race blocks.
        matched_ids = {w["id"] for w in labels if w is not None}
        route_buf = c.line.buffer(MATCH_M * 0.6)
        prepare(route_buf)
        blocked, raw_cross = set(), []
        for j in edge_tree.query(c.line, predicate="dwithin", distance=1):
            a, b, w, seg = edges[j]
            t = w["tags"]
            if w["id"] in matched_ids and seg.difference(route_buf).length < 0.3 * seg.length + 2:
                blocked.add((a, b))
                continue
            if elevated(t) or t["highway"] in FREEWAY:
                continue
            ix = seg.intersection(c.line)
            if ix.is_empty:
                continue
            ip = ix if ix.geom_type == "Point" else ix.representative_point()
            dalong = c.line.project(ip)
            cw = labels[min(int(dalong // STEP), len(labels) - 1)]
            if cw is not None and elevated(cw["tags"]):
                continue  # the course is on a bridge or in a tunnel here
            blocked.add((a, b))
            raw_cross.append({"name": road_label(t), "highway": t["highway"], "service": t.get("service"), "d": dalong, "p": ip})
        crossings = []
        for x in sorted(raw_cross, key=lambda r: r["d"]):
            driveway = x["highway"] == "service" and (x["service"] in ("parking_aisle", "drive-through", "driveway") or x["name"].startswith("Unnamed"))
            if crossings and crossings[-1]["name"] == x["name"] and abs(crossings[-1]["_d"] - x["d"]) < 80:
                continue
            crossings.append({"name": x["name"], "kind": "driveway" if driveway else "street", "highway": x["highway"],
                              "at": round(c.unit_at(x["d"], U), 2), "ll": ll_pt(x["p"]), "_d": x["d"]})
        for x in crossings:
            del x["_d"]

        # 3. Drive-out check (union-find over the open edges).
        parent = {}

        def find(n):
            parent.setdefault(n, n)
            while parent[n] != n:
                parent[n] = parent[parent[n]]
                n = parent[n]
            return n

        for a, b, w, seg in edges:
            ra, rb = find(a), find(b)
            if (a, b) not in blocked and ra != rb:
                parent[ra] = rb
        free_roots = {find(n) for n in exits}
        lot_status = []
        for lot in parking:
            poly, probe = lot["poly"], lot["pt"]
            if poly is not None:
                ins = [e for e in entrances if poly.buffer(5).contains(e)]
                if ins:
                    probe = ins[0]
            best = None
            for j in node_tree.query(probe, predicate="dwithin", distance=250):
                n = node_ids[j]
                if n in freeway_nodes:
                    continue
                dd = Point(nodes_xy[n]).distance(poly if poly is not None and probe is lot["pt"] else probe)
                if best is None or dd < best[0]:
                    best = (dd, n)
            lot_status.append(("free" if find(best[1]) in free_roots else "locked") if best else "unknown")
        lot_status_all.append(lot_status)

        # Shortest walks: one search out from the whole course, one from the start.
        dist_c, pred_c = walkg.dijkstra(walkg.near(c.line, 12) or walkg.nearest(c.line, 200), limit=max_course_m + 1)
        start_p = Point(c.xy[0])
        dist_s, _ = walkg.dijkstra(walkg.near(start_p, 40) or walkg.nearest(start_p, 300))  # no limit: parks far out still get a time

        def walk_for(orig, check_start=True):
            cm, cn = walkg.best_from(orig, dist_c)
            sm, _ = walkg.best_from(orig, dist_s)
            if cm > max_course_m or (check_start and sm > max_start_m):
                return None
            pts = walkg.path(cn, pred_c)
            onto = c.line.interpolate(c.line.project(Point(pts[-1])))
            pts.append((onto.x, onto.y))
            at = round(c.unit_at(c.line.project(onto), U), 2)
            path = ll_list(pts, 2) if sum(math.dist(a, b) for a, b in zip(pts, pts[1:])) > 15 else None
            # last: where to send someone navigating here (the feature's end of the walk)
            return [round(cm / speed, 1), round(sm / speed, 1) if sm < math.inf else None, at, path, ll_pt(Point(pts[0]))]

        walk_lots = {i: w for i, lot in enumerate(parking) if (w := walk_for(lot["orig"]))}
        # Parks only need to be near some point on the course; spectators get there however they like.
        walk_parks = {i: w for i, pk in enumerate(parks_raw) if (w := walk_for(pk["orig"], check_start=False))}

        markers = []
        for u in range(1, int(c.official / U + 1e-6) + 1):
            if abs(u * U - c.official) < 0.05 * U:
                continue  # a marker right at the finish
            markers.append({"at": u, "ll": ll_pt(c.line.interpolate(c.d_for(u, U)))})
        out["courses"].append({
            "key": key, "label": c.cfg["label"], "long": c.cfg["long"], "track": c.cfg.get("track_name"),
            "start_time": c.cfg.get("start"), "date": c.cfg.get("date"), "time_limit": c.cfg.get("time_limit_min"),
            "official_m": round(c.official, 1), "drawn_m": round(c.length, 1),
            "line": ll_list(c.xy, 1.5), "markers": markers,
            "start": ll_pt(Point(c.xy[0])), "finish": ll_pt(Point(c.xy[-1])),
            "loop": math.dist(c.xy[0], c.xy[-1]) < 150,
            "segments": segments, "closed": list(closed.values()), "crossings": crossings,
            "trails": [[n, round(v, 2)] for n, v in trails.most_common(4)],
            "lot_status": lot_status, "walk_lots": walk_lots, "walk_parks": walk_parks,
        })
        log(f"{key}: {len(segments)} stretches, {len(closed)} streets, {sum(1 for x in crossings if x['kind'] == 'street')} street crossings, "
            f"{sum(1 for s in lot_status if s == 'locked')}/{len(lot_status)} lots boxed in; "
            f"{len(walk_lots)} lots and {len(walk_parks)} parks within the walk limits")

    # ---- parking out: only lots within the walk limits for at least one course ----
    keep_lots = sorted({i for cc in out["courses"] for i in cc["walk_lots"]})
    new_lot = {old: new for new, old in enumerate(keep_lots)}
    for cc in out["courses"]:
        cc["lot_status"] = [cc["lot_status"][i] for i in keep_lots]
        cc["walk_lots"] = {str(new_lot[i]): w for i, w in cc["walk_lots"].items()}
    for lot in (parking[i] for i in keep_lots):
        t, poly, pt, rp = lot["tags"], lot["poly"], lot["pt"], lot["official"]
        near = None
        if named_tree is not None:
            j = named_tree.nearest(pt)
            if named_roads[j][0].distance(pt) < 250:
                near = named_roads[j][1]
        geom = None
        if poly is not None:
            ps = list(poly.geoms) if poly.geom_type == "MultiPolygon" else [poly]
            geom = [[ll_list(p.exterior.coords, 1)] for p in ps]
        acc = t.get("access")
        out["parking"].append({
            "name": (rp or {}).get("name") or t.get("name"), "note": (rp or {}).get("note"), "official": bool(rp),
            "type": t.get("parking"), "access": "official" if rp else ("private" if acc in PRIVATE else "customers" if acc in ("customers", "destination") else "public"),
            "fee": t.get("fee"), "capacity": t.get("capacity"), "near": near,
            "area_m2": round(poly.area) if poly is not None else None, "ll": ll_pt(pt), "poly": geom,
            "to_start_m": round(pt.distance(start_pt)),
            # navigation target: a mapped car entrance if there is one, else the lot itself
            "go": ll_pt(next((e for e in entrances if poly.buffer(5).contains(e)), pt)) if poly is not None else ll_pt(pt),
        })

    # ---- parks: only those within the walk limits for at least one course ----
    keep_parks = sorted({i for cc in out["courses"] for i in cc["walk_parks"]})
    new_park = {old: new for new, old in enumerate(keep_parks)}
    for cc in out["courses"]:
        cc["walk_parks"] = {str(new_park[i]): w for i, w in cc["walk_parks"].items()}
    for pk in (parks_raw[i] for i in keep_parks):
        t, poly = pk["tags"], pk["poly"]
        along = {}
        zone = poly.buffer(60)
        prepare(zone)
        for c, cc in zip(courses, out["courses"]):
            if poly.distance(c.line) > 60:
                continue
            spans, cur = [], None
            for i in range(int(c.length // 25) + 1):
                d = i * 25.0
                if zone.contains(c.line.interpolate(d)):
                    cur = [d, d] if cur is None else [cur[0], d]
                elif cur is not None:
                    spans.append(cur)
                    cur = None
            if cur is not None:
                spans.append(cur)
            spans = [[round(c.unit_at(a, U), 1), round(c.unit_at(b, U), 1)] for a, b in spans if b - a >= 25]
            if spans:
                along[cc["key"]] = spans
        ps = list(poly.geoms) if poly.geom_type == "MultiPolygon" else [poly]
        out["parks"].append({"name": t.get("name"), "leisure": t["leisure"], "acres": round(poly.area / 4046.86, 1),
                             "to_course_m": round(poly.distance(all_lines)), "ll": ll_pt(poly.representative_point()),
                             "poly": [[ll_list(p.exterior.coords, 2)] for p in ps], "along": along})

    # ---- stations, amenities ----
    seen = set()
    for el in els:
        t = el.get("tags", {})
        poly = area_polygon(el) if el["type"] != "node" else None
        is_station = (t.get("railway") in ("station", "halt") or t.get("public_transport") == "station") and t.get("name")
        if is_station and t.get("network") not in cfg["transit_exclude"] and t.get("name") not in cfg["transit_exclude"] \
                and "disused" not in " ".join(t) and t.get("station") != "funicular" and t["name"] not in seen:
            p = feature_point(el, poly)
            if p is None or not corridor.contains(p):
                continue
            seen.add(t["name"])
            out["stations"].append({"name": t["name"], "network": t.get("network"), "kind": t.get("station") or t.get("railway"),
                                    "ll": ll_pt(p), "to_start_m": round(p.distance(start_pt)), "to_course_m": round(p.distance(all_lines))})
        if t.get("amenity") in ("toilets", "cafe", "drinking_water"):
            p = feature_point(el, poly)
            if p is None or p.distance(all_lines) > 400:
                continue
            out["amenities"].append({"kind": t["amenity"], "name": t.get("name"), "ll": ll_pt(p), "hours": t.get("opening_hours"),
                                     "to_course_m": round(p.distance(all_lines))})

    for c_cfg, track in courses_in:
        for name, lon, lat in track.points:
            item = {"name": name, "ll": [r5(lon), r5(lat)]}
            if item not in out["waypoints"]:
                out["waypoints"].append(item)

    out["corridor"] = [ll_list(corridor.exterior.coords, 8)]
    out["corridor_m"] = corridor_m
    out["osm_timestamp"] = osm.get("osm3s", {}).get("timestamp_osm_base")
    return out

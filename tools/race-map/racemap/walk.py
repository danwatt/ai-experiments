"""Walking network from OSM ways, and shortest walks to the course and the start."""
import heapq, math

from shapely.geometry import Point
from shapely.strtree import STRtree

# Ways a spectator can walk. Big roads count (they usually have sidewalks, and OSM often
# doesn't map those separately); freeways and anything tagged foot=no don't.
WALK = {"footway", "path", "pedestrian", "steps", "cycleway", "track", "bridleway", "living_street", "residential",
        "service", "unclassified", "tertiary", "tertiary_link", "secondary", "secondary_link", "primary",
        "primary_link", "trunk", "road", "corridor"}
NO_FOOT = {"no", "private", "use_sidepath"}


class WalkGraph:
    def __init__(self, ways, geom_xy):
        self.xy, self.adj = {}, {}
        for w in ways:
            t = w["tags"]
            if t.get("highway") not in WALK or t.get("foot") in NO_FOOT or (t.get("access") in ("no", "private") and t.get("foot") not in ("yes", "designated", "permissive")):
                continue
            if t.get("highway") == "trunk" and t.get("sidewalk") in (None, "no", "none"):
                continue
            g = geom_xy(w["geometry"])
            ids = [(round(p["lon"], 7), round(p["lat"], 7)) for p in w["geometry"]]
            for i, (nid, p) in enumerate(zip(ids, g)):
                self.xy[nid] = p
                if i:
                    d = math.dist(g[i - 1], p)
                    self.adj.setdefault(ids[i - 1], []).append((nid, d))
                    self.adj.setdefault(nid, []).append((ids[i - 1], d))
        self.ids = list(self.xy)
        self.tree = STRtree([Point(self.xy[n]) for n in self.ids])

    def near(self, geom, radius):
        """{node: metres from geom} for walk nodes within radius of geom."""
        return {self.ids[j]: Point(self.xy[self.ids[j]]).distance(geom) for j in self.tree.query(geom, predicate="dwithin", distance=radius)}

    def nearest(self, geom, radius):
        cand = self.near(geom, radius)
        if not cand:
            return {}
        n = min(cand, key=cand.get)
        return {n: cand[n]}

    def dijkstra(self, sources, limit=None):
        """sources: {node: starting cost}. Returns (dist, pred). Stops past `limit` metres."""
        dist, pred, pq = {}, {}, []
        for n, c in sources.items():
            if c < dist.get(n, math.inf):
                dist[n] = c
                heapq.heappush(pq, (c, n))
        while pq:
            d, n = heapq.heappop(pq)
            if d > dist.get(n, math.inf):
                continue
            if limit is not None and d > limit:
                break
            for m, w in self.adj.get(n, ()):
                nd = d + w
                if nd < dist.get(m, math.inf):
                    dist[m] = nd
                    pred[m] = n
                    heapq.heappush(pq, (nd, m))
        return dist, pred

    def best_from(self, origins, dist):
        """origins: {node: cost to reach it from the feature}. Returns (total metres, node) or (inf, None)."""
        best = (math.inf, None)
        for n, c in origins.items():
            t = c + dist.get(n, math.inf)
            if t < best[0]:
                best = (t, n)
        return best

    def path(self, node, pred):
        out = [self.xy[node]]
        while node in pred:
            node = pred[node]
            out.append(self.xy[node])
        return out

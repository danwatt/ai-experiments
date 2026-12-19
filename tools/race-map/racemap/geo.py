"""Small geometry helpers: a local metric projection, simplification, polylines."""
import math

MILE = 1609.344
UNIT_M = {"mi": MILE, "km": 1000.0}


class Proj:
    """Equirectangular projection around a centre point; accurate to ~0.1% over a city."""

    def __init__(self, lon0, lat0):
        self.lon0, self.lat0 = lon0, lat0
        self.kx = 111320.0 * math.cos(math.radians(lat0))
        self.ky = 110574.0

    @classmethod
    def around(cls, coords):
        xs = [c[0] for c in coords]
        ys = [c[1] for c in coords]
        return cls((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)

    def xy(self, lon, lat):
        return ((lon - self.lon0) * self.kx, (lat - self.lat0) * self.ky)

    def ll(self, x, y):
        return (x / self.kx + self.lon0, y / self.ky + self.lat0)


def haversine(a, b):
    lon1, lat1, lon2, lat2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371008.8 * math.asin(math.sqrt(h))


def seg_closest(p, a, b):
    ax, ay = a
    dx, dy = b[0] - ax, b[1] - ay
    L = dx * dx + dy * dy
    t = 0.0 if L == 0 else max(0.0, min(1.0, ((p[0] - ax) * dx + (p[1] - ay) * dy) / L))
    return (ax + t * dx, ay + t * dy), t


def simplify(pts, tol):
    """Douglas-Peucker on (x, y) tuples."""
    if len(pts) < 3:
        return list(pts)
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        best, idx = 0.0, None
        for i in range(a + 1, b):
            d = math.dist(pts[i], seg_closest(pts[i], pts[a], pts[b])[0])
            if d > best:
                best, idx = d, i
        if idx is not None and best > tol:
            keep[idx] = True
            stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(pts, keep) if k]


def bearing(a, b):
    """Undirected bearing in degrees, 0-180."""
    return math.degrees(math.atan2(b[0] - a[0], b[1] - a[1])) % 180


def angdiff(a, b):
    d = abs(a - b) % 180
    return min(d, 180 - d)


def decode_polyline(s, precision=5):
    coords, i, lat, lng, f = [], 0, 0, 0, 10 ** precision
    while i < len(s):
        for which in (0, 1):
            shift = result = 0
            while True:
                b = ord(s[i]) - 63
                i += 1
                result |= (b & 0x1F) << shift
                shift += 5
                if b < 0x20:
                    break
            d = ~(result >> 1) if result & 1 else result >> 1
            if which == 0:
                lat += d
            else:
                lng += d
        coords.append((lng / f, lat / f))
    return coords

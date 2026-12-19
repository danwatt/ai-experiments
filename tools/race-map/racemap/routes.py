"""Read race routes from KML, KMZ, GPX, GeoJSON or an encoded-polyline JSON.

Every reader returns a list of Track(name, coords) where coords are (lon, lat) in
the order they appear in the file. A track made of several pieces is joined end
to end, flipping a piece when its far end is the closer one.
"""
import io, json, os, re, zipfile
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field

from .geo import decode_polyline, haversine


@dataclass
class Track:
    name: str
    coords: list = field(default_factory=list)
    points: list = field(default_factory=list)  # named waypoints: (name, lon, lat)


def _local(tag):
    return tag.rsplit("}", 1)[-1]


def _join(pieces):
    pieces = [p for p in pieces if len(p) >= 2]
    if not pieces:
        return []
    out = list(pieces[0])
    for p in pieces[1:]:
        if haversine(out[-1], p[-1]) < haversine(out[-1], p[0]):
            p = list(reversed(p))
        if haversine(out[-1], p[0]) < 1:
            p = p[1:]
        out += p
    return out


def _dedupe(coords):
    out = []
    for c in coords:
        if not out or abs(out[-1][0] - c[0]) > 1e-9 or abs(out[-1][1] - c[1]) > 1e-9:
            out.append(c)
    return out


def _kml_coords(text):
    out = []
    for tok in text.split():
        parts = tok.split(",")
        if len(parts) >= 2:
            out.append((float(parts[0]), float(parts[1])))
    return out


def read_kml(data):
    root = ET.fromstring(data)
    tracks, points = [], []
    for pm in root.iter():
        if _local(pm.tag) != "Placemark":
            continue
        name = next((c.text or "" for c in pm if _local(c.tag) == "name"), "").strip()
        pieces = []
        for el in pm.iter():
            t = _local(el.tag)
            if t == "LineString" or t == "LinearRing":
                c = next((x for x in el if _local(x.tag) == "coordinates"), None)
                if c is not None and c.text:
                    pieces.append(_kml_coords(c.text))
            elif t == "Track":  # gx:Track
                pts = [tuple(map(float, x.text.split()[:2])) for x in el if _local(x.tag) == "coord" and x.text]
                if pts:
                    pieces.append(pts)
            elif t == "Point":
                c = next((x for x in el if _local(x.tag) == "coordinates"), None)
                if c is not None and c.text:
                    lon, lat = _kml_coords(c.text)[0]
                    points.append((name, lon, lat))
        if pieces:
            tracks.append(Track(name or f"Route {len(tracks) + 1}", _dedupe(_join(pieces))))
    for t in tracks:
        t.points = points
    return tracks


def read_gpx(data):
    root = ET.fromstring(data)
    tracks, points = [], []
    for el in root:
        t = _local(el.tag)
        if t in ("trk", "rte"):
            name = next((c.text or "" for c in el if _local(c.tag) == "name"), "").strip()
            pieces = []
            if t == "trk":
                for seg in el:
                    if _local(seg.tag) == "trkseg":
                        pieces.append([(float(p.get("lon")), float(p.get("lat"))) for p in seg if _local(p.tag) == "trkpt"])
            else:
                pieces.append([(float(p.get("lon")), float(p.get("lat"))) for p in el if _local(p.tag) == "rtept"])
            tracks.append(Track(name or f"Route {len(tracks) + 1}", _dedupe(_join(pieces))))
        elif t == "wpt":
            name = next((c.text or "" for c in el if _local(c.tag) == "name"), "").strip()
            points.append((name, float(el.get("lon")), float(el.get("lat"))))
    for t in tracks:
        t.points = points
    return tracks


def read_geojson(data):
    g = json.loads(data)
    feats = g["features"] if g.get("type") == "FeatureCollection" else [g if g.get("type") == "Feature" else {"type": "Feature", "geometry": g, "properties": {}}]
    tracks, points = [], []
    for f in feats:
        geom, props = f.get("geometry") or {}, f.get("properties") or {}
        name = str(props.get("name") or props.get("title") or "").strip()
        if geom.get("type") == "LineString":
            tracks.append(Track(name or f"Route {len(tracks) + 1}", _dedupe([tuple(c[:2]) for c in geom["coordinates"]])))
        elif geom.get("type") == "MultiLineString":
            tracks.append(Track(name or f"Route {len(tracks) + 1}", _dedupe(_join([[tuple(c[:2]) for c in l] for l in geom["coordinates"]]))))
        elif geom.get("type") == "Point":
            points.append((name, *geom["coordinates"][:2]))
    for t in tracks:
        t.points = points
    return tracks


def read_polyline_json(data):
    """{"<id>": {"meta": {"RouteName": ...}, "poly": "<encoded polyline>"}} as saved from plotaroute."""
    d = json.loads(data)
    return [Track(v.get("meta", {}).get("RouteName") or k, decode_polyline(v["poly"])) for k, v in d.items()]


def read_routes(path):
    ext = os.path.splitext(path)[1].lower()
    with open(path, "rb") as fh:
        data = fh.read()
    if ext == ".kmz":
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            name = next(n for n in z.namelist() if n.lower().endswith(".kml"))
            return read_kml(z.read(name))
    if ext == ".kml":
        return read_kml(data)
    if ext == ".gpx":
        return read_gpx(data)
    if ext in (".geojson", ".json"):
        txt = data.decode("utf-8")
        if '"poly"' in txt and '"type"' not in txt[:200]:
            return read_polyline_json(txt)
        return read_geojson(txt)
    raise SystemExit(f"Don't know how to read {path}: use .kml, .kmz, .gpx or .geojson")


def pick(tracks, selector):
    """Choose a track by exact name, case-insensitive substring, or 1-based index."""
    if selector is None:
        if len(tracks) != 1:
            raise SystemExit("Route file has several tracks; set 'track' to one of: " + ", ".join(repr(t.name) for t in tracks))
        return tracks[0]
    if isinstance(selector, int):
        return tracks[selector - 1]
    for t in tracks:
        if t.name == selector:
            return t
    hits = [t for t in tracks if selector.lower() in t.name.lower()]
    if len(hits) == 1:
        return hits[0]
    raise SystemExit(f"Track {selector!r} not found (or ambiguous) among: " + ", ".join(repr(t.name) for t in tracks))


STANDARD_M = [
    (5000, "5K"), (8046.72, "5 mile"), (10000, "10K"), (15000, "15K"), (16093.44, "10 mile"),
    (21097.5, "half marathon"), (25000, "25K"), (30000, "30K"), (42195, "marathon"), (50000, "50K"),
]


def guess_distance(name, length_m):
    """Certified distance from the track name, else the nearest standard distance within 4%."""
    n = name.lower()
    m = re.search(r"(\d+(?:\.\d+)?)\s*(k|km)\b", n)
    if m:
        return float(m.group(1)) * 1000, f"{m.group(1)}K"
    m = re.search(r"(\d+(?:\.\d+)?)\s*(mi|mile)", n)
    if m:
        return float(m.group(1)) * 1609.344, f"{m.group(1)} mile"
    if "half" in n or "13.1" in n:
        return 21097.5, "half marathon"
    if "marathon" in n or "26.2" in n:
        return 42195.0, "marathon"
    best = min(STANDARD_M, key=lambda s: abs(s[0] - length_m))
    if abs(best[0] - length_m) / best[0] < 0.04:
        return best
    return round(length_m, 1), None

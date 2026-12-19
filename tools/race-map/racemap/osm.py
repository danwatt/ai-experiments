"""OpenStreetMap download via Overpass, cached on disk by query hash."""
import hashlib, json, os, sys, time, urllib.error, urllib.parse, urllib.request

ENDPOINTS = [
    os.environ.get("OVERPASS") or "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
]
CACHE = os.environ.get("RACEMAP_CACHE") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".cache")


def query_for(polylines, radius_m):
    """polylines: lists of (lon, lat), already simplified. One 'around' clause per line."""
    arounds = []
    for line in polylines:
        ring = ",".join(f"{lat:.5f},{lon:.5f}" for lon, lat in line)
        arounds.append(f"(around:{radius_m:.0f},{ring})")
    parts = []
    for A in arounds:
        parts += [
            f'way["highway"]{A};',
            f'nwr["amenity"~"^(parking|parking_entrance|toilets|cafe|drinking_water)$"]{A};',
            f'nwr["leisure"~"^(park|garden|nature_reserve|dog_park|playground)$"]{A};',
            f'nwr["railway"~"^(station|halt)$"]{A};',
            f'nwr["public_transport"="station"]{A};',
        ]
    return "[out:json][timeout:240];\n(\n  " + "\n  ".join(parts) + "\n);\nout tags geom;"


def fetch(q, refresh=False):
    key = hashlib.sha1(q.encode()).hexdigest()[:16]
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, f"osm-{key}.json")
    if os.path.exists(path) and not refresh:
        print(f"OSM: using cache {os.path.basename(path)}", file=sys.stderr)
        with open(path) as fh:
            return json.load(fh)
    body = urllib.parse.urlencode({"data": q}).encode()
    last = None
    for url in ENDPOINTS:
        for attempt in range(2):
            try:
                print(f"OSM: querying {url}", file=sys.stderr)
                req = urllib.request.Request(url, data=body, headers={"User-Agent": "race-map generator"})
                with urllib.request.urlopen(req, timeout=300) as r:
                    raw = r.read()
                d = json.loads(raw)
                if "elements" not in d:
                    raise ValueError("no elements in response")
                with open(path, "wb") as fh:
                    fh.write(raw)
                print(f"OSM: {len(d['elements'])} elements, {len(raw) / 1e6:.1f} MB", file=sys.stderr)
                return d
            except (urllib.error.URLError, ValueError, TimeoutError) as e:
                last = e
                print(f"OSM: {url} failed ({e}); retrying", file=sys.stderr)
                time.sleep(5)
    raise SystemExit(f"Overpass failed everywhere: {last}. Set OVERPASS=<endpoint> and retry.")

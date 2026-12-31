"""Download the map and vote sources into .sources/. Files already there are kept unless --refresh is given."""
import json, re, sys, urllib.parse, urllib.request, zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SRC = Path(__file__).resolve().parent / ".sources"
REFRESH = "--refresh" in sys.argv
TIGER = "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/"
NHD = "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/"
NYT = "https://int.nyt.com/newsgraphics/elections/map-data/"
COUNTIES = {"Pueblo": "08101", "Crowley": "08025", "Otero": "08089", "Bent": "08011", "Kiowa": "08061", "Prowers": "08099"}
CONTROL_TOWNS = ["Eads", "La Junta", "Las Animas", "Rocky Ford", "Fowler", "Lamar", "Boone"]  # used to place the route map
AREA = dict(geometry="-105.2,37.6,-102,38.7", geometryType="esriGeometryEnvelope", inSR=4326)


def get(url, data=None):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, data, {"User-Agent": "Mozilla/5.0 (map data build script)"})
            return urllib.request.urlopen(req, timeout=120).read()
        except OSError:
            if attempt == 2:
                raise


def arcgis(url, **params):
    """Every matching feature from an ArcGIS layer, 1,000 at a time."""
    out = []
    while True:
        p = dict(f="geojson", outSR=4326, where="1=1", outFields="*", resultOffset=len(out), resultRecordCount=1000) | params
        d = json.loads(get(url + "/query", urllib.parse.urlencode(p).encode()))
        if "error" in d:
            raise RuntimeError(f"{url}: {d['error']}")
        out += d["features"]
        if len(d["features"]) < 1000:
            return out


def lakes():
    layers = json.loads(get(TIGER + "Hydro/MapServer?f=json"))["layers"]
    layer = next(l["id"] for l in layers if "Area" in l["name"])
    return [f for n in ("Pueblo", "John Martin", "Lk Meredith", "Lake Meredith")
            for f in arcgis(f"{TIGER}Hydro/MapServer/{layer}", where=f"NAME LIKE '%{n}%'", maxAllowableOffset=0.001, **AREA)]


def towns():
    names = ",".join(f"'{t}'" for t in CONTROL_TOWNS)
    found = [f["properties"] for layer in (4, 5) for f in arcgis(
        f"{TIGER}Places_CouSub_ConCity_SubMCD/MapServer/{layer}", where=f"STATE='08' AND BASENAME IN ({names})", returnGeometry="false")]
    return {p["BASENAME"]: [float(p["INTPTLAT"]), float(p["INTPTLON"])] for p in found}


def districts(states, offset):
    return [f for s in states for f in arcgis(TIGER + "Legislative/MapServer/8", where=f"STATE='{s}'", maxAllowableOffset=offset)]


def roads_near():
    """Interstates and U.S. highways around the route, from the primary and secondary road layers."""
    names = " OR ".join(f"NAME LIKE '{n}'" for n in ("I-%", "US Hwy%", "_ US Hwy%"))
    return [f for layer in (2, 4) for f in arcgis(
        f"{TIGER}Transportation/MapServer/{layer}", where=names, outFields="NAME,MTFCC", geometryPrecision=5, **AREA)]


def land_cover_acres():
    out = {}
    for name, fips in COUNTIES.items():
        reply = get(f"https://nassgeodata.gmu.edu/axis2/services/CDLService/GetCDLStat?year=2024&fips={fips}&format=csv").decode()
        out[name] = get(re.search(r"https?://[^<]+\.csv", reply).group(0)).decode()
    return out


def precinct_lines():
    return [f for fips in sorted(COUNTIES.values()) for f in arcgis(
        TIGER + "tigerWMS_Census2020/MapServer/58", where=f"STATE='08' AND COUNTY='{fips[2:]}'",
        outFields="GEOID,BASENAME,NAME,VTD", geometryPrecision=5)]


def precincts_2020():
    """The 2020 file covers the whole country, so read it as a stream and keep only the 6 counties."""
    want = re.compile(rb'"GEOID": ?"(' + "|".join(COUNTIES.values()).encode() + rb")")
    r = urllib.request.urlopen(NYT + "2020/national/precincts-with-results.geojson.gz", timeout=120)
    z, buf, keep = zlib.decompressobj(31), b"", []
    while chunk := r.read(1 << 20):
        parts = re.split(rb'(?=\{ ?"type": ?"Feature",)', buf + z.decompress(chunk))
        buf = parts.pop()
        keep += [p for p in parts if want.search(p)]
    if want.search(buf):
        keep.append(buf)
    return [json.JSONDecoder().raw_decode(p.decode())[0] for p in keep]


def precincts_2024():
    d = json.loads(zlib.decompress(get(NYT + "2024/national/CO-precincts-with-results.geojson.gz"), 31))
    return [f for f in d["features"] if f["properties"]["GEOID"][:5] in COUNTIES.values()]


JOBS = {
    "river.json": lambda: arcgis(NHD + "4", where="gnis_name='Arkansas River'"),
    "states.json": lambda: arcgis(TIGER + "State_County/MapServer/0", outFields="STUSAB,NAME", maxAllowableOffset=0.01,
                                  where="STUSAB IN ('CO','KS','OK','AR','NM','TX','MO','NE','UT','WY','MS','LA','TN')"),
    "counties.json": lambda: arcgis(TIGER + "State_County/MapServer/1", outFields="BASENAME", maxAllowableOffset=0.002,
                                    where="STATE='08' AND BASENAME IN (%s)" % ",".join(f"'{c}'" for c in COUNTIES)),
    "lakes.json": lakes,
    "towns.json": towns,
    "districts-fine.json": lambda: districts(["08"], 0.002),
    "districts-far.json": lambda: districts(["08", "20", "40", "05"], 0.012),
    "districts-us.zip": lambda: get("https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_cd119_5m.zip"),
    "roads-near.json": roads_near,
    "roads-world.zip": lambda: get("https://naciscdn.org/naturalearth/10m/cultural/ne_10m_roads.zip"),
    "land-cover.json": land_cover_acres,
    "land-cover.png": lambda: get("https://nassgeodata.gmu.edu/CropScapeService/wms_cdlall.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap"
                                  "&LAYERS=cdl_2024&STYLES=&SRS=EPSG:4326&BBOX=-105.06,37.70,-102.03,38.71&WIDTH=3030&HEIGHT=1010&FORMAT=image/png"),
    "precinct-lines-2020.json": precinct_lines,
    "precincts-2016.csv": lambda: get("https://raw.githubusercontent.com/openelections/openelections-data-co/master/2016/20161108__co__general__precinct.csv"),
    "precincts-2020.json": precincts_2020,
    "precincts-2024.json": precincts_2024,
    "roll-call.xml": lambda: get("https://clerk.house.gov/evs/2026/roll009.xml"),
    "legislators-current.json": lambda: get("https://unitedstates.github.io/congress-legislators/legislators-current.json"),
    "legislators-historical.json": lambda: get("https://unitedstates.github.io/congress-legislators/legislators-historical.json"),
}


def run(name):
    path = SRC / name
    if path.exists() and not REFRESH:
        return f"kept     {name}"
    data = JOBS[name]()
    if not data:
        raise RuntimeError(f"{name}: the source returned nothing")
    part = path.with_suffix(".part")
    part.write_bytes(data if isinstance(data, bytes) else json.dumps(data).encode())
    part.replace(path)
    return f"fetched  {name}  {path.stat().st_size:,} bytes"


SRC.mkdir(exist_ok=True)
with ThreadPoolExecutor(6) as pool:
    for line in pool.map(run, JOBS):
        print(line)

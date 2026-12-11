#!/usr/bin/env python3
"""Build ev-data.js and basemap.js for the "Every car electric" map.

Run after build-data.py (it reads the solar yields in data.js). Stdlib only:
    python3 build-ev.py
Downloads go to raw/ (gitignored) and are reused when present; delete raw/ to refresh.

Sources
- FHWA Highway Statistics 2024 (Oct 2025 / Jan 2026):
  VM-2  vehicle-miles by state and functional system (millions)
  VM-4  share of those miles by vehicle type, per functional system, rural and urban sheets
  MV-1  registered vehicles by state
- Solar yield (kWh AC per kWdc per yr, single-axis tracking): data.js for the 41 corn states;
  for the other 10 the same PVWatts-calibrated fit is applied to Open-Meteo ERA5 irradiance
  (2016-2025) at the point in EXTRA below.
- Natural Earth 10m roads (Interstates, major U.S. highways) and populated places, public domain.
"""
import json, re, urllib.request, zipfile
from pathlib import Path

HERE = Path(__file__).parent
RAW = HERE / "raw"
RAW.mkdir(exist_ok=True)
FHWA = "https://www.fhwa.dot.gov/policyinformation/statistics/2024/xls/"
NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"

ALL = [  # ab, name, FIPS
    ("AL", "Alabama", "01"), ("AK", "Alaska", "02"), ("AZ", "Arizona", "04"), ("AR", "Arkansas", "05"),
    ("CA", "California", "06"), ("CO", "Colorado", "08"), ("CT", "Connecticut", "09"), ("DE", "Delaware", "10"),
    ("DC", "District of Columbia", "11"), ("FL", "Florida", "12"), ("GA", "Georgia", "13"), ("HI", "Hawaii", "15"),
    ("ID", "Idaho", "16"), ("IL", "Illinois", "17"), ("IN", "Indiana", "18"), ("IA", "Iowa", "19"),
    ("KS", "Kansas", "20"), ("KY", "Kentucky", "21"), ("LA", "Louisiana", "22"), ("ME", "Maine", "23"),
    ("MD", "Maryland", "24"), ("MA", "Massachusetts", "25"), ("MI", "Michigan", "26"), ("MN", "Minnesota", "27"),
    ("MS", "Mississippi", "28"), ("MO", "Missouri", "29"), ("MT", "Montana", "30"), ("NE", "Nebraska", "31"),
    ("NV", "Nevada", "32"), ("NH", "New Hampshire", "33"), ("NJ", "New Jersey", "34"), ("NM", "New Mexico", "35"),
    ("NY", "New York", "36"), ("NC", "North Carolina", "37"), ("ND", "North Dakota", "38"), ("OH", "Ohio", "39"),
    ("OK", "Oklahoma", "40"), ("OR", "Oregon", "41"), ("PA", "Pennsylvania", "42"), ("RI", "Rhode Island", "44"),
    ("SC", "South Carolina", "45"), ("SD", "South Dakota", "46"), ("TN", "Tennessee", "47"), ("TX", "Texas", "48"),
    ("UT", "Utah", "49"), ("VT", "Vermont", "50"), ("VA", "Virginia", "51"), ("WA", "Washington", "53"),
    ("WV", "West Virginia", "54"), ("WI", "Wisconsin", "55"), ("WY", "Wyoming", "56"),
]
# States with no NASS corn row: an open, populated or solar-heavy area in each
EXTRA = {"AK": (61.6, -149.4), "HI": (20.85, -156.45), "CT": (41.6, -72.7), "MA": (42.2, -71.9),
         "ME": (44.4, -69.8), "NH": (43.2, -71.5), "NV": (36.3, -115.0), "RI": (41.7, -71.6),
         "VT": (44.4, -73.1), "DC": (38.9, -77.0)}


def fetch(url, name):
    p = RAW / name
    if not p.exists():
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        p.write_bytes(urllib.request.urlopen(req).read())
    return p


def sheets(path):
    """Yield (title text, rows) per worksheet; a row maps column letters to values."""
    z = zipfile.ZipFile(path)
    ss = [re.sub(r"<[^>]+>", "", s) for s in re.findall(r"<si>(.*?)</si>", z.read("xl/sharedStrings.xml").decode(), re.S)]
    for n in sorted((x for x in z.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml$", x)), key=lambda x: int(re.findall(r"\d+", x)[0])):
        rows = []
        for r in re.findall(r"<row[^>]*>(.*?)</row>", z.read(n).decode(), re.S):
            row = {}
            for a, b in re.findall(r"<c ([^>]*?)(?:/>|>(.*?)</c>)", r, re.S):
                v = re.search(r"<v>(.*?)</v>", b or "")
                if not v:
                    continue
                v = v.group(1)
                if 't="s"' in a:
                    v = ss[int(v)]
                row[re.search(r'r="([A-Z]+)\d+"', a).group(1)] = v.strip()
            rows.append(row)
        yield " ".join(" ".join(r.values()) for r in rows[:6]), rows


def state_rows(rows):
    names = {n: ab for ab, n, _ in ALL}
    names["Dist. of Col."] = "DC"
    out = {}
    for r in rows:
        nm = re.sub(r"\s*\(\d+\)$", "", r.get("A", ""))
        if nm in names and names[nm] not in out:
            out[names[nm]] = r
    return out


num = lambda r, *cols: sum(float(r.get(c, 0) or 0) for c in cols)

# ---------- VM-2: miles by functional system
vm2 = None
for title, rows in sheets(fetch(FHWA + "vm2.xlsx", "vm2.xlsx")):
    sr = state_rows(rows)
    if len(sr) == 51:
        vm2 = sr
# rural: interstate B, other arterials C-E, collectors+local F-H; urban: J, K-M, N-P; R total
SYS = {"rural": [("B",), ("C", "D", "E"), ("F", "G", "H")], "urban": [("J",), ("K", "L", "M"), ("N", "O", "P")]}

# ---------- VM-4: vehicle-type shares (%) per system: moto, car, light truck, bus, single-unit, combination
VM4COLS = [("B", "C", "D", "E", "F", "G"), ("I", "J", "K", "L", "M", "N"), ("P", "Q", "R", "S", "T", "U")]
vm4 = {}
for title, rows in sheets(fetch(FHWA + "vm4.xlsx", "vm4.xlsx")):
    t = title.upper()
    key = "rural" if "TYPE  -  RURAL" in t or "TYPE - RURAL" in t else "urban" if "TYPE  -  URBAN" in t or "TYPE - URBAN" in t else None
    if key:
        vm4[key] = state_rows(rows)
assert set(vm4) == {"rural", "urban"}, vm4.keys()

# ---------- MV-1: registrations
mv1 = None
for title, rows in sheets(fetch(FHWA + "mv1.xlsx", "mv1.xlsx")):
    sr = state_rows(rows)
    if len(sr) == 51:
        mv1 = sr

# ---------- solar yield
corn = {}
for line in (HERE / "data.js").read_text().splitlines():
    if line.strip().startswith('{"ab"'):
        o = json.loads(line.strip().rstrip(","))
        corn[o["ab"]] = o
cal = [o for o in corn.values() if o["pvw"]]
xs = [o["ghi"] for o in cal]; ys = [o["trk"] for o in cal]; n = len(xs)
mx, my = sum(xs) / n, sum(ys) / n
b = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs); a = my - b * mx
ex = list(EXTRA.items())
url = ("https://archive-api.open-meteo.com/v1/archive?latitude=" + ",".join(str(v[0]) for _, v in ex) +
       "&longitude=" + ",".join(str(v[1]) for _, v in ex) +
       "&start_date=2016-01-01&end_date=2025-12-31&daily=shortwave_radiation_sum&timezone=UTC")
om = json.loads(fetch(url, "openmeteo-extra.json").read_text())
ghi = {}
for (ab, _), d in zip(ex, om):
    v = [x for x in d["daily"]["shortwave_radiation_sum"] if x is not None]
    ghi[ab] = sum(v) / len(v) / 3.6 * 365.25

out = []
for ab, name, fips in ALL:
    r = vm2[ab]
    cls = [0.0] * 6
    for key, groups in SYS.items():
        for gi, cols in enumerate(groups):
            miles = num(r, *cols)
            sh = [float(vm4[key][ab].get(c, 0) or 0) for c in VM4COLS[gi]]
            tot = sum(sh) or 100
            for i in range(6):
                cls[i] += miles * sh[i] / tot
    total = num(r, "R")
    reg = mv1[ab]
    if ab in corn:
        g, trk, src = corn[ab]["ghi"], corn[ab]["trk"], "pvwatts" if corn[ab]["pvw"] else "fit"
    else:
        g = ghi[ab]; trk = a + b * g; src = "extrap" if g < min(xs) - 50 else "fit"
    out.append(dict(ab=ab, name=name, fips=fips, vmt=round(total), ld=round(cls[0] + cls[1] + cls[2]),
                    bus=round(cls[3]), su=round(cls[4]), comb=round(cls[5]),
                    reg=round(num(reg, "P")), regLd=round(num(reg, "D", "J", "M")),
                    ghi=round(g), trk=round(trk), src=src))

js = ("// Generated by build-ev.py. FHWA Highway Statistics 2024: vmt = VM-2 annual vehicle-miles (millions);\n"
      "// ld/bus/su/comb = VM-2 split by VM-4 vehicle shares per functional system (light-duty = cars, light trucks,\n"
      "// motorcycles; su = single-unit trucks; comb = combination trucks), millions; reg/regLd = MV-1 registrations\n"
      "// (all / autos + trucks + motorcycles). trk = tracking solar kWh AC per kWdc per yr (src: pvwatts, fit, or\n"
      "// extrap = fit applied below the calibrated irradiance range).\n")
js += "window.EV_STATES = [\n" + ",\n".join("  " + json.dumps(o, separators=(",", ":")) for o in out) + "\n];\n"
(HERE / "ev-data.js").write_text(js)
us = sum(o["vmt"] for o in out); ld = sum(o["ld"] for o in out)
print(f"{len(out)} states; {us/1e3:,.0f}B vehicle-miles, light-duty {ld/us:.1%}")
for o in out:
    if o["ab"] in EXTRA:
        print(" ", o["ab"], o["ghi"], o["trk"], o["src"])

# ---------- basemap: interstates + major U.S. highways, cities
def simplify(coords, tol=0.02):
    keep = [coords[0]]
    for c in coords[1:-1]:
        if abs(c[0] - keep[-1][0]) + abs(c[1] - keep[-1][1]) >= tol:
            keep.append(c)
    keep.append(coords[-1])
    return [[round(x, 2), round(y, 2)] for x, y in keep]

roads = json.loads(fetch(NE + "ne_10m_roads.geojson", "ne_10m_roads.geojson").read_text())
lines = {"i": [], "us": []}
for f in roads["features"]:
    p = f["properties"]
    g = f["geometry"]
    inset = (g["coordinates"][0] if g["type"] == "LineString" else g["coordinates"][0][0])[0] < -129
    if p.get("sov_a3") != "USA" or p.get("type") not in ("Major Highway", "Beltway") + (("Secondary Highway",) if inset else ()):
        continue
    # Alaska and Hawaii have few Interstate/U.S. routes; their state highways stand in
    k = "i" if p.get("level") == "Interstate" else "us" if p.get("level") == "Federal" or (inset and p.get("level") == "State") else None
    if not k:
        continue
    parts = [g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]
    lines[k] += [simplify(c) for c in parts if len(c) > 1]

places = json.loads(fetch(NE + "ne_10m_populated_places_simple.geojson", "ne_10m_populated_places_simple.geojson").read_text())
cities = []
for f in places["features"]:
    p = f["properties"]
    if p.get("adm0_a3") != "USA":
        continue
    cap = p["featurecla"] != "Populated place"
    if p["pop_max"] < 75000 and not cap:
        continue
    cities.append([p["name"], round(p["longitude"], 3), round(p["latitude"], 3), int(p["pop_max"]), 1 if cap else 0])
cities.sort(key=lambda c: -c[3])
bm = ("// Generated by build-ev.py from Natural Earth 10m roads and populated places (public domain).\n"
      "// roads.i = Interstates, roads.us = other major federal highways (state highways in AK and HI) ([lon, lat] lines); cities = [name, lon, lat, pop, capital].\n"
      "window.BASEMAP = " + json.dumps({"roads": lines, "cities": cities}, separators=(",", ":")) + ";\n")
(HERE / "basemap.js").write_text(bm)
print(f"basemap: {len(lines['i'])} interstate + {len(lines['us'])} highway lines, {len(cities)} cities, {len(bm)/1024:.0f} KB")

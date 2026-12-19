#!/usr/bin/env python3
"""Build data.js and counties/<fips>.json from the nClimDiv files fetch.py saved in raw/.

nClimDiv line formats (fixed width, 12 monthly values in degrees F, -99.90 = missing):
  state  file: SSS D EE YYYY   e.g. 0410021895  (041 = Texas in NCEI's state numbering, EE = element)
  county file: SS CCC EE YYYY  e.g. 41001021895 (41 = Texas, 001 = county FIPS)
Elements: 02 average, 27 daily high (tmax), 28 daily low (tmin).

Periods: year (Jan-Dec), winter (Dec of the year before + Jan + Feb, labeled by Jan's year),
spring (Mar-May), summer (Jun-Aug), fall (Sep-Nov). A period with any missing month is null.

Monthly values are packed as text: two base-36 characters per month, January FIRST through
December of the last year, each (tenths of a degree F + 200), "--" for a missing month. That keeps
a county's three elements near 10 KB; app.js unpacks them and derives the periods with the same rules.

Writes
  data.js            window.TEMPS: years, statewide series, county names, county 10-year means for the map,
                     stations used per year, and every station: [GHCN id, name, x, y, first year, last year,
                     years used, period bitmask, runs of consecutive years [a1, b1, a2, b2...], elevation ft, lat, lon].
  counties/48FFF.json  one county's packed monthly values {avg, max, min} (fetched when it is picked on the page).
Values are stored as tenths of a degree F (integers) to keep the files small.
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
CD = os.path.join(RAW, "climdiv")
MANIFEST = json.load(open(os.path.join(RAW, "manifest.json")))
ELEMENTS = {"avg": "tmpc", "max": "tmax", "min": "tmin"}
PERIODS = {"year": list(range(12)), "winter": [-1, 0, 1], "spring": [2, 3, 4], "summer": [5, 6, 7], "fall": [8, 9, 10]}
MONTHS = {m: [i] for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}
FIRST = 1895


B36 = "0123456789abcdefghijklmnopqrstuvwxyz"


def pack(monthly, last_year):
    out = []
    for y in range(FIRST, last_year + 1):
        for v in monthly.get(y, [None] * 12):
            if v is None:
                out.append("--")
                continue
            n = round(v * 10) + 200
            assert 0 <= n < 36 * 36, (y, v)
            out.append(B36[n // 36] + B36[n % 36])
    return "".join(out)


def pack_tenths(vals):
    """Values already in tenths, two base-36 characters each, the same encoding as pack()."""
    out = []
    for v in vals:
        if v is None:
            out.append("--")
            continue
        n = v + 200
        assert 0 <= n < 36 * 36, v
        out.append(B36[n // 36] + B36[n % 36])
    return "".join(out)


def periods(monthly, last_year, plist=PERIODS):
    """{period: [tenths or None for each year FIRST..last_year]}"""
    res = {}
    for p, months in plist.items():
        arr = []
        for y in range(FIRST, last_year + 1):
            vals = []
            for m in months:
                yy, mm = (y - 1, 11) if m == -1 else (y, m)
                v = monthly.get(yy, [None] * 12)[mm]
                vals.append(v)
            arr.append(None if None in vals else round(sum(vals) / len(vals) * 10))
        res[p] = arr
    return res


# --- statewide and counties --------------------------------------------------------------------
state, county = {}, {}
for el, code in ELEMENTS.items():
    st = {}
    for line in open(os.path.join(CD, f"{code}st.txt")):
        f = line.split()
        if f[0][:3] == "041" and f[0][3] == "0":
            st[int(f[0][-4:])] = [None if v.startswith("-99") else float(v) for v in f[1:13]]
    state[el] = st
    cy = {}
    for line in open(os.path.join(CD, f"{code}cy.txt")):
        f = line.split()
        if f[0][:2] == "41":
            cy.setdefault("48" + f[0][2:5], {})[int(f[0][-4:])] = [None if v.startswith("-99") else float(v) for v in f[1:13]]
    county[el] = cy

LAST_YEAR = max(state["avg"])
last_month = max(i for i, v in enumerate(state["avg"][LAST_YEAR]) if v is not None) + 1
years = list(range(FIRST, LAST_YEAR + 1))
state_series = {el: periods(state[el], LAST_YEAR) for el in ELEMENTS}
fips_list = sorted(county["avg"])
assert len(fips_list) == 254, len(fips_list)

# County names from the Census outlines (us-atlas), the same names Bluebonnet's Texas base map uses.
topo = json.load(open(os.path.join(RAW, "geo", "counties-10m.json")))
basemap_names = {g["id"]: g["properties"]["name"] for g in topo["objects"]["counties"]["geometries"] if g["id"].startswith("48")}
assert set(basemap_names) == set(fips_list), set(basemap_names) ^ set(fips_list)

# Ten-year blocks for the map. Calendar decades, then the latest ten complete years.
last_full = {p: max(y for y, v in zip(years, state_series["avg"][p]) if v is not None) for p in PERIODS}
BLOCKS = [[d, d + 9] for d in range(1900, 2020, 10)]
recent_end = last_full["year"]
BLOCKS.append([recent_end - 9, recent_end])


def block_means(series):
    out = []
    for a, b in BLOCKS:
        vals = [series[y - FIRST] for y in range(a, b + 1) if y - FIRST < len(series) and series[y - FIRST] is not None]
        out.append(round(sum(vals) / len(vals)) if len(vals) >= 8 else None)
    return out


os.makedirs(os.path.join(HERE, "counties"), exist_ok=True)
for f in os.listdir(os.path.join(HERE, "counties")):
    os.remove(os.path.join(HERE, "counties", f))
county_blocks = {}
# Ten-year means for single months, loaded by the page only when a month is picked.
# Per county and element: months jan..dec, each len(BLOCKS) values, packed like the monthly data.
month_blocks = lambda monthly: pack_tenths([v for ser in periods(monthly, LAST_YEAR, MONTHS).values() for v in block_means(ser)])
county_months = {}
for fips in fips_list:
    county_months[fips] = {el: month_blocks(county[el][fips]) for el in ELEMENTS}
    ser = {el: periods(county[el][fips], LAST_YEAR) for el in ELEMENTS}
    with open(os.path.join(HERE, "counties", f"{fips}.json"), "w") as fh:
        json.dump({el: pack(county[el][fips], LAST_YEAR) for el in ELEMENTS}, fh, separators=(",", ":"))
    county_blocks[fips] = {el: {p: block_means(ser[el][p]) for p in PERIODS} for el in ELEMENTS}
state_blocks = {el: {p: block_means(state_series[el][p]) for p in PERIODS} for el in ELEMENTS}
with open(os.path.join(HERE, "county-months.json"), "w") as fh:
    json.dump({"months": list(MONTHS), "blocks": len(BLOCKS), "state": {el: month_blocks(state[el]) for el in ELEMENTS}, "counties": county_months}, fh, separators=(",", ":"))

# --- stations ----------------------------------------------------------------------------------
# A station counts for a month only if it is in both the tmax and tmin inventories.
def inventory(path):
    seen = {}
    for line in open(path):
        sid, lat, lon, yrmo = line[0:11], float(line[13:20]), float(line[21:30]), line[37:43]
        seen.setdefault(sid, [lat, lon, set()])[2].add(yrmo)
    return seen

tx = inventory(os.path.join(CD, "tmax-inv-tx.txt"))
tn = inventory(os.path.join(CD, "tmin-inv-tx.txt"))
# Stations go on Bluebonnet's Texas base map (design/bluebonnet-design-system/dist/1.2/maps/texas.js),
# so they use its projection: Albers equal-area, these parallels and origin, and its `proj` constants.
proj = {"x0": -0.09823033476905718, "y0": -0.09666784966132003, "k": 4617.17722082717}
lat1, lat2, lat0, lon0 = map(math.radians, (27.5, 35.0, 31.0, -100.0))
n = (math.sin(lat1) + math.sin(lat2)) / 2
C = math.cos(lat1) ** 2 + 2 * n * math.sin(lat1)
rho0 = math.sqrt(C - 2 * n * math.sin(lat0)) / n


def px(lon, lat):
    lon, lat = math.radians(lon), math.radians(lat)
    rho = math.sqrt(C - 2 * n * math.sin(lat)) / n
    th = n * (lon - lon0)
    x, y = rho * math.sin(th), -(rho0 - rho * math.cos(th))
    return round((x - proj["x0"]) * proj["k"], 1), round((y - proj["y0"]) * proj["k"], 1)


DIRS = {"N", "S", "E", "W", "NE", "NW", "SE", "SW", "NNE", "NNW", "SSE", "SSW", "ENE", "ESE", "WNW", "WSW"}


def nice_name(raw):
    """GHCN names are upper case ("BROWNWOOD 2NE"). Title-case words, keep offsets like 2NE and codes like FAA upper."""
    words = []
    for w in raw.strip().split(" "):
        parts = []
        for p in w.split("-"):
            core = p.strip("()")
            parts.append(p if any(c.isdigit() for c in core) or core in DIRS or core in {"AP", "FAA", "WSO", "WSFO", "NWS", "AFB", "LCD", "TX"} else p.title())
        words.append("-".join(parts))
    return " ".join(words)


names, elev = {}, {}
for line in open(os.path.join(RAW, "ghcnd-stations.txt")):
    names[line[0:11]] = nice_name(line[41:71])
    e = float(line[31:37])
    elev[line[0:11]] = None if e < -999 else round(e * 3.28084)  # meters to feet


def runs(yrs):
    """[1895, 1960, 1970, 2026] for years 1895-1960 and 1970-2026."""
    out = []
    for y in yrs:
        if out and y == out[-1] + 1:
            out[-1] = y
        else:
            out += [y, y]
    return out

per_year = {y: 0 for y in years}
stations = []
for sid in sorted(set(tx) & set(tn)):
    months = tx[sid][2] & tn[sid][2]
    if not months:
        continue
    yrs = sorted({int(m[:4]) for m in months})
    for y in yrs:
        if y in per_year:
            per_year[y] += 1
    mask = 0  # bit i = station used in BLOCKS[i]
    for i, (a, b) in enumerate(BLOCKS):
        if any(a <= y <= b for y in yrs):
            mask |= 1 << i
    x, y = px(tx[sid][1], tx[sid][0])
    lat, lon = tx[sid][0], tx[sid][1]
    stations.append([sid, names.get(sid, ""), x, y, yrs[0], yrs[-1], len(yrs), mask, runs(yrs), elev.get(sid), lat, lon])

data = {
    "source": MANIFEST["base"],
    "version": MANIFEST["version"],
    "files": MANIFEST["files"],
    "first": FIRST,
    "last": [LAST_YEAR, last_month],
    "lastFull": last_full,
    "years": len(years),
    "blocks": BLOCKS,
    "state": {el: pack(state[el], LAST_YEAR) for el in ELEMENTS},
    "stateCheck": {el: state_series[el]["year"] for el in ELEMENTS},  # yearly values computed here, to check app.js's unpacking
    "stateBlocks": state_blocks,
    "counties": {f: basemap_names[f] for f in fips_list},
    "countyBlocks": county_blocks,
    "stationsPerYear": [per_year[y] for y in years],
    "stations": stations,
}
with open(os.path.join(HERE, "data.js"), "w") as fh:
    fh.write(f"// Generated by build_data.py from NOAA NCEI nClimDiv v{MANIFEST['version']}. Temperatures in tenths of a degree F.\n")
    fh.write("window.TEMPS = " + json.dumps(data, separators=(",", ":")) + ";\n")

# --- a few numbers to check by eye against NOAA Climate at a Glance ------------------------------
avg = state_series["avg"]["year"]
def mean(a, b, s=avg):
    v = [s[y - FIRST] for y in range(a, b + 1) if s[y - FIRST] is not None]
    return sum(v) / len(v) / 10
print(f"data.js: {os.path.getsize(os.path.join(HERE, 'data.js')) // 1024} KB, through {LAST_YEAR}-{last_month:02d}, {len(stations)} stations")
print(f"Texas annual avg 1901-2000: {mean(1901, 2000):.2f} F; 1901-1930: {mean(1901, 1930):.2f}; {recent_end-9}-{recent_end}: {mean(recent_end-9, recent_end):.2f}")
ranked = sorted((v, y) for y, v in zip(years, avg) if v is not None)
print("warmest years:", [(y, v / 10) for v, y in ranked[-5:]][::-1])
print("coolest years:", [(y, v / 10) for v, y in ranked[:3]])
print("stations used: 1900", per_year[1900], "1950", per_year[1950], "2000", per_year[2000], LAST_YEAR, per_year[LAST_YEAR])

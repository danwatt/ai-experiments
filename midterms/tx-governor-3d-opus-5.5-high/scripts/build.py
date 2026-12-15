#!/usr/bin/env python3
"""Build data/governor.json from the raw downloads (run scripts/fetch.py first). Stdlib only.

    python3 scripts/build.py

Joins the Texas SOS county returns for Governor to Census county shapes and
population estimates, projects everything to Texas Centric Albers Equal Area
(EPSG:3083, in km), simplifies the outlines, and adds interstates + city labels
for the base layer.
"""
import base64, csv, io, json, math, re, struct, zipfile
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / 'data' / 'raw'
OUT = ROOT / 'data' / 'governor.json'
RACE = 'GOVERNOR'
SOS_RACE_URL = 'https://goelect.txelections.civixapps.com/ivis-enr-ui/races'


# ---------- projection: Texas Centric Albers Equal Area (EPSG:3083), GRS80 approximated by a sphere-free ellipsoid formula
A, E2 = 6378137.0, 0.00669438002290
E = math.sqrt(E2)
LAT1, LAT2, LAT0, LON0 = map(math.radians, (27.5, 35.0, 18.0, -100.0))


def _q(phi):
    s = math.sin(phi)
    return (1 - E2) * (s / (1 - E2 * s * s) - (1 / (2 * E)) * math.log((1 - E * s) / (1 + E * s)))


def _m(phi):
    s = math.sin(phi)
    return math.cos(phi) / math.sqrt(1 - E2 * s * s)


_m1, _m2 = _m(LAT1), _m(LAT2)
_q0, _q1, _q2 = _q(LAT0), _q(LAT1), _q(LAT2)
_n = (_m1 ** 2 - _m2 ** 2) / (_q2 - _q1)
_C = _m1 ** 2 + _n * _q1
_rho0 = A * math.sqrt(_C - _n * _q0) / _n


def project(lon, lat):
    """Return (x, y) in km; north is +y."""
    rho = A * math.sqrt(_C - _n * _q(math.radians(lat))) / _n
    theta = _n * (math.radians(lon) - LON0)
    return rho * math.sin(theta) / 1000, (_rho0 - rho * math.cos(theta)) / 1000


# ---------- minimal shapefile + dbf readers
def read_dbf(data):
    n, header_len, rec_len = struct.unpack('<xxxxIHH', data[:12])
    fields, pos = [], 32
    while data[pos] != 0x0D:
        name = data[pos:pos + 11].split(b'\0')[0].decode()
        fields.append((name, data[pos + 16]))
        pos += 32
    rows = []
    for i in range(n):
        off = header_len + i * rec_len + 1
        row = {}
        for name, length in fields:
            row[name] = data[off:off + length].decode('latin-1').strip()
            off += length
        rows.append(row)
    return rows


def read_shp(data):
    """Yield lists of parts (each a list of (lon, lat)) for polygon/polyline records."""
    pos = 100
    while pos < len(data):
        _, length = struct.unpack('>ii', data[pos:pos + 8])
        rec = data[pos + 8:pos + 8 + length * 2]
        pos += 8 + length * 2
        stype = struct.unpack('<i', rec[:4])[0]
        if stype == 0:
            yield []
            continue
        nparts, npoints = struct.unpack('<ii', rec[36:44])
        parts = list(struct.unpack(f'<{nparts}i', rec[44:44 + 4 * nparts])) + [npoints]
        pts = struct.unpack(f'<{2 * npoints}d', rec[44 + 4 * nparts:44 + 4 * nparts + 16 * npoints])
        yield [[(pts[2 * j], pts[2 * j + 1]) for j in range(parts[k], parts[k + 1])] for k in range(nparts)]


def read_zip_shapes(zip_path):
    with zipfile.ZipFile(zip_path) as z:
        names = {n.rsplit('.', 1)[-1].lower(): n for n in z.namelist()}
        return read_dbf(z.read(names['dbf'])), list(read_shp(z.read(names['shp'])))


# ---------- geometry helpers
def simplify(points, tol):
    """Douglas-Peucker on a list of (x, y)."""
    if len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = points[a]
        bx, by = points[b]
        dx, dy = bx - ax, by - ay
        norm = math.hypot(dx, dy) or 1e-12
        best, idx = -1, -1
        for i in range(a + 1, b):
            px, py = points[i]
            d = abs(dy * px - dx * py + bx * ay - by * ax) / norm if (dx or dy) else math.hypot(px - ax, py - ay)
            if d > best:
                best, idx = d, i
        if best > tol:
            keep[idx] = True
            stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(points, keep) if k]


def signed_area(ring):
    return sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1])) / 2


def inside(pt, ring):
    x, y = pt
    c = False
    for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0:
            c = not c
    return c


def polygons(parts, tol):
    """Projected, simplified polygons: [[outer, hole, ...], ...], rings CCW outer / CW holes, closing point dropped."""
    rings = []
    for part in parts:
        ring = [project(lon, lat) for lon, lat in part]
        if ring[0] == ring[-1]:
            ring = ring[:-1]
        ring = simplify(ring + ring[:1], tol)[:-1]
        if len(ring) >= 3 and abs(signed_area(ring)) > 0.01:  # drop slivers under 0.01 km2
            rings.append(ring)
    outers = [r for r in rings if signed_area(r) < 0]   # shapefile outers are clockwise; y is north-up here too
    holes = [r for r in rings if signed_area(r) > 0]
    polys = [[r[::-1]] for r in outers]                # store outer counter-clockwise
    for h in holes:
        for p, o in zip(polys, outers):
            if inside(h[0], o):
                p.append(h[::-1])
                break
    return polys


def quant(ring):
    """Flatten a ring to ints in units of 10 m (0.01 km)."""
    return [round(v * 100) for pt in ring for v in pt]


def norm_name(s):
    return re.sub(r'[^A-Z0-9]', '', s.upper())


def decode(v):
    return json.loads(base64.b64decode(v)) if isinstance(v, str) else v


# ---------- election returns
def returns():
    election = json.loads((RAW / 'sos_election.json').read_text())
    home = decode(election['Home'])
    statewide = decode(election['StateWide'])
    race = next(r for r in statewide['Races'] if r['N'] == RACE)
    candidates = [dict(id=c['ID'], name=c['N'], party=c['P'], votes=c['V']) for c in race['Candidates']]
    state_votes = {c['id']: c['votes'] for c in candidates}

    counties = decode(json.loads((RAW / 'sos_counties.json').read_text())['upload'])
    assert len(counties) == 254, len(counties)
    by_county, check = {}, Counter()
    for county in counties.values():
        r = next(r for r in county['Races'].values() if r['N'] == RACE)
        votes = {int(c['id']): int(c['V']) for c in r['C'].values()}
        for k, v in votes.items():
            check[k] += v
        by_county[norm_name(county['N'])] = dict(
            sos_name=county['N'], votes=votes,
            registered=int(county['Summary']['RV']), ballots=int(county['Summary']['VC']))
    assert dict(check) == state_votes, 'county returns do not sum to the statewide total'
    return home, candidates, by_county


# ---------- population
def population():
    with (RAW / 'co-est2025-alldata.csv').open(encoding='latin-1') as f:
        total = {r['STATE'] + r['COUNTY']: int(r['POPESTIMATE2025'])
                 for r in csv.DictReader(f) if r['STATE'] == '48' and r['SUMLEV'] == '050'}
    with (RAW / 'cc-est2025-agesex-48.csv').open(encoding='latin-1') as f:
        rows = list(csv.DictReader(f))
    latest = max(int(r['YEAR']) for r in rows)  # YEAR 7 = July 1, 2025
    adult = {r['STATE'] + r['COUNTY']: int(r['AGE18PLUS_TOT']) for r in rows if int(r['YEAR']) == latest}
    assert len(total) == len(adult) == 254
    for fips in total:  # same vintage: adult must be below total
        assert adult[fips] <= total[fips]
    return total, adult


# ---------- base layer
def roads(tol):
    rows, shapes = read_zip_shapes(RAW / 'tl_2024_48_prisecroads.zip')
    lines = []
    for row, parts in zip(rows, shapes):
        if row['MTFCC'] != 'S1100':  # primary roads: interstates and other limited-access highways
            continue
        for part in parts:
            line = simplify([project(lon, lat) for lon, lat in part], tol)
            if len(line) >= 2:
                lines.append(line)
    return [quant(l) for l in merge_lines(lines)]


def merge_lines(lines):
    """Join polylines that share endpoints, so the base layer has fewer draw calls."""
    key = lambda p: (round(p[0], 2), round(p[1], 2))
    lines = [list(l) for l in lines]
    changed = True
    while changed:
        changed = False
        ends = defaultdict(list)
        for i, l in enumerate(lines):
            ends[key(l[0])].append(i)
            ends[key(l[-1])].append(i)
        used, merged = set(), []
        for i, l in enumerate(lines):
            if i in used:
                continue
            used.add(i)
            for j in ends[key(l[-1])]:
                if j not in used:
                    m = lines[j]
                    l = l + (m[1:] if key(m[0]) == key(l[-1]) else m[::-1][1:])
                    used.add(j)
                    changed = True
                    break
            merged.append(l)
        lines = merged
    return lines


def cities():
    with (RAW / 'sub-est2025_48.csv').open(encoding='latin-1') as f:
        pop = {'48' + r['PLACE']: (r['NAME'], int(r['POPESTIMATE2025']))
               for r in csv.DictReader(f) if r['SUMLEV'] == '162'}
    with zipfile.ZipFile(RAW / '2024_Gaz_place_national.zip') as z:
        text = z.read(z.namelist()[0]).decode('latin-1')
    rows = csv.DictReader(io.StringIO(text), delimiter='\t')
    coords = {}
    for r in rows:
        r = {k.strip(): v.strip() for k, v in r.items()}
        if r['USPS'] == 'TX':
            coords[r['GEOID']] = (float(r['INTPTLONG']), float(r['INTPTLAT']))
    places = sorted(((p, n, coords[g]) for g, (n, p) in pop.items() if g in coords), reverse=True)
    picked = []
    for p, name, (lon, lat) in places:
        x, y = project(lon, lat)
        near = min((math.hypot(x - c['x'], y - c['y']) for c in picked), default=1e9)
        # the largest cities, plus regional centers that are not next to a bigger pick
        if (p >= 900_000 and near > 30) or (p >= 95_000 and near > 120):
            picked.append(dict(name=re.sub(r' (city|town|village)$', '', name), pop=p, x=round(x, 1), y=round(y, 1)))
    return picked


# ---------- main
def main():
    home, candidates, by_county = returns()
    total, adult = population()

    rows, shapes = read_zip_shapes(RAW / 'cb_2024_us_county_500k.zip')
    counties = []
    for row, parts in zip(rows, shapes):
        if row['STATEFP'] != '48':
            continue
        fips = row['STATEFP'] + row['COUNTYFP']
        r = by_county.pop(norm_name(row['NAME']))
        polys = polygons(parts, tol=0.25)
        dem = sum(v for k, v in r['votes'].items() if party(candidates, k) == 'DEM')
        rep = sum(v for k, v in r['votes'].items() if party(candidates, k) == 'REP')
        oth = sum(r['votes'].values()) - dem - rep
        counties.append(dict(
            fips=fips, name=row['NAME'], area=round(int(row['ALAND']) / 1e6),
            pop=total[fips], adult=adult[fips], registered=r['registered'], ballots=r['ballots'],
            dem=dem, rep=rep, oth=oth, votes={str(k): v for k, v in r['votes'].items() if v},
            polys=[[quant(ring) for ring in p] for p in polys]))
    assert not by_county, f'unmatched SOS counties: {list(by_county)}'
    assert len(counties) == 254

    out = dict(
        race='Governor', election='November 3, 2026 general election',
        updated=home['LastUpdatedTime'],
        candidates=[dict(id=str(c['id']), name=c['name'], party=c['party'], votes=c['votes']) for c in candidates],
        counties=sorted(counties, key=lambda c: c['fips']),
        roads=roads(tol=0.5), cities=cities(),
        units='coordinates are EPSG:3083 Texas Centric Albers, 10 m integer units',
        sources=dict(
            results=SOS_RACE_URL,
            results_api='https://goelect.txelections.civixapps.com/api-ivis-system/api/s3/enr/election/countyInfo/53815',
            counties='https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_500k.zip',
            population='https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/totals/co-est2025-alldata.csv',
            adults='https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/asrh/cc-est2025-agesex-48.csv',
            roads='https://www2.census.gov/geo/tiger/TIGER2024/PRISECROADS/tl_2024_48_prisecroads.zip',
            places='https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/cities/totals/sub-est2025_48.csv'))
    OUT.write_text(json.dumps(out, separators=(',', ':')))
    s = Counter()
    for c in counties:
        for k in ('pop', 'adult', 'registered', 'ballots', 'dem', 'rep', 'oth'):
            s[k] += c[k]
    print(OUT.relative_to(ROOT), f'{OUT.stat().st_size / 1024:.0f} KB')
    print(dict(s))
    print('cities:', ', '.join(c['name'] for c in out['cities']))
    print('road lines:', len(out['roads']), 'points:', sum(len(l) // 2 for l in out['roads']))
    print('county points:', sum(len(r) // 2 for c in counties for p in c['polys'] for r in p))
    over = [c['name'] for c in counties if c['dem'] + c['rep'] + c['oth'] > c['adult']]
    print('counties with more governor votes than adults:', over)


def party(candidates, cid):
    return next(c['party'] for c in candidates if c['id'] == cid)


if __name__ == '__main__':
    main()

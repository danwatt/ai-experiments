#!/usr/bin/env python3
"""Build data/president.json from the raw downloads (run scripts/fetch.py first). Stdlib only.

    python3 scripts/build.py

Joins the Texas Legislative Council's 2024 general-election returns by VTD (voting
district, the census-based precinct units TLC reports results on) to the VTD shapes
and their 2020 Census population. Population is brought forward to July 1, 2024 with
each county's Census growth factor. Everything is in the VTD shapefile's projection,
NAD83 Texas Lambert Conformal Conic (EPSG:3081), stored as 10 m integers with each
ring delta-encoded to keep the file small.
"""
import csv, io, json, math, re, struct, zipfile
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / 'data' / 'raw'
OUT = ROOT / 'data' / 'president.json'
OFFICE = 'President'
VTD_TOL = 40.0      # metres: precinct border simplification (per shared arc)
ROAD_TOL = 500.0

# ---------- projection: Texas Lambert Conformal Conic (EPSG:3081), the VTD shapefile's own CRS
A, E2 = 6378137.0, 0.00669438002290
E = math.sqrt(E2)
LAT1, LAT2, LAT0, LON0 = map(math.radians, (27.416666666666667, 34.916666666666667, 31.166666666666667, -100.0))
FE = FN = 1_000_000.0


def _m(phi):
    s = math.sin(phi)
    return math.cos(phi) / math.sqrt(1 - E2 * s * s)


def _t(phi):
    s = math.sin(phi)
    return math.tan(math.pi / 4 - phi / 2) / ((1 - E * s) / (1 + E * s)) ** (E / 2)


_n = (math.log(_m(LAT1)) - math.log(_m(LAT2))) / (math.log(_t(LAT1)) - math.log(_t(LAT2)))
_F = _m(LAT1) / (_n * _t(LAT1) ** _n)
_rho0 = A * _F * _t(LAT0) ** _n


def project(lon, lat):
    rho = A * _F * _t(math.radians(lat)) ** _n
    theta = _n * (math.radians(lon) - LON0)
    return FE + rho * math.sin(theta), FN + _rho0 - rho * math.cos(theta)


# ---------- minimal shapefile + dbf readers
def read_dbf(data):
    n, header_len, rec_len = struct.unpack('<xxxxIHH', data[:12])
    fields, pos = [], 32
    while data[pos] != 0x0D:
        fields.append((data[pos:pos + 11].split(b'\0')[0].decode(), data[pos + 16]))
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
    pos = 100
    while pos < len(data):
        _, length = struct.unpack('>ii', data[pos:pos + 8])
        rec = data[pos + 8:pos + 8 + length * 2]
        pos += 8 + length * 2
        if struct.unpack('<i', rec[:4])[0] == 0:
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


# ---------- geometry
def simplify(points, tol):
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
        norm = math.hypot(dx, dy)
        best, idx = -1, -1
        for i in range(a + 1, b):
            px, py = points[i]
            d = abs(dy * px - dx * py + bx * ay - by * ax) / norm if norm else math.hypot(px - ax, py - ay)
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


# ---------- topology: precinct borders as shared arcs, each simplified once
# Neighboring precincts in the TLC shapefile share their border vertices exactly, so a border can be cut out
# once as an "arc" and simplified once: both precincts then keep the same simplified line, with no gaps or
# overlaps between them. Junctions (where three or more precincts meet, or the state edge begins) stay fixed.
Q = 100            # topology keys in centimetres
SHIFT = 28         # a point key is x << 28 | y, in cm (Texas fits in 2^28 cm)
JUNCTION = object()


def topology(shapes, tol):
    """Returns (arcs, geoms, ring_owner): arcs as lists of (x, y) metres; geoms[i] = polys of rings of arc refs
    (~k for arc k reversed); ring_owner lists, per arc, the record index of every ring that uses it."""
    key = lambda x, y: (round(x * Q) << SHIFT) | round(y * Q)
    recs = []
    for parts in shapes:
        rings = []
        for part in parts:
            r = [key(x, y) for x, y in part]
            r = [k for i, k in enumerate(r) if i == 0 or k != r[i - 1]]
            if len(r) > 1 and r[0] == r[-1]:
                r.pop()
            if len(r) >= 3:
                rings.append(r)
        pts = lambda r: [(k >> SHIFT, k & ((1 << SHIFT) - 1)) for k in r]
        outers = [r for r in rings if signed_area(pts(r)) < 0]  # shapefile outers are clockwise
        polys = [[o] for o in outers]
        for h in (r for r in rings if signed_area(pts(r)) > 0):
            hp = pts(h)
            mid = ((hp[0][0] + hp[1][0]) / 2, (hp[0][1] + hp[1][1]) / 2)
            for poly in polys:
                if inside(mid, pts(poly[0])):
                    poly.append(h)
                    break
        recs.append(polys)

    # a vertex is a junction when it doesn't always sit between the same two neighbors
    nb = {}
    for polys in recs:
        for poly in polys:
            for r in poly:
                n = len(r)
                for i, k in enumerate(r):
                    pair = (r[i - 1], r[(i + 1) % n])
                    v = nb.get(k)
                    if v is None:
                        nb[k] = pair
                    elif v is not JUNCTION and v != pair and v != pair[::-1]:
                        nb[k] = JUNCTION
    junction = {k for k, v in nb.items() if v is JUNCTION}
    del nb

    index, raw, owners = {}, [], []
    geoms = []
    for rec, polys in enumerate(recs):
        g = []
        for poly in polys:
            gp = []
            for r in poly:
                cut = [i for i, k in enumerate(r) if k in junction]
                if not cut:  # a ring touching nothing else at a junction: one closed arc from its lowest point
                    m = r.index(min(r))
                    pieces = [r[m:] + r[:m] + [r[m]]]
                else:
                    rr = r[cut[0]:] + r[:cut[0]] + [r[cut[0]]]
                    cut = [i - cut[0] if i >= cut[0] else i - cut[0] + len(r) for i in cut] + [len(r)]
                    pieces = [rr[a:b + 1] for a, b in zip(cut, cut[1:])]
                refs = []
                for piece in pieces:
                    t = tuple(piece)
                    if t in index:
                        a = index[t]
                        refs.append(a)
                    elif t[::-1] in index:
                        a = index[t[::-1]]
                        refs.append(~a)
                    else:
                        a = index[t] = len(raw)
                        raw.append(piece)
                        owners.append([])
                        refs.append(a)
                    owners[a].append(rec)
                gp.append(refs)
            g.append(gp)
        geoms.append(g)
    del index

    unkey = lambda k: ((k >> SHIFT) / Q, (k & ((1 << SHIFT) - 1)) / Q)
    raw = [[unkey(k) for k in arc] for arc in raw]

    def simp(arc):
        if arc[0] == arc[-1] and len(arc) > 3:  # closed: split at the point farthest from the start
            far = max(range(len(arc)), key=lambda i: math.hypot(arc[i][0] - arc[0][0], arc[i][1] - arc[0][1]))
            return simplify(arc[:far + 1], tol)[:-1] + simplify(arc[far:], tol)
        return simplify(arc, tol)

    arcs = [simp(a) for a in raw]
    ring_of = lambda refs, src: [p for j, ref in enumerate(refs) for p in (src[ref] if ref >= 0 else src[~ref][::-1])[(1 if j else 0):]][:-1]
    # a ring that collapses or loses most of its area keeps its full-detail arcs (shared with its neighbors)
    for _ in range(4):
        bad = 0
        for g in geoms:
            for gp in g:
                for refs in gp:
                    full, simple = ring_of(refs, raw), ring_of(refs, arcs)
                    a0, a1 = signed_area(full), signed_area(simple)
                    if len(set(simple)) < 3 or a0 * a1 <= 0 or abs(a1) < 0.5 * abs(a0):
                        for ref in refs:
                            k = ref if ref >= 0 else ~ref
                            if arcs[k] is not raw[k]:
                                arcs[k] = raw[k]
                                bad += 1
        if not bad:
            break
    return arcs, geoms, owners, sum(len(a) for a in raw)


def arcs_delta(arcs):
    """10 m integers as steps from the previous point, running on from one arc's last point into the next arc
    (so only the very first point is absolute); repeated points inside an arc are dropped, its ends kept."""
    out, px, py = [], 0, 0
    for arc in arcs:
        q = [(round(x / 10), round(y / 10)) for x, y in arc]
        q = [p for i, p in enumerate(q) if i in (0, len(q) - 1) or p != q[i - 1]]
        a = []
        for x, y in q:
            a += [x - px, y - py]
            px, py = x, y
        out.append(a)
    return out


def delta(ring):
    """10 m integers, the first point absolute and the rest as steps from the previous point."""
    out, px, py = [], 0, 0
    for x, y in ring:
        qx, qy = round(x / 10), round(y / 10)
        out += [qx - px, qy - py]
        px, py = qx, qy
    return out


def norm_name(s):
    return re.sub(r'[^A-Z0-9]', '', s.upper())


# ---------- sources
def returns():
    votes = defaultdict(Counter)
    cands = Counter()
    with zipfile.ZipFile(RAW / '2024-general-vtds-election-data.zip') as z:
        with z.open('2024_General_Election_Returns.csv') as f:
            for r in csv.DictReader(io.TextIOWrapper(f, encoding='latin-1')):
                if r['Office'] != OFFICE:
                    continue
                v = int(r['Votes'])
                votes[int(r['vtdkeyvalue'])][r['Party']] += v
                cands[(r['Name'], r['Party'])] += v
        with z.open('2024_General_Election_VRTO.csv') as f:
            vrto = {int(r['vtdkey']): (int(r['TotalVR'] or 0), int(r['TotalTO'] or 0))
                    for r in csv.DictReader(io.TextIOWrapper(f, encoding='latin-1'))}
    return votes, cands, vrto


def vtd_population():
    with zipfile.ZipFile(RAW / 'vtds_24pg_pop.zip') as z:
        text = z.read(z.namelist()[0]).decode('latin-1')
    return {int(r['VTDKEY']): (int(r['total']), int(r['vap'])) for r in csv.DictReader(io.StringIO(text))}


def county_estimates():
    """Census estimates for July 1, 2024 by county: everyone, and adults 18+."""
    with (RAW / 'co-est2025-alldata.csv').open(encoding='latin-1') as f:
        rows = [r for r in csv.DictReader(f) if r['STATE'] == '48' and r['SUMLEV'] == '050']
    total = {r['COUNTY']: int(r['POPESTIMATE2024']) for r in rows}
    names = {r['COUNTY']: r['CTYNAME'].removesuffix(' County') for r in rows}
    with (RAW / 'cc-est2025-agesex-48.csv').open(encoding='latin-1') as f:
        adult = {r['COUNTY']: int(r['AGE18PLUS_TOT']) for r in csv.DictReader(f) if r['YEAR'] == '6'}  # YEAR 6 = July 1, 2024
    assert len(total) == len(adult) == 254
    return total, adult, names


def roads():
    rows, shapes = read_zip_shapes(RAW / 'tl_2024_48_prisecroads.zip')
    lines = []
    for row, parts in zip(rows, shapes):
        if row['MTFCC'] != 'S1100':
            continue
        for part in parts:
            line = simplify([project(*pt) for pt in part], ROAD_TOL)
            if len(line) >= 2:
                lines.append(delta(line))
    return lines


def cities():
    with (RAW / 'sub-est2025_48.csv').open(encoding='latin-1') as f:
        pop = {'48' + r['PLACE']: (r['NAME'], int(r['POPESTIMATE2024']))
               for r in csv.DictReader(f) if r['SUMLEV'] == '162'}
    with zipfile.ZipFile(RAW / '2024_Gaz_place_national.zip') as z:
        text = z.read(z.namelist()[0]).decode('latin-1')
    coords = {}
    for r in csv.DictReader(io.StringIO(text), delimiter='\t'):
        r = {k.strip(): v.strip() for k, v in r.items()}
        if r['USPS'] == 'TX':
            coords[r['GEOID']] = (float(r['INTPTLONG']), float(r['INTPTLAT']))
    picked = []
    for p, name, (lon, lat) in sorted(((p, n, coords[g]) for g, (n, p) in pop.items() if g in coords), reverse=True):
        x, y = project(lon, lat)
        near = min((math.hypot(x - c['x'] * 10, y - c['y'] * 10) for c in picked), default=1e12)
        if (p >= 900_000 and near > 30_000) or (p >= 95_000 and near > 120_000):
            picked.append(dict(name=re.sub(r' (city|town|village)$', '', name), pop=p, x=round(x / 10), y=round(y / 10)))
    return picked


# ---------- main
def main():
    votes, cands, vrto = returns()
    pop2020 = vtd_population()
    est_total, est_adult, county_names = county_estimates()
    # bring each VTD's 2020 count forward with its county's growth: county 2024 estimate / county 2020 Census sum
    sum20, sumvap20 = Counter(), Counter()
    rows, shapes = read_zip_shapes(RAW / 'vtds_24pg.zip')
    for row in rows:
        p20, a20 = pop2020[int(float(row['VTDKEY']))]
        sum20[f'{int(row["CNTY"]):03d}'] += p20
        sumvap20[f'{int(row["CNTY"]):03d}'] += a20
    grow = {c: est_total[c] / sum20[c] for c in est_total}
    grow_adult = {c: est_adult[c] / sumvap20[c] for c in est_adult}

    assert len(rows) == len(votes) == len(pop2020), (len(rows), len(votes), len(pop2020))
    cols = defaultdict(list)
    seen = set()
    for row, parts in zip(rows, shapes):
        key = int(float(row['VTDKEY']))  # the one statewide VTD id all three TLC files share
        assert key not in seen, key
        seen.add(key)
        v = votes[key]
        p20, a20 = pop2020[key]
        fips = f'{int(row["CNTY"]):03d}'  # TLC's CNTY is the county FIPS code without the state
        reg, to = vrto.get(key, (0, 0))
        cols['key'].append(key)
        cols['county'].append(fips)
        cols['vtd'].append(row['VTD'])
        cols['pop'].append(round(p20 * grow[fips]))
        cols['adult'].append(round(a20 * grow_adult[fips]))
        cols['pop2020'].append(p20)
        cols['adult2020'].append(a20)
        cols['area'].append(round(float(row['Shape_area']) / 1e6, 4))  # km², from the unsimplified outline
        cols['registered'].append(reg)
        cols['turnout'].append(to)
        cols['dem'].append(v['D'])
        cols['rep'].append(v['R'])
        cols['oth'].append(sum(v.values()) - v['D'] - v['R'])
    assert seen == set(votes) == set(pop2020), 'VTD keys differ between shapes, returns and population'

    arcs, geoms, owners, raw_points = topology(shapes, VTD_TOL)
    cols['geom'] = geoms
    # county borders are the arcs on the state's edge (one user) or between precincts of two counties
    county_arcs = defaultdict(list)
    for k, users in enumerate(owners):
        cs = {cols['county'][u] for u in users}
        if len(users) == 1 or len(cs) > 1:
            for c in cs:
                county_arcs[c].append(k)

    # county totals, for the table and county search
    counties = {}
    for i, fips in enumerate(cols['county']):
        c = counties.setdefault(fips, Counter(fips=0))
        for k in ('pop', 'adult', 'pop2020', 'registered', 'turnout', 'dem', 'rep', 'oth'):
            c[k] += cols[k][i]
        c['vtds'] += 1
    assert len(counties) == 254
    county_list = [dict(fips='48' + f, name=county_names[f], **{k: v for k, v in c.items() if k != 'fips'}, arcs=county_arcs[f])
                   for f, c in sorted(counties.items())]
    # the county growth factor must reproduce each county's 2024 estimate (to rounding)
    for c in county_list:
        assert abs(c['pop'] - est_total[c['fips'][2:]]) <= c['vtds'], (c['name'], c['pop'], est_total[c['fips'][2:]])

    party = {'D': 'DEM', 'R': 'REP', 'G': 'GRN', 'L': 'LIB', 'W': 'W'}
    out = dict(
        race='President', election='November 5, 2024 general election',
        candidates=[dict(name=n, party=party.get(p, p), votes=v) for (n, p), v in cands.most_common()],
        units=('EPSG:3081 Texas Lambert Conformal Conic, 10 m integers. arcs are delta-encoded, each continuing from the end of the one before; '
               'a precinct ring lists arc indices in order, ~k meaning arc k reversed; consecutive arcs share their end point'),
        arcs=arcs_delta(arcs),
        vtds={k: v for k, v in cols.items() if k not in ('key', 'pop2020', 'adult2020')} | {'key': cols['key']},
        counties=county_list, roads=roads(), cities=cities(),
        sources=dict(
            returns='https://data.capitol.texas.gov/dataset/comprehensive-election-datasets-compressed-format',
            vtds='https://data.capitol.texas.gov/dataset/vtds',
            population='https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/totals/co-est2025-alldata.csv',
            adults='https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/asrh/cc-est2025-agesex-48.csv'))
    OUT.write_text(json.dumps(out, separators=(',', ':')))

    s = Counter()
    for k in ('pop', 'adult', 'pop2020', 'registered', 'turnout', 'dem', 'rep', 'oth'):
        s[k] = sum(cols[k])
    print(OUT.relative_to(ROOT), f'{OUT.stat().st_size / 1e6:.1f} MB')
    print(dict(s))
    print('candidates:', out['candidates'])
    print('vtds:', len(cols['key']), 'empty geometry:', sum(1 for g in cols['geom'] if not g))
    print(f'arcs: {len(arcs)}, points {raw_points} -> {sum(len(a) for a in arcs)} after simplifying at {VTD_TOL:g} m')
    over = sum(1 for i in range(len(cols['key'])) if cols['dem'][i] + cols['rep'][i] + cols['oth'][i] > cols['adult'][i])
    print('vtds with more presidential votes than estimated adults:', over)
    print('cities:', ', '.join(c['name'] for c in out['cities']))


if __name__ == '__main__':
    main()

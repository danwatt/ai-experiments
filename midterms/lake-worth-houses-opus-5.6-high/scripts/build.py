#!/usr/bin/env python3
"""Build data/map.json and data/homes.bin.gz from .raw/ (run scripts/fetch.py first).

    python3 scripts/build.py [--report]

Needs shapely 2 (`uv run --with shapely scripts/build.py` if it isn't installed).

1. Takes the 2026 precincts that touch a circle 5 miles around Lake Worth's city point.
2. Keeps the OpenStreetMap buildings in them that are homes (see `kind_of`), and estimates
   how many homes each apartment building or duplex holds.
3. Cuts buildings with several homes into that many pieces, so each home can have its own color.
4. Adds each precinct's official vote counts and registered voters.

No colors are decided here. The page deals them at random each time it loads.

Coordinates are metres east and north of the city point. --report lists every precinct's counts.
"""
import array, gzip, json, math, struct, sys, warnings, zipfile
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from shapely import STRtree
from shapely.affinity import rotate
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import linemerge, polygonize, unary_union

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / '.raw'
CENTER = (-97.4450200, 32.8048507)   # OpenStreetMap node 151432956, place=village, name=Lake Worth
RADIUS = 5 * 1609.344

# Races on the page: key, contest name(s) as Clarity spells them, label.
RACES = [
    ('gov', 'Governor', 'Governor'),
    ('sen', 'United States Senator', 'U.S. Senate'),
    ('house', 'United States Representative, District ', 'U.S. House'),
    ('ltgov', 'Lieutenant Governor', 'Lieutenant governor'),
    ('ag', 'Attorney General', 'Attorney general'),
    ('judge', 'County Judge', 'County judge'),
]

warnings.filterwarnings('ignore', message='.*oriented_envelope')   # a side that runs due north divides by zero, harmlessly

# ---------- what counts as a home
HOUSE = {'house', 'detached', 'bungalow', 'farm', 'cabin'}
SKIP_TAGS = {'amenity', 'shop', 'office', 'tourism', 'leisure', 'man_made', 'aeroway', 'military', 'industrial',
             'craft', 'healthcare', 'brand', 'religion', 'government', 'historic', 'railway', 'power'}
NOT_HOMES = {'landuse': {'commercial', 'retail', 'industrial', 'railway', 'religious', 'cemetery', 'recreation_ground',
                         'military', 'landfill', 'quarry', 'garages', 'education', 'institutional'},
             'leisure': {'park', 'golf_course', 'nature_reserve'},
             'amenity': {'school', 'college', 'hospital', 'place_of_worship'},
             'aeroway': {'aerodrome'}}
MIN_AREA, MAX_AREA = 55, 600       # m² of ground floor, for buildings tagged only building=yes
FLAT_AREA, FLAT_USE = 85, .85      # m² of an average apartment, and the share of a floor that is apartments
ATTACHED_AREA = 130                # m² of ground floor per home in a duplex or row

# ---------- projections
A, E2 = 6378137.0, 0.00669438002290
_E = math.sqrt(E2)
_p = math.radians(CENTER[1])
KX = math.pi / 180 * A * math.cos(_p) / math.sqrt(1 - E2 * math.sin(_p) ** 2)
KY = math.pi / 180 * A * (1 - E2) / (1 - E2 * math.sin(_p) ** 2) ** 1.5


def local(lon, lat):
    return (lon - CENTER[0]) * KX, (lat - CENTER[1]) * KY


# Texas Lambert Conformal Conic (EPSG:3081), the precinct file's own system, back to degrees
_L1, _L2, _L0, _M0 = map(math.radians, (27.41666666666667, 34.91666666666666, 31.16666666666667, -100.0))
_m = lambda p: math.cos(p) / math.sqrt(1 - E2 * math.sin(p) ** 2)
_t = lambda p: math.tan(math.pi / 4 - p / 2) / ((1 - _E * math.sin(p)) / (1 + _E * math.sin(p))) ** (_E / 2)
_n = (math.log(_m(_L1)) - math.log(_m(_L2))) / (math.log(_t(_L1)) - math.log(_t(_L2)))
_F = _m(_L1) / (_n * _t(_L1) ** _n)
_r0 = A * _F * _t(_L0) ** _n


def unproject(x, y):
    x, y = x - 1e6, _r0 - (y - 1e6)
    t = (math.hypot(x, y) / (A * _F)) ** (1 / _n)
    p = math.pi / 2 - 2 * math.atan(t)
    for _ in range(6):
        p = math.pi / 2 - 2 * math.atan(t * ((1 - _E * math.sin(p)) / (1 + _E * math.sin(p))) ** (_E / 2))
    return math.degrees(math.atan2(x, y) / _n + _M0), math.degrees(p)


# ---------- precincts
def precincts(circle):
    with zipfile.ZipFile(RAW / 'precincts26p.zip') as z:
        dbf, shp = z.read('Precincts26P.dbf'), z.read('Precincts26P.shp')
    n, head, size = struct.unpack('<xxxxIHH', dbf[:12])
    fields, pos, off = {}, 32, 1
    while dbf[pos] != 0x0D:
        fields[dbf[pos:pos + 11].split(b'\0')[0].decode()] = (off, dbf[pos + 16])
        off += dbf[pos + 16]
        pos += 32
    out, pos = {}, 100
    for i in range(n):
        row = {k: dbf[head + i * size + o:head + i * size + o + w].decode('latin-1').strip() for k, (o, w) in fields.items()}
        length = struct.unpack('>i', shp[pos + 4:pos + 8])[0] * 2
        rec, pos = shp[pos + 8:pos + 8 + length], pos + 8 + length
        if int(float(row['CNTY'])) not in (439, 367):   # Tarrant, and Parker in case the circle reaches it
            continue
        parts, points = struct.unpack('<ii', rec[36:44])
        starts = [*struct.unpack(f'<{parts}i', rec[44:44 + 4 * parts]), points]
        xy = struct.unpack(f'<{2 * points}d', rec[44 + 4 * parts:44 + 4 * parts + 16 * points])
        poly = None
        for a, b in zip(starts, starts[1:]):   # even-odd: a ring inside another is a hole
            ring = Polygon([local(*unproject(xy[2 * j], xy[2 * j + 1])) for j in range(a, b)]).buffer(0)
            poly = ring if poly is None else poly.symmetric_difference(ring)
        if poly.intersects(circle):
            assert int(float(row['CNTY'])) == 439, 'the circle reaches Parker County, which has no results here'
            out[row['PREC'].lstrip('0')] = poly
    return dict(sorted(out.items()))


def results(ids):
    """Registered voters and ballots, and [R, D, other] per race. Checks the county totals add up."""
    people, votes, names = {}, {k: {} for k, *_ in RACES}, {}
    with zipfile.ZipFile(RAW / 'detailxml.zip').open('detail.xml') as f:
        stamp = None
        for _, e in ET.iterparse(f):
            if e.tag == 'Timestamp':
                stamp = e.text
            elif e.tag == 'VoterTurnout':
                for p in e.iter('Precinct'):
                    # '4285 - L01' and such are limited and federal-only ballots, counted apart. They belong to 4285.
                    had = people.get(name := p.get('name').split(' - ')[0], (0, 0))
                    people[name] = (had[0] + int(p.get('totalVoters')), had[1] + int(p.get('ballotsCast')))
                assert tuple(map(sum, zip(*people.values()))) == (int(e.get('totalVoters')), int(e.get('ballotsCast')))
            elif e.tag == 'Contest':
                title = e.get('text')
                race = next((k for k, t, _ in RACES if title == t or (t.endswith(' ') and title.startswith(t))), None)
                if race:
                    for c in e.findall('Choice'):
                        side = {'REP': 0, 'DEM': 1}.get(c.get('party'), 2)
                        where = title.rsplit(' ', 1)[-1] if race == 'house' else ''
                        if side < 2:
                            names.setdefault(race, {}).setdefault(where, [None, None])[side] = c.get('text')
                        counted = 0
                        for p in c.iter('Precinct'):
                            v = int(p.get('votes'))
                            counted += v
                            votes[race].setdefault(p.get('name').split(' - ')[0], [0, 0, 0, set()])[side] += v
                            if v and where:
                                votes[race][p.get('name').split(' - ')[0]][3].add(where)
                        assert counted == int(c.get('totalVotes')), (title, c.get('text'), counted)
                e.clear()
    missing = [i for i in ids if i not in people or i not in votes['gov']]
    assert not missing, f'no results for {missing}'
    assert all(sum(v[:3]) <= people[i][1] for race in votes.values() for i, v in race.items()), 'more votes than ballots'
    return stamp, people, votes, names


# ---------- OpenStreetMap
def elements(name):
    return json.loads((RAW / name).read_bytes())['elements']


def line(geometry):
    return [local(p['lon'], p['lat']) for p in geometry if p]


def area(e):
    """An element's polygon, or None. Relations join their member lines; inner rings are holes."""
    if e['type'] == 'way':
        pts = line(e.get('geometry', []))
        return Polygon(pts).buffer(0) if len(pts) > 3 and pts[0] == pts[-1] else None
    rings = defaultdict(list)
    for m in e.get('members', []):
        if m['type'] == 'way' and len(pts := line(m.get('geometry') or [])) > 1:
            rings['inner' if m.get('role') == 'inner' else 'outer'].append(LineString(pts))
    shapes = {k: unary_union(list(polygonize(unary_union(v)))) for k, v in rings.items()}
    if 'outer' not in shapes:
        return None
    return shapes['outer'].difference(shapes['inner']) if 'inner' in shapes else shapes['outer']


def number(text):
    try:
        return float(text)
    except (TypeError, ValueError):
        return None


def kind_of(tags, size):
    """'house', 'mobile', 'attached' or 'flats' from the tags; 'unsorted' for building=yes; None if not a home."""
    b = tags['building']
    if b in HOUSE:
        return 'house' if size >= 30 else None
    if b == 'static_caravan':
        return 'mobile'
    if b in ('terrace', 'semidetached_house'):
        return 'attached'
    if b == 'apartments':
        return 'flats'
    if b == 'residential':
        return 'flats' if size > 400 else 'house' if size >= MIN_AREA else None
    if b == 'yes' and not SKIP_TAGS & tags.keys() and 'name' not in tags:
        return 'unsorted'
    return None


def homes_in(kind, tags, size):
    flats = number(tags.get('building:flats'))
    if flats and flats >= 1:
        return int(flats)
    levels = number(tags.get('building:levels'))
    if kind == 'flats':
        return max(2, round(size * (levels or 2) * FLAT_USE / FLAT_AREA))
    if kind == 'attached':
        return max(1, round(size / ATTACHED_AREA))
    return 1


def sort_buildings(ids, shapes, log):
    tree = STRtree([shapes[i] for i in ids])
    found = []
    for e in elements('osm-buildings.json'):
        poly = area(e)
        if poly is None or poly.is_empty:
            continue
        kind = kind_of(e['tags'], poly.area)
        if kind is None:
            log['not a home: ' + ('other tags' if e['tags']['building'] == 'yes' else 'tagged')] += 1
            continue
        c = poly.centroid
        hit = tree.query(c, predicate='within')
        if len(hit):
            found.append([ids[hit[0]], kind, e['tags'], poly, c])

    # building=yes: judge by size, by what the ground is used for, and by the nearest street
    ground = [(a, 'landuse' in e['tags'] and e['tags']['landuse'] == 'residential') for e in elements('osm-landuse.json')
              if (any(e['tags'].get(k) in v for k, v in NOT_HOMES.items()) or 'military' in e['tags']
                  or e['tags'].get('landuse') == 'residential') and (a := area(e)) is not None and not a.is_empty]
    bad, good = [g for g, r in ground if not r], [g for g, r in ground if r]
    badtree, goodtree = STRtree(bad), STRtree(good)
    roads = [(LineString(line(e['geometry'])), e['tags']['highway']) for e in elements('osm-roads.json')]
    roadtree = STRtree([r for r, _ in roads])
    pts = [f[4] for f in found]
    near = roadtree.query_nearest(pts, all_matches=False, return_distance=True)
    street = dict(zip(near[0][0].tolist(), zip(near[0][1].tolist(), near[1].tolist())))
    everyone = STRtree(pts)
    keep = []
    for i, (pid, kind, tags, poly, c) in enumerate(found):
        if kind == 'unsorted':
            size, addressed = poly.area, 'addr:housenumber' in tags
            why = None
            road, dist = street[i]
            if size < MIN_AREA:
                why = 'shed-sized'
            elif size > MAX_AREA:
                # on residential land, a long narrow one is an apartment block and the rest are mansions
                short, long = sides(poly)
                if size > 2500 or not len(goodtree.query(c, predicate='within')):
                    why = 'too big for a house'
                elif long > 2.2 * short and short < 18:
                    kind = 'flats'
                elif size > 1500:
                    why = 'too big for a house'
            elif len(badtree.query(c, predicate='within')):
                why = 'on commercial, school, park or airfield land'
            elif not addressed and roads[road][1].split('_')[0] in ('motorway', 'trunk', 'primary') \
                    and not len(goodtree.query(c, predicate='within')):
                why = 'fronts a highway'
            elif not addressed and size < 110:
                # a garage or shed: a bigger building close by stands between it and the street
                for j in everyone.query(c.buffer(30)):
                    if j != i and found[j][3].area > size * 1.2 and street[j][0] == road and street[j][1] < dist - 10 \
                            and pts[j].distance(c) < 30:
                        why = 'behind a house'
                        break
            if why:
                log['building=yes, ' + why] += 1
                continue
            kind = 'flats' if kind == 'flats' else 'guess'
        keep.append((pid, kind, tags, poly))
    return keep


def sides(poly):
    c = list(poly.minimum_rotated_rectangle.exterior.coords)
    return sorted((math.dist(c[0], c[1]), math.dist(c[1], c[2])))


def split(poly, n):
    """Cut a building into n homes on a grid along its long side. Returns [(polygon, home number)] and the count."""
    hull = poly.minimum_rotated_rectangle
    c = list(hull.exterior.coords)
    a, b = max(((c[i], c[i + 1]) for i in range(2)), key=lambda s: math.dist(*s))
    angle = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
    flat = rotate(poly, -angle, origin=(0, 0))
    x0, y0, x1, y1 = flat.bounds
    best = None
    for rows in range(1, 1 + max(1, min(n, math.ceil((y1 - y0) / 4)))):
        cols = max(1, round(n / rows * (x1 - x0) * (y1 - y0) / flat.area))
        for cc in {cols, max(1, round(n / rows))}:
            w, h = (x1 - x0) / cc, (y1 - y0) / rows
            score = abs(math.log(w / h)) + 3 * abs(math.log(max(1, cc * rows * flat.area / ((x1 - x0) * (y1 - y0))) / n))
            if best is None or score < best[0]:
                best = (score, rows, cc)
    _, rows, cols = best
    w, h = (x1 - x0) / cols, (y1 - y0) / rows
    cells = []
    for r in range(rows):
        for q in range(cols):
            cut = flat.intersection(box(x0 + q * w, y0 + r * h, x0 + (q + 1) * w, y0 + (r + 1) * h))
            for g in getattr(cut, 'geoms', [cut]):
                if g.geom_type == 'Polygon' and g.area > 1:
                    cells.append(g)
    cells.sort(key=lambda g: -g.area)
    # the n largest pieces are homes; the scraps join the nearest one
    homes = cells[:n]
    out = [(g, i) for i, g in enumerate(homes)]
    for g in cells[n:]:
        out.append((g, min(range(len(homes)), key=lambda i: homes[i].distance(g) * 100 + homes[i].centroid.distance(g.centroid))))
    return [(rotate(g, angle, origin=(0, 0)), i) for g, i in out], len(homes)


# ---------- output
def delta(points, scale=1):
    """[x0, y0, dx, dy, ...] as whole numbers."""
    out, px, py = [], 0, 0
    for i, (x, y) in enumerate(points):
        x, y = round(x * scale), round(y * scale)
        if i and (x, y) == (px, py):
            continue
        out += [x - px, y - py]
        px, py = x, y
    return out


def rings(geom, tol=0, least=0):
    geom = geom.simplify(tol) if tol else geom
    return [delta(r.coords) for p in getattr(geom, 'geoms', [geom]) if p.geom_type == 'Polygon' and p.area >= least
            for r in (p.exterior, *p.interiors)]


STEP, PLACE, TURNS = .25, .5, 128   # metres per wall unit, metres per position unit, angles in a quarter turn
CLOSE = .88                          # how much of an outline a simpler one must share (overlap / union)


def turn(points, angle):
    c, s = math.cos(angle), math.sin(angle)
    return [(x * c - y * s, x * s + y * c) for x, y in points]


def overlap(a, b):
    both = a.intersection(b).area
    return both / (a.area + b.area - both)


def squared(poly):
    """A simpler outline with square corners: (angle, corners in STEPs on turned axes), or None if none is close.

    Tries a plain rectangle first, then the outline with every wall pulled onto one of two directions.
    Corners start with a move in y, then x, and so on.
    """
    ring = list(poly.exterior.coords)[:-1]
    east = north = 0
    for (x, y), (x2, y2) in zip(ring, ring[1:] + ring[:1]):   # the walls' main direction, a quarter turn apart being the same
        long, t = math.hypot(x2 - x, y2 - y), 4 * math.atan2(y2 - y, x2 - x)
        east, north = east + long * math.cos(t), north + long * math.sin(t)
    angle = round(math.atan2(north, east) / (2 * math.pi) * TURNS) % TURNS
    flat = Polygon(turn(ring, -angle * math.pi / 2 / TURNS))
    if not flat.is_valid:
        return None

    x0, y0, x1, y1 = flat.bounds
    wide, high, c = x1 - x0, y1 - y0, flat.centroid
    fill, best = flat.area / (wide * high), (0, [])
    for fx, fy in ((fill ** .5, fill ** .5), (1, fill), (fill, 1)):   # same area, trimmed on both sides or one
        w, h = max(1, round(wide * fx / STEP)), max(1, round(high * fy / STEP))
        for cx, cy in ((c.x, c.y), ((x0 + x1) / 2, (y0 + y1) / 2)):
            x, y = round(cx / STEP - w / 2), round(cy / STEP - h / 2)
            share = overlap(box(x * STEP, y * STEP, (x + w) * STEP, (y + h) * STEP), flat)
            best = max(best, (share, [(x, y), (x, y + h), (x + w, y + h), (x + w, y)]))
    if best[0] >= CLOSE:
        return angle, best[1], best[0]

    q = list(flat.simplify(.8).exterior.coords)
    walls = []   # [runs in x?, its y or x, length], neighbours in one direction joined
    for (x, y), (x2, y2) in zip(q, q[1:]):
        level = abs(x2 - x) >= abs(y2 - y)
        walls.append([level, (y + y2) / 2 if level else (x + x2) / 2, abs(x2 - x) if level else abs(y2 - y)])
    joined = []
    for w in walls:
        if joined and joined[-1][0] == w[0]:
            last = joined[-1]
            last[1:] = [(last[1] * last[2] + w[1] * w[2]) / (last[2] + w[2]), last[2] + w[2]]
        else:
            joined.append(w)
    if len(joined) > 2 and joined[0][0] == joined[-1][0]:
        w, first = joined.pop(), joined[0]
        first[1:] = [(first[1] * first[2] + w[1] * w[2]) / (first[2] + w[2]), first[2] + w[2]]
    if len(joined) < 4 or len(joined) % 2:
        return None
    if not joined[0][0]:
        joined.append(joined.pop(0))
    at = [round(w[1] / STEP) for w in joined]   # y, x, y, x, ...
    corners = [(at[(i + 1) % len(at)], v) if i % 2 == 0 else (v, at[(i + 1) % len(at)]) for i, v in enumerate(at)]
    shape = Polygon([(x * STEP, y * STEP) for x, y in corners])
    if len(at) > 126 or not shape.is_valid or (share := overlap(shape, flat)) < CLOSE:
        return None
    return angle, corners, share


def encode(poly):
    """One piece as (corner count, angle or None, x, y, numbers, overlap). See write_homes."""
    poly = poly.simplify(.3)
    if (s := squared(poly)):
        angle, v, share = s
        walls = [(b[0] - a[0]) + (b[1] - a[1]) for a, b in zip(v[:-2], v[1:-1])]   # the last two follow from the rest
        if all(-128 < w < 128 for w in walls):
            middle = ((v[0][0] + v[2][0]) / 2 * STEP, (v[0][1] + v[2][1]) / 2 * STEP)
            (x, y), = turn([middle], angle * math.pi / 2 / TURNS)
            return len(v), angle, round(x / PLACE), round(y / PLACE), walls, share
    for tol in (.4, .8, 1.5, 3):
        ring = list(poly.simplify(tol).exterior.coords)[:-1]
        x, y = round(ring[0][0] / PLACE), round(ring[0][1] / PLACE)
        ring = [(round((a - x * PLACE) / STEP), round((b - y * PLACE) / STEP)) for a, b in ring]
        ring[0] = (0, 0)
        moves = []
        for (a, b), (a2, b2) in zip(ring, ring[1:]):
            n = max(1, math.ceil(max(abs(a2 - a), abs(b2 - b)) / 127))   # a long wall takes several moves
            stops = [(round(a + (a2 - a) * i / n), round(b + (b2 - b) * i / n)) for i in range(n + 1)]
            moves += [(q[0] - p[0], q[1] - p[1]) for p, q in zip(stops, stops[1:])]
        if len(moves) < 127:
            return len(moves) + 1, None, x, y, [v for m in moves for v in m], 1
    raise ValueError('outline too detailed')


def write_homes(homes):
    """data/homes.bin.gz: every piece's outline.

    'HOM2', pieces, walls, moves, homes (uint32), then one array per property, so like sits beside like for gzip:
      x low bytes, x high, y low, y high   middle of corners 1 and 3, in PLACEs, as the change from the piece before (wraps at 16 bits)
      corners (uint8)                      plus 128 for an outline without square corners
      start (uint8)                        1 a home of its own, 2 a home that shares its building, 0 more of the home before it
      angle (uint8)                        square-cornered pieces only: how far its walls are turned, in 128ths of 90 degrees
      walls (int8)                         square-cornered pieces only: corners - 2 wall lengths in STEPs, along y, x, y, ...
      moves (int8 pairs)                   other pieces only: corners - 1 moves in STEPs, from corner 1, which is at x, y
    Homes are in precinct order, so map.json gives each precinct a first home and a count.
    """
    stats, first, total, pieces, start = defaultdict(Counter), {}, 0, [], bytearray()
    for pid, kind, tags, poly in homes:
        poly = max(getattr(poly, 'geoms', [poly]), key=lambda g: g.area)
        n = homes_in(kind, tags, poly.area)
        parts, n = split(poly, n) if n > 1 else ([(poly, 0)], 1)
        first.setdefault(pid, total)
        total += n
        stats[pid].update({kind: 1, 'buildings': 1, 'homes': n, 'shared': n if n > 1 else 0})
        last = None
        for g, home in sorted(parts, key=lambda p: p[1]):
            start.append(0 if home == last else 2 if n > 1 else 1)
            last = home
            pieces.append(g)
    with ProcessPoolExecutor() as pool:
        coded = list(pool.map(encode, pieces, chunksize=1000))
    corners, angles, walls, moves = bytearray(), bytearray(), array.array('b'), array.array('b')
    xs, ys, px, py = [], [], 0, 0
    for n, angle, x, y, numbers, _ in coded:
        corners.append(n if angle is not None else n + 128)
        if angle is not None:
            angles.append(angle)
        (moves if angle is None else walls).extend(numbers)
        xs.append((x - px) & 0xffff)
        ys.append((y - py) & 0xffff)
        px, py = x, y
    assert max(map(abs, (v for c in coded for v in c[2:4]))) < 32768 and sum(s > 0 for s in start) == total
    body = struct.pack('<4sIIII', b'HOM2', len(coded), len(walls), len(moves), total)
    for v in (xs, ys):
        body += bytes(a & 255 for a in v) + bytes(a >> 8 for a in v)
    body += corners + start + angles + walls.tobytes() + moves.tobytes()
    (ROOT / 'data' / 'homes.bin.gz').write_bytes(gzip.compress(body, 9, mtime=0))
    kinds = Counter('rectangle' if c[0] == 4 and c[1] is not None else 'square corners' if c[1] is not None else 'other' for c in coded)
    print(f"{len(coded):,} outlines: {dict(kinds)}, sharing {sum(c[5] for c in coded) / len(coded):.1%} of the original on average")
    return stats, first


def base_map(study):
    """Water, parks, runways, roads and place names, in whole metres."""
    frame = box(*study.bounds).buffer(9000, join_style='mitre')
    near = box(*study.bounds).buffer(300, join_style='mitre')
    context, ground = elements('osm-context.json'), elements('osm-landuse.json')
    water = [a for e in context if e['tags'].get('natural') == 'water' and (a := area(e)) is not None and a.area > 4000]
    water = unary_union([w for w in water if w.area > 60000 or w.intersects(near)]).intersection(frame)
    parks = unary_union([a for e in ground if e['tags'].get('leisure') in ('park', 'golf_course', 'nature_reserve')
                         and (a := area(e)) is not None]).intersection(near).difference(water)
    runways = [delta(LineString(line(e['geometry'])).coords) for e in ground
               if e['tags'].get('aeroway') == 'runway' and e['type'] == 'way' and e['geometry'][0] != e['geometry'][-1]]
    rivers = unary_union([LineString(line(e['geometry'])) for e in context if e['tags'].get('waterway') == 'river'])
    groups = defaultdict(list)
    level = {'motorway': 0, 'trunk': 0, 'primary': 1, 'secondary': 2, 'tertiary': 3}
    for e in context:
        h = e['tags'].get('highway', '')
        if h in ('motorway', 'trunk', 'primary', 'secondary'):
            groups[level[h], e['tags'].get('ref', '') if level[h] < 2 else '', e['tags'].get('name', '')].append(LineString(line(e['geometry'])))
    for e in elements('osm-roads.json'):
        h = e['tags']['highway']
        if h not in ('motorway', 'trunk', 'primary', 'secondary'):
            groups[level.get(h, 4), '', e['tags'].get('name', '') if level.get(h, 4) == 3 else ''].append(LineString(line(e['geometry'])))
    roads = [[] for _ in range(5)]   # each road: [label, line, line, ...]
    for (lv, ref, name), lines in sorted(groups.items()):
        merged = linemerge(lines) if len(lines) > 1 else lines[0]
        merged = merged.intersection(frame).simplify(3 if lv < 3 else 1.5)
        parts = [delta(g.coords) for g in getattr(merged, 'geoms', [merged]) if g.geom_type == 'LineString']
        if parts:
            roads[lv].append([ref.split(';')[0] or name, *parts])
    order = {'city': 0, 'town': 1, 'village': 1}
    places = sorted([order[e['tags']['place']], e['tags']['name'], *map(round, local(e['lon'], e['lat']))] for e in context
                    if e['type'] == 'node' and e['tags'].get('place') in order and 'name' in e['tags']
                    and frame.contains(Point(local(e['lon'], e['lat']))))
    # names for the big lakes and the airfields
    marks = []
    for e, big, kind in [(e, 8e5, 'water') for e in context if e['tags'].get('natural') == 'water'] + \
                        [(e, 5e5, 'field') for e in ground if e['tags'].get('aeroway') == 'aerodrome']:
        if 'name' in e['tags'] and (a := area(e)) is not None and a.area > big and a.intersects(frame):
            at = a.intersection(frame).representative_point()
            marks.append([kind, e['tags']['name'], round(at.x), round(at.y)])
    return {'marks': marks, 'water': rings(water, 4, 1500), 'parks': rings(parks, 3, 3000), 'runways': runways,
            'rivers': [delta(g.coords) for g in getattr(rivers.intersection(frame).simplify(5), 'geoms', []) if g.geom_type == 'LineString'],
            'roads': roads, 'places': places}


def main():
    log = Counter()
    shapes = precincts(Point(0, 0).buffer(RADIUS, 256))
    ids = list(shapes)
    stamp, people, votes, names = results(ids)
    homes = sort_buildings(ids, shapes, log)
    homes.sort(key=lambda h: (ids.index(h[0]), h[3].centroid.x // 200, h[3].centroid.y))
    stats, first = write_homes(homes)
    study = unary_union(list(shapes.values()))
    out = {
        'counted': stamp, 'osm': json.loads((RAW / 'osm-buildings.json').read_bytes())['osm3s']['timestamp_osm_base'],
        'center': CENTER, 'perDegree': [round(KX, 1), round(KY, 1)], 'radius': round(RADIUS),
        'races': [{'key': k, 'label': label, 'names': names[k]} for k, _, label in RACES],
        'precincts': [], **base_map(study),
    }
    for i in ids:
        s, at = stats[i], shapes[i].representative_point()
        out['precincts'].append({
            'id': i, 'registered': people[i][0], 'ballots': people[i][1],
            'first': first[i], 'homes': s['homes'], 'buildings': s['buildings'], 'shared': s['shared'], 'mobile': s['mobile'],
            'guess': s['guess'], 'at': [round(at.x), round(at.y)],
            'votes': {k: votes[k][i][:3] for k, *_ in RACES if i in votes[k]},
            'district': sorted(votes['house'][i][3], key=int), 'rings': rings(shapes[i], 1),
        })
    (ROOT / 'data' / 'map.json').write_text(json.dumps(out, separators=(',', ':'), ensure_ascii=False))

    total = sum(stats.values(), Counter())
    print(f"{len(ids)} precincts, {sum(people[i][0] for i in ids):,} registered, {total['homes']:,} homes in {total['buildings']:,} buildings")
    print({k: total[k] for k in ('house', 'guess', 'mobile', 'attached', 'flats', 'shared')})
    print('left out:', dict(log.most_common()))
    for name in ('map.json', 'homes.bin.gz'):
        print(name, f"{(ROOT / 'data' / name).stat().st_size / 1e6:.2f} MB")
    if '--report' in sys.argv:
        print('precinct  registered  homes  per home  houses guessed mobile attached flats  gov R/D/other')
        for p in sorted(out['precincts'], key=lambda p: p['registered'] / p['homes']):
            s = stats[p['id']]
            print(f"{p['id']:>8} {p['registered']:>11} {p['homes']:>6} {p['registered'] / p['homes']:>9.2f} "
                  f"{s['house']:>7} {s['guess']:>7} {s['mobile']:>6} {s['attached']:>8} {s['flats']:>5}  {p['votes']['gov']}")


if __name__ == '__main__':
    main()

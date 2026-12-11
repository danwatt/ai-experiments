#!/usr/bin/env python3
"""Pick the major roads out of TIGER primary/secondary roads and clean them up for a small-scale map.

    python3 roads.py stage1.geojson stage2.geojson

1. Classify each edge by its route name: Interstate (i), U.S. highway (u), named freeway or tollway
   without a route number (f), or numbered state highway (s). TIGER names an edge once, so
   a city stretch of an Interstate called "Katy Fwy" lands in f; draw f like Interstates. Business routes, loops, spurs,
   lettered routes and "Old" alignments are dropped.
2. Keep state highways only when the whole route is at least STATE_MIN_KM long in that state.
3. Collapse divided highways: TIGER draws each direction of travel as its own line. Lines are
   visited from the most to the least important; a line whose points mostly fall in grid cells an
   earlier line already covers is a second carriageway (or a parallel duplicate) and is dropped.
4. Fill gaps: where a route runs along a city street TIGER names the edge by the street ("Main St"),
   so the route breaks. Short named edges whose both ends touch the kept network are added back.
5. Join edges end to end and write one MultiLineString per route.
"""
import json, math, os, re, sys
from collections import defaultdict

STATE_MIN_KM = float(os.environ.get("STATE_MIN_KM", 30))
CELL = float(os.environ.get("CELL", 0.004))          # dedupe grid, degrees (~400 m)
COVER = float(os.environ.get("COVER", 0.7))          # share of points already covered => duplicate
MIN_RUN_KM = float(os.environ.get("MIN_RUN_KM", 1.0))  # drop leftover stretches shorter than this
GAP_KM = float(os.environ.get("GAP_KM", 3))          # longest street edge used to bridge a gap
ANGLE = math.radians(float(os.environ.get("ANGLE", 30)))  # a covering road must run within this of parallel
SREF = os.environ.get("SREF", "1") == "1"        # keep state route numbers (one feature per route)
KEEP = set(os.environ.get("KEEP", "i,u,f,s").split(","))
RANK = {"i": 0, "u": 1, "f": 2, "s": 3}
DROP = re.compile(r"\b(Bus|Business|Loop|Spur|Old|Park|Frontage|Ramp|Conn|Connector|Truck)\b", re.I)


def km(line):
    s = 0.0
    for (x0, y0), (x1, y1) in zip(line, line[1:]):
        s += math.hypot((x1 - x0) * math.cos(math.radians(y0)) * 111.32, (y1 - y0) * 110.57)
    return s


def classify(p):
    """Return (class, ref) or None. ref is what a label would say."""
    name = (p.get("FULLNAME") or "").strip()
    rt, mt = p.get("RTTYP"), p.get("MTFCC")
    if mt == "S1100" and rt in ("M", "O", "C"):
        # limited-access roads TIGER knows only by name: urban stretches of Interstates ("Katy Fwy"),
        # toll roads, parkways, loops like Houston's "N Loop Fwy"
        return None if re.search(r"\b(Ramp|Frontage|Svc|Service)\b", name, re.I) else ("f", name)
    if DROP.search(name):
        return None
    if rt == "I":
        m = re.search(r"I-\s*(\d+)", name)
        return ("i", f"I-{m.group(1)}") if m else None
    if rt == "U":
        m = re.search(r"US Hwy\s+(\d+[A-Z]?)(\s+(Alt|Byp))?", name)
        return ("u", f"US {m.group(1)}" + (f" {m.group(3)}" if m.group(3) else "")) if m else None
    if rt == "S":
        m = re.search(r"(?:State (?:Hwy|Rte|Rd|Route)|AK Rte|Hwy)\s+(\d+[A-Z]?)\b", name)
        return ("s", m.group(1)) if m else None
    return None


def cells_of(line):
    """Grid cells a line passes through, sampled about every CELL/3."""
    out = []
    for (x0, y0), (x1, y1) in zip(line, line[1:]):
        n = max(1, int(max(abs(x1 - x0), abs(y1 - y0)) / (CELL / 3)))
        for k in range(n):
            t = k / n
            out.append((math.floor((x0 + (x1 - x0) * t) / CELL), math.floor((y0 + (y1 - y0) * t) / CELL)))
    out.append((math.floor(line[-1][0] / CELL), math.floor(line[-1][1] / CELL)))
    return out


def heading(a, b):
    """Direction of a segment, 0..pi (a road has no direction here)."""
    return math.atan2(b[1] - a[1], (b[0] - a[0]) * math.cos(math.radians(a[1]))) % math.pi


def near_parallel(occh, c, h):
    """Is a road running roughly the same way already drawn in or next to cell c?
    Crossing roads don't count, or every freeway would get a hole where it crosses another."""
    x, y = c
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for h2 in occh.get((x + dx, y + dy), ()):
                d = abs(h - h2)
                if min(d, math.pi - d) <= ANGLE:
                    return True
    return False


def near(occ, c):
    x, y = c
    return any((x + dx, y + dy) in occ for dx in (-1, 0, 1) for dy in (-1, 0, 1))


def main(src, dst):
    feats = json.load(open(src))["features"]
    roads, streets = [], []  # (cls, ref, fips, line)
    for f in feats:
        g, p = f["geometry"], f["properties"]
        if not g:
            continue
        parts = [g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]
        c = classify(p)
        for line in parts:
            if len(line) < 2:
                continue
            if c:
                roads.append((c[0], c[1], p["fips"], line))
            elif p.get("MTFCC") == "S1200" and p.get("RTTYP") == "M":
                streets.append(line)

    # route length per state for state highways
    rlen = defaultdict(float)
    for cls, ref, fips, line in roads:
        if cls == "s":
            rlen[(fips, ref)] += km(line)
    roads = [r for r in roads if r[0] in KEEP and (r[0] != "s" or rlen[(r[2], r[1])] >= STATE_MIN_KM)]
    print(f"candidates: {len(roads)} edges, {sum(km(r[3]) for r in roads):,.0f} km", file=sys.stderr)

    # divided highways: most important and longest first
    # Join each route's edges into chains first, so one carriageway survives as a continuous line
    # instead of hopping between the two; then keep only the stretches of a chain nobody drew yet.
    by_route = defaultdict(list)
    for cls, ref, fips, line in roads:
        by_route[(cls, ref, fips)].append([tuple(p) for p in line])
    chains = [(k[0], k[1], k[2], c) for k, ls in by_route.items() for c in linemerge(ls)]
    chains.sort(key=lambda r: (RANK[r[0]], -km(r[3])))
    occ = {}
    occh = defaultdict(list)  # cell -> headings of the drawn segments through it
    kept = []
    for r in chains:
        line = r[3]
        segcov = []
        for a, b in zip(line, line[1:]):
            cs, h = cells_of([a, b]), heading(a, b)
            segcov.append(sum(1 for c in cs if near_parallel(occh, c, h)) / len(cs) >= COVER)
        runs, cur = [], None
        for i, cov in enumerate(segcov):
            if not cov:
                cur = cur or [line[i]]
                cur.append(line[i + 1])
            elif cur:
                runs.append(cur); cur = None
        if cur:
            runs.append(cur)
        new = []
        for run in runs:
            if len(runs) > 1 and km(run) < MIN_RUN_KM:
                continue  # a sliver beside an already-drawn road
            new.append((r[0], r[1], r[2], run))
        kept += new
        for n in new:
            for a, b in zip(n[3], n[3][1:]):
                h = heading(a, b)
                for c in set(cells_of([a, b])):
                    occ.setdefault(c, n)
                    if all(abs(h - h2) > 0.05 for h2 in occh[c]):
                        occh[c].append(h)
    print(f"after dedupe: {len(kept)} lines, {sum(km(r[3]) for r in kept):,.0f} km", file=sys.stderr)

    # gaps where a route follows a named street
    streets = [s for s in streets if km(s) <= GAP_KM]
    added = 0
    for _ in range(3):
        rest = []
        for line in streets:
            a = (math.floor(line[0][0] / CELL), math.floor(line[0][1] / CELL))
            b = (math.floor(line[-1][0] / CELL), math.floor(line[-1][1] / CELL))
            if not (near(occ, a) and near(occ, b)):
                rest.append(line)
                continue
            cs = cells_of(line)
            if sum(1 for c in cs if near(occ, c)) / len(cs) >= COVER:
                continue  # already drawn
            ra = next(occ[(a[0] + dx, a[1] + dy)] for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (a[0] + dx, a[1] + dy) in occ)
            rb = next(occ[(b[0] + dx, b[1] + dy)] for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (b[0] + dx, b[1] + dy) in occ)
            if (ra[0], ra[1]) != (rb[0], rb[1]):
                rest.append(line)  # joins two different routes: a cross street, not a gap
                continue
            r = (ra[0], ra[1], ra[2], line)
            kept.append(r); added += 1
            for c in cs:
                occ.setdefault(c, r)
        streets = rest
    print(f"gap fill: {added} street edges", file=sys.stderr)

    # join edges end to end within each route
    groups = defaultdict(list)
    for cls, ref, fips, line in kept:
        key = (cls, ref if cls in ("i", "u") else f"{fips}:{ref}" if SREF else "")
        groups[key].append([tuple(pt) for pt in line])
    out = []
    for (cls, ref), lines in groups.items():
        merged = linemerge(lines)
        name = ref.split(":", 1)[1] if ":" in ref else ref
        st = ref.split(":", 1)[0] if ":" in ref else None
        props = {"c": cls, "r": name} if name else {"c": cls}
        if st:
            props["s"] = st
        out.append({"type": "Feature", "properties": props,
                    "geometry": {"type": "MultiLineString", "coordinates": [[list(p) for p in l] for l in merged]}})
    total = sum(km(l) for f in out for l in f["geometry"]["coordinates"])
    print(f"routes: {len(out)}, lines: {sum(len(f['geometry']['coordinates']) for f in out)}, {total:,.0f} km", file=sys.stderr)
    json.dump({"type": "FeatureCollection", "features": out}, open(dst, "w"), separators=(",", ":"))


def linemerge(lines):
    """Join polylines that share endpoints, continuing through a junction along the straightest branch."""
    ends = defaultdict(list)
    for i, l in enumerate(lines):
        ends[l[0]].append(i); ends[l[-1]].append(i)
    used = [False] * len(lines)
    out = []

    def heading(a, b):
        return math.atan2(b[1] - a[1], (b[0] - a[0]) * math.cos(math.radians(a[1])))

    for i in sorted(range(len(lines)), key=lambda i: -len(lines[i])):
        if used[i]:
            continue
        used[i] = True
        chain = list(lines[i])
        for side in (0, 1):
            while True:
                pt = chain[-1]
                cand = [j for j in ends[pt] if not used[j]]
                if not cand:
                    break
                h0 = heading(chain[-2], pt)

                def turn(j):
                    l = lines[j]
                    nxt = l[1] if l[0] == pt else l[-2]
                    d = abs(heading(pt, nxt) - h0)
                    return min(d, 2 * math.pi - d)
                nxt = min(cand, key=turn)
                used[nxt] = True
                l = lines[nxt]
                chain.extend(l[1:] if l[0] == pt else l[::-1][1:])
            chain.reverse()
        out.append(chain)
    return out


if __name__ == "__main__":
    main(*sys.argv[1:3])

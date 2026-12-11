#!/usr/bin/env python3
"""Write incorporated places of at least PLACE_MIN people as TopoJSON points.

    python3 places.py gazetteer.txt sub-est2024.csv places.topojson [min_population]

Population: Census Population Estimates, Vintage 2024 (July 1, 2024), incorporated places
(SUMLEV 162). That file covers cities, towns, villages and boroughs, plus Urban Honolulu, but not
other census-designated places (unincorporated communities such as The Woodlands, TX).
Location: the internal point (INTPTLAT/INTPTLONG) from the 2024 Census Gazetteer place file.

One GeometryCollection `places`, sorted by population, largest first, so a map can label from the
top down. Each point has n (name without "city", "town", ...), s (state) and z, a size tier:
1 = 500,000+, 2 = 250,000+, 3 = 100,000+, 4 = 50,000+, 5 = 25,000+ (6 = smaller, if PLACE_MIN is lowered).
"""
import csv, json, re, sys

TYPES = r"(city and borough|metro township|city|town|village|borough|municipality|CDP|plantation|comunidad|zona urbana)"
TIERS = [500000, 250000, 100000, 50000, 25000]
GOVT = r"\s+(unified government|consolidated government|metropolitan government|metro government|urban county|government)$"


def clean(name):
    name = re.sub(r"\s*\(balance\)$", "", name)
    if re.search(GOVT, name):  # "Nashville-Davidson metropolitan government", "Louisville/Jefferson County metro government"
        name = re.split(r"[-/]", re.sub(GOVT, "", name))[0]
    name = re.sub(r"\s+" + TYPES + r"$", "", name)
    name = re.sub(r"[-/][\w .]+ County$", "", name)  # "Macon-Bibb County", "Hartsville/Trousdale County"
    name = re.sub(r"^Butte-Silver Bow$", "Butte", name)
    name = re.sub(r"^.*\((.+)\)$", r"\1", name)  # "San Buenaventura (Ventura)": the common name
    return re.sub(r"^Urban Honolulu$", "Honolulu", name)


def tier(pop):
    return next((i + 1 for i, t in enumerate(TIERS) if pop >= t), len(TIERS) + 1)


def main(gaz, est, dst, minpop=25000, q=12000):
    pts = {}
    with open(gaz, encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            r = {k.strip(): v.strip() for k, v in r.items()}
            pts[r["GEOID"]] = (r["USPS"], float(r["INTPTLONG"]), float(r["INTPTLAT"]))
    rows = []
    with open(est, encoding="latin-1") as f:
        for r in csv.DictReader(f):
            if r["SUMLEV"] != "162":
                continue
            pop = int(r["POPESTIMATE2024"])
            geoid = r["STATE"] + r["PLACE"]
            if pop >= minpop and geoid in pts:
                st, lon, lat = pts[geoid]
                rows.append((pop, clean(r["NAME"]), st, lon, lat))
    rows.sort(key=lambda r: -r[0])
    xs, ys = [r[3] for r in rows], [r[4] for r in rows]
    x0, y0 = min(xs), min(ys)
    kx, ky = (max(xs) - x0) / (q - 1) or 1, (max(ys) - y0) / (q - 1) or 1
    geoms = [{"type": "Point", "coordinates": [round((lon - x0) / kx), round((lat - y0) / ky)],
              "properties": {"n": n, "s": st, "z": tier(pop)}} for pop, n, st, lon, lat in rows]
    topo = {"type": "Topology", "transform": {"scale": [kx, ky], "translate": [x0, y0]},
            "objects": {"places": {"type": "GeometryCollection", "geometries": geoms}}, "arcs": []}
    s = json.dumps(topo, separators=(",", ":"), ensure_ascii=False)
    open(dst, "w", encoding="utf-8").write(s)
    print(f"{dst}: {len(s.encode()):,} bytes, {len(rows):,} places of {minpop:,}+", file=sys.stderr)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 25000)

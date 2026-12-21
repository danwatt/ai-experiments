#!/usr/bin/env python3
"""Build data.js from the ERCOT GIS reports and large_loads.json.

- projects: every Large Generator (Full Interconnection Study requested) and every public Small Generator
  in the latest GIS report, with county FIPS, type, stage, projected COD and capacity.
- region: the ERCOT region, as the counties inside HARC's ERCOT outline (it follows county lines) and the
  line around them in longitude and latitude, traced from the same county shapes as the base map.
- trends: queue capacity by fuel at each month-end, Dec 2015 on, stitched from the "GIM Trends"
  ("GINR Trends" before 2022) sheet of one report per year. A newer report wins where they overlap.
- summary: the latest report's headline totals (Summary sheet), which also count projects still in
  screening that ERCOT doesn't list one by one.
- largeLoads: figures typed in from ERCOT's large load PDFs (large_loads.json). Each one is checked
  against the PDF text, and its page number is found, here; the build fails if a quote is missing.
"""
import datetime as dt, json, os, re, sys
import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
manifest = json.load(open(os.path.join(RAW, "manifest.json")))
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()

# ---------- types ----------
FUEL = {"SOL": "Solar", "WIN": "Wind", "GAS": "Gas"}  # nuclear, hydro, oil, other: "Other"
STORAGE_TECH = {"BA", "EN", "CE"}  # battery, other energy storage, compressed air


def category(fuel, tech):
    if tech in STORAGE_TECH:
        return "Battery"
    return FUEL.get(fuel, "Other")


def day(v):
    if isinstance(v, dt.datetime):
        return None if v.year < 1950 else v.date().isoformat()  # 1900-01-01 means "date unknown"
    return None


def header_map(rows, first):
    """Column name -> index, joining the multi-row header that starts at row `first`."""
    cols = {}
    width = max(len(r) for r in rows[first:first + 5])
    for c in range(width):
        parts = [str(rows[i][c]).strip() for i in range(first, first + 5) if c < len(rows[i]) and rows[i][c] not in (None, "")]
        if parts:
            cols[" ".join(parts)] = c
    return cols


def find_col(cols, *needles):
    for name, c in cols.items():
        if all(n.lower() in name.lower() for n in needles):
            return c
    raise KeyError(needles)


# ---------- projects ----------
latest = manifest["latest"]
wb = openpyxl.load_workbook(os.path.join(RAW, latest["file"]), read_only=True, data_only=True)

topo_names = json.load(open(os.path.join(RAW, "geo", "counties-10m.json")))["objects"]["counties"]["geometries"]
FIPS = {g["properties"]["name"].lower().replace(" ", ""): g["id"] for g in topo_names if g["id"].startswith("48")}


def fips_of(county):
    key = (county or "").lower().replace(" ", "").replace(".", "")
    return FIPS.get(key)


projects, unmatched = [], set()


def read_sheet(name, small):
    ws = wb[name]
    rows = [list(r) for r in ws.iter_rows(values_only=True)]
    first = next(i for i, r in enumerate(rows) if r and r[0] == "INR")
    cols = header_map(rows, first)
    c = {
        "inr": find_col(cols, "INR"), "name": find_col(cols, "Project Name"),
        "entity": find_col(cols, "Interconnecting Entity"), "county": find_col(cols, "County"),
        "zone": find_col(cols, "CDR Reporting Zone"), "cod": find_col(cols, "Projected COD"),
        "fuel": find_col(cols, "Fuel"), "tech": find_col(cols, "Technology"), "mw": find_col(cols, "Capacity (MW)"),
        "ia": find_col(cols, "IA Signed"), "fs": find_col(cols, "Financial Security"),
        "energ": find_col(cols, "Approved for Energization"), "sync": find_col(cols, "Approved for Synchronization"),
    }
    if not small:
        c["phase"] = find_col(cols, "GIM Study Phase")
        c["fis"] = find_col(cols, "FIS Approved")
        c["cstart"] = find_col(cols, "Construction Start")
    for r in rows[first + 1:]:
        if not r or not r[c["inr"]] or not re.match(r"\d\dINR\d", str(r[c["inr"]])):
            continue
        g = lambda k: r[c[k]] if c[k] < len(r) else None
        county = str(g("county") or "").strip()
        f = fips_of(county)
        if not f:
            unmatched.add(county)
        fuel, tech = str(g("fuel") or "").strip(), str(g("tech") or "").strip()
        ia, fs = day(g("ia")), str(g("fs") or "").strip().lower() == "yes"
        energ, sync = day(g("energ")), day(g("sync"))
        stage = 3 if (sync or energ) else 2 if (ia and fs) else 1 if ia else 0
        cod = day(g("cod"))
        try:
            mw = round(float(g("mw") or 0), 2)
        except ValueError:
            mw = 0
        projects.append({
            "inr": str(g("inr")).strip(), "name": re.sub(r"\s+", " ", str(g("name") or "")).strip(),
            "entity": re.sub(r"\s+", " ", str(g("entity") or "")).strip(),
            "county": county.title() if county.isupper() else county, "fips": f, "zone": str(g("zone") or "").strip(),
            "cod": cod, "fuel": fuel, "tech": tech, "type": category(fuel, tech), "mw": mw,
            "stage": stage, "ia": ia, "small": small,
        })


read_sheet("Project Details - Large Gen", False)
read_sheet("Project Details - Small Gen", True)
if unmatched:
    print("WARNING counties with no FIPS match:", sorted(unmatched), file=sys.stderr)

# ---------- ERCOT region ----------
def ercot_region():
    topo = json.load(open(os.path.join(RAW, "geo", "counties-10m.json")))
    (sx, sy), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in arc:
            x += dx; y += dy
            pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)

    def ring_points(idx):
        pts = []
        for i in idx:
            a = arcs[i] if i >= 0 else arcs[~i][::-1]
            pts += a[1:] if pts else a
        return pts

    def centroid(r):
        ox, oy = r[0]  # relative to the first point, for precision
        a = cx = cy = 0
        for (x0, y0), (x1, y1) in zip(r, r[1:]):
            x0 -= ox; x1 -= ox; y0 -= oy; y1 -= oy
            c = x0 * y1 - x1 * y0
            a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c
        return abs(a), (ox + cx / (3 * a), oy + cy / (3 * a))

    def inside(p, rings):
        hit = False
        for r in rings:
            for (x0, y0), (x1, y1) in zip(r, r[1:]):
                if (y0 > p[1]) != (y1 > p[1]) and p[0] < (x1 - x0) * (p[1] - y0) / (y1 - y0) + x0:
                    hit = not hit
        return hit

    def simplify(pts, eps):  # Douglas-Peucker, keeping the ends
        if len(pts) < 3:
            return pts
        (x0, y0), (x1, y1) = pts[0], pts[-1]
        dx, dy = x1 - x0, y1 - y0
        length = (dx * dx + dy * dy) ** .5
        dist = lambda p: (abs(dy * (p[0] - x0) - dx * (p[1] - y0)) / length if length
                          else ((p[0] - x0) ** 2 + (p[1] - y0) ** 2) ** .5)
        i = max(range(1, len(pts) - 1), key=lambda i: dist(pts[i]))
        return simplify(pts[:i + 1], eps)[:-1] + simplify(pts[i:], eps) if dist(pts[i]) > eps else [pts[0], pts[-1]]

    geom = json.load(open(os.path.join(RAW, "geo", "ercot-boundary.geojson")))["features"][0]["geometry"]
    outline = [r for poly in (geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]) for r in poly]
    members, uses = [], {}
    for g in topo["objects"]["counties"]["geometries"]:
        if not g["id"].startswith("48"):
            continue
        polys = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
        if not inside(max(centroid(ring_points(p[0])) for p in polys)[1], outline):
            continue
        members.append(g["id"])
        for i in (i for p in polys for r in p for i in r):
            uses[i if i >= 0 else ~i] = uses.get(i if i >= 0 else ~i, 0) + 1
    # An arc that only one member county uses is on the region's edge.
    lines = [[[round(x, 3), round(y, 3)] for x, y in simplify(arcs[i], .001)] for i, n in sorted(uses.items()) if n == 1]
    return {"counties": sorted(members), "lines": lines}


region = ercot_region()

# ---------- trends ----------
trend = {}
for g in manifest["gis"]:
    wbt = openpyxl.load_workbook(os.path.join(RAW, g["file"]), read_only=True, data_only=True)
    ws = wbt[next(n for n in wbt.sheetnames if n in ("GIM Trends", "GINR Trends"))]
    rows = [list(r) for r in ws.iter_rows(values_only=True)]
    hi = next(i for i, r in enumerate(rows) if r and "Wind" in [str(x).strip() for x in r if x])
    names = [str(x).strip() if x else "" for x in rows[hi]]
    for r in rows[hi + 1:]:
        if len(r) < 3 or not isinstance(r[1], int) or r[2] not in MONTHS:
            continue
        key = f"{r[1]}-{MONTHS.index(r[2]) + 1:02d}"
        mw = {n: round(float(r[i] or 0)) for i, n in enumerate(names) if n in ("Wind", "Solar", "Gas", "Nuclear", "Coal", "Biomass", "Battery", "Other") and i < len(r)}
        trend[key] = {"total": r[3], "Battery": mw.get("Battery", 0), "Gas": mw.get("Gas", 0), "Wind": mw.get("Wind", 0),
                      "Solar": mw.get("Solar", 0), "Other": mw.get("Other", 0) + mw.get("Nuclear", 0) + mw.get("Coal", 0) + mw.get("Biomass", 0),
                      "src": g["year"] * 100 + g["month"]}
trends = [{"month": k, **{t: v[t] for t in ("Battery", "Gas", "Wind", "Solar", "Other")}, "projects": v["total"]} for k, v in sorted(trend.items())]

# ---------- summary sheet ----------
ws = wb["Summary"]
srows = [list(r) for r in ws.iter_rows(values_only=True)]


def label_value(label):
    for r in srows:
        for i, x in enumerate(r):
            if isinstance(x, str) and x.strip().lower().startswith(label.lower()):
                for y in r[i + 1:]:
                    if isinstance(y, (int, float)):
                        return y
    raise KeyError(label)


asof = next(re.search(r"as of\s+(\w+ \d+, \d{4})", x).group(1) for r in srows for x in r if isinstance(x, str) and re.search(r"as of\s+\w+ \d+, \d{4}", x))
summary = {
    "asOf": dt.datetime.strptime(asof, "%b %d, %Y").date().isoformat(),
    "requests": label_value("Total Interconnection Requests"),
    "mwUnderStudy": round(label_value("Total Capacity Under Study")),
    "mwIA": round(label_value("Interconnection Agreements Executed")),
    "cancelledMonth": label_value("Cancelled (since last month)"),
}
# fuel totals from the Summary table (column "TOTAL"): these include projects still in screening
fuel_tot = {}
hdr = next(i for i, r in enumerate(srows) if any(isinstance(x, str) and x.strip() == "TOTAL" for x in r))
tcol = next(i for i, x in enumerate(srows[hdr]) if isinstance(x, str) and x.strip() == "TOTAL")
fcol = next(i for i, x in enumerate(srows[hdr]) if isinstance(x, str) and x.strip() == "Fuel")
for r in srows[hdr + 1:]:
    if len(r) > tcol and isinstance(r[tcol], (int, float)) and isinstance(r[fcol], str):
        fuel, tech = r[fcol].strip(), (r[fcol + 1] or "").strip() if isinstance(r[fcol + 1], str) else ""
        if fuel == "Gas" and tech == "Total gas":
            fuel_tot["Gas"] = round(r[tcol])
        elif fuel in ("Wind", "Solar"):
            fuel_tot[fuel] = round(r[tcol])
        elif fuel == "Other" and tech == "Battery":
            fuel_tot["Battery"] = round(r[tcol])
        elif fuel == "Other*":
            fuel_tot["Other"] = round(r[tcol])
summary["byType"] = fuel_tot

# ---------- large loads, checked against the PDFs ----------
ll = json.load(open(os.path.join(HERE, "large_loads.json")))
texts = {}
for name in ll["sources"]:
    raw = open(os.path.join(RAW, "pdf", name.replace(".pdf", ".txt")), encoding="utf-8").read()
    texts[name] = raw.split("\f")
norm = lambda s: re.sub(r"\s+", " ", s.replace("’", "'")).strip()
bad = 0
for fig in ll["figures"]:
    pages = texts[fig["src"]]
    quotes = fig["quote"] if isinstance(fig["quote"], list) else [fig["quote"]]
    hit = None
    for i, p in enumerate(pages):
        if all(norm(q) in norm(p) for q in quotes):
            hit = i + 1
            break
    if not hit:
        print("NOT FOUND in", fig["src"], ":", fig["id"], quotes, file=sys.stderr)
        bad += 1
    fig["page"] = hit
if bad:
    sys.exit(f"{bad} large load figures not found in their PDFs")

out = {
    "report": {"file": latest["friendly"], "published": latest["published"][:10], "url": latest["url"],
               "listUrl": "https://www.ercot.com/mp/data-products/data-product-details?id=PG7-200-ER"},
    "summary": summary,
    "projects": projects,
    "region": region,
    "trends": trends,
    "largeLoads": ll,
}
with open(os.path.join(HERE, "data.js"), "w") as f:
    f.write(f"// Generated by build_data.py from {latest['friendly']} (ERCOT GIS Report) and large_loads.json.\n")
    f.write("window.QUEUE = " + json.dumps(out, separators=(",", ":"), ensure_ascii=False) + ";\n")

by = {}
for p in projects:
    by.setdefault(p["type"], [0, 0])
    by[p["type"]][0] += 1; by[p["type"]][1] += p["mw"]
print(f"data.js: {len(projects)} projects, {len(trends)} months ({trends[0]['month']} to {trends[-1]['month']}), "
      f"{os.path.getsize(os.path.join(HERE, 'data.js')) // 1024} KB")
for t, (cnt, mw) in sorted(by.items(), key=lambda x: -x[1][1]):
    print(f"  {t:8} {cnt:5} projects {mw/1000:8.1f} GW")
print("  summary", summary)
print(f"  ERCOT region: {len(region['counties'])} of 254 counties, {sum(map(len, region['lines']))} outline points")

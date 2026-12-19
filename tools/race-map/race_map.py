#!/usr/bin/env python3
"""Race map: turn a race route (KML, KMZ, GPX or GeoJSON) into one self-contained web page.

    race_map.py init route.kml [--out race.yml]   ask a few questions, write a config
    race_map.py build race.yml [--refresh]        fetch OSM (cached), analyse, write the page
    race_map.py tracks route.kml                  list the tracks and waypoints in a file

The page shows the course with mile or km markers, the streets it runs on and
crosses, parking lots marked by whether a car can leave mid-race, parks along
the course and nearby rail stations. See README.md.
"""
import argparse, datetime, json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from racemap import config as config_mod  # noqa: E402
from racemap.geo import UNIT_M, Proj, haversine, simplify  # noqa: E402
from racemap.routes import guess_distance, pick, read_routes  # noqa: E402

BLUEBONNET_CANDIDATES = [
    os.environ.get("BLUEBONNET_CSS", ""),
    os.path.join(HERE, "..", "..", "design", "bluebonnet-design-system", "dist", "1.2", "bluebonnet.css"),
]
TILES_CANDIDATES = [
    os.environ.get("BLUEBONNET_TILES", ""),
    os.path.join(HERE, "..", "..", "design", "bluebonnet-design-system", "dist", "1.2", "bluebonnet-tiles.js"),
]


def tiles_module():
    """bluebonnet-tiles.js minus its Leaflet half, as a script block that defines BBTiles.

    The page is one file, so the module is inlined: its exports become the fields of a BBTiles object,
    inside a function so its helpers (css, rgb, mix) don't clash with the page's own names."""
    src = next((open(p).read() for p in TILES_CANDIDATES if p and os.path.exists(p)), "")
    if not src:
        sys.exit("bluebonnet-tiles.js not found; set BLUEBONNET_TILES.")
    src = src.split("// ---------- Leaflet ----------")[0]
    names = re.findall(r"^export\s+(?:async\s+)?(?:function|const)\s+(\w+)", src, re.M)
    body = re.sub(r"^export\s+", "", src, flags=re.M).strip()
    return f"const BBTiles = (() => {{\n{body}\nreturn {{ {', '.join(names)} }};\n}})();"


def track_length(coords):
    return sum(haversine(a, b) for a, b in zip(coords, coords[1:]))


# ---------------------------------------------------------------- tracks
def cmd_tracks(args):
    tracks = read_routes(args.route)
    for i, t in enumerate(tracks, 1):
        L = track_length(t.coords)
        d, nice = guess_distance(t.name, L)
        loop = haversine(t.coords[0], t.coords[-1]) < 150
        print(f"{i}. {t.name!r}: {len(t.coords)} points, {L / 1000:.2f} km ({L / 1609.344:.2f} mi) drawn"
              f"{f', looks like a {nice}' if nice else ''}{', loop' if loop else ''}")
    pts = tracks[0].points if tracks else []
    if pts:
        print(f"{len(pts)} waypoints: " + ", ".join(repr(p[0]) for p in pts[:12]) + (" …" if len(pts) > 12 else ""))


# ---------------------------------------------------------------- init
def ask(prompt, default=None, interactive=True):
    if not interactive:
        return default
    sfx = f" [{default}]" if default not in (None, "") else ""
    try:
        v = input(f"{prompt}{sfx}: ").strip()
    except EOFError:
        return default
    return v or default


def cmd_init(args):
    tracks = read_routes(args.route)
    inter = sys.stdin.isatty() and not args.yes
    rel = os.path.relpath(os.path.abspath(args.route), os.path.dirname(os.path.abspath(args.out)))
    print(f"{len(tracks)} track(s) in {args.route}", file=sys.stderr)
    name = ask("Race name", args.name or tracks[0].name, inter)
    date = ask("Race date (YYYY-MM-DD)", args.date or "", inter)
    place = ask("Place (city, state)", args.place or "", inter)
    units = ask("Units, mi or km", args.units or "mi", inter)
    start_label = ask("Start/finish location, as runners know it", args.start_label or "Start / finish", inter)
    time_limit = ask("Course time limit after the start, h:mm (blank if none)", args.time_limit or "", inter)
    courses = []
    starts = (args.start or "").split(",") if args.start else []
    for i, t in enumerate(tracks):
        L = track_length(t.coords)
        d, nice = guess_distance(t.name, L)
        if abs(d - L) / d > 0.15:
            d, nice = guess_distance("", L)
        print(f"\nTrack {i + 1}: {t.name!r}, {L / UNIT_M[units]:.2f} {units} drawn" + (f", looks like a {nice}" if nice else ""), file=sys.stderr)
        if inter and (ask("Include this track? (y/n)", "y", inter) or "y").lower().startswith("n"):
            continue
        label = ask("  Button label", (nice or f"{d / UNIT_M[units]:.1f} {units}").replace("half marathon", "Half").replace("marathon", "Marathon"), inter)
        long = ask("  Name in sentences", nice or f"{d / UNIT_M[units]:.1f} {units}", inter)
        dflt = {21097.5: "half marathon", 42195.0: "marathon"}.get(d) or (f"{d / 1000:g} km" if nice and nice.endswith("K") else f"{d / UNIT_M[units]:.3f} {units}")
        dist = ask("  Certified distance (13.1 mi, 21.1 km, half, marathon)", dflt, inter)
        start = ask("  Start time, 24-hour HH:MM", starts[len(courses)] if len(courses) < len(starts) else (starts[-1] if starts else ""), inter)
        c = {"route": rel, "track": t.name if len(tracks) > 1 else None, "label": label, "long": long, "distance": dist, "start": start or None}
        courses.append({k: v for k, v in c.items() if v is not None})
    cfg = {"name": name, "date": date, "place": place, "units": units, "start_label": start_label}
    if time_limit:
        cfg["time_limit"] = time_limit
    cfg["courses"] = courses
    cfg["parking"] = []
    cfg["sources"] = []
    with open(args.out, "w") as fh:
        fh.write(to_yaml(cfg))
        fh.write(EXAMPLES)
    print(f"\nWrote {args.out}. Add race parking and links to the race's pages there, then:\n  race_map.py build {args.out}", file=sys.stderr)


EXAMPLES = """
# Optional extras:
# about: One sentence under the headline.
# start_address: 340 W. Las Colinas Blvd, Irving, TX 75039
# corridor: 0.5 mi            # how far around the course to pull OpenStreetMap
# walk_speed: 3               # mph (or km/h); used for every walk time
# walk_max_to_start: 15       # optional, minutes: also drop lots farther than this from the start
# walk_max_to_course: 5       # minutes: lots and parks farther from the course are left off
# transit_exclude: [Las Colinas APT]   # station networks or names to leave out
# parking:
#   - name: Urban Towers garage
#     at: [32.8720, -96.9444]  # lat, lon
#     note: $12.99, card only, opens 5 a.m.
# sources:
#   - [Race page, https://example.com/race]
# home: ../../                 # link back from the kicker line
# out: index.html
# bluebonnet_css: link        # link (default) the repo's dist/1.2 stylesheet, or inline it for a standalone page
"""


def to_yaml(cfg):
    import yaml
    return yaml.safe_dump(cfg, sort_keys=False, allow_unicode=True, width=120)


# ---------------------------------------------------------------- build
def cmd_build(args):
    from racemap import analyze as analyze_mod, osm as osm_mod

    cfg = config_mod.load(args.config)
    courses_in = []
    for c in cfg["courses"]:
        t = pick(read_routes(c["route_path"]), c["track"])
        c["track_name"] = t.name
        courses_in.append((c, t))
    proj = Proj.around([p for _, t in courses_in for p in t.coords])
    lines = []
    for _, t in courses_in:
        xy = simplify([proj.xy(*p) for p in t.coords], 15)
        lines.append([proj.ll(*p) for p in xy])
    q = osm_mod.query_for(lines, cfg["corridor_m"])
    osm = osm_mod.fetch(q, refresh=args.refresh)
    data = analyze_mod.analyze(cfg, courses_in, osm)
    meta = {k: cfg.get(k) for k in ("name", "date", "place", "units", "start_label", "start_address", "about", "home", "home_label", "walk_m_per_min", "walk_max_to_start", "walk_max_to_course")}
    meta["sources"] = [s if isinstance(s, list) else [s.get("label"), s.get("url"), s.get("note")] for s in cfg["sources"]]
    data = {**meta, **data}
    write_page(cfg, data, args)


def bluebonnet_css(cfg):
    """The stylesheet as a <link> (default) or an inlined <style>; see bluebonnet_css in the config."""
    mode = str(cfg.get("bluebonnet_css") or "link")
    if mode not in ("link", "inline"):
        return f'<link rel="stylesheet" href="{mode}">'
    path = next((p for p in BLUEBONNET_CANDIDATES if p and os.path.exists(p)), "")
    if not path:
        print("Bluebonnet CSS not found; set BLUEBONNET_CSS. The page will be unstyled.", file=sys.stderr)
        return ""
    if mode == "inline":
        return "<style>\n" + open(path).read() + "\n</style>"
    href = os.path.relpath(os.path.abspath(path), os.path.dirname(os.path.abspath(cfg["out_path"])))
    return f'<link rel="stylesheet" href="{href.replace(os.sep, "/")}">'


def write_page(cfg, data, args):
    tpl = open(os.path.join(HERE, "page", "template.html")).read()
    app = open(os.path.join(HERE, "page", "app.js")).read()
    blob = json.dumps(data, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/")
    title = f"{cfg['name']} · course, closures and parking"
    html = (tpl.replace("{{TITLE}}", title.replace("<", "&lt;"))
               .replace("{{BUILT}}", datetime.date.today().isoformat())
               .replace("{{BLUEBONNET_CSS}}", bluebonnet_css(cfg))
               .replace("{{BLUEBONNET_TILES}}", tiles_module())
               .replace("{{APP}}", app)
               .replace("{{DATA}}", blob))
    if args.data:
        with open(os.path.join(os.path.dirname(cfg["out_path"]), "race-data.json"), "w") as fh:
            json.dump(data, fh, indent=1)
    with open(cfg["out_path"], "w") as fh:
        fh.write(html)
    print(f"Wrote {cfg['out_path']} ({len(html) / 1e3:.0f} kB)", file=sys.stderr)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    t = sub.add_parser("tracks", help="list tracks in a route file")
    t.add_argument("route")
    t.set_defaults(fn=cmd_tracks)
    i = sub.add_parser("init", help="write a config for a route file, asking questions")
    i.add_argument("route")
    i.add_argument("--out", default="race.yml")
    i.add_argument("--yes", "-y", action="store_true", help="don't ask; take defaults and flags")
    for f in ("name", "date", "place", "units", "start-label", "time-limit"):
        i.add_argument(f"--{f}")
    i.add_argument("--start", help="start time(s), HH:MM, comma-separated in track order")
    i.set_defaults(fn=cmd_init)
    b = sub.add_parser("build", help="build the page from a config")
    b.add_argument("config")
    b.add_argument("--refresh", action="store_true", help="download OpenStreetMap again instead of using the cache")
    b.add_argument("--data", action="store_true", help="also write race-data.json next to the page")
    b.set_defaults(fn=cmd_build)
    args = ap.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()

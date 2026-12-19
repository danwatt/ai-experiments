"""Race config: a small YAML (or JSON) file next to the route file(s).

Minimal:
    name: Irving Frost Marathon
    date: 2026-12-19
    courses:
      - route: routes.kml
        track: Half Marathon      # which track in the file (name, part of a name, or 1-based index)
        start: "07:30"

Everything else has a default; see README.md for the full list.
"""
import json, os, re

from .geo import UNIT_M

DEFAULTS = {
    "place": "",
    "units": "mi",
    "corridor": None,  # half a mile, or 1 km
    "time_limit": None,  # "6:30" after each start
    "start_label": "Start / finish",
    "start_address": "",
    "about": "",
    "parking": [],
    "transit_exclude": [],
    "sources": [],
    "out": "index.html",
    # "link": a <link> to the repo's versioned Bluebonnet stylesheet (dist/<version>/bluebonnet.css), so
    # Bluebonnet fixes reach the page without a rebuild. "inline": copy it in, for a page that has to
    # stand alone outside this repo. Any other value is used as the stylesheet's href.
    "bluebonnet_css": "link",
    "walk_speed": None,  # in units per hour; default 3 mph / 4.8 km/h
    "walk_max_to_start": None,  # minutes: optional; lots farther than this from the start are left off
    "walk_max_to_course": 5,  # minutes: ...or farther than this from the course
}


def parse_distance(v, units):
    """Metres from 21097.5, "13.1 mi", "21.1 km", "half", "marathon"."""
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).strip().lower()
    if s in ("half", "half marathon"):
        return 21097.5
    if s in ("marathon", "full"):
        return 42195.0
    m = re.fullmatch(r"([\d.]+)\s*(m|km|k|mi|mile|miles)?", s)
    if not m:
        raise SystemExit(f"Can't read distance {v!r}")
    n, u = float(m.group(1)), m.group(2)
    if u in ("km", "k"):
        return n * 1000
    if u in ("mi", "mile", "miles"):
        return n * 1609.344
    if u == "m" or n > 200:
        return n
    return n * UNIT_M[units]


def parse_hm(s):
    """'6:30' or '6h30' or 390 (minutes) -> minutes."""
    if s is None:
        return None
    if isinstance(s, (int, float)):
        return float(s)  # minutes (YAML also turns an unquoted 6:30 into 390)
    m = re.fullmatch(r"\s*(\d+)\s*[:h]\s*(\d+)\s*m?\s*", str(s))
    if not m:
        raise SystemExit(f"Can't read duration {s!r}; use h:mm")
    return int(m.group(1)) * 60 + int(m.group(2))


def load(path):
    with open(path) as fh:
        text = fh.read()
    if path.endswith((".yml", ".yaml")):
        import yaml
        cfg = yaml.safe_load(text)
    else:
        cfg = json.loads(text)
    for k, v in DEFAULTS.items():
        cfg.setdefault(k, v)
    if "name" not in cfg or not cfg.get("courses"):
        raise SystemExit("Config needs at least 'name' and one entry under 'courses'")
    cfg["date"] = str(cfg.get("date") or "")  # YAML hands back a datetime.date
    units = cfg["units"]
    if units not in UNIT_M:
        raise SystemExit("units must be mi or km")
    cfg["corridor_m"] = parse_distance(cfg["corridor"], units) if cfg["corridor"] else (804.672 if units == "mi" else 1000.0)
    speed = float(cfg["walk_speed"] or (3.0 if units == "mi" else 4.8))
    cfg["walk_m_per_min"] = speed * UNIT_M[units] / 60
    cfg["walk_max_to_start"] = float(cfg["walk_max_to_start"]) if cfg["walk_max_to_start"] else None
    cfg["walk_max_to_course"] = float(cfg["walk_max_to_course"])
    cfg["time_limit_min"] = parse_hm(cfg["time_limit"])
    base = os.path.dirname(os.path.abspath(path))
    cfg["_dir"] = base
    for i, c in enumerate(cfg["courses"]):
        if "route" not in c:
            raise SystemExit(f"courses[{i}] needs 'route' (a .kml, .kmz, .gpx or .geojson file)")
        c["route_path"] = os.path.join(base, c["route"])
        c.setdefault("track", None)
        c.setdefault("start", None)
        if isinstance(c["start"], int):  # YAML 1.1 reads an unquoted 10:15 as base-60 (615)
            c["start"] = f"{c['start'] // 60:02d}:{c['start'] % 60:02d}"
        elif c["start"] is not None:
            m = re.fullmatch(r"\s*(\d{1,2})[:.](\d{2})\s*([ap]\.?m\.?)?\s*", str(c["start"]).lower())
            if not m:
                raise SystemExit(f"courses[{i}].start {c['start']!r}: use HH:MM, 24-hour")
            h = int(m.group(1)) % 12 + (12 if (m.group(3) or "").startswith("p") else 0) if m.group(3) else int(m.group(1))
            c["start"] = f"{h:02d}:{m.group(2)}"
        c["distance_m"] = parse_distance(c.get("distance"), units)
        c["time_limit_min"] = parse_hm(c.get("time_limit")) or cfg["time_limit_min"]
        c["date"] = str(c.get("date") or cfg.get("date") or "")
    cfg["out_path"] = os.path.join(base, cfg["out"])
    return cfg

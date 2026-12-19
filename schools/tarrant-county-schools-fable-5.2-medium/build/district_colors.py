#!/usr/bin/env python3
"""Check, or search for, the district colors on the schools map.

Each district gets one of Bluebonnet's 16 series colors (chart-1 to chart-16), assigned so districts that
touch pass Bluebonnet's neighbor checks in both themes. The work is done by Bluebonnet's
maps/area_colors.py; this script feeds it the district boundaries and DSLOT from index.html.

  python3 build/district_colors.py            # check DSLOT in index.html
  python3 build/district_colors.py --search   # search for a new one (Fort Worth ISD keeps chart-1)

Standard library only. --search prints a DSLOT line to paste into index.html.
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "design" / "bluebonnet-design-system" / "maps"))
import area_colors as ac  # noqa: E402

html = (HERE.parent / "index.html").read_text()
data = json.loads(re.search(r"/\*DATA\*/window\.TC=(.*?);/\*/DATA\*/", html, re.S).group(1))
names = {d["id"]: d["short"] for d in data["districts"]}
verts, _, units = ac.from_geometries(data["bounds"])
pairs = ac.touching(verts, units)

if "--search" in sys.argv:
    asg = ac.search(sorted(verts), pairs, slots=16, pin={"220905": 1})  # Fort Worth ISD keeps bluebonnet
    ac.report(asg, pairs, names)
    print("const DSLOT = " + json.dumps(asg) + ";")
else:
    asg = {k: int(v) for k, v in json.loads(re.search(r"const DSLOT = (\{.*?\});", html).group(1)).items()}
    sys.exit(0 if ac.report(asg, pairs, names) else 1)

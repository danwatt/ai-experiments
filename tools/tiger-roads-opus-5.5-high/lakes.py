#!/usr/bin/env python3
"""Give unnamed lake pieces the name of the named lake they touch.

    python3 lakes.py lakes-all.geojson lakes-named.geojson

USGS splits some lakes into touching polygons: Great Salt Lake has an unnamed 166 sq mi arm and an
unnamed reservoir along its shore. Drawn separately they show seams, and the size filter drops the
small pieces, leaving holes. Here each unnamed piece takes the name of the largest named polygon it
shares an edge with (repeated, so chains of unnamed pieces fill in), so build.sh can dissolve by
name. Touching lakes with different names (Michigan and Huron) stay apart.
"""
import json, sys
from collections import defaultdict


def rings(g):
    polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
    return [r for p in polys for r in p]


def main(src, dst):
    feats = [f for f in json.load(open(src))["features"] if f["geometry"]]
    edges = defaultdict(set)  # undirected edge -> features using it
    for i, f in enumerate(feats):
        for r in rings(f["geometry"]):
            for a, b in zip(r, r[1:]):
                a, b = tuple(a), tuple(b)
                edges[(a, b) if a < b else (b, a)].add(i)
    nbrs = defaultdict(set)
    for ids in edges.values():
        if len(ids) > 1:
            for i in ids:
                nbrs[i] |= ids - {i}
    area = [f["properties"].get("Area_sq_mi") or 0 for f in feats]
    name = [f["properties"].get("Name") or "" for f in feats]
    named = 0
    for _ in range(10):
        changed = False
        for i in range(len(feats)):
            if name[i]:
                continue
            cand = [j for j in nbrs[i] if name[j]]
            if cand:
                name[i] = name[max(cand, key=lambda j: area[j])]
                changed = True; named += 1
        if not changed:
            break
    for f, n in zip(feats, name):
        f["properties"] = {"n": n or None}
    json.dump({"type": "FeatureCollection", "features": feats}, open(dst, "w"))
    print(f"lakes: {named} unnamed pieces joined to a named neighbour", file=sys.stderr)


if __name__ == "__main__":
    main(*sys.argv[1:3])

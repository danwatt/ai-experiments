#!/usr/bin/env python3
"""Pick major rivers from the USGS 1:1,000,000 stream network and join them into long lines.

    python3 water.py streams.geojson rivers.geojson

Input: streaml010g reaches with Strahler order >= 4 (pre-filtered by ogr2ogr in build.sh).
A river is kept when
  - its Strahler order is >= ORDER_ALL (default 6): the big trunk rivers, named or not, or
  - it is a named river whose connected same-name reaches add up to >= RIVER_MIN_KM (default 200), or
    a fork of a kept river ("West Fork Trinity River") at least FORK_MIN_KM (default 60) long.
    Strahler order alone misses rivers like the Brazos and Colorado of Texas (order 5 for their
    whole length) while keeping hundreds of short order-5 creeks, so length by name does the work.
Unnamed reaches that bridge two kept reaches (paths through reservoirs, short unnamed joins) are
filled in. Reaches are then merged into one line per river component.
"""
import json, os, sys
from collections import defaultdict
from roads import km, linemerge

ORDER_ALL = int(os.environ.get("ORDER_ALL", 6))
RIVER_MIN_KM = float(os.environ.get("RIVER_MIN_KM", 200))
FORK_MIN_KM = float(os.environ.get("FORK_MIN_KM", 60))
GAP_PASSES = 3
UNNAMED_RUN = 25  # longest unnamed run (in reaches) that can take the name of the river around it


def main(src, dst):
    reaches = []
    for f in json.load(open(src))["features"]:
        p, g = f["properties"], f["geometry"]
        if not g or p["Feature"] not in ("Stream", "Stream Intermittent", "Artificial Path"):
            continue
        parts = [g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]
        for line in parts:
            line = [tuple(pt) for pt in line]
            if len(line) >= 2:
                reaches.append({"name": p["Name"] or "", "ap": p["Feature"] == "Artificial Path", "order": p["Strahler"], "a": p["From_node"],
                                "b": p["To_node"], "line": line, "km": km(line)})

    # unnamed runs inside a named river (the Trinity below Dallas has runs of ten unnamed reaches):
    # an unnamed reach takes a name when that river is both downstream and upstream of it
    by_a, by_b = defaultdict(list), defaultdict(list)
    for i, r in enumerate(reaches):
        by_a[r["a"]].append(i); by_b[r["b"]].append(i)

    def down_name(i):
        for _ in range(UNNAMED_RUN):
            nxt = by_a.get(reaches[i]["b"])
            if not nxt:
                return ""
            i = nxt[0]
            if reaches[i]["name"]:
                return reaches[i]["name"]
        return ""

    def up_names(i):
        names, frontier = set(), [i]
        for _ in range(UNNAMED_RUN):
            nxt = []
            for j in frontier:
                for k in by_b.get(reaches[j]["a"], []):
                    (names.add(reaches[k]["name"]) if reaches[k]["name"] else nxt.append(k))
            frontier = nxt
        return names
    named = {}
    for i, r in enumerate(reaches):
        if not r["name"]:
            d = down_name(i)
            if d and d in up_names(i):
                named[i] = d
    for i, n in named.items():
        reaches[i]["name"] = n

    # connected components of same-name reaches, joined through shared nodes
    parent = list(range(len(reaches)))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    by_node = defaultdict(list)
    for i, r in enumerate(reaches):
        by_node[r["a"]].append(i); by_node[r["b"]].append(i)
    for ids in by_node.values():
        for i in ids:
            for j in ids:
                if i < j and reaches[i]["name"] and reaches[i]["name"] == reaches[j]["name"]:
                    parent[find(i)] = find(j)
    # a river's reaches are broken where it runs through a reservoir: the path through the lake is an
    # "Artificial Path" with the lake's name or none. Join same-name reaches that touch one lake's paths.
    ap = [i for i, r in enumerate(reaches) if r["ap"]]
    lake = {i: i for i in ap}

    def lfind(i):
        while lake[i] != i:
            lake[i] = lake[lake[i]]
            i = lake[i]
        return i
    for i in ap:
        for n in (reaches[i]["a"], reaches[i]["b"]):
            for j in by_node[n]:
                if reaches[j]["ap"]:
                    lake[lfind(i)] = lfind(j)
    shore = defaultdict(dict)  # lake cluster -> name -> a reach of that name touching the cluster
    for i in ap:
        c = lfind(i)
        for n in (reaches[i]["a"], reaches[i]["b"]):
            for j in by_node[n]:
                nm = reaches[j]["name"]
                if nm and not reaches[j]["ap"]:
                    if nm in shore[c]:
                        parent[find(j)] = find(shore[c][nm])
                    else:
                        shore[c][nm] = j
    comp_km = defaultdict(float)
    for i, r in enumerate(reaches):
        comp_km[find(i)] += r["km"]

    keep = [r["order"] >= ORDER_ALL or bool(r["name"] and comp_km[find(i)] >= RIVER_MIN_KM)
            for i, r in enumerate(reaches)]
    # forks of a kept river ("West Fork Trinity River", "Clear Fork Brazos River") at least FORK_MIN_KM long
    kept_names = {r["name"] for i, r in enumerate(reaches) if keep[i] and r["name"]}
    for i, r in enumerate(reaches):
        n = r["name"]
        if not keep[i] and " Fork " in n and n.split(" Fork ", 1)[1] in kept_names and comp_km[find(i)] >= FORK_MIN_KM:
            keep[i] = True
    # bridge short unnamed gaps between kept reaches
    for _ in range(GAP_PASSES):
        touched = defaultdict(int)
        for i, r in enumerate(reaches):
            if keep[i]:
                touched[r["a"]] += 1; touched[r["b"]] += 1
        added = 0
        for i, r in enumerate(reaches):
            if not keep[i] and not r["name"] and touched[r["a"]] and touched[r["b"]]:
                keep[i] = True; added += 1
        if not added:
            break

    # merge each named component (and the unnamed big-river pieces by node adjacency) into lines
    groups = defaultdict(list)
    for i, r in enumerate(reaches):
        if keep[i]:
            groups[r["name"] or ""].append(r["line"])
    feats, total = [], 0.0
    for name, lines in groups.items():
        merged = linemerge(lines)
        total += sum(km(l) for l in merged)
        props = {"c": "r"}
        if name:
            props["n"] = name
        feats.append({"type": "Feature", "properties": props,
                      "geometry": {"type": "MultiLineString", "coordinates": [list(map(list, l)) for l in merged]}})
    json.dump({"type": "FeatureCollection", "features": feats}, open(dst, "w"))
    print(f"rivers: {sum(keep):,} reaches, {total:,.0f} km, {len(feats):,} names", file=sys.stderr)


if __name__ == "__main__":
    main(*sys.argv[1:3])

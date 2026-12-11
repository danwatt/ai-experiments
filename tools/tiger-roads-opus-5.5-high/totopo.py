#!/usr/bin/env python3
"""Write simplified road lines as compact TopoJSON.

    python3 totopo.py roads.geojson roads.topojson [quantization]

topojson-server splits arcs wherever two roads share a vertex, which on a road network turns most
arcs into two-point stubs between junctions. Roads don't need shared-boundary topology, so here
each line is one arc: quantized and delta-encoded as TopoJSON specifies. Output is a valid
TopoJSON Topology that topojson-client reads as usual.

Objects: one GeometryCollection per road class (interstate, us, freeway, state), so the browser
can draw or skip a class without parsing properties.
"""
import json, sys

NAMES = {"i": "interstate", "u": "us", "f": "freeway", "s": "state"}


def main(src, dst, q=20000):
    feats = [f for f in json.load(open(src))["features"] if f["geometry"]]
    for f in feats:  # mapshaper writes one-part lines as LineString
        g = f["geometry"]
        if g["type"] == "LineString":
            g["type"], g["coordinates"] = "MultiLineString", [g["coordinates"]]
    xs = [p[0] for f in feats for l in f["geometry"]["coordinates"] for p in l]
    ys = [p[1] for f in feats for l in f["geometry"]["coordinates"] for p in l]
    x0, y0 = min(xs), min(ys)
    kx, ky = (max(xs) - x0) / (q - 1), (max(ys) - y0) / (q - 1)
    arcs, objects = [], {v: {"type": "GeometryCollection", "geometries": []} for v in NAMES.values()}
    for f in feats:
        p = f["properties"]
        idx = []
        for line in f["geometry"]["coordinates"]:
            pts, last = [], None
            for x, y in line:
                qx, qy = round((x - x0) / kx), round((y - y0) / ky)
                if (qx, qy) == last:
                    continue
                pts.append((qx, qy)); last = (qx, qy)
            if len(pts) < 2:
                continue
            enc = [list(pts[0])] + [[b[0] - a[0], b[1] - a[1]] for a, b in zip(pts, pts[1:])]
            idx.append([len(arcs)])
            arcs.append(enc)
        if not idx:
            continue
        g = {"type": "MultiLineString", "arcs": idx}
        props = {k: v for k, v in p.items() if k != "c"}
        if props:
            g["properties"] = props
        objects[NAMES[p["c"]]]["geometries"].append(g)
    topo = {"type": "Topology", "transform": {"scale": [kx, ky], "translate": [x0, y0]},
            "objects": {k: v for k, v in objects.items() if v["geometries"]}, "arcs": arcs}
    s = json.dumps(topo, separators=(",", ":"))
    open(dst, "w").write(s)
    print(f"{dst}: {len(s):,} bytes, {len(arcs):,} arcs, {sum(map(len, arcs)):,} points", file=sys.stderr)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 20000)

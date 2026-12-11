#!/usr/bin/env python3
"""Write simplified road lines (or water lines and lake polygons) as compact TopoJSON.

    python3 totopo.py roads.geojson roads.topojson [quantization]
    python3 totopo.py rivers.geojson,lakes.geojson water.topojson [quantization]

topojson-server splits arcs wherever two roads share a vertex, which on a road network turns most
arcs into two-point stubs between junctions. Roads don't need shared-boundary topology, so here
each line is one arc: quantized and delta-encoded as TopoJSON specifies. Output is a valid
TopoJSON Topology that topojson-client reads as usual.

Objects: one GeometryCollection per class (interstate, us, freeway, state; rivers, lakes), so the
browser can draw or skip a class without parsing properties. Polygons get one arc per ring, so
lakes are not stitched to each other either.
"""
import json, sys

NAMES = {"i": "interstate", "u": "us", "f": "freeway", "s": "state", "r": "rivers", "l": "lakes"}


def main(src, dst, q=20000):
    feats = [f for one in src.split(",") for f in json.load(open(one))["features"] if f["geometry"]]
    for f in feats:  # mapshaper writes one-part lines as LineString; treat everything as multi-part
        g = f["geometry"]
        if g["type"] in ("LineString", "Polygon"):
            g["type"], g["coordinates"] = "Multi" + g["type"], [g["coordinates"]]
    rings = lambda g: g["coordinates"] if g["type"] == "MultiLineString" else [r for poly in g["coordinates"] for r in poly]
    xs = [p[0] for f in feats for l in rings(f["geometry"]) for p in l]
    ys = [p[1] for f in feats for l in rings(f["geometry"]) for p in l]
    x0, y0 = min(xs), min(ys)
    kx, ky = (max(xs) - x0) / (q - 1), (max(ys) - y0) / (q - 1)
    arcs, objects = [], {v: {"type": "GeometryCollection", "geometries": []} for v in NAMES.values()}
    def arc(line, closed):
        pts, last = [], None
        for x, y in line:
            qx, qy = round((x - x0) / kx), round((y - y0) / ky)
            if (qx, qy) == last:
                continue
            pts.append((qx, qy)); last = (qx, qy)
        if len(pts) < (4 if closed else 2) or (closed and pts[0] != pts[-1]):
            return None
        if closed:  # d3-geo wants outer rings clockwise, holes counter-clockwise (x east, y north)
            area2 = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:]))
            if area2 == 0:
                return None
            if (area2 > 0) == (closed == "outer"):
                pts.reverse()
        arcs.append([list(pts[0])] + [[b[0] - a[0], b[1] - a[1]] for a, b in zip(pts, pts[1:])])
        return len(arcs) - 1

    for f in feats:
        p, geom = f["properties"], f["geometry"]
        if geom["type"] == "MultiLineString":
            idx = [[a] for a in (arc(l, False) for l in geom["coordinates"]) if a is not None]
        else:  # MultiPolygon: drop rings that collapse on the grid; a polygon needs its outer ring
            idx = []
            for poly in geom["coordinates"]:
                outer = arc(poly[0], "outer")
                if outer is not None:
                    holes = [arc(r, "hole") for r in poly[1:]]
                    idx.append([[outer]] + [[a] for a in holes if a is not None])
        if not idx:
            continue
        g = {"type": geom["type"], "arcs": idx}
        props = {k: v for k, v in p.items() if k != "c" and v is not None}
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

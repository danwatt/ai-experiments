# Major U.S. roads from TIGER, as one TopoJSON under 1 MB

`roads.topojson` (≈960 KB, ≈310 KB gzipped): Interstates, U.S. highways, freeways TIGER knows only
by name, and state highways whose route is at least 40 km long in its state, for all 50 states and DC.
`index.html` draws it with d3 and can overlay the Natural Earth roads the corn-vs-solar map uses now.

## Build

```bash
docker compose run --rm build
```

Downloads the 51 TIGER/Line 2025 `PRISECROADS` files (≈280 MB, into `raw/`, gitignored), then:

1. **mapshaper**: merge states, keep route-numbered edges plus street-named ones, light 200 m simplify.
2. **roads.py**: classify by route name; drop business routes, loops, spurs, lettered routes and
   short state routes; collapse divided highways (TIGER draws each direction; each route's edges are
   joined into chains, and stretches that fall within ~400 m of an already-drawn road are dropped);
   bridge short gaps where a route follows a named city street; join lines end to end.
3. **mapshaper**: Douglas-Peucker simplify at 2 km.
4. **totopo.py**: write TopoJSON with one arc per line on a 12,000-step grid (≈0.9 × 0.5 km).
   topojson-server splits arcs at every junction, which on a road network turns most arcs into
   two-point stubs; skipping that saved about 25%.

Objects: `interstate`, `freeway`, `us` (each with `r`, the route, e.g. `I-35`, `US 77`), `state` (no labels).

## Knobs (environment variables to `build.sh`)

| Variable | Default | Effect |
| --- | --- | --- |
| `STATE_MIN_KM` | 40 | Shortest state route kept (km, both directions counted). 30 → ~1.03 MB, 50 → ~0.90 MB |
| `SREF` | 0 | 1 keeps state route numbers as labels (+≈300 KB: routes then cannot be joined into longer lines) |
| `SIMPLIFY` | 2000 | Douglas-Peucker tolerance, metres. Past 2 km it barely shrinks the file |
| `QUANT` | 12000 | Grid steps across the bounding box. 20000 → +≈40 KB |
| `CELL`, `COVER`, `MIN_RUN_KM`, `GAP_KM` | 0.004°, 0.7, 1, 3 | Divided-highway and gap-fill tuning (`roads.py`) |

## Known gaps

TIGER names each edge once. A stretch of a route known by a street name ("Main St") is not tied
to its route; short ones between two pieces of the same route are bridged, longer ones stay gaps.
Concurrent routes show only the edge's primary name (e.g. I-35 carries US 77 through Waco).
Where the dedupe drops a carriageway stretch shorter than 1 km, small breaks remain.

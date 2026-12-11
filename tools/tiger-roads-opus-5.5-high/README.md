# Major U.S. roads from TIGER, as one TopoJSON under 1 MB

`roads.topojson` (≈853 KB, ≈272 KB gzipped): Interstates, U.S. highways, freeways TIGER knows only
by name, and state highways whose route is at least 40 km long in its state, for all 50 states and DC.
`water.topojson` (≈200 KB, ≈50 KB gzipped), a separate file: major rivers and lakes of at least
8 square miles from USGS 1:1,000,000 hydrography.
`places.topojson` (≈144 KB, ≈25 KB gzipped): the 1,606 incorporated places of 25,000 people or more,
as points with name, state and a size tier.
`index.html` draws all three with d3 and can overlay the Natural Earth roads the corn-vs-solar map uses now.

## Build

```bash
docker compose run --rm build
```

Downloads the 51 TIGER/Line 2025 `PRISECROADS` files (≈280 MB) and the USGS small-scale streams and
waterbodies (≈275 MB) into `raw/` (gitignored), then builds roads (about 30 s) and water (about 15 s).
`WATER_ONLY=1` skips the roads. Places take a second.

### Roads

1. **mapshaper**: merge states, keep route-numbered edges plus street-named ones, light 200 m simplify.
2. **roads.py**: classify by route name; drop business routes, loops, spurs, lettered routes and
   short state routes; collapse divided highways (TIGER draws each direction; each route's edges are
   joined into chains, and stretches that run within ~400 m of, and within 30° of parallel to, an
   already-drawn road are dropped; the angle test keeps crossings intact, so a freeway is not cut
   where it passes over another);
   bridge short gaps where a route follows a named city street; join lines end to end.
3. **junctions.py**: join each line end within 1.5 km of another road to it (the dedupe leaves
   kept stretches stopping short of the road they meet, e.g. in downtown interchanges), then
   Douglas-Peucker simplify at 2 km while keeping line ends and those junction points, so a road
   that meets another mid-line still meets it after simplification. Without this, simplification
   alone moved T-junctions apart by up to the tolerance.
4. **totopo.py**: write TopoJSON with one arc per line on a 12,000-step grid (≈0.9 × 0.5 km).
   topojson-server splits arcs at every junction, which on a road network turns most arcs into
   two-point stubs; skipping that saved about 25%.

Objects: `interstate`, `freeway`, `us` (each with `r`, the route, e.g. `I-35`, `US 77`), `state` (no labels).

### Water

Source: [USGS National Map small-scale hydrography](https://www.usgs.gov/programs/national-geospatial-program/small-scale-data)
(`streaml010g` streams with Strahler order, `wtrbdyp010g` waterbodies), 2014.

1. **ogr2ogr** (GDAL): streams of Strahler order 4 and up, plus order 3 for names with "Fork".
2. **water.py**: Strahler order alone is a poor filter here: the Brazos and Colorado of Texas are
   order 5 end to end, alongside hundreds of short order-5 creeks. So a river is kept when it is
   order 6 or up, or when its connected same-name reaches add up to at least 200 km, or when it is
   a fork of a kept river (West Fork Trinity) at least 60 km long. Unnamed runs inside a named
   river take its name, and reaches through a reservoir join the river on both sides. Each river
   becomes one line.
3. **lakes.py + mapshaper**: USGS splits some lakes into touching pieces (Great Salt Lake has an
   unnamed 166 sq mi arm). Unnamed pieces take the name of the lake they share an edge with, lakes
   are dissolved by name, and then lakes and reservoirs of at least 8 sq mi are kept (keeps
   Grapevine, Joe Pool, LBJ). Rivers and lakes both get a 2 km Douglas-Peucker simplify.
4. **totopo.py**: same writer as the roads; lake rings are wound clockwise for d3.

Objects: `rivers`, `lakes`, each with `n`, the name, where USGS has one. Hawaii has none that qualify.
### Places

Population: [Census city and town estimates, Vintage 2024](https://www.census.gov/data/tables/time-series/demo/popest/2020s-total-cities-and-towns.html)
(`sub-est2024.csv`, July 1, 2024, incorporated places). Location: the internal point from the
[2024 Gazetteer place file](https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html).
**places.py** joins them, trims "city", "town", "(balance)" and consolidated-government names
("Nashville-Davidson metropolitan government" → Nashville), and writes points sorted largest first.
Instead of the population each point carries `z`, a size tier: 1 = 500,000+ (38 places),
2 = 250,000+ (55), 3 = 100,000+ (249), 4 = 50,000+ (475), 5 = 25,000+ (789).

Size by cutoff (`PLACE_MIN`):

| Population | Places | Raw | Gzipped |
| --- | --- | --- | --- |
| 10,000+ | 3,206 | 300 KB | 59 KB |
| 25,000+ (default) | 1,606 | 144 KB | 25 KB |
| 50,000+ | 817 | ≈73 KB | ≈13 KB |
| 100,000+ | 342 | ≈31 KB | ≈6 KB |
| 250,000+ | 93 | ≈8 KB | ≈2 KB |
| 500,000+ | 38 | ≈4 KB | ≈1 KB |

The viewer sizes dots by tier. Tiers 1–2 show at the U.S. view; each smaller tier's labels start one
2× zoom step after the previous tier's, and its dots one step before its labels (`LABEL_K` and
`DOT_LEAD` in `index.html`). Labels go to the biggest places that fit.

## Knobs (environment variables to `build.sh`)

| Variable | Default | Effect |
| --- | --- | --- |
| `STATE_MIN_KM` | 40 | Shortest state route kept (km, both directions counted). 30 → ~0.92 MB |
| `SREF` | 0 | 1 keeps state route numbers as labels (+≈300 KB: routes then cannot be joined into longer lines) |
| `SIMPLIFY` | 2000 | Douglas-Peucker tolerance, metres. 2500 → ~0.82 MB |
| `SNAP_KM` | 1.5 | Farthest a line end is joined to another road |
| `QUANT` | 12000 | Grid steps across the bounding box. 20000 → +≈40 KB |
| `CELL`, `COVER`, `ANGLE`, `MIN_RUN_KM`, `GAP_KM` | 0.004°, 0.7, 30°, 1, 3 | Divided-highway and gap-fill tuning (`roads.py`) |
| `RIVER_MIN_KM` | 200 | Shortest named river kept. 300 → ~−15 KB, but drops the Guadalupe, Neches and Trinity forks |
| `FORK_MIN_KM` | 60 | Shortest fork of a kept river |
| `ORDER_ALL` | 6 | Strahler order kept whatever the name or length |
| `LAKE_SQMI` | 8 | Smallest lake or reservoir, square miles. 10 → ~−17 KB (drops Grapevine and Joe Pool) |
| `PLACE_MIN` | 25000 | Smallest place kept (see the table above) |
| `RIVER_SIMPLIFY`, `LAKE_SIMPLIFY` | 2000, 2000 | Douglas-Peucker tolerance, metres. 1500 → +≈17 KB each |

## Known gaps

Places: the estimates cover incorporated places only. Unincorporated communities the Census calls
CDPs (The Woodlands and Atascocita, TX; Paradise and Spring Valley, NV; Metairie, LA; Arlington, VA)
are missing (a few dozen of 50,000+, more of 25,000+); Urban Honolulu is the one CDP the file includes.

Water: only the U.S. part of the Great Lakes and border rivers is drawn. The 1:1,000,000 data is
from 2014, so newer reservoirs are missing.

TIGER names each edge once. A stretch of a route known by a street name ("Main St") is not tied
to its route; short ones between two pieces of the same route are bridged, longer ones stay gaps.
Concurrent routes show only the edge's primary name (e.g. I-35 carries US 77 through Waco).
A road that ends more than 1.5 km from any other kept road is left as a loose end.

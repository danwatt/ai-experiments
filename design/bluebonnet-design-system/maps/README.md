# Bluebonnet base maps

Scripts that build the base maps `bluebonnet-map.js` draws. Output goes to `dist/<version>/maps/` (the version comes from `tokens.json`); downloads go to `raw/`, which is gitignored.

```bash
docker compose run --rm build                   # build from raw/, downloading what's missing
docker compose run --rm build sh build.sh --refresh   # download the sources again
```

## Texas (`texas.js`)

| Layer | Source |
| --- | --- |
| Counties and the state outline | US Census Bureau cartographic boundaries, 1:10m, via [us-atlas@3.0.1](https://github.com/topojson/us-atlas) `counties-10m.json` |
| Interstates and U.S. highways | [Natural Earth](https://www.naturalearthdata.com/) 10m roads, `level` Interstate and Federal, cut to Texas |
| Cities | Natural Earth 10m populated places: Texas places of 100,000 or more (metro estimate), plus the labeled regional cities below that |
| Gulf, lakes, rivers | Natural Earth 10m ocean, lakes and rivers with the North America supplements: lakes and perennial reaches of the main rivers that touch Texas or run along its border |

Projection: Albers equal-area, standard parallels 27.5° and 35°, origin 31°N 100°W, scaled so the counties fill 900px across (viewBox 900 × 860). Paths are simplified with Douglas–Peucker at 0.6px (counties), 0.5px (outline) and 0.8px (roads). The constants are in the file as `proj`; a build script that places points on the same map can copy them or read them from there.

City tiers: tier 1 (Houston, San Antonio, Dallas, Austin, El Paso, Lubbock, Amarillo, Corpus Christi) stays labeled on phones; tier 2 (Fort Worth, Midland, Odessa, Laredo, Brownsville, Abilene, Waco, Wichita Falls, Tyler, Beaumont, San Angelo) is labeled on wider maps; tier 3 is a dot. Fort Worth, Odessa and Beaumont are labeled to the left of their dots, clear of Dallas and Midland and inside the map. Natural Earth spells Fort Worth "Ft.  Worth"; the script renames it.

The Gulf is clipped to the map frame; `basemap()` fades it out toward the right and bottom edges.

## Tarrant County (`tarrant.js`)

| Layer | Source |
| --- | --- |
| County outline, school districts, cities | US Census Bureau cartographic boundaries, 2023, 1:500,000 (`cb_2023_us_county_500k`, `cb_2023_48_unsd_500k`, `cb_2023_48_place_500k`) |
| Highways | Census TIGER/Line 2023 roads for Tarrant County: MTFCC S1100 (Interstates, tollways, freeways) as `i`, S1200 (other U.S. and state highways, main arterials) as `us` |
| Lakes and the Trinity | TIGER/Line 2023 area water over 0.3 km² and the named Trinity River lines |

Areas are the 21 school districts, clipped to the county and keyed by Census GEOID, which is also the NCES district id (LEAID) in TEA and NCES files. Each carries `share`, the part of the district inside the county. Same Albers as Texas, fitted to 900px across (viewBox 900 × 921). City labels: Fort Worth and Arlington (tier 1, at their city halls) stay on phones; 16 other cities are tier 2; the rest are dots. Cities don't carry population. Needs shapely, which the Docker image installs.

## Dallas–Fort Worth (`dfw.js`)

| Layer | Source |
| --- | --- |
| Counties, cities | US Census Bureau cartographic boundaries, 2023, 1:500,000 |
| Highways, lakes and the Trinity | Census TIGER/Line 2023 for Tarrant, Dallas, Denton and Collin counties, the same classes and cutoffs as Tarrant |
| Airports | Runway ends from [OurAirports](https://ourairports.com/data/) `runways.csv` (public domain, compiled from FAA data): DFW, Love Field, Alliance, Meacham, Addison, Arlington, Dallas Executive, Grand Prairie; closed runways left out |

A rectangle from 97.52°W to 96.55°W and 32.55°N to 33.13°N (Fort Worth to east Dallas, Mansfield to Lewisville Lake), in the same Albers, fitted to 900px across (viewBox 900 × 654). `outline` is that frame; `counties` holds the four county shapes cut to it. Dallas and Fort Worth (tier 1, at their city halls) stay labeled on phones; 16 suburbs are tier 2; other incorporated places are dots. The landing page's DFW traffic background draws it.

## United States (`us.js`)

The 50 states and D.C. from us-atlas@3.0.1, with Natural Earth Interstates, lakes and populated places, by `build_us.py`. Albers, parallels 29.5° and 45.5°, origin 37.5°N 96°W, 1000 px across. Alaska (35% scale) and Hawaii (90%) are insets with their own constants in `proj.insets`. Borders are simplified arc by arc so neighbors share a line. `w` on each area is the room for a label at `x`, `y`.

## Seats and electoral votes (`tiles/us-seats.js`)

`build_seats.py` stretches the true map until each state's area matches its count, lays one hex per seat over it, and trades hexes until every state is in one piece beside its neighbors. Its header has the steps. It stops if a state ends up split, and prints the share of real borders kept. Seats come from the Census file of the 118th Congress's districts. To refresh the example data on the documentation pages, run `python3 src/docs/data/fetch.py`.

## Tile layouts (`tiles/`)

One equal square or hex per place. `build_tiles.py` writes `tiles/us.js` (states and D.C.) and a file for each state's counties; its header says how the counties are placed. The US tables near the top of the script are placed by hand: edit them there. The placing is seeded, so the same sources give the same layout. It prints the share of true neighbors that touch.

```bash
docker compose run --rm build python3 -I build_tiles.py          # every state
docker compose run --rm build python3 -I build_tiles.py US TX    # some of them
```

Counties are the Census 2023 1:500,000 boundaries (Connecticut as planning regions); cities are the largest in Natural Earth, at most one per county and eight per state.

## Area colors (`area_colors.py`)

Gives each area of a map one of the series colors (`chart-1` to `chart-16`) so that areas that touch pass the neighbor checks in both themes: OKLab ΔE of at least 15, and at least 8 under protanopia and deuteranopia. Standard library only, run on the host.

```bash
python3 maps/area_colors.py dist/1.2/maps/tarrant.js                     # which districts touch
python3 maps/area_colors.py dist/1.2/maps/tarrant.js --search --pin 4819700=1
python3 maps/area_colors.py districts.geojson --id GEOID --check assign.json
```

It reads a GeoJSON FeatureCollection or `{id: geometry}` in longitude and latitude, or a map module's `areas` in page pixels. Two areas touch when three boundary vertices of one lie within 130 m (1.5 px) of the other's. With more areas than colors, each color is used about equally often and repeats stay off touching areas. Import it to call `load_areas()`, `touching()`, `check()` and `search()` from a build script, as Tarrant County Schools does in `build/district_colors.py`.


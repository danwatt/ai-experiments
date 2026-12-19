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

Projection: Albers equal-area, standard parallels 27.5° and 35°, origin 31°N 100°W, scaled so the counties fill 900px across (viewBox 900 × 860). Paths are simplified with Douglas–Peucker at 0.6px (counties), 0.5px (outline) and 0.8px (roads). The constants are in the file as `proj`; a build script that places points on the same map can copy them or read them from there.

City tiers: tier 1 (Houston, San Antonio, Dallas, Austin, El Paso, Lubbock, Amarillo, Corpus Christi) stays labeled on phones; tier 2 (Fort Worth, Midland, Odessa, Laredo, Brownsville, Abilene, Waco, Wichita Falls, Tyler, Beaumont, San Angelo) is labeled on wider maps; tier 3 is a dot. Fort Worth, Odessa and Beaumont are labeled to the left of their dots, clear of Dallas and Midland and inside the map. Natural Earth spells Fort Worth "Ft.  Worth"; the script renames it.

# Arkansas Valley Conduit map: building the data

A map of the pipeline in the vetoed Arkansas Valley Conduit bill (S. 296), with the Arkansas River from Colorado to the Mississippi, congressional districts, land cover, presidential vote by precinct, the House vote on overriding the veto of the earlier bill (H.R. 131), and other water projects that got federal money.

`index.html` holds the text and tables, `app.js` draws the maps, and `data.js` is all the map data. `data.js` is built from public files:

```sh
docker compose run --rm build                       # download what is missing into .sources/, then rebuild
docker compose run --rm build sh build.sh --refresh # download every file again
```

Downloads are about 50 MB and are git-ignored. A first run takes 2 to 3 minutes, mostly the national 2020 precinct file, which is read as a stream and cut down to 6 counties.

| Script | What it does |
|---|---|
| `fetch_sources.py` | Downloads the river (USGS), state, county, lake, district and precinct lines and highways near the route (Census Bureau), interstates (Natural Earth), land cover (USDA CropScape), precinct votes (OpenElections for 2016, New York Times for 2020 and 2024), the House roll call (Clerk of the House) and the list of members (congress-legislators). |
| `build_data.py` | Simplifies the shapes, places the pipeline, joins votes to precincts and districts, and writes `data.js`. It also prints the figures behind Tables 2 and 3 and the override vote count. |

## What is still manual

- **The pipeline route** (`trace.json`) was traced by hand from Reclamation's [route map](https://www.usbr.gov/gp/ecao/avc/img/avc_map.jpg). `build_data.py` places it by fitting 7 towns to their Census coordinates. If the route changes, trace the new map and update the pixels.
- **Tables and text** in `index.html` are typed in. After a rebuild, compare Tables 2 and 3 with what `build_data.py` prints.
- **Other funded projects** (`PROJECTS` in `build_data.py`) are typed in: names and amounts from Interior's Mar 17, 2026 list, coordinates looked up in OpenStreetMap. The build prints their count and total, which should match the table.
- **Representatives and vacancies** (Table 4, and `P` near the top of `app.js`) come from the Clerk's member list, read Dec 31, 2026.
- **Land cover colors** (`COLORS` in `build_data.py`) are matched to USDA's 2024 image. Check them if you change the year.

2016 and 2020 votes are drawn on the Census Bureau's 2020 precinct lines. 2024 uses its own lines, so a precinct can't be compared directly with earlier years.

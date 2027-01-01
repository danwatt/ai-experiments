# Texas temperature since 1895: building the data

The page loads `data.js` and, when a county is picked, `counties/<fips>.json` (its monthly values). When a single month is picked it also loads `county-months.json`, the map's 10-year means for each calendar month (about 240 KB, kept out of `data.js`). All are built from official sources by scripts in this folder, in Docker. The maps draw Bluebonnet's Texas base map (`design/bluebonnet-design-system/dist/1.2/maps/texas.js`, built by the `maps/` scripts in [Bluebonnet's repo](https://github.com/danwatt/bluebonnet-design-system)); stations are placed with its projection constants.

```sh
docker compose run --rm build                        # download what's missing into raw/, then rebuild
docker compose run --rm build sh build.sh --refresh  # download everything again
```

Downloads go to `raw/`, which is git-ignored. The county files are about 40 MB each; the two station inventories are about 340 MB each but are streamed, and only their Texas lines (a few MB) are kept.

| Step | Script | What it does |
|---|---|---|
| 1 | `fetch.py` | Finds the newest nClimDiv file set in NOAA's [monthly/current](https://www.ncei.noaa.gov/monitoring-content/data/us/climdiv/monthly/current/) directory and downloads statewide and county average, maximum and minimum temperature, the Texas lines of the tmax and tmin station inventories, the GHCN-Daily station list (for names) and county outlines (us-atlas, for county names). Writes `raw/manifest.json`. |
| 2 | `build_data.py` | Turns monthly values into yearly and seasonal means (winter = Dec–Feb, labeled by January's year), writes statewide series, 10-year means for every county (for the map), station counts per year and every station (GHCN id, name, location, elevation and the runs of years it was used) into `data.js`, one file per county into `counties/`, and per-month 10-year means for every county into `county-months.json` (packed the same way, months January–December, each with one value per block). Monthly values are packed as text (two base-36 characters per month, tenths of a °F + 200, `--` for missing) to keep each county near 10 KB; `app.js` unpacks them and derives the seasons with the same rules. `data.js` also carries the build's statewide yearly values (`stateCheck`) to compare against. Prints a few statewide figures to check against NOAA's Climate at a Glance. |

## Refresh

NOAA reprocesses nClimDiv early each month with the previous month added. Re-run with `--refresh`; `fetch.py` picks the newest processing date. A year shows on the page only once its December is in; seasons appear as soon as their last month is.

Values are stored in tenths of a degree F.

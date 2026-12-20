# Texas jails, prisons and city crime: building the data

The page loads `data.js`, built from public sources: TCJS, TDCJ, Vera, the FBI, the Census Bureau, the Legislative Budget Board and BLS. The county map is Bluebonnet's shared Texas base map (`design/bluebonnet-design-system/dist/1.2/maps/texas.js`); `build_data.py` reads county FIPS codes from it.

```sh
docker compose run --rm build                        # download what is missing into .sources/, then rebuild data.js
docker compose run --rm build sh build.sh --refresh  # download every file again
FBI_API_KEY=... docker compose run --rm build   # with your own api.data.gov key
```

The image (`Dockerfile`) is Python with pandas and openpyxl, plus poppler's `pdftotext` for the LBB reports. `compose.yaml` mounts the repo read-only so the build can read the Bluebonnet map; only this folder is writable. Downloads (about 90 MB, most of it Vera's county file and the Census zip) go to `.sources/`, which is git-ignored.

| Step | Script | What it does |
|---|---|---|
| 1 | `fetch.py` | Finds the current monthly population report and incarceration-rate workbook on the [TCJS population reports page](https://www.tcjs.state.tx.us/population-reports/) and downloads them. Downloads Vera's [Incarceration Trends](https://github.com/vera-institute/incarceration-trends) state file. Downloads Vera's county file, the Census Bureau's [2022 government finances individual unit file](https://www.census.gov/data/datasets/2022/econ/local/public-use-datasets.html), six Legislative Budget Board Criminal Justice Uniform Cost Report PDFs (2005 to 2023 editions, listed in `LBB_REPORTS`), and the CPI-U from the BLS API (three calls; no key). Finds the newest TDCJ "High Value Dataset: <Month> <Year>" on data.texas.gov through the Socrata catalog and downloads only counts of people grouped by county of conviction, offense code and sentence (`tdcj_<month>.json`), never the names and ID numbers in the dataset. Calls the [FBI Crime Data Explorer](https://cde.ucr.cjis.gov/) API for monthly violent crime and homicide counts for the six largest city police departments, 1985 to now (`--skip-fbi` leaves that step out); if that hits the rate limit it says so and the build goes on with the cities already downloaded. Writes `.sources/manifest.json`. |
| 2 | `build_data.py` | Builds `data.js`: per-county jail counts by legal status for the latest month plus monthly history, the statewide monthly mix, Texas prison and jail counts by year since 1970, city crime by year, and costs: each county's 2022 jail spending (Census item E04) over its 2022 jail population (Vera), the state's prison cost per day 2003 to 2022 from the LBB reports (newest edition wins), its value in today's dollars, and the 2022 jail, prison, state jail, parole and probation costs side by side. Prison sentences: counts per county by offense group (first two digits of the offense code) and sentence band, which give the everyone-behind-bars chart, the sentence chart and the map's "Sent to prison" rate. |

## Refreshing

- **TCJS** publishes a new month in the first weeks of each month. Its workbook holds every month since September 2022; the file name and upload folder change, so `fetch.py` reads the links from the page. Run with `--refresh` to pick up a new month.
- **Vera** updates its file about once a year, with the year-end prison counts from BJS.
- **Census** counts every county in years ending in 2 and 7; other years cover a sample (79 Texas counties in 2024). Move `COST_YEAR` and `CENSUS_FIN` to 2027 when that file comes out (about 2029).
- **LBB** publishes a Uniform Cost Report early in each odd-year legislative session. The newest found was February 2023 (fiscal 2021 and 2022); the LBB site does not answer scripted page requests, so add a new edition by hand to `LBB_REPORTS` and `EDITIONS` with the years it covers.
- **TDCJ** posts a new High Value Dataset each month (about three weeks after the month ends). `--refresh` picks up the newest; the build names the month it used.
- **FBI** refreshes monthly. The current calendar year is left out (it is never complete), as is any city-year with a missing month.

## Still to fetch

El Paso (`TX0710200`) city crime, added after the first download. Run `docker compose run --rm build` once on a day the DEMO_KEY has calls left (or with `FBI_API_KEY=...`). It makes two calls (the other ten files are cached) and rebuilds `data.js`; the page's "Not yet loaded" note then goes away. If the API returns no El Paso counts under that ID, `fetch.py` stops and names it.

## Notes and limits

- County populations come from the TCJS incarceration-rate workbook, first-of-month rows only, up to the latest jail report. Some older rows have month-year labels that read as day-month ("12-25" comes in as December 25) and swap Denton's and DeWitt's populations; TCJS also spells DeWitt two ways. County names are matched with spaces ignored.

- County jail cost is left off the map where the Census Bureau imputed the figure (flag `I`), where it comes to under $25 a day (`LOW_DAY`: the county books most jail spending elsewhere, usually under the sheriff), or where fewer than 10 people were in jail on average. The page says how many counties each rule removes.
- LBB rows are found by label (`lbb_row` in `build_data.py`) and must sit under a header naming the edition's last year; the build stops if one is missing.

- The FBI API's `DEMO_KEY` allows about 30 calls an hour; the script needs 12. If it stops on the rate limit, wait or get a free key at [api.data.gov](https://api.data.gov/signup/). Finished downloads are kept.
- City ORI codes are in `fetch.py` (`CITIES`); `fetch.py` stops if the API returns no counts for one.
- TCJS columns are matched by name (`GROUPS` in `build_data.py`); the build stops if a category is missing, which is the sign the report layout changed.
- Privately run jails listed alongside a county's own jail are dropped (they hold mostly other agencies' inmates); a private jail that is a county's only jail is kept. Operation Lone Star units are not counties and are left out.

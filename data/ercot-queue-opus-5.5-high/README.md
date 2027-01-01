# Texas interconnection queue: building the data

The page loads one generated file, `data.js`, built from official sources by scripts in this folder, in Docker. The county map is Bluebonnet's Texas base map (`design/bluebonnet-design-system/dist/1.2/maps/texas.js`, built by the `maps/` scripts in [Bluebonnet's repo](https://github.com/danwatt/bluebonnet-design-system)).

```sh
docker compose run --rm build                        # download what's missing into raw/, then rebuild
docker compose run --rm build sh build.sh --refresh  # download everything again
```

Downloads (about 15 MB) go to `raw/`, which is git-ignored.

| Step | Script | What it does |
|---|---|---|
| 1 | `fetch.py` | Lists ERCOT's GIS reports (MIS report type 15933) and downloads the latest one, plus the last report of each earlier year back to 2018 for the history. Downloads the three large-load PDFs and converts them to text. Downloads county outlines (us-atlas), for county names, shapes and FIPS codes, and the ERCOT region outline. Writes `raw/manifest.json`. |
| 2 | `build_data.py` | Reads every project from the latest report's "Project Details – Large Gen" and "– Small Gen" sheets, stitches the monthly "GIM Trends" history from all the downloaded reports, reads the Summary sheet totals, works out which counties are in the ERCOT region and the line around them, and checks each figure in `large_loads.json` against its PDF. Writes `data.js`. |

## Monthly refresh

ERCOT posts a new GIS report on the first business day of each month. Re-run the build; `fetch.py` picks the newest report automatically. Check the printed totals against the report's Summary sheet.

## The ERCOT region outline

ERCOT's own region map is an image, so the outline comes from the Houston Advanced Research Center's [ERCOT_Boundary](https://www.arcgis.com/home/item.html?id=ea1f8f8870e140f0a1c5c6ebe220a82b) layer, credited to ERCOT (March 2021, marked approximate). It follows county lines: 195 of 254 counties. `build_data.py` finds the counties inside it and traces the edge from the base map's county shapes, so the two line up. It predates Lubbock's move to ERCOT (2021 to 2024), so Lubbock is outside the line.

The HIFLD "Control Areas" layer was checked and not used: its ERCOT area leaves out Midland, Reeves and Wichita counties, which have many projects in the queue.

## What is typed in by hand

`large_loads.json` holds ERCOT's large load (data center) figures. ERCOT doesn't publish large loads one by one, so these are its published totals from:

- the Batch Zero Eligibility Verification and Audit Report (Dec 10, 2026),
- the Data Center State and Community Impact Report (Dec 10, 2026),
- the Sep 2026 board update on Batch Zero (regions and top counties).

Each figure carries a `quote` that must appear in the PDF text. `build_data.py` stops if one is missing and records the page it was found on. To update them, add the new PDF to `PDFS` in `fetch.py` and to `sources` in `large_loads.json`, then edit the figures and quotes.

Also by hand, in `build_data.py`: the mapping from ERCOT fuel and technology codes to the five types (`FUEL`, `STORAGE_TECH`), and the stage rules.

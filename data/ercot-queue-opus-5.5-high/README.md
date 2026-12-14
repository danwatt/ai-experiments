# Texas interconnection queue: building the data

The page loads two generated files, `data.js` and `basemap.js`. Both are built from official sources by scripts in this folder, in Docker:

```sh
docker compose run --rm build                        # download what's missing into raw/, then rebuild
docker compose run --rm build sh build.sh --refresh  # download everything again
```

Downloads (about 15 MB) go to `raw/`, which is git-ignored.

| Step | Script | What it does |
|---|---|---|
| 1 | `fetch.py` | Lists ERCOT's GIS reports (MIS report type 15933) and downloads the latest one, plus the last report of each earlier year back to 2018 for the history. Downloads the three large-load PDFs and converts them to text. Downloads county outlines (us-atlas) and Natural Earth roads and cities. Writes `raw/manifest.json`. |
| 2 | `build_basemap.py` | Projects counties, the state outline, Interstates, U.S. highways and cities into `basemap.js` (Albers, 900 px wide). |
| 3 | `build_data.py` | Reads every project from the latest report's "Project Details – Large Gen" and "– Small Gen" sheets, stitches the monthly "GIM Trends" history from all the downloaded reports, reads the Summary sheet totals, and checks each figure in `large_loads.json` against its PDF. Writes `data.js`. |

## Monthly refresh

ERCOT posts a new GIS report on the first business day of each month. Re-run the build; `fetch.py` picks the newest report automatically. Check the printed totals against the report's Summary sheet.

## What is typed in by hand

`large_loads.json` holds ERCOT's large load (data center) figures. ERCOT doesn't publish large loads one by one, so these are its published totals from:

- the Batch Zero Eligibility Verification and Audit Report (Dec 10, 2026),
- the Data Center State and Community Impact Report (Dec 10, 2026),
- the Sep 2026 board update on Batch Zero (regions and top counties).

Each figure carries a `quote` that must appear in the PDF text. `build_data.py` stops if one is missing and records the page it was found on. To update them, add the new PDF to `PDFS` in `fetch.py` and to `sources` in `large_loads.json`, then edit the figures and quotes.

Also by hand, in `build_data.py`: the mapping from ERCOT fuel and technology codes to the five types (`FUEL`, `STORAGE_TECH`), and the stage rules.

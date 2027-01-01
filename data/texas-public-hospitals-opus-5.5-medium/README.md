# Texas public hospitals: building the data

Everything on the page comes from `data.js`, which is built from official sources. The county map is Bluebonnet's shared Texas base map (`design/bluebonnet-design-system/dist/1.2/maps/texas.js`, built by the `maps/` scripts in [Bluebonnet's repo](https://github.com/danwatt/bluebonnet-design-system) from Census county outlines and Natural Earth roads, cities and water); `build_data.py` takes county FIPS codes from it.

```sh
docker compose run --rm build                       # download what is missing into .sources/, then rebuild
docker compose run --rm build sh build.sh --refresh # download every file again
```

The image (`Dockerfile`) has Python with `pandas`, `openpyxl` and `xlrd`, and `pdftotext` (poppler). `compose.yaml` mounts the repo read-only so `build_data.py` can read Bluebonnet's Texas map; only this folder is writable. Downloads are about 100 MB and are git-ignored. Each run checks the CMS catalog and the Comptroller's levy page for new files, so it needs a network connection even when everything is cached.

| Step | Script | What it does |
|---|---|---|
| 1 | `fetch_sources.py` | Downloads the CMS cost report CSVs and finds each year's data-API id in the [data.cms.gov catalog](https://data.cms.gov/data.json). Downloads the Comptroller's special district levy spreadsheets: current years from [comptroller.texas.gov](https://comptroller.texas.gov/taxes/property-tax/rates/), older years from the Internet Archive. Downloads every audit PDF listed in `audited/*.json` and converts it to text. Writes `.sources/manifest.json`. |
| 2 | `audited/check.py` | Checks that every hand-entered audited year adds up. |
| 3 | `audited/locate_pages.py` | Finds the PDF page and line for each audited figure and writes `pages` into each `audited/*.json`. |
| 4 | `build_data.py` | Builds `data.js`. For each figure it records the CMS report id and the levy spreadsheet row and column, which the page uses to link each table cell to its source. |

## What is still manual

The audited figures in `audited/*.json` (`years`) are typed in from the PDFs. Each system lays out its statements differently, so a parser would be unreliable. To add a fiscal year:

1. Find the new audit.
   - Five systems: search the [Federal Audit Clearinghouse](https://app.fac.gov/dissemination/search/) by the district's name.
   - JPS: the [JPS website](https://www.jpshealthnet.org/).
2. Add its URL under `sources` in that system's JSON.
3. Type the year's figures under `years`, in thousands. The `notes` field in each file says how each figure is put together.
4. Run `./build.sh`. `check.py` flags any year that doesn't add up, and `locate_pages.py` finds the page numbers.

Also by hand, in `build_data.py`:
- `FIRST`/`LAST`: the year range shown.
- `EXCLUDE`, `ALIAS`, `SYSTEMS`, `TAX_UNIT`: which hospitals count as public, CCN changes, display names, and which tax district owns which hospital.

A newly opened public hospital or a new tax district needs an entry in these tables.

# Tarrant County 2026 — Election Intelligence Dashboard

One HTML page of election analysis with 707 real precinct boundaries already embedded.
It uses the Bluebonnet 1.2 design system (`../../design/bluebonnet-design-system/dist/1.2/`) with the
`ballot` palette, linked by relative path; everything else is in `index.html`.
Precinct data, analysis and the Highways basemap work offline; the OpenStreetMap basemap uses online tiles.

## Basemap

The precinct explorer defaults to **OpenStreetMap** beneath translucent precinct
shading, with matching Web Mercator projection for boundaries and tiles. The basemap
follows pan, zoom, precinct search, and resizing. Choose **Precinct boundaries** under
Map color for an unfilled overlay.

Zoom with the buttons, ⌘ or Ctrl and the wheel, a pinch, or `+` `-` `0` and the arrow keys when the
map has focus; drag to move. The controls are Bluebonnet's `mapZoom()`.

**Highways** under Basemap draws vector lines instead of tiles: Interstates and freeways,
other U.S. and state highways, lakes, the Trinity and city names, from Bluebonnet's Tarrant
County map (US Census TIGER/Line 2023). The lines sit above the shading and need no connection.
If OpenStreetMap tiles fail, the map switches to Highways and says so.

The highways are embedded in `index.html`. After the Bluebonnet map changes, embed them again:

```bash
uv run python scripts/embed_highways.py
```

Attribution stays visible on the map. Offline HTML exports embed precinct data,
including the highways, but do not download or embed basemap tiles. They also embed the page's styles and
the two Bluebonnet modules it uses (`bluebonnet-report.js` and `bluebonnet-map.js`, named in the page's
import map), so a saved copy stands alone. If you open `index.html` from disk (no web server), the browser
can't read the linked styles or load the modules; the page and the export then take them from the published
site, which needs a connection. Without either, the page still shows every result but its map can't zoom, and
the saved copy says so and links to the published files.

The served `index.html` embeds precinct vote counts. To update those counts,
convert Clarity's detailed results with the script below. **Check the generated
manifest** against the report and its timestamp before publishing new data.

## Comparing two races

**Compare with** shades each precinct by the difference between two races' D-minus-R margins,
in percentage points: blue where the first race ran more Democratic than the second, red where
it ran more Republican, strongest at 10 points or more. The side panel totals both races over
the same precincts.

Only precincts with both races on the ballot are shown. Clarity reports a contest only in the
precincts that voted on it, so a precinct with no rows for a race is outside its district: State
Senate District 9 has 345 of the 707 precincts, the U.S. Senate race all 707. Races whose
districts share no precinct with the first race can't be picked. **Fit**, under the
map while some precincts are left out, frames the ones shown; the reset button shows the whole county.
If you load your own vote file, a precinct missing from it counts as not on the ballot.

## Data pipeline

```text
Clarity detailxml.zip (preferred) or detailxlsx.zip (fallback)
                │
                ▼
scripts/build_results.py      streamed XML/XLSX -> precinct, race, candidate, method
                │
                ├── data/precinct_results_manifest.json  (diagnostics/reconciliation)
                ▼
data/precinct_results_2026.json.gz  (compact integer-array rows)
                │
                ▼
scripts/embed_results.py      gzip bytes -> base64 script block
                │
                ▼
index.html                    served page with embedded geometry + vote data
```

## Quick start

From `~/git/ai-experiments/tarrant-2026`:

```bash
# Downloads the Clarity structured XML feed if the provider offers it;
# otherwise tries the linked detailxlsx.zip report. Both are cached.
uv run python scripts/build_results.py --inspect

# Refresh the countywide race tables (election-data JSON) from the same export.
# Exact name matching only; stops without writing if any race/candidate is unmatched.
uv run python scripts/update_countywide.py data/source/detailxml.zip

# Verify data/precinct_results_manifest.json and its unmatched-cell counts.
# Once verified, package the vote rows into a standalone HTML file:
uv run python scripts/embed_results.py
open index.html
```

If you already downloaded the archive to your Mac, skip network access:

```bash
uv run python scripts/build_results.py --source ~/Downloads/detailxlsx.zip --inspect
uv run python scripts/embed_results.py
open index.html
```

The embed step updates the input HTML in place by default, so the `tarrant-2026/`
link serves the vote data too. To create an additional packaged copy, run
`uv run python scripts/embed_results.py --output dist/index.html`. A copy written to another
folder has the Bluebonnet styles and modules inlined, so it works on its own.

If it is a very large archive, leave the ZIP under `data/source/` and pass its path;
we never copy the full XML into the HTML. For repeat builds, the original ZIP is cached.

### What the parser expects

1. **Clarity structured detail XML**: `ElectionResult → Contest → Choice → VoteType → Precinct`,
   as documented by the OpenElections Clarify project.
2. **SpreadsheetML XML or XLSX**: a tabular sheet with explicit columns for
   `precinct`, `contest`/`race`, `candidate`, and either `votes` + `method`,
   or `total`, `mail`, `early`, `day` columns.

If the XLSX is a *formatted, cross-tabbed report*, rather than a tabular sheet,
`build_results.py` refuses to fabricate matches. It records initial worksheet
rows and unmatched names in `data/precinct_results_manifest.json` to help create
an exact adapter for that specific export. **Upload the actual ZIP if this happens.**

The converter deliberately matches candidate names and dashboard contest titles
conservatively, excludes unrelated races and non-geographic totals, and rejects
duplicate precinct/candidate/method combinations to avoid double counting.
It only generates the compact file when at least one precinct result matches.

## Compact file format

Each array is:

```json
["4050", 7, 1, 120, 12, 90, 18]
```

The example above is **illustrative, not a real precinct tally**. Positions are
`[precinct, contest_id, candidate_index, total, mail, early, election_day]`.
Nullable vote-method counts remain `null` when unknown; zero is a reported zero.
The `.json.gz` also contains `schema`, `source`, and `rows` fields.
`gzip` removes repeated JSON structure, while candidate and contest names remain
in the HTML's existing embedded election metadata.

Alternatively, without rebuilding the page, **Load precinct vote totals** accepts
CSV, JSON, or the generated `.json.gz`. Once imported, use **Save offline HTML**;
that export also gzip-compresses rows inside the HTML.

## Validation and interpretation

- `data/precinct_results_manifest.json` reports accepted cells, unmatched
  precincts/contests/candidates, geographic coverage, and a sample of differences
  between aggregated precinct counts and the dashboard's countywide totals.
- Headline/race tables and precinct rows both come from the **official canvass**:
  Clarity version 387105 (detail XML timestamp Nov 17, 2026, 8:00 a.m. CST), which
  matches the county's official cumulative report (run Nov 17, 2026, 8:04 a.m.,
  734,929 ballots). Before Dec 2026 the page used the unofficial Nov 4, 2:37 a.m. snapshot.
- Precinct sums run about 0.25% below countywide totals: suffixed reporting units
  such as `1005 - F99` are not matched to the 707 mapped precincts (the manifest's
  `unrecognized precinct` cells). Every reconciliation difference is negative.
- TopoJSON boundaries are from the **2026 primary precinct** file. Validate
  identifiers against the general-election report; if boundaries changed, reconcile
  them before interpreting the map.
- No votes are estimated or assigned from geography or voter history.
- Source archives are retained under `data/source/` and excluded from Git by default.
- The served `index.html` needs **no server, third-party JS, libraries, or API keys** for precinct analysis.
  Its styles, the light/dark switch and the map's zoom come from the Bluebonnet files elsewhere in this repo.
  The browser uses native `DecompressionStream` for the embedded gzipped vote rows.

## Source references

- [Tarrant County November 3, 2026 election reports](https://www.tarrantcountytx.gov/en/elections/past-election-information/2026-archives/november-3--2026--joint-general-and-special-election-results.html)
- [Clarity detail XML, official canvass version 387105](https://results.enr.clarityelections.com/TX/Tarrant/127297/387105/reports/detailxml.zip)
- [OpenElections Clarify XML parser/schema](https://github.com/openelections/clarify)
- [Texas Legislative Council precinct GIS](https://data.capitol.texas.gov/dataset/precincts)

## Tests

```bash
uv run python -m unittest discover -s tests -v
```

Tests use synthetic precinct tallies and never ship those figures in `index.html`.

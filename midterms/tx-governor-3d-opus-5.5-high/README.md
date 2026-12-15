# Texas governor 2026 in 3D

[index.html](index.html) extrudes all 254 Texas counties into stacked towers for the
November 3, 2026 governor race: height is county population, and each tower is split from
the ground up into votes for the county's losing major-party candidate, other candidates (gold),
the county's winner, and everyone who cast no vote for governor (translucent grey). Gina Hinojosa
(D) is blue and Greg Abbott (R) red, so Harris County runs red, gold, blue, grey. Three.js from
a CDN, no build step.

Views: **People** (the stacked population tower), **Votes only** (height = governor votes),
**Equal height** (shares only), **Dots (flat)** (a 2D dot-density map: dots scattered at random
inside each county, colored by group, with fewer people per dot as you zoom in). The denominator can be total population, adults 18+ or
registered voters; height can be linear or square root. The view is kept in the URL hash.

## Data

| Source | Used for |
| --- | --- |
| [Texas SOS results feed](https://goelect.txelections.civixapps.com/ivis-enr-ui/races), election 53815 | Governor votes by county and candidate, registered voters, ballots cast |
| Census Vintage 2025 county estimates (`co-est2025-alldata.csv`, `cc-est2025-agesex-48.csv`) | Total population and population 18+, July 1, 2025 |
| Census cartographic boundary counties 2024, 1:500k | County outlines |
| TIGER/Line 2024 primary roads, Gazetteer 2024 places, Vintage 2025 city estimates | Interstates and city labels |

County, not precinct: the Texas Legislative Council publishes statewide precinct (VTD)
shapes, but 2026 general-election returns by precinct are not yet published statewide.

## Refresh

Stdlib Python only, nothing to install.

```bash
python3 scripts/fetch.py --force   # re-download everything into data/raw/ (gitignored)
python3 scripts/build.py           # writes data/governor.json
```

`build.py` asserts that the 254 county returns sum exactly to the SOS statewide totals per
candidate, that every SOS county matches a Census county, and that the population vintages
line up. It projects to Texas Centric Albers Equal Area (EPSG:3083) and simplifies outlines
to 250 m. Only `data/governor.json` (about 300 KB) is committed.

Snapshot built from the SOS feed last updated Dec 8, 2026 (canvass totals).
Loving County shows more governor votes than its estimated adult population; the grey share
is shown as zero there.

# The vote around Lake Worth, drawn on houses

A dot-density map that uses real homes for dots. It covers the 65 Tarrant County precincts that touch a circle 5 miles around Lake Worth, Texas. In each precinct, homes picked at random turn red, blue or gray until the counts match the precinct's 2026 vote.

**The colors don't show how anyone voted.** Ballots are secret and counted by precinct. The data files hold no colors: the page shuffles the homes each time it loads, and **Pick again** shuffles them once more.

## What the colors count

- **Registered voters** (default): red and blue are each candidate's share of the precinct's registered voters. Gray is everyone who didn't vote in the race, plus votes for other candidates.
- **Votes cast**: gray is other candidates only.

Counts are rounded to whole homes by largest remainder. A shuffle puts each precinct's homes in line: red fills from the front, blue from the back, gray is between. Changing the race keeps the line, so only the homes needed for the new totals change.

## Which buildings are homes

`kind_of` and `sort_buildings` in `scripts/build.py` decide.

| OpenStreetMap `building` | Treated as |
| --- | --- |
| `house`, `detached`, `bungalow`, `farm`, `cabin` | One home |
| `static_caravan` | One mobile home |
| `terrace`, `semidetached_house` | One home per 130 m² of footprint |
| `apartments` | `building:flats` if given, or else footprint × floors (2 unless mapped) × 0.85 ÷ 85 m² |
| `residential` | A house, or apartments above 400 m² |
| `yes`, with no other use tagged | A house if it passes the rules below |
| Anything else | Left out |

About a third of the homes' buildings are tagged only `building=yes`. One counts as a house when it:

- has a footprint of 55 to 600 m². On land mapped as residential it can reach 1,500 m² (Westover Hills has mansions that size), and a long narrow one counts as apartments;
- isn't on commercial, retail, industrial, school, church, park, cemetery or airfield land;
- doesn't front a highway, unless it has an address or is on residential land;
- isn't a small building with a bigger one between it and the street, which is most likely a garage.

Each building with several homes is cut into that many pieces on a grid, so each home gets its own color.

Registered voters per home is the check on all this. It runs from 0.6 to 2.4 in every precinct but 4832 (3.2), where homes are probably missing from OpenStreetMap. `python3 scripts/build.py --report` lists every precinct.

## Data

| File | Holds |
| --- | --- |
| `data/map.json` | Precinct outlines, votes, registered voters and home counts; roads, water, parks, place names. Metres from Lake Worth's city point |
| `data/homes.bin.gz` | Outlines of 82,738 homes, 0.54 MB. The layout is described in `write_homes` |

| Source | Used for |
| --- | --- |
| [Tarrant County results, official canvass](https://results.enr.clarityelections.com/TX/Tarrant/127297/387105/reports/detailxml.zip) | Votes, ballots and registered voters by precinct |
| [Texas Legislative Council precincts](https://data.capitol.texas.gov/dataset/precincts) (Precincts26P) | Precinct outlines |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) through Overpass, ODbL | Buildings, land use, roads, water |

### Simplified outlines

Outlines are stored in the simplest form that shares at least 88% of the original (overlap ÷ union):

1. **Rectangle**, 61% of the pieces: a position, an angle, a width and a height.
2. **Square corners**, 36%: the same, with more wall lengths. Each wall turns 90° from the last, so a length is enough and the last two follow from the rest. This keeps L-shaped houses.
3. **Anything else**, 2%: corner by corner.

Walls are rounded to 25 cm, positions to 50 cm and angles to 0.7°. The file is 0.54 MB, down from 1.50 MB with full outlines. Plain rectangles for everything would take about 0.34 MB but lose the L-shapes. `CLOSE` in `build.py` sets the 88%.

The county lists a few limited and federal-only ballots apart from each precinct (`4285 - L01`). They are added to the precinct here, so totals can be a few votes higher than on the [Tarrant County 2026 page](../tarrant-2026/), which leaves them out.

## Refresh

```bash
python3 scripts/fetch.py            # downloads to .raw/ (gitignored, about 180 MB); --force downloads again
python3 scripts/build.py --report   # writes data/, about 20 seconds
```

`fetch.py` uses only the standard library. `build.py` also needs shapely 2. The build stops if the county totals don't add up, a precinct has no results, or a race has more votes than ballots.

To map another place, change `CENTER` and `RADIUS` in `build.py` and the two boxes in `fetch.py`. The results and the precinct filter are for Tarrant County only.

# Texas for president 2024, precinct by precinct, in 3D

The 2024 presidential vote in all 9,712 Texas voting districts (VTDs), each extruded into a stacked tower. It's the precinct-level companion to the [2026 governor county map](../tx-governor-3d-opus-5.5-high/).

## Views

- **People.** The tower holds everyone in the precinct under the chosen measure (total population, adults 18+ or registered voters). From the ground up: votes for whichever of Harris and Trump lost the precinct, then other candidates (Stein, Oliver, write-ins), then the winner, then a translucent grey shell for everyone who cast no vote for president.
  - **Height per sq. mile** (default): height is density, so a tower's volume is its people.
    - Area for height has a floor of 0.25 km², and height is capped at 1.5× the 99.8th-percentile density. This keeps tiny dormitory or jail precincts from standing as needles.
  - **Height total**: height is the precinct's count. Precincts are drawn to similar sizes, so this is nearly flat.
  - **Square root** (default) or **Linear** scale.
- **Equal height.** Every tower is the same height, so shares compare directly.
- **Dots (flat).** A dot-density map with dots scattered at random inside each precinct. Each dot stands for fewer people as you zoom in.
- **Non-voters: Show / Hide** applies to every view. Hidden, the towers rise with presidential votes alone, equal-height bands become each precinct's split of the vote, and the dot map shows only voters.
- **Show one county.** Type a county name, or click a row in the table, and every other county's towers and dots drop out; roads and county lines stay as the base map. The totals bar switches to that county, and the link keeps it (`#county=48439`). The × brings back the whole state.
- **Turn / Move.** Sets what a plain drag does in the 3D views. Right-drag, shift-drag, two fingers and the arrow keys always move the map, which stays over Texas.

## Simplifying the outlines

Neighboring precincts in the TLC shapefile share their border vertices exactly. 97% of edges are used by two precincts at centimeter precision; the rest are the state's edge. `build.py` therefore simplifies borders, not precinct rings:

1. It finds junctions, the vertices where the set of neighbors changes, such as where three precincts meet or the state edge begins.
2. It cuts every ring into arcs between junctions. A border two precincts share becomes a single arc.
3. It simplifies each arc once (Douglas–Peucker, 40 m), keeping its end points fixed. Neighbors therefore keep identical edges, with no slivers or gaps between them.
4. A ring that would collapse or lose more than half its area keeps its full-detail arcs, as do its neighbors on those arcs.

The 2.3 million border points shrink to 255,000 across 27,448 arcs. A precinct is stored as lists of arc indices, as in TopoJSON. The arcs are one running delta chain in 10 m units.

County borders come from the same arcs: those on the state's edge or between precincts of two counties. They line up exactly with the precinct edges.

`data/president.json` is 2.7 MB, or 1.0 MB gzipped. The previous per-precinct simplification was 3.8 MB, with small gaps and overlaps along shared borders.

## How it draws 9,712 towers

The towers can't be one mesh per precinct per segment, the way the governor page does it: that would be about 39,000 draw calls.

- All precincts share one indexed geometry. It holds wall vertices at z = 0 and z = 1, and roofs triangulated with earcut.
- Each vertex carries its precinct's index.
- A float texture holds every precinct's segment base and height, and the vertex shader moves vertices from it. Switching views animates by rewriting the texture each frame.
- Lighting uses flat shading from screen-space derivatives, so the geometry needs no normals.
- Hover and tap render the precincts in id colors to a 1×1 target. City labels are hidden behind nearer, taller towers using a quarter-resolution id buffer.

## Data

| File | Source |
| --- | --- |
| Returns, registered voters, turnout by VTD | Texas Legislative Council, [2024 General VTDs Election Data](https://data.capitol.texas.gov/dataset/comprehensive-election-datasets-compressed-format) |
| VTD outlines and 2020 Census population | Texas Legislative Council, [VTDs_24PG](https://data.capitol.texas.gov/dataset/vtds) |
| County population and adults, July 1, 2024 | Census Vintage 2025 county estimates |
| Interstates, city points | Census TIGER 2024 roads, 2024 Gazetteer and Vintage 2025 city estimates |

Each precinct's 2020 count (total and voting-age) is multiplied by its county's growth factor: the county's 2024 estimate divided by the county's 2020 VTD sum. The precincts in each county therefore add up to the county estimate.

- Growth is uniform within a county, so fast-growing suburbs in slow counties are undercounted.
- In about 250 precincts, the presidential votes outnumber the estimated adults. The grey share is drawn as zero there.

The three TLC files are joined on `VTDKEY`, the statewide district id. Their `CNTYVTD` strings are formatted differently between files.

Statewide totals: Trump 6,393,403; Harris 4,835,134; others 175,991.

## Refresh

```bash
python3 scripts/fetch.py    # downloads to data/raw/ (gitignored); --force to re-download
python3 scripts/build.py    # writes data/president.json
```

Both scripts use only the Python standard library. `build.py` asserts:

- the shapes, returns and population files have the same 9,712 districts;
- every county's grown population matches its Census estimate.

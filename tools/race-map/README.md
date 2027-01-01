# Race map

Give it a race route (KML, KMZ, GPX or GeoJSON) and a few facts, and it writes one self-contained web page for race day:

- the course, with mile or kilometer markers stretched to the certified distance;
- the streets the course runs on and the cross streets it blocks, with estimated times runners are on each;
- parking lots, marked "free to leave" or "boxed in" depending on whether a car can still reach a freeway without crossing the course;
- for every lot and park, the shortest walk to the course (drawn as a dotted line) and to the start; lots and parks more than 5 minutes from every point on the course are left off, boxed-in lots included;
- parks along the course, rail stations, restrooms, cafes and water fountains nearby;
- a Directions row on every lot and park, with icon buttons for Google Maps, Apple Maps and Waze (icons from Simple Icons, CC0): lots go to a mapped car entrance when OSM has one, parks to the spot nearest the course;
- a switch between distances when the race has several (5K, half, marathon…).

Everything except the course comes from OpenStreetMap, pulled for a corridor around the course (half a mile, or 1 km). The page inlines its data, its own styles and script. It links [Bluebonnet](https://danwatt.github.io/bluebonnet-design-system/)'s versioned stylesheet (`dist/1.2/bluebonnet.css`) by relative path, so Bluebonnet fixes reach it without a rebuild; set `bluebonnet_css: inline` in the config for a page that has to stand alone outside this repo. MapLibre and the OpenFreeMap base map load from the web. Example: [Irving Frost Marathon](../../data/irving-frost-marathon/).

## Use

Everything runs in Docker from this folder. Paths are relative to it, and the whole repo is mounted, so routes and output can live anywhere in the repo.

```bash
docker compose build
```

1. Put the route file in a folder for the race, e.g. `data/my-race/route.gpx`. Check what's in it:

   ```bash
   docker compose run --rm race-map tracks ../../data/my-race/route.gpx
   ```

2. Write a config. `init` asks for the race name, date, units, start location, time limit, and for each track its label, certified distance and start time, with guesses filled in:

   ```bash
   docker compose run --rm race-map init ../../data/my-race/route.gpx --out ../../data/my-race/race.yml
   ```

   Non-interactive: add `-y` and flags, e.g. `--name "Cowtown" --date 2027-02-27 --units mi --start 07:00,07:30` (start times in track order).

3. Add race parking and links to the race's pages to `race.yml` (examples are at the bottom of the file `init` writes), then build:

   ```bash
   docker compose run --rm race-map build ../../data/my-race/race.yml
   ```

   This writes `index.html` next to the config. The OpenStreetMap download is cached in `.cache/`; `--refresh` fetches it again, `--data` also writes the analysed data as `race-data.json`.

## Config

```yaml
name: Irving Frost Marathon
date: 2026-12-19
place: Irving, Texas            # kicker line
units: mi                       # mi or km: markers, distances, paces
time_limit: "6:30"              # after each start; per course too. Caps "last finisher" times
start_label: the Plaza at Toyota Music Factory
start_address: 340 W. Las Colinas Blvd
about: One sentence under the headline. Left out, one is written from the course.
corridor: 0.5 mi                # how far around the course to pull OpenStreetMap
walk_speed: 3                   # mph (km/h when units: km); default 3 mph / 4.8 km/h
walk_max_to_start: 15           # optional, minutes: also drop lots farther than this from the start (off by default)
walk_max_to_course: 5           # minutes: lots and parks farther than this from the course (checked per distance)
transit_exclude: [Las Colinas APT]   # station networks or names to leave out (closed systems)
home: ../../                    # optional link in the kicker line
home_label: AI experiments
courses:                        # the first one is what the page opens on
  - route: routes.kml           # relative to this file
    track: Half Marathon        # exact name, part of a name, or 1-based index; needed if the file has several
    label: Half                 # button text
    long: half marathon         # used in sentences
    distance: half marathon     # or 13.1 mi, 21.0975 km, 21097.5 (metres). Left out: guessed
    start: "07:30"              # 24-hour; quote it (YAML reads 10:15 unquoted as a number, which is handled, but still)
    time_limit: "4:00"          # optional, overrides the race-wide one
parking:                        # race-designated parking; snapped to the OSM lot it's in
  - name: Urban Towers garage
    at: [32.87204, -96.94444]   # lat, lon
    note: $12.99, card only, opens 5 a.m.
sources:                        # listed at the foot of the page
  - [Race page, "https://example.com", What it was used for]
out: index.html
```

## Getting a route file

- **Garmin Connect, Strava, RunGo, MapMyRun, OnTheGoMap, Google My Maps**: export GPX or KML from the course page.
- **plotaroute.com** (common for race course maps): scripts are blocked by a Cloudflare check. Open a route page, paste [`helpers/plotaroute-to-kml.js`](helpers/plotaroute-to-kml.js) into the browser console (edit its `IDS` for several courses), and it downloads `routes.kml`.
- **A PDF or image only**: trace it in Google My Maps or [geojson.io](https://geojson.io) and export. A hand-drawn line works: the street matching allows 16 m of slop and was checked with points 80 m apart jittered by 6 m.

Draw the line in running direction. A KML track made of several pieces is joined end to end; waypoints in the file (water stops, say) show on the map.

## How it works

- `racemap/routes.py` reads the route formats and guesses certified distances from names or standard lengths.
- `racemap/osm.py` builds one Overpass `around` query per course (streets, parking and entrances, parks, stations, restrooms, cafes, water), tries three public endpoints, and caches the answer by query hash.
- `racemap/analyze.py` does the work:
  - **Street matching**: each 5 m of course goes to the nearest OSM way within 16 m that runs the same direction (within 35°), smoothed over 50 m. Drivable ways are streets to close; footway, path and cycleway are trail.
  - **Crossings**: drivable ways that cut the course and aren't tagged bridge, tunnel or a non-zero layer, and aren't freeway.
  - **Drive-out check**: the drivable ways form a graph with the course's streets and crossings removed. A lot is free to leave if its nearest road (or `parking_entrance`) still connects to a freeway or the corridor's edge. One-way rules are ignored.
  - **Walks**: a footpath graph from OSM (footways, paths, trails, streets with sidewalks; no freeways, no `foot=no`). For each distance, one Dijkstra search runs out from every walk node within 12 m of the course and one from the start; each lot or park starts from any walk node within 20 m of its outline (else the nearest within 200 m). The path to the course is kept for the map. Lots and parks over the course limit (and lots over the start limit, if set) are dropped for that distance, and from the page if no distance keeps them.
  - **Parks**: walked in 25 m steps to find where the course passes within 60 m.
- `page/template.html` and `page/app.js` are the page; `race_map.py build` inlines the data and script into one file and links Bluebonnet's stylesheet (or inlines it, with `bluebonnet_css: inline`). It also inlines the MapLibre half of Bluebonnet's `bluebonnet-tiles.js` (as a `BBTiles` object), which recolors OpenFreeMap's Positron with the `map-*` tokens and follows the light/dark theme; the page's own layers recolor with it.

Times on the page: start time plus distance times pace. Front runners' pace is set for a half and scaled to other distances with Riegel's exponent (1.06); last finishers' pace is capped by the time limit.

## Limits

- No official closure lists: "closed" means the course runs on it.
- Hand-drawn lines along a street with a parallel sidewalk mapped separately may match the sidewalk (then the street isn't listed as closed). Streets get a small preference to offset this.
- Walk times follow mapped paths only. Where OSM has no sidewalks or a garage's stairs aren't mapped, the walk can be longer than in reality, or a lot can be dropped as unreachable.
- Very long courses (100 km+) make a big Overpass query; raise `timeout` in `osm.py` or use a private Overpass instance (`OVERPASS=...`).

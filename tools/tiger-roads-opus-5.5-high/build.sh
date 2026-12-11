#!/usr/bin/env bash
# Build roads.topojson from TIGER/Line 2025 primary + secondary roads, and water.topojson from USGS
# 1:1,000,000 hydrography, and places.topojson from Census place estimates.
# Runs in Docker: docker compose run --rm build (WATER_ONLY=1 to skip roads)
set -euo pipefail
cd "$(dirname "$0")"
bash download.sh
mkdir -p work
if [ -z "${WATER_ONLY:-}" ]; then
# 1. merge states, keep route-numbered roads (plus named segments, for gap filling), drop sub-200 m detail
mapshaper -i raw/*.zip combine-files \
  -each 'fips=this.layer_name.slice(8,10)' target='*' \
  -merge-layers force \
  -filter 'RTTYP=="I" || RTTYP=="U" || RTTYP=="S" || MTFCC=="S1100" || RTTYP=="M"' \
  -simplify dp interval=200 keep-shapes \
  -o work/stage1.json format=geojson precision=0.00001
# 2. pick major routes, collapse divided highways, fill gaps, merge into routes
STATE_MIN_KM=${STATE_MIN_KM:-40} SREF=${SREF:-0} python3 roads.py work/stage1.json work/stage2.json
# 3. join line ends to the road they meet (closing gaps left by the dedupe), then simplify
#    (Douglas-Peucker, 2 km) keeping those junctions, and write compact TopoJSON (one arc per line, ~1 km grid)
SNAP_KM=${SNAP_KM:-1.5} SIMPLIFY=${SIMPLIFY:-2000} python3 junctions.py work/stage2.json work/stage3.json
python3 totopo.py work/stage3.json roads.topojson ${QUANT:-12000}
echo "roads.topojson: $(stat -c %s roads.topojson) bytes, $(gzip -c roads.topojson | wc -c) gzipped"
fi

# Water. Rivers: reaches of Strahler order >= 4 (3 for forks), then water.py keeps order >= 6 plus named rivers
# at least RIVER_MIN_KM long. Lakes: lakes and reservoirs of at least LAKE_SQMI square miles.
ogr2ogr -f GeoJSON -dim XY -lco COORDINATE_PRECISION=5 -select Name,Feature,Strahler,From_node,To_node \
  -where "Strahler>=4 OR (Strahler=3 AND Name LIKE '% Fork %')" work/streams4.json raw/hydro/streaml010g/streaml010g.shp
ORDER_ALL=${ORDER_ALL:-6} RIVER_MIN_KM=${RIVER_MIN_KM:-200} FORK_MIN_KM=${FORK_MIN_KM:-60} python3 water.py work/streams4.json work/rivers.json
mapshaper -i work/rivers.json -simplify dp interval=${RIVER_SIMPLIFY:-2000} keep-shapes \
  -o work/rivers2.json format=geojson precision=0.0001
# USGS splits some lakes into touching pieces (Great Salt Lake and its unnamed arm): name the unnamed
# pieces after the lake they touch, dissolve by name, then apply the size cutoff to the whole lake
mapshaper -i raw/hydro/wtrbdyp010g/wtrbdyp010g.shp -filter "Feature=='Lake' || Feature=='Reservoir'" \
  -filter-fields Name,Area_sq_mi -o work/lakes-all.json format=geojson
python3 lakes.py work/lakes-all.json work/lakes-named.json
mapshaper -i work/lakes-named.json -dissolve2 n -explode \
  -filter "this.area / 2589988.11 >= ${LAKE_SQMI:-8}" -each 'c="l"' -filter-fields c,n \
  -simplify dp interval=${LAKE_SIMPLIFY:-2000} keep-shapes \
  -o work/lakes.json format=geojson precision=0.0001
python3 totopo.py work/rivers2.json,work/lakes.json water.topojson ${QUANT:-12000}
echo "water.topojson: $(stat -c %s water.topojson) bytes, $(gzip -c water.topojson | wc -c) gzipped"

# Places: incorporated places of at least PLACE_MIN people, as points
python3 places.py raw/places/2024_Gaz_place_national.txt raw/places/sub-est2024.csv places.topojson ${PLACE_MIN:-25000}
echo "places.topojson: $(stat -c %s places.topojson) bytes, $(gzip -c places.topojson | wc -c) gzipped"

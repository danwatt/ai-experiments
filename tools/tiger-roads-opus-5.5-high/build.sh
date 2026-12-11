#!/usr/bin/env bash
# Build roads.topojson from TIGER/Line 2025 primary + secondary roads. Runs in Docker: docker compose run --rm build
set -euo pipefail
cd "$(dirname "$0")"
bash download.sh
mkdir -p work
# 1. merge states, keep route-numbered roads (plus named segments, for gap filling), drop sub-200 m detail
mapshaper -i raw/*.zip combine-files \
  -each 'fips=this.layer_name.slice(8,10)' target='*' \
  -merge-layers force \
  -filter 'RTTYP=="I" || RTTYP=="U" || RTTYP=="S" || MTFCC=="S1100" || RTTYP=="M"' \
  -simplify dp interval=200 keep-shapes \
  -o work/stage1.json format=geojson precision=0.00001
# 2. pick major routes, collapse divided highways, fill gaps, merge into routes
STATE_MIN_KM=${STATE_MIN_KM:-40} SREF=${SREF:-0} python3 roads.py work/stage1.json work/stage2.json
# 3. simplify (Douglas-Peucker, 2 km) and write compact TopoJSON (one arc per line, ~1 km grid)
mapshaper -i work/stage2.json -simplify dp interval=${SIMPLIFY:-2000} keep-shapes \
  -o work/stage3.json format=geojson precision=0.0001
python3 totopo.py work/stage3.json roads.topojson ${QUANT:-12000}
echo "roads.topojson: $(stat -c %s roads.topojson) bytes, $(gzip -c roads.topojson | wc -c) gzipped"

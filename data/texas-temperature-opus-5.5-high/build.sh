#!/bin/sh
# Rebuild data.js, counties/*.json and basemap.js from official sources. Run with: docker compose run --rm build
# Pass --refresh (docker compose run --rm build sh build.sh --refresh) to download everything again.
set -e
cd "$(dirname "$0")"
python3 -I fetch.py "$@"
python3 -I build_basemap.py
python3 -I build_data.py

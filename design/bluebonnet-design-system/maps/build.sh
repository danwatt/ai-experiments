#!/bin/sh
# Rebuild the base maps in dist/<version>/maps/. Run from this folder with: docker compose run --rm build
# Pass --refresh (docker compose run --rm build sh build.sh --refresh) to download the sources again.
set -e
cd "$(dirname "$0")"
python3 -I fetch.py "$@"
python3 -I build_texas.py
python3 -I build_tarrant.py
python3 -I build_dfw.py
python3 -I build_us.py
python3 -I build_tiles.py
python3 build_seats.py

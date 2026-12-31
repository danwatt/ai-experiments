#!/bin/sh
# Rebuild data.js from the public sources: download (cached in .sources/), then build.
# Run in Docker: docker compose run --rm build
# Pass --refresh (docker compose run --rm build sh build.sh --refresh) to download every file again.
set -e
cd "$(dirname "$0")"
python3 -I fetch_sources.py "$@"
python3 -I build_data.py

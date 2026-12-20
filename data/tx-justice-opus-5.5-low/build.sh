#!/bin/sh
# Rebuild data.js from the official sources. Run in Docker: docker compose run --rm build
# Pass --refresh (docker compose run --rm build sh build.sh --refresh) to download every file again.
set -e
cd "$(dirname "$0")"
python3 -I fetch.py "$@"
python3 -I build_data.py

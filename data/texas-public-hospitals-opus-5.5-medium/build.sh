#!/bin/sh
# Rebuild everything from the official sources: download (cached in .sources/), then build.
# Run in Docker: docker compose run --rm build
# Pass --refresh (docker compose run --rm build sh build.sh --refresh) to download every file again.
# The image has pandas, openpyxl and xlrd (for the old .xls levy files) and pdftotext (poppler).
set -e
cd "$(dirname "$0")"
python3 -I fetch_sources.py "$@"
python3 -I audited/check.py
python3 -I audited/locate_pages.py
python3 -I build_data.py

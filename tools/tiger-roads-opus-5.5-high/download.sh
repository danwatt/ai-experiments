#!/usr/bin/env bash
# Fetch TIGER/Line 2025 primary + secondary roads for every state and DC into raw/ (skips files already there).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p raw
for f in 01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56; do
  z=raw/tl_2025_${f}_prisecroads.zip
  [ -s "$z" ] || curl -sf -o "$z" "https://www2.census.gov/geo/tiger/TIGER2025/PRISECROADS/tl_2025_${f}_prisecroads.zip"
done
ls raw/*.zip | wc -l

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
# USGS National Map small-scale (1:1,000,000) hydrography: streams and waterbodies
mkdir -p raw/hydro
for f in streaml010g.shp_nt00885 wtrbdyp010g.shp_nt00886; do
  t=raw/hydro/$f.tar.gz
  [ -s "$t" ] || curl -sfL -o "$t" "https://prd-tnm.s3.amazonaws.com/StagedProducts/Small-scale/data/Hydrography/$f.tar.gz"
  d=raw/hydro/${f%%.*}
  [ -d "$d" ] || { mkdir -p "$d" && tar xzf "$t" -C "$d"; }
done
# Census place points (2024 Gazetteer) and population (Vintage 2024 estimates)
mkdir -p raw/places
[ -s raw/places/gaz_place.zip ] || curl -sf -o raw/places/gaz_place.zip "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_place_national.zip"
[ -s raw/places/2024_Gaz_place_national.txt ] || unzip -o -q raw/places/gaz_place.zip -d raw/places
[ -s raw/places/sub-est2024.csv ] || curl -sf -o raw/places/sub-est2024.csv "https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/cities/totals/sub-est2024.csv"

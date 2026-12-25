#!/usr/bin/env python3
"""Download the base map sources into raw/geo/. Skips files already there; pass --refresh to download again."""
import os, subprocess, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
GEO = os.path.join(HERE, "raw", "geo")
REFRESH = "--refresh" in sys.argv
UA = {"User-Agent": "bluebonnet-basemap/1.0"}
SOURCES = {
    "counties-10m.json": "https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/counties-10m.json",
    "ne_10m_roads.zip": "https://naciscdn.org/naturalearth/10m/cultural/ne_10m_roads.zip",
    "ne_10m_populated_places_simple.zip": "https://naciscdn.org/naturalearth/10m/cultural/ne_10m_populated_places_simple.zip",
    "ne_10m_ocean.zip": "https://naciscdn.org/naturalearth/10m/physical/ne_10m_ocean.zip",
    "ne_10m_lakes.zip": "https://naciscdn.org/naturalearth/10m/physical/ne_10m_lakes.zip",
    "ne_10m_lakes_north_america.zip": "https://naciscdn.org/naturalearth/10m/physical/ne_10m_lakes_north_america.zip",
    "ne_10m_rivers_lake_centerlines.zip": "https://naciscdn.org/naturalearth/10m/physical/ne_10m_rivers_lake_centerlines.zip",
    "ne_10m_rivers_north_america.zip": "https://naciscdn.org/naturalearth/10m/physical/ne_10m_rivers_north_america.zip",
    # House districts of the 118th Congress, to place one hex per seat.
    "cb_2023_us_cd118_500k.zip": "https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_us_cd118_500k.zip",
    # Tarrant County (FIPS 48439): Census cartographic boundaries and TIGER/Line features.
    "cb_2023_us_county_500k.zip": "https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_us_county_500k.zip",
    "cb_2023_48_unsd_500k.zip": "https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_48_unsd_500k.zip",
    "cb_2023_48_place_500k.zip": "https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_48_place_500k.zip",
    "tl_2023_48439_roads.zip": "https://www2.census.gov/geo/tiger/TIGER2023/ROADS/tl_2023_48439_roads.zip",
    "tl_2023_48439_areawater.zip": "https://www2.census.gov/geo/tiger/TIGER2023/AREAWATER/tl_2023_48439_areawater.zip",
    "tl_2023_48439_linearwater.zip": "https://www2.census.gov/geo/tiger/TIGER2023/LINEARWATER/tl_2023_48439_linearwater.zip",
    # Dallas–Fort Worth: TIGER/Line features for Dallas (48113), Denton (48121) and Collin (48085) beside Tarrant,
    # and runway ends from OurAirports (public domain, compiled from FAA data).
    **{f"tl_2023_{c}_{layer}.zip": f"https://www2.census.gov/geo/tiger/TIGER2023/{layer.upper()}/tl_2023_{c}_{layer}.zip"
       for c in ("48113", "48121", "48085") for layer in ("roads", "areawater", "linearwater")},
    "ourairports_runways.csv": "https://davidmegginson.github.io/ourairports-data/runways.csv",
}

os.makedirs(GEO, exist_ok=True)
for name, url in SOURCES.items():
    path = os.path.join(GEO, name)
    if REFRESH or not os.path.exists(path):
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=600) as r, open(path + ".part", "wb") as f:
            while chunk := r.read(1 << 20):
                f.write(chunk)
        os.replace(path + ".part", path)
        print("downloaded", name)
    if name.endswith(".zip") and (REFRESH or not os.path.isdir(path[:-4])):
        subprocess.run(["unzip", "-o", "-q", path, "-d", path[:-4]], check=True)

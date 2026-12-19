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

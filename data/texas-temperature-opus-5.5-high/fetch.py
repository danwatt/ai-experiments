#!/usr/bin/env python3
"""Download every source file into raw/ (git-ignored). Skips files already there unless --refresh.

- NOAA NCEI nClimDiv (U.S. Climate Divisional Database), monthly, 1895 to last month:
  average, daily-high and daily-low temperature for every state and every county.
  The files carry a processing date in their names; the newest set in the directory is used.
- nClimDiv station inventories (tmax and tmin): every GHCN-Daily station used in each month's
  gridded values. The national files are ~340 MB each, so they are streamed and only Texas
  lines (state code 41) are kept.
- GHCN-Daily station list, for station names.
- County outlines (us-atlas, Census cartographic boundaries) and Natural Earth roads and cities.
"""
import json, os, re, subprocess, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
REFRESH = "--refresh" in sys.argv
UA = {"User-Agent": "Mozilla/5.0 (data refresh script)"}
BASE = "https://www.ncei.noaa.gov/monitoring-content/data/us/climdiv/monthly/current/"
SERIES = ["tmpcst", "tmaxst", "tminst", "tmpccy", "tmaxcy", "tmincy"]
GEO = {
    "counties-10m.json": "https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/counties-10m.json",
    "ne_10m_roads.zip": "https://naciscdn.org/naturalearth/10m/cultural/ne_10m_roads.zip",
    "ghcnd-stations.txt": "https://www.ncei.noaa.gov/pub/data/ghcn/daily/ghcnd-stations.txt",
    "ne_10m_populated_places_simple.zip": "https://naciscdn.org/naturalearth/10m/cultural/ne_10m_populated_places_simple.zip",
}


def get(url, path):
    if os.path.exists(path) and not REFRESH:
        return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=600) as r, open(path + ".part", "wb") as f:
        while chunk := r.read(1 << 20):
            f.write(chunk)
    os.replace(path + ".part", path)
    print("downloaded", os.path.relpath(path, HERE))
    return True


def get_texas_lines(url, path):
    """Stream a national station inventory and keep only lines whose state/division code starts with 41 (Texas)."""
    if os.path.exists(path) and not REFRESH:
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    n = size = 0
    name = url.rsplit("/", 1)[1]
    print("streaming", name, "(about 340 MB, keeping Texas lines)")
    with urllib.request.urlopen(req, timeout=1200) as r, open(path + ".part", "w") as f:
        for raw in r:
            size += len(raw)
            if size // (50 << 20) != (size - len(raw)) // (50 << 20):
                print(f"  {size >> 20} MB read, {n} Texas lines")
            line = raw.decode("ascii", "replace")
            if line[32:34] == "41":
                f.write(line); n += 1
    os.replace(path + ".part", path)
    print("kept", n, "Texas station-months from", name)


def main():
    listing = urllib.request.urlopen(urllib.request.Request(BASE, headers=UA), timeout=60).read().decode()
    stamps = sorted(set(re.findall(r'climdiv-tmpcst-v([\d.]+-\d{8})"', listing)))
    if not stamps:
        sys.exit("no climdiv-tmpcst file in " + BASE)
    stamp = stamps[-1]
    manifest = {"base": BASE, "version": stamp, "files": {}}
    for s in SERIES:
        name = f"climdiv-{s}-v{stamp}"
        get(BASE + name, os.path.join(RAW, "climdiv", f"{s}.txt"))
        manifest["files"][s] = BASE + name
    for el in ("tmax", "tmin"):
        name = f"climdiv-{el}-inv-v{stamp}"
        get_texas_lines(BASE + name, os.path.join(RAW, "climdiv", f"{el}-inv-tx.txt"))
        manifest["files"][f"{el}-inv"] = BASE + name

    for name, url in GEO.items():
        path = os.path.join(RAW, "geo" if name.endswith((".zip", ".json")) else "", name)
        if get(url, path) and name.endswith(".zip"):
            subprocess.run(["unzip", "-o", "-q", path, "-d", os.path.join(RAW, "geo", name[:-4])], check=True)

    # A stale file from an older processing date must not mix with new ones.
    old = os.path.join(RAW, "manifest.json")
    if os.path.exists(old) and json.load(open(old)).get("version") != stamp and not REFRESH:
        print("note: raw/ holds files from", json.load(open(old))["version"], "- run with --refresh to replace them")
        manifest["version"] = json.load(open(old))["version"]
        manifest["files"] = json.load(open(old))["files"]
    with open(old, "w") as f:
        json.dump(manifest, f, indent=1)
    print("nClimDiv version", manifest["version"])


if __name__ == "__main__":
    main()

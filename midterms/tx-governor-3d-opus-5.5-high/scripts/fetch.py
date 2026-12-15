#!/usr/bin/env python3
"""Download every raw source into data/raw/ (gitignored). Stdlib only.

    python3 scripts/fetch.py          # skip files already downloaded
    python3 scripts/fetch.py --force  # re-download (e.g. after SOS updates results)
"""
import json, sys, time, urllib.request
from pathlib import Path

RAW = Path(__file__).resolve().parent.parent / 'data' / 'raw'
CIVIX = 'https://goelect.txelections.civixapps.com/api-ivis-system/api/s3/enr/election'
CENSUS = 'https://www2.census.gov'
ELECTION = 53815  # Texas SOS: November 3, 2026 general election

SOURCES = {
    'sos_election.json': f'{CIVIX}/{ELECTION}',
    'sos_counties.json': f'{CIVIX}/countyInfo/{ELECTION}',
    'cb_2024_us_county_500k.zip': f'{CENSUS}/geo/tiger/GENZ2024/shp/cb_2024_us_county_500k.zip',
    'co-est2025-alldata.csv': f'{CENSUS}/programs-surveys/popest/datasets/2020-2025/counties/totals/co-est2025-alldata.csv',
    'cc-est2025-agesex-48.csv': f'{CENSUS}/programs-surveys/popest/datasets/2020-2025/counties/asrh/cc-est2025-agesex-48.csv',
    'sub-est2025_48.csv': f'{CENSUS}/programs-surveys/popest/datasets/2020-2025/cities/totals/sub-est2025_48.csv',
    'tl_2024_48_prisecroads.zip': f'{CENSUS}/geo/tiger/TIGER2024/PRISECROADS/tl_2024_48_prisecroads.zip',
    '2024_Gaz_place_national.zip': f'{CENSUS}/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_place_national.zip',
}


def main():
    force = '--force' in sys.argv
    RAW.mkdir(parents=True, exist_ok=True)
    for name, url in SOURCES.items():
        path = RAW / name
        if path.exists() and not force:
            print('have', name)
            continue
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (data refresh script)'})
        with urllib.request.urlopen(req, timeout=120) as resp:
            body = resp.read()
        path.write_bytes(body)
        (RAW / (name + '.source.json')).write_text(json.dumps(
            {'url': url, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%S%z'), 'bytes': len(body)}, indent=1))
        print('got ', name, len(body))


if __name__ == '__main__':
    main()

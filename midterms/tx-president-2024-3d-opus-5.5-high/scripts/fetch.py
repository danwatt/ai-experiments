#!/usr/bin/env python3
"""Download every raw source into data/raw/ (gitignored). Stdlib only.

    python3 scripts/fetch.py          # skip files already downloaded
    python3 scripts/fetch.py --force  # re-download everything
"""
import json, sys, time, urllib.request
from pathlib import Path

RAW = Path(__file__).resolve().parent.parent / 'data' / 'raw'
TLC = 'https://data.capitol.texas.gov/dataset'
CENSUS = 'https://www2.census.gov'

SOURCES = {
    # Texas Legislative Council: 2024 primary & general VTDs, their 2020 Census population, and returns by VTD
    'vtds_24pg.zip': f'{TLC}/4d8298d0-d176-4c19-b174-42837027b73e/resource/906f47e4-4e39-4156-b1bd-4969be0b2780/download/vtds_24pg.zip',
    'vtds_24pg_pop.zip': f'{TLC}/4d8298d0-d176-4c19-b174-42837027b73e/resource/bf9b54a8-090c-41d0-8f00-e263fc1789c5/download/vtds_24pg_pop.zip',
    '2024-general-vtds-election-data.zip': f'{TLC}/35b16aee-0bb0-4866-b1ec-859f1f044241/resource/e1cd6332-6a7a-4c78-ad2a-852268f6c7a2/download/2024-general-vtds-election-data.zip',
    # Census: county estimates (July 1, 2024), roads, city points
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
        with urllib.request.urlopen(req, timeout=300) as resp:
            body = resp.read()
        path.write_bytes(body)
        (RAW / (name + '.source.json')).write_text(json.dumps(
            {'url': url, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%S%z'), 'bytes': len(body)}, indent=1))
        print('got ', name, len(body))


if __name__ == '__main__':
    main()

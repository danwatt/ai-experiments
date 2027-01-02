#!/usr/bin/env python3
"""Download the raw sources to .raw/ (gitignored). Files already there are kept; --force fetches them again.

    python3 scripts/fetch.py [--force]

Stdlib only. OpenStreetMap comes from the public Overpass API, two queries at a time.
"""
import sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RAW = Path(__file__).resolve().parent.parent / '.raw'
OVERPASS = 'https://overpass-api.de/api/interpreter'
UA = {'User-Agent': 'static-map-build/1.0'}

# South, west, north, east. NEAR holds every precinct that touches the 5-mile circle; WIDE is the
# surroundings, for lakes and main roads that run off the edge of the study area.
NEAR = '32.712,-97.558,32.914,-97.338'
WIDE = '32.600,-97.720,33.030,-97.170'

FILES = {
    'precincts26p.zip': 'https://data.capitol.texas.gov/dataset/d04c72b9-16c4-4ab2-8c6d-c666d41e04b7/resource/'
                        '33ec5b30-ee4d-424f-9769-57b87cb5e311/download/precincts26p.zip',
    'detailxml.zip': 'https://results.enr.clarityelections.com/TX/Tarrant/127297/387105/reports/detailxml.zip',
}
OSM = {
    'osm-buildings.json': f'(way[building]({NEAR});relation[building]({NEAR}););out geom qt;',
    # What the ground is used for: sorts buildings tagged only building=yes, and draws parks and runways.
    'osm-landuse.json': f'''(
        way[landuse]({NEAR});relation[landuse]({NEAR});
        way[leisure~"^(park|golf_course|nature_reserve)$"]({NEAR});relation[leisure~"^(park|golf_course|nature_reserve)$"]({NEAR});
        way[amenity~"^(school|college|hospital|place_of_worship)$"]({NEAR});relation[amenity~"^(school|college|hospital|place_of_worship)$"]({NEAR});
        way[aeroway~"^(aerodrome|runway)$"]({NEAR});relation[aeroway=aerodrome]({NEAR});
        way[military]({NEAR});relation[military]({NEAR}););out geom qt;''',
    'osm-roads.json': f'way[highway~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street)(_link)?$"]({NEAR});out geom qt;',
    'osm-context.json': f'''(
        way[highway~"^(motorway|trunk|primary|secondary)$"]({WIDE});
        way[natural=water]({WIDE});relation[natural=water]({WIDE});
        way[waterway=river]({WIDE});
        node[place~"^(city|town|village)$"]({WIDE}););out geom qt;''',
}


def save(name, request):
    dest = RAW / name
    if dest.exists() and '--force' not in sys.argv:
        return f'{name}: kept'
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=330) as r:
                body = r.read()
            if name.endswith('.json') and b'"elements"' not in body[:2000]:
                raise OSError('Overpass sent no data: ' + body[:200].decode('utf8', 'replace'))
            if name.endswith('.json') and b'"remark"' in body[-2000:]:
                raise OSError('Overpass stopped early: ' + body[-300:].decode('utf8', 'replace'))
            part = dest.with_suffix('.part')
            part.write_bytes(body)
            part.replace(dest)
            return f'{name}: {len(body) / 1e6:.1f} MB'
        except OSError as e:
            if attempt == 3:
                raise
            print(f'{name}: {e}; trying again', file=sys.stderr)
            time.sleep(10 * (attempt + 1))


if __name__ == '__main__':
    RAW.mkdir(exist_ok=True)
    jobs = {n: urllib.request.Request(u, headers=UA) for n, u in FILES.items()}
    for n, q in OSM.items():
        data = urllib.parse.urlencode({'data': '[out:json][timeout:300];' + q}).encode()
        jobs[n] = urllib.request.Request(OVERPASS, data=data, headers=UA)
    with ThreadPoolExecutor(2) as pool:
        for line in pool.map(lambda kv: save(*kv), jobs.items()):
            print(line)

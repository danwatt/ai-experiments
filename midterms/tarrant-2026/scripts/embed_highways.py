#!/usr/bin/env python3
"""Embed Bluebonnet's Tarrant County highways, lakes, rivers and cities in the dashboard HTML.

Reads design/bluebonnet-design-system/dist/<version>/maps/tarrant.js (US Census TIGER/Line, built by
maps/build_tarrant.py in danwatt/bluebonnet-design-system). That file holds Albers page pixels; this turns them back into longitude
and latitude so the page can draw them in the Web Mercator it shares with the precincts and the tiles.
Embedded rather than linked, so the Highways basemap also works from disk and in saved offline copies.
Run it again after the Bluebonnet map changes.
"""
import argparse
import json
import math
from pathlib import Path
import re

ROOT=Path(__file__).resolve().parent.parent
MAP=ROOT.parent.parent/'design/bluebonnet-design-system/dist/1.2/maps/tarrant.js'

def read_map(path):
    text=path.read_text(encoding='utf-8')
    return json.loads(text[text.index('export default ')+len('export default '):].strip().rstrip(';'))

def unprojector(proj):
    """Inverse of project() in bluebonnet-map.js: page pixels -> (lon, lat) in degrees."""
    p1,p2=map(math.radians,proj['parallels'])
    lon0,lat0=map(math.radians,proj['origin'])
    n=(math.sin(p1)+math.sin(p2))/2
    c=math.cos(p1)**2+2*n*math.sin(p1)
    rho0=math.sqrt(c-2*n*math.sin(lat0))/n
    def lonlat(px,py):
        x,y=px/proj['k']+proj['x0'],py/proj['k']+proj['y0']
        rho,th=math.hypot(x,rho0+y),math.atan2(x,rho0+y)
        return math.degrees(lon0+th/n),math.degrees(math.asin((c-(rho*n)**2)/(2*n)))
    return lonlat

def build(source):
    lonlat=unprojector(source['proj'])
    # Four decimals is about 10 m; the source is rounded to 0.1 px, about 7 m.
    path=lambda d:re.sub(r'(-?[\d.]+),(-?[\d.]+)',lambda m:'{:.4f},{:.4f}'.format(*lonlat(float(m[1]),float(m[2]))),d)
    return {
        'roads':{k:path(source['roads'][k]) for k in ('i','us')},
        'water':{k:path(source['water'][k]) for k in ('lakes','rivers')},
        # tier 3 places are only dots on the Bluebonnet map, so leave them out: [name, lon, lat, tier]
        'cities':[[name,*(round(v,4) for v in lonlat(x,y)),tier] for name,x,y,_,tier,*_ in source['cities'] if tier<3],
    }

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--html',type=Path,default=ROOT/'index.html')
    ap.add_argument('--map',type=Path,default=MAP)
    a=ap.parse_args()
    data=json.dumps(build(read_map(a.map)),separators=(',',':')).replace('<','\\u003c')
    html,count=re.subn(r'(<script type="application/json" id="embedded-highways">)(.*?)(</script>)',
                       lambda m:m[1]+data+m[3],a.html.read_text(encoding='utf-8'),count=1,flags=re.S)
    if count!=1:raise SystemExit('HTML is missing the embedded-highways hook')
    a.html.write_text(html,encoding='utf-8')
    print(f'Wrote {a.html}: {len(data):,} characters of highways, water and cities')

if __name__=='__main__':main()

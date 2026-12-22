"""Checks that the embedded highways line up with the real world and with the precinct boundaries."""
import json
import math
from pathlib import Path
import re
import sys
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import embed_highways

class HighwayTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source=embed_highways.read_map(embed_highways.MAP)
        cls.built=embed_highways.build(cls.source)

    def test_city_halls(self):
        # City hall anchors from Bluebonnet's build_tarrant.py; the map rounds to 0.1 px, about 7 m.
        cities={c[0]:c[1:3] for c in self.built['cities']}
        for name,(lon,lat) in {'Fort Worth':(-97.3290,32.7487),'Arlington':(-97.1081,32.7357)}.items():
            self.assertLess(math.dist(cities[name],(lon,lat)),0.0003,name)

    def test_lines_stay_in_county(self):
        for d in (*self.built['roads'].values(),*self.built['water'].values()):
            for lon,lat in re.findall(r'(-?[\d.]+),(-?[\d.]+)',d):
                self.assertTrue(-97.56<float(lon)<-97.02 and 32.54<float(lat)<33.0,(lon,lat))

    def test_page_is_current(self):
        html=(ROOT/'index.html').read_text(encoding='utf-8')
        embedded=re.search(r'id="embedded-highways">(.*?)</script>',html,re.S)[1]
        self.assertEqual(json.loads(embedded),self.built,'run scripts/embed_highways.py')

if __name__=='__main__':unittest.main()

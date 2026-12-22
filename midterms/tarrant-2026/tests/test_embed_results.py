"""Checks that a copy built for another folder carries its Bluebonnet files with it."""
import base64
import json
from pathlib import Path
import re
import sys
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import embed_results

class InlineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html=embed_results.inline_files((ROOT/'index.html').read_text(encoding='utf-8'),ROOT)

    def test_no_relative_files_left(self):
        self.assertEqual(re.findall(r'<(?:link|script)[^>]* (?:href|src)="\.[^"]*"',self.html),[])

    def test_modules_find_each_other_by_name(self):
        imports=json.loads(re.search(r'<script type="importmap">(.*?)</script>',self.html,re.S)[1])['imports']
        self.assertEqual(set(imports),{'bluebonnet-map','bluebonnet-report'})
        for name,url in imports.items():
            head,body=url.split(',',1)
            self.assertEqual(head,'data:text/javascript;base64')
            code=base64.b64decode(body).decode('utf-8')
            for target in re.findall(r'^import\b.*?from\s*"([^"]+)"',code,re.M|re.S):
                self.assertIn(target,imports,name)

if __name__=='__main__':unittest.main()

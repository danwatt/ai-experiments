#!/usr/bin/env python3
"""Embed compact gzip precinct votes into the dashboard HTML.

Written to another folder (--output dist/index.html), the page also gets its linked Bluebonnet
stylesheets, theme script and modules inlined, so the copy stands alone. In place, the links stay.
"""
import argparse
import base64
import gzip
import json
from pathlib import Path
import re

ROOT=Path(__file__).resolve().parent.parent

def inline_files(html,folder):
    """Put the contents of relative <link rel="stylesheet">, <script src> and import map files in the page."""
    def source(ref):
        path=folder/ref
        if not path.is_file():
            raise SystemExit(f'Cannot inline {ref}: {path} not found')
        return path.read_text(encoding='utf-8')
    def read(tag,ref):
        # A closing tag inside a comment or string would end the inlined element early.
        text=re.sub(r'</(?=script|style)',r'<\\/',source(ref),flags=re.I)
        return f'<{tag}>{text}</{tag}>'
    def modules(match):
        # As in inlineFiles() in index.html: a data: address has no folder, so one module finds another by its name in the map.
        imports=json.loads(match[2])['imports']
        for name,ref in imports.items():
            if ref.startswith('.'):
                text=re.sub(r'(from\s*)"\./(bluebonnet-[\w-]+)\.js"',r'\1"\2"',source(ref))
                imports[name]='data:text/javascript;base64,'+base64.b64encode(text.encode('utf-8')).decode('ascii')
        return match[1]+json.dumps({'imports':imports},separators=(',',':'))+match[3]
    html=re.sub(r'(<script type="importmap">)(.*?)(</script>)',modules,html,flags=re.S)
    relative=r'((?!https?:|//|/|data:)[^"]+)'
    html=re.sub(r'<link rel="stylesheet" href="'+relative+r'">',lambda m:read('style',m.group(1)),html)
    return re.sub(r'<script src="'+relative+r'"></script>',lambda m:read('script',m.group(1)),html)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--html',type=Path,default=ROOT/'index.html')
    ap.add_argument('--data',type=Path,default=ROOT/'data/precinct_results_2026.json.gz')
    ap.add_argument('--output',type=Path,help='Output HTML; defaults to updating --html in place (the served index.html).')
    a=ap.parse_args()
    if a.output is None:
        a.output=a.html
    raw=a.data.read_bytes()
    obj=json.loads(gzip.decompress(raw))
    if not obj.get('rows'):
        raise SystemExit('No votes to embed. Refusing to produce a misleading map.')
    html=a.html.read_text(encoding='utf-8')
    encoded=base64.b64encode(raw).decode('ascii')
    marker=r'(<script id="embedded-precinct-results-gzip" type="text/plain">)(.*?)(</script>)'
    html,count=re.subn(marker,lambda m:m.group(1)+encoded+m.group(3),html,count=1,flags=re.S)
    if count!=1:
        raise SystemExit('HTML is missing embedded-precinct-results-gzip hook; use this package\'s index.html')
    # Ensure a newly built packed file is authoritative over stale uncompressed data.
    html,count=re.subn(r'(<script type="application/json" id="embedded-precinct-results">)(.*?)(</script>)',
                       r'\g<1>null\g<3>',html,count=1,flags=re.S)
    if count!=1:raise SystemExit('Missing existing embedded votes tag')
    if a.output.resolve().parent!=a.html.resolve().parent:
        html=inline_files(html,a.html.resolve().parent)
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text(html,encoding='utf-8')
    print(f'Wrote {a.output}: {len(obj["rows"]):,} vote rows, {len(encoded):,} compressed/base64 characters, {a.output.stat().st_size:,} HTML bytes')

if __name__=='__main__':main()

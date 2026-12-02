#!/usr/bin/env python3
"""Refresh the countywide race tables (election-data JSON in index.html) from Clarity detail XML.

Matches each dashboard contest and candidate to the Clarity XML by exact name
(after whitespace/quote normalization). Any dashboard contest or candidate that
is not found exactly once stops the script; nothing is guessed. Countywide
totals come from each Choice's totalVotes and its VoteType totals:
Absentee -> mail, Early -> early, Election (Day) -> day; the long PDF labels are also accepted.
Only the standard library is used.
"""
import argparse
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parent.parent
METHODS = {'Absentee': 'mail', 'Absentee Voting': 'mail', 'Early': 'early', 'Early Voting': 'early',
           'Election': 'day', 'Election Day': 'day', 'Election Day Voting': 'day'}
HOOK = re.compile(r'(<script\s+id="election-data"\s+type="application/json">)(.*?)(</script>)', re.S)


def key(s):
    s = str(s or '').replace('’', "'").replace('“', '"').replace('”', '"')
    s = re.sub(r'\s*\(W\)\s*$', '', s)
    s = s.replace(',', ' ')  # Clarity varies commas: "Place 2, (Unexpired Term)", "Representative District  93"
    return re.sub(r'\s+', ' ', s).strip().casefold()


def read_xml(path):
    path = Path(path)
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as z:
            entry = next(n for n in z.namelist() if n.lower().endswith('.xml'))
            root = ET.fromstring(z.read(entry))
    else:
        root = ET.parse(path).getroot()
    contests = {}
    for c in root.iter('Contest'):
        choices = {}
        for ch in c.findall('Choice'):
            row = {'total': int(ch.get('totalVotes'))}
            for vt in ch.findall('VoteType'):
                if vt.get('name') in METHODS:
                    row[METHODS[vt.get('name')]] = int(vt.get('votes'))
            choices.setdefault(key(ch.get('text')), []).append(row)
        contests.setdefault(key(c.get('text')), []).append(choices)
    return root.findtext('Timestamp'), contests


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('source', help='Clarity detailxml.zip or detail.xml')
    ap.add_argument('--html', type=Path, default=ROOT / 'index.html')
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    stamp, xml = read_xml(a.source)
    html = a.html.read_text(encoding='utf-8')
    m = HOOK.search(html)
    if not m:
        raise SystemExit('index.html is missing the election-data JSON block')
    data = json.loads(m.group(2))
    problems, changes = [], 0
    for race in data:
        found = xml.get(key(race['name']), [])
        if len(found) != 1:
            problems.append(f"contest {race['name']!r}: {len(found)} XML matches")
            continue
        choices = found[0]
        for cand in race['candidates']:
            rows = choices.get(key(cand['name']), [])
            if len(rows) != 1:
                problems.append(f"{race['name']} / {cand['name']}: {len(rows)} XML matches")
                continue
            new = rows[0]
            if set(new) != {'total', 'mail', 'early', 'day'} or new['total'] != new['mail'] + new['early'] + new['day']:
                problems.append(f"{race['name']} / {cand['name']}: vote types do not sum to total {new}")
                continue
            for k in ('mail', 'early', 'day', 'total'):
                if cand[k] != new[k]:
                    changes += 1
                    cand[k] = new[k]
        extra = set(choices) - {key(c['name']) for c in race['candidates']}
        extra = {e for e in extra if any(r['total'] for r in choices[e])}
        if extra:
            problems.append(f"{race['name']}: XML candidates with votes not on dashboard {sorted(extra)}")
        race['totalVotes'] = sum(c['total'] for c in race['candidates'])
    if problems:
        print('\n'.join(problems), file=sys.stderr)
        raise SystemExit(f'{len(problems)} unmatched items; index.html not changed')
    print(f'Clarity timestamp {stamp}: {changes} vote fields changed across {len(data)} contests')
    if not a.dry_run:
        payload = json.dumps(data, separators=(',', ':'), ensure_ascii=False)
        html = html[:m.start(2)] + payload + html[m.end(2):]
        a.html.write_text(html, encoding='utf-8')
        print('Updated', a.html)


if __name__ == '__main__':
    main()

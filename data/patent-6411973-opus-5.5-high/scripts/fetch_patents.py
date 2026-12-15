"""Download the patent network around US 6,411,973 from Google Patents.

Seeds are the patent, its sibling US 5,153,831 (the compression patent filed
the same day and incorporated by reference) and the family member
US 5,640,552. For each seed we follow backward citations, forward citations
and family citations one hop out. Raw HTML goes to raw/html/, drawings and
PDFs of the seeds to raw/img/ and raw/pdf/. Everything in raw/ is gitignored;
run scripts/extract_patents.py afterwards.

    docker compose run --rm py python -I scripts/fetch_patents.py
"""
import os
import re
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
SEEDS = ["US6411973B1", "US5153831A", "US5640552A"]
UA = "Mozilla/5.0 (patent-research script; static archive)"
REL = ("backwardReferences", "backwardReferencesOrig", "backwardReferencesFamily",
       "forwardReferences", "forwardReferencesOrig", "forwardReferencesFamily")


def get(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return open(path, "rb").read()
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(data)
    time.sleep(1.5)
    return data


def page(pub):
    return get(f"https://patents.google.com/patent/{pub}/en",
               os.path.join(RAW, "html", f"{pub}.html")).decode("utf-8", "replace")


def neighbours(html):
    out = []
    for rel in REL:
        for m in re.finditer(rf'itemprop="{rel}"[^>]*>.*?itemprop="publicationNumber">([A-Z0-9]+)<', html, re.S):
            out.append(m.group(1))
    return out


def main():
    seen = set()
    queue = list(SEEDS)
    for pub in SEEDS:
        html = page(pub)
        seen.add(pub)
        # drawings (full-size only) and the PDF
        for url in sorted(set(re.findall(r'itemprop="full" content="(https://patentimages[^"]+)"', html))):
            name = url.rsplit("/", 1)[1]
            get(url, os.path.join(RAW, "img", name))
        for url in sorted(set(re.findall(r'https://patentimages[^"]+\.pdf', html))):
            get(url, os.path.join(RAW, "pdf", url.rsplit("/", 1)[1]))
        for n in neighbours(html):
            if n not in seen and n not in queue:
                queue.append(n)
    todo = [p for p in queue if p not in seen]
    print(f"{len(SEEDS)} seeds, {len(todo)} neighbours", file=sys.stderr)
    for i, pub in enumerate(todo, 1):
        try:
            page(pub)
            print(f"[{i}/{len(todo)}] {pub}", file=sys.stderr)
        except Exception as e:  # keep going; a few non-US docs 404
            print(f"[{i}/{len(todo)}] {pub} failed: {e}", file=sys.stderr)


if __name__ == "__main__":
    main()

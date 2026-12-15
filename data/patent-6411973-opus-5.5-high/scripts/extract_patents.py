"""Index the downloaded patent pages.

Reads raw/html/*.html (from fetch_patents.py) and writes
  data/patents.json   bibliographic data, abstract and a compression-keyword
                      score for every patent fetched; citation edges for the seeds
  raw/patents-full.json  the same with every patent's citation edges
  raw/text/<pub>.txt  full description and claims, for reading

    docker compose run --rm py python -I scripts/extract_patents.py
"""
import glob
import json
import os
import re

from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
SEEDS = ["US6411973B1", "US5153831A", "US5640552A"]
REL = {
    "backwardReferences": "cites", "backwardReferencesOrig": "cites",
    "backwardReferencesFamily": "family cites",
    "forwardReferences": "cited by", "forwardReferencesOrig": "cited by",
    "forwardReferencesFamily": "family cited by",
}
# Words that suggest a patent describes a compression or text-encoding method.
KEYS = ["compress", "huffman", "lexicon", "nibble", "encod", "token", "dictionary",
        "index", "linked list", "inverted", "posting", "front cod", "bigram", "digram"]


def text(el):
    return re.sub(r"\s+", " ", el.get_text(" ")).strip() if el else ""


def one(soup, prop, attr=None):
    el = soup.find(attrs={"itemprop": prop})
    if not el:
        return None
    return el.get(attr) if attr else text(el)


def parse(path):
    pub = os.path.basename(path)[:-5]
    soup = BeautifulSoup(open(path, encoding="utf-8", errors="replace"), "html.parser")
    rec = {
        "pub": pub,
        "title": (one(soup, "title") or "").replace(" - Google Patents", "").split(" - ", 1)[-1].strip(),
        "inventors": [text(e) for e in soup.find_all(attrs={"itemprop": "inventor"})],
        "assignee": [text(e) for e in soup.find_all(attrs={"itemprop": "assigneeOriginal"}, limit=3)
                     if e.find_parent(attrs={"itemprop": re.compile("References|similar")}) is None],
        "priority": None, "filed": None, "published": None, "application": None,
        "abstract": text(soup.find("section", attrs={"itemprop": "abstract"})),
        "edges": [], "parents": [],
    }
    for k, prop in (("priority", "priorityDate"), ("filed", "filingDate"), ("published", "publicationDate")):
        el = soup.find("time", attrs={"itemprop": prop})
        rec[k] = el.get("datetime") if el else None
    app = soup.find("dd", attrs={"itemprop": "applicationNumber"})
    rec["application"] = text(app) if app else None
    for tr in soup.find_all("tr", attrs={"itemprop": True}):
        prop = tr["itemprop"]
        if prop in REL:
            num = tr.find(attrs={"itemprop": "publicationNumber"})
            title = tr.find(attrs={"itemprop": "title"})
            asg = tr.find(attrs={"itemprop": "assigneeOriginal"})
            pri = tr.find(attrs={"itemprop": "priorityDate"})
            pubd = tr.find(attrs={"itemprop": "publicationDate"})
            rec["edges"].append({
                "rel": REL[prop], "pub": text(num), "title": text(title), "assignee": text(asg),
                "priority": text(pri), "published": text(pubd),
                "examiner": tr.find(attrs={"itemprop": "examinerCited"}) is not None,
            })
        elif prop == "parentApps":
            rec["parents"].append({
                "application": text(tr.find(attrs={"itemprop": "applicationNumber"})),
                "relation": text(tr.find(attrs={"itemprop": "relationType"})),
                "filed": text(tr.find(attrs={"itemprop": "filingDate"})),
            })
    desc = text(soup.find("section", attrs={"itemprop": "description"}))
    claims = text(soup.find("section", attrs={"itemprop": "claims"}))
    body = (desc + " " + claims).lower()
    rec["score"] = {k: body.count(k) for k in KEYS if body.count(k)}
    rec["microfiche"] = "microfiche" in body
    rec["chars"] = len(desc) + len(claims)
    os.makedirs(os.path.join(RAW, "text"), exist_ok=True)
    with open(os.path.join(RAW, "text", pub + ".txt"), "w") as f:
        f.write(f"{pub} {rec['title']}\n\nABSTRACT\n{rec['abstract']}\n\nDESCRIPTION\n")
        # keep paragraph breaks for reading
        d = soup.find("section", attrs={"itemprop": "description"})
        if d:
            for p in d.find_all(["p", "heading", "div"], recursive=True):
                if p.name == "div" and p.find(["p", "div"]):
                    continue
                t = text(p)
                if t:
                    f.write(t + "\n")
        f.write("\nCLAIMS\n" + claims + "\n")
    return rec


def main():
    recs = {}
    for path in sorted(glob.glob(os.path.join(RAW, "html", "*.html"))):
        r = parse(path)
        recs[r["pub"]] = r
    # how each patent relates to the seeds
    for s in SEEDS:
        for e in recs[s]["edges"]:
            if e["pub"] in recs:
                recs[e["pub"]].setdefault("via", []).append({"seed": s, "rel": e["rel"]})
    for s in SEEDS:
        recs[s]["via"] = [{"seed": s, "rel": "seed"}]
    out = sorted(recs.values(), key=lambda r: (r["priority"] or "9999", r["pub"]))
    with open(os.path.join(RAW, "patents-full.json"), "w") as f:
        json.dump(out, f, indent=1)
    # The committed file keeps citation edges only for the seeds.
    for r in out:
        if r["pub"] not in SEEDS:
            r["citations"] = sum(e["rel"].endswith("cites") for e in r["edges"])
            r["citedBy"] = sum(e["rel"].endswith("cited by") for e in r["edges"])
            del r["edges"]
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    with open(os.path.join(ROOT, "data", "patents.json"), "w") as f:
        json.dump(out, f, indent=1)
    print(f"{len(out)} patents")


if __name__ == "__main__":
    main()

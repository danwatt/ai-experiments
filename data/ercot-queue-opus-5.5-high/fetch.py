#!/usr/bin/env python3
"""Download every source file into raw/ (git-ignored). Skips files already there unless --refresh.

- ERCOT GIS Report (MIS report type 15933): the latest month, plus the last report of each earlier
  year back to 2019 for the queue-size history in their "GIM Trends" sheets.
- ERCOT large load PDFs (Batch Zero board update, verification report, data center impact report),
  converted to text so build_data.py can check every hand-entered figure against them.
- County names, shapes and FIPS codes (us-atlas, Census cartographic boundaries).
- The ERCOT region outline (Houston Advanced Research Center, credited to ERCOT, 2021).
"""
import json, os, re, subprocess, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
REFRESH = "--refresh" in sys.argv
UA = {"User-Agent": "Mozilla/5.0 (data refresh script)"}
LIST = "https://www.ercot.com/misapp/servlets/IceDocListJsonWS?reportTypeId=15933"
DOC = "https://www.ercot.com/misdownload/servlets/mirDownload?doclookupId={}"

PDFS = {
    "batch-zero-board-2026-09.pdf": "https://www.ercot.com/files/docs/2026/09/11/14-Batch-Zero-Update.pdf",
    "batch-zero-verification-2026-12-10.pdf": "https://www.ercot.com/files/docs/2026/12/10/Batch_Zero_Verification_and_Audit_Report_2026-12-10-.pdf",
    "data-center-impact-2026-12-10.pdf": "https://www.ercot.com/files/docs/2026/12/10/ERCOT-Data-Center-State-and-Community-Impact-Report-2026-.pdf",
}
GEO = {
    "counties-10m.json": "https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/counties-10m.json",
    "ercot-boundary.geojson": "https://services2.arcgis.com/LYMgRMwHfrWWEg3s/arcgis/rest/services/ERCOT_Boundary/FeatureServer/0/query"
                              "?where=1%3D1&outFields=Name&outSR=4326&geometryPrecision=5&f=geojson",
}


def get(url, path):
    if os.path.exists(path) and not REFRESH:
        return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=180) as r, open(path + ".part", "wb") as f:
        f.write(r.read())
    os.replace(path + ".part", path)
    print("downloaded", os.path.relpath(path, HERE))
    return True


def main():
    # 1. GIS reports
    req = urllib.request.Request(LIST, headers=UA)
    docs = json.load(urllib.request.urlopen(req, timeout=60))["ListDocsByRptTypeRes"]["DocumentList"]
    docs = [d["Document"] for d in docs if d["Document"]["FriendlyName"].startswith("GIS_Report")]
    docs.sort(key=lambda d: d["PublishDate"])
    # Old reports were re-posted in bulk on 2020-06-29, so the publish date says nothing about the
    # month they cover. Use the month in the file name instead.
    months = {m: i for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split(), 1)}
    def period(d):
        # e.g. GIS_Report_November2026, GIS_Report_April_2019, GIS_Report_July_2020_CORRECTION2
        n = d["FriendlyName"].lower().replace("gis_report_", "").replace("_", "")
        year = re.search(r"(20\d\d)", n)
        for m, i in months.items():
            if n.startswith(m) and year:
                return int(year.group(1)), i
        raise ValueError(d["FriendlyName"])
    by_period = {}
    for d in docs:
        by_period[period(d)] = d  # sorted by publish date, so a correction replaces the original
    latest = max(by_period)
    picks = {latest: by_period[latest]}
    for y in sorted({p[0] for p in by_period}):
        last = max(p for p in by_period if p[0] == y)
        picks[last] = by_period[last]
    manifest = {"gis": []}
    for (y, m), d in sorted(picks.items()):
        name = f"gis/GIS_Report_{y}-{m:02d}.xlsx"
        get(DOC.format(d["DocID"]), os.path.join(RAW, name))
        manifest["gis"].append({"year": y, "month": m, "file": name, "docId": d["DocID"],
                                "published": d["PublishDate"], "friendly": d["FriendlyName"],
                                "url": DOC.format(d["DocID"])})
    manifest["latest"] = manifest["gis"][-1]

    # 2. Large load PDFs, as text
    manifest["pdfs"] = {}
    for name, url in PDFS.items():
        path = os.path.join(RAW, "pdf", name)
        if get(url, path) or not os.path.exists(path[:-4] + ".txt"):
            subprocess.run(["pdftotext", "-layout", path, path[:-4] + ".txt"], check=True)
        manifest["pdfs"][name] = url

    # 3. Geography
    for name, url in GEO.items():
        path = os.path.join(RAW, "geo", name)
        if get(url, path) and name.endswith(".zip"):
            subprocess.run(["unzip", "-o", "-q", path, "-d", os.path.join(RAW, "geo", name[:-4])], check=True)

    with open(os.path.join(RAW, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=1)
    print("latest GIS report:", manifest["latest"]["friendly"], "published", manifest["latest"]["published"][:10])


if __name__ == "__main__":
    main()

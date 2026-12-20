"""Download every source file into .sources/ (git-ignored).

  TCJS  Texas Commission on Jail Standards, monthly county jail population report
        and incarceration-rate workbook (links found on the population-reports page).
  Vera  Vera Institute Incarceration Trends, state file (prison counts from BJS
        National Prisoner Statistics, 1950 on).
  FBI   Crime Data Explorer API, monthly violent crime and homicide counts for the
        six largest Texas police departments, 1985 on.
  Census  Annual Survey of State and Local Government Finances, 2022 individual
        unit file (every county's spending on correctional institutions).
  Vera  county file (2022 average daily jail population, the cost denominator).
  LBB   Legislative Budget Board Criminal Justice Uniform Cost Reports (PDF), the
        state's official cost per day for prison, state jail, parole and probation.
  BLS   Consumer Price Index (CPI-U, US city average), to adjust costs for inflation.
  TDCJ  the latest monthly "High Value Dataset" on data.texas.gov (everyone in state
        prison). Only counts by county of conviction, offense code and sentence are
        downloaded; the dataset's names and ID numbers never are.

Pass --refresh to download again, --skip-fbi to make no FBI API calls. Set FBI_API_KEY (an api.data.gov key) to avoid
the DEMO_KEY rate limit.
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, ".sources")
REFRESH = "--refresh" in sys.argv
SKIP_FBI = "--skip-fbi" in sys.argv  # no FBI API calls (rebuild the rest without spending rate limit)
UA = {"User-Agent": "Mozilla/5.0 (data refresh script)"}

TCJS_PAGE = "https://www.tcjs.state.tx.us/population-reports/"
VERA_STATE = "https://raw.githubusercontent.com/vera-institute/incarceration-trends/main/incarceration_trends_state.csv"
VERA_COUNTY = "https://raw.githubusercontent.com/vera-institute/incarceration-trends/main/incarceration_trends_county.csv"
CENSUS_FIN = "https://www2.census.gov/programs-surveys/gov-finances/tables/2022/2022_Individual_Unit_File.zip"
LBB = "https://www.lbb.texas.gov/Documents/Publications/Policy_Report/"
# Uniform Cost Report editions, oldest first; each gives costs for the fiscal years named.
LBB_REPORTS = {
    "lbb_2005.pdf": "Criminal%20Justice%20Uniform%20Cost%20Reports2003-2004.pdf",
    "lbb_2007.pdf": "Criminal%20Justice%20Uniform%20Cost%20Reports2004-2006.pdf",
    "lbb_2009.pdf": "Criminal%20Justice%20Uniform%20Cost%20Reports2006-2008.pdf",
    "lbb_2011.pdf": "Criminal%20Justice%20Uniform%20Cost%20Reports2008-2010.pdf",
    "lbb_2013.pdf": "Criminal%20Justice%20Uniform%20Cost%20Report%20Fiscal%20Years%202010%20to%202012.pdf",
    "lbb_2023.pdf": "7455_Uniform_Cost_Feb_2023.pdf",
}
BLS = "https://api.bls.gov/publicAPI/v1/timeseries/data/"
CPI_SERIES = "CUUR0000SA0"
CPI_SPANS = [(2003, 2012), (2013, 2022), (2023, 2025)]  # the keyless API returns at most 10 years per call
SOCRATA_CATALOG = "https://api.us.socrata.com/api/catalog/v1?domains=data.texas.gov&q=High%20Value%20Dataset&limit=100"
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
          "October", "November", "December"]
FBI = "https://api.usa.gov/crime/fbi/cde/summarized/agency/{ori}/{off}?from=01-1985&to=12-{last}&API_KEY={key}"

# ORI codes for the six largest city police departments in Texas.
CITIES = {
    "TXHPD0000": "Houston",
    "TXSPD0000": "San Antonio",
    "TXDPD0000": "Dallas",
    "TX2270100": "Austin",
    "TX2201200": "Fort Worth",
    "TX0710200": "El Paso",
}
OFFENSES = ["V", "HOM"]  # violent crime, homicide


def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def save(name, url):
    path = os.path.join(SRC, name)
    if os.path.exists(path) and not REFRESH:
        return path
    print("download", url.replace(os.environ.get("FBI_API_KEY", "DEMO_KEY"), "KEY"))
    data = get(url)
    with open(path, "wb") as f:
        f.write(data)
    return path


def save_cpi(start, end):
    path = os.path.join(SRC, f"bls_cpi_{start}_{end}.json")
    if os.path.exists(path) and not REFRESH:
        return
    print("download BLS CPI", start, end)
    body = json.dumps({"seriesid": [CPI_SERIES], "startyear": str(start), "endyear": str(end)}).encode()
    req = urllib.request.Request(BLS, data=body, headers={**UA, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = json.load(r)
    if data.get("status") != "REQUEST_SUCCEEDED":
        sys.exit(f"BLS API refused the CPI request: {data.get('message')}")
    with open(path, "w") as f:
        json.dump(data, f)


def save_tdcj(manifest):
    """Counts of people in state prison by county, offense code and sentence, from the newest monthly file."""
    cat = json.loads(get(SOCRATA_CATALOG))["results"]
    found = []
    for r in cat:
        m = re.fullmatch(r"High Value Dataset:\s*(\w+)\s+(\d{4})", r["resource"]["name"].strip())
        if m and m.group(1) in MONTHS:
            found.append((int(m.group(2)), MONTHS.index(m.group(1)) + 1, r["resource"]["id"]))
    if not found:
        sys.exit("No 'High Value Dataset: <Month> <Year>' on data.texas.gov; TDCJ renamed it")
    year, month, rid = max(found)
    manifest["tdcj"] = {"id": rid, "month": f"{year}-{month:02d}",
                        "page": f"https://data.texas.gov/d/{rid}",
                        "api": f"https://data.texas.gov/resource/{rid}.json"}
    path = os.path.join(SRC, f"tdcj_{year}-{month:02d}.json")
    if os.path.exists(path) and not REFRESH:
        return
    rows, offset = [], 0
    while True:
        q = urllib.parse.urlencode({
            "$select": "county,offense_code,sentence_years,count(*) as n",
            "$group": "county,offense_code,sentence_years",
            "$order": "county,offense_code,sentence_years", "$limit": 50000, "$offset": offset})
        page = json.loads(get(manifest["tdcj"]["api"] + "?" + q))
        rows += page
        if len(page) < 50000:
            break
        offset += 50000
    print(f"download TDCJ {year}-{month:02d}: {len(rows)} count rows, {sum(int(r['n']) for r in rows):,} people")
    with open(path, "w") as f:
        json.dump(rows, f)


def main():
    os.makedirs(SRC, exist_ok=True)
    manifest = {}

    page = get(TCJS_PAGE).decode("utf-8", "replace")
    for key, pat in (("pop", r"PopRptCurrent[^\"']*\.xlsx"), ("rate", r"IncarcerationRateCurrent[^\"']*\.xlsx")):
        m = re.search(r"https://www\.tcjs\.state\.tx\.us/wp-content/uploads/[^\"']*" + pat, page)
        if not m:
            sys.exit(f"TCJS page has no link matching {pat}; the page layout changed")
        manifest["tcjs_" + key] = m.group(0)
        save(f"tcjs_{key}.xlsx", m.group(0))
    manifest["tcjs_page"] = TCJS_PAGE

    save("vera_state.csv", VERA_STATE)
    manifest["vera_state"] = VERA_STATE
    save("vera_county.csv", VERA_COUNTY)
    manifest["vera_county"] = VERA_COUNTY

    save("census_fin_2022.zip", CENSUS_FIN)
    manifest["census_fin"] = CENSUS_FIN
    manifest["census_fin_page"] = "https://www.census.gov/data/datasets/2022/econ/local/public-use-datasets.html"

    for name, file in LBB_REPORTS.items():
        save(name, LBB + file)
    manifest["lbb"] = {name: LBB + file for name, file in LBB_REPORTS.items()}

    for start, end in CPI_SPANS:
        save_cpi(start, end)
    manifest["bls_cpi"] = "https://data.bls.gov/timeseries/" + CPI_SERIES

    save_tdcj(manifest)

    manifest["fbi"] = "https://cde.ucr.cjis.gov/LATEST/webapp/#/pages/explorer/crime/crime-trend"
    manifest["fbi_cities"] = CITIES
    manifest["fetched"] = time.strftime("%Y-%m-%d", time.gmtime())
    with open(os.path.join(SRC, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=1)

    if SKIP_FBI:
        return
    key = os.environ.get("FBI_API_KEY", "DEMO_KEY")
    last = time.gmtime().tm_year
    for ori in CITIES:
        for off in OFFENSES:
            path = os.path.join(SRC, f"fbi_{ori}_{off}.json")
            if os.path.exists(path) and not REFRESH:
                continue
            try:
                body = get(FBI.format(ori=ori, off=off, last=last, key=key))
            except urllib.error.HTTPError as e:
                if e.code != 429:
                    raise
                body = b"OVER_RATE_LIMIT"
            if b"OVER_RATE_LIMIT" in body:
                print("FBI API rate limit hit (DEMO_KEY allows about 30 calls an hour and 50 a day). "
                      "Building with the city files already downloaded; set FBI_API_KEY "
                      "(free at api.data.gov) and run again to fetch the rest.")
                return
            actual = json.loads(body)["offenses"]["actuals"] or {}
            if not any(CITIES[ori] in k for k in actual):
                sys.exit(f"FBI API has no {CITIES[ori]} counts under {ori}: {list(actual)}")
            with open(path, "wb") as f:
                f.write(body)
            print("download FBI", ori, off)
            time.sleep(1)


if __name__ == "__main__":
    main()

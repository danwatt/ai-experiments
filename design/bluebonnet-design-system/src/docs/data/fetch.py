#!/usr/bin/env python3
"""Download the example data the map pages use and write it beside this file. Standard library only:

  python3 src/docs/data/fetch.py

state-population.json   {years, people: {TX: [counts by decade]}}  US Census Bureau, apportionment data, 1910 to 2020
texas-counties.json     {fips: [April 2020, July 2024]}            US Census Bureau, population estimates, vintage 2024
house.json              {date, seats: {"TX-01": "R"}}              unitedstates/congress-legislators (public domain); empty seats are left out
"""
import csv, datetime, io, json, os, re, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
US = open(os.path.join(HERE, "..", "..", "..", "dist", "1.2", "maps", "tiles", "us.js"), encoding="utf-8").read()
SQUARES = json.loads(re.search(r"export const squares = (.*);", US)[1])
FIPS = json.loads(re.search(r"export const fips = (.*);", US)[1])
CODE = {v[0]: k for k, v in SQUARES["tiles"].items()}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "bluebonnet-docs/1.0"})
    return urllib.request.urlopen(req, timeout=120).read()


def save(name, data):
    with open(os.path.join(HERE, name), "w") as f:
        json.dump(data, f, separators=(",", ":"))
    print(name, os.path.getsize(f.name), "bytes")


rows = list(csv.DictReader(io.StringIO(get("https://www2.census.gov/programs-surveys/decennial/2020/data/apportionment/apportionment.csv").decode("utf-8-sig"))))
people = {}
for r in sorted(rows, key=lambda r: r["Year"]):
    if r["Name"] in CODE:
        people.setdefault(CODE[r["Name"]], []).append(int(r["Resident Population"].replace(",", "")))
assert len(people) == 51 and all(len(v) == 12 for v in people.values())
save("state-population.json", {"years": sorted({int(r["Year"]) for r in rows}), "people": dict(sorted(people.items()))})

text = get("https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/counties/totals/co-est2024-alldata.csv").decode("latin-1")
counties = {r["STATE"] + r["COUNTY"]: [int(r["ESTIMATESBASE2020"]), int(r["POPESTIMATE2024"])]
            for r in csv.DictReader(io.StringIO(text)) if r["STATE"] == "48" and r["COUNTY"] != "000"}
assert len(counties) == 254
save("texas-counties.json", counties)

seats = {}
for m in json.loads(get("https://unitedstates.github.io/congress-legislators/legislators-current.json")):
    t = m["terms"][-1]
    if t["type"] == "rep" and t["state"] in FIPS.values() and t["state"] != "DC":
        seats[f"{t['state']}-{t['district']:02d}"] = t["party"][0]
save("house.json", {"date": datetime.date.today().isoformat(), "seats": dict(sorted(seats.items()))})
print(len(seats), "seats filled:", {p: list(seats.values()).count(p) for p in set(seats.values())})

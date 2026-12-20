"""Build data.js from the files fetch.py saved in .sources/.

data.js sets window.TXJ = {
  asOf, jail: { months, counties: {fips: {...}}, state: [...] },
  prison: [{ year, prison, jail, pop, rate }],
  cities: { names, rows: [{ city, year, violent, homicide, pop }], texas: {year: rate}, us: {year: rate} },
  costs: { prison: [{ year, day, real }], cpiBase, compare: {...}, jailYear },
  sources
}
"""
import csv
import json
import os
import re
import subprocess
import zipfile
from collections import defaultdict

import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, ".sources")
MAP = os.path.join(HERE, "..", "..", "design", "bluebonnet-design-system", "dist", "1.2", "maps", "texas.js")

manifest = json.load(open(os.path.join(SRC, "manifest.json")))

# ---------- County FIPS from Bluebonnet's Texas map ----------
_js = open(MAP).read()
_counties = json.loads(_js[_js.index("export default ") + 15:_js.rindex("}") + 1])["counties"]
# Keyed without spaces: TCJS writes both "DeWitt" and "De Witt".
NAME_TO_FIPS = {v["name"].lower().replace(" ", ""): k for k, v in _counties.items()}


def fips_for(name):
    n = re.sub(r"\(.*?\)", "", str(name)).strip().lower()
    return NAME_TO_FIPS.get(n.replace(" ", ""))


# ---------- Jail: TCJS monthly population report ----------
pop = pd.read_excel(os.path.join(SRC, "tcjs_pop.xlsx"), sheet_name="BY COUNTY", header=4)
pop.columns = [" ".join(str(c).split()) for c in pop.columns]
pop = pop.rename(columns={"County/Facility": "name"})
pop["Date"] = pd.to_datetime(pop["Date"])
pop = pop[pop["name"].notna()]

# Groups of TCJS categories. Each is counted for people held locally plus people the county
# houses elsewhere (another county or a private jail): the people this county is jailing.
# Contract inmates (held for someone else) and federal inmates are left out.
GROUPS = {
    "pretrial": ["Pretrial Class C Misdemeanant", "Pretrial Class A&B Misdemeanant",
                 "Pretrial Felons", "Pretrial State Jail Felons (SJF)"],
    "tdcj": ["Convicted Felons and Parole Violators Sentenced TDCJ one of the following Divisions ID, SAFP, ISF",
             "Convicted SJF sentenced to state jail time"],
    "parole": ["Parole Violators or Blue Warrants", "Parole Violators with a New Charge"],
    "sentenced": ["Convicted Misdemeanant", "Felons Whose Penalty has been reduced to a Misdemeanor",
                  "Convicted Felons sentenced to county jail time", "Convicted SJF sentenced to county jail time"],
    "other": ["Benchwarrants", "Others"],
}


def group_cols(cat):
    cols = [c for c in pop.columns
            if re.match(r"^(Local|Elsewhere) (Male|Female) " + re.escape(cat) + "$", c)]
    if len(cols) != 4:
        raise SystemExit(f"TCJS columns for {cat!r}: expected 4, found {cols}")
    return cols


GCOLS = {g: [c for cat in cats for c in group_cols(cat)] for g, cats in GROUPS.items()}
for g, cols in GCOLS.items():
    pop[g] = pop[cols].apply(pd.to_numeric, errors="coerce").fillna(0).sum(axis=1)
pop["held"] = pop[list(GROUPS)].sum(axis=1)
pop["cap"] = pd.to_numeric(pop["Capacity"], errors="coerce")
pop["total"] = pd.to_numeric(pop["Total Jail Population (Local + Contract + Federal)"], errors="coerce")
pop["fips"] = pop["name"].map(fips_for)

facilities = sorted(set(pop.loc[pop["fips"].isna(), "name"]))
print(f"TCJS rows not matched to a county (private jails, Operation Lone Star units): {len(facilities)}")
pop = pop[pop["fips"].notna()]
# "(P)" rows are privately run jails. Where a county also has its own row, the private one is a
# separate facility holding mostly other agencies' inmates (the county's own people sent there
# show up as "housed elsewhere" in its row), so it is dropped. Where it is the only row, it is
# the county jail under private operation.
pop["private"] = pop["name"].astype(str).str.contains(r"\(P\)")
has_own = set(pop.loc[~pop["private"], "fips"])
dropped = sorted(set(pop.loc[pop["private"] & pop["fips"].isin(has_own), "name"]))
print("private facilities dropped:", dropped)
pop = pop[~(pop["private"] & pop["fips"].isin(has_own))]

months = sorted(pop["Date"].unique())
latest = months[-1]
mkeys = [pd.Timestamp(m).strftime("%Y-%m") for m in months]

# County population: TCJS incarceration-rate workbook (the population TCJS divides by).
rate = pd.read_excel(os.path.join(SRC, "tcjs_rate.xlsx"), sheet_name="Incarceration Rate")
rate["fips"] = rate["County"].map(fips_for)
rate = rate[rate["fips"].notna()]
# Report dates are the first of the month. Some older rows carry month-year labels that read as
# day-month ("12-25" for December 2025 comes in as December 25 of this year), and in those rows
# Denton's and DeWitt's populations are swapped, so only first-of-month rows up to the latest
# jail report are used.
rate["Date"] = pd.to_datetime(rate["Date"])
good = rate[(rate["Date"].dt.day == 1) & (rate["Date"] <= latest)]
popn = good.sort_values("Date").groupby("fips").tail(1).set_index("fips")["Countywide Population"].astype(int).to_dict()
# A county missing from every first-of-month row (Cottle) takes its last row in file order.
for f, v in rate.groupby("fips").tail(1).set_index("fips")["Countywide Population"].items():
    popn.setdefault(f, int(v))

counties = {}
for fips, g in pop.groupby("fips"):
    g = g.sort_values("Date").set_index("Date")
    if latest not in g.index:
        continue
    r = g.loc[latest]
    by_m = {pd.Timestamp(d).strftime("%Y-%m"): row for d, row in g.iterrows()}
    nojail = "no jail" in str(r["name"]).lower()
    counties[fips] = {
        "name": _counties[fips]["name"],
        "pop": popn.get(fips),
        "nojail": nojail,
        "held": int(r["held"]),
        **{k: int(r[k]) for k in GROUPS},
        "cap": None if nojail or pd.isna(r["cap"]) else int(r["cap"]),
        "total": None if nojail or pd.isna(r["total"]) else int(r["total"]),
        "fed": int(pd.to_numeric(r[["Male Federal Inmates", "Female Federal Inmates"]], errors="coerce").fillna(0).sum()),
        "contract": int(pd.to_numeric(pd.Series([r["Contract Inmates (In-State Counties Only; Also Excludes Federal)"]]), errors="coerce").fillna(0).iloc[0]),
        "m_held": [int(by_m[k]["held"]) if k in by_m else None for k in mkeys],
        "m_pre": [int(by_m[k]["pretrial"]) if k in by_m else None for k in mkeys],
    }

state = []
for d, g in pop.groupby("Date"):
    state.append({"m": pd.Timestamp(d).strftime("%Y-%m"), "held": int(g["held"].sum()),
                  **{k: int(g[k].sum()) for k in GROUPS}})

print(f"jail: {len(counties)} counties, {len(mkeys)} months, latest {mkeys[-1]}, "
      f"held {state[-1]['held']:,}, pretrial {state[-1]['pretrial'] / state[-1]['held']:.1%}")

# ---------- Prison: Vera Incarceration Trends (BJS National Prisoner Statistics) ----------
vera = [r for r in csv.DictReader(open(os.path.join(SRC, "vera_state.csv"))) if r["state_abbr"] == "TX"]


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


# ---------- Cities: FBI Crime Data Explorer ----------
THIS_YEAR = int(manifest["fetched"][:4])  # the year of the download is never complete
cities = manifest["fbi_cities"]
crows = []
tx_rate, us_rate, tx_pop = defaultdict(float), defaultdict(float), {}
tx_months, us_months = defaultdict(int), defaultdict(int)
for ori, city in cities.items():
    series = {}
    for off in ("V", "HOM"):
        p = os.path.join(SRC, f"fbi_{ori}_{off}.json")
        if not os.path.exists(p):
            print(f"missing {p}; run fetch.py again")
            continue
        d = json.load(open(p))
        act = d["offenses"]["actuals"]
        key = next(k for k in act if city in k and k.endswith("Offenses"))
        agency = key[:-len(" Offenses")]
        yr = defaultdict(list)
        for k, v in act[key].items():
            yr[int(k[3:])].append(v or 0)
        series[off] = yr
        series["pop"] = {int(k[3:]): v for k, v in d["populations"]["population"][agency].items()}
        if off == "V" and not tx_pop:
            for k, v in d["offenses"]["rates"]["Texas Offenses"].items():
                tx_rate[int(k[3:])] += v or 0
                tx_months[int(k[3:])] += 1 if v else 0
            for k, v in d["offenses"]["rates"]["United States Offenses"].items():
                us_rate[int(k[3:])] += v or 0
                us_months[int(k[3:])] += 1 if v else 0
            tx_pop = {int(k[3:]): v for k, v in d["populations"]["population"]["Texas"].items()}
    if "V" not in series:
        continue
    for y in sorted(series["V"]):
        v = series["V"][y]
        # A year counts only when every month has a report (the current year is partial).
        if len(v) != 12 or min(v) <= 0 or y >= THIS_YEAR:
            continue
        h = series.get("HOM", {}).get(y)
        crows.append({"city": city, "year": y, "violent": sum(v),
                      "homicide": sum(h) if h and len(h) == 12 else None,
                      "pop": series["pop"].get(y)})

full = lambda m: {y: round(r, 1) for y, r in sorted(m[0].items()) if m[1][y] == 12 and y < THIS_YEAR}
tx_r, us_r = full((tx_rate, tx_months)), full((us_rate, us_months))
print(f"cities: {len(crows)} city-years, {sorted({r['city'] for r in crows})}")

prison = []
for r in sorted(vera, key=lambda r: int(r["year"])):
    y = int(r["year"])
    p, j = num(r["total_prison_pop"]), num(r["total_jail_pop"])
    if y < 1970 or p is None:
        continue
    tp = tx_pop.get(y)
    prison.append({"year": y, "prison": round(p), "jail": round(j) if j else None, "pop": tp,
                   "rate": round(p / tp * 1e5) if tp else None})

# ---------- Costs: Census county finances, LBB Uniform Cost Reports, BLS CPI ----------
COST_YEAR = 2022  # the latest year every county is counted in the Census finance survey

# Census individual unit file: fixed width. ID (state 2, type 1, county 3, unit 6), item code (3),
# amount in thousands of dollars (12), year (4), flag (1: R reported, S alternative source, I imputed).
# E04 = current operations of correctional institutions (jails; Census counts juvenile
# detention here too).
spend = {}
with zipfile.ZipFile(os.path.join(SRC, "census_fin_2022.zip")) as z:
    member = next(n for n in z.namelist() if "FinEstDAT" in n and n.endswith(".txt"))
    for line in z.open(member).read().decode("latin-1").splitlines():
        if line[:3] == "481" and line[12:15] == "E04":
            spend["48" + line[3:6]] = (int(line[15:27]) * 1000, line.rstrip()[-1])

adp = {}
for r in csv.DictReader(open(os.path.join(SRC, "vera_county.csv"))):
    if r["state_abbr"] == "TX" and r["year"] == str(COST_YEAR) and num(r["total_jail_pop"]) is not None:
        adp[r["county_fips"].zfill(5)] = float(r["total_jail_pop"])

MIN_ADP = 10  # below this, a few people more or less swings the cost per day too much
# Under $25 a day is below what Texas counties pay private jails to hold someone, so the
# Census figure cannot be the whole cost: the county books most jail spending elsewhere
# (usually under the sheriff's office). Those counties are flagged, not mapped.
LOW_DAY = 25
rep_spend = rep_adp = 0
for fips, c in counties.items():
    s_, flag = spend.get(fips, (None, None))
    a = adp.get(fips)
    cost = {"spend": s_, "flag": flag, "adp": round(a, 1) if a is not None else None}
    if s_ and flag in ("R", "S") and a and a >= MIN_ADP and not c["nojail"]:
        day = s_ / a / 365
        if day < LOW_DAY:
            cost["low"] = round(day, 2)
        else:
            cost["day"] = round(day, 2)
            rep_spend += s_
            rep_adp += a
    c["cost"] = cost
n_day = sum(1 for c in counties.values() if "day" in c["cost"])
n_imp = sum(1 for c in counties.values() if c["cost"]["flag"] == "I")
n_low = sum(1 for c in counties.values() if "low" in c["cost"])
jail_day = round(rep_spend / rep_adp / 365, 2)
print(f"county costs: {n_day} counties with reported jail spending, {n_imp} imputed (not mapped), "
      f"{n_low} under ${LOW_DAY} a day (not mapped), statewide ${jail_day}/day for mapped counties")


def pdf_text(name):
    return subprocess.run(["pdftotext", "-layout", os.path.join(SRC, name), "-"],
                          check=True, capture_output=True, text=True).stdout


def lbb_row(text, label, years, edition):
    """Values of the first table row whose label matches and that has one $ value per year."""
    lines = text.splitlines()
    for i, line in enumerate(lines):
        if not re.match(r"^\s*(" + label + r")\s+\$", line):
            continue
        vals = [float(v) for v in re.findall(r"\$\s*([\d,]+\.\d\d)", line.replace(",", ""))]
        if len(vals) != len(years):
            continue
        head = "\n".join(lines[max(0, i - 25):i])
        if str(years[-1]) not in head:
            continue
        return dict(zip(years, vals))
    raise SystemExit(f"{edition}: no {label!r} row with {len(years)} values under a {years[-1]} header")


# Each edition lists the fiscal years it covers; later editions revise earlier years, so the
# newest value wins. The 2005 edition's 2001 and 2002 figures were computed by the former
# Criminal Justice Policy Council with a different method, so the series starts in 2003.
EDITIONS = [
    ("lbb_2005.pdf", [2001, 2002, 2003, 2004], 2003),
    ("lbb_2007.pdf", [2004, 2005, 2006], 2004),
    ("lbb_2009.pdf", [2006, 2007, 2008], 2006),
    ("lbb_2011.pdf", [2008, 2009, 2010], 2008),
    ("lbb_2013.pdf", [2010, 2011, 2012], 2010),
    ("lbb_2023.pdf", list(range(2013, 2023)), 2013),
]
prison_day, prison_src = {}, {}
for name, years, first in EDITIONS:
    row = lbb_row(pdf_text(name), r"Systemwide(?: Cost [Pp]er Day)?(?: Per Bed)?", years, name)
    for y, v in row.items():
        if y >= first:
            prison_day[y], prison_src[y] = v, name

latest_txt = pdf_text(EDITIONS[-1][0])
yrs = EDITIONS[-1][1]
lbb_cmp = {
    "prison": lbb_row(latest_txt, "Systemwide", yrs, "lbb_2023")[COST_YEAR],
    "statejail": lbb_row(latest_txt, "State Jails", yrs, "lbb_2023")[COST_YEAR],
    "parole": lbb_row(latest_txt, "Active Supervision", yrs, "lbb_2023")[COST_YEAR],
    "probation": lbb_row(latest_txt, "Community Supervision", yrs, "lbb_2023")[COST_YEAR],
}

cpi_m = defaultdict(list)
for fn in sorted(os.listdir(SRC)):
    if fn.startswith("bls_cpi_"):
        for d in json.load(open(os.path.join(SRC, fn)))["Results"]["series"][0]["data"]:
            if d["period"].startswith("M") and d["period"] != "M13" and d["value"] != "-":
                cpi_m[int(d["year"])].append(float(d["value"]))
# BLS has no October 2025 index (not collected during the federal shutdown), so a year with
# 11 months counts; its average is the mean of the months published.
cpi = {y: sum(v) / len(v) for y, v in cpi_m.items() if len(v) >= 11}
cpi_base = max(cpi)
prison_cost = [{"year": y, "day": v, "real": round(v * cpi[cpi_base] / cpi[y], 2), "src": prison_src[y]}
               for y, v in sorted(prison_day.items())]
print(f"prison cost: {prison_cost[0]['year']}-{prison_cost[-1]['year']}, "
      f"${prison_cost[0]['day']} to ${prison_cost[-1]['day']} a day; in {cpi_base} dollars "
      f"${prison_cost[0]['real']} to ${prison_cost[-1]['real']}")
print("cost comparison", COST_YEAR, {**lbb_cmp, "county jail": jail_day})

costs = {"year": COST_YEAR, "cpiBase": cpi_base, "prison": prison_cost,
         "compare": {**lbb_cmp, "jail": jail_day, "jailCounties": n_day, "jailImputed": n_imp,
                                    "jailLow": n_low, "lowDay": LOW_DAY, "minAdp": MIN_ADP}}

# ---------- Prison sentences: TDCJ monthly High Value Dataset (counts only) ----------
T = manifest["tdcj"]
trows = json.load(open(os.path.join(SRC, f"tdcj_{T['month']}.json")))
BANDS = [("u2", "Under 2 years"), ("2", "2 to 4 years"), ("5", "5 to 9 years"), ("10", "10 to 19 years"),
         ("20", "20 to 49 years"), ("50", "50 years or more"), ("life", "Life, parole possible"),
         ("lwop", "Life without parole"), ("death", "Death")]
# Offense groups by the first two digits of the Texas DPS offense code (the national NCIC
# offense classification): 09 homicide, 10 kidnapping, 11 sexual assault, 12 robbery, ...
OFFENSES = [("homicide", "Murder and manslaughter", ["09"]),
            ("sex", "Sexual assault and other sex crimes", ["11", "36", "37"]),
            ("robbery", "Robbery", ["12"]),
            ("assault", "Assault and kidnapping", ["10", "13", "16"]),
            ("property", "Burglary, theft and fraud", [f"{i}" for i in range(20, 30)]),
            ("drugs", "Drugs", ["35"]),
            ("dwi", "DWI", ["54"]),
            ("weapons", "Weapons", ["52"]),
            ("other", "Everything else", [])]
OFF_OF = {p: i for i, (_, _, ps) in enumerate(OFFENSES) for p in ps}


def band_of(v):
    if v in ("Life", "Capital Life"):
        return 6
    if v == "LWOP":
        return 7
    if v == "Death":
        return 8
    try:
        y = float(v)
    except (TypeError, ValueError):
        return None
    return 0 if y < 2 else 1 if y < 5 else 2 if y < 10 else 3 if y < 20 else 4 if y < 50 else 5


NB, NO = len(BANDS), len(OFFENSES)
cube = defaultdict(lambda: [0] * (NO * NB))  # fips -> counts, offense-major
unlisted = unmatched = 0
for r in trows:
    n = int(r["n"])
    b = band_of(r.get("sentence_years"))
    f = fips_for(r.get("county") or "")
    if b is None:
        unlisted += n
        continue
    if not f:
        unmatched += n
        continue
    o = OFF_OF.get((r.get("offense_code") or "")[:2], NO - 1)
    cube[f][o * NB + b] += n
tdcj_total = sum(int(r["n"]) for r in trows)
for f, c in counties.items():
    c["prison"] = sum(cube[f]) if f in cube else 0
print(f"tdcj {T['month']}: {tdcj_total:,} people, {unlisted} with no sentence listed, "
      f"{unmatched} with an unmatched county; death row {sum(v[o * NB + 8] for v in cube.values() for o in range(NO))}")
sentences = {"month": T["month"], "total": tdcj_total, "unlisted": unlisted + unmatched,
             "bands": [b[1] for b in BANDS], "offenses": [[k, label] for k, label, _ in OFFENSES],
             "counties": {f: v for f, v in sorted(cube.items())}}

out = {
    "built": manifest["fetched"],
    "jail": {"months": mkeys, "latest": mkeys[-1], "counties": counties, "state": state},
    "prison": prison,
    "cities": {"names": list(cities.values()), "rows": crows, "texas": tx_r, "us": us_r},
    "costs": costs,
    "sentences": sentences,
    "sources": {**{k: manifest[k] for k in ("tcjs_page", "tcjs_pop", "tcjs_rate", "vera_state", "vera_county",
                                            "fbi", "census_fin", "census_fin_page", "bls_cpi")},
                "lbb": manifest["lbb"], "tdcj": T},
}
with open(os.path.join(HERE, "data.js"), "w") as f:
    f.write("// Built by build_data.py from TCJS, TDCJ, Vera, FBI, Census, LBB and BLS files. Do not edit by hand.\n")
    f.write("window.TXJ = " + json.dumps(out, separators=(",", ":")) + ";\n")
print("wrote data.js", os.path.getsize(os.path.join(HERE, "data.js")) // 1024, "KB")

// Texas jails, prisons and city crime. Data: window.TXJ from data.js (build_data.py).
import TX from "../../design/bluebonnet-design-system/dist/1.2/maps/texas.js";
import { bins, choropleth } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-map.js";
import { bars, combobox, esc, stackedBars, factsHTML, fmt, kvHTML, segmented, sparkline, stats, tableHTML, themeToggle, tipHTML, urlState } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-report.js";
import { areaChart, chart, lineChart, monthPos, refLine, span, tipRows, valueAxis, yearAxis, yearTicks } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-marks.js";
import { categorical, focus, legend, story, dash } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-charts.js";
import { lineY } from "@tanstack/charts";
import { decorative } from "@tanstack/charts/mark/decorative";

const D = window.TXJ;
const J = D.jail, C = J.counties;
const MONTHS = J.months, LAST = MONTHS.length - 1;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthName = (m, long) => (long ? ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] : MON)[+m.slice(5, 7) - 1] + " " + m.slice(0, 4);
const pct0 = (v) => fmt.pct(v, { digits: 0 });
const countyName = (f) => TX.counties[f].name + " County";
const usd = (v) => fmt.money(v, { digits: 2 });
const usd0 = (v) => fmt.money(v, { digits: 0 });
const K = D.costs, KC = K.compare;
// ---------- prison sentences (TDCJ, counts by county x offense x sentence band) ----------
const SN = D.sentences, BANDS = SN.bands, OFF = SN.offenses, NB = BANDS.length;
const sMonth = monthName(SN.month), sMonthLong = monthName(SN.month, true);
// Sum of a county's (or the state's) counts over the chosen offense groups, by sentence band.
const bandsOf = (fips, off) => {
  const out = new Array(NB).fill(0);
  const add = (v) => OFF.forEach(([k], o) => { if (!off || off === k) for (let b = 0; b < NB; b++) out[b] += v[o * NB + b]; });
  if (fips) { if (SN.counties[fips]) add(SN.counties[fips]); } else Object.values(SN.counties).forEach(add);
  return out;
};
const SB_ALL = bandsOf(null), sbTotal = SB_ALL.reduce((a, b) => a + b, 0);
const longShare = (v) => (v[4] + v[5] + v[6] + v[7] + v[8]) / v.reduce((a, b) => a + b, 0);

themeToggle(document.getElementById("themeSeg"), { key: "txj-theme" });

// ---------- legal status groups (jail) ----------
const GROUPS = [
  ["pretrial", "Pretrial"],
  ["tdcj", "Sentenced, waiting for state prison"],
  ["parole", "Parole warrant"],
  ["sentenced", "Serving a county sentence"],
  ["other", "Other"],
];
const GCOLOR = categorical(GROUPS.map((g) => g[1]), { other: "Other" });
const gColor = (key) => GCOLOR.range[GROUPS.findIndex((g) => g[0] === key)];

const S = J.state, s0 = S[0], sN = S[LAST];
const share = (r) => r.pretrial / r.held;

// ---------- prison and city series ----------
const P = D.prison;
const pLast = P[P.length - 1], pPeak = P.reduce((a, b) => (b.prison > a.prison ? b : a));
const p1992 = P.find((r) => r.year === 1992), p1999 = P.find((r) => r.year === 1999);
const CITY = D.cities, CITIES = CITY.names.filter((n) => CITY.rows.some((r) => r.city === n));
const txYears = Object.keys(CITY.texas).map(Number);
const txLast = Math.max(...txYears), txPeakYear = txYears.reduce((a, b) => (CITY.texas[b] > CITY.texas[a] ? b : a));

// ---------- header, stats ----------
document.getElementById("headline").textContent =
  `${Math.round(share(sN) * 4) === 3 ? "Three in four" : pct0(share(sN))} people in Texas county jails haven't been convicted`;
document.getElementById("dek").textContent =
  `On ${monthName(J.latest, true).replace(" ", " 1, ")}, Texas counties were jailing ${fmt.num(sN.held)} people, and ${fmt.num(sN.pretrial)} of them were waiting for trial. ` +
  `The state prison system holds about twice that many. It grew almost threefold in the 1990s and has never come back down to where it was. ` +
  `Below: jails county by county, everyone behind bars and their sentences, prisons since 1970, what a day behind bars costs, and violent crime in Houston, San Antonio, Dallas, Austin, Fort Worth and El Paso since 1985.`;

stats(document.getElementById("tiles"), [
  { label: "In county jails", value: fmt.num(sN.held), compare: `${monthName(J.latest)} · <b>${fmt.change((sN.held - s0.held) / s0.held, { unit: "%" })}</b> since ${monthName(MONTHS[0])}` },
  { label: "Held pretrial", value: pct0(share(sN)), focus: true, compare: `${fmt.num(sN.pretrial)} people · ${pct0(share(s0))} in ${monthName(MONTHS[0])}`,
    spark: sparkline(S.map(share), { label: "Pretrial share by month" }) },
  { label: "In state prison", value: fmt.num(pLast.prison), compare: `end of ${pLast.year} · peak <b>${fmt.num(pPeak.prison)}</b> in ${pPeak.year}`,
    spark: sparkline(P.map((r) => r.prison), { label: "Prison population by year since 1970" }) },
  { label: "Violent crime, Texas", value: fmt.num(CITY.texas[txLast]), unit: "per 100K", compare: `${txLast} · ${fmt.num(CITY.texas[txLast - 1])} in ${txLast - 1}, ${fmt.num(CITY.texas[txPeakYear])} at the ${txPeakYear} peak` },
]);

// ---------- the map ----------
const METRICS = {
  rate: {
    label: "Jailed per 1,000 residents", breaks: [1, 1.5, 2, 3, 4, 6], fmt: (v) => fmt.num(v, { digits: 1 }),
    val: (c) => (c.pop ? (c.held / c.pop) * 1000 : null), noData: "No data",
    note: "People each county is jailing, in its own jail or elsewhere, per 1,000 residents. Very small counties swing from month to month.",
  },
  pre: {
    label: "Share held pretrial", breaks: [0.5, 0.6, 0.7, 0.8, 0.9], fmt: pct0,
    val: (c) => (c.held >= 10 ? c.pretrial / c.held : null), noData: "Fewer than 10 jailed",
    note: "Pretrial people as a share of everyone the county is jailing. Counties jailing fewer than 10 people are left blank.",
  },
  cap: {
    label: "Jail beds in use", breaks: [0.5, 0.65, 0.8, 0.9, 1], fmt: pct0,
    val: (c) => (c.cap ? c.total / c.cap : null), noData: "No jail",
    note: "Everyone in the county's jail (its own, contract and federal inmates) divided by the jail's rated capacity.",
  },
  cost: {
    label: "Jail cost per person per day", breaks: [50, 70, 90, 110, 150], fmt: usd0,
    val: (c) => c.cost?.day ?? null, noData: "No reported figure", period: String(K.year),
    note: `What the county spent running its jail in ${K.year} (Census Bureau finance survey), divided by its average jail population that year and by 365. ` +
      `Blank: counties with no jail, fewer than ${KC.minAdp} people in jail, a figure the Census Bureau estimated rather than collected (${KC.jailImputed} counties), ` +
      `or under $${KC.lowDay} a day, which means most jail spending is booked somewhere else (${KC.jailLow} counties).`,
    source: `US Census Bureau, ${K.year} Annual Survey of State and Local Government Finances; Vera Institute ${K.year} jail population`,
  },
  prison: {
    label: "In state prison per 1,000 residents", breaks: [3, 5, 7, 9, 12, 15], fmt: (v) => fmt.num(v, { digits: 1 }),
    val: (c) => (c.pop ? (c.prison / c.pop) * 1000 : null), noData: "No data", period: sMonth,
    note: `People in state prison or state jail in ${sMonth}, counted by the county that convicted them, per 1,000 of its residents. ` +
      `Long sentences add up, so a county's count reflects decades of its courts' decisions, not only recent years.`,
    source: `Texas Department of Criminal Justice, inmates on hand, ${sMonthLong}`,
  },
};
Object.values(METRICS).forEach((m) => { m.ramp = bins([], { breaks: m.breaks }); });

const view = urlState({ m: "rate", c: "", x: "violent", h: "", o: "" }, { hash: true });
let sel = C[view.state.c] ? view.state.c : null;
const metric = () => METRICS[view.state.m] ?? METRICS.rate;

const cmap = choropleth(document.getElementById("txmap"), TX, {
  labelledby: "mapTitle", cities: { label: 2, dots: 3 },
  tip: (f) => countyTip(f),
  legend: { el: document.getElementById("mapLegend") },
  panel: { el: document.getElementById("mapSide"), html: () => sideHTML(), desktopClose: true },
  onSelect: (next) => pickCounty(next),
});

function countyTip(f) {
  const c = C[f];
  if (!c) return tipHTML({ title: esc(countyName(f)), lines: ["No report"] });
  const m = metric(), v = m.val(c);
  return tipHTML({
    title: esc(countyName(f)), value: v == null ? "–" : m.fmt(v), sub: m.label,
    rows: m === METRICS.prison
      ? [["In state prison", fmt.num(c.prison)], ["20 years or more, life or death", c.prison ? pct0(longShare(bandsOf(f))) : "–"], ["Residents", fmt.num(c.pop)]]
      : m === METRICS.cost
      ? [["Jail spending", c.cost.spend ? fmt.money(c.cost.spend, { compact: true }) : "–"], [`Average jailed, ${K.year}`, c.cost.adp != null ? fmt.num(c.cost.adp) : "–"]]
      : [["Jailing", fmt.num(c.held)], ["Pretrial", c.held ? pct0(c.pretrial / c.held) : "–"], ["Residents", fmt.num(c.pop)]],
    lines: [c.nojail ? "No jail of its own: its people are held in other counties." : m === METRICS.cost && v == null ? costWhy(c) : ""],
    note: "Click for the breakdown",
  });
}

// Why a county has no cost figure on the map.
function costWhy(c) {
  const k = c.cost;
  if (c.nojail) return "No jail of its own.";
  if (!k.spend) return "No jail spending in the Census file; it is likely booked under the sheriff's office.";
  if (k.flag === "I") return "The Census Bureau estimated this county's spending rather than collecting it, so it is left off.";
  if (k.adp == null || k.adp < KC.minAdp) return `Fewer than ${KC.minAdp} people in jail on average, too few for a steady figure.`;
  if (k.low != null) return `${usd(k.low)} a day is too low to be the whole cost; most jail spending is booked somewhere else.`;
  return "";
}

function costHTML(c) {
  const k = c.cost;
  return `<p class="bb-label">Jail cost, ${K.year}</p>` + factsHTML([
    ["Spending", k.spend ? fmt.money(k.spend, { compact: true }) : "–"],
    ["Avg. jailed", k.adp != null ? fmt.num(k.adp) : "–"],
    ["Per day", k.day ? usd(k.day) : "–"],
    ["Per year", k.day ? usd0(k.day * 365) : "–"],
  ]) + (k.day ? "" : `<p class="bb-chart__note">${esc(costWhy(c))}</p>`);
}

function prisonHTML(f, c) {
  const v = bandsOf(f);
  return `<p class="bb-label">In state prison, ${sMonth}</p>` + factsHTML([
    ["People", fmt.num(c.prison)],
    ["Per 1,000", c.pop ? fmt.num((c.prison / c.pop) * 1000, { digits: 1 }) : "–"],
    ["20+ years or life", c.prison ? pct0(longShare(v)) : "–"],
    ["Death row", fmt.num(v[8])],
  ]) + `<p class="bb-chart__note">Counted by the county that convicted them. The sentence chart below follows this county.</p>`;
}

function breakdown(c) {
  const parts = GROUPS.map(([k, label]) => ({ k, label, n: c[k] })).filter((p) => p.n > 0);
  if (!c.held) return '<p class="bb-chart__note">Nobody jailed on the report date.</p>';
  return `<div class="bb-sharebar">${parts.map((p) => `<span style="--v:${p.n / c.held}; --bb-swatch:${gColor(p.k)}" title="${esc(p.label)}"></span>`).join("")}</div>` +
    kvHTML(parts.map((p) => ({ label: `<i class="bb-dot bb-dot--square" style="--bb-swatch:${gColor(p.k)}"></i>${esc(p.label)}`, value: `${fmt.num(p.n)} <span class="bb-muted">${pct0(p.n / c.held)}</span>` })), { ruled: true });
}

function sideHTML() {
  const m = metric();
  if (sel) {
    const c = C[sel], v = m.val(c);
    const trend = c.m_held.some((x) => x != null)
      ? `<p class="bb-label">Jailed each month since ${monthName(MONTHS[0])}</p><span style="color:var(--chart-1)">${sparkline(c.m_held, { label: "People jailed by month", width: 200, height: 36, min: 0 })}</span>`
      : "";
    return `<h3 class="bb-mapgrid__title">${esc(countyName(sel))}</h3>` +
      `<p class="bb-chart__note">${m.period ?? monthName(J.latest)} · ${m.label}: <b>${v == null ? "–" : m.fmt(v)}</b></p>` +
      factsHTML([
        ["Jailing", fmt.num(c.held)],
        ["Per 1,000", c.pop ? fmt.num((c.held / c.pop) * 1000, { digits: 1 }) : "–"],
        ["Residents", fmt.compact(c.pop)],
        ["Beds in use", c.cap ? `${fmt.num(c.total)} of ${fmt.num(c.cap)}` : "No jail"],
      ]) + (m === METRICS.cost ? costHTML(c) : "") + (m === METRICS.prison ? prisonHTML(sel, c) : "") + breakdown(c) + trend +
      (c.contract || c.fed ? `<p class="bb-chart__note">Also holding ${[c.contract && fmt.num(c.contract) + " for other counties", c.fed && fmt.num(c.fed) + " federal inmates"].filter(Boolean).join(" and ")}, not counted above.</p>` : "") +
      (c.nojail ? '<p class="bb-chart__note">This county has no jail; everyone it jails is held in another county.</p>' : "");
  }
  const big = (c) => c.pop >= 20000;
  const rows = Object.entries(C).map(([f, c]) => [f, c, m.val(c)]).filter((r) => r[2] != null && big(r[1])).sort((a, b) => b[2] - a[2]).slice(0, 8);
  const head = m === METRICS.prison
    ? `<h3 class="bb-mapgrid__title">Statewide, ${sMonth}</h3>` +
      factsHTML([["In state prison", fmt.num(SN.total)], ["Per 1,000", fmt.num((SN.total / Object.values(C).reduce((a, c) => a + (c.pop || 0), 0)) * 1000, { digits: 1 })]]) +
      `<p class="bb-chart__note">${pct0(longShare(SB_ALL))} are serving 20 years or more, life or death.</p>`
    : m === METRICS.cost
    ? `<h3 class="bb-mapgrid__title">Statewide, ${K.year}</h3>` +
      factsHTML([["Per day", usd(KC.jail)], ["Counties", `${KC.jailCounties} of 254`]]) +
      `<p class="bb-chart__note">Average for the ${KC.jailCounties} counties shown, weighted by jail population. A day in state prison cost ${usd(KC.prison)}.</p>`
    : `<h3 class="bb-mapgrid__title">Statewide, ${monthName(J.latest)}</h3>` +
      factsHTML([["Jailing", fmt.num(sN.held)], ["Pretrial", pct0(share(sN))]]) + breakdown(sN);
  return head +
    kvHTML(rows.map(([f, c, v]) => ({ key: f, data: { county: f }, label: esc(countyName(f)), value: m.fmt(v), sub: m === METRICS.prison ? `${fmt.num(c.prison)} in state prison` : m === METRICS.cost ? `${fmt.num(c.cost.adp)} jailed on average, ${K.year}` : `${fmt.num(c.held)} jailed` })),
      { title: `Highest ${m.label.toLowerCase()} · counties over 20,000 people`, ruled: true, interactive: true });
}

function wireSide() {
  document.querySelectorAll("#mapSide [data-county]").forEach((b) => {
    const go = () => pickCounty(b.dataset.county);
    b.addEventListener("click", go);
    b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });
}

function drawMap() {
  const m = metric();
  cmap.update({
    value: (f) => (C[f] ? m.val(C[f]) : null), scale: m.ramp, selected: sel,
    legend: { el: document.getElementById("mapLegend"), title: `${m.label}, ${m.period ?? monthName(J.latest)}`, format: m.fmt, noData: m.noData },
  });
  wireSide();
  const vals = Object.values(C).map(m.val).filter((v) => v != null);
  document.getElementById("mapTitle").textContent = `Texas counties shaded by ${m.label.toLowerCase()}, ${m.period ?? monthName(J.latest)}.`;
  document.getElementById("mapNote").textContent = `${m.note} ${vals.length} counties shown. Source: ${m.source ?? `Texas Commission on Jail Standards, report of ${monthName(J.latest, true).replace(" ", " 1, ")}`}.`;
}

function pickCounty(f) {
  sel = f && C[f] ? f : null;
  const it = sel ? { f: sel, name: TX.counties[sel].name } : null;
  picker.set(it);
  sentPicker?.set(it);
  view.write({ c: sel ?? "" });
  drawMap();
  drawSentences();
}

const countyItems = Object.keys(C).map((f) => ({ f, name: TX.counties[f].name })).sort((a, b) => a.name.localeCompare(b.name));
const picker = combobox(document.getElementById("countySearch"), {
  items: countyItems, label: (it) => it.name, meta: (it) => `${fmt.num(C[it.f].held)} jailed`,
  normalize: (q) => q.replace(/\s*county$/, ""),
  defaults: () => countyItems.slice().sort((a, b) => (C[b.f].pop ?? 0) - (C[a.f].pop ?? 0)),
  onPick: (it) => pickCounty(it.f), onClear: () => pickCounty(null),
});

segmented(document.getElementById("metricSeg"), { value: view.state.m, onChange: (v) => { view.write({ m: v }); drawMap(); } });

document.getElementById("jailDek").textContent =
  `Each county sheriff reports who is in jail on the first of every month. Shade the map by how many people a county jails for its size, ` +
  `how many of them are waiting for trial, how full its jail is, what a day in it costs the county, or how many of its residents it has sent to state prison. Select a county for its breakdown.`;

// ---------- jail mix over time ----------
function drawMix() {
  const rows = S.flatMap((r) => GROUPS.map(([k, label]) => ({ t: monthPos(r.m), m: r.m, g: label, n: r[k] })));
  const t0 = monthPos(MONTHS[0]), t1 = monthPos(MONTHS[LAST]);
  document.getElementById("mixTitle").textContent =
    `Pretrial detainees are ${pct0(share(sN))} of the jail population, ${share(sN) > share(s0) ? "up" : "down"} from ${pct0(share(s0))} in ${monthName(MONTHS[0])}`;
  legend("mixLegend", GCOLOR);
  chart("mixChart", (width) => areaChart(rows, {
    x: "t", y: "n", z: "g", stack: GROUPS.map((g) => g[1]), color: GCOLOR,
    xAxis: yearAxis(t0, t1, { values: yearTicks(Math.ceil(t0), Math.floor(t1)) }),
    yAxis: valueAxis({ format: (v) => fmt.tick(v) }),
    tip: tipRows((d) => {
      const r = S.find((x) => x.m === d.m);
      return { title: monthName(d.m), rows: [...GROUPS.map(([k, label]) => [label, `${fmt.num(r[k])} (${pct0(r[k] / r.held)})`, gColor(k)]).reverse(), ["Total", fmt.num(r.held)]] };
    }),
  }));
  document.getElementById("mixTable").innerHTML = tableHTML(["Month", ...GROUPS.map((g) => g[1]), "Total", "Pretrial share"],
    S.slice().reverse().map((r) => [monthName(r.m), ...GROUPS.map(([k]) => fmt.num(r[k])), fmt.num(r.held), pct0(share(r))]),
    { className: "bb-table--compact bb-table--nums" });
}

// ---------- everyone behind bars ----------
// Jail groups as on the map, then state prison by sentence. People sentenced to prison but still in a
// county jail are in the jail row (TCJS) and not in TDCJ's on-hand count, so nobody is counted twice.
// Prison bands are steps of one plum hue (chart-5), so they read apart from the jail groups' blue, red, teal and gold.
const plum = (pct) => `color-mix(in srgb, var(--chart-5) ${pct}%, transparent)`;
const PGROUPS = [
  ["p_short", "Prison: under 5 years", [0, 1], plum(30)],
  ["p_mid", "Prison: 5 to 19 years", [2, 3], plum(55)],
  ["p_long", "Prison: 20 years or more", [4, 5], plum(80)],
  ["p_life", "Prison: life or death", [6, 7, 8], "var(--chart-5)"],
];
function drawEveryone() {
  const series = [...GROUPS.map(([k, label]) => ({ key: k, label: `Jail: ${label.toLowerCase()}`, color: gColor(k) })),
    ...PGROUPS.map(([key, label, , color]) => ({ key, label, color }))];
  const jail = Object.fromEntries(GROUPS.map(([k]) => [k, sN[k]]));
  const prison = Object.fromEntries(PGROUPS.map(([k, , bs]) => [k, bs.reduce((a, b) => a + SB_ALL[b], 0)]));
  const total = sN.held + sbTotal;
  const rows = [
    { id: "jail", label: "County jails", title: `County jails, ${monthName(J.latest)}`, values: jail, pick: false },
    { id: "prison", label: "State prison", title: `State prison, ${sMonth}`, values: prison, pick: false },
  ];
  const head = [{ id: "all", label: "Everyone", title: "Jails and prison together", values: { ...jail, ...prison } }];
  document.getElementById("allTitle").textContent =
    `${fmt.num(Math.round(total / 100) * 100)} people are locked up in Texas county jails and state prisons; ${pct0(sN.pretrial / total)} of them are waiting for trial`;
  document.getElementById("allNote").textContent =
    `County jails on ${monthName(J.latest, true).replace(" ", " 1, ")} (people each county is jailing) and state prisons and state jails in ${sMonthLong}, by sentence. ` +
    `People sentenced to prison who are still waiting in a county jail (${fmt.num(sN.tdcj)}) are counted with the jails. Federal prisons and immigration detention are not included.`;
  document.getElementById("everyoneDek").textContent =
    `Most people in county jails have not been tried. Everyone in state prison has been convicted, and ${pct0(longShare(SB_ALL))} of them are serving 20 years or more, life or death, ` +
    `including ${fmt.num(SB_ALL[8])} on death row. Pick an offense or a county to see how sentences differ.`;
  legend("allLegend", series.map((s) => ({ label: s.label, color: s.color })));
  stackedBars(document.getElementById("allBars"), rows, {
    series, head, columns: { label: "8rem", value: "5rem", labelSm: "6rem", valueSm: "4.5rem" },
    format: (v) => fmt.num(v), axisFormat: (v) => fmt.tick(v), label: "People in Texas county jails and state prison",
  });
  document.getElementById("allTable").innerHTML = tableHTML(["Group", "People", "Share of everyone"],
    [...series.map((s) => [esc(s.label), fmt.num(jail[s.key] ?? prison[s.key]), pct0((jail[s.key] ?? prison[s.key]) / total)]),
      { cells: ["Everyone", fmt.num(total), "100%"], cls: "is-total" }],
    { className: "bb-table--compact bb-table--nums" });
}

// ---------- sentences ----------
const offSel = document.getElementById("offenseSel");
offSel.innerHTML = `<option value="">All offenses</option>` + OFF.map(([k, label]) => `<option value="${k}">${esc(label)}</option>`).join("");
let sentPicker = null;
sentPicker = combobox(document.getElementById("sentCounty"), {
  items: countyItems, label: (it) => it.name, meta: (it) => `${fmt.num(C[it.f].prison)} in prison`,
  normalize: (q) => q.replace(/\s*county$/, ""),
  defaults: () => countyItems.slice().sort((a, b) => (C[b.f].prison ?? 0) - (C[a.f].prison ?? 0)),
  onPick: (it) => pickCounty(it.f), onClear: () => pickCounty(null),
});


function drawSentences() {
  const off = OFF.some(([k]) => k === view.state.o) ? view.state.o : "";
  offSel.value = off;
  const v = bandsOf(sel, off), n = v.reduce((a, b) => a + b, 0);
  const where = sel ? `from ${countyName(sel)}` : "in Texas";
  const what = off ? OFF.find(([k]) => k === off)[1].toLowerCase() : "";
  const rows = BANDS.map((label, i) => ({ label, value: v[i] }));
  document.getElementById("sentTitle").textContent = n
    ? `${pct0(longShare(v))} of people in state prison ${where}${what ? ` for ${what}` : ""} are serving 20 years or more, life or death`
    : `Nobody in state prison ${where}${what ? ` for ${what}` : ""}`;
  document.getElementById("sentNote").textContent =
    `People in state prison or state jail in ${sMonth}${sel ? ` convicted in ${countyName(sel)}` : ""}${what ? `, ${what}` : ""}, by the sentence on their main offense: ${fmt.num(n)} people.` +
    (sel || off ? "" : ` ${fmt.num(SN.unlisted)} with no sentence listed are left out.`);
  bars(document.getElementById("sentBars"), rows, {
    format: (x) => `${fmt.num(x)} · ${!n ? "–" : x && x / n < 0.01 ? fmt.pct(x / n, { digits: 1 }) : pct0(x / n)}`, focus: (r) => BANDS.indexOf(r.label) >= 4,
    max: Math.max(...v, 1), ariaLabel: "People in state prison by sentence length",
  });
  const offs = OFF.map(([k, label]) => [label, bandsOf(sel, k)]);
  document.getElementById("sentTable").innerHTML = tableHTML(["Offense", ...BANDS, "Total"],
    [...offs.map(([label, b]) => [esc(label), ...b.map((x) => fmt.num(x)), fmt.num(b.reduce((a, c) => a + c, 0))]),
      { cells: ["All offenses", ...bandsOf(sel).map((x) => fmt.num(x)), fmt.num(bandsOf(sel).reduce((a, c) => a + c, 0))], cls: "is-total" }],
    { className: "bb-table--compact bb-table--nums" });
}
offSel.addEventListener("change", () => { view.write({ o: offSel.value }); drawSentences(); });

// ---------- prisons ----------
function drawPrison() {
  const SER = [["State prison", "prison", "var(--chart-1)"], ["County jails", "jail", "var(--chart-3)"]];
  const rows = SER.flatMap(([s, k]) => P.filter((r) => r[k] != null).map((r) => ({ s, year: r.year, v: r[k], r })));
  const top = Math.ceil((pPeak.prison * 1.12) / 20000) * 20000;
  const color = { domain: SER.map((s) => s[0]), range: SER.map((s) => s[2]) };
  document.getElementById("prisonTitle").textContent =
    `The prison population grew ${(p1999.prison / p1992.prison).toFixed(1)}× from 1992 to 1999 and is still ${(pLast.prison / p1992.prison).toFixed(1)}× what it was before`;
  document.getElementById("prisonDek").textContent =
    `Texas held ${fmt.num(P[0].prison)} people in state prison in ${P[0].year}. A 1980 federal court ruling on prison conditions (Ruiz v. Estelle) led to limits on crowding through the 1980s, ` +
    `then the state built its way out: the count went from ${fmt.num(p1992.prison)} in 1992 to ${fmt.num(p1999.prison)} in 1999. ` +
    `It peaked at ${fmt.num(pPeak.prison)} in ${pPeak.year}, fell when COVID-19 slowed transfers from county jails in 2020, and was back to ${fmt.num(pLast.prison)} at the end of ${pLast.year}.`;
  legend("prisonLegend", color, { line: true });
  chart("prisonChart", (width) => {
    const narrow = width < 560;
    return lineChart(rows, {
      x: "year", y: "v", z: "s", color, labels: narrow ? false : { format: (r) => r.s },
      xAxis: yearAxis(P[0].year, pLast.year, { width: width - 120 }),
      yAxis: valueAxis({ domain: [0, top], format: (v) => fmt.tick(v) }),
      before: [
        ...span(1992, 1999, { y: [0, top], label: narrow ? "1990s boom" : "Building boom", labelAt: top }),
        ...refLine(1980, { axis: "x", label: narrow ? "Ruiz" : "Ruiz v. Estelle", at: top * 0.62 }),
        ...refLine(2007, { axis: "x", label: narrow ? "2007" : "Treatment, not new prisons", at: top * 0.47, anchor: "end", dx: -4 }),
        ...refLine(2020, { axis: "x", label: "COVID", at: top * 0.18, anchor: "end", dx: -4 }),
      ],
      tip: tipRows((d) => {
        const r = P.find((x) => x.year === d.year);
        return { title: String(d.year), rows: [["State prison", fmt.num(r.prison), SER[0][2]], ["County jails", fmt.num(r.jail), SER[1][2]],
          r.rate && ["Prison per 100K residents", fmt.num(r.rate)]] };
      }),
    });
  });
  document.getElementById("prisonTable").innerHTML = tableHTML(["Year", "State prison", "County jails", "Prison per 100K"],
    P.slice().reverse().map((r) => [String(r.year), fmt.num(r.prison), fmt.num(r.jail), r.rate ? fmt.num(r.rate) : null]),
    { className: "bb-table--compact bb-table--nums" });
}

// ---------- costs ----------
const KP = K.prison, kp0 = KP[0], kpN = KP[KP.length - 1];

function drawCompare() {
  const rows = [
    { label: "County jail", value: KC.jail },
    { label: "State prison", value: KC.prison },
    { label: "State jail", value: KC.statejail },
    { label: "Parole", value: KC.parole },
    { label: "Probation", value: KC.probation },
  ];
  const times = Math.round(KC.prison / KC.probation);
  document.getElementById("costTitle").textContent =
    `A day in prison cost the state about ${times} times as much as a day on probation`;
  bars(document.getElementById("costBars"), rows, {
    format: (v) => `${usd(v)} · ${usd0(v * 365)} a year`, focus: ["County jail", "State prison", "State jail"],
    ariaLabel: `Cost per person per day in ${K.year}`,
  });
  document.getElementById("costTable").innerHTML = tableHTML(["Where", `Per day, ${K.year}`, "Per year", "Source"], [
    ["County jail", usd(KC.jail), usd0(KC.jail * 365), `Census Bureau spending ÷ Vera jail population, ${KC.jailCounties} counties`],
    ["State prison (state-run units)", usd(KC.prison), usd0(KC.prison * 365), "Legislative Budget Board"],
    ["State jail", usd(KC.statejail), usd0(KC.statejail * 365), "Legislative Budget Board"],
    ["Parole, active supervision", usd(KC.parole), usd0(KC.parole * 365), "Legislative Budget Board"],
    ["Probation (community supervision)", usd(KC.probation), usd0(KC.probation * 365), "Legislative Budget Board"],
  ], { className: "bb-table--compact" });
}

function drawCostTrend() {
  const SER = [[`In ${K.cpiBase} dollars`, "real", "var(--chart-1)"], ["As reported", "day", "var(--chart-3)"]];
  const rows = SER.flatMap(([s, k]) => KP.map((r) => ({ s, year: r.year, v: r[k] })));
  const color = { domain: SER.map((s) => s[0]), range: SER.map((s) => s[2]) };
  const top = Math.ceil(Math.max(...KP.map((r) => Math.max(r.real, r.day))) * 1.1 / 10) * 10;
  const realUp = kpN.real / kp0.real - 1;
  document.getElementById("costTrendTitle").textContent =
    `A day in state prison cost ${usd(kp0.day)} in ${kp0.year} and ${usd(kpN.day)} in ${kpN.year}; after inflation that is ${pct0(realUp)} more`;
  document.getElementById("costTrendNote").textContent =
    `State cost per person per day across state-run prison and state jail units, by fiscal year (September to August). ` +
    `The solid line puts every year in ${K.cpiBase} dollars using the Consumer Price Index.`;
  legend("costTrendLegend", color, { line: true });
  chart("costTrendChart", (width) => lineChart(rows, {
    x: "year", y: "v", z: "s", color, labels: width < 560 ? false : { format: (r) => r.s },
    xAxis: yearAxis(kp0.year, kpN.year, { width: width - 120 }),
    yAxis: valueAxis({ domain: [0, top], format: (v) => "$" + v }),
    before: [...refLine(2007, { axis: "x", label: width < 560 ? "2007" : "Treatment, not new prisons", at: top * 0.2, anchor: "start", dx: 4 })],
    tip: tipRows((d) => {
      const r = KP.find((x) => x.year === d.year);
      return { title: `Fiscal ${d.year}`, rows: [[SER[0][0], usd(r.real), SER[0][2]], [SER[1][0], usd(r.day), SER[1][2]], "Per person per day"] };
    }),
  }));
  const ed = (f) => `<a href="${esc(D.sources.lbb[f])}">${f.slice(4, 8)} report</a>`;
  document.getElementById("costTrendTable").innerHTML = tableHTML(["Fiscal year", "As reported", `In ${K.cpiBase} dollars`, "Source"],
    KP.slice().reverse().map((r) => [String(r.year), usd(r.day), usd(r.real), ed(r.src)]),
    { className: "bb-table--compact bb-table--nums", html: true });
}

document.getElementById("costDek").textContent =
  `The state pays for prisons, state jails, parole and most probation; counties pay for their own jails. ` +
  `In ${K.year}, a day in a county jail cost the county ${usd(KC.jail)} per person on average, and a day in state prison cost the state ${usd(KC.prison)}. ` +
  `Supervising someone on parole or probation instead cost under $5 a day.`;

// ---------- cities ----------
const crimeRows = (kind) => CITY.rows.filter((r) => r[kind] != null && r.pop).map((r) => ({ ...r, v: (r[kind] / r.pop) * 1e5 }));
const CCOLOR = categorical(CITIES);
const chips = document.getElementById("cityChips");
chips.innerHTML = ["", ...CITIES].map((c) =>
  `<button class="bb-chip" data-city="${esc(c)}" aria-pressed="false">${c ? `<i class="bb-chip__dot" style="--bb-swatch:${CCOLOR.range[CITIES.indexOf(c)]}"></i>${esc(c)}` : "All"}</button>`).join("");
chips.addEventListener("click", (e) => {
  const b = e.target.closest("[data-city]");
  if (b) { view.write({ h: b.dataset.city }); drawCities(); }
});

function drawCities() {
  const kind = view.state.x === "homicide" ? "homicide" : "violent";
  const hi = CITIES.includes(view.state.h) ? view.state.h : "";
  chips.querySelectorAll("[data-city]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.city === hi)));
  const rows = crimeRows(kind);
  const txRows = kind === "violent" ? txYears.map((y) => ({ city: "Texas", year: y, v: CITY.texas[y] })) : [];
  const y0 = Math.min(...rows.map((r) => r.year)), y1 = Math.max(...rows.map((r) => r.year));
  const color = hi ? focus(CITIES, hi) : CCOLOR;
  const lastOf = (city) => rows.filter((r) => r.city === city).at(-1);
  const firstOf = (city, y) => rows.find((r) => r.city === city && r.year === y);
  const latest = CITIES.map(lastOf).filter(Boolean).sort((a, b) => b.v - a.v);
  const top = Math.max(...rows.map((r) => r.v), ...txRows.map((r) => r.v));
  const unit = kind === "violent" ? "Violent crimes" : "Murders";
  const digits = kind === "violent" ? 0 : 1;

  if (hi) {
    const L = lastOf(hi), peak = rows.filter((r) => r.city === hi).reduce((a, b) => (b.v > a.v ? b : a));
    document.getElementById("cityTitle").textContent =
      `${hi}: ${fmt.num(L.v, { digits })} ${unit.toLowerCase()} per 100,000 people in ${L.year}, ${L.v < peak.v ? `${pct0(1 - L.v / peak.v)} below its ${peak.year} peak` : "its highest on record"}`;
  } else {
    const a = latest[0], b = latest[latest.length - 1];
    document.getElementById("cityTitle").textContent =
      `In ${a.year}, ${a.city} had the highest ${kind === "violent" ? "violent crime" : "murder"} rate of the ${["", "one", "two", "three", "four", "five", "six"][CITIES.length] ?? CITIES.length}, ${b.city} the lowest`;
  }
  document.getElementById("cityNote").textContent = `${unit} reported per 100,000 people, by calendar year.` +
    (txRows.length ? " The dashed line is Texas as a whole." : "") + (CITIES.length < CITY.names.length ? ` Not yet loaded: ${CITY.names.filter((n) => !CITIES.includes(n)).join(", ")}.` : "");
  const peaks = CITIES.map((c) => rows.filter((r) => r.city === c).reduce((a, b) => (b.v > a.v ? b : a)));
  document.getElementById("cityDek").textContent =
    `${kind === "violent" ? "Violent crime is murder, rape, robbery and aggravated assault" : "Murder includes non-negligent manslaughter"}, as each police department reports it to the FBI. ` +
    `Highest year on record: ${peaks.map((p) => `${p.city} ${p.year}`).join(", ")}. Pick a city to follow it.`;
  legend("cityLegend", [...color.domain.map((d, i) => ({ label: d, color: color.range[i], line: true })), ...(txRows.length ? [{ label: "Texas", color: story.ink, shape: "dash" }] : [])]);

  chart("cityChart", (width) => {
    const narrow = width < 560;
    const domain = [0, top * 1.06];
    return lineChart(rows, {
      x: "year", y: "v", z: "city", color, focus: hi || undefined,
      labels: narrow ? false : { format: (r) => r.city, focus: hi || undefined },
      xAxis: yearAxis(y0, y1, { width: width - 120 }),
      yAxis: valueAxis({ domain, format: (v) => fmt.tick(v) }),
      before: [
        ...(kind === "violent" ? refLine(2013, { axis: "x", label: narrow ? "2013" : "Rape definition widened", at: top * 1.02, anchor: "end", dx: -4 }) : []),
      ],
      // Texas as a whole: a dashed ink line under the cities, outside the tooltip's focus (its value is in the tip rows).
      after: txRows.length ? [decorative(lineY(txRows, { id: "texas", x: "year", y: "v", stroke: story.ink, strokeWidth: 1.5, strokeDasharray: dash.projected }))] : [],
      tip: tipRows((d) => ({
        title: String(d.year),
        rows: [...CITIES.map((c) => { const r = firstOf(c, d.year); return [c, r ? fmt.num(r.v, { digits }) : "–", color.range[color.domain.indexOf(c)]]; }),
          txRows.length && CITY.texas[d.year] != null ? ["Texas", fmt.num(CITY.texas[d.year])] : null,
          `${unit} per 100,000 people`],
      })),
    });
  });

  const years = [...new Set(rows.map((r) => r.year))].sort((a, b) => b - a);
  document.getElementById("cityTable").innerHTML = tableHTML(["Year", ...CITIES, ...(txRows.length ? ["Texas"] : [])],
    years.map((y) => [String(y), ...CITIES.map((c) => { const r = firstOf(c, y); return r ? fmt.num(r.v, { digits }) : null; }), ...(txRows.length ? [CITY.texas[y] != null ? fmt.num(CITY.texas[y]) : null] : [])]),
    { className: "bb-table--compact bb-table--nums" });
}
segmented(document.getElementById("crimeSeg"), { value: view.state.x, onChange: (v) => { view.write({ x: v }); drawCities(); } });

document.getElementById("cityCaveat").innerHTML =
  "<p><b>What these numbers can't show.</b> They count crimes reported to police, not all crimes. In 2013 the FBI widened its definition of rape, which raised every city's violent crime count a little from that year on. " +
  "Between about 2018 and 2021 these departments switched from the FBI's old summary reports to incident-based reporting (NIBRS); the FBI converts the newer data back to the old categories, but the changeover can move counts by a few percent. " +
  "Population is each department's service area as the FBI estimates it, which differs from the Census city population. A city that annexes land, as Fort Worth and San Antonio have, gains both people and crime.</p>";

// ---------- sources ----------
const src = D.sources;
document.getElementById("sources").innerHTML = [
  `Texas Commission on Jail Standards, <a href="${esc(src.tcjs_page)}">population reports</a>: <a href="${esc(src.tcjs_pop)}">monthly population report by county</a> (${monthName(MONTHS[0])}–${monthName(J.latest)}) and <a href="${esc(src.tcjs_rate)}">incarceration rate workbook</a> (county populations).`,
  `Texas Department of Criminal Justice, <a href="${esc(src.tdcj.page)}">High Value Dataset, ${sMonthLong}</a> on data.texas.gov (everyone in state prison and state jail; counts by county of conviction, offense code and sentence only).`,
  `Vera Institute of Justice, <a href="https://github.com/vera-institute/incarceration-trends">Incarceration Trends</a>, <a href="${esc(src.vera_state)}">state file</a>, from Bureau of Justice Statistics National Prisoner Statistics and jail surveys.`,
  `FBI, <a href="${esc(src.fbi)}">Crime Data Explorer</a>, summarized monthly offenses by agency, 1985–${txLast}. Population estimates for the prison rate come from the same files.`,
  `US Census Bureau, <a href="${esc(src.census_fin_page)}">${K.year} Annual Survey of State and Local Government Finances</a>, <a href="${esc(src.census_fin)}">individual unit file</a> (county spending on correctional institutions, item E04). Divided by the Vera Institute <a href="${esc(src.vera_county)}">county file</a>'s ${K.year} jail population.`,
  `Legislative Budget Board, Criminal Justice Uniform Cost Reports: ${Object.entries(src.lbb).map(([f, u]) => `<a href="${esc(u)}">${f.slice(4, 8)}</a>`).join(", ")}.`,
  `Bureau of Labor Statistics, <a href="${esc(src.bls_cpi)}">Consumer Price Index for All Urban Consumers</a> (US city average), annual averages.`,
].map((s) => `<li>${s}</li>`).join("");

// ---------- go ----------
if (sel) { picker.set({ f: sel, name: TX.counties[sel].name }); sentPicker.set({ f: sel, name: TX.counties[sel].name }); }
drawMap();
drawEveryone();
drawSentences();
drawMix();
drawPrison();
drawCompare();
drawCostTrend();
drawCities();
view.subscribe(() => {
  sel = C[view.state.c] ? view.state.c : null;
  const it = sel ? { f: sel, name: TX.counties[sel].name } : null;
  picker.set(it); sentPicker.set(it);
  drawMap(); drawSentences(); drawCities();
});

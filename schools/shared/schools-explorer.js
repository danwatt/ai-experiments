// Schools explorer: the campus map, side panel, spending ranks, trend, meals table, schools table and stat tiles
// shared by the Fort Worth area and Tarrant County schools pages. Built on Bluebonnet 1.2; the page supplies its
// data (TEA campus spending, NCES enrollment, TDA meal program), its markup (element ids below, with an optional
// prefix), how the district in view is chosen, and what happens around a redraw (URL, year picker).
//
//   const ex = schoolsExplorer({ data: window.SCH, state: S, district: () => S.dist, names, short, colors,
//     allLabel: "all four districts", controls: { dist: "distSeg" }, refitOn: ["dist"], onRender: () => url.write() });
//   ex.render(true);
//
// Element ids (each with the prefix): tiles, map, mapcard, mapLegend, mapTitle, mapSub, panel, rankBars, rankLegend,
// rankTitle, rankSub, rankCallout, trendChart, trendLegend, trendTitle, trendSub, mealTable, mealSub, mealCallout,
// table, tableCount, tableSub; controls lvlSeg, rankView, metric, showSmall, tableFilter.
//
// Data: { years, mealYears, cpi, districts: [{ id }], bounds: { id: geometry }, dwide: { id: [$K by year] },
// schools: [{ id, d, n, lvl, gr, addr, open, lat, lng, enr[], frl[], tch[], sp: { key: [$K by year] }, m }] }.

import { chart, seriesLines, stackedColumns } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-marks.js";
import { bindControls, cssVar as css, floatingTip, fmt, kvHTML, stackedBars, stats, table, tipRow } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-report.js";
import { legend, robustDomain } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-charts.js";
import { leafletMap, leafletOutlines, leafletPoints } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-tiles.js";
import { continuous, mapPanel, markerLegend, rampLegend } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-map.js";

const DEFAULTS = { dollars: "nominal", sel: null, small: false, lvl: "all", metric: "sppp", rankView: "fund", tsort: "enr", tasc: false, msort: "e", masc: false, tfilter: "" };

// ---- formatting
const money = (v, o = {}) => fmt.money(v, { compact: !!o.short });  // $1,234, or $1.2M with { short: true }
const P = (v, d = 1) => fmt.pct(v, { digits: d });
const pct = (v, d = 1) => fmt.change(v, { unit: "%", digits: d, zero: null });
const { fy: fyLabel, sy: syLabel, cap, yy: shortYear } = fmt;
const kAxis = (v) => fmt.tick(v, { unit: "$" });

/**
 * state: the page's state object (shared with the page's own controls); missing keys get the defaults above and
 * year the newest year. district(): "all" or the id of the district in view. names / short: full and short district
 * names by id. colors: a color token per district ("--d1"). allLabel: how "every district" reads in titles.
 * mealNote: a sentence after the meals summary. controls: more state keys bound to controls ({ dist: "distSeg" });
 * refitOn: those whose change refits the map. onYear(y): a year picked on a chart (default: set it and redraw).
 * onRender(): after each redraw. escape: clear the pick on Escape.
 * Returns { render(refit), resize(), has(id), select(id), clear(), years(), controls, dot(id, small) }.
 */
export function schoolsExplorer({
  data: D, state: S, prefix = "", district, names, short, colors, allLabel = "all districts", mealNote = "", realBase = 2026,
  controls: extra = {}, refitOn = [], onYear, onRender, escape = false,
}) {
  const el = (id) => document.getElementById(prefix + id);
  const Y = D.years, LI = Y.length - 1, MY = D.mealYears;
  for (const [k, v] of Object.entries({ ...DEFAULTS, year: Y[LI] })) if (S[k] === undefined) S[k] = v;
  const SCH = Object.fromEntries(D.schools.map((s) => [s.id, s]));
  const yi = () => Y.indexOf(S.year);
  const inDist = (s) => district() === "all" || s.d === district();
  const inLevel = (s) => S.lvl === "all" || s.lvl === S.lvl;
  const dot = (d, sm) => `<i class="bb-dot bb-dot--square${sm ? " bb-dot--sm" : ""}" style="--bb-swatch:var(${colors[d]})"></i>`;

  // ---- values
  const K = (v) => (v == null ? null : v * 1000);
  const real = (v, i) => (v == null ? null : S.dollars === "real" ? (v * D.cpi[realBase]) / D.cpi[Y[i]] : v);
  const sp = (s, k, i) => K(s.sp[k][i]);
  const spTot = (s, i) => { const a = ["instr", "supp", "stud", "food", "other"].map((k) => s.sp[k][i]); return a.every((v) => v == null) ? null : K(a.reduce((x, y) => x + (y || 0), 0)); };
  const enr = (s, i) => s.enr[i];
  const fedGrant = (s, i) => ["t1", "sped", "covid", "fedoth"].reduce((a, k) => a + (sp(s, k, i) || 0), 0);
  const perStu = (v, s, i) => (v == null || !enr(s, i) ? null : real(v, i) / enr(s, i));
  const meal = (s, k, j) => (s.m && j >= 0 ? s.m[k][j] : null);
  const part = (s, i, k) => { const j = MY.indexOf(Y[i]), e = meal(s, "e", j), a = meal(s, k, j); return e && a != null ? Math.min(1.2, a / e) : null; };
  const METRICS = {
    sppp: { label: "Spending per student", fmt: (v) => money(v), f: (s, i) => perStu(spTot(s, i), s, i) },
    fedpp: { label: "Federal grant spending per student", fmt: (v) => money(v), f: (s, i) => (spTot(s, i) == null ? null : perStu(fedGrant(s, i), s, i)) },
    t1pp: { label: "Title I per student", fmt: (v) => money(v), f: (s, i) => (spTot(s, i) == null ? null : perStu(sp(s, "t1", i) || 0, s, i)) },
    fedshare: { label: "Federal share of school spending", fmt: (v) => P(v), f: (s, i) => { const t = spTot(s, i); return t > 0 ? (fedGrant(s, i) + (sp(s, "cn", i) || 0)) / t : null; } },
    frl: { label: "Free/reduced-price eligible", fmt: (v) => P(v), f: (s, i) => (s.frl[i] != null && enr(s, i) ? Math.min(1, s.frl[i] / enr(s, i)) : null) },
    lpart: { label: "Lunch participation", fmt: (v) => P(v), meal: true, f: (s, i) => part(s, i, "ladp") },
    bpart: { label: "Breakfast participation", fmt: (v) => P(v), meal: true, f: (s, i) => part(s, i, "badp") },
    reimbpp: { label: "USDA meal reimbursement per student", fmt: (v) => money(v), meal: true, f: (s, i) => { const j = MY.indexOf(Y[i]), e = meal(s, "e", j), r = meal(s, "reimb", j); return e && r != null ? real(r, i) / e : null; } },
    ratio: { label: "Students per teacher", fmt: (v) => v.toFixed(1), f: (s, i) => (s.tch[i] && enr(s, i) ? enr(s, i) / s.tch[i] : null) },
    enrchg: { label: "Enrollment change since FY2016", fmt: (v) => pct(v, 0), div: true, f: (s, i) => { const a = enr(s, Y.indexOf(2016)), b = enr(s, i); return a && b ? b / a - 1 : null; } },
  };

  // ---- selection
  const visible = (i = yi()) => D.schools.filter((s) => inDist(s) && inLevel(s) && spTot(s, i) != null && enr(s, i));
  const selLabel = () => (district() === "all" ? allLabel : names[district()]) + (S.lvl === "all" ? "" : `, ${S.lvl.toLowerCase()} schools`);
  function sumSel(list, i) {
    const t = { enr: 0, tot: 0, fed: 0, cn: 0, t1: 0, sl: 0, n: list.length };
    list.forEach((s) => { t.enr += enr(s, i) || 0; t.tot += spTot(s, i) || 0; t.fed += fedGrant(s, i); t.cn += sp(s, "cn", i) || 0; t.t1 += sp(s, "t1", i) || 0; t.sl += sp(s, "sl", i) || 0; });
    return t;
  }
  const distIds = () => (district() === "all" ? D.districts.map((d) => d.id) : [district()]);
  function dwidePer(i) {
    let dw = 0, e = 0;
    distIds().forEach((d) => { dw += K(D.dwide[d][i]) || 0; e += D.schools.filter((s) => s.d === d).reduce((a, s) => a + (enr(s, i) || 0), 0); });
    return e ? real(dw, i) / e : null;
  }
  const dollarsNote = () => (S.dollars === "real" ? `fiscal ${realBase} dollars` : "nominal dollars");

  // ---- tooltip, series
  const tip = floatingTip();
  const trow = (label, val) => tipRow(label, val);
  const FUND_SERIES = () => [
    { key: "sl", label: "State & local funds", color: css("--local") }, { key: "t1", label: "Title I", color: css("--s4") },
    { key: "sped", label: "IDEA special ed", color: css("--s3") }, { key: "covid", label: "COVID relief", color: css("--s2") },
    { key: "fedoth", label: "Other federal", color: css("--s6") }, { key: "cn", label: "Child nutrition (food service)", color: css("--cn") },
  ];
  const FUNC_SERIES = () => [
    { key: "instr", label: "Instruction", color: css("--s1") }, { key: "supp", label: "Curriculum & campus leadership", color: css("--s3") },
    { key: "stud", label: "Counseling, health & social work", color: css("--s5") }, { key: "food", label: "Food service", color: css("--cn") },
    { key: "other", label: "Other school costs", color: css("--s4") },
  ];

  // ---- charts over the years (Bluebonnet stackedColumns / seriesLines); a click picks the year
  const setYear = (y) => (onYear ? onYear(y) : ((S.year = y), render(false)));
  const yearColumns = (box, series, values, { height } = {}) =>
    chart(box, stackedColumns(Y, series.map((sr) => ({ ...sr, values: values[sr.key] })), { selected: S.year, xFormat: shortYear, title: fyLabel, format: (v) => money(v), axisFormat: kAxis }), { height, onPick: (d) => setYear(d.x) });
  const yearLine = (box, { label, values, format, color = "var(--bluebonnet)", height = 110 }) =>
    chart(box, values.some((v) => v != null) ? seriesLines(Y, [{ key: "v", label, color, values }], { selected: S.year, xFormat: shortYear, title: fyLabel, format, count: 2, every: 60 }) : null, { height, onPick: (d) => setYear(d.x) });

  // ---- map: Bluebonnet's Leaflet map (gray tiles that follow the theme, scroll-zoom after a click), district
  // outlines, and a circle per school sized by enrollment and colored by the metric
  let map = null, layerB = null, layerS = null, fitKey = null, inited = false;
  function initMap() {
    const lm = leafletMap(window.L, prefix + "map", { onBlankClick: () => clear() });
    if (!lm) return;
    map = lm.map;
    layerB = window.L.layerGroup().addTo(map); layerS = window.L.layerGroup().addTo(map);
  }
  // 5th–95th percentile of the schools shown; diverging metrics center on 0
  const colorScale = (vals, M) => continuous(robustDomain(vals, { clip: [0.05, 0.95] }), M.div
    ? { from: css("--federal"), mid: css("--mid"), to: css("--local"), mix: [0.15, 0.95] }
    : { from: css("--heat-0"), to: css("--heat"), mix: [0.22, 1] });
  function drawMap(refit) {
    const i = yi(), M = METRICS[S.metric];
    const list = D.schools.filter((s) => s.lat && inDist(s) && inLevel(s) && (enr(s, i) || (s.m && meal(s, "e", MY.indexOf(Y[i])))));
    const sc = colorScale(list.map((s) => M.f(s, i)), M);
    const maxE = Math.max(1, ...D.schools.map((s) => enr(s, LI) || 0));
    const k0 = el("map").clientWidth < 520 ? 0.6 : 1;  // smaller circles on phones
    const rad = (e) => k0 * (4 + 14 * Math.sqrt((e || 0) / maxE));
    const when = M.meal ? ` (${syLabel(S.year)} meals)` : `, ${fyLabel(S.year)}`;
    const box = el("mapLegend");
    if (!box.querySelector(".bb-maplegend__ramp")) box.innerHTML = `<div class="bb-maplegend__ramp"></div><div class="bb-maplegend__key"></div><div class="bb-maplegend__list"></div>`;
    rampLegend(box.querySelector(".bb-maplegend__ramp"), { title: M.label + when, continuous: sc, ticks: sc.ticks, format: (v) => (v === 0 ? M.fmt(0).replace(/^[+−-]/, "") : M.fmt(v)), noData: "No data" });
    markerLegend(box.querySelector(".bb-maplegend__key"), { title: "Circle size: enrollment", sizes: { values: [300, 1000, 2500], r: rad, format: (v) => v.toLocaleString("en-US") } });
    box.querySelector(".bb-maplegend__list").innerHTML = D.districts.map((d) => `<span>${dot(d.id)}${short[d.id]}</span>`).join("");
    el("mapTitle").textContent = `Schools in ${selLabel()}`;
    el("mapSub").textContent = `${list.length} schools on the map. Circle size is enrollment and color is ${/^(Title|USDA)/.test(M.label) ? M.label : M.label[0].toLowerCase() + M.label.slice(1)}${M.meal ? " for the " + syLabel(S.year) + " school year" : " in " + fyLabel(S.year)}; colors span the 5th to 95th percentile of the schools shown. Click a school for its history; scroll-zoom turns on after you click the map.`;
    if (!map) return;
    const b = leafletOutlines(window.L, layerB, Object.entries(D.bounds).map(([d, geometry]) => ({ geometry, color: colors[d], on: district() === "all" || district() === d })));
    leafletPoints(window.L, layerS, list.slice().sort((a, c) => (enr(c, i) || 0) - (enr(a, i) || 0)), {
      radius: (s) => rad(enr(s, i) || meal(s, "e", MY.indexOf(Y[i]))), fill: (s) => sc.color(M.f(s, i)) ?? css("--neutral"), selected: (s) => s.id === S.sel,
      floating: tip, onPick: (s) => select(s.id),
      tip: (s) => { const v = M.f(s, i); return `<div class="bb-tip__title">${s.n}</div>${trow(short[s.d], s.lvl + (s.gr ? " · " + s.gr : ""))}${trow(M.label, v == null ? "—" : M.fmt(v))}${trow("Enrollment", enr(s, i) ? enr(s, i).toLocaleString() : "—")}${trow("Spending per student", money(METRICS.sppp.f(s, i)))}<div class="bb-tip__note">Click for details</div>`; },
    });
    const key = district();
    if ((refit || key !== fitKey) && b) { map.invalidateSize(); map.fitBounds(b, { padding: [6, 6], animate: false }); fitKey = key; }
  }

  // ---- side panel: Bluebonnet's mapPanel, beside the map on wide screens; on phones a pick rises as a sheet
  const panel = mapPanel(el("panel"), { desktopClose: true, onClose: () => clear() });
  const setPanel = (html) => panel.set(html, S.sel);  // summary, a new pick, or the same pick updated in place
  function drawPanel() {
    const i = yi();
    if (!S.sel || !SCH[S.sel]) {
      const list = visible(i), t = sumSel(list, i);
      const per = (v) => (t.enr ? money(real(v, i) / t.enr) : "—");
      setPanel(`<h3 class="bb-mapgrid__title">${cap(selLabel())}</h3><div class="bb-subline">${fyLabel(S.year)} · ${syLabel(S.year)} school year</div>
        ${kvHTML([
          ["Schools with spending and enrollment", t.n],
          ["Students", t.enr.toLocaleString()],
          ["School-coded spending per student", per(t.tot)],
          ["…state &amp; local funds", per(t.sl)],
          ["…federal grants", per(t.fed)],
          ["…of which Title I", per(t.t1)],
          ["…child nutrition", per(t.cn)],
          ["District-wide spending per student, not assigned to schools", money(dwidePer(i))],
        ])}
        <p class="small bb-muted">Click a school on the map, in the ranking or in a table to see its numbers and history here.</p>`);
      return;
    }
    const s = SCH[S.sel], M = METRICS;
    const m26 = MY.indexOf(2026), m25 = MY.indexOf(2025);
    const fs = FUND_SERIES(), vals = Object.fromEntries(fs.map((sr) => [sr.key, Y.map((_, k) => perStu(sp(s, sr.key, k), s, k))]));
    const match = s.m && s.m.match;
    const free = (j) => P(meal(s, "e", j) ? meal(s, "f", j) / meal(s, "e", j) : null);
    setPanel(`<h3 class="bb-mapgrid__title">${s.n}</h3>
      <div class="bb-subline">${dot(s.d)}${names[s.d]} · ${s.lvl}${s.gr ? " · grades " + s.gr : ""}${s.addr ? "<br>" + s.addr : ""}${s.open ? "" : "<br><b>Closed or merged</b>"} · TEA campus ${s.id}</div>
      ${kvHTML([
        [`Enrollment, ${fyLabel(S.year)}`, enr(s, i) ? enr(s, i).toLocaleString() : "—"],
        ["Spending per student", money(M.sppp.f(s, i))],
        ["Federal grants per student", money(M.fedpp.f(s, i))],
        ["…of which Title I", money(M.t1pp.f(s, i))],
        ["Federal share incl. meals", P(M.fedshare.f(s, i))],
        ["Free/reduced-price eligible", P(M.frl.f(s, i))],
        ["Students per teacher", M.ratio.f(s, i) ? M.ratio.f(s, i).toFixed(1) : "—"],
        s.m && [`Lunch / breakfast participation, ${syLabel(S.year)}`, `${P(M.lpart.f(s, i), 0)} / ${P(M.bpart.f(s, i), 0)}`],
        s.m && ["Free share, 2024-25 → 2025-26", `${free(m25)} → ${free(m26)}`],
        s.m && ["USDA reimbursement, 24-25 → 25-26", match && match[0] ? `${money(match[0], { short: true })} → ${money(match[1], { short: true })} <span class="${match[1] < match[0] ? "bb-neg" : "bb-pos"}">${pct(match[1] / match[0] - 1, 0)}</span>` : "—"],
      ])}
      <h4 class="bb-kv__title">Spending per student by funding source</h4><div class="chart" id="${prefix}pSpend"></div>
      <h4 class="bb-kv__title">Enrollment</h4><div class="chart" id="${prefix}pEnr"></div>
      ${s.m ? `<h4 class="bb-kv__title">Lunch participation</h4><div class="chart" id="${prefix}pLunch"></div>` : ""}`);
    yearColumns(el("pSpend"), fs, vals, { height: 200 });
    yearLine(el("pEnr"), { label: "Enrollment", values: s.enr, format: (v) => v.toLocaleString() });
    if (s.m) yearLine(el("pLunch"), { label: "Lunch participation", values: Y.map((_, k) => M.lpart.f(s, k)), format: (v) => P(v, 0), color: "var(--cn)" });
  }

  // ---- ranking bars: every school's spending per student, stacked by funding source or function
  function drawRank() {
    const i = yi(), all0 = visible(i), list = S.small ? all0 : all0.filter((s) => enr(s, i) >= 150), view = S.rankView;
    const series = view === "fund" ? FUND_SERIES() : FUNC_SERIES();
    const rows = list.map((s) => ({ id: s.id, s, values: Object.fromEntries(series.map((sr) => [sr.key, perStu(sp(s, sr.key, i), s, i)])) }));
    const tot = (r) => series.reduce((a, sr) => a + Math.max(0, r.values[sr.key] || 0), 0);
    rows.sort((a, b) => tot(b) - tot(a));
    const t = sumSel(list, i);
    const head = { id: "ALL", label: cap(selLabel()), values: Object.fromEntries(series.map((sr) => [sr.key, t.enr ? real(list.reduce((a, s) => a + (sp(s, sr.key, i) || 0), 0), i) / t.enr : 0])) };
    stackedBars(el("rankBars"), rows.map((r) => ({ ...r, label: dot(r.s.d, true) + r.s.n, title: r.s.n, extra: tipRow("Enrollment", enr(r.s, i).toLocaleString()) })), {
      head: [head], series, focus: S.sel, clip: 0.95, format: (v) => money(v), axisFormat: kAxis, total: "Total per student",
      columns: { label: 230, value: 76, labelSm: 128, valueSm: 60 }, label: `Spending per student by school and ${view === "fund" ? "funding source" : "function"}, ${fyLabel(S.year)}`, onPick: select,
    });
    legend(el("rankLegend"), series);
    el("rankTitle").textContent = `Spending per student, school by school: ${selLabel()}`;
    el("rankSub").textContent = `${fyLabel(S.year)}, ${dollarsNote()}, spending coded to each campus ÷ its enrollment. ${rows.length} schools, sorted by total${S.small ? "" : `; ${all0.length - list.length} campuses under 150 students are hidden (tick the box to show them: their costs are spread over few students, so they top the list)`}. Bars that fade out run past the scale.`;
    // callout: regular schools by level, and the most Title I money per student
    const reg = rows.filter((r) => r.s.lvl !== "Other" && enr(r.s, i) >= 200);
    const byLvl = ["Elementary", "Middle", "High"].map((l) => { const g = reg.filter((r) => r.s.lvl === l).map(tot).sort((a, b) => a - b); return g.length ? `${l.toLowerCase()} ${money(g[Math.floor(g.length / 2)])}` : null; }).filter(Boolean);
    const t1 = reg.map((r) => [r, perStu(sp(r.s, "t1", i) || 0, r.s, i)]).sort((a, b) => b[1] - a[1]);
    el("rankCallout").innerHTML = `Median spending per student at regular schools (200+ students): ${byLvl.join(", ")}. District-wide costs not assigned to any school add about ${money(dwidePer(i))} per student. ` +
      (t1.length && t1[0][1] > 0 ? `Most Title I money per student: ${t1.slice(0, 3).map(([r, v]) => `${r.s.n} (${money(v)})`).join(", ")}.` : "");
  }

  // ---- trend over years for the selection (or the selected school)
  function drawTrend() {
    const fs = FUND_SERIES(), s = S.sel && SCH[S.sel];
    const vals = Object.fromEntries(fs.map((sr) => [sr.key, Y.map((_, k) => {
      if (s) return perStu(sp(s, sr.key, k), s, k);
      const list = visible(k), e = list.reduce((a, x) => a + (enr(x, k) || 0), 0);
      return e ? real(list.reduce((a, x) => a + (sp(x, sr.key, k) || 0), 0), k) / e : null;
    })]));
    legend(el("trendLegend"), fs);
    yearColumns(el("trendChart"), fs, vals, { height: 280 });
    el("trendTitle").textContent = `School spending per student over time: ${s ? s.n : selLabel()}`;
    el("trendSub").textContent = `By funding source, ${dollarsNote()}. ${s ? "" : "Each year includes the schools open that year that match the filters. "}COVID relief shows up FY2021–FY2025; Title I and child nutrition follow the share of low-income students. Click a bar to change the year.`;
  }

  // ---- meals table
  const TABLE_CLASS = "bb-table--nums bb-table--nowrap bb-table--compact bb-table--sticky";
  const MCOLS = [
    ["n", "School", (r) => r.s.n, (v) => v], ["d", "District", (r) => short[r.s.d], (v) => v],
    ["e", "Enrollment (Oct 2025)", (r) => r.e, (v) => v.toLocaleString()], ["f25", "Free share 24-25", (r) => r.f25, (v) => P(v)], ["f26", "Free share 25-26", (r) => r.f26, (v) => P(v)],
    ["lp", "Lunch participation", (r) => r.lp, (v) => P(v, 0)], ["bp", "Breakfast participation", (r) => r.bp, (v) => P(v, 0)],
    ["a", "Reimb. 24-25", (r) => r.a, (v) => money(v, { short: true })], ["b", "Reimb. 25-26", (r) => r.b, (v) => money(v, { short: true })], ["c", "Change", (r) => (r.a ? r.b / r.a - 1 : null), (v) => pct(v)],
  ];
  const mealTable = table(el("mealTable"), {
    columns: MCOLS.map(([key, label, value, format]) => ({ key, label, value, format, text: ["n", "d"].includes(key),
      cell: key === "n" ? (r, v) => dot(r.s.d) + (v ?? "—") : undefined,
      cls: key === "c" ? (v) => (v < -0.005 ? "bb-neg" : v > 0.005 ? "bb-pos" : "") : undefined })),
    sort: { key: S.msort, asc: S.masc }, onSort: (o) => { S.msort = o.key; S.masc = o.asc; }, firstAsc: (k) => ["n", "d"].includes(k),
    rowId: (r) => r.s.id, onRow: (r) => select(r.s.id), highlight: (r) => r.s.id === S.sel, className: TABLE_CLASS, nullText: "—",
  });
  function drawMeals() {
    const j25 = MY.indexOf(2025), j26 = MY.indexOf(2026);
    const rows = D.schools.filter((s) => s.m && inDist(s) && inLevel(s) && (meal(s, "e", j26) || meal(s, "e", j25))).map((s) => {
      const e = meal(s, "e", j26), e5 = meal(s, "e", j25);
      return { s, e, f25: e5 ? meal(s, "f", j25) / e5 : null, f26: e ? meal(s, "f", j26) / e : null, lp: e && meal(s, "ladp", j26) != null ? meal(s, "ladp", j26) / e : null, bp: e && meal(s, "badp", j26) != null ? meal(s, "badp", j26) / e : null, a: s.m.match[0] || null, b: s.m.match[1] || null };
    });
    const sum = (f) => rows.reduce((a, r) => a + (f(r) || 0), 0);
    const ta = sum((r) => r.a), tb = sum((r) => r.b), te = sum((r) => r.e);
    const wavg = (k) => sum((r) => (r[k] != null ? r[k] * r.e : 0)) / (rows.filter((r) => r[k] != null).reduce((a, r) => a + r.e, 0) || 1);
    mealTable.update(rows, { total: { cells: { n: `All ${rows.length} schools`, e: te.toLocaleString(), lp: P(wavg("lp"), 0), bp: P(wavg("bp"), 0),
      a: money(ta, { short: true }), b: money(tb, { short: true }), c: `<span class="${tb < ta ? "bb-neg" : "bb-pos"}">${pct(tb / ta - 1)}</span>` } } });
    el("mealSub").textContent = `2025-26 school year, ${selLabel()}, with 2024-25 for comparison. Click a column to sort, a row to see that school.`;
    const byD = D.districts.map((d) => { const rs = rows.filter((r) => r.s.d === d.id); const a = rs.reduce((x, r) => x + (r.a || 0), 0), b = rs.reduce((x, r) => x + (r.b || 0), 0); return rs.length ? `${short[d.id]} ${pct(b / a - 1)}` : null; }).filter(Boolean);
    el("mealCallout").innerHTML = `USDA school-year reimbursement for these ${rows.length} schools went ${money(ta, { short: true })} → ${money(tb, { short: true })} (${pct(tb / ta - 1)}). By district: ${byD.join(", ")}. ${mealNote} Participation shows how many enrolled students actually eat: breakfast usually trails lunch, and high schools trail elementary schools.`;
  }

  // ---- all-schools table
  const TCOLS = [
    ["n", "School", (s) => s.n, (v) => v], ["d", "District", (s) => short[s.d], (v) => v], ["lvl", "Level", (s) => s.lvl, (v) => v],
    ["enr", "Enrollment", (s, i) => enr(s, i), (v) => v.toLocaleString()],
    ["sppp", "Spending / student", (s, i) => METRICS.sppp.f(s, i), (v) => money(v)],
    ["slpp", "State & local / student", (s, i) => perStu(sp(s, "sl", i), s, i), (v) => money(v)],
    ["fedpp", "Federal grants / student", (s, i) => METRICS.fedpp.f(s, i), (v) => money(v)],
    ["t1pp", "Title I / student", (s, i) => METRICS.t1pp.f(s, i), (v) => money(v)],
    ["cnpp", "Child nutrition / student", (s, i) => perStu(sp(s, "cn", i), s, i), (v) => money(v)],
    ["frl", "Free/reduced eligible", (s, i) => METRICS.frl.f(s, i), (v) => P(v, 0)],
    ["ratio", "Students / teacher", (s, i) => METRICS.ratio.f(s, i), (v) => v.toFixed(1)],
  ];
  const schoolTable = table(el("table"), {
    columns: TCOLS.map(([key, label, value, format]) => ({ key, label, value: (s) => value(s, yi()), format, text: ["n", "d", "lvl"].includes(key),
      cell: key === "n" ? (s, v) => dot(s.d) + (v ?? "—") : undefined })),
    sort: { key: S.tsort, asc: S.tasc }, onSort: (o) => { S.tsort = o.key; S.tasc = o.asc; }, firstAsc: (k) => ["n", "d", "lvl"].includes(k),
    rowId: (s) => s.id, onRow: (s) => { select(s.id); el("mapcard")?.scrollIntoView({ behavior: "smooth" }); }, highlight: (s) => s.id === S.sel, className: TABLE_CLASS, nullText: "—",
  });
  function drawTable() {
    const i = yi(), q = S.tfilter.trim().toLowerCase();
    let list = visible(i);
    if (q) list = list.filter((s) => s.n.toLowerCase().includes(q));
    schoolTable.update(list);
    el("tableCount").textContent = `${list.length} schools`;
    el("tableSub").textContent = `${fyLabel(S.year)}, ${selLabel()}, ${dollarsNote()}. Click a column to sort, a row to see that school on the map.`;
  }

  // ---- tiles
  function drawTiles() {
    const i = yi(), t = sumSel(visible(i), i);
    const ms = D.schools.filter((s) => s.m && inDist(s) && inLevel(s));
    const a = ms.reduce((x, s) => x + (s.m.match[0] || 0), 0), b = ms.reduce((x, s) => x + (s.m.match[1] || 0), 0);
    const per = (v) => (t.enr ? money(real(v, i) / t.enr) : "—");
    stats(el("tiles"), [
      [`Schools, ${fyLabel(S.year)}`, t.n.toLocaleString(), cap(selLabel())],
      ["Students", t.enr.toLocaleString(), "NCES enrollment"],
      ["School spending / student", per(t.tot), `plus ${money(dwidePer(i))} district-wide`],
      ["Federal grants / student", per(t.fed), `${P(t.tot ? (t.fed + t.cn) / t.tot : null)} federal incl. meals`],
      ["USDA meals, 2025-26", money(b, { short: true }), `${pct(a ? b / a - 1 : null)} vs 2024-25`],
    ].map(([label, value, note]) => ({ label, value, note })));
  }

  // ---- render, picks, controls
  function render(refit) {
    if (!inited) { inited = true; initMap(); refit = true; }  // on the first draw, so a hidden view's map gets its size
    if (S.sel && (!SCH[S.sel] || (district() !== "all" && SCH[S.sel].d !== district()))) S.sel = null;
    controls.show();
    drawTiles(); drawMap(refit); drawPanel(); drawRank(); drawTrend(); drawMeals(); drawTable();
    onRender?.();
  }
  function select(id) { S.sel = S.sel === id ? null : id; render(false); }
  function clear() { if (!S.sel) return false; S.sel = null; render(false); return true; }
  const own = { lvl: el("lvlSeg"), rankView: el("rankView"), metric: el("metric"), small: el("showSmall"), tfilter: el("tableFilter") };
  const controls = bindControls(S, { ...own, ...extra }, {
    onChange: (k) => (k === "metric" ? drawMap(false) : k === "small" ? drawRank() : k === "tfilter" ? drawTable() : render(refitOn.includes(k))),
  });
  if (escape) document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !e.target.closest("input, select")) clear(); });

  return {
    render, select, clear, controls, dot,
    resize() { if (map) map.invalidateSize(); },
    has: (id) => !!SCH[id],
    years: () => ({ list: Y, sel: S.year, pick: setYear }),
  };
}

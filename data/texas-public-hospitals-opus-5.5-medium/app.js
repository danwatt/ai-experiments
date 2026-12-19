/* Texas public hospitals: renders tiles, big-six small multiples, a per-hospital detail view
   and a sortable table from window.HOSP (data.js). The county map is Bluebonnet's Texas base map. */
import { basemap, bins, continuous, mapPanel, rampLegend } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-map.js";
import { floatingTip, fmt, heatStrip, segmented, themeToggle } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-report.js";
import BM from "../../design/bluebonnet-design-system/dist/1.2/maps/texas.js";
import { barX, barY, defineChart, dot, mountChart, stack } from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { theme as chartTheme } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-charts.js";
import { gapLine, slots, zeroLine } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-marks.js";

(function () {
  const D = window.HOSP;
  const H = D.hospitals;
  const YEARS = [];
  for (let y = D.first; y <= D.last; y++) YEARS.push(y);
  const BIG6 = ["450015", "450289", "450213", "450039", "450686", "450024"];
  const byId = Object.fromEntries(H.map(h => [h.id, h]));
  const yearOf = (h, fy) => h.years.find(y => y.fy === fy) || null;
  const latest = h => h.years[h.years.length - 1];

  // ---------- formatting ----------
  function money(v, digits) {
    if (v == null) return "–";
    const a = Math.abs(v), s = v < 0 ? "−" : "";
    if (a >= 1e9) return s + "$" + (a / 1e9).toFixed(digits ?? (a >= 1e10 ? 1 : 2)) + "B";
    if (a >= 1e6) return s + "$" + (a / 1e6).toFixed(digits ?? (a >= 1e8 ? 0 : 1)) + "M";
    if (a >= 1e3) return s + "$" + (a / 1e3).toFixed(0) + "K";
    return s + "$" + a.toFixed(0);
  }
  const mil = v => v == null ? "–" : (v / 1e6).toLocaleString("en-US", { maximumFractionDigits: 1, minimumFractionDigits: 1 }).replace("-", "−");
  const pct = v => v == null || !isFinite(v) ? "–" : (v * 100).toFixed(1).replace("-", "−") + "%";
  const margin = y => y && y.rev ? y.net / y.rev : null;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const partial = y => y && y.months < 11;
  // Other income with the district's property tax levy taken out. Null when there is no levy to subtract.
  const otherEx = y => y.tax == null ? null : (y.oinc || 0) - y.tax;
  const taxYearOf = (h, y) => {
    const a = new Date(y.start + "T12:00"), b = new Date(y.end + "T12:00");
    for (let z = a.getFullYear(); z <= b.getFullYear(); z++) { const d = new Date(z, 0, 31, 12); if (d >= a && d <= b) return z - 1; }
    return null;
  };
  const auditYear = (h, fy) => h.audit && h.audit.years[String(fy)] || null;
  const auditOther = a => (a.interest || 0) + (a.relief || 0) + (a.otherNonop || 0) + (a.cap || 0) + (a.transfer || 0);
  const taxShare = y => y && y.tax != null && y.rev ? y.tax / y.rev : null;
  // Small districts whose books carry nursing-home supplemental programs.
  const nursingFlag = h => {
    const y = latest(h), mx = h.years.reduce((m, y) => Math.max(m, (y.oinc || 0) / Math.max(y.npr || 1, 1)), 0);
    return !h.major && mx > 1.5 && (y.beds || 0) < 150;
  };

  // ---------- sources: every table cell that can be traced gets data-src, and hovering it shows where the number is ----------
  const SRC = [];
  const srcOf = spec => spec ? ` data-src="${SRC.push(spec) - 1}" tabindex="0"` : "";
  const td = (html, spec, extra) => `<td class="bb-num${spec ? " has-src" : ""}"${extra || ""}${srcOf(spec)}>${html}</td>`;
  const fmtDate = s => new Date(s + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const dollars = v => v == null ? "–" : (v < 0 ? "−$" : "$") + Math.abs(Math.round(v)).toLocaleString("en-US");
  const CMS_PAGE = "https://data.cms.gov/provider-compliance/cost-reports/hospital-provider-cost-report";
  // cost report columns behind each figure (names as published on data.cms.gov)
  const CMS_COLS = {
    npr: ["Net Patient Revenue"], oinc: ["Total Other Income"], opex: ["Less Total Operating Expense"],
    oexp: ["Total Other Expenses"], net: ["Net Income"], gross: ["Total Patient Revenue"],
    medicaid: ["Net Revenue from Medicaid"], uncomp: ["Cost of Uncompensated Care"],
    salaries: ["Total Salaries From Worksheet A"],
    benefits: ["Wage-Related Costs (Core)", "Wage-Related Costs (RHC/FQHC)", "Wage Related Costs for Part - A Teaching Physicians", "Wage Related Costs for Interns and Residents"],
    beds: ["Number of Beds"], fte: ["FTE - Employees on Payroll"], dis: ["Total Discharges (V + XVIII + XIX + Unknown)"],
  };
  CMS_COLS.rev = [...CMS_COLS.npr, ...CMS_COLS.oinc];
  CMS_COLS.exp = [...CMS_COLS.opex, ...CMS_COLS.oexp];
  CMS_COLS.wb = [...CMS_COLS.salaries, ...CMS_COLS.benefits];
  const CMS_HOW = {
    rev: "Net Patient Revenue + Total Other Income", exp: "Less Total Operating Expense + Total Other Expenses",
    benefits: "sum of the four wage-related cost columns", wb: "wages + the four wage-related cost columns",
    margin: "Net Income ÷ (Net Patient Revenue + Total Other Income)",
  };
  function cmsSrc(h, y, k) {
    if (!y || !y.src) return null;
    const cols = k === "margin" ? ["Net Income", ...CMS_COLS.rev] : CMS_COLS[k];
    const show = ["Provider CCN", "Hospital Name", "Fiscal Year Begin Date", "Fiscal Year End Date", ...cols];
    const links = y.src.map(([file, rpt]) => ({
      href: `https://data.cms.gov/data-api/v1/dataset/${D.cmsApi[file]}/data?filter[rpt_rec_num]=${rpt}&column=${encodeURIComponent(show.join(","))}`,
      label: `Report ${rpt} in the ${file} cost report file (data.cms.gov)`,
    }));
    links.push({ href: CMS_PAGE, label: "Hospital Provider Cost Report dataset" });
    const lines = [`${h.cmsName}, CCN ${h.id}, period ${fmtDate(y.start)} – ${fmtDate(y.end)}.`,
      (CMS_HOW[k] ? "Computed: " + CMS_HOW[k] + "." : "Column: " + cols.join(", ") + ".")];
    if (k !== "margin" && y[k] != null && cols.length === 1) lines.push("Value: " + (["beds", "fte", "dis"].includes(k) ? y[k].toLocaleString() : dollars(y[k])));
    if (y.src.length > 1) lines.push("Two partial reports in this year, added together.");
    return { title: "CMS Medicare cost report", lines, links };
  }
  function levySrc(h, y) {
    if (!y || y.tax == null || !h.tu) return null;
    const ty = taxYearOf(h, y), dist = D.districts.find(d => d.tu === h.tu), s = dist && dist.src[ty];
    if (!s) return null;
    const colL = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : "") + String.fromCharCode(65 + i % 26);
    const href = s.url, archived = href.includes("web.archive.org");
    return {
      title: "Texas Comptroller, Special District Rates and Levies",
      lines: [`${dist.name}, tax year ${ty}.`,
        `Sheet “${s.sheet}”, ${s.rows.length > 1 ? "rows " + s.rows.join(", ") + " (added)" : "row " + s.rows[0]}, column ${colL(s.ci)} “${s.col}” (cell ${colL(s.ci)}${s.rows[0]}).`,
        "Value: " + dollars(y.tax),
        archived ? "The Comptroller no longer posts this year; the link is the Internet Archive copy." : "Spreadsheet download; open it and go to that cell."],
      links: [{ href, label: s.file }, { href: "https://comptroller.texas.gov/taxes/property-tax/rates/", label: "Comptroller tax rates and levies page" }],
    };
  }
  const AUDIT_LBL = {
    npsr: "Net patient revenue", supp: "Supplemental Medicaid", oopOther: "Other operating revenue", opRev: "Operating revenue",
    opExp: "Operating expenses", opInc: "Operating result", tax: "Property tax", invest: "Investment return", interest: "Interest expense",
    relief: "COVID relief", otherNonop: "Other nonoperating", cap: "Capital grants and gifts", transfer: "Transfers", chg: "Change in net position",
    capex: "Capital spending",
  };
  function auditRef(h, fy, k) {
    const p = h.audit && h.audit.pages[String(fy)] && h.audit.pages[String(fy)][k];
    if (!p) return null;
    const [key, page, label, derived] = p, url = h.audit.sources[key], fac = url.includes("app.fac.gov");
    return { key, page, label, derived, url, href: url + "#page=" + page, fac };
  }
  // ks: one field, or several that the cell adds up; fys: one year, or several for multi-year totals
  function auditSrc(h, fys, ks) {
    fys = [].concat(fys); ks = [].concat(ks);
    const refs = [];
    fys.forEach(fy => ks.forEach(k => { const r = auditRef(h, fy, k), a = auditYear(h, fy); if (r && a && a[k]) refs.push({ fy, k, a: a[k], ...r }); }));
    if (!refs.length) return null;
    const lines = [h.audit.entity + "."];
    const many = fys.length > 1 || ks.length > 1;
    refs.slice(0, 12).forEach(r => lines.push((many ? `FY${r.fy}${ks.length > 1 ? " " + AUDIT_LBL[r.k].toLowerCase() : ""}: ${dollars(r.a)}, ` : "") +
      `PDF page ${r.page}` + (r.derived ? ", the sum of several lines on that statement" : r.label ? `, line “${r.label}”` : "") + "."));
    if (refs.length > 12) lines.push(`…and ${refs.length - 12} more.`);
    if (!many) lines.push("Value: " + dollars(refs[0].a) + " (statements are in thousands).");
    if (refs.some(r => r.fac)) lines.push("Federal Audit Clearinghouse PDFs download instead of opening; go to the page shown.");
    const seen = new Set(), links = [];
    refs.forEach(r => { const id = r.key + r.page; if (seen.has(id) || links.length >= 6) return; seen.add(id); links.push({ href: r.href, label: `Audited statements ${r.key}, page ${r.page}` }); });
    return { title: "Audited financial statements", lines, links };
  }

  // Hover or focus a sourced number for a preview of where it comes from; click it (or press Enter) for a dialog
  // with the links. The preview can't hold links: moving the pointer to it crosses the next row's numbers.
  // Bluebonnet's floating tip, under the cell. It is a tooltip for the cell (aria-describedby), not a live region.
  const tip = floatingTip();
  tip.el.id = "srcPop"; tip.el.setAttribute("role", "tooltip");
  let popFor = null, skipFocus = false;
  const srcTip = s => `<p class="bb-tip__title">${esc(s.title)}</p>${s.lines.map(l => `<p class="bb-tip__row">${esc(l)}</p>`).join("")}` +
    `<p class="bb-tip__note">Click the number (or press Enter) for the source links.</p>`;
  function showSrc(el) {
    const s = SRC[el.dataset.src];
    if (!s) return;
    popFor = el;
    tip.showFor(el, srcTip(s));
    el.setAttribute("aria-describedby", "srcPop");
  }
  function hideSrc() {
    tip.hide();
    if (popFor) popFor.removeAttribute("aria-describedby");
    popFor = null;
  }
  // The tip hides itself on scroll; a focused cell keeps it (tabbing to a cell off screen scrolls the page).
  addEventListener("scroll", () => { if (popFor && popFor === document.activeElement) showSrc(popFor); }, { passive: true });
  const dlg = document.getElementById("srcDialog");
  function openSrc(el) {
    const s = SRC[el.dataset.src];
    if (!s) return;
    hideSrc();
    document.getElementById("srcDialogTitle").textContent = s.title;
    document.getElementById("srcDialogBody").innerHTML = s.lines.map(l => `<p>${esc(l)}</p>`).join("") +
      `<ul>${s.links.map(l => `<li><a href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join("")}</ul>`;
    skipFocus = true; // when the dialog closes, focus returns to this cell: don't pop the preview over it again
    dlg.showModal();
  }
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); }); // a click on the backdrop closes it
  document.addEventListener("mouseover", e => { const el = e.target.closest("[data-src]"); if (el) showSrc(el); });
  document.addEventListener("mouseout", e => { if (e.target.closest("[data-src]")) hideSrc(); });
  document.addEventListener("focusin", e => {
    if (dlg.open) return; // focus moving inside the dialog
    const el = e.target.closest("[data-src]");
    if (el && !skipFocus) showSrc(el); else hideSrc();
    skipFocus = false;
  });
  // Capture phase, so a sourced cell opens its sources rather than the row's detail view.
  document.addEventListener("click", e => {
    const el = e.target.closest && e.target.closest("[data-src]");
    if (el) { e.stopPropagation(); openSrc(el); }
  }, true);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") hideSrc();
    const el = e.target.closest && e.target.closest("[data-src]");
    if (e.key === "Enter" && el) { e.stopPropagation(); e.preventDefault(); openSrc(el); }
  }, true);

  // ---------- theme ----------
  // Bluebonnet's Auto / Light / Dark switch. Chart colors are CSS var() references, so charts follow the theme without being redrawn.
  themeToggle(document.getElementById("themeSeg"), { key: "txhosp-theme" });

  // ---------- chart helpers (TanStack Charts with the Bluebonnet theme) ----------
  const COL = { c1: "var(--c-1)", c2: "var(--c-2)", c3: "var(--c-3)", n: "var(--c-n)", ink: "var(--ink)", raised: "var(--surface-raised)" };
  // One live chart per box: destroy the old one first, or its listeners and tooltip stay behind.
  const mounted = new Map();
  function mount(id, definition) {
    const el = document.getElementById(id);
    mounted.get(id)?.destroy();
    mounted.delete(id);
    el.textContent = "";
    if (definition) mounted.set(id, mountChart(el, { definition, height: el.clientHeight || 300, ariaLabel: el.dataset.label, idPrefix: id }));
  }
  const tick = v => fmt.tick(v, { unit: "$" });
  const yMoney = (opts = {}) => ({ scale: scaleLinear, nice: true, grid: true, axis: { ticks: { format: tick, count: opts.count || 5 } } });
  const fyLabel = fy => "FY" + fy, shortLabel = fy => "'" + String(fy).slice(2);
  // Every year keeps its slot on the x axis, even one with no report.
  const xBand = (label, padding = 0.25) => slots(YEARS.map(label), { padding });
  const yearOfPoints = points => points.length ? points[0].datum.year : null;
  function fyTitle(h, fy) {
    const y = yearOf(h, fy);
    if (!y) return "FY" + fy;
    const s = new Date(y.start + "T12:00"), e = new Date(y.end + "T12:00");
    const f = d => d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    return "FY" + fy + " (" + f(s) + "–" + f(e) + (partial(y) ? ", " + y.months + " months" : "") + ")";
  }
  const row = (label, v, color) => ({ label, value: money(v), color });
  const note = text => ({ label: text, value: "" });

  // ---------- tiles ----------
  function tiles() {
    const now = H.filter(h => yearOf(h, D.last));
    const sum = (arr, k) => arr.reduce((t, h) => t + (yearOf(h, D.last)[k] || 0), 0);
    const rev = sum(now, "rev"), net = sum(now, "net");
    const big = now.filter(h => BIG6.includes(h.id));
    const bigRev = sum(big, "rev");
    const first = H.filter(h => BIG6.includes(h.id)).reduce((t, h) => t + (yearOf(h, D.first)?.rev || 0), 0);
    const unc = sum(now, "uncomp");
    const tax = sum(now, "tax"), bigTax = sum(big, "tax");
    const ty = String(D.last - 1), allLevy = D.districts.reduce((t, d) => t + (d.levy[ty] || 0), 0);
    document.getElementById("tiles").innerHTML = [
      ["Public hospitals filing", now.length, "Owned by a county, city or hospital district in FY" + D.last],
      ["Combined revenue, FY" + D.last, money(rev, 1), "The big six took " + pct(bigRev / rev) + ", up from " + money(first, 1) + " in FY" + D.first + " to " + money(bigRev, 1)],
      ["Property tax, FY" + D.last, money(tax, 2), "Equal to " + pct(tax / rev) + " of their revenue. The big six levied " + money(bigTax, 2) + " of it"],
      ["Uncompensated care, FY" + D.last, money(unc, 1), "Charity care and bad debt, at cost. Net income was " + money(net, 2)],
    ].map(([l, v, d]) => `<div class="bb-stat"><p class="bb-stat__label">${l}</p><p class="bb-stat__value">${v}</p><p class="bb-stat__note">${d}</p></div>`).join("");
  }

  // ---------- big six ----------
  function grid6() {
    const el = document.getElementById("grid6");
    el.innerHTML = BIG6.map(id => {
      const h = byId[id], y = latest(h), y0 = yearOf(h, D.first);
      const grow = y0 ? y.rev / y0.rev - 1 : null;
      return `<div class="bb-panel bb-panel--compact">
        <h3 class="text-h3">${esc(h.name)}</h3>
        <p class="bb-panel__dek">${esc(h.owner)}</p>
        <div class="mini" id="m${id}" data-label="${esc(h.name)} revenue, expenses and property tax levy, FY${D.first} to FY${D.last}"></div>
        <dl class="bb-kv bb-kv--ruled">
          <div><dt>FY${y.fy} revenue</dt><dd>${money(y.rev)}</dd></div>
          <div><dt>Margin</dt><dd>${pct(margin(y))}</dd></div>
          <div><dt>10-year growth</dt><dd>${pct(grow)}</dd></div>
          <div><dt>Tax share</dt><dd>${pct(taxShare(y))}</dd></div>
          ${auditYear(h, D.last) ? `<div><dt>Audited operating result</dt><dd class="${auditYear(h, D.last).opInc < 0 ? "bb-neg" : ""}">${money(auditYear(h, D.last).opInc)}</dd></div>` : ""}
        </dl>
        <button class="bb-btn bb-btn--quiet bb-btn--sm" data-open="${id}">See year by year</button>
      </div>`;
    }).join("");
    el.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", () => openDetail(b.dataset.open, true)));
  }
  const MINI = [["Total revenue", y => y.rev, COL.c1], ["Total expenses", y => y.exp, COL.c2], ["Property tax levy", y => y.tax, COL.c3]];
  function drawGrid6() {
    BIG6.forEach(id => {
      const h = byId[id];
      // Short (transition) years would read as a collapse; leave them out and dash across the gap.
      const pts = MINI.flatMap(([s, f]) => YEARS.map(fy => { const y = yearOf(h, fy), v = y && !partial(y) ? f(y) : null; return v == null ? null : { s, year: fy, v }; }).filter(Boolean));
      const top = Math.max(0, ...pts.map(p => p.v));
      mount("m" + id, defineChart({
        marks: gapLine(pts, { id: "line", x: "year", y: "v", z: "s", color: "s", strokeWidth: 2 }),
        scales: {
          x: { scale: scaleLinear().domain([D.first - 0.4, D.last + 0.4]), axis: { ticks: { values: YEARS, format: shortLabel } } },
          y: { scale: scaleLinear().domain([0, top * 1.04]).nice(4), grid: true, axis: { ticks: { format: tick, count: 4 } } },
        },
        color: { domain: MINI.map(m => m[0]), range: MINI.map(m => m[2]) },
        focus: "group-x",
        theme: chartTheme,
        tooltip: {
          use: tooltip,
          content: points => {
            const fy = yearOfPoints(points), y = yearOf(h, fy);
            return { title: fyTitle(h, fy), rows: MINI.map(([s, f, c]) => row(s, y ? f(y) : null, c)) };
          },
        },
      }));
    });
  }

  // ---------- detail ----------
  const ICON = {
    info: "M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4.2a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2ZM11.2 14H8.8v-1.4h.6V10h-.6V8.8h1.8v3.8h.6Z",
    warning: "M10 2.2 1.6 17h16.8ZM10.9 14.6H9.1v-1.8h1.8Zm0-3H9.1V7.4h1.8Z",
  };
  const alertBox = (tone, title, body) => `<div class="bb-alert bb-alert--${tone} flag" role="note"><svg class="bb-alert__icon" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="${ICON[tone]}"/></svg><div><p class="bb-alert__title">${title}</p><div class="bb-alert__body">${body}</div></div></div>`;
  const pick = document.getElementById("pick");
  let current = "450039";
  function fillPicker() {
    const major = H.filter(h => h.major), rest = H.filter(h => !h.major).sort((a, b) => a.name.localeCompare(b.name));
    const opt = h => `<option value="${h.id}">${esc(h.name)} · ${esc(h.city)}${yearOf(h, D.last) ? "" : " (closed or converted)"}</option>`;
    pick.innerHTML = `<optgroup label="Larger systems">${major.map(opt).join("")}</optgroup><optgroup label="Other public hospitals, A–Z">${rest.map(opt).join("")}</optgroup>`;
    pick.addEventListener("change", () => openDetail(pick.value, false));
  }
  function openDetail(id, scroll) {
    current = id;
    pick.value = id;
    try { history.replaceState(null, "", "#h=" + id); } catch (e) {}
    renderDetail();
    if (scroll) document.getElementById("detail").scrollIntoView({ block: "start" });
  }
  function renderDetail() {
    const h = byId[current], y = latest(h);
    document.getElementById("dName").textContent = h.name;
    const parts = [h.owner, h.city + (h.county ? ", " + h.county + " County" : ""), "CMS control: " + h.control, "CCN " + h.id];
    if (y.beds) parts.push(y.beds + " beds in FY" + y.fy);
    document.getElementById("dMeta").textContent = parts.filter(Boolean).join(" · ");
    const flags = [];
    if (nursingFlag(h)) flags.push(alertBox("info", "Nursing home programs", `Other income here is far larger than patient revenue, which usually means this district runs nursing homes through Texas Medicaid's supplemental payment programs. Most of that money passes through to the nursing homes and their operators, so revenue and expenses look much larger than the hospital itself.`));
    if (h.years.some(partial)) flags.push(alertBox("warning", "Short year", `${h.years.filter(partial).map(y => "FY" + y.fy + " covers " + y.months + " months").join("; ")}, usually a change of fiscal year or ownership. Those points are marked in the charts.`));
    const missing = YEARS.filter(fy => !yearOf(h, fy));
    if (missing.length) flags.push(alertBox("warning", "Missing years", `No cost report for ${missing.map(f => "FY" + f).join(", ")}.`));
    document.getElementById("dFlag").innerHTML = flags.join("");
    drawDetail();
    detailTable(h);
    auditDetail(h);
    drawAudit();
    drawSankey();
  }
  const MAIN = [["Patient revenue", COL.c1], ["Property tax levy", COL.c3], ["Other income", COL.n]];
  function drawDetail() {
    const h = byId[current];
    const ys = YEARS.map(fy => yearOf(h, fy)).filter(Boolean);
    // Split other income into the district's tax levy and the rest. When the levy is larger than the
    // reported other income, the hospital books tax somewhere else: show the levy and no "rest".
    const val = {
      "Patient revenue": y => Math.max(y.npr || 0, 0),
      "Property tax levy": y => y.tax,
      "Other income": y => y.tax == null ? (y.oinc || 0) : Math.max(otherEx(y), 0),
    };
    const bars = ys.flatMap(y => MAIN.map(([s]) => ({ s, year: y.fy, fx: fyLabel(y.fy), v: val[s](y) })).filter(b => b.v != null));
    const exp = ys.filter(y => y.exp != null).map(y => ({ year: y.fy, fx: fyLabel(y.fy), v: y.exp, short: partial(y) }));
    mount("cMain", defineChart({
      marks: [
        barY(bars, { x: "fx", y: "v", color: "s", layout: stack({ order: MAIN.map(m => m[0]) }), stroke: COL.raised, strokeWidth: 1, radius: { end: 3 } }),
        ...gapLine(exp, { id: "exp", x: "fx", y: "v", at: "year", bridge: false, stroke: COL.c2, strokeWidth: 2 }),
        dot(exp, { id: "expdot", x: "fx", y: "v", r: d => d.short ? 5 : 3.5, fill: COL.c2, stroke: COL.raised, strokeWidth: 2 }),
      ],
      scales: { x: xBand(fyLabel), y: yMoney() },
      color: { domain: MAIN.map(m => m[0]), range: MAIN.map(m => m[1]) },
      focus: "group-x",
      theme: chartTheme,
      tooltip: {
        use: tooltip,
        content: points => {
          const fy = yearOfPoints(points), y = yearOf(h, fy);
          if (!y) return { title: "FY" + fy, rows: [note("No cost report")] };
          const rows = MAIN.filter(([s]) => val[s](y) != null).map(([s, c]) => row(s, val[s](y), c));
          rows.push(row("Total expenses", y.exp, COL.c2), note("Net income " + money(y.net) + " · margin " + pct(margin(y))));
          if (y.tax != null) rows.push(note("Tax year " + taxYearOf(h, y) + " levy, " + pct(taxShare(y)) + " of revenue"));
          if (y.tax != null && otherEx(y) < 0) rows.push(note("Levy exceeds reported other income; part of the tax is booked elsewhere"));
          return { title: fyTitle(h, fy), rows };
        },
      },
    }));

    const small = (id, rows, fill, rowsFor) => mount(id, defineChart({
      marks: [...zeroLine(), barY(rows, { x: "fx", y: "v", fill, radius: { end: 3 } })],
      scales: { x: xBand(shortLabel, 0.3), y: yMoney({ count: 4 }) },
      focus: "nearest-x",
      theme: chartTheme,
      tooltip: { use: tooltip, content: points => { const fy = yearOfPoints(points); return { title: fyTitle(h, fy), rows: rowsFor(yearOf(h, fy)) }; } },
    }));
    const per = f => ys.filter(y => f(y) != null).map(y => ({ year: y.fy, fx: shortLabel(y.fy), v: f(y) }));
    small("cNet", per(y => y.net), d => d.v < 0 ? COL.c2 : COL.c1,
      y => [{ label: "Net income", value: money(y.net) + " (" + pct(margin(y)) + ")", color: y.net < 0 ? COL.c2 : COL.c1 }]);
    small("cUnc", per(y => y.uncomp), COL.c1,
      y => [row("Uncompensated care", y.uncomp, COL.c1), ...(y.exp ? [note(pct(y.uncomp / y.exp) + " of expenses")] : [])]);
  }
  function detailTable(h) {
    const c = k => y => cmsSrc(h, y, k);
    const rows = [
      ["Patient revenue", y => mil(y.npr), c("npr")],
      ["Other income", y => mil(y.oinc), c("oinc")],
      ["  of which property tax levy", y => mil(y.tax), y => levySrc(h, y)],
      ["  tax year of that levy", y => y.tax != null ? taxYearOf(h, y) : "–", y => levySrc(h, y)],
      ["Total revenue", y => "<b>" + mil(y.rev) + "</b>", c("rev")],
      ["Operating expenses", y => mil(y.opex), c("opex")],
      ["Other expenses", y => mil(y.oexp), c("oexp")],
      ["Total expenses", y => "<b>" + mil(y.exp) + "</b>", c("exp")],
      ["Net income", y => `<b class="${y.net < 0 ? "bb-neg" : ""}">${mil(y.net)}</b>`, c("net")],
      ["Margin", y => `<span class="${y.net < 0 ? "bb-neg" : ""}">${pct(margin(y))}</span>`, c("margin")],
      ["Gross charges", y => mil(y.gross), c("gross")],
      ["Medicaid net revenue", y => mil(y.medicaid), c("medicaid")],
      ["Uncompensated care (cost)", y => mil(y.uncomp), c("uncomp")],
      ["Wages (cost report)", y => mil(y.salaries), c("salaries")],
      ["Benefits (cost report)", y => mil(y.benefits), c("benefits")],
      ["Wages and benefits", y => y.salaries == null ? "–" : "<b>" + mil((y.salaries || 0) + (y.benefits || 0)) + "</b>", c("wb")],
      ["Beds", y => y.beds ?? "–", c("beds")],
      ["FTE", y => y.fte != null ? Math.round(y.fte).toLocaleString() : "–", c("fte")],
      ["Discharges", y => y.dis != null ? y.dis.toLocaleString() : "–", c("dis")],
    ];
    const ys = YEARS.map(fy => yearOf(h, fy));
    const head = `<tr><th scope="col">$ millions</th>${YEARS.map((fy, i) => `<th scope="col" class="bb-num">FY${fy}${partial(ys[i]) ? "*" : ""}</th>`).join("")}</tr>`;
    const body = rows.filter(([l]) => !l.startsWith("  ") || ys.some(y => y && y.tax != null)).map(([l, f, sf]) => `<tr><th scope="row" style="white-space:nowrap;${l.startsWith("  ") ? "padding-left:28px;font-weight:400;color:var(--ink-muted)" : ""}">${l.trim()}</th>${ys.map(y => y ? td(f(y), sf(y)) : td("–")).join("")}</tr>`).join("");
    document.getElementById("dTable").innerHTML = `<table class="bb-table"><thead>${head}</thead><tbody>${body}</tbody></table>` +
      (ys.some(partial) ? `<p class="bb-chart__note">* Short reporting period, see the note above.</p>` : "");
    document.querySelectorAll("#dTable tbody tr").forEach(tr => tr.style.cursor = "default");
  }

  // ---------- audited statements ----------
  function auditDetail(h) {
    const panel = document.getElementById("auditPanel");
    panel.hidden = !h.audit;
    if (!h.audit) return;
    const A = h.audit;
    document.getElementById("auditMeta").textContent = A.entity + ". " + A.scope;
    const ys = YEARS.map(fy => auditYear(h, fy));
    const cr = YEARS.map(fy => yearOf(h, fy));
    const rows = [
      ["Net patient revenue", a => mil(a.npsr), "npsr"],
      ["Supplemental Medicaid", a => a.supp == null ? "in patient rev." : mil(a.supp), "supp"],
      ["Other operating revenue", a => mil(a.oopOther), "oopOther"],
      ["Operating revenue", a => "<b>" + mil(a.opRev) + "</b>", "opRev"],
      ["Operating expenses", a => "<b>" + mil(a.opExp) + "</b>", "opExp"],
      ["Operating result", a => `<b class="${a.opInc < 0 ? "bb-neg" : ""}">${mil(a.opInc)}</b>`, "opInc"],
      ["Property tax", a => mil(a.tax), "tax"],
      ["Investment return", a => mil(a.invest), "invest"],
      ["Interest expense", a => mil(a.interest), "interest"],
      ["COVID relief", a => mil(a.relief), "relief"],
      ["Other nonoperating, capital gifts, transfers", a => mil((a.otherNonop || 0) + (a.cap || 0) + (a.transfer || 0)), ["otherNonop", "cap", "transfer"]],
      ["Change in net position", a => `<b class="${a.chg < 0 ? "bb-neg" : ""}">${mil(a.chg)}</b>`, "chg"],
      ["Capital spending (cash)", a => mil(a.capex), "capex"],
    ];
    const head = `<tr><th scope="col">$ millions</th>${YEARS.map((fy, i) => `<th scope="col" class="bb-num">FY${fy}${ys[i] && ys[i].months ? "*" : ""}</th>`).join("")}</tr>`;
    const body = rows.map(([l, f, k]) => `<tr><th scope="row" style="white-space:nowrap">${l}</th>${ys.map((a, i) => a ? td(f(a), auditSrc(h, YEARS[i], k)) : td("–")).join("")}</tr>`).join("") +
      `<tr><th scope="row" style="white-space:nowrap;font-weight:400;color:var(--ink-muted)">Cost report net income, for comparison</th>${cr.map(y => y ? td(mil(y.net), cmsSrc(h, y, "net"), ' style="color:var(--ink-muted)"') : td("–")).join("")}</tr>`;
    document.getElementById("auditTable").innerHTML = `<table class="bb-table"><thead>${head}</thead><tbody>${body}</tbody></table>`;
    const src = Object.entries(A.sources).map(([k, u]) => `<a href="${esc(u)}">${esc(k)}</a>`).join(", ");
    document.getElementById("auditNote").innerHTML = esc(A.notes) + (ys.some(a => a && a.months) ? " * Short period." : "") + " Audited statements: " + src + ".";
  }
  const AUD = [["Operating result", a => a.opInc, COL.c2], ["Property tax", a => a.tax, COL.c3], ["Investment return", a => a.invest, COL.c1], ["Everything else", auditOther, COL.n]];
  function drawAudit() {
    const h = byId[current];
    if (!h.audit) { mount("cAudit", null); return; }
    const as = YEARS.map(fy => ({ fy, a: auditYear(h, fy) })).filter(r => r.a);
    const bars = as.flatMap(({ fy, a }) => AUD.map(([s, f]) => ({ s, year: fy, fx: fyLabel(fy), v: f(a) })).filter(b => b.v != null));
    const chg = as.filter(r => r.a.chg != null).map(({ fy, a }) => ({ year: fy, fx: fyLabel(fy), v: a.chg }));
    mount("cAudit", defineChart({
      marks: [
        ...zeroLine(),
        barY(bars, { x: "fx", y: "v", color: "s", layout: stack({ order: AUD.map(m => m[0]), offset: "diverging" }), stroke: COL.raised, strokeWidth: 1 }),
        ...gapLine(chg, { id: "chg", x: "fx", y: "v", at: "year", bridge: false, stroke: COL.ink, strokeWidth: 2 }),
        dot(chg, { id: "chgdot", x: "fx", y: "v", r: 4, fill: COL.ink, stroke: COL.raised, strokeWidth: 2 }),
      ],
      scales: { x: xBand(fyLabel), y: yMoney() },
      color: { domain: AUD.map(m => m[0]), range: AUD.map(m => m[2]) },
      focus: "group-x",
      theme: chartTheme,
      tooltip: {
        use: tooltip,
        content: points => {
          const fy = yearOfPoints(points), a = auditYear(h, fy);
          if (!a) return { title: "FY" + fy, rows: [note("No audited statement")] };
          const rows = AUD.filter(([, f]) => f(a) != null).map(([s, f, c]) => row(s, f(a), c));
          rows.push(row("Change in net position", a.chg, COL.ink));
          if (a.capex != null) rows.push(note("Capital spending " + money(a.capex)));
          return { title: "FY" + fy + (a.months ? " (" + a.months + " months)" : "") + ", audited", rows };
        },
      },
    }));
  }
  // ---------- Sankey: one audited year, sources -> system -> uses ----------
  const SVGNS = "http://www.w3.org/2000/svg";
  const yearSel = document.getElementById("sankeyYear");
  let sankeyFy = null;
  yearSel.addEventListener("change", () => { sankeyFy = yearSel.value; drawSankey(); });
  function sankeyFlows(a) {
    const pos = v => Math.max(v || 0, 0), neg = v => Math.max(-(v || 0), 0);
    const otherIn = pos(a.otherNonop) + pos(a.cap) + pos(a.transfer);
    const ins = [
      ["Patient revenue", a.npsr, "var(--c-1)", "What insurers, Medicare, Medicaid and patients paid"],
      ["Supplemental Medicaid", a.supp, "var(--c-1)", "Extra state and federal Medicaid payments for safety-net hospitals", 0.6],
      ["Other operating revenue", a.oopOther, "var(--c-1)", "Pharmacy programs, contracts, cafeteria, rent and similar", 0.35],
      ["Property tax", a.tax, "var(--c-3)", "The hospital district's own tax levy"],
      ["Investment income", pos(a.invest), "var(--c-n)", "Interest and gains on cash and investments"],
      ["COVID relief", a.relief, "var(--c-n)", "Federal Provider Relief Funds and other pandemic aid"],
      ["Grants, gifts and other", otherIn, "var(--c-n)", "Grants, tobacco settlement, capital gifts, transfers from affiliates and other items"],
      ["Drawn from savings", neg(a.chg), "var(--c-2)", "Spending beyond income this year, covered from reserves"],
    ].filter(f => f[1] > 0);
    const otherOut = neg(a.otherNonop) + neg(a.cap) + neg(a.transfer) + neg(a.invest) + neg(a.interest);
    const outs = [
      ["Salaries and benefits", a.expSal, "var(--c-n)", "Pay, pensions and health benefits for employees"],
      ["Supplies, services and other", a.expRest, "var(--c-n)", "Drugs, supplies, contracted services, physician fees, utilities and other operating costs"],
      ["Payments to the state", a.expIgt, "var(--c-n)", "Intergovernmental transfers that put up the state's share of supplemental Medicaid"],
      ["Depreciation", a.expDep, "var(--c-n)", "This year's share of what buildings and equipment cost"],
      ["Interest and other", otherOut, "var(--c-n)", "Interest on debt, investment losses and other nonoperating costs"],
      ["Added to savings", pos(a.chg), "var(--ink)", "Income beyond spending this year (change in net position)"],
    ].filter(f => f[1] > 0);
    return { ins, outs };
  }
  function drawSankey() {
    const h = byId[current], svg = document.getElementById("sankey");
    if (!h.audit) return;
    const fys = Object.keys(h.audit.years).sort();
    if (!sankeyFy || !h.audit.years[sankeyFy]) sankeyFy = fys[fys.length - 1];
    yearSel.innerHTML = fys.slice().reverse().map(fy => `<option value="${fy}">FY${fy}${h.audit.years[fy].months ? " (" + h.audit.years[fy].months + " mo.)" : ""}</option>`).join("");
    yearSel.value = sankeyFy;
    const a = h.audit.years[sankeyFy], { ins, outs } = sankeyFlows(a);
    const total = ins.reduce((t, f) => t + f[1], 0), totalOut = outs.reduce((t, f) => t + f[1], 0);
    const W = 900, top = 34, H = 430, nodeW = 14, gap = 12, xL = 210, xC = 443, xR = 676;
    // Every node gets a slot at least MIN tall so its two-line label sits beside it; shrink the scale until both sides fit.
    const MIN = 24, avail = H - top - 10;
    const need = (flows, kk) => flows.reduce((t, f) => t + Math.max(f[1] * kk, MIN), 0) + gap * (flows.length - 1);
    let k = (avail - gap * (Math.max(ins.length, outs.length) - 1)) / total;
    while (k > 0 && Math.max(need(ins, k), need(outs, k)) > avail) k *= 0.97;
    const ch = total * k, cy = top + (H - top - 10 - ch) / 2;
    const el = (tag, attrs, text) => { const e = document.createElementNS(SVGNS, tag); for (const [kk, v] of Object.entries(attrs)) e.setAttribute(kk, v); if (text != null) e.textContent = text; return e; };
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    [...svg.querySelectorAll(":scope > :not(title)")].forEach(e => e.remove());
    document.getElementById("sankeyTitle").textContent = `${h.name}, FY${sankeyFy}: ${money(total)} came in and went out. ` +
      ins.map(f => f[0] + " " + money(f[1])).join(", ") + ". Uses: " + outs.map(f => f[0] + " " + money(f[1])).join(", ") + ".";
    const ribbon = (x0, y0a, y0b, x1, y1a, y1b, fill, op, tip) => {
      const m = (x0 + x1) / 2;
      const p = el("path", { class: "bb-sankey__flow", d: `M${x0},${y0a}C${m},${y0a} ${m},${y1a} ${x1},${y1a}L${x1},${y1b}C${m},${y1b} ${m},${y0b} ${x0},${y0b}Z`, style: `fill:${fill}` });
      if (op) p.style.fillOpacity = (0.42 * op).toFixed(2);
      p.appendChild(el("title", {}, tip)); svg.appendChild(p);
    };
    const side = (flows, x, isIn) => {
      // slot = max(height, MIN); the bar sits in the middle of its slot, the label at the slot's center
      const extra = Math.max(0, Math.min(36, (avail - need(flows, k)) / Math.max(flows.length - 1, 1)));
      let y = top, cyRun = cy;
      const nodes = flows.map(f => {
        const hh = Math.max(f[1] * k, 1.5), slot = Math.max(f[1] * k, MIN);
        const nd = { f, y: y + (slot - hh) / 2, h: hh, mid: y + slot / 2, cy: cyRun };
        y += slot + gap + extra; cyRun += f[1] * k; return nd;
      });
      const shift = (top + avail - (y - gap - extra)) / 2;
      nodes.forEach(nd => { nd.y += shift; nd.mid += shift; });
      nodes.forEach(nd => {
        const [name, v, color, tip, op] = nd.f;
        const t = `${name}: ${money(v)} (${pct(v / total)}). ${tip}.`;
        if (isIn) ribbon(x + nodeW, nd.y, nd.y + nd.h, xC, nd.cy, nd.cy + v * k, color, op, t);
        else ribbon(xC + nodeW, nd.cy, nd.cy + v * k, x, nd.y, nd.y + nd.h, color, op, t);
        const r = el("rect", { x, y: nd.y, width: nodeW, height: nd.h, rx: 2, style: `fill:${color}` + (op ? `;fill-opacity:${op}` : "") });
        r.appendChild(el("title", {}, t)); svg.appendChild(r);
      });
      const ly = nodes.map(nd => nd.mid);
      nodes.forEach((nd, i) => {
        const [name, v] = nd.f, tx = isIn ? x - 8 : x + nodeW + 8, anchor = isIn ? "end" : "start";
        svg.appendChild(el("text", { x: tx, y: ly[i] - 2, "text-anchor": anchor, class: "bb-sankey__label" }, name));
        svg.appendChild(el("text", { x: tx, y: ly[i] + 13, "text-anchor": anchor, class: "bb-sankey__value" }, `${money(v)} · ${pct(v / total)}`));
      });
    };
    side(ins, xL, true);
    side(outs, xR, false);
    svg.appendChild(el("rect", { x: xC, y: cy, width: nodeW, height: ch, rx: 2, style: "fill:var(--ink-muted)" }));
    svg.appendChild(el("text", { x: xC + nodeW / 2, y: 16, "text-anchor": "middle", class: "bb-sankey__total" }, money(total) + " in · " + money(totalOut) + " out"));
    const sal = a.expSal / a.opExp;
    const lumped = { "450289": +sankeyFy < 2022, "450213": true, "450686": true }[h.id];
    document.getElementById("sankeyNote").textContent =
      `Audited figures, district hospitals only. Salaries and benefits were ${pct(sal)} of operating costs; that covers the whole district, including any physician group it owns, so it is higher than the cost report's wages and benefits in the table below. ` +
      (a.chg >= 0 ? `Income beat spending by ${money(a.chg)}, which went to savings (net position). ` : `Spending beat income by ${money(-a.chg)}, covered from savings. `) +
      (a.capex != null ? `Separately, the district spent ${money(a.capex)} in cash on buildings and equipment; only depreciation appears above. ` : "") +
      (lumped ? "This system reports supplies, purchased services and other costs as one line. " : "") +
      (a.months ? `This is a ${a.months}-month transition period. Property tax is booked in the fiscal year it is levied for, so almost none lands here and the period shows a loss. ` : "") +
      "Hover a band for detail.";
  }

  function auditSummary() {
    const sys = BIG6.map(id => byId[id]).filter(h => h.audit);
    const sum = (h, k) => Object.values(h.audit.years).reduce((t, a) => t + (a[k] || 0), 0);
    const yrs = h => Object.keys(h.audit.years).sort();
    const cell = (v, spec) => td(`<span class="${v < 0 ? "bb-neg" : ""}">${money(v)}</span>`, spec);
    const head = `<tr><th scope="col">System</th><th scope="col" class="bb-num">Operating result</th><th scope="col" class="bb-num">Property tax</th><th scope="col" class="bb-num">Investment return</th><th scope="col" class="bb-num">Change in net position</th><th scope="col" class="bb-num">Capital spending</th><th scope="col" class="bb-num">Years</th><th scope="col" class="bb-num">Operating result</th><th scope="col" class="bb-num">Property tax</th><th scope="col" class="bb-num">Change in net position</th></tr>`;
    const body = sys.map(h => {
      const a = auditYear(h, D.last) || {}, y = yrs(h);
      return `<tr data-id="${h.id}" tabindex="0"><td><b>${esc(h.name)}</b><span class="bb-subline">${esc(h.audit.entity.split(" d/b/a")[0])}</span></td>${["opInc", "tax", "invest", "chg", "capex"].map(k => cell(a[k], auditSrc(h, D.last, k))).join("")}<td class="bb-num">FY${y[0].slice(2)}–${y[y.length - 1].slice(2)}</td>${["opInc", "tax", "chg"].map(k => cell(sum(h, k), auditSrc(h, y, k))).join("")}</tr>`;
    }).join("");
    const el = document.getElementById("auditSummary");
    el.innerHTML = `<table class="bb-table bb-table--rows bb-table--sticky audit-table"><thead><tr><th></th><th colspan="5" scope="colgroup" class="bb-num">FY${D.last}</th><th colspan="4" scope="colgroup" class="bb-num">All audited years</th></tr>${head}</thead><tbody>${body}</tbody></table>`;
    el.querySelectorAll("tbody tr").forEach(tr => {
      tr.addEventListener("click", () => openDetail(tr.dataset.id, true));
      tr.addEventListener("keydown", e => { if (e.key === "Enter") openDetail(tr.dataset.id, true); });
    });
    document.querySelectorAll(".auditLast").forEach(e => e.textContent = D.last);
    auditStrip();
  }

  // ---------- audited years as a heat strip: one row per system, a cell per fiscal year ----------
  const STRIP = {
    margin: { title: "Operating result as a share of operating revenue", f: a => a.opInc / a.opRev,
      row: a => `Operating result ${money(a.opInc)} on ${money(a.opRev)} operating revenue` },
    chg: { title: "Change in net position as a share of operating revenue, after property tax, investment and other income", f: a => a.chg / a.opRev,
      row: a => `Change in net position ${money(a.chg)} (property tax ${money(a.tax)}) on ${money(a.opRev)} operating revenue` },
  };
  const SHORT = { "University Medical Center of El Paso": "UMC El Paso", "UMC Health System": "UMC Lubbock" };
  const signedPct = v => (v > 0 ? "+" : "") + pct(v);
  let stripKey = "margin";
  function auditStrip() {
    const sys = BIG6.map(id => byId[id]).filter(h => h.audit), M = STRIP[stripKey];
    const first = Math.min(...sys.flatMap(h => Object.keys(h.audit.years).map(Number)));
    const fys = []; for (let fy = first; fy <= D.last; fy++) fys.push(fy);
    const rows = sys.map(h => ({ key: h.id, label: SHORT[h.name] || h.name, h,
      values: fys.map(fy => { const a = h.audit.years[fy]; return a && a.opRev ? M.f(a) : null; }) }));
    const mags = rows.flatMap(r => r.values).filter(v => v != null).map(Math.abs).sort((a, b) => a - b);
    const lim = Math.max(0.1, Math.ceil(mags[Math.floor(mags.length * 0.95)] * 10) / 10);
    const ramp = continuous([-lim, lim], { scheme: "diverging" });  // losses red, gains blue
    document.getElementById("auditStripTitle").textContent = `${M.title}, FY${first}–FY${D.last}`;
    heatStrip(document.getElementById("auditStrip"), {
      rows, start: first, ticks: fys.filter(fy => fy % 3 === first % 3),
      color: v => ramp.color(v),
      tip: (r, i) => {
        const fy = fys[i], a = r.h.audit.years[fy];
        if (!a) return `<p class="bb-tip__title">${esc(r.label)}, FY${fy}</p><p class="bb-tip__row">No audit in this data</p>`;
        return `<p class="bb-tip__title">${esc(r.label)}, FY${fy}${a.months ? ` (${a.months} months)` : ""}</p><p class="bb-tip__value">${signedPct(M.f(a))}</p><p class="bb-tip__row">${M.row(a)}</p>` +
          (a.months ? `<p class="bb-tip__note">A transition period: property tax is booked in the year it is levied for, so little lands here.</p>` : "");
      },
      onSelect: id => openDetail(id, true),
      label: `${M.title}, one row per hospital system, FY${first} to FY${D.last}. Red is a loss, blue a gain. Pick a system to see its detail.`,
    });
    rampLegend(document.getElementById("auditStripLegend"), { title: "Share of operating revenue", continuous: ramp, ticks: [-lim, 0, lim],
      format: v => (v === 0 ? "0%" : signedPct(v).replace(".0%", "%")), noData: false });
  }
  segmented(document.getElementById("auditStripSeg"), { value: stripKey, onChange: v => { stripKey = v; auditStrip(); } });

  // ---------- all hospitals table ----------
  const COLS = [
    { k: "name", l: "Hospital", s: h => h.name.toLowerCase() },
    { k: "beds", l: "Beds", n: 1, s: h => latest(h).beds || 0, f: h => latest(h).beds ?? "–", src: h => cmsSrc(h, latest(h), "beds") },
    { k: "rev", l: "Revenue", n: 1, s: h => latest(h).rev, f: h => money(latest(h).rev), src: h => cmsSrc(h, latest(h), "rev") },
    { k: "exp", l: "Expenses", n: 1, s: h => latest(h).exp, f: h => money(latest(h).exp), src: h => cmsSrc(h, latest(h), "exp") },
    { k: "net", l: "Net income", n: 1, s: h => latest(h).net, f: h => `<span class="${latest(h).net < 0 ? "bb-neg" : ""}">${money(latest(h).net)}</span>`, src: h => cmsSrc(h, latest(h), "net") },
    { k: "mar", l: "Margin", n: 1, s: h => margin(latest(h)) ?? -9, f: h => `<span class="${latest(h).net < 0 ? "bb-neg" : ""}">${pct(margin(latest(h)))}</span>`, src: h => cmsSrc(h, latest(h), "margin") },
    { k: "tax", l: "Property tax", n: 1, s: h => latest(h).tax ?? -1, f: h => money(latest(h).tax), src: h => levySrc(h, latest(h)) },
    { k: "tsh", l: "Tax share", n: 1, s: h => taxShare(latest(h)) ?? -1, f: h => pct(taxShare(latest(h))), src: h => taxShareSrc(h) },
    { k: "trend", l: "Revenue, FY" + D.first + "–" + D.last, n: 1, s: h => { const a = h.years[0], b = latest(h); return a.rev ? b.rev / a.rev : 0; }, f: h => spark(h) },
  ];
  // tax share: the levy over cost report revenue, so both sources
  function taxShareSrc(h) {
    const a = levySrc(h, latest(h)), b = cmsSrc(h, latest(h), "rev");
    if (!a || !b) return null;
    return { title: "Property tax levy ÷ cost report revenue", lines: [...a.lines.slice(0, 3), ...b.lines.slice(0, 2)], links: [a.links[0], ...b.links] };
  }
  let sortK = "rev", sortDir = -1;
  function spark(h) {
    const vals = YEARS.map(fy => { const y = yearOf(h, fy); return y && !partial(y) ? y.rev : null; }), w = 96, ht = 24;
    const xs = vals.map((v, i) => 2 + i * (w - 4) / (YEARS.length - 1));
    const nn = vals.filter(v => v != null), mn = Math.min(...nn), mx = Math.max(...nn);
    const yv = v => ht - 3 - (mx === mn ? 0.5 : (v - mn) / (mx - mn)) * (ht - 6);
    let d = "", pen = false;
    vals.forEach((v, i) => { if (v == null) { pen = false; return; } d += (pen ? "L" : "M") + xs[i].toFixed(1) + " " + yv(v).toFixed(1); pen = true; });
    const a = h.years[0], b = latest(h), g = a.rev ? b.rev / a.rev - 1 : null;
    return `<span style="display:inline-flex;align-items:center;gap:8px"><svg class="bb-spark" viewBox="0 0 ${w} ${ht}" preserveAspectRatio="none" style="--bb-spark-w:${w}px;height:${ht}px;color:var(--c-1)" aria-hidden="true"><path d="${d}"/></svg><span style="min-width:52px">${g == null ? "–" : (g >= 0 ? "+" : "") + pct(g)}</span></span>`;
  }
  function table() {
    const q = document.getElementById("q").value.trim().toLowerCase();
    const onlyNow = document.getElementById("onlyNow").checked;
    let rows = H.filter(h => (!onlyNow || yearOf(h, D.last)) && (!q || (h.name + " " + h.cmsName + " " + h.city + " " + (h.county || "")).toLowerCase().includes(q)));
    const col = COLS.find(c => c.k === sortK);
    rows.sort((a, b) => { const x = col.s(a), y = col.s(b); return (x < y ? -1 : x > y ? 1 : 0) * sortDir; });
    const th = COLS.map(c => `<th scope="col" class="${c.n ? "bb-num" : ""}" aria-sort="${c.k === sortK ? (sortDir > 0 ? "ascending" : "descending") : "none"}"><button type="button" class="bb-sort" data-k="${c.k}">${c.l}<span class="bb-sort__icon" aria-hidden="true"></span></button></th>`).join("");
    const tb = rows.map(h => {
      const y = latest(h);
      const sub = [h.city, h.county ? h.county + " County" : "", y.fy !== D.last ? "last filed FY" + y.fy : "", nursingFlag(h) ? "nursing home programs" : ""].filter(Boolean).join(" · ");
      return `<tr data-id="${h.id}" tabindex="0"><td><b>${esc(h.name)}</b><span class="bb-subline">${esc(sub)}</span></td>${COLS.slice(1).map(c => td(c.f(h), c.src && c.src(h))).join("")}</tr>`;
    }).join("");
    const t = document.getElementById("allTable");
    t.innerHTML = `<thead><tr>${th}</tr></thead><tbody>${tb}</tbody>`;
    t.querySelectorAll("th button").forEach(b => b.addEventListener("click", () => {
      if (sortK === b.dataset.k) sortDir = -sortDir; else { sortK = b.dataset.k; sortDir = b.dataset.k === "name" ? 1 : -1; }
      table();
    }));
    t.querySelectorAll("tbody tr").forEach(tr => {
      tr.addEventListener("click", () => openDetail(tr.dataset.id, true));
      tr.addEventListener("keydown", e => { if (e.key === "Enter") openDetail(tr.dataset.id, true); });
    });
    document.getElementById("allNote").textContent = rows.length + " hospitals shown. Hover a number to see the cost report row or levy spreadsheet cell it comes from; click it for the links. Property tax is the district's levy for the tax year due during that fiscal year. A dash means no hospital district levies a tax for it: county- and city-owned hospitals are funded from the county or city budget instead.";
  }
  document.getElementById("q").addEventListener("input", table);
  document.getElementById("onlyNow").addEventListener("change", table);

  // ---------- county map ----------
  const MAPM = {
    margin: { label: "Margin", kind: "div", bins: [-0.10, -0.03, -0.01, 0.01, 0.03, 0.10], fmt: v => pct(v),
      val: g => g.rev ? g.net / g.rev : null, low: true, note: "Margin is net income divided by total revenue (patient revenue plus other income) on the Medicare cost report." },
    net: { label: "Net income", kind: "div", bins: [-25e6, -5e6, -0.5e6, 0.5e6, 5e6, 25e6], fmt: v => money(v), val: g => g.net, low: true },
    rev: { label: "Total revenue", kind: "seq", bins: [10e6, 30e6, 100e6, 300e6, 1e9], fmt: v => money(v), val: g => g.rev },
    tax: { label: "Property tax levy", kind: "seq", bins: [1e6, 3e6, 10e6, 30e6, 100e6], fmt: v => money(v), val: g => g.taxN ? g.tax : null,
      note: "The levy of each hospital district matched to a hospital here. Counties whose district runs no hospital of its own (Travis, Nueces, Montgomery and others) are in the districts chart below, not on this map." },
    taxShare: { label: "Tax share of revenue", kind: "seq", bins: [0.05, 0.10, 0.20, 0.30, 0.40], fmt: v => pct(v), val: g => g.taxN && g.rev ? g.tax / g.rev : null },
    uncomp: { label: "Uncompensated care", kind: "seq", bins: [1e6, 3e6, 10e6, 30e6, 100e6], fmt: v => money(v), val: g => g.uncompN ? g.uncomp : null },
    uncompShare: { label: "Uncompensated care share of expenses", kind: "seq", bins: [0.02, 0.05, 0.10, 0.15, 0.20], fmt: v => pct(v), val: g => g.uncompN && g.exp ? g.uncomp / g.exp : null },
  };
  const mapMetric = document.getElementById("mapMetric"), mapYear = document.getElementById("mapYear");
  const countyName = f => BM.counties[f].name + " County";
  let mapSel = null, mapState = null;
  mapYear.innerHTML = YEARS.slice().reverse().map(y => `<option value="${y}">FY${y}</option>`).join("");
  function countyGroups(fy) {
    const G = {};
    H.forEach(h => {
      const y = yearOf(h, fy);
      if (!y || !h.fips) return;
      const g = G[h.fips] || (G[h.fips] = { hosp: [], rev: 0, exp: 0, net: 0, tax: 0, taxN: 0, uncomp: 0, uncompN: 0, partial: false });
      g.hosp.push({ h, y }); g.rev += y.rev || 0; g.exp += y.exp || 0; g.net += y.net || 0;
      if (y.tax != null) { g.tax += y.tax; g.taxN++; }
      if (y.uncomp != null) { g.uncomp += y.uncomp; g.uncompN++; }
      if (partial(y)) g.partial = true;
    });
    Object.values(G).forEach(g => g.hosp.sort((a, b) => (b.y.rev || 0) - (a.y.rev || 0)));
    return G;
  }
  // Diverging measures run paintbrush (losses) through gray to bluebonnet (gains); the rest are sequential.
  Object.values(MAPM).forEach(m => { m.ramp = bins([], { breaks: m.bins, scheme: m.kind === "div" ? "diverging" : "sequential" }); });
  const pickCounty = f => { mapSel = f && mapSel !== f && mapState.G[f] ? f : null; drawMap(); };
  const map = basemap(document.getElementById("txmap"), BM, {
    labelledby: "mapTitle", tip: f => countyTip(f), onPick: pickCounty, cities: { label: 1, dots: 2 },
  });
  const panel = mapPanel(document.getElementById("mapSide"), { onClose: () => { mapSel = null; drawMap(); } });
  function drawMap() {
    const m = MAPM[mapMetric.value], fy = +mapYear.value, G = countyGroups(fy);
    mapState = { m, fy, G };
    if (mapSel && !G[mapSel]) mapSel = null;
    map.fill(f => { const g = G[f], v = g ? m.val(g) : null; return v == null ? null : m.ramp.color(v); });
    map.select(mapSel);
    rampLegend(document.getElementById("mapLegend"), { title: `${m.label}, FY${fy}`, bins: m.ramp, format: m.fmt,
      noData: "No public hospital" + (m.val === MAPM.tax.val ? " or levy" : "") });
    mapSide();
    const n = Object.values(G).filter(g => m.val(g) != null).length;
    document.getElementById("mapTitle").textContent = `Texas counties shaded by ${m.label.toLowerCase()}, FY${fy}. ${n} counties have data.`;
    document.getElementById("mapNote").textContent = (m.note ? m.note + " " : "") + `FY${fy}: ${n} counties with a public hospital reporting. ` +
      "Margins at small hospitals that run nursing homes through Medicaid programs, and at hospitals with short reporting years, can swing widely.";
  }
  function countyTip(f) {
    const { m, fy, G } = mapState, g = G[f], title = `<p class="bb-tip__title">${esc(countyName(f))}</p>`;
    if (!g) return title + `<p>No public hospital filing in FY${fy}</p>`;
    const v = m.val(g);
    return title + `<p>${m.label}: ${v == null ? "–" : m.fmt(v)}</p>` + g.hosp.map(({ h, y }) => `<p>${esc(h.name)}: ${money(y.rev)} revenue, ${pct(margin(y))} margin</p>`).join("");
  }
  function mapSide() {
    const { m, fy, G } = mapState;
    const hospRow = (h, right) => `<div data-open="${h.id}" tabindex="0" role="button"><dt>${esc(h.name)}</dt><dd>${right}</dd></div>`;
    let html;
    if (mapSel) {
      const g = G[mapSel], v = m.val(g);
      html = `<h3 class="bb-mapgrid__title">${esc(countyName(mapSel))}</h3>` +
        `<p class="bb-chart__note">FY${fy} · ${m.label}: ${v == null ? "–" : m.fmt(v)} · revenue ${money(g.rev)} · net ${money(g.net)}</p>` +
        `<p class="bb-kv__title">Margin · select a hospital to open it below</p><dl class="bb-kv bb-kv--ruled bb-kv--interactive">` +
        g.hosp.map(({ h, y }) => hospRow(h, `<span class="${y.net < 0 ? "bb-neg" : ""}">${pct(margin(y))}</span>`)).join("") + "</dl>" +
        `<button class="bb-btn bb-btn--quiet bb-btn--sm" data-clear="1">Back to the county ranking</button>`;
    } else {
      const rows = Object.entries(G).map(([f, g]) => [f, g, m.val(g)]).filter(r => r[2] != null).sort((a, b) => m.low ? a[2] - b[2] : b[2] - a[2]).slice(0, 10);
      html = `<h3 class="bb-mapgrid__title">${(m.low ? "Lowest " : "Highest ") + esc(m.label.toLowerCase())}</h3>` +
        `<p class="bb-chart__note">FY${fy}, by county. Select a county on the map for its hospitals.</p><dl class="bb-kv bb-kv--ruled bb-kv--interactive">` +
        rows.map(([f, g, v]) => `<div data-county="${f}" tabindex="0" role="button"><dt>${esc(countyName(f))}<span class="bb-subline">${esc(g.hosp[0].h.name)}${g.hosp.length > 1 ? " and " + (g.hosp.length - 1) + " more" : ""}</span></dt><dd class="${m.kind === "div" && v < 0 ? "bb-neg" : ""}">${m.fmt(v)}</dd></div>`).join("") + "</dl>";
    }
    if (mapSel) panel.open(html); else panel.show(html);
    const L = document.getElementById("mapSide");
    // Rows are role=button: Enter and Space act like a click.
    const act = (el, fn) => { el.addEventListener("click", fn); el.addEventListener("keydown", e => { if (el.tagName !== "BUTTON" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); fn(); } }); };
    L.querySelectorAll("[data-open]").forEach(b => act(b, () => { panel.show(); openDetail(b.dataset.open, true); }));
    L.querySelectorAll("[data-clear]").forEach(b => act(b, () => pickCounty(null)));
    L.querySelectorAll("[data-county]").forEach(b => act(b, () => pickCounty(b.dataset.county)));
  }
  mapMetric.addEventListener("change", drawMap);
  mapYear.addEventListener("change", drawMap);

  // ---------- hospital districts by levy ----------
  const TY = String(D.last - 1), TY0 = String(D.first - 1);
  function drawDistricts() {
    const top = D.districts.filter(d => d.levy[TY]).sort((a, b) => b.levy[TY] - a.levy[TY]).slice(0, 15);
    const short = n => n.replace(/ Hospital District$| HD$/, "").replace("R. E. Thomason General", "El Paso County (Thomason)").replace("University Health System", "Bexar County (University Health)").replace("Travis County Healthcare District", "Travis County (Central Health)");
    const rows = top.map(d => ({ d, name: short(d.name), v: d.levy[TY] }));
    mount("cDist", defineChart({
      marks: [barX(rows, { x: "v", y: "name", fill: r => r.d.hospital ? COL.c1 : COL.n, radius: { end: 3 } })],
      scales: {
        x: { scale: scaleLinear, nice: true, grid: true, axis: { ticks: { format: tick, count: 5 } } },
        y: { scale: () => scaleBand().domain(rows.map(r => r.name)).padding(0.25) },
      },
      focus: "nearest-y",
      theme: chartTheme,
      tooltip: {
        use: tooltip,
        content: points => {
          const { d } = points[0].datum, r = d.rate[TY], old = d.levy[TY0];
          return { title: d.name, rows: [
            row("Tax year " + TY + " levy", d.levy[TY], d.hospital ? COL.c1 : COL.n),
            ...(r ? [{ label: "Rate", value: (r * 100).toFixed(2) + "¢ per $100" }] : []),
            ...(old ? [{ label: "Tax year " + TY0, value: money(old) }] : []),
            note(d.hospital ? "Runs a hospital in this list" : "Runs no hospital of its own"),
          ] };
        },
      },
    }));
    const all = D.districts.reduce((t, d) => t + (d.levy[TY] || 0), 0);
    const noHosp = D.districts.filter(d => !d.hospital && d.levy[TY]);
    const nh = noHosp.reduce((t, d) => t + d.levy[TY], 0);
    document.getElementById("distNote").textContent = D.districts.filter(d => d.levy[TY]).length + " hospital districts levied " + money(all, 2) +
      " in tax year " + TY + ". " + noHosp.length + " of them, levying " + money(nh) + ", don't show up as a hospital owner in the cost reports. Some fund care at private or nonprofit hospitals, like Central Health in Travis County and Nueces County's district. Others own a hospital that a private operator runs or that files its cost report under another owner type.";
  }

  // ---------- go ----------
  tiles();
  grid6();
  fillPicker();
  const m = location.hash.match(/h=(\d+)/);
  if (m && byId[m[1]]) current = m[1];
  pick.value = current;
  drawGrid6();
  drawMap();
  auditSummary();
  drawDistricts();
  renderDetail();
  table();
  document.getElementById("tyLabel").textContent = TY;
  document.getElementById("exList").textContent = "Also left out: " + Object.values(D.excluded).join("; ") + ".";
})();

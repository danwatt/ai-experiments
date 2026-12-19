// Bluebonnet report helpers. Plain ES module, no dependencies, no chart library.
//
//   import { fmt, sparkline, bars, dataTable, downloadCSV, urlState, segmented, yearRange,
//            copyLink, footnotes, printReady, floatingTip, combobox, chartNotes, clickableRows, sourceCells,
//            themeToggle, onThemeChange } from "./bluebonnet-report.js";
//
// Formatting, sparklines, HTML bar lists, data tables, CSV downloads, URL state for shareable views,
// wiring for the segmented control and year range, footnote numbering, print preparation and a
// floating tip for hand-drawn charts and a combobox (search field with suggestions).
// Everything here works on GitHub Pages with no build step.

const MINUS = "−";
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const signed = (s, v, plus = true) => (v < 0 ? MINUS + s.replace(/^-/, "") : v > 0 && plus ? "+" + s : s);
const dash = "–";

function fixed(v, digits) {
  return Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
/** Three significant figures in compact form: 18.0B, 3.76B, 116M, 12.5K. */
function compact(v, { digits } = {}) {
  const a = Math.abs(v);
  const [div, suffix] = a >= 1e12 ? [1e12, "T"] : a >= 1e9 ? [1e9, "B"] : a >= 1e6 ? [1e6, "M"] : a >= 1e4 ? [1e3, "K"] : [1, ""];
  const n = a / div;
  const d = digits ?? (suffix === "" ? 0 : n >= 100 ? 0 : n >= 10 ? 1 : 2);
  return fixed(n, d) + suffix;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function toDate(d) {
  if (d instanceof Date) return d;
  if (typeof d === "string" && /^\d{4}-\d{2}(-\d{2})?$/.test(d)) { const [y, m, day] = d.split("-").map(Number); return new Date(y, m - 1, day || 1); }
  return new Date(d);
}

/**
 * Number formats for reports. Negative numbers use a true minus sign (−), changes carry a + sign,
 * missing values print as an en dash. Every function takes a number and returns a string.
 */
export const fmt = Object.freeze({
  /** 1,234 or 1,234.5 with `digits` decimals. */
  num(v, { digits = 0 } = {}) { return isNum(v) ? signed(fixed(v, digits), v, false) : dash; },
  /** 18.0B, 3.76B, 116M, 12.5K: three significant figures. */
  compact(v, opts) { return isNum(v) ? signed(compact(v, opts), v, false) : dash; },
  /** $18.0B, or $1,234 with { compact: false }. */
  money(v, { compact: c = true, digits } = {}) {
    if (!isNum(v)) return dash;
    const body = c ? compact(v, { digits }) : fixed(v, digits ?? 0);
    return (v < 0 ? MINUS : "") + "$" + body;
  },
  /** Axis ticks: the shortest compact form, trailing zeros dropped: $1.2B, $500M, 40K, 0. { unit: "$" } for money. */
  tick(v, { unit = "" } = {}) {
    if (!isNum(v)) return dash;
    const body = compact(v).replace(/(\.\d*?)0+([KMBT]?)$/, "$1$2").replace(/\.([KMBT]?)$/, "$1");
    return (v < 0 ? MINUS : "") + (unit === "$" ? "$" : "") + body;
  },
  /** A ratio as a percent: 0.208 → 20.8%. Pass { from: "percent" } when the value is already 20.8. */
  pct(v, { digits = 1, from = "ratio" } = {}) { return isNum(v) ? signed(fixed(from === "ratio" ? v * 100 : v, digits), v, false) + "%" : dash; },
  /** A signed change: +8, −1.2%, +$4.1M. unit is "", "%" (ratio in), "pp" (points in) or "$". */
  change(v, { digits = 1, unit = "" } = {}) {
    if (!isNum(v)) return dash;
    if (v === 0) return "No change";
    if (unit === "%") return signed(fixed(v * 100, digits), v) + "%";
    if (unit === "pp") return signed(fixed(v, digits), v) + " pp";
    if (unit === "$") return (v < 0 ? MINUS : "+") + "$" + compact(v);
    return signed(fixed(v, digits), v);
  },
  /** Percentage points: +1.4 pp. */
  pp(v, { digits = 1 } = {}) { return fmt.change(v, { digits, unit: "pp" }); },
  /** A value with its unit: 38.2 mi. */
  unit(v, unit, { digits = 1 } = {}) { return isNum(v) ? signed(fixed(v, digits), v, false) + " " + unit : dash; },
  /** A range with an en dash: 12–18%, $3.1B–$3.8B. Pass the formatter for both ends. */
  range(a, b, f = (x) => fmt.num(x)) { return f(a) + dash + f(b); },
  /** Mar 30, 2026 */
  date(d) { const x = toDate(d); return `${MONTHS[x.getMonth()]} ${x.getDate()}, ${x.getFullYear()}`; },
  /** Mar 2026 */
  month(d) { const x = toDate(d); return `${MONTHS[x.getMonth()]} ${x.getFullYear()}`; },
  /** FY2024 */
  fy(year) { return "FY" + year; },
  /** Ordinals for ranks: 1st, 2nd, 23rd. */
  ordinal(n) { const s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); },
});

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * The numbered list under a chart that explains its noteBadges() (bluebonnet-marks.js): number,
 * bold date and title, a sentence, a source link. Hidden when empty. el is an <ol>.
 *   chartNotes(el, [{ n: 1, when: "Feb 2021", title: "Winter Storm Uri", text: "...", source: "FERC report", href: "..." }])
 */
export function chartNotes(el, notes, { label = "Notes on the chart" } = {}) {
  el.classList.add("bb-chartnotes");
  el.setAttribute("aria-label", label);
  el.hidden = !notes.length;
  el.innerHTML = notes.map((d) => '<li><span class="bb-chartnotes__n" aria-hidden="true">' + esc(d.n) + "</span><div>" +
    "<strong>" + (d.when ? esc(d.when) + ": " : "") + esc(d.title) + ".</strong> " + esc(d.text ?? "") +
    (d.href ? ' <a href="' + esc(d.href) + '" rel="noopener">' + esc(d.source || d.href) + "</a>" : "") + "</div></li>").join("");
  return el;
}

/**
 * A sparkline as an SVG string: <span>…${sparkline(values)}</span>. Colored with currentColor,
 * so set `color` on a parent (chart-1, or chart-focus for the story series).
 * Options: label (aria-label, required for meaning), min, max, dot (end dot, default true),
 * band: [lo, hi] shades a normal range, width/height in viewBox units.
 */
export function sparkline(values, { label = "", min, max, dot = true, band, width = 100, height = 24 } = {}) {
  const pts = values.map((v, i) => [i, v]).filter(([, v]) => isNum(v));
  if (pts.length < 2) return "";
  const lo = min ?? Math.min(...pts.map((p) => p[1]), ...(band || [])), hi = max ?? Math.max(...pts.map((p) => p[1]), ...(band || []));
  const pad = 2, x = (i) => pad + (i / (values.length - 1)) * (width - pad * 2);
  const y = (v) => (hi === lo ? height / 2 : pad + (1 - (v - lo) / (hi - lo)) * (height - pad * 2));
  const d = pts.map(([i, v], k) => `${k ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const last = pts[pts.length - 1];
  const bandRect = band ? `<rect class="bb-spark__band" x="0" width="${width}" y="${y(band[1]).toFixed(1)}" height="${Math.max(0, y(band[0]) - y(band[1])).toFixed(1)}"/>` : "";
  const end = dot ? `<circle cx="${x(last[0]).toFixed(1)}" cy="${y(last[1]).toFixed(1)}" r="2.5" vector-effect="non-scaling-stroke"/>` : "";
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : `aria-hidden="true"`;
  return `<svg class="bb-spark" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" ${a11y}>${bandRect}<path d="${d}"/>${end}</svg>`;
}

/**
 * Labeled horizontal bars in plain HTML (.bb-bars). rows are objects; label and value are keys or functions.
 * focus: a label (or array, or predicate) drawn in the story color with everything else in context gray.
 * est: predicate for estimated rows (hatched). max: shared maximum for small multiples.
 */
export function bars(el, rows, { label = "label", value = "value", format = (v) => fmt.num(v), focus, est, max, ariaLabel } = {}) {
  const get = (k) => (typeof k === "function" ? k : (r) => r[k]);
  const L = get(label), V = get(value);
  const top = max ?? Math.max(...rows.map(V).filter(isNum));
  const isFocus = typeof focus === "function" ? focus : (r) => [].concat(focus ?? []).includes(L(r));
  el.classList.add("bb-bars");
  el.classList.toggle("bb-bars--focus", focus != null);
  if (ariaLabel) el.setAttribute("aria-label", ariaLabel);
  el.innerHTML = rows.map((r) => {
    const v = V(r), cls = [focus != null && isFocus(r) ? "is-focus" : "", est && est(r) ? "is-est" : ""].filter(Boolean).join(" ");
    return `<li${cls ? ` class="${cls}"` : ""} style="--v:${isNum(v) && top ? Math.max(0, v / top) : 0}"><span class="bb-bars__label">${esc(L(r))}</span><span class="bb-bars__bar" aria-hidden="true"></span><span class="bb-bars__value">${esc(format(v, r))}</span></li>`;
  }).join("");
  return el;
}

/**
 * The data behind a chart as a folded table: returns HTML for <details class="bb-chart__table">.
 * cols: [{ key, label, numeric, format }]. Put it at the end of the .bb-chart figure.
 */
export function dataTable(rows, cols, { caption = "", summary = "Show data table" } = {}) {
  const head = cols.map((c) => `<th scope="col"${c.numeric ? ' class="bb-num"' : ""}>${esc(c.label ?? c.key)}</th>`).join("");
  const body = rows.map((r) => "<tr>" + cols.map((c) => {
    const v = typeof c.key === "function" ? c.key(r) : r[c.key];
    return `<td${c.numeric ? ' class="bb-num"' : ""}>${esc(c.format ? c.format(v, r) : v)}</td>`;
  }).join("") + "</tr>").join("");
  return `<details class="bb-chart__table"><summary>${esc(summary)}</summary><div class="bb-table-wrap"><table class="bb-table bb-table--compact">${caption ? `<caption>${esc(caption)}</caption>` : ""}<thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></details>`;
}

/** CSV text from rows. cols as in dataTable; without cols, every key of the first row. Raw values, not formatted. */
export function toCSV(rows, cols) {
  const list = cols ?? Object.keys(rows[0] ?? {}).map((key) => ({ key }));
  const cell = (v) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [list.map((c) => cell(c.label ?? c.key)).join(","), ...rows.map((r) => list.map((c) => cell(typeof c.key === "function" ? c.key(r) : r[c.key])).join(","))].join("\n") + "\n";
}

/** Download rows as a CSV file. */
export function downloadCSV(rows, filename = "data.csv", cols) {
  const url = URL.createObjectURL(new Blob([toCSV(rows, cols)], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * The current view in the URL, so a link reopens the same filters.
 *   const view = urlState({ year: 2024, county: "Llano", show: ["peak"] });
 *   view.get().year; view.set({ year: 2025 }); view.subscribe((s) => render(s));
 * Types follow the defaults: numbers, booleans, strings, arrays (comma-separated).
 * Values equal to their default are left out of the URL.
 */
export function urlState(defaults, { push = false } = {}) {
  const subs = new Set();
  const parse = () => {
    const q = new URLSearchParams(location.search), out = {};
    for (const [k, d] of Object.entries(defaults)) {
      if (!q.has(k)) { out[k] = d; continue; }
      const raw = q.get(k);
      out[k] = Array.isArray(d) ? (raw ? raw.split(",") : []) : typeof d === "number" ? (Number.isFinite(+raw) ? +raw : d) : typeof d === "boolean" ? raw === "1" || raw === "true" : raw;
    }
    return out;
  };
  let state = parse();
  const write = () => {
    const q = new URLSearchParams(location.search);
    for (const [k, d] of Object.entries(defaults)) {
      const v = state[k], same = Array.isArray(d) ? String(v) === String(d) : v === d;
      if (same) q.delete(k); else q.set(k, Array.isArray(v) ? v.join(",") : typeof v === "boolean" ? (v ? "1" : "0") : String(v));
    }
    const s = q.toString(), url = location.pathname + (s ? "?" + s : "") + location.hash;
    history[push ? "pushState" : "replaceState"](null, "", url);
  };
  addEventListener("popstate", () => { state = parse(); subs.forEach((f) => f(state)); });
  return {
    get: () => ({ ...state }),
    set(patch) { state = { ...state, ...patch }; write(); subs.forEach((f) => f(state)); },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
  };
}

/** Wire a "Copy link" button: copies the current URL (with its view state) and confirms in the label. */
export function copyLink(button, { url = () => location.href, done = "Link copied" } = {}) {
  const label = button.textContent;
  const live = document.createElement("span"); live.className = "bb-sr-only"; live.setAttribute("role", "status"); button.after(live);
  button.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(url()); } catch {
      const t = Object.assign(document.createElement("textarea"), { value: url() }); t.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch {} t.remove();
    }
    button.textContent = done; live.textContent = done;
    setTimeout(() => { button.textContent = label; live.textContent = ""; }, 1500);
  });
}

/**
 * Wire a .bb-seg of buttons: one pressed at a time, arrow keys move between them.
 * Returns { value, set(value) }. Each button needs data-value.
 */
/**
 * Call fn whenever the page's colors change: the OS light/dark setting, or data-theme (or a class) on <html>,
 * which is what themeToggle() and anything else sets. For charts, canvases and 3D scenes that read colors once
 * and need repainting. Returns a function that stops listening.
 *   onThemeChange(() => { readColors(); draw(); });
 */
export function onThemeChange(fn) {
  const mq = matchMedia("(prefers-color-scheme: dark)");
  let last = document.documentElement.getAttribute("data-theme") + mq.matches;
  const check = () => {
    const now = document.documentElement.getAttribute("data-theme") + mq.matches;
    if (now !== last) { last = now; fn(); }
  };
  mq.addEventListener("change", check);
  const mo = new MutationObserver(check);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
  return () => { mq.removeEventListener("change", check); mo.disconnect(); };
}

/**
 * Auto / Light / Dark switch: renders a .bb-seg into el, sets data-theme on <html> (removed for Auto), remembers the
 * choice in localStorage under key, and calls onChange(theme) after a pick and when the system theme flips while on
 * Auto, so canvas or SVG drawn with resolved colors can redraw. Call it early, before drawing, to avoid a flash.
 *   themeToggle(document.getElementById("theme"), { key: "tx-isd-theme", onChange: renderAll });
 */
export function themeToggle(el, { key = "bb-theme", onChange, fallback = el.dataset.bbThemeDefault || "auto" } = {}) {
  const root = document.documentElement;
  let saved = fallback; // before the reader picks: data-bb-theme-default on el, or Auto
  try { saved = localStorage.getItem(key) || fallback; } catch (_) { /* storage blocked */ }
  if (!["auto", "light", "dark"].includes(saved)) saved = "auto";
  const apply = (v) => (v === "auto" ? root.removeAttribute("data-theme") : root.setAttribute("data-theme", v));
  el.classList.add("bb-seg");
  if (!el.getAttribute("aria-label")) el.setAttribute("aria-label", "Color theme");
  el.innerHTML = [["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]].map(([v, l]) => `<button type="button" data-value="${v}">${l}</button>`).join("");
  apply(saved);
  const seg = segmented(el, {
    value: saved,
    onChange: (v) => { apply(v); try { localStorage.setItem(key, v); } catch (_) { /* storage blocked */ } onChange?.(v); },
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (seg.value === "auto") onChange?.("auto"); });
  return seg;
}

export function segmented(root, { onChange, value } = {}) {
  const btns = [...root.querySelectorAll("button[data-value]")];
  if (!root.getAttribute("role")) root.setAttribute("role", "group");
  const api = {
    value: value ?? (btns.find((b) => b.getAttribute("aria-pressed") === "true") || btns[0])?.dataset.value,
    set(v, fire = false) {
      api.value = v;
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === v)));
      if (fire && onChange) onChange(v);
    },
  };
  btns.forEach((b, i) => {
    b.type = "button";
    b.addEventListener("click", () => api.set(b.dataset.value, true));
    b.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault(); const n = btns[(i + d + btns.length) % btns.length]; n.focus(); api.set(n.dataset.value, true);
    });
  });
  api.set(api.value);
  return api;
}

/**
 * A from–to year range on one track. Builds the markup inside root (a .bb-range).
 *   yearRange(el, { min: 2000, max: 2025, from: 2010, to: 2025, label: "Years", onChange: ([a, b]) => … })
 * play: true adds a play button that slides the range a step at a time to max, keeping its width (a single
 * year when from equals to), every interval ms. From the end it starts over at min. Moving either thumb, or
 * pressing the button again, stops it. The returned api also has play(), stop() and playing.
 */
export function yearRange(root, { min, max, from = min, to = max, step = 1, label = "Years", onChange, play = false, interval = 700 } = {}) {
  root.classList.add("bb-range");
  root.classList.toggle("bb-range--play", !!play);
  root.innerHTML = `<output class="bb-range__out" aria-live="polite"></output><div class="bb-range__track"><span class="bb-range__fill"></span>
    <input class="bb-slider" type="range" min="${min}" max="${max}" step="${step}" value="${from}" aria-label="${esc(label)}, from">
    <input class="bb-slider" type="range" min="${min}" max="${max}" step="${step}" value="${to}" aria-label="${esc(label)}, to"></div>` +
    (play ? `<button type="button" class="bb-btn bb-btn--sm bb-range__play" aria-label="Play through the years"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="bb-range__icon-play" d="M4 2.5v11l9-5.5z"/><path class="bb-range__icon-pause" d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg></button>` : "");
  const [a, b] = root.querySelectorAll("input"), out = root.querySelector("output"), track = root.querySelector(".bb-range__track");
  const btn = root.querySelector(".bb-range__play");
  const sync = (moved) => {
    if (+a.value > +b.value) { if (moved === a) b.value = a.value; else a.value = b.value; }
    const span = max - min || 1;
    track.style.setProperty("--from", (a.value - min) / span);
    track.style.setProperty("--to", (b.value - min) / span);
    out.textContent = a.value === b.value ? a.value : a.value + dash + b.value;
  };
  let timer = null;
  const emit = () => onChange?.([+a.value, +b.value]);
  const stop = () => {
    if (!timer) return;
    clearInterval(timer); timer = null;
    root.classList.remove("is-playing"); out.setAttribute("aria-live", "polite");
    btn?.setAttribute("aria-label", "Play through the years");
  };
  const tick = () => {
    if (+b.value + step > max) return stop();
    a.value = +a.value + step; b.value = +b.value + step; sync(); emit();
    if (+b.value + step > max) stop();
  };
  const start = () => {
    if (timer || max - min < step) return;
    if (+b.value + step > max) { const w = +b.value - +a.value; a.value = min; b.value = min + w; sync(); emit(); }
    root.classList.add("is-playing"); out.setAttribute("aria-live", "off");  // don't read out every step
    btn?.setAttribute("aria-label", "Pause");
    timer = setInterval(tick, interval);
  };
  const fire = (e) => { stop(); sync(e.target); emit(); };
  a.addEventListener("input", fire); b.addEventListener("input", fire);
  btn?.addEventListener("click", () => (timer ? stop() : start()));
  sync();
  return {
    get: () => [+a.value, +b.value], set([x, y]) { a.value = x; b.value = y; sync(); },
    play: start, stop, get playing() { return !!timer; },
  };
}

/**
 * Number footnote markers by the source they point to. Markup:
 *   <sup class="bb-fn"><a href="#src-bls"></a></sup> … <ol class="bb-sources"><li id="src-bls">…</li></ol>
 * Each marker gets the number of its source in the list and an id; each source gets a back link
 * to its first marker.
 */
export function footnotes(root = document) {
  const seen = new Map();
  root.querySelectorAll(".bb-fn a[href^='#']").forEach((a, i) => {
    const target = root.querySelector(a.getAttribute("href"));
    if (!target || !target.parentElement) return;
    const n = [...target.parentElement.children].indexOf(target) + 1;
    a.textContent = n; a.id ||= `ref-${i + 1}`;
    a.setAttribute("aria-label", `Source ${n}`);
    if (!seen.has(target)) seen.set(target, a.id);
  });
  seen.forEach((refId, li) => {
    if (li.querySelector(".bb-sources__back")) return;
    li.insertAdjacentHTML("beforeend", ` <a class="bb-sources__back" href="#${refId}" aria-label="Back to text">↩</a>`);
  });
}

/** Open every <details> before printing (methods, data tables) and close them again after. */
export function printReady(root = document) {
  let opened = [];
  addEventListener("beforeprint", () => {
    opened = [...root.querySelectorAll("details:not([open])")];
    opened.forEach((d) => (d.open = true));
  });
  addEventListener("afterprint", () => { opened.forEach((d) => (d.open = false)); opened = []; });
}

/**
 * A floating tip for hand-drawn SVG charts, styled by .bb-tip. Returns { show(html, x, y), showFor(el, html), hide() }.
 * x/y are viewport coordinates (event.clientX/Y); the tip flips to stay on screen. showFor() places it under a
 * focused element, for keyboard users.
 */
export function floatingTip({ offset = 14, margin = 8 } = {}) {
  const el = document.createElement("div");
  el.className = "bb-tip"; el.hidden = true; el.setAttribute("role", "status");
  document.body.append(el);
  // yAbove: where to flip to when there's no room below (showFor passes the element's top, so the tip doesn't cover it)
  const show = (html, x, y, yAbove = y) => {
    el.innerHTML = html; el.hidden = false;
    el.style.left = el.style.top = "0px"; // measure at full width, not squeezed against the edge where it last was
    const r = el.getBoundingClientRect();
    let left = x + offset, top = y + offset;
    if (left + r.width > innerWidth - margin) left = x - r.width - offset;
    if (top + r.height > innerHeight - margin) top = yAbove - r.height - offset;
    el.style.left = `${Math.max(margin, left)}px`; el.style.top = `${Math.max(margin, top)}px`;
  };
  const showFor = (target, html) => { const b = target.getBoundingClientRect(); show(html, b.left + b.width / 2, b.bottom, b.top); };
  // follow the pointer without re-rendering what's in the tip
  const move = (x, y, yAbove = y) => { if (!el.hidden) show(el.innerHTML, x, y, yAbove); };
  const hide = () => { el.hidden = true; };
  addEventListener("scroll", hide, { passive: true });
  return { el, show, showFor, move, hide };
}

/**
 * Numbers that open their source. Every element matching selector (default [data-src]) under root, now and
 * whenever the page renders more, gets .bb-src and a tab stop. Hover or focus shows a preview in a floating tip;
 * click or Enter opens a dialog with the links. lookup(el) returns the source for an element, or null:
 *   { title: "Audited financial statements", lines: ["Parkland Health.", "PDF page 41, line “Property tax”."],
 *     links: [{ href: "https://…", label: "Audited statements FY2024, page 41" }] }
 *   sourceCells((el) => SOURCES[el.dataset.src]);
 * Clicks are caught before the page's own handlers, so a sourced cell in a .bb-table--rows row opens its source
 * rather than the row. Returns { open(el), hide() }.
 */
export function sourceCells(lookup, { root = document, selector = "[data-src]", note = "Click the number (or press Enter) for the source links.", closeLabel = "Close" } = {}) {
  const tip = floatingTip();
  const tipId = `bb-src-tip-${Math.random().toString(36).slice(2, 8)}`;
  tip.el.id = tipId; tip.el.setAttribute("role", "tooltip");
  const dlg = document.createElement("dialog");
  dlg.className = "bb-dialog bb-src-dialog";
  dlg.setAttribute("aria-labelledby", tipId + "-title");
  dlg.innerHTML = `<div class="bb-dialog__head"><h2 class="bb-dialog__title" id="${tipId}-title"></h2></div><div class="bb-dialog__body"></div>` +
    `<form method="dialog" class="bb-dialog__foot"><button class="bb-btn bb-btn--secondary">${esc(closeLabel)}</button></form>`;
  document.body.append(dlg);
  const mark = () => root.querySelectorAll(selector).forEach((el) => {
    if (!el.classList.contains("bb-src")) el.classList.add("bb-src");
    if (!el.hasAttribute("tabindex")) el.tabIndex = 0;
  });
  mark();
  new MutationObserver(mark).observe(root === document ? document.documentElement : root, { childList: true, subtree: true });
  const find = (t) => t?.closest?.(selector);
  let popFor = null, skipFocus = false;
  const show = (el) => {
    const s = lookup(el);
    if (!s) return;
    popFor = el;
    tip.showFor(el, `<p class="bb-tip__title">${esc(s.title)}</p>${(s.lines || []).map((l) => `<p class="bb-tip__row">${esc(l)}</p>`).join("")}` +
      (note ? `<p class="bb-tip__note">${esc(note)}</p>` : ""));
    el.setAttribute("aria-describedby", tipId);
  };
  const hide = () => { tip.hide(); popFor?.removeAttribute("aria-describedby"); popFor = null; };
  const open = (el) => {
    const s = lookup(el);
    if (!s) return;
    hide();
    dlg.querySelector(".bb-dialog__title").textContent = s.title;
    dlg.querySelector(".bb-dialog__body").innerHTML = (s.lines || []).map((l) => `<p>${esc(l)}</p>`).join("") +
      ((s.links || []).length ? `<ul>${s.links.map((l) => `<li><a href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join("")}</ul>` : "");
    skipFocus = true; // focus comes back to the cell when the dialog closes: don't pop the preview over it again
    dlg.showModal();
  };
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // a click on the backdrop
  // The tip hides itself on scroll; a focused cell keeps it (tabbing to a cell off screen scrolls the page).
  addEventListener("scroll", () => { if (popFor && popFor === document.activeElement) show(popFor); }, { passive: true });
  root.addEventListener("mouseover", (e) => { const el = find(e.target); if (el) show(el); });
  root.addEventListener("mouseout", (e) => { if (find(e.target)) hide(); });
  root.addEventListener("focusin", (e) => {
    if (dlg.open) return; // focus moving inside the dialog
    const el = find(e.target);
    if (el && !skipFocus) show(el); else hide();
    skipFocus = false;
  });
  root.addEventListener("click", (e) => { const el = find(e.target); if (el) { e.stopPropagation(); open(el); } }, true);
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hide();
    const el = find(e.target);
    if ((e.key === "Enter" || e.key === " ") && el && e.target === el) { e.stopPropagation(); e.preventDefault(); open(el); }
  }, true);
  return { open, hide };
}

/**
 * Keyboard access for .bb-table--rows: rows under root (except .is-gap) get tabindex="0", now and whenever the
 * page re-renders them, and Enter or Space on a focused row clicks it, so the page's click handler serves both.
 * Call it once per page; classic scripts can load it with import().
 *   clickableRows(document);
 */
export function clickableRows(root = document) {
  const sel = ".bb-table--rows tbody tr:not(.is-gap, .is-total, [tabindex])";
  const mark = () => root.querySelectorAll(sel).forEach((tr) => { tr.tabIndex = 0; });
  mark();
  new MutationObserver(mark).observe(root === document ? document.documentElement : root, { childList: true, subtree: true });
  root.addEventListener("keydown", (e) => {
    const tr = e.target;
    if ((e.key !== "Enter" && e.key !== " ") || !tr.matches?.(".bb-table--rows tbody tr")) return;
    e.preventDefault();
    // A pick often re-renders the table: put the focus back on the new copy of the row, found by its
    // first data-* attribute (data-id, data-fips…), inside the same .bb-table-wrap (or the table's parent).
    const host = tr.closest(".bb-table-wrap") || tr.closest("table")?.parentElement;
    const [k, v] = Object.entries(tr.dataset)[0] || [];
    tr.click();
    if (!host || k == null) return;
    requestAnimationFrame(() => {
      if (tr.isConnected) return;
      [...host.querySelectorAll("tbody tr")].find((r) => r.dataset[k] === v)?.focus({ preventScroll: true });
    });
  });
}

/**
 * A heat strip: rows of colored cells, one per period (a year, a month), sharing one time axis. Use it for
 * a long run of one measure split a few ways (the whole year and each season, each month), where a line
 * chart would be a tangle. Builds the markup inside el (a .bb-heatstrip) and re-renders on each call.
 *   heatStrip(el, {
 *     start: 1895, ticks: [1900, 1950, 2000],                       // values[0] is 1895
 *     rows: [{ key: "year", label: "Whole year", values, size: "lg" }, { key: "summer", label: "Summer", values }],
 *     color: (v, row) => ramp.color(v - row.base),                  // null leaves the cell empty
 *     tip: (row, i) => `<p class="bb-tip__title">${row.label} ${1895 + i}</p>…`,
 *     selected: "summer", onSelect: (key) => view.set({ season: key }), label: "Texas temperature by season, 1895–2025",
 *   });
 * Row labels are buttons when onSelect is given (aria-pressed on the selected row), so the strip doubles as
 * a picker. Rows take size "lg" (a taller summary row) and gap: true (space above). Cells aren't keyboard
 * stops: give the same values in a table or a chart.
 */
export function heatStrip(el, { rows = [], start = 0, ticks = [], color = () => null, tip, selected, onSelect, label = "" } = {}) {
  const n = Math.max(0, ...rows.map((r) => r.values.length));
  el.classList.add("bb-heatstrip");
  el.innerHTML = `<div class="bb-heatstrip__rows" role="group" aria-label="${esc(label)}">${rows.map((r) => {
    const cls = `bb-heatstrip__row${r.size === "lg" ? " bb-heatstrip__row--lg" : ""}${r.gap ? " bb-heatstrip__row--gap" : ""}`;
    const on = r.key === selected;
    const head = onSelect
      ? `<button type="button" class="bb-heatstrip__label${on ? " is-on" : ""}" data-key="${esc(r.key)}" aria-pressed="${on}">${esc(r.label)}</button>`
      : `<span class="bb-heatstrip__label">${esc(r.label)}</span>`;
    const cells = r.values.map((v, i) => { const c = v == null ? null : color(v, r, i); return c ? `<rect x="${i}" y="0" width="1.04" height="1" fill="${c}"/>` : ""; }).join("");
    return `<div class="${cls}">${head}<svg class="bb-heatstrip__cells" data-key="${esc(r.key)}" viewBox="0 0 ${n} 1" preserveAspectRatio="none" aria-hidden="true">${cells}${on ? `<rect class="bb-heatstrip__sel" width="${n}" height="1"/>` : ""}</svg></div>`;
  }).join("")}</div>
  <div class="bb-heatstrip__axis" aria-hidden="true">${ticks.map((t) => `<span style="left:${((t - start + 0.5) / n) * 100}%">${esc(String(t))}</span>`).join("")}</div>`;
  const state = el._bbHeat || (el._bbHeat = {});
  Object.assign(state, { rows: Object.fromEntries(rows.map((r) => [r.key, r])), n, tip, onSelect });
  if (!state.wired) {
    state.wired = true;
    const ft = floatingTip();
    el.addEventListener("pointermove", (e) => {
      const svg = e.target.closest(".bb-heatstrip__cells");
      if (!svg || !state.tip) return ft.hide();
      const box = svg.getBoundingClientRect(), i = Math.floor(((e.clientX - box.left) / box.width) * state.n);
      const html = i >= 0 && i < state.n ? state.tip(state.rows[svg.dataset.key], i) : "";
      html ? ft.show(html, e.clientX, e.clientY) : ft.hide();
    });
    el.addEventListener("pointerleave", () => ft.hide());
    el.addEventListener("click", (e) => { const b = e.target.closest("button[data-key]"); if (b) state.onSelect?.(b.dataset.key); });
  }
  return el;
}

let comboboxCount = 0;
/**
 * A search field with its own suggestion list, styled by .bb-combobox. Use it instead of a <datalist>, which
 * many browsers never show. Wraps the input in a .bb-combobox if it isn't in one, and adds the list and a
 * clear (×) button when the markup lacks them. Returns { value, set(item), clear(), open(), close(), input, list }.
 *   const pick = combobox(input, { items: counties, label: (c) => c.name, meta: (c) => fmt.compact(c.pop) + " people",
 *                                  onPick: (c) => show(c), onClear: () => show(null) });
 *   pick.set(county);  // show a choice made elsewhere (a table row, the URL) without calling onPick
 * Matching ignores case: labels that start with the query come first, then labels that contain it, each in the
 * order of items, with the matched part bolded. With the field empty, or still showing the current choice, focus
 * lists `defaults` (the first `limit` items). Up/down move, Enter picks, Escape closes the list and then leaves
 * the field; Enter on an empty field clears the choice. Leaving the field puts the current choice's label back.
 * items and defaults may be arrays or functions that return one. normalize(query) runs on the lowercased query
 * (strip " county", say). meta(item) is plain text shown at the right of each suggestion.
 */
export function combobox(input, { items = [], label = String, meta, onPick, onClear, limit = 10, defaults, normalize = (q) => q,
  empty = "No matches", clearLabel = "Clear", clearable = true } = {}) {
  const all = () => (typeof items === "function" ? items() : items);
  const dflt = () => (typeof defaults === "function" ? defaults() : defaults ?? all()).slice(0, limit);
  const L = (it) => String(label(it));
  let box = input.closest(".bb-combobox");
  if (!box) { box = document.createElement("div"); box.className = "bb-combobox"; input.before(box); box.append(input); }
  const id = input.id || (input.id = `bb-combobox-${++comboboxCount}`);
  let list = box.querySelector(".bb-combobox__list");
  if (!list) { list = document.createElement("ul"); list.className = "bb-combobox__list"; list.hidden = true; box.append(list); }
  let clearBtn = box.querySelector(".bb-combobox__clear");
  if (!clearBtn) {
    clearBtn = Object.assign(document.createElement("button"), { className: "bb-combobox__clear", textContent: "×", title: clearLabel });
    clearBtn.setAttribute("aria-label", clearLabel); list.before(clearBtn);
  }
  clearBtn.type = "button";
  if (!clearable) clearBtn.hidden = true; // something is always picked: nothing to clear
  list.id ||= `${id}-list`;
  list.setAttribute("role", "listbox");
  const lab = input.labels?.[0];
  if (lab && !list.hasAttribute("aria-label") && !list.hasAttribute("aria-labelledby")) { lab.id ||= `${id}-label`; list.setAttribute("aria-labelledby", lab.id); }
  for (const [k, v] of Object.entries({ role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": list.id, autocomplete: "off", spellcheck: "false" })) input.setAttribute(k, v);

  let current = null, matches = [], active = -1;
  const query = () => normalize(input.value.trim().toLowerCase());
  const showsCurrent = (q) => !q || (current != null && q === L(current).toLowerCase());
  const highlight = () => {
    [...list.children].forEach((li, i) => li.setAttribute("aria-selected", String(i === active)));
    if (active >= 0) { input.setAttribute("aria-activedescendant", `${list.id}-${active}`); list.children[active]?.scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  };
  const draw = (q) => {
    list.innerHTML = matches.map((it, i) => {
      const text = L(it), at = q ? text.toLowerCase().indexOf(q) : -1;
      const name = at < 0 ? esc(text) : esc(text.slice(0, at)) + `<mark>${esc(text.slice(at, at + q.length))}</mark>` + esc(text.slice(at + q.length));
      const m = meta ? meta(it) : null;
      return `<li role="option" id="${list.id}-${i}" data-i="${i}" aria-selected="false"><span>${name}</span>${m == null || m === "" ? "" : `<span class="bb-combobox__meta">${esc(m)}</span>`}</li>`;
    }).join("") || `<li role="option" aria-disabled="true" aria-selected="false"><span class="bb-combobox__meta">${esc(empty)}</span></li>`;
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    highlight();
  };
  const open = () => {
    const q = query();
    if (showsCurrent(q)) { matches = dflt(); active = -1; draw(""); return; }
    const starts = [], has = [];
    for (const it of all()) { const s = L(it).toLowerCase(); if (s.startsWith(q)) starts.push(it); else if (s.includes(q)) has.push(it); }
    matches = [...starts, ...has].slice(0, limit);
    active = matches.length ? 0 : -1;
    draw(q);
  };
  const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); };
  const restore = () => { input.value = current == null ? "" : L(current); };
  const api = {
    input, list,
    get value() { return current; },
    /** Show item (or null) as the choice without calling onPick or onClear. */
    set(it) { current = it ?? null; restore(); clearBtn.hidden = !clearable || current == null; },
    /** Clear the choice and call onClear. */
    clear() { close(); api.set(null); onClear?.(); },
    open, close,
  };
  const pick = (it) => { close(); api.set(it); onPick?.(it); input.blur(); };

  input.addEventListener("input", open);
  input.addEventListener("focus", () => { input.select(); open(); });
  input.addEventListener("blur", () => { close(); restore(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const down = e.key === "ArrowDown";
      if (list.hidden) open();
      if (!matches.length) return;
      active = active < 0 ? (down ? 0 : matches.length - 1) : (active + (down ? 1 : -1) + matches.length) % matches.length;
      highlight();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const q = query();
      if (!list.hidden && matches[active]) return pick(matches[active]);
      if (!q) { if (current != null) { api.clear(); input.blur(); } return; }
      const exact = all().find((it) => L(it).toLowerCase() === q);
      if (exact) pick(exact);
      else if (showsCurrent(q)) { close(); input.blur(); }
    } else if (e.key === "Escape") {
      if (!list.hidden) { e.preventDefault(); close(); restore(); } else input.blur();
    }
  });
  list.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus in the field
  list.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) pick(matches[+li.dataset.i]); });
  clearBtn.addEventListener("click", () => api.clear());
  api.set(null);
  return api;
}

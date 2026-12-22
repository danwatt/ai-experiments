// Bluebonnet maps: a base map in SVG, color bins, a ramp legend and the side panel. Plain ES module.
//
//   import texas from "./maps/texas.js";
//   import { basemap, choropleth, bins, continuous, rampLegend, mapPanel, project } from "./bluebonnet-map.js";
//
// The base map draws areas (Texas counties), the state outline, Interstates and U.S. highways with a
// casing, and city labels, all from the map-* tokens, with layers for your own marks above and below
// the labels. Lines and labels keep their screen size at any width, so a phone gets the same 1 px
// county lines and 13 px labels as a desktop. Hand-maintained; map data comes from maps/build_*.py.

import { floatingTip } from "./bluebonnet-report.js";

const SVG = "http://www.w3.org/2000/svg";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const r1 = (v) => Math.round(v * 10) / 10;

/**
 * Longitude and latitude to page pixels on a base map: `project(texas.proj, -97.74, 30.27)` → [x, y].
 * Albers equal-area, the projection every Bluebonnet base map is drawn in.
 */
export function project(proj, lon, lat) {
  const rad = Math.PI / 180;
  const [p1, p2] = proj.parallels.map((d) => d * rad);
  const [lon0, lat0] = proj.origin.map((d) => d * rad);
  const n = (Math.sin(p1) + Math.sin(p2)) / 2;
  const C = Math.cos(p1) ** 2 + 2 * n * Math.sin(p1);
  const rho0 = Math.sqrt(C - 2 * n * Math.sin(lat0)) / n;
  const rho = Math.sqrt(C - 2 * n * Math.sin(lat * rad)) / n;
  const th = n * (lon * rad - lon0);
  const x = rho * Math.sin(th), y = -(rho0 - rho * Math.cos(th));
  return [r1((x - proj.x0) * proj.k), r1((y - proj.y0) * proj.k)];
}

/**
 * A mark that keeps its screen size on a scaled map: `pin(x, y, '<circle r="4"/>')`. Draw the inner SVG
 * in screen pixels around 0,0. Extra attributes (data-id, aria-label) go on the outer group.
 */
export function pin(x, y, inner, attrs = "") {
  return `<g transform="translate(${x} ${y})"${attrs ? " " + attrs : ""}><g class="bb-map__mark">${inner}</g></g>`;
}

/**
 * Point marks into a base map layer (map.under or map.over), replacing what's there. Each point is a pin() at its
 * x, y (the base map's projected coordinates), with data-id when id is given so tip and onPick answer it.
 *   pointLayer(map.under, stations, { id: (s) => s.id, mark: "dot", r: 4, fill: (s) => color(s.n), title: (s) => s.name })
 *   pointLayer(map.over, sites, { mark: "diamond", label: (d) => d.name, labelLeft: (d) => d.x > 400, group: 'class="q-dc" id="dc"' })
 * mark: "dot", "ring" (hollow), "diamond", "square", or a function returning the SVG inside the pin. r is the
 * radius (half the width). fill colors the mark (a ring's outline); without it marks take --chart-1 with a
 * --surface halo (.bb-map__point, .bb-map__ring). fill, className, title and label may be functions of the
 * point. title and label are text. group wraps every pin in one <g> with these attributes. Returns the layer.
 */
export function pointLayer(layer, points, { x = (d) => d.x, y = (d) => d.y, id, mark = "dot", r = 4, fill, className, title, label, labelLeft, group } = {}) {
  const val = (v, d) => (typeof v === "function" ? v(d) : v);
  const shape = (d) => {
    if (typeof mark === "function") return mark(d);
    const rr = val(r, d), f = val(fill, d), cls = val(className, d), ring = mark === "ring";
    const attrs = ` class="${ring ? "bb-map__ring" : "bb-map__point"}${cls ? " " + esc(cls) : ""}"` +
      (f ? ` style="${ring ? "stroke" : "fill"}:${esc(f)}"` : "");
    const t = title ? `<title>${esc(val(title, d))}</title>` : "";
    if (mark === "diamond") return `<rect x="${-rr}" y="${-rr}" width="${rr * 2}" height="${rr * 2}" transform="rotate(45)"${attrs}>${t}</rect>`;
    if (mark === "square") return `<rect x="${-rr}" y="${-rr}" width="${rr * 2}" height="${rr * 2}"${attrs}>${t}</rect>`;
    return `<circle r="${rr}"${attrs}>${t}</circle>`;
  };
  const text = (d) => {
    if (!label) return "";
    const left = val(labelLeft, d), dx = val(r, d) * 1.5 + 4;
    return `<text x="${left ? -dx : dx}" y="4" text-anchor="${left ? "end" : "start"}">${esc(label(d))}</text>`;
  };
  const html = points.map((d) => pin(x(d), y(d), shape(d) + text(d), id ? `data-id="${esc(id(d))}"` : "")).join("");
  layer.innerHTML = group ? `<g ${group}>${html}</g>` : html;
  return layer;
}

/**
 * Draw a base map into `el`. Returns { svg, paths, under, over, fill, select, project, pin, scale }.
 *
 *   const map = basemap(document.getElementById("map"), texas, {
 *     labelledby: "map-title",                       // or label: "Texas counties by …"
 *     tip: (fips) => `<p class="bb-tip__title">${texas.counties[fips].name} County</p>…`,
 *     onPick: (fips) => view.set({ county: fips }),  // click or tap on an area or any [data-id] mark
 *   });
 *   map.fill((fips) => color.color(values[fips]));   // a color, or null for no data
 *   map.select("48453");                             // outline one area; null clears
 *   map.over.innerHTML = pin(x, y, '<circle r="4"/>', 'data-id="48453"');
 *
 * Options: interactive (default true when tip or onPick is given) makes areas answer the tip and pick,
 * with a pointer and a hover outline; false leaves them plain while [data-id] marks still answer.
 * roads (true) draws Interstates and U.S. highways in the quiet map-road; "strong" draws them dark, for light or
 * mid-tone fills where the quiet ones get lost; false leaves them out. cities: { label: 2, dots: 3 } labels cities up to that tier (1 = the eight
 * largest, kept on phones; 2 = regional cities) and draws dots up to that tier; false hides them.
 * citiesOver (false) draws city labels above `over` marks too. water: { gulf, lakes, rivers } (all true) draws
 * the Gulf under the areas and lakes and rivers over them in map-water; false leaves all three out.
 */
let mapCount = 0;
// The Gulf is clipped to the map's frame; fade it out over the last stretch toward the right and bottom
// edges so it doesn't end in a hard box.
function gulfLayer(d, viewBox) {
  const [, , w, h] = String(viewBox).split(/[\s,]+/).map(Number);
  const id = `bb-map-${++mapCount}`;
  const grad = (dir) => {
    const [x1, y1, x2, y2] = dir === "x" ? [w * 0.9, 0, w, 0] : [0, h * 0.9, 0, h];
    return `<linearGradient id="${id}-${dir}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">` +
      `<stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<mask id="${id}-m${dir}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">` +
      `<rect width="${w}" height="${h}" fill="url(#${id}-${dir})"/></mask>`;
  };
  return `<defs>${grad("x")}${grad("y")}</defs><g mask="url(#${id}-my)"><path class="bb-map__gulf" d="${d}" mask="url(#${id}-mx)"/></g>`;
}

export function basemap(el, data, opts = {}) {
  const { label, labelledby, tip, onPick, roads = true, cities = {}, citiesOver = false } = opts;
  const w = data.water || {};
  const waterOpt = opts.water === false ? {} : { gulf: true, lakes: true, rivers: true, ...(typeof opts.water === "object" ? opts.water : {}) };
  const layer = (on, cls, d) => (on && d ? `<path class="${cls}" d="${d}"/>` : "");
  const interactive = opts.interactive ?? Boolean(tip || onPick);
  const [, , vw] = data.viewBox.split(/\s+/).map(Number);
  const cityOpts = cities === false ? { label: 0, dots: 0 } : { label: 2, dots: 3, ...cities };
  const areas = Object.entries(data.counties || data.areas || {});
  const cityMarks = (data.cities || [])
    .filter(([, , , , tier]) => tier <= Math.max(cityOpts.label, cityOpts.dots))
    .map(([name, x, y, pop, tier, side]) => {
      const dot = tier <= cityOpts.dots ? `<circle r="${pop > 1e6 ? 3.5 : 2.5}"/>` : "";
      const w = side === "w";
      const text = tier <= cityOpts.label ? `<text x="${dot ? (w ? -5 : 5) : 0}" y="${dot ? -4 : 4}"${w ? ' text-anchor="end"' : ""}>${esc(name)}</text>` : "";
      return pin(x, y, dot + text, `class="bb-map__city bb-map__city--t${tier}"`);
    }).join("");
  const aria = labelledby ? `aria-labelledby="${esc(labelledby)}"` : `aria-label="${esc(label || data.name || "Map")}"`;
  el.classList.add("bb-map");
  el.innerHTML = `<svg class="bb-map__svg" viewBox="${data.viewBox}" role="img" ${aria}>
  ${waterOpt.gulf && w.gulf ? gulfLayer(w.gulf, data.viewBox) : ""}
  <g class="bb-map__areas${interactive ? " bb-map__areas--interactive" : ""}">${areas.map(([id, a]) => `<path data-id="${esc(id)}" d="${a.d}"/>`).join("")}</g>
  ${layer(waterOpt.rivers, "bb-map__rivers", w.rivers)}
  ${layer(waterOpt.lakes, "bb-map__lakes", w.lakes)}
  ${data.outline ? `<path class="bb-map__outline" d="${data.outline}"/>` : ""}
  ${roads && data.roads ? `<g class="bb-map__roads${roads === "strong" ? " bb-map__roads--strong" : ""}"><path class="bb-map__casing" d="${data.roads.us}"/><path class="bb-map__casing bb-map__casing--i" d="${data.roads.i}"/><path class="bb-map__road" d="${data.roads.us}"/><path class="bb-map__road bb-map__road--i" d="${data.roads.i}"/></g>` : ""}
  <g class="bb-map__under"></g>
  <path class="bb-map__hover" d=""/>
  <path class="bb-map__selected" d=""/>
  ${citiesOver ? "" : `<g class="bb-map__cities">${cityMarks}</g>`}
  <g class="bb-map__over"></g>
  ${citiesOver ? `<g class="bb-map__cities">${cityMarks}</g>` : ""}
</svg>`;
  const svg = el.querySelector("svg");
  const paths = new Map([...svg.querySelectorAll(".bb-map__areas path")].map((p) => [p.dataset.id, p]));
  const hover = svg.querySelector(".bb-map__hover"), selected = svg.querySelector(".bb-map__selected");
  const shapeOf = (id) => paths.get(id)?.getAttribute("d") || "";

  // Screen pixels per map unit: lines use non-scaling strokes; marks and labels scale by --bb-map-k.
  let k = 1;
  const resize = () => {
    const w = svg.getBoundingClientRect().width;
    if (!w) return;
    k = vw / w;
    svg.style.setProperty("--bb-map-k", k.toFixed(3));
    el.dataset.size = w < 480 ? "sm" : "lg";
  };
  resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(svg);

  const ft = tip ? floatingTip() : null;
  // Areas answer only when interactive; marks with a data-id always do.
  const target = (e) => {
    const t = e.target.closest?.("[data-id]");
    if (!t || !svg.contains(t)) return null;
    return interactive || !paths.has(t.dataset.id) || t.parentNode.closest(".bb-map__under, .bb-map__over") ? t : null;
  };
  if (tip || onPick) {
    svg.addEventListener("pointermove", (e) => {
      const t = target(e);
      hover.setAttribute("d", t && paths.has(t.dataset.id) ? shapeOf(t.dataset.id) : "");
      if (!ft) return;
      const html = t ? tip(t.dataset.id, t) : "";
      html ? ft.show(html, e.clientX, e.clientY) : ft.hide();
    });
    svg.addEventListener("pointerleave", () => { hover.setAttribute("d", ""); ft?.hide(); });
    if (onPick) svg.addEventListener("click", (e) => { const t = target(e); if (t) onPick(t.dataset.id, t, e); });
  }

  return {
    el, svg, data, paths,
    /** Marks below the city labels (stations, dots). */
    under: svg.querySelector(".bb-map__under"),
    /** Marks above the city labels (callouts, diamonds you can click). */
    over: svg.querySelector(".bb-map__over"),
    /** Fill each area: a function of id, or an object of id → color. null or undefined leaves map-land (no data). */
    fill(f) {
      const get = typeof f === "function" ? f : (id) => f[id];
      for (const [id, p] of paths) {
        const c = get(id);
        p.style.fill = c ?? "";
        p.classList.toggle("is-nodata", c == null);
      }
    },
    /** Outline one area (or several) as selected; null clears. */
    select(ids) {
      const list = ids == null ? [] : [].concat(ids);
      selected.setAttribute("d", list.map(shapeOf).join(""));
      for (const [id, p] of paths) p.classList.toggle("is-selected", list.includes(id));
    },
    project: (lon, lat) => project(data.proj, lon, lat),
    pin,
    /** Map units per screen pixel at the current size. */
    scale: () => k,
  };
}

// ---------- Choropleth ----------

/**
 * A base map shaded by a value, with its legend, a detail panel and a pick that toggles. It wires basemap(),
 * fill(), select(), rampLegend() and mapPanel() together; call update() whenever the data, scale or pick changes.
 *
 *   const cmap = choropleth(document.getElementById("map"), texas, {
 *     labelledby: "map-title",                                   // any basemap() option passes through
 *     value: (fips) => mw[fips],                                 // or an object of id → value
 *     scale: bins(Object.values(mw), { breaks: [100, 300, 600] }), // bins() or continuous()
 *     legend: { el: document.getElementById("legend"), title: "Planned, MW", format: fmt.compact, noData: "None" },
 *     tip: (fips) => tipHTML({ title: texas.counties[fips].name + " County", value: fmt.num(mw[fips]) }),
 *     panel: { el: document.getElementById("detail"), html: (fips) => fips ? countyHTML(fips) : summaryHTML() },
 *     selected: view.get().county || null,
 *     onSelect: (fips) => view.set({ county: fips || "" }),    // null when the pick is cleared
 *   });
 *   view.subscribe((s) => cmap.update({ value: …, scale: …, selected: s.county || null }));
 *
 * Picking the selected area again, or closing the panel, clears the pick. With onSelect, the page owns the pick:
 * onSelect(next) is called and the page calls update({ selected }); without it, the map updates itself.
 * panel.html(selected) returns the panel's HTML (null keeps what's there); the panel opens (as a sheet on
 * phones) for a pick and shows the summary otherwise. panel takes mapPanel()'s desktopClose and closeLabel.
 * legend takes rampLegend()'s title, format, ticks, ends and noData. Returns { map, panel, update(opts), selected }.
 */
export function choropleth(el, base, opts = {}) {
  const { value, scale, legend, panel: panelOpts, selected, onSelect, tip, ...mapOpts } = opts;
  let o = { value, scale, legend, panel: panelOpts, selected: selected ?? null, onSelect };
  const pick = (id) => {
    const next = id != null && id === o.selected ? null : id ?? null;
    if (o.onSelect) o.onSelect(next, id); else update({ selected: next });
  };
  const map = basemap(el, base, { ...mapOpts, tip, onPick: (id) => pick(id) });
  const panel = panelOpts?.el
    ? mapPanel(panelOpts.el, { desktopClose: panelOpts.desktopClose, closeLabel: panelOpts.closeLabel, onClose: () => { if (o.selected != null) pick(o.selected); } })
    : null;
  function update(next = {}) {
    Object.assign(o, next);
    const get = typeof o.value === "function" ? o.value : (id) => o.value?.[id];
    if (o.scale) map.fill((id) => o.scale.color(get(id)));
    map.select(o.selected);
    if (o.legend?.el && o.scale) {
      const { el: lel, ...lopts } = o.legend;
      rampLegend(lel, { ...lopts, ...(o.scale.breaks ? { bins: o.scale } : { continuous: o.scale }) });
    }
    if (panel && o.panel?.html) {
      const html = o.panel.html(o.selected);
      if (o.selected != null) panel.open(html); else panel.show(html);
    }
    return api;
  }
  const api = { map, panel, update, get selected() { return o.selected; } };
  if (o.scale) update(); // otherwise the first update() draws it
  return api;
}

// ---------- Color bins ----------

const RAMP = { sequential: "chart-seq", diverging: "chart-div" };
const steps = (scheme, n) => {
  const pick = Array.from({ length: n }, (_, i) => (n === 1 ? 4 : 1 + Math.round((i * 6) / (n - 1))));
  return pick.map((i) => `var(--${RAMP[scheme]}-${i})`);
};
function nice(v) {
  if (v === 0 || !Number.isFinite(v)) return v;
  const p = 10 ** (Math.floor(Math.log10(Math.abs(v))) - 1);
  return Math.round(v / p) * p;
}
const finite = (vals) => vals.filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);

/**
 * Sort values into colored steps for a choropleth.
 *
 *   const b = bins(Object.values(mw), { breaks: [100, 300, 600, 1200, 2500, 5000] });  // your own cut points
 *   const b = bins(values, { n: 5 });                                                   // quantiles, rounded
 *   const b = bins(values, { n: 7, method: "equal", scheme: "diverging", center: 0 });  // symmetric around 0
 *   map.fill((id) => b.color(values[id]));
 *
 * method: "quantile" (default; each step holds about as many areas, breaks rounded to two figures),
 * "equal" (equal widths across the range, or across ±the largest distance from `center` for diverging).
 * scheme: "sequential" (chart-seq, low to high) or "diverging" (chart-div; pass reverse: true to put
 * bluebonnet at the low end). n defaults to 7; diverging n should be odd so the middle step is gray.
 * Returns { breaks, colors, n, index(v), color(v) }: index is −1 and color null for missing values.
 */
export function bins(values, { n = 7, method = "quantile", breaks, scheme = "sequential", center = 0, reverse = false, round = true } = {}) {
  const vals = finite(values);
  let cuts;
  if (breaks) cuts = [...breaks].sort((a, b) => a - b);
  else if (!vals.length) cuts = [];
  else if (method === "equal") {
    let lo = vals[0], hi = vals[vals.length - 1];
    if (scheme === "diverging") { const m = Math.max(Math.abs(lo - center), Math.abs(hi - center)); lo = center - m; hi = center + m; }
    cuts = Array.from({ length: n - 1 }, (_, i) => lo + ((hi - lo) * (i + 1)) / n);
  } else {
    cuts = Array.from({ length: n - 1 }, (_, i) => vals[Math.min(vals.length - 1, Math.floor(((i + 1) * vals.length) / n))]);
  }
  if (round && !breaks) cuts = cuts.map(nice);
  cuts = cuts.filter((c, i) => i === 0 || c > cuts[i - 1]);
  const count = cuts.length + 1;
  let colors = steps(scheme, count);
  if (reverse) colors = colors.reverse();
  const index = (v) => (typeof v !== "number" || !Number.isFinite(v) ? -1 : cuts.filter((c) => v >= c).length);
  return { breaks: cuts, colors, n: count, index, color: (v) => { const i = index(v); return i < 0 ? null : colors[i]; } };
}

/**
 * A continuous ramp, for values you'd rather not bin: `continuous([-2, 2], { scheme: "diverging" })`.
 * Colors are color-mix() of the neighboring ramp tokens, so they follow the light or dark theme with
 * no redraw. Returns { domain, color(v), gradient, ticks } (gradient is a CSS linear-gradient for the legend,
 * ticks the ends, plus 0 when diverging).
 * Your own ends instead of a scheme: from and to (any CSS colors; resolved ones for Leaflet, which can't read
 * var()), and mid for a diverging ramp centered on 0. mix: [a, b] is how much of the end color shows at the
 * near and far end (a sequential ramp from a pale tint, or a diverging one that never quite reaches the end).
 * split: true scales each side of 0 by its own end of the domain, so a long tail on one side doesn't wash out
 * the other. log: true spaces a sequential ramp by log10 (values under 1 count as 1).
 *   continuous([lo, hi], { from: css("--heat-0"), to: css("--heat"), mix: [0.22, 1] })
 *   continuous([-a, b], { from: css("--federal"), mid: css("--mid"), to: css("--local"), split: true })
 */
export function continuous(domain, { scheme = "sequential", reverse = false, from, to, mid, mix = [0, 1], split = false, log = false } = {}) {
  const [lo, hi] = domain;
  const ok = (v) => typeof v === "number" && Number.isFinite(v);
  if (from != null || to != null) {
    const [m0, m1] = mix, pct = (t) => Math.round((m0 + t * (m1 - m0)) * 100);
    const blend = (c, t, base) => { const p = pct(t); return p >= 100 ? c : p <= 0 ? base : `color-mix(in srgb, ${c} ${p}%, ${base})`; };
    if (mid != null) {
      const a = Math.max(Math.abs(lo), Math.abs(hi)) || 1;
      const color = (v) => {
        if (!ok(v)) return null;
        const t = split ? (v >= 0 ? Math.min(1, v / (hi || 1)) : Math.max(-1, v / (-lo || 1))) : Math.max(-1, Math.min(1, v / a));
        return blend(t < 0 ? from : to, Math.abs(t), mid);
      };
      return { domain: [lo, hi], color, ticks: [lo, 0, hi], gradient: `linear-gradient(90deg, ${blend(from, 1, mid)}, ${mid}, ${blend(to, 1, mid)})` };
    }
    const tr = (v) => (log ? Math.log10(Math.max(1, v)) : v);
    const color = (v) => (ok(v) ? blend(to, Math.max(0, Math.min(1, (tr(v) - tr(lo)) / (tr(hi) - tr(lo) || 1))), from) : null);
    return { domain: [lo, hi], color, ticks: [lo, hi], gradient: `linear-gradient(90deg, ${blend(to, 0, from)}, ${blend(to, 1, from)})` };
  }
  let stops = steps(scheme, 7);
  if (reverse) stops = stops.reverse();
  const color = (v) => {
    if (!ok(v)) return null;
    const t = Math.max(0, Math.min(1, hi === lo ? 0.5 : (v - lo) / (hi - lo))) * 6;
    const i = Math.min(5, Math.floor(t)), f = t - i;
    if (f < 0.005) return stops[i];
    if (f > 0.995) return stops[i + 1];
    return `color-mix(in oklab, ${stops[i + 1]} ${Math.round(f * 100)}%, ${stops[i]})`;
  };
  return { domain: [lo, hi], color, ticks: scheme === "diverging" ? [lo, 0, hi] : [lo, hi], gradient: `linear-gradient(90deg, ${stops.join(", ")})` };
}

/**
 * A ramp legend: steps from bins() or a gradient from continuous(), labeled at the boundaries.
 *
 *   rampLegend(el, { title: "Capacity planned, MW", bins: b, format: fmt.compact, noData: "No projects" });
 *   rampLegend(el, { title: "Change, °F", continuous: c, ticks: [-2, -1, 0, 1, 2], format: (v) => fmt.change(v) });
 *
 * Steps are labeled at each break, with the lowest and highest values at the ends when you pass `ends`
 * (two strings, e.g. ["0", "5K+"]). noData adds a map-land swatch with that label; false leaves it out.
 */
export function rampLegend(el, { title, bins: b, continuous: c, format = String, ticks, ends, noData = "No data" } = {}) {
  const label = (v) => esc(typeof v === "number" ? format(v) : v);
  let bar, marks = [];
  if (b) {
    bar = b.colors.map((col) => `<i style="background:${col}"></i>`).join("");
    marks = b.breaks.map((v, i) => [(i + 1) / b.n, label(v)]);
  } else if (c) {
    const [lo, hi] = c.domain;
    bar = `<i style="background:${c.gradient}"></i>`;
    marks = (ticks || [lo, (lo + hi) / 2, hi]).map((v) => [(v - lo) / (hi - lo), label(v)]);
  }
  if (ends) marks = [[0, esc(ends[0])], ...marks.filter(([t]) => t > 0 && t < 1), [1, esc(ends[1])]];
  const tick = ([t, text]) => `<span style="--at:${(t * 100).toFixed(2)}%"${t <= 0 ? ' class="is-start"' : t >= 1 ? ' class="is-end"' : ""}>${text}</span>`;
  el.classList.add("bb-legend", "bb-ramp");
  el.innerHTML = `${title ? `<p class="bb-legend__title">${esc(title)}</p>` : ""}
  <div class="bb-ramp__bar${c ? " bb-ramp__bar--continuous" : ""}" aria-hidden="true">${bar || ""}</div>
  <div class="bb-ramp__ticks" aria-hidden="true">${marks.map(tick).join("")}</div>
  ${noData ? `<p class="bb-legend__item bb-ramp__nodata"><span class="bb-legend__swatch bb-ramp__nodata-swatch"></span>${esc(noData)}</p>` : ""}`;
  // Screen readers get the bins as one sentence.
  const words = b
    ? b.breaks.length ? `Darker is higher; steps break at ${b.breaks.map((v) => format(v)).join(", ")}.` : ""
    : c ? `From ${format(c.domain[0])} to ${format(c.domain[1])}.` : "";
  el.setAttribute("role", "group");
  el.setAttribute("aria-label", [title, words].filter(Boolean).join(". "));
  return el;
}

/**
 * A marker legend: what a point marker's color and size mean, drawn with the same circles the map uses.
 *
 *   markerLegend(el, { title: "Years with records", r: 4,
 *                      items: [{ label: "10–24 years", color: "var(--chart-seq-2)" }, …] });
 *   markerLegend(el, { title: "Beds", sizes: { values: [50, 250, 1000], r: (v) => Math.sqrt(v) / 2, format: fmt.num } });
 *
 * items lists one dot per color (r sets their radius, default 5; an item's own r wins). sizes draws nested
 * circles, largest behind, each with a leader to its value; color defaults to an outline. Give both for a
 * map that sizes and colors its markers. Marks take .bb-markerlegend__mark, so a page can match its map's
 * stroke. The list reads to screen readers as text.
 */
export function markerLegend(el, { title, items = [], r = 5, sizes, row = false } = {}) {
  const dot = (rad, color) => {
    const w = 2 * rad + 2;
    return `<svg class="bb-markerlegend__dot" width="${w}" height="${w}" viewBox="0 0 ${w} ${w}" aria-hidden="true"><circle class="bb-markerlegend__mark" cx="${w / 2}" cy="${w / 2}" r="${rad}" style="fill:${color}"/></svg>`;
  };
  let sizeHTML = "", sizeWords = "";
  if (sizes && sizes.values?.length) {
    const fmtV = sizes.format || String;
    const vals = [...sizes.values].sort((a, b) => b - a), radii = vals.map((v) => sizes.r(v)), R = radii[0];
    const labels = vals.map((v) => String(fmtV(v)));
    const pad = 1, base = 2 * R + pad, gap = 8, textW = Math.max(...labels.map((t) => t.length)) * 7 + 4;
    // Leaders run from each circle's top to its label; labels keep 12px apart, pushed up from the smallest.
    const tops = radii.map((rad) => base - 2 * rad), ly = tops.slice();
    for (let i = ly.length - 2; i >= 0; i--) ly[i] = Math.min(ly[i], ly[i + 1] - 12);
    const shiftUp = Math.max(0, -Math.min(...ly) + 6);
    const lx = 2 * R + pad + gap;
    const style = sizes.color ? `fill:${sizes.color};stroke:${sizes.color}` : "";
    const circles = vals.map((v, i) => {
      const rad = radii[i], cy = base - rad;
      return `<circle class="bb-markerlegend__size${sizes.color ? "" : " bb-markerlegend__mark--hollow"}" cx="${R + pad}" cy="${cy + shiftUp}" r="${rad}" style="${style}"/>` +
        `<polyline class="bb-markerlegend__leader" points="${R + pad},${tops[i] + shiftUp} ${lx - 4},${tops[i] + shiftUp} ${lx},${ly[i] + shiftUp}"/>` +
        `<text class="bb-markerlegend__value" x="${lx + 3}" y="${ly[i] + shiftUp}" dy="0.35em">${esc(labels[i])}</text>`;
    }).join("");
    const W = lx + 3 + textW + pad, H = base + pad + shiftUp;
    sizeHTML = `<div class="bb-markerlegend__sizes">${sizes.title ? `<p class="bb-markerlegend__subtitle">${esc(sizes.title)}</p>` : ""}<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${circles}</svg></div>`;
    sizeWords = `${sizes.title ? sizes.title + ": " : ""}larger circles are bigger; circles shown for ${labels.slice().reverse().join(", ")}.`;
  }
  el.classList.add("bb-legend", "bb-markerlegend");
  el.classList.toggle("bb-markerlegend--row", !!row);
  el.innerHTML = `${title ? `<p class="bb-legend__title">${esc(title)}</p>` : ""}` +
    (items.length ? `<ul class="bb-legend__items bb-markerlegend__items">${items.map((it) => `<li class="bb-legend__item">${dot(it.r ?? r, it.color)}${esc(it.label)}</li>`).join("")}</ul>` : "") +
    (sizeHTML ? (sizeWords ? `<p class="bb-sr-only">${esc(sizeWords)}</p>` : "") + sizeHTML : "");
  return el;
}

// ---------- Side panel ----------

/**
 * The detail part of a .bb-mapgrid side panel. Inline on wide screens; on narrow ones (where the panel
 * falls below the map) open() lifts it into a sheet at the bottom of the screen so a tapped county's
 * figures show without scrolling, with a close button and Escape.
 *
 *   const panel = mapPanel(document.getElementById("detail"), { onClose: () => view.set({ county: "" }) });
 *   panel.open(html);   // show a selection (a sheet on phones, when the pick was a tap or key press)
 *   panel.show(html);   // show the summary inline (statewide); drops the sheet without calling onClose
 *   panel.close();      // what the close button and Escape do: drop the sheet, then call onClose
 *
 * desktopClose: true also shows the close button on wide screens while a pick (open()) is showing.
 */
export function mapPanel(el, { onClose, closeLabel = "Close", desktopClose = false } = {}) {
  el.classList.add("bb-mapgrid__detail");
  el.classList.toggle("bb-mapgrid__detail--closable", desktopClose);
  const body = document.createElement("div");
  body.className = "bb-mapgrid__body";
  while (el.firstChild) body.append(el.firstChild);
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "bb-mapgrid__close"; btn.setAttribute("aria-label", closeLabel); btn.textContent = "×";
  el.append(btn, body);
  const narrow = matchMedia("(max-width: 52rem)");
  let open = false, lastKey = null;
  // picked: open() showed a pick (× on wide screens with desktopClose); show() is the summary.
  const setPicked = (on) => el.classList.toggle("is-picked", on);
  const setSheet = (on) => {
    open = on;
    const sheet = on && narrow.matches;
    el.classList.toggle("is-sheet", sheet);
    if (sheet) {
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-label", body.querySelector("h2, h3, h4, .bb-mapgrid__title")?.textContent || "Details");
    } else {
      el.removeAttribute("role"); el.removeAttribute("aria-label");
    }
  };
  const close = () => { if (!open && !el.classList.contains("is-picked")) return; setPicked(false); setSheet(false); onClose?.(); };
  btn.addEventListener("click", close);
  // A link to elsewhere on the page ("See it year by year") lowers the sheet and keeps the pick.
  body.addEventListener("click", (e) => { if (e.target.closest('a[href^="#"]') && el.classList.contains("is-sheet")) setSheet(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && el.classList.contains("is-sheet")) close(); });
  narrow.addEventListener("change", () => setSheet(open));
  return {
    el, body,
    show(html) { if (html != null) body.innerHTML = html; setPicked(false); if (open) setSheet(false); },
    open(html) {
      if (html != null) body.innerHTML = html;
      setPicked(true);
      // Lift the sheet only right after a tap, click or key press, or if it's already up: a pick that
      // comes from the URL on page load, or a filter change, shows the figures in place.
      const user = navigator.userActivation ? navigator.userActivation.isActive : true;
      if (open || user) setSheet(true);
    },
    /**
     * Show html for key (the picked id): the summary (show) when key is null, open() for a new pick or when the
     * sheet is already up, and in place for the same pick (a year or filter change) so the sheet doesn't jump.
     */
    set(html, key = null) {
      if (key == null) this.show(html);
      else if (key !== lastKey || open) this.open(html);
      else body.innerHTML = html;
      lastKey = key;
    },
    close,
    get isOpen() { return open; },
  };
}

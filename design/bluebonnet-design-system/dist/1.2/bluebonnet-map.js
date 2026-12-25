// Bluebonnet maps: a base map in SVG, color bins, a ramp legend and the side panel. Plain ES module.
//
//   import texas from "./maps/texas.js";
//   import { basemap, choropleth, bins, continuous, rampLegend, mapPanel, mapZoom, project } from "./bluebonnet-map.js";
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
 * A map with insets, such as Alaska on us.js, uses the inset's own constants for places inside it.
 */
export function project(proj, lon, lat) {
  proj = proj.insets?.find(({ bounds: [w, s, e, n] }) => lon >= w && lon <= e && lat >= s && lat <= n) || proj;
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
 * Draw a base map into `el`. Returns { svg, paths, under, over, fill, select, zoom, project, pin, scale }.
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
 * zoom (false) lets the reader zoom and pan: true, or mapZoom()'s options. map.zoom is then what mapZoom()
 * returns, as in map.zoom.zoomTo("48453"), and zooming in brings up the names of more cities.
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
  if (data.tiles) data = tileBase(data);
  const { label, labelledby, tip, onPick, roads = true, cities = {}, citiesOver = false, zoom: zoomOpt = false } = opts;
  const tileText = opts.labels === false ? null : typeof opts.labels === "function" ? opts.labels : data.labels || opts.labels ? (id) => id : null;
  zooms.get(el)?.stop();
  const w = data.water || {};
  const waterOpt = opts.water === false ? {} : { gulf: true, lakes: true, rivers: true, ...(typeof opts.water === "object" ? opts.water : {}) };
  const layer = (on, cls, d) => (on && d ? `<path class="${cls}" d="${d}"/>` : "");
  const interactive = opts.interactive ?? Boolean(tip || onPick);
  const [, , vw] = data.viewBox.split(/\s+/).map(Number);
  const cityOpts = cities === false ? { label: 0, dots: 0 } : { label: 2, dots: 3, ...cities };
  const areas = Object.entries(data.counties || data.areas || {});
  // Where words go: one place per area, or per group of tiles. `on` is the area whose color is behind them.
  const words = data.texts || areas.map(([id, a]) => ({ id, on: id, x: a.x, y: a.y, w: a.w ?? Infinity, h: a.h ?? a.w ?? Infinity }));
  const cityMarks = (data.cities || [])
    .filter(([, , , , tier]) => tier <= Math.max(cityOpts.label, cityOpts.dots))
    .map(([name, x, y, pop, tier, side]) => {
      const dot = tier <= cityOpts.dots ? `<circle r="${pop > 1e6 ? 3.5 : 2.5}"/>` : "";
      const w = side === "w";
      const more = tier > cityOpts.label && zoomOpt; // a dot whose name shows once zoomed well in
      const text = tier <= cityOpts.label || more ? `<text${more ? ' class="bb-map__more"' : ""} x="${dot ? (w ? -5 : 5) : 0}" y="${dot ? -4 : 4}"${w ? ' text-anchor="end"' : ""}>${esc(name)}</text>` : "";
      return pin(x, y, dot + text, `class="bb-map__city bb-map__city--t${tier}"`);
    }).join("");
  const aria = labelledby ? `aria-labelledby="${esc(labelledby)}"` : `aria-label="${esc(label || data.name || "Map")}"`;
  el.classList.add("bb-map");
  el.classList.toggle("bb-map--tiles", Boolean(data.shape));
  el.innerHTML = `<svg class="bb-map__svg" viewBox="${data.viewBox}" role="img" ${aria}>
  ${waterOpt.gulf && w.gulf ? gulfLayer(w.gulf, data.viewBox) : ""}
  <g class="bb-map__areas${interactive ? " bb-map__areas--interactive" : ""}">${areas.map(([id, a]) => `<path data-id="${esc(id)}" d="${a.d}"/>`).join("")}</g>
  ${layer(waterOpt.rivers, "bb-map__rivers", w.rivers)}
  ${layer(waterOpt.lakes, "bb-map__lakes", w.lakes)}
  ${data.borders ? `<path class="bb-map__borders" d="${data.borders}"/>` : ""}
  ${data.outline ? `<path class="bb-map__outline" d="${data.outline}"/>` : ""}
  ${roads && data.roads ? `<g class="bb-map__roads${roads === "strong" ? " bb-map__roads--strong" : ""}"><path class="bb-map__casing" d="${data.roads.us}"/><path class="bb-map__casing bb-map__casing--i" d="${data.roads.i}"/><path class="bb-map__road" d="${data.roads.us}"/><path class="bb-map__road bb-map__road--i" d="${data.roads.i}"/></g>` : ""}
  <g class="bb-map__under"></g>
  <path class="bb-map__hover" d=""/>
  <path class="bb-map__selected" d=""/>
  ${tileText ? `<g class="bb-map__labels">${words.map((t) => `<g transform="translate(${t.x} ${t.y})"></g>`).join("")}</g>` : ""}
  ${citiesOver ? "" : `<g class="bb-map__cities">${cityMarks}</g>`}
  <g class="bb-map__over"></g>
  ${citiesOver ? `<g class="bb-map__cities">${cityMarks}</g>` : ""}
</svg>`;
  const svg = el.querySelector("svg");
  const paths = new Map([...svg.querySelectorAll(".bb-map__areas path")].map((p) => [p.dataset.id, p]));
  const hover = svg.querySelector(".bb-map__hover"), selected = svg.querySelector(".bb-map__selected");
  const shapeOf = (id) => (data.counties || data.areas)?.[id]?.edge || paths.get(id)?.getAttribute("d") || "";
  const texts = tileText ? [...svg.querySelectorAll(".bb-map__labels > g")].map((g, i) => ({ ...words[i], g, chars: 0 })) : [];
  // The words on each tile, black or white to suit its color. Runs again on every fill(), so a value can be one of them.
  const write = (colorOf) => {
    for (const t of texts) {
      const { id, on, g } = t;
      const [a, b] = [].concat(tileText(id) ?? "").map((s) => String(s ?? "")), c = colorOf(on);
      t.chars = a.length;
      g.innerHTML = (a ? `<text class="bb-map__label">${esc(a)}</text>` : "") + (b ? `<text class="bb-map__label bb-map__label--value">${esc(b)}</text>` : "");
      g.classList.toggle("has-value", Boolean(b));
      g.classList.toggle("bb-on-swatch", c != null);
      if (c != null) g.style.setProperty("--bb-swatch", c); else g.style.removeProperty("--bb-swatch");
    }
  };
  write(() => null);
  // Hide words that don't fit, and a second line where the tile is too short for it.
  const fit = () => {
    for (const { g, w, h, chars } of texts) {
      const size = Math.max(10, Math.min(15, 30 / k));
      g.classList.toggle("is-tight", chars * size * 0.56 > w / k || size > h / k);
      g.classList.toggle("has-room", h / k >= 32);
    }
  };

  // Map units per screen pixel: lines use non-scaling strokes; marks and labels scale by --bb-map-k.
  let k = 1, zoom = null;
  const resize = () => {
    const w = svg.getBoundingClientRect().width;
    if (!w) return;
    const level = zoom?.level ?? 1, full = w * level; // how wide the whole map would be at this zoom
    k = vw / full;
    svg.style.setProperty("--bb-map-k", +k.toPrecision(4));
    fit();
    el.dataset.size = full < 480 ? "sm" : zoom && full >= 1800 ? "xl" : "lg";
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
      const t = el.classList.contains("is-dragging") ? null : target(e);
      hover.setAttribute("d", t && paths.has(t.dataset.id) ? shapeOf(t.dataset.id) : "");
      if (!ft) return;
      const html = t ? tip(t.dataset.id, t) : "";
      html ? ft.show(html, e.clientX, e.clientY) : ft.hide();
    });
    svg.addEventListener("pointerleave", () => { hover.setAttribute("d", ""); ft?.hide(); });
    if (onPick) svg.addEventListener("click", (e) => { const t = target(e); if (t) onPick(t.dataset.id, t, e); });
  }
  if (zoomOpt) {
    const own = typeof zoomOpt === "object" ? zoomOpt : {};
    zoom = mapZoom(svg, { ...own, frame: el, onZoom: (z) => { resize(); hover.setAttribute("d", ""); ft?.hide(); own.onZoom?.(z); } });
  }

  return {
    el, svg, data, paths,
    /** Zoom and pan, from mapZoom(); null unless the zoom option is on. */
    zoom,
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
      write(get);
      fit();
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

// ---------- Tile layouts ----------

/**
 * A tile layout (maps/tiles/*.js) as base map data: one equal square or hex per place, ready for basemap() and
 * choropleth(), which call this themselves. Call it for the tiles' positions, to place your own marks.
 *
 *   import { hexes } from "./dist/1.2/maps/tiles/us.js";
 *   choropleth(el, hexes, { value: rate, scale, … });                // the same options as any base map
 *   const { x, y } = tileBase(hexes).areas.TX;                         // the middle of a tile, in map units
 *
 * A layout is { name, shape: "square" | "hex", labels, tiles: { id: [name, column, row] }, cities, groups }. An area
 * can hold several tiles: { TX: ["Texas", [[column, row], …]] }. Add a tile by spreading a layout:
 * { ...squares, tiles: { ...squares.tiles, GOM: ["Federal offshore Gulf", 6, 7] } }. A tile is 100 map units wide.
 * Hexes have a point at the top, and odd rows sit half a tile to the right. groups, { TX: "Texas" }, draws a line
 * around every tile whose id is TX or starts with "TX-", and puts one label on the group.
 */
export function tileBase(layout) {
  const { name, shape = "square", tiles, labels = false, cities = [], groups } = layout;
  const S = 100, gap = 5, hex = shape === "hex", R = S / Math.sqrt(3), step = hex ? 1.5 * R : S;
  const at = (c, r) => [(c + (hex && r % 2 ? 0.5 : 0)) * S, r * step];
  const owner = new Map(); // "column,row" → area id
  const spots = Object.entries(tiles).map(([id, [title, col, row]]) => {
    const cells = Array.isArray(col) ? col : [[col, row]];
    for (const [c, r] of cells) owner.set(`${c},${r}`, id);
    return { id, title, cells };
  });
  const all = [...owner.keys()].map((k) => { const [c, r] = k.split(",").map(Number); return [c, r, ...at(c, r)]; });
  const halfW = S / 2, halfH = hex ? R : S / 2;
  const x0 = Math.min(...all.map((t) => t[2])) - halfW, y0 = Math.min(...all.map((t) => t[3])) - halfH;
  const w = Math.max(...all.map((t) => t[2])) + halfW - x0, h = Math.max(...all.map((t) => t[3])) + halfH - y0;
  const a = (S - gap) / 2, r = (a * 2) / Math.sqrt(3);
  const path = hex ? `m0 ${r1(-r)}l${a} ${r1(r / 2)}v${r1(r)}l${-a} ${r1(r / 2)}l${-a} ${r1(-r / 2)}v${r1(-r)}z` : `m${-a} ${-a}h${2 * a}v${2 * a}h${-2 * a}z`;
  const mid = (c, row) => { const [x, y] = at(c, row); return [r1(x - x0), r1(y - y0)]; };

  // The line around the tiles `key` puts together: each side of a tile whose neighbor has another key.
  const corners = hex ? [[0, -R], [halfW, -R / 2], [halfW, R / 2], [0, R], [-halfW, R / 2], [-halfW, -R / 2]] : [[-halfW, -halfW], [halfW, -halfW], [halfW, halfW], [-halfW, halfW]];
  const beside = (c, row) => {
    const s = row % 2 ? 0 : -1;
    return hex ? [[c + s + 1, row - 1], [c + 1, row], [c + s + 1, row + 1], [c + s, row + 1], [c - 1, row], [c + s, row - 1]] : [[c, row - 1], [c + 1, row], [c, row + 1], [c - 1, row]];
  };
  const edges = (cells, key) => cells.map(([c, row]) => {
    const [x, y] = mid(c, row), mine = key(owner.get(`${c},${row}`));
    return beside(c, row).map((n, i) => {
      const other = owner.get(n.join(","));
      if (other != null && key(other) === mine) return "";
      const [ax, ay] = corners[i], [bx, by] = corners[(i + 1) % corners.length];
      return `M${r1(x + ax)} ${r1(y + ay)}L${r1(x + bx)} ${r1(y + by)}`;
    }).join("");
  }).join("");

  // One label for a set of tiles: on the tile nearest the middle, with as much room as its row has around it.
  const label = (id, cells) => {
    const pts = cells.map(([c, row]) => [c, row, ...mid(c, row)]);
    const mx = pts.reduce((t, p) => t + p[2], 0) / pts.length, my = pts.reduce((t, p) => t + p[3], 0) / pts.length;
    const [c, row, x, y] = pts.reduce((best, p) => (Math.hypot(p[2] - mx, p[3] - my) < Math.hypot(best[2] - mx, best[3] - my) ? p : best));
    const has = (n) => cells.some((q) => q[0] === n && q[1] === row);
    const tall = [-1, 1].every((d) => cells.some((q) => q[1] === row + d));
    let side = 0;
    while (has(c - side - 1) && has(c + side + 1)) side++;
    return { id, on: owner.get(`${c},${row}`), x, y, w: S - gap + 2 * side * S, h: S - gap + (tall ? S : 0) };
  };

  const areas = Object.fromEntries(spots.map(({ id, title, cells }) => {
    const { x, y, w: room } = label(id, cells);
    return [id, {
      name: title, x, y, w: room, h: S - gap, d: cells.map(([c, row]) => "M" + mid(c, row).join(" ") + path).join(""),
      ...(cells.length > 1 ? { edge: edges(cells, (k) => k) } : {}),
    }];
  }));
  const groupOf = (id) => (groups && id != null ? String(id).split("-")[0] : id);
  const sets = {};
  if (groups) for (const { id, cells } of spots) (sets[groupOf(id)] ??= []).push(...cells);
  return {
    name, shape, labels, viewBox: `0 0 ${r1(w)} ${r1(h)}`, areas,
    ...(groups ? { borders: edges(all, groupOf), texts: Object.entries(sets).map(([id, cells]) => label(id, cells)) } : {}),
    cities: cities.filter((c) => areas[c[1]]).map(([city, id, pop, tier, side]) => [city, areas[id].x, areas[id].y, pop, tier, side ?? (areas[id].x > w * 0.84 ? "w" : undefined)]),
  };
}

/**
 * A base map redrawn with a circle or square per area, sized by a value, as near its true place as it fits
 * (a Dorling or Demers cartogram). Give the result to choropleth() or basemap() in place of the base map.
 *
 *   import us from "./dist/1.2/maps/us.js";
 *   const people = sizedBase(us, population);
 *   choropleth(el, people, { value: income, scale, … });             // size is people, color is income
 *
 * values is an object of id → value or a function. Areas with no value, zero or less are left out. The area of each
 * shape, not its width, follows the value. fill is the share of the map's box the shapes cover (default 0.32).
 * radius(v) on the result is the size of any value, in map units, for a legend: divide it by map.scale() for pixels.
 */
export function sizedBase(base, values, { shape = "circle", fill = 0.32, gap = 0.004, labels = base.labels } = {}) {
  if (base.tiles) base = tileBase(base);
  const get = typeof values === "function" ? values : (id) => values[id];
  const [, , W, H] = base.viewBox.split(/\s+/).map(Number);
  const list = Object.entries(base.counties || base.areas).map(([id, a]) => ({ id, name: a.name, v: get(id), x: a.x, y: a.y, ox: a.x, oy: a.y })).filter((d) => d.v > 0);
  const total = list.reduce((t, d) => t + d.v, 0) || 1, square = shape === "square";
  const k = Math.sqrt((W * H * fill) / total / (square ? 4 : Math.PI)), radius = (v) => k * Math.sqrt(Math.max(0, v)), space = gap * W;
  for (const d of list) d.r = radius(d.v);
  // Push apart what overlaps, big ones moving least, while a weakening pull draws each back to its place.
  const ROUNDS = 900, SETTLE = 180;
  for (let t = 0; t < ROUNDS; t++) {
    const pull = 0.12 * Math.max(0, 1 - t / SETTLE), even = Math.min(0.5, Math.max(0, (t - SETTLE) / 400)); // later, big ones give way too, to free what's pinned between them
    for (const d of list) { d.x += (d.ox - d.x) * pull; d.y += (d.oy - d.y) * pull; }
    let moved = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const q = list[j], need = p.r + q.r + space, dx = q.x - p.x, dy = q.y - p.y, ax = Math.abs(dx), ay = Math.abs(dy);
        if (ax >= need || ay >= need) continue;
        let ux, uy, over;
        if (square) {
          if (ax > ay) { ux = dx < 0 ? -1 : 1; uy = 0; over = need - ax; } else { ux = 0; uy = dy < 0 ? -1 : 1; over = need - ay; }
        } else {
          const dist = Math.hypot(dx, dy);
          if (dist >= need) continue;
          ux = dist ? dx / dist : 1; uy = dist ? dy / dist : 0; over = need - dist;
        }
        const share = (1 - even) * (q.r * q.r) / (p.r * p.r + q.r * q.r) + even / 2;
        p.x -= ux * over * share; p.y -= uy * over * share;
        q.x += ux * over * (1 - share); q.y += uy * over * (1 - share);
        moved = Math.max(moved, over);
      }
    }
    if (!pull && moved < 0.05) break;
  }
  const pad = 2, x0 = Math.min(...list.map((d) => d.x - d.r)) - pad, y0 = Math.min(...list.map((d) => d.y - d.r)) - pad;
  const x1 = Math.max(...list.map((d) => d.x + d.r)) + pad, y1 = Math.max(...list.map((d) => d.y + d.r)) + pad;
  const areas = Object.fromEntries(list.map((d) => {
    const x = r1(d.x - x0), y = r1(d.y - y0), r = r1(d.r);
    const path = square ? `M${r1(x - r)} ${r1(y - r)}h${r1(2 * r)}v${r1(2 * r)}h${r1(-2 * r)}z` : `M${r1(x - r)} ${y}a${r} ${r} 0 1 0 ${r1(2 * r)} 0a${r} ${r} 0 1 0 ${r1(-2 * r)} 0z`;
    return [d.id, { name: d.name, d: path, x, y, w: r1(1.8 * r), h: r1(1.6 * r) }];
  }));
  return { name: base.name, shape: square ? "square" : "circle", labels, viewBox: `0 0 ${r1(x1 - x0)} ${r1(y1 - y0)}`, areas, radius };
}

/**
 * A small line in every tile of a map drawn from a layout: the shape of a trend, state by state.
 *
 *   const map = basemap(el, squares, { tip });
 *   tileLines(map, series, { color: "var(--chart-1)", area: true });   // series: { TX: [1.2, 1.4, …], … }
 *
 * Every line shares one scale unless shared is false, which gives each its own low and high: shapes compare then,
 * heights don't. min and max fix the ends. at marks one point of each line, such as the month a slider is on, and
 * ref draws a level across each tile. color takes a function of the id. Call it again to redraw.
 */
export function tileLines(map, series, { shared = true, min, max, color, area = false, at, ref } = {}) {
  const get = typeof series === "function" ? series : (id) => series[id];
  const ok = (v) => typeof v === "number" && Number.isFinite(v);
  const rows = Object.entries(map.data.areas).map(([id, a]) => ({ id, a, v: get(id) || [] })).filter((d) => d.v.filter(ok).length > 1);
  const ends = (vals) => [min ?? vals.reduce((m, v) => Math.min(m, v), Infinity), max ?? vals.reduce((m, v) => Math.max(m, v), -Infinity)];
  const extra = ok(ref) ? [ref] : [], all = shared ? ends([...rows.flatMap((d) => d.v.filter(ok)), ...extra]) : null;
  const hex = map.data.shape === "hex";
  map.el.classList.add("bb-map--lines");
  map.under.innerHTML = rows.map(({ id, a, v }) => {
    const [lo, hi] = all || ends([...v.filter(ok), ...extra]);
    const half = hex ? 36 : 39, top = a.y - 8, low = a.y + (hex ? 27 : 38);
    const X = (i) => r1(a.x - half + (i / (v.length - 1)) * 2 * half), Y = (n) => r1(hi === lo ? (top + low) / 2 : low - ((n - lo) / (hi - lo)) * (low - top));
    const runs = [];
    v.forEach((n, i) => { if (!ok(n)) return; if (i && ok(v[i - 1])) runs[runs.length - 1].push(i); else runs.push([i]); });
    const line = runs.map((run) => "M" + run.map((i) => `${X(i)} ${Y(v[i])}`).join("L")).join("");
    const under = area ? runs.map((run) => `M${X(run[0])} ${low}L${run.map((i) => `${X(i)} ${Y(v[i])}`).join("L")}L${X(run[run.length - 1])} ${low}Z`).join("") : "";
    const c = typeof color === "function" ? color(id) : color;
    return `<g class="bb-map__trend"${c ? ` style="color:${esc(c)}"` : ""}>` + (under ? `<path class="bb-map__trend-area" d="${under}"/>` : "") +
      (ok(ref) ? `<path class="bb-map__trend-ref" d="M${X(0)} ${Y(ref)}H${X(v.length - 1)}"/>` : "") + `<path class="bb-map__trend-line" d="${line}"/>` +
      (at != null && ok(v[at]) ? pin(X(at), Y(v[at]), '<circle r="2.5"/>') : "") + "</g>";
  }).join("");
}

// ---------- Zoom and pan ----------

const zooms = new WeakMap(); // frame → its mapZoom(), so drawing a map again in the same box replaces it
let zoomCount = 0;
const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || "");
// A page scroll that carries the map under the pointer isn't a try at zooming, so only a scroll that starts on
// the map brings up the hint: wheelFresh is true for the first wheel event after a pause.
let wheelAt = -Infinity, wheelFresh = true, wheelWatched = false;
const watchWheel = () => {
  if (wheelWatched) return;
  wheelWatched = true;
  addEventListener("wheel", (e) => { wheelFresh = e.timeStamp - wheelAt > 400; wheelAt = e.timeStamp; }, { capture: true, passive: true });
};
const zoomIcon = (d) => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ZOOM_BUTTONS = [
  ["in", "Zoom in", "M10 4.5v11M4.5 10h11"],
  ["out", "Zoom out", "M4.5 10h11"],
  ["reset", "Reset zoom", "M4.2 8.2a6 6 0 1 1-.1 3.4M4 4.4v3.9h3.9"],
];

/**
 * Zoom and pan for an SVG map. basemap(el, data, { zoom: true }) calls it; call it yourself on your own SVG, once
 * the SVG has its viewBox:
 *
 *   const zoom = mapZoom(document.querySelector("#map svg"), { max: 20, onZoom: ({ level, view, moving }) => … });
 *   zoom.zoomTo("1001");             // an element's data-id; also an element, a list of them, or [x0, y0, x1, y1]
 *
 * Buttons, a pinch, ⌘ or Ctrl with the scroll wheel, a drag once zoomed in, and + − 0 and the arrow keys when the
 * map has focus. A plain scroll moves the page, with a hint. One finger scrolls the page until the map is zoomed
 * in, then moves the map, and scrolls the page again from the map's edge. A drag never counts as a click.
 * With oneFinger: false one finger always scrolls the page and two move the map, for a map that starts zoomed in.
 *
 * It changes the viewBox. With `layer` it puts a transform on that <g> instead, so what sits outside it (a scale
 * bar) stays put. Strokes keep their width; marks and labels in a pin() keep their size, through --bb-map-k on
 * the SVG. The view never leaves the map (`margin` lets it, by a share of the map). max is how far in it goes.
 * onZoom gets { level, view, moving }: level 1 is the whole map, view is [x, y, width, height] in map units, and
 * moving is false once a move has finished, which is when to lay labels out again.
 * Returns { level, view, zoomTo(target, { pad, max, animate }), zoomBy(factor), reset(), stop() }.
 */
export function mapZoom(svg, { frame = svg.parentElement, layer = null, max = 8, margin = 0, controls = true, oneFinger = true, onZoom } = {}) {
  zooms.get(frame)?.stop();
  watchWheel();
  const root = layer || svg;
  const [X, Y, W, H] = svg.getAttribute("viewBox").trim().split(/[\s,]+/).map(Number);
  const home = [X, Y, W, H];
  let view = home, goal = home; // what shows, and where an animation is taking it
  let raf = 0, idle = 0, hintTimer = 0;

  // ---- the frame, its buttons and the hint
  const id = `bb-mapzoom-${++zoomCount}`;
  const added = [];
  const setAttr = (n, v) => { if (!frame.hasAttribute(n)) { frame.setAttribute(n, v); added.push(n); } };
  frame.classList.add("bb-mapzoom");
  svg.classList.add("bb-mapzoom__map");
  setAttr("tabindex", "0");
  setAttr("role", "group");
  if (!frame.hasAttribute("aria-label") && !frame.hasAttribute("aria-labelledby")) {
    const by = svg.getAttribute("aria-labelledby");
    by ? setAttr("aria-labelledby", by) : setAttr("aria-label", svg.getAttribute("aria-label") || "Map");
  }
  setAttr("aria-describedby", id);
  const extras = document.createElement("div");
  extras.className = "bb-mapzoom__extras";
  extras.innerHTML = `<p class="bb-sr-only" id="${id}">Plus and minus zoom the map, the arrow keys move it, 0 shows all of it.</p>` +
    `<p class="bb-mapzoom__hint" aria-hidden="true">Hold ${IS_MAC ? "⌘" : "Ctrl"} and scroll to zoom</p>` +
    (controls ? `<div class="bb-mapzoom__buttons" role="group" aria-label="Zoom">${ZOOM_BUTTONS.map(([k, label, d]) =>
      `<button type="button" class="bb-btn bb-btn--secondary bb-btn--icon bb-btn--sm" data-zoom="${k}" aria-label="${label}" title="${label}">${zoomIcon(d)}</button>`).join("")}</div>` : "");
  frame.append(extras);
  const hint = extras.querySelector(".bb-mapzoom__hint");
  const btn = Object.fromEntries([...extras.querySelectorAll("[data-zoom]")].map((b) => [b.dataset.zoom, b]));

  // ---- the view
  const width = (w) => Math.min(W, Math.max(W / max, w));
  /** The view of width w with its corner at x, y, moved back inside the map. */
  const fit = (x, y, w) => {
    const h = (w * H) / W, mx = margin * (W - w), my = margin * (H - h);
    return [Math.min(X + W - w + mx, Math.max(X - mx, x)), Math.min(Y + H - h + my, Math.max(Y - my, y)), w, h];
  };
  const zoomed = () => view[2] < W * 0.999;
  const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < b[2] * 1e-4);
  const unit = () => { // map units per screen pixel, for .bb-map__mark
    const a = root.getScreenCTM()?.a;
    if (a) svg.style.setProperty("--bb-map-k", +(1 / a).toPrecision(4));
  };
  let busy = false; // the last onZoom said moving
  const tell = (moving) => { busy = moving; onZoom?.({ level: W / view[2], view: [...view], moving }); };
  const draw = (v, moving) => {
    view = v;
    const z = W / v[2], n = (x) => +x.toFixed(4);
    if (layer) layer.setAttribute("transform", `translate(${n(X - v[0] * z)} ${n(Y - v[1] * z)}) scale(${n(z)})`);
    else svg.setAttribute("viewBox", v.map(n).join(" "));
    frame.classList.toggle("is-zoomed", zoomed());
    unit();
    tell(moving);
  };
  const buttons = () => {
    if (!controls) return;
    const off = { in: goal[2] <= (W / max) * 1.001, out: goal[2] >= W * 0.999, reset: goal[2] >= W * 0.999 };
    for (const [k, b] of Object.entries(btn)) {
      if (off[k] && document.activeElement === b) frame.focus({ preventScroll: true }); // a disabled button drops focus
      b.disabled = off[k];
    }
  };
  const halt = () => { cancelAnimationFrame(raf); clearTimeout(idle); goal = view; };
  /** Straight to a view, for a hand on the map. */
  const move = (v) => { halt(); goal = v; buttons(); draw(v, true); };
  /** To a view over ms, unless the reader asked for less motion. */
  const go = (to, ms) => {
    halt();
    goal = to;
    buttons();
    if (near(view, to)) { if (busy) tell(false); return; }
    if (!ms || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) { draw(to, false); return; }
    const from = view, t0 = performance.now(), dw = from[2] - to[2];
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms)), e = 1 - (1 - t) ** 3;
      if (t >= 1) { draw(to, false); return; }
      const w = from[2] * (to[2] / from[2]) ** e;
      const p = Math.abs(dw) < W * 1e-6 ? e : (from[2] - w) / dw; // zooms about one fixed point
      draw([from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p, w, (w * H) / W], true);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const about = (cx, cy, w) => fit(cx - w / 2, cy - (w * H) / W / 2, w);
  const zoomBy = (f, { animate = true } = {}) => go(about(goal[0] + goal[2] / 2, goal[1] + goal[3] / 2, width(goal[2] / f)), animate ? 250 : 0);
  const reset = ({ animate = true } = {}) => go(home, animate ? 400 : 0);

  /** The map-unit box around an element, whatever transforms sit between it and the map. */
  const boxOf = (el) => {
    const b = el.getBBox(), to = root.getScreenCTM(), from = el.getScreenCTM();
    if (!to?.a || !from) return null; // not drawn yet, or hidden
    const m = to.inverse().multiply(from);
    const pts = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => new DOMPoint(x, y).matrixTransform(m));
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  const boxesOf = (t) => {
    if (t == null) return [];
    if (typeof t === "string") { const el = svg.querySelector(`[data-id="${CSS.escape(t)}"]`); return el ? boxesOf(el) : []; }
    if (t instanceof Element) return [boxOf(t)].filter(Boolean);
    const list = [...t];
    if (list.length && list.every((v) => typeof v === "number")) return [list.length === 2 ? [...list, ...list] : list];
    return list.flatMap(boxesOf);
  };
  const zoomTo = (target, { pad = 0.1, max: most = max, animate = true } = {}) => {
    const all = boxesOf(target);
    if (!all.length) return false;
    const x0 = Math.min(...all.map((b) => b[0])), y0 = Math.min(...all.map((b) => b[1]));
    const x1 = Math.max(...all.map((b) => b[2])), y1 = Math.max(...all.map((b) => b[3]));
    const w = Math.max(x1 - x0, ((y1 - y0) * W) / H) / (1 - 2 * pad);
    go(about((x0 + x1) / 2, (y0 + y1) / 2, width(Math.max(w, W / most))), animate ? 600 : 0);
    return true;
  };

  // ---- a hand on the map
  const ac = new AbortController();
  const on = (target, types, fn, opts) => { for (const t of types.split(" ")) target.addEventListener(t, fn, { ...opts, signal: ac.signal }); };
  /** The map point under a screen point, and how far across and down the view it is (0 to 1). */
  const at = (x, y) => {
    const p = new DOMPoint(x, y).matrixTransform(root.getScreenCTM().inverse());
    return { x: p.x, y: p.y, fx: (p.x - view[0]) / view[2], fy: (p.y - view[1]) / view[3] };
  };
  /** The view of width w that keeps map point p at the place q is now. */
  const hold = (p, q, w) => fit(p.x - q.fx * w, p.y - q.fy * ((w * H) / W), w);
  let dragged = false; // a drag just happened, so the click that follows isn't one
  const dragging = (y) => {
    frame.classList.toggle("is-dragging", y);
    if (y) dragged = true;
    else {
      if (dragged) setTimeout(() => { dragged = false; });
      if (busy) tell(false); // a press can also stop an animation short
    }
  };
  on(svg, "click", (e) => { if (dragged) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true });

  on(svg, "wheel", (e) => {
    if (!e.ctrlKey && !e.metaKey) {
      if (!wheelFresh) return;
      hint.classList.add("is-on");
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => hint.classList.remove("is-on"), 1600);
      return;
    }
    e.preventDefault();
    hint.classList.remove("is-on");
    // A trackpad pinch arrives as Ctrl and a small scroll, so it counts for more than ⌘ and a real one.
    const dy = e.deltaY * (e.deltaMode ? 16 : 1);
    const p = at(e.clientX, e.clientY);
    move(hold(p, p, width(view[2] * 2 ** (e.ctrlKey ? Math.max(-50, Math.min(50, dy)) * 0.01 : dy * 0.002))));
    idle = setTimeout(() => tell(false), 160);
  }, { passive: false });

  // Mouse and pen. The pointer is captured only once it has moved, so a plain click still lands on the area.
  let press = null;
  on(svg, "pointerdown", (e) => {
    dragged = false;
    press = null;
    if (e.pointerType === "touch" || e.button || e.defaultPrevented || !zoomed()) return;
    halt();
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, p: at(e.clientX, e.clientY) };
  });
  on(svg, "pointermove", (e) => {
    if (!press || e.pointerId !== press.id) return;
    if (!(e.buttons & 1)) { press = null; dragging(false); return; }
    if (!dragged) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 5) return;
      dragging(true);
      try { svg.setPointerCapture(e.pointerId); } catch { /* the pointer has already gone */ }
    }
    move(hold(press.p, at(e.clientX, e.clientY), view[2]));
  });
  on(svg, "pointerup pointercancel", (e) => { if (press && e.pointerId === press.id) { press = null; dragging(false); } });

  // Fingers. Two always take the map; one does once it's zoomed in, unless the map can't go further that way.
  let grip = null;
  const fingers = (e) => {
    const ts = [...e.touches].filter((t) => svg.contains(t.target)), n = ts.length || 1;
    return { n: ts.length, x: ts.reduce((s, t) => s + t.clientX, 0) / n, y: ts.reduce((s, t) => s + t.clientY, 0) / n,
      d: ts.length > 1 ? Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY) : 0 };
  };
  on(svg, "touchstart touchend touchcancel", (e) => { // each time a finger lands or lifts, start again from those left
    const f = fingers(e), was = grip;
    if (e.type === "touchstart" && f.n > 1) e.preventDefault();
    grip = f.n > 1 || (f.n && oneFinger && zoomed()) ? { ...f, p: at(f.x, f.y), w: view[2], own: f.n > 1 } : null;
    if (grip) halt();
    if (grip?.own) dragging(true);
    else if (was) dragging(false);
  }, { passive: false });
  on(svg, "touchmove", (e) => {
    if (!grip) return;
    const f = fingers(e), dx = f.x - grip.x, dy = f.y - grip.y;
    if (!grip.own) {
      if (!dx && !dy) return;
      const far = fit(view[0] - dx * W, view[1] - dy * W, view[2]), axis = Math.abs(dx) > Math.abs(dy) ? 0 : 1;
      if (Math.abs(far[axis] - view[axis]) < view[2 + axis] * 0.02) { grip = null; return; } // at that edge: the page scrolls
      grip.own = true;
      dragging(true);
    }
    e.preventDefault();
    move(hold(grip.p, at(f.x, f.y), f.d && grip.d ? width((grip.w * grip.d) / f.d) : grip.w));
  }, { passive: false });

  // Safari reports a trackpad pinch as gesture events, not as Ctrl and a scroll.
  let pinch = null;
  on(svg, "gesturestart gesturechange gestureend", (e) => {
    if (grip) return; // fingers on a screen send these too
    e.preventDefault();
    if (e.type === "gesturestart") pinch = { p: at(e.clientX, e.clientY), w: view[2] };
    else if (pinch) move(hold(pinch.p, pinch.p, width(pinch.w / e.scale)));
    if (e.type === "gestureend" && pinch) { pinch = null; tell(false); }
  });

  // ---- keys and buttons
  const act = { in: () => zoomBy(2), out: () => zoomBy(0.5), reset };
  on(extras, "click", (e) => { const b = e.target.closest("[data-zoom]"); if (b) act[b.dataset.zoom](); });
  on(frame, "keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, select, textarea")) return;
    const key = { "+": "in", "=": "in", "-": "out", _: "out", 0: "reset" }[e.key];
    if (key) { e.preventDefault(); act[key](); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    const to = fit(goal[0] + d[0] * goal[2] * 0.15, goal[1] + d[1] * goal[3] * 0.15, goal[2]);
    if (near(goal, to)) return; // at that edge, or not zoomed in: the arrow scrolls the page
    e.preventDefault();
    go(to, 200);
  });

  const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(unit);
  ro?.observe(svg);
  unit();
  buttons();

  const api = {
    get level() { return W / view[2]; },
    get view() { return [...view]; },
    zoomTo, zoomBy, reset,
    stop() {
      halt();
      if (zoomed()) draw(home, false);
      clearTimeout(hintTimer);
      ac.abort();
      ro?.disconnect();
      extras.remove();
      frame.classList.remove("bb-mapzoom", "is-zoomed", "is-dragging");
      svg.classList.remove("bb-mapzoom__map");
      added.forEach((n) => frame.removeAttribute(n));
      if (zooms.get(frame) === api) zooms.delete(frame);
    },
  };
  zooms.set(frame, api);
  return api;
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

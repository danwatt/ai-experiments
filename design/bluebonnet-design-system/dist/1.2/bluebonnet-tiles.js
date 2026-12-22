// Bluebonnet 1.2 tile maps: MapLibre and Leaflet base layers in the map-* tokens.
// Typed in bluebonnet-tiles.d.ts. The controls, popups and attribution are styled by .bb-tilemap in
// bluebonnet.css: put that class on the map's container.
//
//   import { maplibreStyle, followTheme } from ".../dist/1.2/bluebonnet-tiles.js";
//   const map = new maplibregl.Map({ container: "map", style: await maplibreStyle(), center, zoom });
//   followTheme(map);   // recolor when the reader switches light and dark
//
//   import { leafletTiles } from ".../dist/1.2/bluebonnet-tiles.js";
//   leafletTiles(L, map);   // gray base under your layers, labels above them; swaps with the theme
//
//   import { leafletMap, leafletOutlines, leafletPoints } from ".../dist/1.2/bluebonnet-tiles.js";
//   const { map } = leafletMap(L, "map", { onBlankClick: () => pick(null) });   // tiles, scroll-zoom after a click
//   const bounds = leafletOutlines(L, outlineLayer, shapes);                     // district outlines, faded unless on
//   leafletPoints(L, pointLayer, schools, { latLng, radius, fill, selected, tip, onPick });

import { cssVar, floatingTip } from "./bluebonnet-report.js";

/** OpenFreeMap's Positron, a quiet OpenMapTiles style that maplibreStyle() recolors. No key needed. */
export const OPENFREEMAP = "https://tiles.openfreemap.org/styles/positron";

// ---------- token colors ----------
// MapLibre can't read CSS variables, so resolve each token to rgb() through a probe element.
function rgb(el, value) {
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;color:" + value;
  el.append(probe);
  const m = getComputedStyle(probe).color.match(/[\d.]+/g) || ["0", "0", "0"];
  probe.remove();
  return m.slice(0, 3).map(Number);
}
const css = ([r, g, b], a = 1) => (a < 1 ? `rgba(${r},${g},${b},${a})` : `rgb(${r},${g},${b})`);
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

/** The base-map colors the current theme gives `el`, as rgb() strings MapLibre can use. */
export function tileColors(el = document.documentElement) {
  const land = rgb(el, "var(--map-land)"), water = rgb(el, "var(--map-water)"), road = rgb(el, "var(--map-road)");
  const line = rgb(el, "var(--map-boundary)"), label = rgb(el, "var(--map-label)"), ink = rgb(el, "var(--ink)");
  return {
    land: css(land),
    landAlt: css(mix(land, line, 0.12)),   // parks, woods, built-up areas: a shade off the land
    building: css(mix(land, line, 0.2)),
    water: css(water),
    waterLabel: css(mix(water, label, 0.7)),
    road: css(road),
    roadMinor: css(mix(road, land, 0.25)),
    roadPath: css(mix(road, land, 0.55)),
    casing: css(mix(land, line, 0.45)),
    rail: css(mix(land, line, 0.55)),
    boundary: css(line),
    label: css(label),
    place: css(ink),
    halo: css(land, 0.85),
  };
}

// Which color each OpenMapTiles layer takes, by layer id. Ids not matched keep the style's own colors.
function paintFor(layer, c) {
  const id = layer.id, t = layer.type;
  if (t === "background") return { "background-color": c.land };
  if (t === "raster" || t === "hillshade") return null;
  if (t === "symbol") {
    if (/shield/.test(id)) return null; // black text on the style's own white shield, in both themes
    const text = /^water|waterway/.test(id) ? c.waterLabel : /^label_(city|town|village|country)/.test(id) ? c.place : c.label;
    return { "text-color": text, "text-halo-color": c.halo };
  }
  if (/^water$|^water_/.test(id) && t === "fill") return { "fill-color": c.water };
  if (/^waterway/.test(id)) return { "line-color": c.water };
  if (t === "fill" && /ice_shelf|glacier/.test(id)) return { "fill-color": c.land };
  if (/^building/.test(id)) return { "fill-color": c.building, "fill-outline-color": c.building };
  if (/^(park|landcover|landuse)/.test(id)) return { "fill-color": c.landAlt };
  if (/^boundary/.test(id)) return { "line-color": c.boundary };
  if (/dashline/.test(id)) return { "line-color": c.land };
  if (/^railway/.test(id)) return { "line-color": c.rail };
  if (/pier/.test(id)) return t === "fill" ? { "fill-color": c.land } : { "line-color": c.land };
  if (/casing/.test(id)) return { "line-color": c.casing };
  if (/subtle|tunnel/.test(id)) return { "line-color": c.roadMinor };
  if (/path/.test(id)) return { "line-color": c.roadPath };
  if (/minor|taxiway/.test(id)) return { "line-color": c.roadMinor };
  if (/^(highway|road|aeroway)/.test(id)) return t === "fill" ? { "fill-color": c.road } : { "line-color": c.road };
  return null;
}

function recolor(style, c) {
  for (const layer of style.layers) {
    const p = paintFor(layer, c);
    if (p) layer.paint = { ...(layer.paint || {}), ...p };
  }
  return style;
}

/**
 * A MapLibre style in the current theme's map tokens: fetches an OpenMapTiles style (OpenFreeMap's
 * Positron by default) and recolors land, water, roads, boundaries and labels. Pass the result as
 * `style` to new maplibregl.Map, then call followTheme(map) to keep it in step with the theme.
 */
export async function maplibreStyle({ url = OPENFREEMAP, el = document.documentElement } = {}) {
  const style = await (await fetch(url)).json();
  style.metadata = { ...(style.metadata || {}), "bluebonnet:tiles": true };
  return recolor(style, tileColors(el));
}

/** Call `fn` whenever the page's theme changes: the OS setting or a data-theme attribute on <html>.
 *  The same as onThemeChange() in bluebonnet-report.js (use that one elsewhere): this file keeps its own copy
 *  so it has no imports, and tools like race-map can inline it. */
export function onThemeChange(fn) {
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const key = () => { const r = document.documentElement; return r.getAttribute("data-theme") + r.getAttribute("data-palette") + mq.matches; };
  let last = key();
  const check = () => {
    const now = key();
    if (now !== last) { last = now; fn(); }
  };
  mq.addEventListener("change", check);
  const mo = new MutationObserver(check);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-palette", "class"] });
  return () => { mq.removeEventListener("change", check); mo.disconnect(); };
}

/**
 * Recolor a MapLibre map's base layers whenever the theme changes. Your own layers are left alone
 * (give them token colors yourself, through tileColors(), in the same callback: onChange(colors)).
 * Returns a function that stops following.
 */
export function followTheme(map, { el = document.documentElement, onChange } = {}) {
  const apply = () => {
    const c = tileColors(el);
    for (const layer of map.getStyle().layers) {
      const p = paintFor(layer, c);
      if (!p) continue;
      for (const [k, v] of Object.entries(p)) {
        try { map.setPaintProperty(layer.id, k, v); } catch { /* a layer the base style doesn't own */ }
      }
    }
    onChange?.(c);
  };
  return onThemeChange(apply);
}

// ---------- Leaflet ----------
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/";
const ESRI_ATTR = 'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors';
const isDark = (el) => {
  const t = el.getAttribute("data-theme");
  return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
};

/**
 * Esri's light or dark gray canvas for Leaflet, matching the theme: a base layer under your layers and,
 * with labels (default true), place names in a pane above them so markers never hide a city name.
 * Raster tiles can't take the token colors, so this picks the gray that sits closest to them and swaps
 * it when the theme changes. Returns { base, labels, stop() }.
 */
export function leafletTiles(L, map, { labels = true, maxZoom = 16, el = document.documentElement } = {}) {
  const url = (kind) => `${ESRI}World_${isDark(el) ? "Dark" : "Light"}_Gray_${kind}/MapServer/tile/{z}/{y}/{x}`;
  const base = L.tileLayer(url("Base"), { attribution: ESRI_ATTR, maxZoom }).addTo(map);
  let ref = null;
  if (labels) {
    if (!map.getPane("bbLabels")) {
      const pane = map.createPane("bbLabels");
      pane.style.zIndex = 650; pane.style.pointerEvents = "none";
    }
    ref = L.tileLayer(url("Reference"), { pane: "bbLabels", maxZoom }).addTo(map);
  }
  // setUrl() alone redraws at the map's raw zoom, so at a fractional zoom (zoomSnap < 1) Leaflet 1.9 asks for
  // tiles like z=10.75, which come back blank. Re-adding the layer makes it pick a whole tile zoom.
  const swap = (layer, u) => {
    layer.setUrl(u, true);
    if (map.hasLayer(layer)) { map.removeLayer(layer); layer.addTo(map); }
  };
  const stop = onThemeChange(() => { swap(base, url("Base")); base.bringToBack(); if (ref) swap(ref, url("Reference")); });
  return { base, labels: ref, stop };
}

// ---------- Leaflet maps, outlines and points ----------

// Leaflet draws SVG attributes, which can't read var(): turn "var(--ink)" or "--ink" into the computed color.
const color = (c, el) => {
  if (c == null) return c;
  const m = /^var\((--[\w-]+)\)$/.exec(c.trim());
  return m ? cssVar(m[1], el) : c.startsWith("--") ? cssVar(c, el) : c;
};

/**
 * A Leaflet map the Bluebonnet way: leafletTiles() under it, zoom buttons, quarter-step zoom, and scroll-wheel
 * zoom only after the reader clicks or focuses the map (so the page still scrolls past it). Without L (Leaflet
 * didn't load) it writes a .bb-empty note in el and returns null.
 *   const { map } = leafletMap(L, "map", { onBlankClick: () => select(null) });
 * onBlankClick: a click on the map itself, not on a marker. Other options go to L.map().
 * Returns { map, tiles }.
 */
export function leafletMap(L, el, { onBlankClick, tiles = true, labels = true, fallback = "The map couldn't load (it needs an internet connection for Leaflet and the base map). Everything else on the page still works.", ...opts } = {}) {
  const box = typeof el === "string" ? document.getElementById(el) : el;
  if (!L) { box.innerHTML = `<p class="bb-empty">${fallback}</p>`; return null; }
  const map = L.map(box, { zoomControl: true, scrollWheelZoom: false, attributionControl: true, zoomSnap: 0.25, ...opts });
  const t = tiles ? leafletTiles(L, map, { labels }) : null;
  if (onBlankClick) map.on("click", onBlankClick);
  map.getContainer().addEventListener("focus", () => map.scrollWheelZoom.enable());
  map.on("mouseout", () => map.scrollWheelZoom.disable());
  map.on("click", () => map.scrollWheelZoom.enable());
  return { map, tiles: t };
}

/**
 * Outlines (districts, service areas) into a layer group, cleared first. Each shape is { geometry, color, on }:
 * an "on" shape is drawn strong with a faint fill, the rest thin and faded. They never take the pointer.
 * Returns the bounds of the "on" shapes, for map.fitBounds(), or null.
 *   const b = leafletOutlines(L, layer, ids.map((d) => ({ geometry: D.bounds[d], color: "var(--chart-2)", on: d === picked })));
 * style(shape) adds to or overrides each shape's Leaflet path style.
 */
export function leafletOutlines(L, group, shapes, { style } = {}) {
  group.clearLayers();
  let bounds = null;
  for (const sh of shapes) {
    const c = color(sh.color ?? "var(--ink-muted)"), on = sh.on !== false;
    const g = L.geoJSON({ type: "Feature", geometry: sh.geometry }, {
      style: { color: c, weight: on ? 2.5 : 1, opacity: on ? 0.9 : 0.35, fillColor: c, fillOpacity: on ? 0.05 : 0, interactive: false, ...(style?.(sh) ?? {}) },
    }).addTo(group);
    if (on) { const b = g.getBounds(); if (b.isValid()) bounds = bounds ? bounds.extend(b) : L.latLngBounds(b.getSouthWest(), b.getNorthEast()); }
  }
  return bounds;
}

let pointTip = null;
/**
 * Circle markers into a layer group, cleared first, drawn in the order given (put the big ones first).
 *   leafletPoints(L, layer, list, { id: (s) => s.id, latLng: (s) => [s.lat, s.lon], radius: (s) => r(s.enr),
 *     fill: (s) => scale(s.v), selected: (s) => s.id === picked, tip: (s) => tipHTML({ … }), onPick: (s) => pick(s.id) })
 * fill may be a token ("var(--chart-1)"). A selected point gets an ink ring and comes to the front. tip is the
 * HTML for a floating .bb-tip (pass floating: to share the page's floatingTip()). onPick stops the click from
 * reaching the map, so onBlankClick in leafletMap() only sees clicks off the points.
 * Returns { markers, tip }: markers by id.
 */
export function leafletPoints(L, group, items, { id = (d) => d.id, latLng = (d) => [d.lat, d.lon], radius = () => 5, fill = () => "var(--chart-1)", selected = () => false, tip, onPick, floating, opacity = 0.9 } = {}) {
  group.clearLayers();
  const ft = tip ? (floating ?? (pointTip ??= floatingTip())) : null;
  const ink = color("--ink"), muted = color("--ink-muted"), markers = {};
  let front = null;
  for (const d of items) {
    const sel = selected(d);
    const mk = L.circleMarker(latLng(d), { radius: radius(d), fillColor: color(fill(d)), fillOpacity: opacity, color: sel ? ink : muted, weight: sel ? 3 : 0.8 }).addTo(group);
    if (ft) {
      mk.on("mouseover", (e) => ft.show(tip(d), e.originalEvent.clientX, e.originalEvent.clientY));
      mk.on("mousemove", (e) => ft.move(e.originalEvent.clientX, e.originalEvent.clientY));
      mk.on("mouseout", () => ft.hide());
    }
    if (onPick) mk.on("click", (e) => { L.DomEvent.stopPropagation(e); onPick(d); });
    markers[id(d)] = mk;
    if (sel) front = mk;
  }
  front?.bringToFront();
  return { markers, tip: ft };
}

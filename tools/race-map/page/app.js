// Race map page. Reads window.RACE, written by tools/race-map/race_map.py.
const R = window.RACE;
const U = R.units === "km" ? { m: 1000, one: "km", word: "kilometer", Word: "Km", plural: "km" } : { m: 1609.344, one: "mi", word: "mile", Word: "Mile", plural: "miles" };
const WALK_M_PER_MIN = 80; // about 3 mph
const DETOUR = 1.3; // straight line to walking distance
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const byKey = Object.fromEntries(R.courses.map((c) => [c.key, c]));
const LONG = (k) => byKey[k].long;

const PACES = R.units === "km"
  ? { lead: [[3, "3:00"], [3.5, "3:30"], [4, "4:00"], [4.5, "4:30"]], leadDefault: 3.5, tail: [[8, "8:00"], [9, "9:00"], [10.5, "10:30"], [12.5, "12:30"]], tailDefault: 10.5 }
  : { lead: [[5, "5:00"], [5.5, "5:30"], [6, "6:00"], [7, "7:00"]], leadDefault: 5.5, tail: [[13, "13:00"], [15, "15:00"], [17, "17:00"], [20, "20:00"]], tailDefault: 17 };

const hashCourse = new URLSearchParams(location.hash.slice(1)).get("course");
const state = { course: byKey[hashCourse] ? hashCourse : R.courses[0].key, lead: PACES.leadDefault, tail: PACES.tailDefault };

// ---------- time ----------
const toMin = (hhmm) => { const [h, m] = String(hhmm).split(":").map(Number); return h * 60 + (m || 0); };
function clock(t, suffix = false) {
  t = Math.round(t);
  const hh = Math.floor(t / 60) % 24, mm = t % 60;
  const s = `${hh % 12 === 0 ? 12 : hh % 12}:${String(mm).padStart(2, "0")}`;
  return suffix ? `${s} ${hh >= 12 ? "p.m." : "a.m."}` : s;
}
const units = (k) => byKey[k].official_m / U.m;
const hasTimes = (k) => !!byKey[k].start_time;
const startMin = (k) => toMin(byKey[k].start_time || "0:00");
const limit = (k) => byKey[k].time_limit;
const tailPace = (k) => (state.tail === "limit" ? limit(k) / units(k) : state.tail);
// Front runners slow with distance; the chosen pace is for a half marathon (Riegel, exponent 1.06).
const leadPace = (k) => state.lead * Math.pow(byKey[k].official_m / 21097.5, 0.06);
const leadAt = (k, u) => u * leadPace(k);
const tailAt = (k, u) => (limit(k) ? Math.min(u * tailPace(k), limit(k)) : u * tailPace(k));
function window_(k, a, b) {
  if (!hasTimes(k)) return ["", ""];
  const t0 = startMin(k) + leadAt(k, a), t1 = startMin(k) + tailAt(k, b);
  return [clock(t0, t0 >= 720 !== t1 >= 720), clock(t1, true)];
}
const span = (k, a, b) => (hasTimes(k) ? window_(k, a, b).join("–") : "—");
// End a sentence with one period: times already end in "a.m." or "p.m.".
const stop = (s) => (s.endsWith(".") ? s : s + ".");
const clearAt = (k, b) => startMin(k) + tailAt(k, b);
const walk = (m) => Math.max(1, Math.round((m * DETOUR) / WALK_M_PER_MIN));
const f1 = (x) => x.toFixed(1);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const DEFAULT_START = "Start / finish";
const feet = (m) => (R.units === "km" ? `${Math.round(m / 10) * 10} m` : `${Math.round((m * 3.281) / 10) * 10} ft`);

function streetName(n, hw, at) {
  if (!n.startsWith("Unnamed")) return n;
  if (/_link$/.test(hw || "")) return `Ramp near ${U.word} ${f1(at)}`;
  return `${n} near ${U.word} ${f1(at)}`;
}
function lotName(p) {
  if (p.name) return p.name;
  const t = p.type === "multi-storey" ? "Garage" : p.type === "underground" ? "Underground garage" : p.type === "surface" ? "Surface lot" : "Parking";
  return p.near ? `${t} off ${p.near}` : t;
}
function lotSpaces(p) {
  if (p.capacity) return `${p.capacity} spaces`;
  if (p.type === "surface" && p.area_m2) return `≈${Math.max(10, Math.round(p.area_m2 / 30 / 10) * 10)} spaces`;
  return "";
}
function mergeSpans(spans) {
  const out = [];
  for (const s of [...spans].sort((a, b) => a[0] - b[0])) {
    const last = out[out.length - 1];
    if (last && s[0] - last[1] <= 0.2) last[1] = Math.max(last[1], s[1]);
    else out.push([...s]);
  }
  return out;
}
const spansText = (spans) => spans.map(([a, b]) => (a === b ? f1(a) : `${f1(a)}–${f1(b)}`)).join(", ");

// ---------- static text ----------
function fmtDate(d) {
  if (!d) return "";
  const dt = new Date(`${d}T12:00:00`);
  return isNaN(dt) ? d : dt.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}
$("#kicker").innerHTML = [R.home ? `<a href="${esc(R.home)}">${esc(R.home_label || "Home")}</a>` : "", esc(R.place)].filter(Boolean).join(" · ");
$("#date").textContent = fmtDate(R.date) || "Race day";
$("#note").textContent = `Shaded area: ${R.units === "km" ? `${f1(R.corridor_m / 1000)} km` : R.corridor_m > 800 && R.corridor_m < 810 ? "half a mile" : `${f1(R.corridor_m / 1609.344)} miles`} either side of the course, the area pulled from OpenStreetMap. Tap a street, lot, park or crossing for details; lots and parks have directions for Google Maps, Apple Maps and Waze.`;
for (const id of ["closed-unit", "parks-unit"]) $(`#${id}`).textContent = id === "parks-unit" ? `Course ${U.plural}` : U.Word + (R.units === "km" ? "" : "s");
$("#cross-unit").textContent = U.Word;
document.querySelector("#h-parks + .sub").textContent = `Parks within ${R.walk_max_to_course} minutes' walk of some point on the course, and when runners go by. Course ${U.plural} are where the course passes within ${R.units === "km" ? "60 m" : "200 feet"}, or the nearest point on it.`;
if (R.courses.length < 2) { $("#course-control").hidden = true; $("#others-toggle").hidden = true; $("#clear-col").hidden = true; }
const limits = [...new Set(R.courses.map((c) => c.time_limit).filter(Boolean))];
$("#caveat").textContent = [
  "Nothing here comes from a city closure list. \"Streets the course runs on\" is read from the course line: every drivable street it follows is treated as closed and every street it crosses as blocked.",
  `Times are estimates from the paces above, not police schedules; barricades usually go up before the start${limits.length ? " and can stay until the course limit" : ""}.`,
  `${U.Word} markers are placed by distance along the line, stretched to the certified length, so they can sit a few dozen feet from the real signs.`,
  R.courses.filter((c) => c.start_time).length > 1 ? stop(`Start times: ${R.courses.filter((c) => c.start_time).map((c) => `${c.label} ${clock(toMin(c.start_time), true)}`).join(", ")}`) : "",
].filter(Boolean).join(" ");
$("#sources").innerHTML = [
  ...(R.sources || []).map(([label, url, meta]) => `<li>${url ? `<a href="${esc(url)}">${esc(label)}</a>` : esc(label)}.${meta ? ` <span class="bb-sources__meta">${esc(meta)}</span>` : ""}</li>`),
  `<li><a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, via the Overpass API. <span class="bb-sources__meta">Streets, parking, parks, stations${R.osm_timestamp ? `, as of ${R.osm_timestamp.slice(0, 10)}` : ""}. ODbL.</span></li>`,
  `<li>Base map: <a href="https://openfreemap.org">OpenFreeMap</a>, OpenMapTiles.</li>`,
].join("");

// ---------- controls ----------
function seg(root, items, value, onChange) {
  root.innerHTML = items.map(([v, t]) => `<button type="button" data-value="${esc(v)}" aria-pressed="${v === value}">${esc(t)}</button>`).join("");
  const btns = [...root.querySelectorAll("button")];
  const set = (v) => btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === v)));
  btns.forEach((b, i) => {
    b.addEventListener("click", () => { set(b.dataset.value); onChange(b.dataset.value); });
    b.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault(); const n = btns[(i + d + btns.length) % btns.length]; n.focus(); n.click();
    });
  });
}
seg($("#course"), R.courses.map((c) => [c.key, c.label]), state.course, (v) => {
  state.course = v;
  history.replaceState(null, "", v === R.courses[0].key ? location.pathname : `#course=${v}`);
  renderAll();
});
$("#lead").innerHTML = PACES.lead.map(([v, t]) => `<option value="${v}"${v === PACES.leadDefault ? " selected" : ""}>${t} / ${U.one}</option>`).join("");
$("#tail").innerHTML = PACES.tail.map(([v, t]) => `<option value="${v}"${v === PACES.tailDefault ? " selected" : ""}>${t} / ${U.one}</option>`).join("") + (limits.length ? `<option value="limit">Course limit</option>` : "");
$("#lead").addEventListener("change", (e) => { state.lead = +e.target.value; renderAll(); });
$("#tail").addEventListener("change", (e) => { state.tail = e.target.value === "limit" ? "limit" : +e.target.value; renderAll(); });
if (!R.courses.some((c) => c.start_time)) { $("#lead").closest(".bb-control").hidden = true; $("#tail").closest(".bb-control").hidden = true; }

// ---------- map ----------
const bbox = (pts) => pts.reduce(([[a, b], [c, d]], [x, y]) => [[Math.min(a, x), Math.min(b, y)], [Math.max(c, x), Math.max(d, y)]], [[180, 90], [-180, -90]]);
const map = new maplibregl.Map({
  container: "map",
  // OpenFreeMap's Positron in Bluebonnet's map tokens (BBTiles is bluebonnet-tiles.js, inlined by race_map.py).
  style: await BBTiles.maplibreStyle().catch(() => BBTiles.OPENFREEMAP),
  bounds: bbox(byKey[state.course].line),
  fitBoundsOptions: { padding: 30 },
  attributionControl: { compact: true },
  cooperativeGestures: matchMedia("(pointer: coarse)").matches,
});
window.raceMap = map;
map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
map.addControl(new maplibregl.ScaleControl({ unit: R.units === "km" ? "metric" : "imperial" }), "bottom-left");

const fc = (features) => ({ type: "FeatureCollection", features });
const pt = (ll, props) => ({ type: "Feature", geometry: { type: "Point", coordinates: ll }, properties: props });
const line = (coords, props) => ({ type: "Feature", geometry: { type: "LineString", coordinates: coords }, properties: props });
const poly = (p, props) => ({ type: "Feature", geometry: { type: "MultiPolygon", coordinates: p }, properties: props });

// Lots and parks within the walk limits for the course on show: {index: [min to course, min to start, course position, path]}.
const walkLots = () => byKey[state.course].walk_lots;
const walkParks = () => byKey[state.course].walk_parks;
const mins = (m) => `${Math.max(1, Math.round(m))} min`;
function lotsFC() {
  const st = byKey[state.course].lot_status, w = walkLots();
  return fc(R.parking.map((p, i) => [p, i]).filter(([, i]) => w[i]).map(([p, i]) => (p.poly ? poly(p.poly, { i, access: p.access, status: st[i] }) : pt(p.ll, { i, access: p.access, status: st[i] }))));
}
const parksFC = () => fc(R.parks.map((p, i) => [p, i]).filter(([, i]) => walkParks()[i]).map(([p, i]) => poly(p.poly, { i })));
function walksFC() {
  const f = [];
  for (const [i, w] of Object.entries(walkLots())) if (w[3]) f.push(line(w[3], { id: `lot-${i}`, kind: "lot" }));
  for (const [i, w] of Object.entries(walkParks())) if (w[3]) f.push(line(w[3], { id: `park-${i}`, kind: "park" }));
  return fc(f);
}
function highlightWalk(id) { if (map.getLayer("walk-hi")) map.setFilter("walk-hi", ["==", ["get", "id"], id || ""]); }
function courseFC(k) {
  const c = byKey[k];
  const ends = c.loop ? [pt(c.start, { label: "S", at: 0 })] : [pt(c.start, { label: "S", at: 0 }), pt(c.finish, { label: "F", at: -1 })];
  return {
    course: fc([line(c.line, { k })]),
    closed: fc(c.segments.filter((s) => s.kind === "road" || (s.kind === "service" && !s.name.startsWith("Unnamed driveway"))).map((s) => line(s.coords, { name: streetName(s.name, s.highway, s.from), from: s.from, to: s.to }))),
    markers: fc([...c.markers.map((m) => pt(m.ll, { label: String(m.at), at: m.at })), ...ends]),
    cross: fc(c.crossings.map((x) => pt(x.ll, { name: streetName(x.name, x.highway, x.at), at: x.at, kind: x.kind }))),
  };
}
const othersFC = () => fc(R.courses.filter((c) => c.key !== state.course).map((c) => line(c.line, { k: c.key })));

// Overlay colors come from the tokens, so they're read again when the theme changes (followTheme below).
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
function palette() {
  return {
    blue: css("--bluebonnet"), deep: css("--bluebonnet-deep"), red: css("--paintbrush"), gold: css("--firewheel"), wine: css("--winecup"),
    ink: css("--ink"), muted: css("--ink-muted"), surface: css("--surface-raised"), green: css("--chart-6"), line: css("--line-strong"), dark: isDark(),
  };
}
// The color paint of each overlay layer, by id.
function overlayPaint(C) {
  const lot = ["case", ["==", ["get", "access"], "official"], C.wine, ["==", ["get", "access"], "private"], C.line, ["==", ["get", "status"], "locked"], C.red, C.blue];
  return {
    mask: { "fill-color": C.ink, "fill-opacity": C.dark ? 0.25 : 0.07 }, "mask-edge": { "line-color": C.line },
    parks: { "fill-color": C.green }, "parks-edge": { "line-color": C.green },
    lots: { "fill-color": lot }, "lots-edge": { "line-color": lot }, "lots-pt": { "circle-color": lot, "circle-stroke-color": C.surface },
    walks: { "line-color": C.ink }, "walk-hi": { "line-color": C.wine }, others: { "line-color": C.muted }, closed: { "line-color": C.red },
    "course-casing": { "line-color": C.surface }, course: { "line-color": C.blue }, "course-arrows": { "text-color": C.surface },
    cross: { "circle-color": C.gold, "circle-stroke-color": C.ink },
    poi: { "circle-color": ["match", ["get", "kind"], "station", C.ink, "waypoint", C.wine, C.muted], "circle-stroke-color": C.surface },
    "poi-label": { "text-color": C.ink, "text-halo-color": C.surface },
    markers: { "circle-color": C.surface, "circle-stroke-color": C.deep }, "markers-label": { "text-color": C.deep },
  };
}

map.on("load", () => {
  $("#loading").remove();
  map.resize();
  map.fitBounds(bbox(byKey[state.course].line), { padding: { top: 30, bottom: 60, left: 30, right: 50 }, duration: 0 });
  const firstSymbol = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
  const P = overlayPaint(palette());
  const world = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
  map.addSource("mask", { type: "geojson", data: { type: "Feature", geometry: { type: "Polygon", coordinates: [world, R.corridor[0]] } } });
  map.addLayer({ id: "mask", type: "fill", source: "mask", paint: P.mask }, firstSymbol);
  map.addLayer({ id: "mask-edge", type: "line", source: "mask", paint: { ...P["mask-edge"], "line-width": 1, "line-dasharray": [3, 3] } }, firstSymbol);

  map.addSource("parks", { type: "geojson", data: parksFC() });
  map.addLayer({ id: "parks", type: "fill", source: "parks", paint: { ...P.parks, "fill-opacity": 0.22 } }, firstSymbol);
  map.addLayer({ id: "parks-edge", type: "line", source: "parks", paint: { ...P["parks-edge"], "line-width": 1, "line-opacity": 0.6 } }, firstSymbol);

  map.addSource("lots", { type: "geojson", data: lotsFC() });
  map.addLayer({ id: "lots", type: "fill", source: "lots", filter: ["==", ["geometry-type"], "Polygon"],
    paint: { ...P.lots, "fill-opacity": ["case", ["==", ["get", "access"], "private"], 0.18, 0.4] } }, firstSymbol);
  map.addLayer({ id: "lots-edge", type: "line", source: "lots", filter: ["==", ["geometry-type"], "Polygon"],
    paint: { ...P["lots-edge"], "line-width": ["case", ["==", ["get", "access"], "official"], 2.5, 1] } }, firstSymbol);
  map.addLayer({ id: "lots-pt", type: "circle", source: "lots", filter: ["==", ["geometry-type"], "Point"],
    paint: { ...P["lots-pt"], "circle-radius": ["case", ["==", ["get", "access"], "official"], 7, 4], "circle-stroke-width": 1.5 } });

  map.addSource("walks", { type: "geojson", data: walksFC() });
  map.addLayer({ id: "walks", type: "line", source: "walks", minzoom: 13, layout: { "line-cap": "round", "line-join": "round" },
    paint: { ...P.walks, "line-width": ["interpolate", ["linear"], ["zoom"], 13, 1, 17, 2.5], "line-dasharray": [1, 1.6], "line-opacity": 0.55 } });
  map.addLayer({ id: "walk-hi", type: "line", source: "walks", filter: ["==", ["get", "id"], ""], layout: { "line-cap": "round", "line-join": "round" },
    paint: { ...P["walk-hi"], "line-width": 4, "line-dasharray": [1, 1.2] } });

  map.addSource("others", { type: "geojson", data: othersFC() });
  map.addLayer({ id: "others", type: "line", source: "others", layout: { visibility: "none", "line-cap": "round" },
    paint: { ...P.others, "line-width": 2, "line-dasharray": [1.5, 1.5], "line-opacity": 0.8 } });

  const cf = courseFC(state.course);
  map.addSource("closed", { type: "geojson", data: cf.closed });
  map.addLayer({ id: "closed", type: "line", source: "closed", layout: { "line-cap": "round", "line-join": "round" },
    paint: { ...P.closed, "line-width": ["interpolate", ["linear"], ["zoom"], 12, 7, 16, 20], "line-opacity": 0.6 } });
  map.addSource("course", { type: "geojson", data: cf.course });
  map.addLayer({ id: "course-casing", type: "line", source: "course", layout: { "line-cap": "round", "line-join": "round" },
    paint: { ...P["course-casing"], "line-width": ["interpolate", ["linear"], ["zoom"], 12, 5, 16, 9] } });
  map.addLayer({ id: "course", type: "line", source: "course", layout: { "line-cap": "round", "line-join": "round" },
    paint: { ...P.course, "line-width": ["interpolate", ["linear"], ["zoom"], 12, 3, 16, 5] } });
  map.addLayer({ id: "course-arrows", type: "symbol", source: "course", minzoom: 13.5,
    layout: { "symbol-placement": "line", "symbol-spacing": 90, "text-field": "›", "text-size": 18, "text-font": ["Noto Sans Bold"], "text-keep-upright": false, "text-rotation-alignment": "map", "text-allow-overlap": true },
    paint: P["course-arrows"] });
  map.addSource("cross", { type: "geojson", data: cf.cross });
  map.addLayer({ id: "cross", type: "circle", source: "cross", filter: ["any", ["==", ["get", "kind"], "street"], [">=", ["zoom"], 15]],
    paint: { ...P.cross, "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, ["case", ["==", ["get", "kind"], "street"], 2.5, 1.5], 16, ["case", ["==", ["get", "kind"], "street"], 6, 3.5]],
      "circle-stroke-width": ["case", ["==", ["get", "kind"], "street"], 1, 0.5] } });

  map.addSource("poi", { type: "geojson", data: fc([
    ...R.stations.map((s) => pt(s.ll, { label: [s.network, s.name].filter(Boolean).join(" "), kind: "station" })),
    ...R.amenities.map((a) => pt(a.ll, { label: a.kind === "toilets" ? "Restroom" : a.kind === "drinking_water" ? "Water" : a.name || "Cafe", kind: a.kind })),
    ...R.waypoints.map((w) => pt(w.ll, { label: w.name, kind: "waypoint" })),
  ]) });
  map.addLayer({ id: "poi", type: "circle", source: "poi",
    paint: { ...P.poi, "circle-radius": ["match", ["get", "kind"], "station", 6, "waypoint", 5, 3.5], "circle-stroke-width": 1.5 } });
  map.addLayer({ id: "poi-label", type: "symbol", source: "poi", minzoom: 14,
    layout: { "text-field": ["get", "label"], "text-font": ["Noto Sans Regular"], "text-size": 11, "text-offset": [0, 1.1], "text-anchor": "top" },
    paint: { ...P["poi-label"], "text-halo-width": 1.5 } });

  map.addSource("markers", { type: "geojson", data: cf.markers });
  map.addLayer({ id: "markers", type: "circle", source: "markers",
    paint: { ...P.markers, "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 8, 16, 11], "circle-stroke-width": 2 } });
  map.addLayer({ id: "markers-label", type: "symbol", source: "markers",
    layout: { "text-field": ["get", "label"], "text-font": ["Noto Sans Bold"], "text-size": 11, "text-allow-overlap": true },
    paint: P["markers-label"] });

  // The base map recolors itself with the theme; the overlays follow from the same tokens.
  BBTiles.followTheme(map, { onChange: () => {
    for (const [id, paint] of Object.entries(overlayPaint(palette())))
      for (const [k, v] of Object.entries(paint)) map.setPaintProperty(id, k, v);
  } });
  wirePopups();
  applyLayers();
});

const LAYERS = { closed: ["closed"], cross: ["cross"], parking: ["lots", "lots-edge", "lots-pt"], parks: ["parks", "parks-edge"], others: ["others"], walks: ["walks", "walk-hi"] };
function applyLayers() {
  for (const cb of document.querySelectorAll("#layers input"))
    for (const id of LAYERS[cb.dataset.layer]) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", cb.checked ? "visible" : "none");
}
document.querySelectorAll("#layers input").forEach((cb) => cb.addEventListener("change", applyLayers));

let openPopup = null;
function popup(ll, html, anchor) {
  openPopup?.remove();
  openPopup = new maplibregl.Popup({ maxWidth: "290px", ...(anchor ? { anchor } : {}) }).setLngLat(ll).setHTML(html).addTo(map);
  return openPopup;
}
// Pan just enough that the whole popup is inside the map (tall popups on a phone).
function fitPopup() {
  const el = openPopup?.getElement();
  if (!el) return;
  const r = el.getBoundingClientRect(), m = map.getContainer().getBoundingClientRect(), pad = 10;
  const dx = r.left < m.left + pad ? r.left - m.left - pad : r.right > m.right - pad ? r.right - m.right + pad : 0;
  const dy = r.top < m.top + pad ? r.top - m.top - pad : r.bottom > m.bottom - pad ? r.bottom - m.bottom + pad : 0;
  if (dx || dy) map.panBy([dx, dy], { duration: 300 });
}
function lotHTML(p, i) {
  const st = byKey[state.course].lot_status[i];
  const acc = { official: esc(p.note || "Race parking."), public: "No access restriction in OpenStreetMap.", customers: "Customers only.", private: "Private." }[p.access];
  const stTxt = st === "locked" ? `<span class="bb-badge bb-badge--paintbrush">Boxed in</span> Every road out crosses the ${esc(LONG(state.course))} course.`
    : st === "free" ? `<span class="bb-badge bb-badge--bluebonnet">Free to leave</span> A road out avoids the course.` : "No road found nearby.";
  const w = walkLots()[i];
  return `<b>${esc(lotName(p))}</b>${p.type ? ` · ${esc(p.type.replace("-", " "))}` : ""}<p>${acc}${p.fee === "yes" ? " Fee." : ""}</p><p>${stTxt}</p><p>${walkText(w)} ${esc(lotSpaces(p))}</p>`;
}
// Directions in the phone's map apps. ll is [lng, lat].
// Icons: Simple Icons 16.41 (CC0), https://simpleicons.org
const NAV_ICONS = {
  google: "M19.527 4.799c1.212 2.608.937 5.678-.405 8.173-1.101 2.047-2.744 3.74-4.098 5.614-.619.858-1.244 1.75-1.669 2.727-.141.325-.263.658-.383.992-.121.333-.224.673-.34 1.008-.109.314-.236.684-.627.687h-.007c-.466-.001-.579-.53-.695-.887-.284-.874-.581-1.713-1.019-2.525-.51-.944-1.145-1.817-1.79-2.671L19.527 4.799zM8.545 7.705l-3.959 4.707c.724 1.54 1.821 2.863 2.871 4.18.247.31.494.622.737.936l4.984-5.925-.029.01c-1.741.601-3.691-.291-4.392-1.987a3.377 3.377 0 0 1-.209-.716c-.063-.437-.077-.761-.004-1.198l.001-.007zM5.492 3.149l-.003.004c-1.947 2.466-2.281 5.88-1.117 8.77l4.785-5.689-.058-.05-3.607-3.035zM14.661.436l-3.838 4.563a.295.295 0 0 1 .027-.01c1.6-.551 3.403.15 4.22 1.626.176.319.323.683.377 1.045.068.446.085.773.012 1.22l-.003.016 3.836-4.561A8.382 8.382 0 0 0 14.67.439l-.009-.003zM9.466 5.868L14.162.285l-.047-.012A8.31 8.31 0 0 0 11.986 0a8.439 8.439 0 0 0-6.169 2.766l-.016.018 3.665 3.084z",
  apple: "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701",
  waze: "M13.218 0C9.915 0 6.835 1.49 4.723 4.148c-1.515 1.913-2.31 4.272-2.31 6.706v1.739c0 .894-.62 1.738-1.862 1.813-.298.025-.547.224-.547.522-.05.82.82 2.31 2.012 3.502.82.844 1.788 1.515 2.832 2.036a3 3 0 0 0 2.955 3.528 2.966 2.966 0 0 0 2.931-2.385h2.509c.323 1.689 2.086 2.856 3.974 2.21 1.64-.546 2.36-2.409 1.763-3.924a12.84 12.84 0 0 0 1.838-1.465 10.73 10.73 0 0 0 3.18-7.65c0-2.882-1.118-5.589-3.155-7.625A10.899 10.899 0 0 0 13.218 0zm0 1.217c2.558 0 4.967.994 6.78 2.807a9.525 9.525 0 0 1 2.807 6.78A9.526 9.526 0 0 1 20 17.585a9.647 9.647 0 0 1-6.78 2.807h-2.46a3.008 3.008 0 0 0-2.93-2.41 3.03 3.03 0 0 0-2.534 1.367v.024a8.945 8.945 0 0 1-2.41-1.788c-.844-.844-1.316-1.614-1.515-2.11a2.858 2.858 0 0 0 1.441-.846 2.959 2.959 0 0 0 .795-2.036v-1.789c0-2.11.696-4.197 2.012-5.861 1.863-2.385 4.62-3.726 7.6-3.726zm-2.41 5.986a1.192 1.192 0 0 0-1.191 1.192 1.192 1.192 0 0 0 1.192 1.193A1.192 1.192 0 0 0 12 8.395a1.192 1.192 0 0 0-1.192-1.192zm7.204 0a1.192 1.192 0 0 0-1.192 1.192 1.192 1.192 0 0 0 1.192 1.193 1.192 1.192 0 0 0 1.192-1.193 1.192 1.192 0 0 0-1.192-1.192zm-7.377 4.769a.596.596 0 0 0-.546.845 4.813 4.813 0 0 0 4.346 2.757 4.77 4.77 0 0 0 4.347-2.757.596.596 0 0 0-.547-.845h-.025a.561.561 0 0 0-.521.348 3.59 3.59 0 0 1-3.254 2.061 3.591 3.591 0 0 1-3.254-2.061.64.64 0 0 0-.546-.348z",
};
function navLinks(ll, name) {
  const at = `${ll[1]},${ll[0]}`, q = encodeURIComponent(name || "");
  const links = [
    ["google", "Google Maps", `https://www.google.com/maps/dir/?api=1&destination=${at}&travelmode=driving`],
    ["apple", "Apple Maps", `https://maps.apple.com/?daddr=${at}&dirflg=d${q ? `&q=${q}` : ""}`],
    ["waze", "Waze", `https://waze.com/ul?ll=${at}&navigate=yes`],
  ];
  return `<div class="nav-links"><span>Directions</span>${links.map(([k, t, u]) =>
    `<a class="bb-btn bb-btn--secondary nav-${k}" href="${u}" target="_blank" rel="noopener" aria-label="Directions in ${t}" title="${t}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${NAV_ICONS[k]}"/></svg></a>`).join("")}</div>`;
}
function openLot(i, ll, anchor) {
  highlightWalk(`lot-${i}`);
  const p = R.parking[i];
  popup(ll || p.ll, lotHTML(p, i) + navLinks(p.go || p.ll, lotName(p)), anchor);
}
function openPark(i, ll, anchor) {
  const p = R.parks[i], w = walkParks()[i];
  const spans = mergeSpans(p.along[state.course] || []);
  highlightWalk(`park-${i}`);
  popup(ll || p.ll, `<b>${esc(p.name || "Park")}</b><p>${p.acres.toFixed(1)} acres. ${spans.length ? `On the course at ${U.word} ${spansText(spans)}.` : `${feet(p.to_course_m)} from the course.`}</p>${w ? `<p>${walkText(w)}</p>` : ""}${navLinks((w && w[4]) || p.ll, p.name)}`, anchor);
}
const walkText = (w) => `${w[1] != null ? `${mins(w[1])} walk to the start; ` : ""}${mins(w[0])} to the course at ${U.word} ${f1(w[2])}${w[3] ? " (dotted line)" : ""}.`;
function wirePopups() {
  let last = 0;
  const click = (id, fn) => {
    map.on("click", id, (e) => { const now = performance.now(); if (now - last < 50) return; last = now; fn(e.features[0], e.lngLat); });
    map.on("mouseenter", id, () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", id, () => (map.getCanvas().style.cursor = ""));
  };
  const k = () => state.course;
  click("markers", (f, ll) => {
    const at = f.properties.at, c = byKey[k()];
    if (at === 0) return popup(ll, `<b>${c.loop ? "Start and finish" : "Start"}</b><p>${esc(cap(R.start_label === DEFAULT_START ? "" : R.start_label))}${R.start_address ? `, ${esc(R.start_address)}` : ""}.${hasTimes(k()) ? stop(` The ${esc(c.long)} starts at ${clock(startMin(k()), true)}`) : ""}</p>`);
    if (at === -1) return popup(ll, `<b>Finish</b>`);
    const [a, b] = window_(k(), at, at);
    popup(ll, `<b>${U.Word} ${at}</b>${hasTimes(k()) ? `<p>Front runners about ${a}, last finishers about ${b}.</p>` : ""}`);
  });
  click("cross", (f, ll) => popup(ll, `<b>${esc(f.properties.name)}</b><p>Crosses the course at ${U.word} ${f1(f.properties.at)}.${hasTimes(k()) ? stop(` Runners pass from about ${span(k(), f.properties.at, f.properties.at)}`) : ""}</p>`));
  click("closed", (f, ll) => popup(ll, `<b>${esc(f.properties.name)}</b><p>On the course, ${U.plural} ${f1(f.properties.from)}–${f1(f.properties.to)}.${hasTimes(k()) ? stop(` Runners on it from about ${span(k(), f.properties.from, f.properties.to)}`) : ""}</p>`));
  for (const id of ["lots", "lots-pt"]) click(id, (f, ll) => { openLot(f.properties.i, ll); fitPopup(); });
  click("parks", (f, ll) => { openPark(f.properties.i, ll); fitPopup(); });
  click("poi", (f, ll) => popup(ll, `<b>${esc(f.properties.label)}</b>`));
}

// ---------- panels ----------
function fly(ll, z = 16, offset = [0, 0]) { map.flyTo({ center: ll, zoom: z, duration: 900, offset }); $(".bb-stage").scrollIntoView({ behavior: "smooth", block: "center" }); }
document.addEventListener("click", (e) => {
  const tr = e.target.closest("tr[data-fly]");
  if (!tr) return;
  const ll = tr.dataset.fly.split(",").map(Number);
  const [kind, i] = (tr.dataset.walk || "").split("-");
  if (kind !== "lot" && kind !== "park") { highlightWalk(null); return fly(ll); }
  // Put the place low in the map with its popup above it, so the directions buttons show on a phone.
  fly(ll, 16, [0, map.getContainer().clientHeight * 0.32]);
  (kind === "lot" ? openLot : openPark)(+i, ll, "bottom");
});
// Rows are tab stops (tabindex in the markup); Enter or Space acts like a click.
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("tr[data-fly]")) { e.preventDefault(); e.target.click(); }
});

function renderFacts() {
  const k = state.course, c = byKey[k];
  const sum = (f) => c.segments.filter(f).reduce((t, s) => t + s.to - s.from, 0);
  const roadU = sum((s) => s.kind !== "trail"), trailU = sum((s) => s.kind === "trail");
  const official = R.parking.find((p) => p.official);
  const locked = c.lot_status.filter((s, i) => s === "locked" && R.parking[i].access !== "private" && c.walk_lots[i]).length;
  const facts = [
    ["Start", hasTimes(k) ? clock(startMin(k), true) : "—", cap(R.start_label)],
    ["Distance", `${f1(units(k))} ${U.one}`, `${f1(roadU)} ${U.one} on streets, ${f1(trailU)} on trail or walkway`],
    hasTimes(k) ? ["Finish window", span(k, units(k), units(k)), "at the paces chosen above"] : null,
    limit(k) && hasTimes(k) ? ["Course closes", clock(startMin(k) + limit(k), true), `${Math.floor(limit(k) / 60)} h ${limit(k) % 60} min after the start`] : null,
    official ? ["Race parking", official.name || "See map", official.note || ""] : null,
    ["Boxed-in lots", String(locked), "of the lots on the map, no way out mid-race"],
  ].filter(Boolean);
  $("#facts").innerHTML = facts.map(([t, v, s]) => `<div><dt>${t}</dt><dd>${esc(v)}</dd><dd class="bb-facts__note">${esc(s)}</dd></div>`).join("");
}

function renderClosed() {
  const k = state.course, c = byKey[k];
  const rows = c.closed.map((r) => {
    const passes = mergeSpans(r.passes);
    const first = passes[0][0], lastU = passes[passes.length - 1][1];
    let clear = 0;
    if (!r.name.startsWith("Unnamed")) for (const cc of R.courses) {
      const same = cc.closed.find((x) => x.name === r.name);
      if (same && cc.start_time) clear = Math.max(clear, clearAt(cc.key, Math.max(...same.passes.map((p) => p[1]))));
    }
    if (!clear && hasTimes(k)) clear = clearAt(k, lastU);
    const seg = c.segments.find((s) => s.name === r.name && Math.abs(s.from - first) < 0.05) || c.segments.find((s) => s.name === r.name);
    const ll = seg.coords[Math.floor(seg.coords.length / 2)];
    return { first, html: `<tr tabindex="0" data-fly="${ll}"><td>${esc(streetName(r.name, r.highway, first))}</td><td class="bb-num">${spansText(passes)}</td><td class="bb-num">${span(k, first, lastU)}</td>${R.courses.length > 1 ? `<td class="bb-num bb-hide-sm">${clear ? clock(clear, true) : "—"}</td>` : ""}</tr>` };
  }).sort((a, b) => a.first - b.first);
  $("#closed tbody").innerHTML = rows.map((r) => r.html).join("") || `<tr><td colspan="4">The course doesn't follow any drivable street.</td></tr>`;
  const trailU = c.segments.filter((s) => s.kind === "trail").reduce((t, s) => t + s.to - s.from, 0);
  const trailNames = c.trails.map(([n]) => n);
  $("#closed-sub").textContent = `Drivable streets under the ${c.long} course, in course order.` +
    (trailU > 0.05 ? ` The other ${f1(trailU)} ${U.plural} are on ${trailNames.length ? trailNames.slice(0, 2).join(" and ") + (trailNames.length > 2 ? " and other paths" : "") : "trails and walkways"}, closed to cars anyway.` : "") +
    (R.courses.length > 1 ? ` "All races clear" is when the last finisher of any distance should have left that street.` : "");
}

function renderCross() {
  const k = state.course, c = byKey[k];
  const rows = c.crossings.filter((x) => x.kind === "street");
  $("#cross tbody").innerHTML = rows.map((x) => `<tr tabindex="0" data-fly="${x.ll}"><td>${esc(streetName(x.name, x.highway, x.at))}</td><td class="bb-num">${f1(x.at)}</td><td class="bb-num">${span(k, x.at, x.at)}</td></tr>`).join("") || `<tr><td colspan="3">None</td></tr>`;
  const dw = c.crossings.length - rows.length;
  if (dw) $("#cross tbody").insertAdjacentHTML("beforeend", `<tr><td colspan="3"><small>Plus ${dw} driveways and parking-lot entrances (small dots on the map when zoomed in).</small></td></tr>`);
}

function renderParking() {
  const k = state.course, st = byKey[k].lot_status, w = walkLots();
  const lots = R.parking.map((p, i) => ({ p, i, st: st[i], w: w[i] })).filter((r) => r.w && r.p.access !== "private");
  const score = (r) => (r.p.official ? -1e6 : 0) + (r.st === "locked" ? 1e4 : 0) + (r.p.access === "customers" ? 5 : 0) + r.w[1];
  lots.sort((a, b) => score(a) - score(b));
  $("#parking tbody").innerHTML = lots.map(({ p, i, st, w }) => {
    const tags = [p.official ? `<span class="bb-badge bb-badge--winecup">Race parking</span>` : "", p.access === "customers" ? `<span class="bb-badge bb-badge--neutral">Customers</span>` : ""].join(" ");
    const sub = [p.type?.replace("-", " "), lotSpaces(p), p.fee === "yes" ? "fee" : ""].filter(Boolean).join(" · ");
    return `<tr tabindex="0" data-fly="${p.ll}" data-walk="lot-${i}"><td>${esc(lotName(p))} ${tags}${sub ? `<br><small>${esc(sub)}</small>` : ""}</td><td class="bb-num">${mins(w[1])}</td><td class="bb-num">${mins(w[0])}<br><small>${U.one} ${f1(w[2])}</small></td><td>${st === "locked" ? `<span class="bb-badge bb-badge--paintbrush">Boxed in</span>` : st === "free" ? `<span class="bb-badge bb-badge--bluebonnet">Free to leave</span>` : "—"}</td></tr>`;
  }).join("") || `<tr><td colspan="4">No lots within the walk limits.</td></tr>`;
  const startLim = R.walk_max_to_start ? ` and ${R.walk_max_to_start} of the start` : "";
  $("#park-sub").textContent = `Lots within ${R.walk_max_to_course} minutes' walk of some point on the course${startLim}, by the shortest path on mapped streets and footpaths at ${walkSpeed()}.${R.parking.some((p) => p.official) ? " Race parking first," : ""} then lots you can still drive out of while the ${byKey[k].long} is running, then lots boxed in by the course (red on the map), each by walk to the start. Private lots are on the map in gray but not listed. Lots with no access tag in OpenStreetMap may still be signed for tenants.`;
}
const walkSpeed = () => (R.units === "km" ? `${f1(R.walk_m_per_min * 60 / 1000)} km/h` : `${f1(R.walk_m_per_min * 60 / 1609.344)} mph`);

function renderParks() {
  const k = state.course, w = walkParks();
  const rows = R.parks.map((p, i) => ({ p, i, w: w[i], spans: mergeSpans(p.along[k] || []) })).filter((r) => r.w)
    .sort((a, b) => (a.spans[0]?.[0] ?? a.w[2]) - (b.spans[0]?.[0] ?? b.w[2]));
  $("#parks tbody").innerHTML = rows.map(({ p, i, w, spans }) => {
    const a0 = spans.length ? spans[0][0] : w[2], b0 = spans.length ? spans[spans.length - 1][1] : w[2];
    return `<tr tabindex="0" data-fly="${p.ll}" data-walk="park-${i}"><td>${esc(p.name || (p.leisure === "dog_park" ? "Dog park" : "Unnamed park"))}<br><small>${p.acres.toFixed(1)} acres${w[1] != null ? ` · ${mins(w[1])} from the start` : ""}</small></td><td class="bb-num">${spans.length ? spansText(spans) : `${f1(w[2])}<br><small>${mins(w[0])} walk</small>`}</td><td class="bb-num">${span(k, a0, b0)}</td></tr>`;
  }).join("") || `<tr><td colspan="3">None within the walk limits.</td></tr>`;
  $("#transit").innerHTML = R.stations.length
    ? R.stations.sort((a, b) => a.to_start_m - b.to_start_m).map((s) => `<p><b>${esc([s.network, s.name].filter(Boolean).join(" "))}</b>${s.kind && s.kind !== "station" ? ` (${esc(s.kind.replace("_", " "))})` : ""}: ${walk(s.to_start_m)} min walk to the start, ${feet(s.to_course_m)} from the course.</p>`).join("") + `<p class="sub">Check the transit agency's race-day schedule; early weekend service can be thin.</p>`
    : `<p class="sub">No rail stations within the shaded area.</p>`;
}

function renderLegend() {
  const items = [
    ["line", "var(--bluebonnet)", `${byKey[state.course].long} course`], ["line", "var(--paintbrush)", "Street closed"], ["dot", "var(--firewheel)", "Crossing blocked"],
    ["square", "var(--bluebonnet)", "Lot, free to leave"], ["square", "var(--paintbrush)", "Lot, boxed in"],
    R.parking.some((p) => p.official) ? ["square", "var(--winecup)", "Race parking"] : null, ["square", "var(--chart-6)", "Park"], ["dash", "var(--ink)", "Walk to course"],
  ].filter(Boolean);
  $("#legend").innerHTML = `<ul class="bb-legend__items">${items.map(([s, c, t]) => `<li class="bb-legend__item"><span class="bb-legend__swatch bb-legend__swatch--${s}" style="--bb-swatch:${c};${s === "line" ? "border-top-width:4px" : ""}"></span>${esc(t)}</li>`).join("")}</ul>`;
}

function autoDek(c) {
  const sum = (f) => c.segments.filter(f).reduce((t, s) => t + s.to - s.from, 0);
  const road = sum((s) => s.kind !== "trail"), trail = sum((s) => s.kind === "trail");
  const where = R.start_label && R.start_label !== DEFAULT_START ? ` at ${R.start_label}` : "";
  const trails = c.trails.length ? c.trails.slice(0, 2).map(([n]) => n).join(" and ") : "trails and walkways";
  const lead = where ? `${cap(c.long)} ${c.loop ? "loop, starting and finishing" : "course, starting"}${where}` : `${cap(c.long)} ${c.loop ? "loop" : "course"}`;
  return `${lead}: ${f1(road)} ${U.one} on streets` +
    (trail > 0.05 ? ` and ${f1(trail)} ${U.one} on ${trails}.` : ".");
}

function renderAll() {
  const c = byKey[state.course];
  $("#headline").textContent = R.courses.length > 1 ? `${R.name}: ${c.long} course, closed streets and parking` : `${R.name}: course, closed streets and parking`;
  document.title = `${R.name} · ${c.long} · course, closures and parking`;
  $("#dek").textContent = R.about || autoDek(c);
  renderFacts(); renderClosed(); renderCross(); renderParking(); renderParks(); renderLegend();
  if (map.getSource("course")) {
    const cf = courseFC(state.course);
    for (const id of ["course", "closed", "markers", "cross"]) map.getSource(id).setData(cf[id]);
    map.getSource("lots").setData(lotsFC());
    map.getSource("parks").setData(parksFC());
    map.getSource("walks").setData(walksFC());
    highlightWalk(null);
    map.getSource("others").setData(othersFC());
  }
}
renderAll();

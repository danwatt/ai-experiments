// Bluebonnet 1.2 · helpers for hand-drawn <canvas> graphics (the narrated explainers): a stage that keeps the
// canvas sharp and sized, the color and font tokens as canvas strings, text with a halo, shapes (paths, dots, lines,
// cards, text panels, status pills), views that fit map coordinates into the stage, and easing for timelines.
//   import { canvasStage, canvasColors, canvasText, span } from "…/dist/1.2/bluebonnet-canvas.js";

// ---------- easing and timing
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
/** 0 before a, 1 after b, linear between: how far t is through [a, b]. */
export const ramp = (t, a, b) => clamp((t - a) / (b - a));
/** Smoothstep: ease in and out, input clamped to 0–1. */
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
/** Eased progress through [a, b]: span(t, 2, 3) is 0 until 2 s, 1 after 3 s. */
export const span = (t, a, b, ease = smooth) => ease(ramp(t, a, b));

// ---------- colors and fonts
/** A hex color (#rgb or #rrggbb) at alpha a, as rgba(); a is clamped to 0–1. */
export function rgba(hex, a = 1) {
  let h = String(hex).trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${clamp(a)})`;
}
let palette = null;
/**
 * The color tokens a canvas needs, read now (call it again after a theme change): surface, raised, sunken, line,
 * lineStrong, ink, muted, blue, blueDeep, blueSoft, onBlue, paint, fire, onFire, wine, success, successSoft, warning,
 * danger, dangerSoft; dark (the page's color-scheme); fonts { display, body, mono } from the font tokens.
 * Fills and returns target, so a page can keep one object: const C = canvasColors(); … canvasColors(C).
 */
export function canvasColors(target = {}) {
  const cs = getComputedStyle(document.documentElement), v = (n, f = "") => cs.getPropertyValue("--" + n).trim() || f;
  palette = Object.assign(target, {
    surface: v("surface"), raised: v("surface-raised"), sunken: v("surface-sunken"), line: v("line"), lineStrong: v("line-strong"),
    ink: v("ink"), muted: v("ink-muted"), blue: v("bluebonnet"), blueDeep: v("bluebonnet-deep"), blueSoft: v("bluebonnet-soft"),
    onBlue: v("on-bluebonnet"), paint: v("paintbrush"), fire: v("firewheel"), onFire: v("on-firewheel"), wine: v("winecup"),
    success: v("success"), successSoft: v("success-soft"), warning: v("warning"), danger: v("danger"), dangerSoft: v("danger-soft"),
    dark: cs.getPropertyValue("color-scheme").trim() === "dark",
    fonts: { display: v("font-display", "Georgia, serif"), body: v("font-ui", "system-ui, sans-serif"), mono: v("font-mono", "ui-monospace, Menlo, monospace") },
  });
  return target;
}
/** Set ctx.font from the font tokens: fam is display, body (the UI face) or mono. */
export function canvasFont(ctx, size, weight = 400, fam = "body") {
  const f = (palette || canvasColors()).fonts;
  ctx.font = `${weight || 400} ${size}px ${f[fam] || f.body}`;
}
/**
 * Draw one line of text: { size = 13, weight, fam, color (default ink), align, base (textBaseline), spacing
 * (letter-spacing in px), halo (a color drawn behind the letters, so labels read over lines and fills),
 * haloWidth = 4 }.
 */
export function canvasText(ctx, s, x, y, o = {}) {
  canvasFont(ctx, o.size || 13, o.weight || 400, o.fam);
  ctx.fillStyle = o.color || (palette || canvasColors()).ink;
  ctx.textAlign = o.align || "left";
  ctx.textBaseline = o.base || "alphabetic";
  if (o.spacing) ctx.letterSpacing = o.spacing + "px";
  if (o.halo) { ctx.lineWidth = o.haloWidth || 4; ctx.strokeStyle = o.halo; ctx.lineJoin = "round"; ctx.strokeText(s, x, y); }
  ctx.fillText(s, x, y);
  if (o.spacing) ctx.letterSpacing = "0px";
}

// ---------- shapes
/** Trace a polyline or polygon (points as [x, y]) as the current path; at(p) maps each point (to the stage, a view). */
export function canvasPath(ctx, pts, { closed = false, at } = {}) {
  ctx.beginPath();
  pts.forEach((p, i) => { const [x, y] = at ? at(p) : p; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  if (closed) ctx.closePath();
}
/** A circle at (x, y): filled, stroked, or both. */
export function canvasDot(ctx, x, y, r, { fill, stroke, lineWidth = 2 } = {}) {
  ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}
/** A straight line from a to b ([x, y]); dash is a setLineDash() array. */
export function canvasLine(ctx, a, b, { stroke, width = 1, dash } = {}) {
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  ctx.strokeStyle = stroke || (palette || canvasColors()).ink; ctx.lineWidth = width;
  ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
}
/**
 * A card: a rounded rectangle on surface-raised with a line border and, by default, the token shadow (darker in
 * dark mode). k scales the radius, border and shadow (CSS px per unit when drawing in stage pixels).
 */
export function canvasCard(ctx, x, y, w, h, { radius = 8, fill, stroke, shadow = true, k = 1 } = {}) {
  const C = palette || canvasColors();
  ctx.save();
  if (shadow) { ctx.shadowColor = C.dark ? "rgba(0,0,0,.45)" : "rgba(27,33,64,.14)"; ctx.shadowBlur = 18 * k; ctx.shadowOffsetY = 4 * k; }
  ctx.beginPath(); ctx.roundRect(x, y, w, h, radius * k);
  if (fill !== null) { ctx.fillStyle = fill || C.raised; ctx.fill(); }
  ctx.shadowColor = "transparent";
  if (stroke !== null) { ctx.strokeStyle = stroke || C.line; ctx.lineWidth = k; ctx.stroke(); }
  ctx.restore();
}
/**
 * A card of text rows, top-left at (x, y), w wide; returns its height. A row: { t, size = 13, weight, fam, color,
 * lh (line height, default 1.55 × size), indent, a (its own alpha), right (a value at the right edge) with rweight,
 * rfam, rcolor }. alpha fades the whole panel; k scales sizes (CSS px per unit).
 */
export function canvasPanel(ctx, x, y, w, rows, { alpha = 1, k = 1, pad = 14, radius = 8, border } = {}) {
  if (alpha <= 0.001) return 0;
  const C = palette || canvasColors(), P = pad * k;
  const lhOf = (r) => (r.lh || (r.size || 13) * 1.55) * k;
  const h = P * 2 + rows.reduce((s, r) => s + lhOf(r), 0);
  ctx.save();
  ctx.globalAlpha *= alpha;
  canvasCard(ctx, x, y, w, h, { radius, stroke: border, k });
  let yy = y + P;
  for (const r of rows) {
    const lh = lhOf(r);
    if (r.t && (r.a === undefined || r.a > 0)) {
      ctx.globalAlpha = alpha * (r.a === undefined ? 1 : r.a);
      canvasText(ctx, r.t, x + P + (r.indent || 0) * k, yy + lh * 0.72, { size: (r.size || 13) * k, weight: r.weight || 400, fam: r.fam || "body", color: r.color || C.ink });
      if (r.right) canvasText(ctx, r.right, x + w - P, yy + lh * 0.72, { size: (r.size || 13) * k, weight: r.rweight || 600, fam: r.rfam || r.fam || "body", color: r.rcolor || r.color || C.ink, align: "right" });
    }
    yy += lh;
  }
  ctx.restore();
  return h;
}
/**
 * A status pill centered on (x, y): a dot and a word on a soft ground. tone: danger, success, neutral or blue.
 * alpha fades it.
 */
export function canvasPill(ctx, x, y, label, { tone = "neutral", size = 20, alpha = 1 } = {}) {
  const C = palette || canvasColors();
  const [ground, ink] = { danger: [C.dangerSoft, C.danger], success: [C.successSoft, C.success], neutral: [C.raised, C.muted], blue: [C.blueSoft, C.blue] }[tone];
  ctx.save(); ctx.globalAlpha *= alpha;
  canvasFont(ctx, size, 600);
  const w = ctx.measureText(label).width + size * 2.5, h = size * 1.8;
  ctx.fillStyle = ground;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = rgba(ink, 0.5); ctx.lineWidth = 1.5; ctx.stroke();
  canvasDot(ctx, x - w / 2 + size, y, size / 4, { fill: ink });
  canvasText(ctx, label, x - w / 2 + size * 1.7, y + 1, { size, weight: 600, color: ink, base: "middle" });
  ctx.restore();
}

// ---------- views: fitting map coordinates into the stage
/** The bounding box of [x, y] points: { x0, y0, x1, y1, cx, cy, w, h }. */
export function bounds(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  return { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}
/**
 * A view that fits bounds b into the stage rectangle [x0, y0, x1, y1], centered: { cx, cy, s, ox, oy } (a map point
 * c lands at ox + (c − cx) × s). max caps the scale.
 *   const FULL = fitView(bounds(pts), [120, 110, 1480, 870]), T = project(lerpView(FULL, ZOOM, t));
 */
export function fitView(b, [x0, y0, x1, y1], { max = Infinity } = {}) {
  return { cx: b.cx, cy: b.cy, s: Math.min(max, (x1 - x0) / b.w, (y1 - y0) / b.h), ox: (x0 + x1) / 2, oy: (y0 + y1) / 2 };
}
/** Between two views, t from 0 to 1 (ease t first for a camera move). */
export const lerpView = (a, b, t) => ({ cx: lerp(a.cx, b.cx, t), cy: lerp(a.cy, b.cy, t), s: lerp(a.s, b.s, t), ox: lerp(a.ox, b.ox, t), oy: lerp(a.oy, b.oy, t) });
/** The point mapper for a view: project(view)([x, y]) → stage [x, y]. */
export const project = (v) => (p) => [v.ox + (p[0] - v.cx) * v.s, v.oy + (p[1] - v.cy) * v.s];

// ---------- the stage
/**
 * Keep a canvas sized to its box at the screen's pixel density (capped at maxDpr = 2), with a design space of
 * width × height units fitted into it: fit "contain" (default; centered, whole space in view) or "width" (scaled to
 * the box's width, from the top left).
 *   const st = canvasStage(cv, { width: 1600, height: 900, onResize: draw });
 *   ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);   then st.X(x), st.Y(y) are CSS pixels, or
 *   ctx.setTransform(st.k, 0, 0, st.k, st.ox * st.dpr, st.oy * st.dpr);   to draw in design units (k = scale × dpr).
 * Live fields: ctx, dpr, w and h (the box in CSS px), scale (CSS px per unit), ox, oy, k. extra canvases (offscreen
 * buffers) get the same pixel size. onResize(st) runs when the box changes size and once the web fonts load.
 */
export function canvasStage(canvas, { width, height, fit = "contain", maxDpr = 2, extra = [], observe = canvas, onResize } = {}) {
  const st = {
    canvas, ctx: canvas.getContext("2d"), dpr: 1, w: 0, h: 0, scale: 1, ox: 0, oy: 0, k: 1,
    X: (x) => st.ox + x * st.scale, Y: (y) => st.oy + y * st.scale,
    measure() {
      const r = canvas.getBoundingClientRect();
      st.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      st.w = r.width; st.h = r.height;
      for (const c of [canvas, ...extra]) { c.width = Math.round(st.w * st.dpr); c.height = Math.round(st.h * st.dpr); }
      st.scale = fit === "width" || !height ? st.w / width : Math.min(st.w / width, st.h / height);
      st.ox = fit === "width" ? 0 : (st.w - width * st.scale) / 2;
      st.oy = fit === "width" || !height ? 0 : (st.h - height * st.scale) / 2;
      st.k = st.scale * st.dpr;
      return st;
    },
    resize() { st.measure(); onResize?.(st); },
  };
  st.measure();
  new ResizeObserver(() => st.resize()).observe(observe);
  document.fonts?.ready.then(() => onResize?.(st));
  return st;
}

/**
 * Deep link for a player() timeline: #t=95 or ?t=95 opens paused at 1:35. Returns the time, or null.
 * ?frame (frameClass) marks <html> for a stage-only view, for thumbnails.
 */
export function seekFromURL(player, { param = "t", frameClass = "frame-only" } = {}) {
  const re = new RegExp(`(?:^|[#&?])${param}=([\\d.]+)`), m = re.exec(location.hash) || re.exec(location.search);
  if (frameClass && /[?&]frame\b/.test(location.search)) document.documentElement.classList.add(frameClass);
  if (!m) return null;
  player.seek(parseFloat(m[1]));
  return parseFloat(m[1]);
}

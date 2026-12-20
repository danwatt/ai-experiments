// Bluebonnet 1.2 · helpers for hand-drawn <canvas> graphics (the narrated explainers): a stage that keeps the
// canvas sharp and sized, the color and font tokens as canvas strings, text with a halo, and easing for timelines.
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

// ---------- the stage
/**
 * Keep a canvas sized to its box at the screen's pixel density (capped at maxDpr = 2), with a design space of
 * width × height units fitted into it: fit "contain" (default; centered, whole space in view) or "width" (scaled to
 * the box's width, from the top left).
 *   const st = canvasStage(cv, { width: 1600, height: 900, onResize: draw });
 *   ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);   then st.X(x), st.Y(y) are CSS pixels, or
 *   ctx.setTransform(st.k, 0, 0, st.k, 0, 0);        to draw in design units (k = scale × dpr).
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

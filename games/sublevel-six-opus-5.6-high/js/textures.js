// All surface textures are generated at load: albedo + emissive mask in one map,
// normal + gloss in another.
import * as THREE from 'three';
const S = 256;

const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
const smooth = t => t * t * (3 - 2 * t);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const step = (a, b, x) => smooth(clamp((x - a) / (b - a)));
function noise(u, v, p, s) {
  const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
  const a = hash(mod(xi, p), mod(yi, p), s), b = hash(mod(xi + 1, p), mod(yi, p), s), c = hash(mod(xi, p), mod(yi + 1, p), s), d = hash(mod(xi + 1, p), mod(yi + 1, p), s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(u, v, p, o, s) { let a = 0.5, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * noise(u, v, p, s + i); n += a; a *= 0.55; p *= 2; } return t / n; }
const W = [0, 0, 0];
function worley(u, v, p, s) {
  const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = mod(xi + i, p), cy = mod(yi + j, p), px = xi + i + hash(cx, cy, s), py = yi + j + hash(cx, cy, s + 1), d = Math.hypot(px - x, py - y);
    if (d < f1) { f2 = f1; f1 = d; id = hash(cx, cy, s + 2); } else if (d < f2) f2 = d;
  }
  W[0] = f1; W[1] = f2; W[2] = id; return W;
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const hex = h => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
// distance to nearest edge of a tile in a cols x rows grid, in tile-pixels
const cellEdge = (u, v, c, r) => { const x = mod(u * c, 1), y = mod(v * r, 1); return Math.min(Math.min(x, 1 - x) / c, Math.min(y, 1 - y) / r) * S; };

function make(fn, bump = 2) {
  const map = new Uint8Array(S * S * 4), nm = new Uint8Array(S * S * 4), H = new Float32Array(S * S), G = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = fn((x + 0.5) / S, (y + 0.5) / S, x, y), i = y * S + x;       // {c, h, e, g}
    H[i] = o.h; G[i] = o.g ?? 0.2;
    map[i * 4] = clamp(o.c[0]) * 255; map[i * 4 + 1] = clamp(o.c[1]) * 255; map[i * 4 + 2] = clamp(o.c[2]) * 255; map[i * 4 + 3] = clamp(o.e || 0) * 255;
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, dx = (H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S]) * bump * 4, dy = (H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x]) * bump * 4, l = 1 / Math.hypot(dx, dy, 1);
    nm[i * 4] = (-dx * l * 0.5 + 0.5) * 255; nm[i * 4 + 1] = (-dy * l * 0.5 + 0.5) * 255; nm[i * 4 + 2] = (l * 0.5 + 0.5) * 255; nm[i * 4 + 3] = clamp(G[i]) * 255;
  }
  const T = (d, srgb) => { const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: T(map, true), nmap: T(nm, false) };
}

const rock = (dark, light, crack, seed) => (u, v) => {
  const wu = u + (fbm(u, v, 4, 3, seed + 40) - 0.5) * 0.16, wv = v + (fbm(u, v, 4, 3, seed + 50) - 0.5) * 0.16;
  const w = worley(mod(wu, 1), mod(wv, 1), 4, seed), gap = w[1] - w[0], facet = w[2], f = fbm(u, v, 5, 5, seed + 9), g = fbm(u, v, 32, 3, seed + 20);
  const open = step(0.4, 0.62, fbm(u, v, 3, 3, seed + 80)), edge = 1 - (1 - step(0, 0.13, gap)) * (0.15 + 0.85 * open);
  const w2 = worley(mod(wu + f * 0.1, 1), mod(wv, 1), 11, seed + 70), e2 = 1 - (1 - step(0, 0.2, w2[1] - w2[0])) * 0.5 * (1 - open), strata = fbm(u, v * 1, 2, 4, seed + 33);
  const h = edge * 0.42 + facet * 0.3 + f * 0.95 + e2 * 0.14 + g * 0.2;
  let c = mix(dark, light, clamp(f * 0.8 + facet * 0.28 + strata * 0.4 - 0.3)); c = mul(c, 0.72 + g * 0.5); c = mix(crack, c, 0.25 + 0.75 * edge * (0.6 + 0.4 * e2));
  return { c, h, g: 0.12 };
};

const metal = (base, seed, o = {}) => (u, v) => {
  const { c: cols = 2, r: rows = 2, rust = 0.25, rustC = hex(0x6a3a1c), trim = null } = o;
  const ci = Math.floor(u * cols), ri = Math.floor(v * rows), off = o.brick && ri % 2 ? 0.5 / cols : 0, uu = mod(u + off, 1);
  const e = cellEdge(uu, v, cols, rows), id = hash(Math.floor(uu * cols), ri, seed);
  const x = mod(uu * cols, 1) * S / cols, y = mod(v * rows, 1) * S / rows, w = S / cols, hh = S / rows;
  const rx = Math.min(Math.abs(x - 10), Math.abs(x - w + 10)), ry = Math.min(Math.abs(y - 10), Math.abs(y - hh + 10)), rv = Math.hypot(rx, ry);
  const scratch = noise(u, v * 0.13, 128, seed + 5) * 0.5 + noise(u * 0.2, v, 160, seed + 6) * 0.5, grime = fbm(u, v, 4, 5, seed + 7);
  let h = step(0, 3.5, e) * 0.55 + (rv < 4 ? Math.sqrt(1 - (rv / 4) ** 2) * 0.3 : 0) + scratch * 0.012;
  // recessed inner plate on some tiles
  let inner = 1;
  if (id > 0.45) { const ie = e - 20; inner = step(-1.5, 1.5, ie); h -= inner * 0.2; if (id > 0.75 && ie > 6) { const s = Math.abs(mod(y / 9, 1) - 0.5); h += step(0.2, 0.34, s) * 0.22; } }
  let c = mul(base, 0.78 + id * 0.24 + scratch * 0.14);
  if (trim && ri === 0 && rv >= 4) c = mix(c, trim, 0.7 * step(0.25, 0.5, grime + 0.12));
  const r = step(0.52, 0.72, grime + (1 - step(0, 9, e)) * 0.14) * rust * 2.2; c = mix(c, mul(rustC, 0.6 + scratch * 0.8), clamp(r));
  c = mul(c, 0.42 + 0.58 * step(0, 4, e)); if (id > 0.45) c = mul(c, inner > 0.9 ? 0.86 : 1);
  if (e < 5 && e > 3) c = mul(c, 1.25);
  return { c, h, g: 0.55 - clamp(r) * 0.45 };
};

const tech = (base, led, seed) => {
  const rects = []; let s = seed; const R = () => hash(s++, 7, seed);
  for (let i = 0; i < 26; i++) { const w = 14 + Math.floor(R() * 6) * 8, h = 10 + Math.floor(R() * 5) * 8; rects.push([Math.floor(R() * 28) * 9, Math.floor(R() * 28) * 9, w, h, R()]); }
  const under = metal(base, seed, { c: 1, r: 1, rust: 0.05 });
  return (u, v, x, y) => {
    const o = under(u, v);
    for (const [rx, ry, w, h, k] of rects) {
      if (x < rx || y < ry || x >= rx + w || y >= ry + h || rx + w > S - 8 || ry + h > S - 8) continue;
      const e = Math.min(x - rx, y - ry, rx + w - 1 - x, ry + h - 1 - y);
      o.h = 0.55 + k * 0.4 * step(0, 2, e); o.c = mul(base, (0.55 + k * 0.7) * (e < 1 ? 0.5 : 1)); o.e = 0; o.g = 0.5;
      if (k > 0.62 && h >= 18) { const lx = mod(x - rx, 8), ly = mod(y - ry, 8); if (e > 3 && lx > 2 && lx < 6 && ly > 2 && ly < 5 && hash((x - rx) >> 3, (y - ry) >> 3, seed + rx) > 0.42) { o.c = led; o.e = 0.9; } }
      else if (k < 0.2 && e > 3 && mod(y - ry, 5) < 2) { o.c = mul(o.c, 0.35); o.h -= 0.2; }
    }
    return o;
  };
};

const lamp = col => (u, v) => {
  const x = Math.abs(u - 0.5), y = Math.abs(v - 0.5), base = metal([0.36, 0.37, 0.38], 31, { c: 2, r: 2, rust: 0.2 })(u, v);
  const e = Math.max(x - 0.33, y - 0.17);                             // rounded-off slot
  if (e < 0) {
    const bar = Math.abs(mod(u * 9, 1) - 0.5), lit = step(0.0, 0.06, -e) * (bar > 0.41 ? 0.25 : 1), hot = 1 - Math.abs(v - 0.5) / 0.17;
    return { c: mix(col, [1, 1, 1], 0.25 + hot * 0.35), h: 0.2, e: lit, g: 0.4 };
  }
  if (e < 0.035) return { c: mul([0.5, 0.5, 0.48], 0.6 + 0.4 * step(0, 0.012, e)), h: 0.95, g: 0.7 };
  return base;
};

const door = (body, stripe, glow, seed) => (u, v) => {
  const m = metal(body, seed, { c: 1, r: 4, rust: 0.12 })(u, v), x = Math.abs(u - 0.5);
  const o = { ...m };
  if (x < 0.012) { o.c = [0.02, 0.02, 0.02]; o.h = 0; return o; }
  if (x > 0.05 && x < 0.2 && Math.abs(v - 0.5) < 0.36) {             // chevrons pointing at the seam
    const k = mod((v < 0.5 ? v : 1 - v) * 7 + (x) * 7, 1);
    if (k < 0.5) { o.c = mul(stripe, 0.7 + 0.3 * noise(u, v, 64, 3)); o.h += 0.1; } else o.c = mul(o.c, 0.45);
  }
  if (x > 0.24 && x < 0.27 && Math.abs(v - 0.5) < 0.4) { o.c = glow; o.e = 0.95; o.h = 0.4; }
  if (Math.min(u, 1 - u, v, 1 - v) < 0.035) o.c = mul(o.c, 0.55);
  return o;
};

export function buildTextures() {
  const steel = hex(0x7d8790), dark = hex(0x4a5058), T = {};
  T.rock = make(rock(hex(0x3a2f26), hex(0x9a7f62), hex(0x120d0a), 1), 2.6);
  T.basalt = make((u, v) => { const o = rock(hex(0x1d1a1c), hex(0x5c504c), hex(0x0a0504), 60)(u, v); const w = worley(mod(u + (fbm(u, v, 4, 3, 100) - 0.5) * 0.16, 1), mod(v + (fbm(u, v, 4, 3, 110) - 0.5) * 0.16, 1), 4, 60), k = (1 - step(0, 0.05, w[1] - w[0])) * step(0.5, 0.66, fbm(u, v, 3, 3, 140)); if (k > 0) { o.c = mix(o.c, [1, 0.32, 0.05], k); o.e = k * 0.8; } return o; }, 2.6);
  T.crystal = make((u, v) => { const o = rock(hex(0x23263f), hex(0x6f7fae), hex(0x080a18), 30)(u, v); const w = worley(u, v, 9, 33), k = (1 - step(0, 0.05, w[1] - w[0])) * step(0.6, 0.72, fbm(u, v, 3, 3, 37)) * 0.8; o.c = mix(o.c, [0.55, 0.7, 1], k); o.e = k * 0.55; o.g = 0.6; return o; }, 2.4);
  T.ice = make((u, v) => { const o = rock(hex(0x4a6f86), hex(0xc9e2ec), hex(0x1c3a4c), 210)(u, v), sn = step(0.48, 0.66, fbm(u, v, 4, 5, 230)); o.c = mix(o.c, [0.86, 0.93, 0.96], sn * 0.75); o.h += sn * 0.25; o.g = 0.75 - sn * 0.5; return o; }, 1.9);
  T.panel = make(metal(steel, 2, { rust: 0.16, trim: hex(0x8a6a34) }));
  T.panelDark = make(metal(dark, 5, { c: 2, r: 4, brick: true, rust: 0.12 }));
  T.rust = make(metal(hex(0x7a5238), 8, { c: 2, r: 3, rust: 0.6 }));
  T.plate = make((u, v) => { const m = metal(hex(0x5a5d5e), 12, { c: 1, r: 1, rust: 0.25 })(u, v), n = 12, a = mod(u * n, 1) - 0.5, b = mod(v * n, 1) - 0.5, f = (Math.floor(u * n) + Math.floor(v * n)) % 2, p = f ? a + b : a - b, q = f ? a - b : a + b, d = Math.abs(p) * 1.1 + Math.max(0, Math.abs(q) - 0.3) * 2; const k = 1 - step(0.08, 0.16, d); m.h += k * 0.35; m.c = mul(m.c, 0.85 + k * 0.4); return m; });
  T.frame = make((u, v) => { const m = metal(hex(0x53565a), 14, { c: 1, r: 1, rust: 0.2 })(u, v), k = Math.abs(v - 0.5) > 0.32 && Math.abs(v - 0.5) < 0.45; if (k) { const s = mod(u * 6 + v * 6, 1) < 0.5, w = step(0.3, 0.5, fbm(u, v, 5, 4, 15)); m.c = mix(m.c, s ? [0.85, 0.6, 0.08] : [0.06, 0.06, 0.06], 0.35 + 0.6 * w); } return m; });
  T.hazard = make((u, v) => { const m = metal(hex(0x686c70), 18, { c: 2, r: 2, rust: 0.2 })(u, v); if (v < 0.24) { const s = mod(u * 6 + v * 6, 1) < 0.5, w = step(0.32, 0.5, fbm(u, v, 5, 4, 19)); m.c = mix(m.c, s ? [0.85, 0.58, 0.08] : [0.06, 0.06, 0.06], 0.9 * w); } return m; });
  T.tech = make(tech(hex(0x59636b), [1, 0.62, 0.2], 21));
  T.reactor = make(tech(hex(0x4b5c66), [0.3, 0.95, 1], 77));
  T.energy = make((u, v) => { const n = 4, y = v * n, r = Math.floor(y), x = u * n + (r % 2) * 0.5, a = Math.abs(mod(x, 1) - 0.5), b = Math.abs(mod(y, 1) - 0.5), d = Math.max(a * 1.05, b * 0.6 + a * 0.55), k = step(0.36, 0.42, d); return { c: k > 0.5 ? mul([0.35, 0.34, 0.3], 0.7 + 0.5 * noise(u, v, 64, 4)) : mix([0.85, 0.42, 0.04], [1, 0.74, 0.18], 1 - d * 2), h: k * 0.6, e: (1 - k) * 0.55 * (1.1 - d * 1.6), g: 0.4 }; });
  T.door_normal = make(door(hex(0x66727e), hex(0xc7cdd2), [0.8, 0.84, 0.86], 41));
  T.door_blue = make(door(hex(0x2c4378), hex(0x5a9bff), [0.12, 0.32, 1], 44));
  T.door_yellow = make(door(hex(0x75622a), hex(0xffd22e), [1, 0.72, 0.05], 45));
  T.door_red = make(door(hex(0x7a2f2a), hex(0xff4a32), [1, 0.16, 0.08], 42));
  T.door_exit = make(door(hex(0x3f5a45), hex(0xe8d24a), [0.35, 1, 0.4], 43));
  for (const [k, c] of Object.entries({ white: [1, 0.95, 0.86], amber: [1, 0.62, 0.2], yellow: [1, 0.82, 0.2], teal: [0.25, 0.85, 0.95], red: [1, 0.2, 0.1], green: [0.3, 1, 0.38], violet: [0.6, 0.45, 1], blue: [0.22, 0.42, 1] })) T['lamp_' + k] = make(lamp(c));
  return T;
}

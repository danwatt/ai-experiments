(() => {
'use strict';

/* ================================================================
   Hexsweeper: minesweeper on a hex grid.
   Pointy-top axial coordinates (q, r). Six neighbors per cell.
   ================================================================ */

const SQ3 = Math.sqrt(3);
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const now = () => performance.now();
const hexLen = (q, r) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashString(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/* ---------------- Shapes, sizes, difficulty ---------------- */

const SHAPES = {
  hexagon: {
    name: 'Hexagon', p: { S: 4, M: 6, L: 8, XL: 11 },
    cells(R) {
      const o = [];
      for (let q = -R; q <= R; q++) for (let r = Math.max(-R, -q - R); r <= Math.min(R, -q + R); r++) o.push([q, r]);
      return o;
    },
  },
  field: {
    name: 'Field', p: { S: [9, 7], M: [13, 10], L: [18, 13], XL: [24, 17] },
    cells([W, H]) {
      const o = [];
      for (let row = 0; row < H; row++) for (let c = 0; c < W; c++) o.push([c - Math.floor(row / 2), row]);
      return o;
    },
  },
  ring: {
    name: 'Ring', p: { S: [5, 2], M: [7, 3], L: [9, 3], XL: [12, 4] },
    cells([R, k]) { return SHAPES.hexagon.cells(R).filter(([q, r]) => hexLen(q, r) > k); },
  },
  star: {
    name: 'Star', p: { S: 3, M: 4, L: 6, XL: 8 },
    cells(n) {
      const o = [];
      for (let q = -2 * n; q <= 2 * n; q++) for (let r = -2 * n; r <= 2 * n; r++) {
        const s = -q - r;
        if ((q >= -n && r >= -n && s >= -n) || (q <= n && r <= n && s <= n)) o.push([q, r]);
      }
      return o;
    },
  },
};
const SIZES = { S: 'Small', M: 'Medium', L: 'Large', XL: 'Huge' };
const DIFFS = {
  easy: { name: 'Easy', d: 0.12 },
  normal: { name: 'Normal', d: 0.17 },
  hard: { name: 'Hard', d: 0.21 },
  brutal: { name: 'Brutal', d: 0.25 },
};
const shapeCells = (shape, size, tall = false) => {
  let p = SHAPES[shape].p[size];
  if (tall && shape === 'field') p = [p[1], p[0]]; // portrait screens get a tall field
  return SHAPES[shape].cells(p);
};
const mineCount = (n, diff) => Math.round(n * DIFFS[diff].d);

/* ---------------- Board geometry ---------------- */

class Board {
  constructor(coords) {
    const n = (this.n = coords.length);
    this.q = new Int16Array(n); this.r = new Int16Array(n);
    this.x = new Float32Array(n); this.y = new Float32Array(n);
    const key = (q, r) => (q + 512) * 1024 + (r + 512);
    const map = (this.map = new Map());
    coords.forEach(([q, r], i) => {
      this.q[i] = q; this.r[i] = r;
      this.x[i] = SQ3 * (q + r / 2); this.y[i] = 1.5 * r;
      map.set(key(q, r), i);
    });
    this.key = key;
    this.nb = coords.map(([q, r]) => DIRS.map(([dq, dr]) => map.get(key(q + dq, r + dr))).filter((v) => v !== undefined));
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < n; i++) {
      x0 = Math.min(x0, this.x[i]); x1 = Math.max(x1, this.x[i]);
      y0 = Math.min(y0, this.y[i]); y1 = Math.max(y1, this.y[i]);
    }
    this.minX = x0 - SQ3 / 2; this.maxX = x1 + SQ3 / 2; this.minY = y0 - 1; this.maxY = y1 + 1;
    // most central cell (used for daily start and hints)
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    let best = 0, bd = Infinity;
    for (let i = 0; i < n; i++) {
      const d = (this.x[i] - cx) ** 2 + (this.y[i] - cy) ** 2;
      if (d < bd && this.nb[i].length === 6) { bd = d; best = i; }
    }
    this.center = best;
  }
  dist(a, b) {
    const dq = this.q[a] - this.q[b], dr = this.r[a] - this.r[b];
    return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
  }
  at(q, r) { return this.map.get(this.key(q, r)); }
}

function countsFor(B, mine) {
  const c = new Uint8Array(B.n);
  for (let i = 0; i < B.n; i++) {
    if (mine[i]) continue;
    let k = 0;
    for (const j of B.nb[i]) k += mine[j];
    c[i] = k;
  }
  return c;
}

/* ---------------- Solver (used for no-guess generation and hints) ----------------
   st: 0 unknown, 1 revealed, 2 known mine. Returns one round of certain deductions. */

function deduce(B, cnt, st, total) {
  const safe = new Set(), mines = new Set();
  const cons = [];
  const byCell = new Map();
  for (let i = 0; i < B.n; i++) {
    if (st[i] !== 1 || cnt[i] === 0) continue;
    const cells = [];
    let m = 0;
    for (const j of B.nb[i]) { if (st[j] === 0) cells.push(j); else if (st[j] === 2) m++; }
    if (!cells.length) continue;
    const need = cnt[i] - m;
    if (need === 0) for (const c of cells) safe.add(c);
    else if (need === cells.length) for (const c of cells) mines.add(c);
    const ci = cons.length;
    cons.push({ cells, n: need });
    for (const c of cells) { let l = byCell.get(c); if (!l) byCell.set(c, (l = [])); l.push(ci); }
  }
  if (safe.size || mines.size) return { safe, mines };

  // Pairs of overlapping constraints
  const seen = new Set();
  for (const list of byCell.values()) {
    for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) {
      const a = list[x], b = list[y], k = a * 100000 + b;
      if (seen.has(k)) continue;
      seen.add(k);
      pairRule(cons[a], cons[b], safe, mines);
    }
  }
  if (safe.size || mines.size) return { safe, mines };

  // Global mine count
  let unk = 0, known = 0;
  for (let i = 0; i < B.n; i++) { if (st[i] === 0) unk++; else if (st[i] === 2) known++; }
  const left = total - known;
  if (unk && left === 0) for (let i = 0; i < B.n; i++) { if (st[i] === 0) safe.add(i); }
  else if (unk && left === unk) for (let i = 0; i < B.n; i++) { if (st[i] === 0) mines.add(i); }
  return { safe, mines };
}

function pairRule(A, Bc, safe, mines) {
  const bs = new Set(Bc.cells), as = new Set(A.cells);
  const aOnly = A.cells.filter((c) => !bs.has(c));
  const bOnly = Bc.cells.filter((c) => !as.has(c));
  if (!aOnly.length && !bOnly.length) return;
  if (A.n - Bc.n === aOnly.length) { for (const c of aOnly) mines.add(c); for (const c of bOnly) safe.add(c); }
  if (Bc.n - A.n === bOnly.length) { for (const c of bOnly) mines.add(c); for (const c of aOnly) safe.add(c); }
}

function solve(B, mine, cnt, start, total) {
  const st = new Uint8Array(B.n);
  let rev = 0;
  const safeTotal = B.n - total;
  const flood = (s) => {
    const stack = [s];
    while (stack.length) {
      const i = stack.pop();
      if (st[i] !== 0) continue;
      st[i] = 1; rev++;
      if (cnt[i] === 0) for (const j of B.nb[i]) if (st[j] === 0) stack.push(j);
    }
  };
  flood(start);
  while (rev < safeTotal) {
    const { safe, mines } = deduce(B, cnt, st, total);
    if (!safe.size && !mines.size) break;
    for (const m of mines) st[m] = 2;
    for (const s of safe) if (st[s] === 0) { if (mine[s]) return { ok: false, st }; flood(s); }
  }
  return { ok: rev === safeTotal, st };
}

function generate(B, total, start, rng, noGuess, opts = {}) {
  const excl = new Set([start, ...B.nb[start]]);
  if (B.n - excl.size < total) { excl.clear(); excl.add(start); }
  const pool = [];
  for (let i = 0; i < B.n; i++) if (!excl.has(i)) pool.push(i);
  const place = () => {
    const m = new Uint8Array(B.n), p = pool.slice();
    for (let k = 0; k < total; k++) {
      const j = k + Math.floor(rng() * (p.length - k));
      [p[k], p[j]] = [p[j], p[k]];
      m[p[k]] = 1;
    }
    return m;
  };
  if (!noGuess) { const m = place(); return { mine: m, cnt: countsFor(B, m), ok: true }; }

  const t0 = now(), maxAttempts = opts.maxAttempts || 60, deadline = opts.deadline || 0;
  const out = () => deadline && now() - t0 > deadline;
  for (let a = 0; a < maxAttempts; a++) {
    const m = place();
    for (let rep = 0; rep < total * 3; rep++) {
      const cnt = countsFor(B, m);
      const res = solve(B, m, cnt, start, total);
      if (res.ok) return { mine: m, cnt, ok: true, attempts: a + 1 };
      // Repair: move one mine off the stuck frontier to somewhere unexplored
      const fm = [], far = [];
      for (let i = 0; i < B.n; i++) {
        if (res.st[i] !== 0) continue;
        let front = false;
        for (const j of B.nb[i]) if (res.st[j] === 1) { front = true; break; }
        if (m[i] && front) fm.push(i);
        else if (!m[i] && !front && !excl.has(i)) far.push(i);
      }
      if (!fm.length || !far.length) break;
      m[fm[Math.floor(rng() * fm.length)]] = 0;
      m[far[Math.floor(rng() * far.length)]] = 1;
      if (out()) break;
    }
    if (out()) break;
  }
  const m = place();
  return { mine: m, cnt: countsFor(B, m), ok: false };
}

function threeBV(B, mine, cnt) {
  const seen = new Uint8Array(B.n);
  let v = 0;
  for (let i = 0; i < B.n; i++) {
    if (mine[i] || cnt[i] !== 0 || seen[i]) continue;
    v++;
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const c = stack.pop();
      for (const j of B.nb[c]) {
        if (seen[j] || mine[j]) continue;
        seen[j] = 1;
        if (cnt[j] === 0) stack.push(j);
      }
    }
  }
  for (let i = 0; i < B.n; i++) if (!mine[i] && !seen[i]) v++;
  return v;
}

/* ---------------- Persistence ---------------- */

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? { ...d, ...JSON.parse(v) } : { ...d }; } catch { return { ...d }; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const settings = store.get('hexsweeper.settings', {
  shape: 'hexagon', size: 'M', diff: 'normal', noGuess: true, subtract: false, theme: 'midnight', sound: true, mode: 'dig',
});
const saveSettings = () => store.set('hexsweeper.settings', settings);
let stats = store.get('hexsweeper.stats', { configs: {}, daily: {} });
const saveStats = () => store.set('hexsweeper.stats', stats);

/* ---------------- Themes (canvas palettes) ---------------- */

const THEMES = {
  midnight: {
    name: 'Midnight', faceTop: '#5d72c6', faceBot: '#323f80', bevLight: '#b3c1ff', bevDark: '#161d46', shadow: 'rgba(0,0,0,.55)',
    rev: '#1b2346', revDark: '#0a0f24', revLight: '#323e72', hit: '#c22745', hitDark: '#5a0a1c',
    nums: ['', '#56c8ff', '#62e6a6', '#ffc94a', '#ff8350', '#f070ff', '#ff4766'], glow: true,
    flag: ['#ff5a63', '#ff9e47'], pole: '#dbe1ff', mine: '#9aa6d8', mineHi: '#ffffff', led: '#ff3b52',
    hover: 'rgba(255,255,255,.14)', ripple: '#ffd27a', neighbor: 'rgba(255,200,100,.65)',
    safe: '#5fe3a4', danger: '#ff5d6c', warn: '#ffb547',
    confetti: ['#56c8ff', '#62e6a6', '#ffc94a', '#ff8350', '#f070ff', '#ffffff'],
    swatch: ['#5d72c6', '#141a33', '#ffb547'],
  },
  honey: {
    name: 'Honey', faceTop: '#ffd660', faceBot: '#e2951a', bevLight: '#fff5c8', bevDark: '#7d4703', shadow: 'rgba(0,0,0,.6)',
    rev: '#3a2508', revDark: '#1b1002', revLight: '#5e3d10', hit: '#b8321e', hitDark: '#4a0e05',
    nums: ['', '#86d6ff', '#aef06e', '#ffe36a', '#ffa152', '#ff79b4', '#ff5040'], glow: true,
    flag: ['#e5302a', '#ff6d3d'], pole: '#4a2d08', mine: '#1b1002', mineHi: '#a07a40', led: '#ff3b2a', bee: true,
    hover: 'rgba(255,255,255,.2)', ripple: '#fff3b0', neighbor: 'rgba(255,240,180,.7)',
    safe: '#aef06e', danger: '#ff5040', warn: '#fff',
    confetti: ['#ffd660', '#ffe36a', '#ffa152', '#fff5c8', '#aef06e', '#ff79b4'],
    swatch: ['#ffd660', '#3a2508', '#ff6d3d'],
  },
  paper: {
    name: 'Paper', faceTop: '#fffdf8', faceBot: '#ebe2ce', bevLight: '#ffffff', bevDark: '#a4967a', shadow: 'rgba(80,60,30,.3)',
    rev: '#d9d0bc', revDark: '#b9ad94', revLight: '#ebe5d7', hit: '#e8553f', hitDark: '#9a2516',
    nums: ['', '#1f5fd1', '#1b8a4c', '#d23a2a', '#3a2c9c', '#9a2a3a', '#0f7a7a'], glow: false,
    flag: ['#d83a2c', '#f0663a'], pole: '#4a3f30', mine: '#29241e', mineHi: '#9a8f80', led: '#e8553f',
    hover: 'rgba(255,240,200,.5)', ripple: '#ffffff', neighbor: 'rgba(216,70,47,.7)',
    safe: '#1b8a4c', danger: '#d23a2a', warn: '#d8462f',
    confetti: ['#1f5fd1', '#1b8a4c', '#d23a2a', '#f0a030', '#3a2c9c', '#0f7a7a'],
    swatch: ['#ffffff', '#d9d0bc', '#d8462f'],
  },
};
let T = THEMES[settings.theme] || THEMES.midnight;

/* ---------------- Sprite factory ---------------- */

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function hexPts(cx, cy, R) {
  const p = [];
  for (let k = 0; k < 6; k++) { const a = (Math.PI / 180) * (60 * k - 30); p.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
  return p;
}
function poly(ctx, pts) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) {
  const A = hex2rgb(a), Bc = hex2rgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (Bc[i] - v) * t)).join(',')})`;
}
const LIGHT = [-0.55, -0.83];
const shadeOf = (k) => { const a = (Math.PI / 3) * k; return (Math.cos(a) * LIGHT[0] + Math.sin(a) * LIGHT[1] + 1) / 2; };

const FONT = 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, -apple-system, "Segoe UI", sans-serif';

function buildSprites(R) {
  const S = R * 2.6, m = S / 2;
  const sp = { size: S, R };
  const Ro = R * 0.935;

  const tile = (raised, top, bot, light, dark, inner = 0.75) => {
    const c = mkCanvas(S, S), x = c.getContext('2d');
    const po = hexPts(m, m, Ro), pi = hexPts(m, m, Ro * inner);
    if (raised) {
      x.save();
      x.shadowColor = T.shadow; x.shadowBlur = R * 0.28; x.shadowOffsetY = R * 0.16;
      poly(x, po); x.fillStyle = dark; x.fill();
      x.restore();
    }
    for (let k = 0; k < 6; k++) {
      const k2 = (k + 1) % 6;
      const s = raised ? shadeOf(k) : 1 - shadeOf(k);
      x.fillStyle = mix(dark, light, s);
      poly(x, [po[k], po[k2], pi[k2], pi[k]]); x.fill();
    }
    const g = x.createLinearGradient(0, m - Ro, 0, m + Ro);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    poly(x, pi); x.fillStyle = g; x.fill();
    if (raised) {
      const rg = x.createRadialGradient(m - R * 0.25, m - R * 0.5, 0, m - R * 0.25, m - R * 0.5, R * 0.95);
      rg.addColorStop(0, 'rgba(255,255,255,.3)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = rg; poly(x, pi); x.fill();
    }
    x.lineWidth = Math.max(1, R * 0.035);
    x.strokeStyle = raised ? 'rgba(0,0,0,.22)' : 'rgba(0,0,0,.12)';
    poly(x, po); x.stroke();
    return c;
  };
  sp.covered = tile(true, T.faceTop, T.faceBot, T.bevLight, T.bevDark);
  sp.revealed = tile(false, T.rev, mix(T.rev, T.revDark, 0.25), T.revLight, T.revDark, 0.86);
  sp.hit = tile(false, T.hit, T.hitDark, mix(T.hit, '#ffffff', 0.3), T.hitDark, 0.86);

  // flat glow hex for ripples / overlays
  sp.glow = mkCanvas(S, S);
  { const x = sp.glow.getContext('2d'); poly(x, hexPts(m, m, Ro)); x.fillStyle = T.ripple; x.fill(); }

  // numbers
  sp.nums = [null];
  const fs = Math.round(R * 1.02);
  for (let n = 1; n <= 7; n++) {
    const c = mkCanvas(S, S), x = c.getContext('2d');
    const col = n === 7 ? T.danger : T.nums[n];
    const label = n === 7 ? '!' : String(n);
    x.font = `900 ${fs}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (T.glow) { x.shadowColor = col; x.shadowBlur = R * 0.45; x.globalAlpha = 0.55; x.fillStyle = col; x.fillText(label, m, m + R * 0.06); x.globalAlpha = 1; }
    x.shadowBlur = 0; x.shadowColor = 'transparent';
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillText(label, m, m + R * 0.06 + Math.max(1, R * 0.05));
    x.fillStyle = col; x.fillText(label, m, m + R * 0.06);
    sp.nums.push(c);
  }

  // flag
  sp.flag = mkCanvas(S, S);
  {
    const x = sp.flag.getContext('2d');
    const px = m - R * 0.12, top = m - R * 0.5, bot = m + R * 0.42;
    x.save();
    x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = R * 0.12; x.shadowOffsetY = R * 0.06;
    // base
    x.fillStyle = T.pole;
    x.beginPath(); x.ellipse(px, bot, R * 0.26, R * 0.09, 0, 0, Math.PI * 2); x.fill();
    // pole
    x.lineCap = 'round'; x.lineWidth = Math.max(1.5, R * 0.085); x.strokeStyle = T.pole;
    x.beginPath(); x.moveTo(px, bot); x.lineTo(px, top); x.stroke();
    // cloth
    const g = x.createLinearGradient(px, top, px + R * 0.6, top + R * 0.45);
    g.addColorStop(0, T.flag[0]); g.addColorStop(1, T.flag[1]);
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(px + R * 0.02, top - R * 0.02);
    x.quadraticCurveTo(px + R * 0.3, top - R * 0.08, px + R * 0.62, top + R * 0.1);
    x.quadraticCurveTo(px + R * 0.42, top + R * 0.22, px + R * 0.55, top + R * 0.42);
    x.quadraticCurveTo(px + R * 0.28, top + R * 0.36, px + R * 0.02, top + R * 0.46);
    x.closePath(); x.fill();
    x.restore();
    x.fillStyle = 'rgba(255,255,255,.35)';
    x.beginPath(); x.moveTo(px + R * 0.05, top + R * 0.02); x.quadraticCurveTo(px + R * 0.3, top - R * 0.03, px + R * 0.5, top + R * 0.09); x.quadraticCurveTo(px + R * 0.3, top + R * 0.08, px + R * 0.05, top + R * 0.14); x.fill();
  }

  // mine (or bee)
  sp.mine = mkCanvas(S, S);
  {
    const x = sp.mine.getContext('2d');
    if (T.bee) {
      x.save(); x.translate(m, m); x.rotate(-0.25);
      // wings
      x.fillStyle = 'rgba(230,245,255,.75)'; x.strokeStyle = 'rgba(80,50,10,.5)'; x.lineWidth = Math.max(1, R * 0.03);
      x.beginPath(); x.ellipse(-R * 0.06, -R * 0.3, R * 0.2, R * 0.13, -0.6, 0, Math.PI * 2); x.fill(); x.stroke();
      x.beginPath(); x.ellipse(R * 0.14, -R * 0.3, R * 0.18, R * 0.12, 0.5, 0, Math.PI * 2); x.fill(); x.stroke();
      // body
      x.save();
      x.beginPath(); x.ellipse(R * 0.04, R * 0.02, R * 0.36, R * 0.25, 0, 0, Math.PI * 2); x.clip();
      x.fillStyle = '#ffcf3a'; x.fillRect(-R, -R, 2 * R, 2 * R);
      x.fillStyle = '#21160a';
      for (const sx of [-0.12, 0.1, 0.3]) x.fillRect(R * sx, -R, R * 0.1, 2 * R);
      x.restore();
      // head
      x.fillStyle = '#21160a';
      x.beginPath(); x.arc(-R * 0.36, R * 0.0, R * 0.16, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(-R * 0.41, -R * 0.04, R * 0.05, 0, Math.PI * 2); x.fill();
      // stinger
      x.beginPath(); x.moveTo(R * 0.38, -R * 0.04); x.lineTo(R * 0.52, R * 0.03); x.lineTo(R * 0.38, R * 0.09); x.fillStyle = '#21160a'; x.fill();
      x.restore();
    } else {
      x.save(); x.translate(m, m);
      x.strokeStyle = T.mine; x.lineCap = 'round'; x.lineWidth = Math.max(1.5, R * 0.11);
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5); x.stroke();
        x.beginPath(); x.arc(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, R * 0.07, 0, Math.PI * 2); x.fillStyle = T.mine; x.fill();
      }
      const g = x.createRadialGradient(-R * 0.1, -R * 0.12, R * 0.02, 0, 0, R * 0.34);
      g.addColorStop(0, T.mineHi); g.addColorStop(0.55, T.mine); g.addColorStop(1, T.mine);
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, R * 0.32, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(-R * 0.11, -R * 0.12, R * 0.065, 0, Math.PI * 2); x.fill();
      x.shadowColor = T.led; x.shadowBlur = R * 0.3; x.fillStyle = T.led;
      x.beginPath(); x.arc(R * 0.08, R * 0.08, R * 0.06, 0, Math.PI * 2); x.fill();
      x.restore();
    }
  }

  // red cross for wrong flags
  sp.cross = mkCanvas(S, S);
  {
    const x = sp.cross.getContext('2d');
    x.strokeStyle = T.danger; x.lineCap = 'round'; x.lineWidth = Math.max(2, R * 0.14);
    x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = R * 0.1;
    const d = R * 0.42;
    x.beginPath(); x.moveTo(m - d, m - d); x.lineTo(m + d, m + d); x.moveTo(m + d, m - d); x.lineTo(m - d, m + d); x.stroke();
  }
  return sp;
}

/* ---------------- Sound (WebAudio, synthesized) ---------------- */

const audio = { ctx: null, master: null, noise: null };
function ensureAudio() {
  if (!settings.sound) return;
  if (!audio.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio.ctx = new AC();
    audio.master = audio.ctx.createGain(); audio.master.gain.value = 0.55;
    const comp = audio.ctx.createDynamicsCompressor();
    audio.master.connect(comp); comp.connect(audio.ctx.destination);
    const len = audio.ctx.sampleRate * 2;
    audio.noise = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const d = audio.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  if (audio.ctx.state === 'suspended') audio.ctx.resume();
}
function tone(f, f2, dur, { type = 'sine', vol = 0.2, at = 0, attack = 0.004 } = {}) {
  if (!settings.sound || !audio.ctx) return;
  const c = audio.ctx, t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(audio.master);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, { vol = 0.3, at = 0, type = 'lowpass', f = 1200, f2 = 0, q = 0.7 } = {}) {
  if (!settings.sound || !audio.ctx) return;
  const c = audio.ctx, t = c.currentTime + at;
  const s = c.createBufferSource(); s.buffer = audio.noise;
  const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(audio.master);
  s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
const sfx = {
  dig() { tone(460 + Math.random() * 60, 250, 0.07, { type: 'triangle', vol: 0.2 }); noise(0.04, { vol: 0.1, type: 'bandpass', f: 2600, q: 1.2 }); },
  cascade(n, span) {
    const k = clamp(Math.ceil(n / 5), 2, 12);
    for (let i = 0; i < k; i++) tone(500 + i * 48, 380 + i * 40, 0.08, { type: 'sine', vol: 0.09 * (1 - i / (k + 2)), at: (i * span) / 1000 / k });
    noise(Math.min(0.6, span / 1000 + 0.1), { vol: 0.05, type: 'bandpass', f: 1800, f2: 4000, q: 0.8 });
  },
  flag() { tone(620, 1060, 0.09, { type: 'triangle', vol: 0.17 }); tone(1240, 0, 0.06, { vol: 0.05, at: 0.05 }); },
  unflag() { tone(760, 400, 0.09, { type: 'triangle', vol: 0.12 }); },
  nope() { tone(190, 120, 0.13, { type: 'square', vol: 0.05 }); },
  boom() {
    noise(1.6, { vol: 0.85, type: 'lowpass', f: 2600, f2: 50 });
    tone(120, 26, 1.0, { type: 'sine', vol: 0.7 });
    noise(0.25, { vol: 0.35, type: 'highpass', f: 3000, q: 0.5 });
  },
  tick(at) { noise(0.06, { vol: 0.16, type: 'bandpass', f: 700 + Math.random() * 400, q: 2, at }); tone(140, 80, 0.09, { vol: 0.08, at }); },
  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0, 0.42, { type: 'triangle', vol: 0.14, at: i * 0.085 }));
    [1046.5, 1318.5, 1567.98].forEach((f) => tone(f, 0, 1.1, { type: 'sine', vol: 0.06, at: 0.48 }));
  },
  hint() { tone(880, 0, 0.2, { vol: 0.1 }); tone(1320, 0, 0.3, { vol: 0.08, at: 0.09 }); },
  ui() { tone(720, 0, 0.04, { vol: 0.05 }); },
};
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch { /* unsupported */ } };

/* ---------------- DOM refs ---------------- */

const canvas = $('#board');
const ctx = canvas.getContext('2d');
const wrap = $('#boardWrap');
const G = { dpr: 1, cw: 1, ch: 1, sprites: null, spriteKey: '' };
const cam = { scale: 30, ox: 0, oy: 0, user: false, fit: 30 };
const fx = { parts: [], waves: [], shakeUntil: 0, shakeAmp: 0, flashUntil: 0, flashColor: '255,230,200' };
const ui = { hover: -1, pressed: new Set(), flash: new Map(), hint: null, raf: 0, animUntil: 0, lastT: 0 };

let game = null;
let busy = false;

/* ---------------- Game lifecycle ---------------- */

function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function dailyCfg(key) {
  const [y, mo, d] = key.split('-').map(Number);
  const date = new Date(y, mo - 1, d);
  const dayNum = Math.floor(Date.UTC(y, mo - 1, d) / 86400000);
  const shapes = ['hexagon', 'star', 'field', 'ring'];
  const dow = date.getDay();
  return { shape: shapes[dayNum % 4], size: 'M', diff: dow === 0 || dow === 5 || dow === 6 ? 'hard' : 'normal', noGuess: true };
}
const cfgKey = (c) => `${c.shape}-${c.size}-${c.diff}${c.noGuess ? '-ng' : ''}`;

function abandonCurrent() {
  if (game && game.started && game.phase === 'playing' && !game.daily) {
    const s = cfgStats(game.cfg);
    s.streak = 0;
    saveStats();
  }
}

function newGame(opts = {}) {
  abandonCurrent();
  closeDialog($('#dlgResult'));
  const prev = game;
  let cfg, daily = null;
  if (opts.retry && prev) { cfg = prev.cfg; daily = prev.daily; }
  else if (opts.daily) { daily = todayKey(); cfg = dailyCfg(daily); }
  else cfg = { shape: settings.shape, size: settings.size, diff: settings.diff, noGuess: settings.noGuess };

  const B = opts.retry && prev ? prev.B : new Board(shapeCells(cfg.shape, cfg.size, !daily && G.ch > G.cw * 1.15));
  const total = mineCount(B.n, cfg.diff);
  const g = {
    cfg, daily, B, total,
    st: new Uint8Array(B.n), revealAt: new Float64Array(B.n), flagAt: new Float64Array(B.n), showAt: new Float64Array(B.n),
    mine: null, cnt: null, generated: false, start: -1, ngOk: true, bbbv: 0,
    phase: 'ready', started: false, startedAt: 0, elapsed: 0, hints: 0, clicks: 0, flags: 0, opened: 0,
    hitCell: -1, last: B.center, winAt: 0, winOrigin: 0,
  };
  game = g;
  ui.hint = null; ui.flash.clear(); ui.pressed.clear(); fx.parts.length = 0; fx.waves.length = 0;

  if (opts.retry && prev && prev.generated) {
    Object.assign(g, { mine: prev.mine, cnt: prev.cnt, generated: true, start: prev.start, ngOk: prev.ngOk, bbbv: prev.bbbv });
  } else if (daily) {
    const rng = mulberry32(hashString('hexsweeper:' + daily));
    const start = B.center;
    const res = generate(B, total, start, rng, true, { maxAttempts: 80 });
    Object.assign(g, { mine: res.mine, cnt: res.cnt, generated: true, start, ngOk: res.ok, bbbv: threeBV(B, res.mine, res.cnt) });
  }
  fit();
  if (g.generated) {
    g.phase = 'playing';
    openCells([g.start], { quiet: true, delay: 180 });
    g.last = g.start;
  }
  setFace('idle');
  updateChip();
  updateHud();
  requestDraw(900);
}

function cfgStats(cfg) {
  const k = cfgKey(cfg);
  return (stats.configs[k] ||= { played: 0, won: 0, best: 0, streak: 0, bestStreak: 0, time: 0 });
}

function startClock() {
  const g = game;
  if (g.started) return;
  g.started = true; g.phase = 'playing'; g.startedAt = now();
  if (!g.daily) { cfgStats(g.cfg).played++; saveStats(); }
  else {
    const d = (stats.daily[g.daily] ||= { played: true, won: false, time: 0 });
    d.played = true; saveStats();
  }
}

function ensureGenerated(i, cb) {
  const g = game;
  if (g.generated) return cb();
  const run = () => {
    const rng = mulberry32((Math.random() * 4294967296) >>> 0);
    const res = generate(g.B, g.total, i, rng, g.cfg.noGuess, { maxAttempts: 400, deadline: 2200 });
    busy = false; hideToast(); setFace('idle');
    if (game !== g) return;
    Object.assign(g, { mine: res.mine, cnt: res.cnt, generated: true, start: i, ngOk: res.ok, bbbv: threeBV(g.B, res.mine, res.cnt) });
    if (g.cfg.noGuess && !res.ok) toast('No guess-free layout found in time. This one may need a guess.', 3500);
    cb();
  };
  if (g.cfg.noGuess && g.B.n > 2000) {
    busy = true; setFace('think');
    toast('<span class="spin"></span>Building a fair board…', 0, true);
    setTimeout(run, 30);
  } else run();
}

function act(i, kind) {
  const g = game;
  if (busy || i < 0 || g.phase === 'won' || g.phase === 'lost') return;
  const st = g.st[i];
  if (kind === 'flag' && st !== 1) return toggleFlag(i);
  if (st === 1) return chord(i);
  if (st === 2) { flashCells([i]); sfx.nope(); return; }
  ensureGenerated(i, () => {
    startClock();
    g.clicks++; g.last = i;
    if (g.mine[i]) return lose(i);
    openCells([i]);
    checkWin(i);
  });
}

function openCells(src, { quiet = false, delay = 0 } = {}) {
  const g = game, B = g.B, t = now() + delay;
  const q = [], depth = new Map();
  for (const s of src) if (g.st[s] === 0) { g.st[s] = 1; depth.set(s, 0); q.push(s); }
  let head = 0, maxD = 0;
  while (head < q.length) {
    const i = q[head++];
    g.opened++;
    if (g.cnt[i] !== 0) continue;
    for (const j of B.nb[i]) {
      if (g.st[j] !== 0) continue;
      g.st[j] = 1;
      const d = depth.get(i) + 1;
      depth.set(j, d); maxD = Math.max(maxD, d);
      q.push(j);
    }
  }
  const step = Math.min(30, 720 / Math.max(1, maxD));
  for (const i of q) g.revealAt[i] = t + depth.get(i) * step;
  if (ui.hint && g.st[ui.hint.cell] !== 0) ui.hint = null;
  if (!quiet) { if (q.length > 3) sfx.cascade(q.length, maxD * step); else sfx.dig(); }
  updateHud();
  requestDraw(delay + maxD * step + 400);
  return q.length;
}

function chord(i) {
  const g = game, B = g.B;
  if (!g.cnt[i]) return;
  let f = 0;
  const cov = [];
  for (const j of B.nb[i]) { if (g.st[j] === 2) f++; else if (g.st[j] === 0) cov.push(j); }
  if (!cov.length) return;
  if (f !== g.cnt[i]) { flashCells(cov); sfx.nope(); return; }
  startClock();
  g.clicks++; g.last = i;
  const bad = cov.find((j) => g.mine[j]);
  if (bad !== undefined) return lose(bad);
  openCells(cov);
  checkWin(i);
}

function toggleFlag(i) {
  const g = game;
  if (g.st[i] === 1) return;
  if (g.st[i] === 0) {
    g.st[i] = 2; g.flags++; g.flagAt[i] = now();
    sfx.flag(); buzz(12);
    if (ui.hint && ui.hint.cell === i) ui.hint = null;
  } else {
    g.st[i] = 0; g.flags--;
    sfx.unflag();
  }
  if (g.generated) startClock();
  updateHud();
  requestDraw(320);
}

function flashCells(cells) {
  const t = now();
  for (const c of cells) ui.flash.set(c, t);
  requestDraw(450);
}

function checkWin(origin) {
  const g = game;
  if (g.opened < g.B.n - g.total) return;
  g.phase = 'won';
  g.elapsed = (now() - g.startedAt) / 1000;
  let lastReveal = 0;
  for (let i = 0; i < g.B.n; i++) if (g.st[i] === 1) lastReveal = Math.max(lastReveal, g.revealAt[i]);
  g.winAt = Math.max(now(), lastReveal) + 120;
  g.winOrigin = origin;
  let maxD = 0;
  for (let i = 0; i < g.B.n; i++) {
    if (!g.mine[i]) continue;
    const d = g.B.dist(i, origin); maxD = Math.max(maxD, d);
    if (g.st[i] !== 2) { g.st[i] = 2; g.flagAt[i] = g.winAt + d * 32; }
  }
  g.flags = g.total;
  ui.hint = null;
  setTimeout(() => { if (game === g) { sfx.win(); confetti(); setFace('win'); } }, g.winAt - now());
  const result = recordResult(true);
  updateHud();
  requestDraw(g.winAt - now() + maxD * 40 + 1400);
  setTimeout(() => { if (game === g) showResult(result); }, g.winAt - now() + 1500);
}

function lose(i) {
  const g = game, B = g.B;
  g.phase = 'lost';
  g.elapsed = (now() - g.startedAt) / 1000;
  g.hitCell = i; g.st[i] = 1; g.revealAt[i] = now();
  ui.hint = null;
  const t = now();
  let maxD = 0;
  for (let j = 0; j < B.n; j++) if ((g.mine[j] && j !== i) || (g.st[j] === 2 && !g.mine[j])) maxD = Math.max(maxD, B.dist(i, j));
  const step = Math.min(60, 1500 / Math.max(1, maxD));
  let ticks = 0;
  for (let j = 0; j < B.n; j++) {
    if (j === i) continue;
    if (g.mine[j] || g.st[j] === 2) {
      const d = B.dist(i, j);
      g.showAt[j] = t + 260 + d * step;
      if (g.mine[j] && g.st[j] !== 2 && ticks < 14 && Math.random() < 0.5) { sfx.tick(0.26 + (d * step) / 1000); ticks++; }
    }
  }
  const { px, py } = cellScreen(i);
  explode(px, py);
  sfx.boom(); buzz([70, 40, 140]);
  setFace('dead');
  const result = recordResult(false);
  updateHud();
  requestDraw(260 + maxD * step + 1500);
  setTimeout(() => { if (game === g) showResult(result); }, Math.max(1500, 260 + maxD * step + 700));
}

function recordResult(won) {
  const g = game;
  const ranked = g.hints === 0;
  const r = { won, time: g.elapsed, ranked, newBest: false, best: 0, streak: 0, daily: g.daily };
  if (g.daily) {
    const d = (stats.daily[g.daily] ||= { played: true, won: false, time: 0 });
    if (won && (!d.won || (ranked && g.elapsed < d.time))) { d.won = true; d.time = g.elapsed; d.hints = g.hints; }
    r.streak = dailyStreak();
    r.best = d.won ? d.time : 0;
  } else {
    const s = cfgStats(g.cfg);
    if (won) {
      s.won++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); s.time += g.elapsed;
      if (ranked && (!s.best || g.elapsed < s.best)) { r.newBest = true; s.best = g.elapsed; }
    } else s.streak = 0;
    r.best = s.best; r.streak = s.streak; r.played = s.played; r.wins = s.won;
  }
  saveStats();
  return r;
}

function dailyStreak() {
  let n = 0;
  const d = new Date();
  if (!stats.daily[todayKey(d)]?.won) d.setDate(d.getDate() - 1);
  while (stats.daily[todayKey(d)]?.won) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------------- Hints ---------------- */

function hint() {
  const g = game;
  if (busy || g.phase === 'won' || g.phase === 'lost') return;
  if (!g.generated) { toast('Tap any hex to begin. The first one is always safe.'); showHint(g.B.center, 'safe'); return; }
  const B = g.B;
  const wrong = [];
  for (let i = 0; i < B.n; i++) if (g.st[i] === 2 && !g.mine[i]) wrong.push(i);
  if (wrong.length) { wrong.sort((a, b) => B.dist(a, g.last) - B.dist(b, g.last)); useHint(wrong[0], 'wrong', 'This flag is on a safe hex.'); return; }
  const st = new Uint8Array(B.n);
  for (let i = 0; i < B.n; i++) st[i] = g.st[i] === 1 ? 1 : 0;
  let safeCell = -1;
  for (let iter = 0; iter < 400; iter++) {
    const { safe, mines } = deduce(B, g.cnt, st, g.total);
    if (safe.size) {
      let bd = Infinity;
      for (const s of safe) { const d = B.dist(s, g.last); if (d < bd) { bd = d; safeCell = s; } }
      break;
    }
    if (!mines.size) break;
    for (const m of mines) st[m] = 2;
  }
  if (safeCell >= 0) { useHint(safeCell, 'safe', 'This hex is safe to open.'); return; }
  let mineCell = -1, bd = Infinity;
  for (let i = 0; i < B.n; i++) if (st[i] === 2 && g.st[i] !== 2) { const d = B.dist(i, g.last); if (d < bd) { bd = d; mineCell = i; } }
  if (mineCell >= 0) { useHint(mineCell, 'mine', 'This one is a mine. Flag it.'); return; }
  toast('Nothing is certain from here. Time to guess.');
}
function useHint(cell, kind, msg) {
  game.hints++;
  showHint(cell, kind);
  toast(msg);
  sfx.hint();
  updateHud();
  ensureVisible(cell);
}
function showHint(cell, kind) {
  ui.hint = { cell, kind, t: now() };
  requestDraw(8000);
}

/* ---------------- Camera ---------------- */

function resize() {
  const r = wrap.getBoundingClientRect();
  G.dpr = Math.min(window.devicePixelRatio || 1, 3);
  G.cw = Math.max(1, r.width); G.ch = Math.max(1, r.height);
  canvas.width = Math.round(G.cw * G.dpr); canvas.height = Math.round(G.ch * G.dpr);
  if (game) { if (!cam.user) fit(); else clampCam(); }
  requestDraw();
}
function fitScale() {
  const B = game.B, pad = G.cw < 520 ? 6 : 18;
  const s = Math.min((G.cw - pad * 2) / (B.maxX - B.minX), (G.ch - pad * 2) / (B.maxY - B.minY));
  return clamp(s, 8, 50);
}
function fit() {
  const B = game.B;
  cam.fit = fitScale();
  cam.scale = Math.max(cam.fit, 13);
  cam.ox = G.cw / 2 - ((B.minX + B.maxX) / 2) * cam.scale;
  cam.oy = G.ch / 2 - ((B.minY + B.maxY) / 2) * cam.scale;
  cam.user = false;
  clampCam();
  requestDraw();
}
function clampCam() {
  const B = game.B, s = cam.scale, m = 40;
  const bw = (B.maxX - B.minX) * s, bh = (B.maxY - B.minY) * s;
  if (bw <= G.cw) cam.ox = G.cw / 2 - ((B.minX + B.maxX) / 2) * s;
  else cam.ox = clamp(cam.ox, G.cw - B.maxX * s - m, -B.minX * s + m);
  if (bh <= G.ch) cam.oy = G.ch / 2 - ((B.minY + B.maxY) / 2) * s;
  else cam.oy = clamp(cam.oy, G.ch - B.maxY * s - m, -B.minY * s + m);
}
function zoomAt(mx, my, factor) {
  const ns = clamp(cam.scale * factor, Math.min(cam.fit, 13) * 0.9, 80);
  const k = ns / cam.scale;
  cam.ox = mx - (mx - cam.ox) * k; cam.oy = my - (my - cam.oy) * k;
  cam.scale = ns; cam.user = true;
  clampCam(); requestDraw();
}
function ensureVisible(i) {
  const { px, py } = cellScreen(i);
  const m = cam.scale * 1.5;
  if (px > m && py > m && px < G.cw - m && py < G.ch - m) return;
  cam.ox += G.cw / 2 - px; cam.oy += G.ch / 2 - py; cam.user = true;
  clampCam(); requestDraw();
}
function cellScreen(i) {
  return { px: game.B.x[i] * cam.scale + cam.ox, py: game.B.y[i] * cam.scale + cam.oy };
}
function pick(sx, sy) {
  const wx = (sx - cam.ox) / cam.scale, wy = (sy - cam.oy) / cam.scale;
  const fq = (SQ3 / 3) * wx - wy / 3, fr = (2 / 3) * wy, fs = -fq - fr;
  let q = Math.round(fq), r = Math.round(fr), s = Math.round(fs);
  const dq = Math.abs(q - fq), dr = Math.abs(r - fr), ds = Math.abs(s - fs);
  if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s;
  const i = game.B.at(q, r);
  return i === undefined ? -1 : i;
}

/* ---------------- Effects ---------------- */

function explode(px, py) {
  const cols = ['#fff6c0', '#ffd166', '#ff8a3d', '#ff4b3b', '#6b6470', '#3a3540'];
  for (let k = 0; k < 64; k++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 520;
    fx.parts.push({
      x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 140, g: 700, drag: 0.985,
      life: 0, max: 0.6 + Math.random() * 0.9, size: 2 + Math.random() * 6,
      color: cols[Math.floor(Math.random() * cols.length)], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, hex: Math.random() < 0.6,
    });
  }
  for (let k = 0; k < 14; k++) {
    const a = Math.random() * Math.PI * 2, sp = 20 + Math.random() * 60;
    fx.parts.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, g: -30, drag: 0.97, life: 0, max: 1.2 + Math.random(), size: 14 + Math.random() * 18, color: 'smoke', rot: 0, vr: 0 });
  }
  fx.waves.push({ x: px, y: py, t0: now() });
  fx.flashUntil = now() + 180; fx.shakeUntil = now() + 650; fx.shakeAmp = 12;
}
function confetti() {
  for (let k = 0; k < 160; k++) {
    fx.parts.push({
      x: Math.random() * G.cw, y: -20 - Math.random() * G.ch * 0.6,
      vx: (Math.random() - 0.5) * 90, vy: 80 + Math.random() * 140, g: 120, drag: 0.995,
      life: 0, max: 3.5 + Math.random() * 2, size: 5 + Math.random() * 6,
      color: T.confetti[Math.floor(Math.random() * T.confetti.length)], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 9,
      hex: true, flutter: Math.random() * 6,
    });
  }
  requestDraw(5500);
}

/* ---------------- Rendering ---------------- */

function requestDraw(ms = 0) {
  ui.animUntil = Math.max(ui.animUntil, now() + ms);
  if (!ui.raf) ui.raf = requestAnimationFrame(frame);
}
function frame(t) {
  ui.raf = 0;
  const dt = Math.min(0.05, (t - (ui.lastT || t)) / 1000);
  ui.lastT = t;
  draw(t, dt);
  if (t < ui.animUntil || fx.parts.length || fx.waves.length) ui.raf = requestAnimationFrame(frame);
  else ui.lastT = 0;
}

function ensureSprites() {
  const R = cam.scale * G.dpr;
  const key = settings.theme + ':' + Math.round(R * 4);
  if (key !== G.spriteKey) { G.sprites = buildSprites(R); G.spriteKey = key; }
  return G.sprites;
}

function hexStroke(px, py, R, color, width, alpha = 1) {
  ctx.globalAlpha = alpha;
  poly(ctx, hexPts(px, py, R)); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  ctx.globalAlpha = 1;
}

function draw(t, dt) {
  const g = game;
  if (!g) return;
  const B = g.B, dpr = G.dpr, W = canvas.width, H = canvas.height;
  const sp = ensureSprites();
  const S = sp.size, half = S / 2, R = cam.scale * dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  let sx = 0, sy = 0;
  if (t < fx.shakeUntil) {
    const k = (fx.shakeUntil - t) / 650;
    sx = (Math.random() - 0.5) * fx.shakeAmp * k * dpr; sy = (Math.random() - 0.5) * fx.shakeAmp * k * dpr;
  }
  const ox = cam.ox * dpr + sx, oy = cam.oy * dpr + sy, s = R;
  const lost = g.phase === 'lost', won = g.phase === 'won', live = !lost && !won && !busy;
  const subtract = settings.subtract;

  for (let i = 0; i < B.n; i++) {
    const px = B.x[i] * s + ox, py = B.y[i] * s + oy;
    if (px < -S || py < -S || px > W + S || py > H + S) continue;
    const st = g.st[i];
    const revealedNow = st === 1 && t >= g.revealAt[i];

    if (!revealedNow) {
      // Lost: show mines and wrong flags as the blast wave passes
      if (lost && t >= g.showAt[i] && g.showAt[i] > 0) {
        if (g.mine[i] && st !== 2) {
          ctx.drawImage(sp.revealed, px - half, py - half);
          const k = clamp((t - g.showAt[i]) / 260, 0, 1), sc = 0.3 + 0.7 * easeOutBack(k);
          ctx.drawImage(sp.mine, px - (half * sc), py - (half * sc), S * sc, S * sc);
          continue;
        }
        if (st === 2 && !g.mine[i]) {
          ctx.drawImage(sp.revealed, px - half, py - half);
          ctx.globalAlpha = 0.45; ctx.drawImage(sp.flag, px - half, py - half); ctx.globalAlpha = 1;
          ctx.drawImage(sp.cross, px - half, py - half);
          continue;
        }
      }
      const pressed = live && ui.pressed.has(i) && st === 0;
      ctx.drawImage(pressed ? sp.revealed : sp.covered, px - half, py - half);
      if (live && ui.hover === i && st !== 1 && !pressed) {
        poly(ctx, hexPts(px, py, R * 0.935)); ctx.fillStyle = T.hover; ctx.fill();
      }
      if (st === 2) {
        const fa = g.flagAt[i];
        if (t < fa) { /* win auto-flag not landed yet */ }
        else {
          const k = clamp((t - fa) / 260, 0, 1);
          const sc = 1 + 0.7 * (1 - easeOutCubic(k));
          ctx.globalAlpha = k < 1 ? Math.min(1, k * 2) : 1;
          ctx.drawImage(sp.flag, px - half * sc, py - half * sc - (1 - k) * R * 0.5, S * sc, S * sc);
          ctx.globalAlpha = 1;
        }
      }
    } else {
      const hit = i === g.hitCell;
      ctx.drawImage(hit ? sp.hit : sp.revealed, px - half, py - half);
      const k = clamp((t - g.revealAt[i]) / 230, 0, 1);
      if (hit) {
        ctx.drawImage(sp.mine, px - half, py - half);
      } else {
        const n = g.cnt[i];
        if (n) {
          let spr = sp.nums[n], alpha = 1;
          if (subtract) {
            let f = 0;
            for (const j of B.nb[i]) if (g.st[j] === 2 && (!won || t >= g.flagAt[j])) f++;
            const v = n - f;
            if (v < 0) spr = sp.nums[7];
            else if (v === 0) alpha = 0.22;
            else spr = sp.nums[v];
          }
          const sc = k < 1 ? 0.35 + 0.65 * easeOutBack(k) : 1;
          ctx.globalAlpha = alpha * Math.min(1, k * 1.6);
          ctx.drawImage(spr, px - half * sc, py - half * sc, S * sc, S * sc);
          ctx.globalAlpha = 1;
        }
      }
      if (k < 1) {
        // covered tile sinking away
        const e = 1 - easeOutCubic(k), sc = 0.55 + 0.45 * e;
        ctx.globalAlpha = e;
        ctx.drawImage(sp.covered, px - half * sc, py - half * sc, S * sc, S * sc);
        ctx.globalAlpha = 1;
      }
    }

    // chord-fail flash
    const ft = ui.flash.get(i);
    if (ft !== undefined) {
      const k = (t - ft) / 420;
      if (k >= 1) ui.flash.delete(i);
      else hexStroke(px, py, R * 0.86, T.danger, Math.max(2, R * 0.12), Math.sin(k * Math.PI));
    }

    // win ripple
    if (won) {
      const k = (t - g.winAt - B.dist(i, g.winOrigin) * 40) / 520;
      if (k > 0 && k < 1) {
        ctx.globalAlpha = Math.sin(k * Math.PI) * (T.glow ? 0.45 : 0.6);
        if (T.glow) ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(sp.glow, px - half, py - half);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      }
    }
  }

  // neighbor guide around hovered / pressed number
  const guide = ui.guide >= 0 ? ui.guide : -1;
  if (live && guide >= 0 && g.st[guide] === 1 && g.cnt[guide]) {
    for (const j of B.nb[guide]) {
      if (g.st[j] === 1) continue;
      hexStroke(B.x[j] * s + ox, B.y[j] * s + oy, R * 0.84, T.neighbor, Math.max(1.5, R * 0.07), 0.9);
    }
  }

  // hint ring
  if (ui.hint && !lost && !won) {
    const h = ui.hint, px = B.x[h.cell] * s + ox, py = B.y[h.cell] * s + oy;
    const col = h.kind === 'safe' ? T.safe : h.kind === 'mine' ? T.danger : T.warn;
    const ph = ((t - h.t) / 900) % 1;
    ctx.save();
    ctx.shadowColor = col; ctx.shadowBlur = R * 0.6;
    hexStroke(px, py, R * 0.9, col, Math.max(2.5, R * 0.14), 0.95);
    ctx.restore();
    hexStroke(px, py, R * (0.95 + ph * 0.7), col, Math.max(2, R * 0.08), 1 - ph);
  }

  // shock waves
  for (let w = fx.waves.length - 1; w >= 0; w--) {
    const wv = fx.waves[w], k = Math.max(0, (t - wv.t0) / 700);
    if (k >= 1) { fx.waves.splice(w, 1); continue; }
    ctx.beginPath(); ctx.arc((wv.x * dpr) + sx, (wv.y * dpr) + sy, (20 + easeOutCubic(k) * 260) * dpr, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,210,150,${(1 - k) * 0.8})`; ctx.lineWidth = (1 - k) * 14 * dpr; ctx.stroke();
  }

  // particles
  for (let p = fx.parts.length - 1; p >= 0; p--) {
    const q = fx.parts[p];
    q.life += dt;
    if (q.life >= q.max) { fx.parts.splice(p, 1); continue; }
    q.vx *= q.drag; q.vy = q.vy * q.drag + q.g * dt;
    if (q.flutter !== undefined) { q.flutter += dt * 5; q.x += Math.sin(q.flutter) * 30 * dt; }
    q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
    const a = 1 - q.life / q.max;
    const X = q.x * dpr, Y = q.y * dpr, sz = q.size * dpr;
    if (q.color === 'smoke') {
      const rr = sz * (1 + q.life * 1.5);
      const gr = ctx.createRadialGradient(X, Y, 0, X, Y, rr);
      gr.addColorStop(0, `rgba(60,55,65,${0.35 * a})`); gr.addColorStop(1, 'rgba(60,55,65,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X, Y, rr, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    ctx.globalAlpha = Math.min(1, a * 1.5);
    ctx.fillStyle = q.color;
    ctx.save(); ctx.translate(X, Y); ctx.rotate(q.rot);
    if (q.flutter !== undefined) ctx.scale(1, Math.abs(Math.cos(q.flutter * 0.8)) * 0.8 + 0.2);
    if (q.hex) { poly(ctx, hexPts(0, 0, sz / 2)); ctx.fill(); }
    else ctx.fillRect(-sz / 2, -sz / 4, sz, sz / 2);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // blast flash
  if (t < fx.flashUntil) {
    ctx.fillStyle = `rgba(${fx.flashColor},${((fx.flashUntil - t) / 180) * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }

  if (ui.hint || ui.flash.size) ui.animUntil = Math.max(ui.animUntil, t + 100);
}

/* ---------------- Input ---------------- */

const pointers = new Map();
let gesture = null;
ui.guide = -1;

function localXY(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function setPressed(i, chordPreview) {
  ui.pressed.clear();
  if (i < 0 || !game || game.phase === 'won' || game.phase === 'lost') return;
  if (game.st[i] === 0 && !chordPreview) ui.pressed.add(i);
  else if (game.st[i] === 1) for (const j of game.B.nb[i]) if (game.st[j] === 0) ui.pressed.add(j);
  requestDraw();
}

canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  canvas.setPointerCapture(e.pointerId);
  const p = localXY(e);
  pointers.set(e.pointerId, p);
  if (pointers.size === 2) {
    clearTimeout(gesture?.timer);
    const [a, b] = [...pointers.values()];
    gesture = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), s0: cam.scale, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    setPressed(-1);
    return;
  }
  if (pointers.size > 2) return;
  const cell = pick(p.x, p.y);
  gesture = { type: 'tap', x0: p.x, y0: p.y, lx: p.x, ly: p.y, cell, button: e.button, touch: e.pointerType !== 'mouse', long: false };
  if (e.button === 0) {
    const flagMode = settings.mode === 'flag';
    if (cell >= 0 && !(flagMode && game.st[cell] === 0)) { setPressed(cell); if (game.phase === 'playing' || game.phase === 'ready') setFace('press'); }
    ui.guide = cell >= 0 && game.st[cell] === 1 ? cell : -1;
    if (gesture.touch && cell >= 0) {
      gesture.timer = setTimeout(() => {
        if (!gesture || gesture.type !== 'tap') return;
        gesture.long = true;
        setPressed(-1); setFace('idle');
        const st = game.st[cell];
        if (st === 1) act(cell, 'chord');
        else act(cell, settings.mode === 'flag' ? 'dig' : 'flag');
        buzz(18);
      }, 360);
    }
  } else if (e.button === 1) {
    setPressed(cell, true);
  }
});

canvas.addEventListener('pointermove', (e) => {
  const p = localXY(e);
  if (!pointers.has(e.pointerId)) {
    if (e.pointerType === 'mouse') {
      const c = pick(p.x, p.y);
      if (c !== ui.hover) {
        ui.hover = c;
        ui.guide = c >= 0 && game.st[c] === 1 && game.cnt && game.cnt[c] ? c : -1;
        canvas.classList.toggle('hot', c >= 0 && game.st[c] !== 1 || ui.guide >= 0);
        requestDraw();
      }
    }
    return;
  }
  pointers.set(e.pointerId, p);
  if (!gesture) return;
  if (gesture.type === 'pinch' && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    cam.ox += mx - gesture.mx; cam.oy += my - gesture.my;
    gesture.mx = mx; gesture.my = my;
    zoomAt(mx, my, (gesture.s0 * (d / gesture.d0)) / cam.scale);
    return;
  }
  if (gesture.type === 'tap') {
    const moved = Math.hypot(p.x - gesture.x0, p.y - gesture.y0);
    if (moved > (gesture.touch ? 10 : 6)) {
      clearTimeout(gesture.timer);
      gesture.type = 'pan';
      setPressed(-1); ui.guide = -1;
      if (game.phase === 'playing' || game.phase === 'ready') setFace('idle');
      canvas.classList.add('grab');
    } else {
      const c = pick(p.x, p.y);
      if (c !== gesture.cell && gesture.button === 0 && !gesture.long) {
        gesture.cell = c;
        setPressed(c);
        ui.guide = c >= 0 && game.st[c] === 1 ? c : -1;
      }
    }
  }
  if (gesture.type === 'pan') {
    cam.ox += p.x - gesture.lx; cam.oy += p.y - gesture.ly; cam.user = true;
    clampCam(); requestDraw();
  }
  gesture.lx = p.x; gesture.ly = p.y;
});

function endPointer(e, cancel) {
  pointers.delete(e.pointerId);
  canvas.classList.remove('grab');
  if (!gesture) return;
  if (gesture.type === 'pinch') { if (pointers.size === 0) gesture = null; else gesture.type = 'done'; return; }
  if (gesture.type === 'done') { if (pointers.size === 0) gesture = null; return; }
  clearTimeout(gesture.timer);
  const g0 = gesture;
  gesture = null;
  setPressed(-1);
  if (!g0.touch) ui.guide = ui.hover >= 0 && game.st[ui.hover] === 1 ? ui.hover : -1; else ui.guide = -1;
  if (game.phase === 'playing' || game.phase === 'ready') setFace('idle');
  if (cancel || g0.type !== 'tap' || g0.long || g0.cell < 0) { requestDraw(); return; }
  const i = g0.cell;
  if (g0.button === 2) act(i, game.st[i] === 1 ? 'chord' : 'flag');
  else if (g0.button === 1) act(i, 'chord');
  else if (g0.button === 0) act(i, settings.mode === 'flag' ? 'flag' : 'dig');
  requestDraw();
}
canvas.addEventListener('pointerup', (e) => endPointer(e, false));
canvas.addEventListener('pointercancel', (e) => endPointer(e, true));
canvas.addEventListener('pointerleave', () => { if (ui.hover !== -1) { ui.hover = -1; if (!gesture) ui.guide = -1; requestDraw(); } });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const p = localXY(e);
  if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) zoomAt(p.x, p.y, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)));
  else { cam.ox -= e.deltaX; cam.user = true; clampCam(); requestDraw(); }
}, { passive: false });

document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  const h = ui.hover;
  if (k === ' ' || k === 'f') { e.preventDefault(); if (h >= 0) act(h, game.st[h] === 1 ? 'chord' : 'flag'); }
  else if (k === 'd' || k === 'enter') { if (h >= 0) act(h, 'dig'); }
  else if (k === 'n') newGame();
  else if (k === 'h') hint();
  else if (k === '0') fit();
  else if (k === '=' || k === '+') zoomAt(G.cw / 2, G.ch / 2, 1.2);
  else if (k === '-') zoomAt(G.cw / 2, G.ch / 2, 1 / 1.2);
  else if (k === 'm') toggleSound();
  else if (k === 'x') setMode(settings.mode === 'dig' ? 'flag' : 'dig');
});

/* ---------------- HUD / UI ---------------- */

const FACE_HEX = '42.2,13.5 42.2,34.5 24,45 5.8,34.5 5.8,13.5 24,3';
const FACES = {
  idle: '<circle cx="18" cy="22" r="2.7" fill="var(--ink)"/><circle cx="30" cy="22" r="2.7" fill="var(--ink)"/><path d="M17.5 28.5q6.5 6 13 0" fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round"/>',
  press: '<circle cx="18" cy="21" r="3" fill="var(--ink)"/><circle cx="30" cy="21" r="3" fill="var(--ink)"/><ellipse cx="24" cy="31" rx="3.4" ry="4" fill="var(--ink)"/>',
  think: '<circle cx="19" cy="20" r="2.5" fill="var(--ink)"/><circle cx="31" cy="20" r="2.5" fill="var(--ink)"/><path d="M19 31h10" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round"/>',
  dead: '<path d="M15 18.5l6 6M21 18.5l-6 6M27 18.5l6 6M33 18.5l-6 6" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round"/><path d="M16.5 33q3.75-3.5 7.5 0t7.5 0" fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round"/>',
  win: '<path d="M11 19.5h26" stroke="var(--ink)" stroke-width="2.4"/><path d="M12.5 19.5h9.5v3.2a4 4 0 0 1-4 4h-1.5a4 4 0 0 1-4-4zM26 19.5h9.5v3.2a4 4 0 0 1-4 4H30a4 4 0 0 1-4-4z" fill="var(--ink)"/><path d="M16.5 31q7.5 7 15 0" fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round"/>',
};
function faceSVG(kind) {
  return `<defs><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent-2)"/><stop offset="1" stop-color="var(--accent)"/></linearGradient></defs>
    <polygon points="${FACE_HEX}" fill="url(#fg)" stroke="rgba(0,0,0,.18)" stroke-width="1"/>
    <polygon points="24,6 39.6,15 39.6,20" fill="rgba(255,255,255,.25)"/>${FACES[kind]}`;
}
let faceKind = '';
function setFace(kind) {
  if (kind === faceKind) return;
  faceKind = kind;
  $('#face').innerHTML = faceSVG(kind);
  if (kind === 'win' || kind === 'dead') { const b = $('#btnNew'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
}

function pad3(n) { const a = Math.abs(n); return (n < 0 ? '-' : '') + String(a).padStart(n < 0 ? 2 : 3, '0'); }
function updateHud() {
  const g = game;
  const left = g.total - g.flags;
  $('#minesLeft').textContent = pad3(left);
  $('#mineBox').classList.toggle('neg', left < 0);
  const hb = $('#hintBadge');
  hb.hidden = !g.hints; hb.textContent = g.hints;
  updateTimer();
}
function currentTime() {
  const g = game;
  if (!g.started) return 0;
  if (g.phase === 'won' || g.phase === 'lost') return g.elapsed;
  return (now() - g.startedAt) / 1000;
}
function updateTimer() { $('#timer').textContent = pad3(Math.min(999, Math.floor(currentTime()))); }
setInterval(() => { if (game && game.started && game.phase === 'playing') updateTimer(); }, 250);

function updateChip() {
  const c = game.cfg;
  const parts = game.daily
    ? [`Daily · ${new Date(game.daily + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`, SHAPES[c.shape].name, DIFFS[c.diff].name]
    : [SHAPES[c.shape].name, SIZES[c.size], DIFFS[c.diff].name];
  $('#chip').innerHTML = parts.join(' · ') + ` · ${game.total} mines` + (c.noGuess ? ' · <span class="ng">no guess</span>' : '');
  $('#chip').title = `${game.B.n} hexes, ${game.total} mines. Change board`;
}

let toastTimer = 0;
function toast(html, ms = 2600, sticky = false) {
  const el = $('#toast');
  el.innerHTML = html;
  el.classList.add('show');
  clearTimeout(toastTimer);
  if (!sticky) toastTimer = setTimeout(hideToast, ms);
}
function hideToast() { $('#toast').classList.remove('show'); }

function setMode(m) {
  settings.mode = m; saveSettings();
  $('#modeDig').classList.toggle('on', m === 'dig'); $('#modeDig').setAttribute('aria-checked', m === 'dig');
  $('#modeFlag').classList.toggle('on', m === 'flag'); $('#modeFlag').setAttribute('aria-checked', m === 'flag');
}
function toggleSound() {
  settings.sound = !settings.sound; saveSettings();
  document.body.classList.toggle('muted', !settings.sound);
  if (settings.sound) { ensureAudio(); sfx.ui(); }
}
function applyTheme(name) {
  settings.theme = name; saveSettings();
  T = THEMES[name];
  document.body.dataset.theme = name;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--bg').trim() || '#080c18';
  G.spriteKey = '';
  requestDraw();
}

/* ---------------- Dialogs ---------------- */

function openDialog(d) { if (!d.open) d.showModal(); }
function closeDialog(d) { if (d.open) d.close(); }
document.querySelectorAll('dialog').forEach((d) => {
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
});

const fmtTime = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}` : `${s.toFixed(1)}s`);

function shapeSVG(shape) {
  const coords = shapeCells(shape, 'S');
  const pts = coords.map(([q, r]) => [SQ3 * (q + r / 2), 1.5 * r]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, y0 = Math.min(...ys) - 1.1, y1 = Math.max(...ys) + 1.1;
  const polys = pts.map(([x, y]) => `<polygon points="${hexPts(x, y, 0.86).map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' ')}"/>`).join('');
  return `<svg viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${(x1 - x0).toFixed(2)} ${(y1 - y0).toFixed(2)}" aria-hidden="true">${polys}</svg>`;
}

const draft = { shape: settings.shape, size: settings.size, diff: settings.diff };
function seg(el, items, cur, onPick) {
  el.innerHTML = '';
  for (const it of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = it.html;
    b.classList.toggle('on', it.value === cur);
    b.addEventListener('click', () => { onPick(it.value); sfx.ui(); });
    el.appendChild(b);
  }
}
function renderSettings() {
  seg($('#optShape'), Object.keys(SHAPES).map((k) => ({ value: k, html: `${shapeSVG(k)}<span>${SHAPES[k].name}</span>` })), draft.shape, (v) => { draft.shape = v; renderSettings(); });
  seg($('#optSize'), Object.keys(SIZES).map((k) => ({ value: k, html: `<span>${SIZES[k]}</span><small>${shapeCells(draft.shape, k).length}</small>` })), draft.size, (v) => { draft.size = v; renderSettings(); });
  const n = shapeCells(draft.shape, draft.size).length;
  seg($('#optDiff'), Object.keys(DIFFS).map((k) => ({ value: k, html: `<span>${DIFFS[k].name}</span><small>${Math.round(DIFFS[k].d * 100)}%</small>` })), draft.diff, (v) => { draft.diff = v; renderSettings(); });
  seg($('#optTheme'), Object.keys(THEMES).map((k) => ({ value: k, html: `<span class="swatch">${THEMES[k].swatch.map((c) => `<i style="background:${c}"></i>`).join('')}</span><span>${THEMES[k].name}</span>` })), settings.theme, (v) => { applyTheme(v); renderSettings(); });
  $('#optSummary').textContent = `${n} hexes · ${mineCount(n, draft.diff)} mines`;
  $('#optNoGuess').checked = settings.noGuess;
  $('#optSubtract').checked = settings.subtract;
}
function openSettings() {
  Object.assign(draft, { shape: settings.shape, size: settings.size, diff: settings.diff });
  renderSettings();
  openDialog($('#dlgSettings'));
}
$('#optNoGuess').addEventListener('change', (e) => { settings.noGuess = e.target.checked; saveSettings(); });
$('#optSubtract').addEventListener('change', (e) => { settings.subtract = e.target.checked; saveSettings(); requestDraw(); });
$('#dlgSettings').addEventListener('close', () => {
  if ($('#dlgSettings').returnValue === 'start') {
    Object.assign(settings, draft); saveSettings();
    newGame();
  }
  $('#dlgSettings').returnValue = '';
});

function statTile(label, value, hl) { return `<div class="stat${hl ? ' hl' : ''}"><b>${value}</b><span>${label}</span></div>`; }

function resultIcon(won) {
  return `<svg viewBox="0 0 48 48"><defs><linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${won ? 'var(--accent-2)' : '#9aa3b8'}"/><stop offset="1" stop-color="${won ? 'var(--accent)' : '#59617a'}"/></linearGradient></defs><polygon points="${FACE_HEX}" fill="url(#rg)"/>${FACES[won ? 'win' : 'dead']}</svg>`;
}

function showResult(r) {
  const g = game;
  const pct = Math.round((100 * g.opened) / (g.B.n - g.total));
  $('#resIcon').innerHTML = resultIcon(r.won);
  const where = g.daily ? 'Daily board' : `${SHAPES[g.cfg.shape].name} · ${SIZES[g.cfg.size]} · ${DIFFS[g.cfg.diff].name}`;
  if (r.won) {
    $('#resTitle').textContent = g.daily ? 'Daily cleared!' : 'Field cleared!';
    $('#resSub').textContent = `${where}. ${g.B.n - g.total} safe hexes opened around ${g.total} mines${g.cfg.noGuess && g.ngOk ? ', no guessing needed' : ''}.${r.ranked ? '' : ` ${g.hints} hint${g.hints > 1 ? 's' : ''} used, so the time isn't ranked.`}`;
  } else {
    $('#resTitle').textContent = 'Boom.';
    $('#resSub').textContent = `${where}. You cleared ${pct}% of the field. Retry the same layout, or start fresh.`;
  }
  const tiles = [];
  tiles.push(statTile('Time', fmtTime(r.time), r.won && r.newBest && r.ranked));
  if (r.won) {
    tiles.push(statTile(r.newBest && r.ranked ? 'New best' : 'Best', r.best ? fmtTime(r.best) : '–', r.newBest && r.ranked));
    tiles.push(statTile('3BV/s', g.elapsed > 0 ? (g.bbbv / g.elapsed).toFixed(2) : '–'));
  } else {
    tiles.push(statTile('Cleared', `${pct}%`));
    tiles.push(statTile('3BV', g.bbbv));
  }
  tiles.push(statTile(g.daily ? 'Daily streak' : 'Streak', r.streak));
  $('#resStats').innerHTML = tiles.join('');
  $('#resRetry').hidden = r.won;
  openDialog($('#dlgResult'));
}
$('#resNew').addEventListener('click', () => { closeDialog($('#dlgResult')); newGame(); });
$('#resRetry').addEventListener('click', () => { closeDialog($('#dlgResult')); newGame({ retry: true }); });
$('#resView').addEventListener('click', () => closeDialog($('#dlgResult')));

function renderStats() {
  const g = game;
  const s = cfgStats(g.cfg);
  const cur = cfgKey(g.cfg);
  let html = `<p class="muted">${SHAPES[g.cfg.shape].name} · ${SIZES[g.cfg.size]} · ${DIFFS[g.cfg.diff].name}${g.cfg.noGuess ? ' · no guess' : ''}</p>`;
  html += `<div class="grid-stats">${statTile('Played', s.played)}${statTile('Win rate', s.played ? `${Math.round((100 * s.won) / s.played)}%` : '–')}${statTile('Best', s.best ? fmtTime(s.best) : '–', !!s.best)}${statTile('Streak', `${s.streak}<small style="font-size:12px;color:var(--muted)"> / ${s.bestStreak}</small>`)}</div>`;

  // daily strip: last 14 days
  html += '<div class="stats-h">Daily boards</div><div class="daily-strip">';
  const d = new Date();
  d.setDate(d.getDate() - 13);
  for (let k = 0; k < 14; k++) {
    const key = todayKey(d), rec = stats.daily[key];
    const cls = rec?.won ? 'won' : rec?.played ? 'lost' : '';
    html += `<i class="${cls}${key === todayKey() ? ' today' : ''}" title="${key}${rec?.won ? ' · ' + fmtTime(rec.time) : ''}">${d.getDate()}</i>`;
    d.setDate(d.getDate() + 1);
  }
  html += `</div><p class="muted">Streak: ${dailyStreak()} day${dailyStreak() === 1 ? '' : 's'}${stats.daily[todayKey()]?.won ? ` · today ${fmtTime(stats.daily[todayKey()].time)}` : ''}</p>`;

  const rows = Object.entries(stats.configs).filter(([, v]) => v.played).sort((a, b) => b[1].played - a[1].played);
  if (rows.length) {
    html += '<div class="stats-h">All boards</div><table class="stats-table"><tr><th>Board</th><th>Won</th><th>Best</th></tr>';
    for (const [k, v] of rows) {
      const [shape, size, diff, ng] = k.split('-');
      html += `<tr class="${k === cur ? 'cur' : ''}"><td>${SHAPES[shape]?.name || shape} · ${SIZES[size] || size} · ${DIFFS[diff]?.name || diff}${ng ? ' ·&nbsp;NG' : ''}</td><td>${v.won}/${v.played}</td><td>${v.best ? fmtTime(v.best) : '–'}</td></tr>`;
    }
    html += '</table>';
  }
  $('#statsBody').innerHTML = html;
}
$('#statsReset').addEventListener('click', () => {
  if (!confirm('Reset all Hexsweeper statistics? This cannot be undone.')) return;
  stats = { configs: {}, daily: {} }; saveStats(); renderStats();
});
$('#statsClose').addEventListener('click', () => closeDialog($('#dlgStats')));

function renderHelpDiagram() {
  // center "2" with two mines among its six neighbors
  const cells = [[0, 0], ...DIRS];
  const mines = new Set([1, 4]);
  let svg = '';
  cells.forEach(([q, r], idx) => {
    const x = SQ3 * (q + r / 2) * 20, y = 1.5 * r * 20;
    const pts = hexPts(x, y, 18.5).map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
    if (idx === 0) {
      svg += `<polygon points="${pts}" fill="var(--panel-2)" stroke="var(--accent)" stroke-width="2"/><text x="${x}" y="${y + 1}" text-anchor="middle" dominant-baseline="middle" font-weight="900" font-size="20" fill="${THEMES.midnight.nums[2]}">2</text>`;
    } else {
      svg += `<polygon points="${pts}" fill="var(--raise)" stroke="var(--line)"/>`;
      if (mines.has(idx)) svg += `<circle cx="${x}" cy="${y}" r="6.5" fill="var(--text)"/><circle cx="${x - 2}" cy="${y - 2}" r="1.8" fill="var(--panel)"/>`;
    }
  });
  $('#helpHexes').innerHTML = svg;
}

/* ---------------- Wire up ---------------- */

$('#btnNew').addEventListener('click', () => { ensureAudio(); sfx.ui(); newGame(game?.daily && game.phase !== 'won' && game.phase !== 'lost' ? { daily: true } : {}); });
$('#btnSettings').addEventListener('click', openSettings);
$('#chip').addEventListener('click', openSettings);
$('#btnDaily').addEventListener('click', () => { ensureAudio(); newGame({ daily: true }); toast(stats.daily[todayKey()]?.won ? 'Daily board, already cleared today. Play it again for fun.' : 'Today\'s daily board: same layout for everyone.'); });
$('#btnStats').addEventListener('click', () => { renderStats(); openDialog($('#dlgStats')); });
$('#btnHelp').addEventListener('click', () => openDialog($('#dlgHelp')));
$('#helpClose').addEventListener('click', () => closeDialog($('#dlgHelp')));
$('#btnSound').addEventListener('click', toggleSound);
$('#btnHint').addEventListener('click', () => { ensureAudio(); hint(); });
$('#btnFit').addEventListener('click', () => { fit(); sfx.ui(); });
$('#modeDig').addEventListener('click', () => { setMode('dig'); sfx.ui(); });
$('#modeFlag').addEventListener('click', () => { setMode('flag'); sfx.ui(); });

new ResizeObserver(resize).observe(wrap);
window.addEventListener('resize', resize);

applyTheme(settings.theme in THEMES ? settings.theme : 'midnight');
document.body.classList.toggle('muted', !settings.sound);
setMode(settings.mode);
renderHelpDiagram();
resize();
newGame();
if (!localStorage.getItem('hexsweeper.seenHelp')) {
  try { localStorage.setItem('hexsweeper.seenHelp', '1'); } catch { /* ignore */ }
  setTimeout(() => openDialog($('#dlgHelp')), 400);
}

// test hook
window.__hex = { get game() { return game; }, ui, act, hint, newGame, solve, generate, Board, shapeCells, mineCount, mulberry32, fit, cam };
})();

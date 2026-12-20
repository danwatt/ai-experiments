// Landing-page background: a hex board where pale numbered tiles slide and merge, 2048 style.
// Tiles move a few at a time, each toward an equal neighbor when it has one; 2048s glow and clear.
// Registers itself in window.BACKDROPS; index.html starts and stops it. Colors come from the Bluebonnet tokens.
(() => {
  const cv = document.getElementById("hex-bg");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const darkMq = matchMedia("(prefers-color-scheme: dark)");
  const S3 = Math.sqrt(3), TICK = 950, SLIDE = 320, POP = 220, CLEAR = 2600, DENSITY = 0.24;
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const rgb = hex => { const n = parseInt(hex.replace("#", ""), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const ease = u => 1 - (1 - u) ** 3;
  let w, h, R, cells, tiles, grid, pal, active = false, lastTick = 0, now = 0;

  const key = (q, r) => q + "," + r;
  // Flat-top hexes in axial coordinates.
  const center = (q, r) => [R * 1.5 * q, R * S3 * (r + q / 2)];

  function colors() {
    const dark = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : darkMq.matches;
    // 2 and 4 are the palest; the warm colors take over from 256 the way they do in the hex 2048 demos.
    const ramp = [2, 3, 4, 5, 6, 7].map(i => rgb(css(`--chart-seq-${i}`)));
    pal = {
      dark, surface: css("--surface"), line: rgb(css("--bluebonnet")), ink: rgb(css("--ink")), mono: css("--font-mono") || "monospace",
      warm: ["--firewheel", "--paintbrush", "--winecup", "--bluebonnet"].map(n => rgb(css(n))),
      tile(v) { const l = Math.log2(v); return l <= 7 ? ramp[Math.min(5, l - 1)] : this.warm[Math.min(3, l - 8)]; },
    };
    drawGrid();
  }

  function layout() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.max(26, Math.min(44, w / 30));
    cells = new Map();
    const cols = Math.ceil(w / (R * 1.5)) + 1;
    for (let q = -1; q <= cols; q++) {
      const r0 = Math.floor(-q / 2) - 1, r1 = Math.ceil(h / (R * S3) - q / 2) + 1;
      for (let r = r0; r <= r1; r++) cells.set(key(q, r), [q, r]);
    }
    // Keep tiles that still fit; seed the board on the first layout so it never starts empty.
    const old = tiles || new Map();
    tiles = new Map();
    for (const [k, t] of old) if (cells.has(k)) tiles.set(k, t);
    if (!old.size) {
      for (const [k, [q, r]] of cells) if (Math.random() < DENSITY) tiles.set(k, tile(q, r, 2 ** (1 + Math.floor(Math.random() ** 2.2 * 8)), -1e9));
    }
    if (pal) drawGrid();
  }

  function tile(q, r, v, born) { return { q, r, v, born, from: null, moved: -1e9, merged: -1e9, locked: -1e9, dying: 0 }; }
  // Sliding, just merged, or about to be merged into: leave it alone this tick.
  const busy = t => now - t.moved < SLIDE || now - t.merged < SLIDE || now - t.locked < SLIDE * 1.5;

  // The empty board as one cached layer.
  function drawGrid() {
    grid = grid || document.createElement("canvas");
    const dpr = cv.width / w;
    grid.width = cv.width; grid.height = cv.height;
    const g = grid.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = pal.surface; g.fillRect(0, 0, w, h);
    g.strokeStyle = `rgba(${pal.line},${pal.dark ? 0.16 : 0.14})`; g.lineWidth = 1;
    g.beginPath();
    for (const [q, r] of cells.values()) hexPath(g, ...center(q, r), R - 2);
    g.stroke();
  }

  function hexPath(g, x, y, r) {
    for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i, px = x + r * Math.cos(a), py = y + r * Math.sin(a); i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath();
  }

  // One move: slide a tile up to four cells, preferring a line that ends on an equal tile.
  function plan(t) {
    const opts = [];
    for (const [dq, dr] of DIRS) {
      let q = t.q, r = t.r, n = 0, hit = null;
      while (n < 4) {
        const k = key(q + dq, r + dr);
        if (!cells.has(k)) break;
        const o = tiles.get(k);
        if (o) { if (o.v === t.v && !o.dying && !busy(o)) hit = o; break; }
        q += dq; r += dr; n++;
      }
      if (hit) opts.push({ q: hit.q, r: hit.r, hit, w: 6 });
      else if (n) opts.push({ q, r, w: 1 });
    }
    if (!opts.length) return null;
    let x = Math.random() * opts.reduce((s, o) => s + o.w, 0);
    return opts.find(o => (x -= o.w) < 0) || opts[0];
  }

  function step() {
    const list = [...tiles.values()].filter(t => !t.dying && !t.into && !busy(t));
    const moves = Math.max(1, Math.round(list.length / 9));
    for (let i = 0; i < moves && list.length; i++) {
      const t = list.splice(Math.floor(Math.random() * list.length), 1)[0];
      if (busy(t)) continue; // became another tile's merge target this tick
      const m = plan(t);
      if (!m) continue;
      tiles.delete(key(t.q, t.r));
      t.from = [t.q, t.r]; t.q = m.q; t.r = m.r; t.moved = now;
      if (m.hit) { t.into = m.hit; m.hit.locked = now; tiles.set(key(t.q, t.r) + "#" + now, t); }
      else tiles.set(key(t.q, t.r), t);
    }
    // Top the board back up with 2s and the odd 4.
    const target = cells.size * DENSITY;
    for (let n = 0; n < 3 && tiles.size < target; n++) {
      const free = [...cells].filter(([k]) => !tiles.has(k));
      if (!free.length) break;
      const [k, [q, r]] = free[Math.floor(Math.random() * free.length)];
      tiles.set(k, tile(q, r, Math.random() < 0.9 ? 2 : 4, now));
    }
  }

  function settle() {
    for (const [k, t] of tiles) {
      if (t.into && now - t.moved >= SLIDE) { // a merge lands: the target doubles and this tile goes
        tiles.delete(k);
        const o = t.into; o.v *= 2; o.merged = now;
        if (o.v >= 2048) o.dying = now;
      }
      if (t.dying && now - t.dying > CLEAR) tiles.delete(k);
    }
  }

  function frame() {
    if (grid.width !== cv.width) drawGrid();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(grid, 0, 0);
    const dpr = cv.width / w; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const order = [...tiles.values()].sort((a, b) => !!a.into - !!b.into);
    for (const t of order) {
      let [x, y] = center(t.q, t.r);
      const u = Math.min(1, (now - t.moved) / SLIDE);
      if (t.from && u < 1) { const [fx, fy] = center(...t.from); x = fx + (x - fx) * ease(u); y = fy + (y - fy) * ease(u); }
      const born = Math.min(1, (now - t.born) / POP), pop = Math.max(0, 1 - (now - t.merged) / POP);
      const fade = t.dying ? Math.max(0, 1 - (now - t.dying) / CLEAR) : 1;
      const s = (0.4 + 0.6 * ease(born)) * (1 + 0.12 * Math.sin(Math.PI * (1 - pop)) * (pop > 0));
      const c = pal.tile(t.v), a = (pal.dark ? 0.26 : 0.3) * fade;
      if (t.dying) { // a 2048 glows before it clears
        ctx.fillStyle = `rgba(${c},${0.25 * fade})`; ctx.beginPath(); hexPath(ctx, x, y, (R - 2) * (1.15 + 0.35 * (1 - fade))); ctx.fill();
      }
      ctx.fillStyle = `rgba(${c},${a})`; ctx.beginPath(); hexPath(ctx, x, y, (R - 3) * s); ctx.fill();
      ctx.strokeStyle = `rgba(${c},${Math.min(1, a * 1.5)})`; ctx.lineWidth = 1; ctx.stroke();
      const fs = R * (t.v < 100 ? 0.52 : t.v < 1000 ? 0.42 : 0.34) * s;
      ctx.font = `600 ${fs}px ${pal.mono}`;
      ctx.fillStyle = `rgba(${pal.ink},${(pal.dark ? 0.3 : 0.26) * fade})`;
      ctx.fillText(t.v, x, y + 1);
    }
  }

  let raf = 0, lastDraw = 0;
  const loop = t => {
    raf = requestAnimationFrame(loop);
    if (t - lastDraw < 30) return;
    lastDraw = t; now = t;
    if (t - lastTick > TICK) { lastTick = t; step(); }
    settle(); frame();
  };
  const start = () => {
    active = true; cancelAnimationFrame(raf); colors();
    if (reduce.matches) { now = performance.now(); frame(); } else raf = requestAnimationFrame(loop);
  };
  const stop = () => { active = false; cancelAnimationFrame(raf); };
  addEventListener("resize", () => { layout(); if (active && reduce.matches) frame(); });
  darkMq.addEventListener("change", () => { if (active) { colors(); if (reduce.matches) frame(); } });
  reduce.addEventListener("change", () => active && start());
  layout();
  (window.BACKDROPS ||= {}).hex = { canvas: cv, start, stop };
})();

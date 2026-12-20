// Screen savers for Program Manager (progman.html): Flying Armadillos, Pipes, Starfield Simulation and Mystify.
// Each entry: { name, pixel?, opts: [...setup controls], start(canvas, opts) -> stop() }.
// Colors are the 16-color Bluebonnet palette the program icons are dithered into.
(() => {
  const C = {
    white: "#ffffff", silver: "#d5d8e0", gray: "#767b90", ink: "#1b2140", blue: "#3149a3", navy: "#1f2f73",
    periwinkle: "#96a5e4", sky: "#50a9d9", teal: "#0a938e", green: "#448335", olive: "#848f1e", gold: "#f2b230",
    orange: "#f28e42", red: "#bb3a20", plum: "#8e2a6b", pink: "#dc7d94",
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // Sizes the canvas to the screen and runs draw(ctx, dt, W, H, t, k) every frame; k = canvas pixels per CSS pixel.
  // pixel: CSS pixels per canvas pixel, for chunky sprites (the page sets image-rendering: pixelated).
  function loop(canvas, { pixel, onSize, draw }) {
    const g = canvas.getContext("2d");
    let W, H, k, raf, last = performance.now(), t = 0, stopped = false;
    const size = () => {
      k = pixel ? 1 / pixel : Math.min(devicePixelRatio || 1, 2);
      W = canvas.width = Math.max(1, Math.round(innerWidth * k));
      H = canvas.height = Math.max(1, Math.round(innerHeight * k));
      g.imageSmoothingEnabled = false;
      g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
      onSize?.(W, H, k);
    };
    size();
    addEventListener("resize", size);
    const tick = now => {
      if (stopped) return;
      const dt = Math.min(.1, (now - last) / 1000); last = now; t += dt;
      draw(g, dt, W, H, t, k);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { stopped = true; cancelAnimationFrame(raf); removeEventListener("resize", size); };
  }

  // ---------- Flying Armadillos: winged armadillos and bluebonnet sprigs crossing the screen ----------
  // Sprites are drawn with paths on a tiny canvas, then snapped to the palette with hard edges.
  const SPRITE_COLORS = [C.ink, C.gray, C.silver, C.white, C.pink, C.blue, C.navy, C.periwinkle, C.green, C.olive].map(rgb);
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  function crisp(c) {
    const g = c.getContext("2d"), img = g.getImageData(0, 0, c.width, c.height), p = img.data;
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 90) { p[i + 3] = 0; continue; }
      let best = SPRITE_COLORS[0], bd = Infinity;
      for (const q of SPRITE_COLORS) { const d = (p[i] - q[0]) ** 2 + (p[i + 1] - q[1]) ** 2 + (p[i + 2] - q[2]) ** 2; if (d < bd) { bd = d; best = q; } }
      p[i] = best[0]; p[i + 1] = best[1]; p[i + 2] = best[2]; p[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  const WING = [[0, -1.5], [6, -3.5], [12, -4.5], [16, -3.5], [15, -.5], [12, .5], [13, 2.5], [9, 1.5], [9, 3.5], [5, 1.5], [4, 3], [0, 1.5]];
  function armadillo(a) {   // facing left; a = wing angle in radians above horizontal
    const c = mk(40, 36), g = c.getContext("2d");
    g.translate(0, 8); g.lineWidth = 1; g.strokeStyle = C.ink; g.lineJoin = "round";
    const path = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
    // tail
    g.fillStyle = C.gray; path([[31, 16], [39, 22], [38, 23.5], [30, 20]]); g.fill(); g.stroke();
    // legs, tucked up for flight
    g.fillStyle = C.gray;
    for (const x of [12, 16, 24, 28]) { g.fillRect(x, 19, 3, 3); g.strokeRect(x + .5, 19.5, 2, 2.5); }
    // head and ear
    g.fillStyle = C.silver; path([[12.5, 11], [12.5, 20], [5, 20], [1.5, 19.5], [2, 17.5]]); g.fill(); g.stroke();
    g.fillStyle = C.pink; g.beginPath(); g.ellipse(10.5, 10, 1.6, 3, -.4, 0, 7); g.fill(); g.stroke();
    g.fillRect(1, 18, 2, 2);
    // banded shell
    g.beginPath(); g.ellipse(21, 19.5, 11, 10, 0, Math.PI, 0); g.closePath();
    g.save(); g.fillStyle = C.gray; g.fill(); g.clip();
    g.fillStyle = C.silver; for (let x = 13; x <= 30; x += 4) g.fillRect(x, 8, 1.5, 12);
    g.restore(); g.stroke();
    g.fillStyle = C.ink; g.fillRect(10, 19, 23, 1.5);
    g.fillRect(6.5, 15, 1.5, 1.5);   // eye
    // wing from the top of the shell
    const S = [20, 10.5], u = [Math.cos(a), -Math.sin(a)], v = [Math.sin(a), Math.cos(a)];
    const at = ([x, y]) => [S[0] + u[0] * x + v[0] * y, S[1] + u[1] * x + v[1] * y];
    g.fillStyle = C.white; path(WING.map(at)); g.fill(); g.stroke();
    g.strokeStyle = C.silver; g.beginPath(); g.moveTo(...at([2, .3])); g.lineTo(...at([12, -1.5])); g.stroke();
    return crisp(c);
  }
  function sprig() {
    const c = mk(22, 36), g = c.getContext("2d");
    g.strokeStyle = C.green; g.lineWidth = 2; g.beginPath(); g.moveTo(11, 35); g.lineTo(11, 8); g.stroke();
    g.lineWidth = 1; g.strokeStyle = C.navy; g.fillStyle = C.green;
    for (const [x, y, r] of [[6, 31, -.5], [16, 32, .5]]) { g.beginPath(); g.ellipse(x, y, 5.5, 2, r, 0, 7); g.fill(); g.stroke(); }
    for (let i = 0; i < 8; i++) {
      const y = 27 - i * 2.7, side = i % 2 ? 1 : -1, r = 3.1 - i * .2, x = 11 + side * (3.4 - i * .2);
      g.fillStyle = i >= 6 ? C.white : C.blue; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
      if (i < 6) { g.fillStyle = C.periwinkle; g.fillRect(x - 1.2, y - 1.2, 1.4, 1.4); }
    }
    g.fillStyle = C.white; g.beginPath(); g.arc(11, 5.5, 2.2, 0, 7); g.fill(); g.stroke();
    return crisp(c);
  }

  const armadillos = {
    name: "Flying Armadillos",
    pixel: true,
    opts: [
      { key: "speed", label: "&Speed", min: 1, max: 10, def: 5, lo: "Slow", hi: "Fast" },
      { key: "count", label: "&Armadillos", min: 3, max: 30, def: 10, lo: "Few", hi: "Many" },
      { key: "flowers", label: "&Bluebonnets too", type: "check", def: true },
    ],
    start(canvas, o) {
      const frames = [1.15, .5, -.2, .5].map(armadillo), flower = sprig();
      let things = [];
      // New ones enter along the top or the right edge and fly down and to the left.
      const make = (W, H, anywhere) => {
        const s = { flower: o.flowers && Math.random() < .3, sp: rand(.7, 1.3), ph: rand(0, 4) };
        if (s.flower) s.sp *= .8;
        if (anywhere) { s.x = rand(0, W + 40); s.y = rand(-40, H); }
        else if (Math.random() < W / (W + H)) { s.x = rand(0, W + 40); s.y = -40; }
        else { s.x = W + 2; s.y = rand(-40, H * .7); }
        return s;
      };
      return loop(canvas, {
        pixel: innerWidth < 700 ? 2 : 3,
        onSize: (W, H) => {
          const n = Math.round(o.count * clamp(W * H / (480 * 300), .4, 2));
          things = Array.from({ length: n }, () => make(W, H, true)).sort((a, b) => a.sp - b.sp);
        },
        draw: (g, dt, W, H, t) => {
          g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
          const v = 6 + o.speed * 5;   // canvas pixels a second
          for (const s of things) {
            s.x -= v * s.sp * dt; s.y += v * s.sp * dt * .5;
            if (s.x < -44 || s.y > H + 2) Object.assign(s, make(W, H, false));
            const img = s.flower ? flower : frames[Math.floor(t * (3 + o.speed * .6) * s.sp + s.ph) % 4];
            g.drawImage(img, Math.round(s.x), Math.round(s.y));
          }
        },
      });
    },
  };

  // ---------- Pipes: shaded pipes growing through a 3D grid, depth-sorted, then cleared ----------
  const mixHex = (h, t) => { const [r, g, b] = rgb(h), to = t > 0 ? 255 : 0, a = Math.abs(t); return `rgb(${[r, g, b].map(x => Math.round(x + (to - x) * a)).join(",")})`; };
  const PIPE_COLORS = [C.blue, C.red, C.teal, C.gold, C.green, C.plum, C.orange, C.sky, C.silver, C.pink]
    .map(c => ({ hi: mixHex(c, .8), lt: mixHex(c, .35), base: c, dk: mixHex(c, -.6) }));
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const pipes = {
    name: "Pipes",
    opts: [
      { key: "speed", label: "&Speed", min: 2, max: 40, def: 14, lo: "Slow", hi: "Fast" },
      { key: "size", label: "&Pipes before clearing", min: 100, max: 1500, step: 50, def: 600, lo: "Few", hi: "Many" },
      { key: "balls", label: "&Ball joints", type: "check", def: true },
    ],
    start(canvas, o) {
      const R = .22;
      let N, occ, items, pipe, f, cx, cy, dist, acc = 0, phase = "grow", wait = 0, dirty = true;
      const idx = ([i, j, l]) => (l * N[1] + j) * N[0] + i;
      const inside = ([i, j, l]) => i >= 0 && j >= 0 && l >= 0 && i < N[0] && j < N[1] && l < N[2];
      const free = p => inside(p) && !occ[idx(p)];
      const add = (p, d) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
      const world = p => p.map((x, a) => x - (N[a] - 1) / 2);
      const proj = ([X, Y, Z]) => { const s = f / (Z + dist); return [cx + X * s, cy + Y * s, s]; };
      const reset = () => { occ = new Uint8Array(N[0] * N[1] * N[2]); items = []; pipe = null; phase = "grow"; dirty = true; };
      const newPipe = () => {
        for (let tries = 0; tries < 40; tries++) {
          const p = N.map(n => Math.floor(Math.random() * n));
          if (!free(p)) continue;
          occ[idx(p)] = 1;
          pipe = { p, d: pick(DIRS), col: pick(PIPE_COLORS), life: Math.round(rand(25, 90)) };
          const w = world(p); items.push({ ball: true, p: w, z: w[2], col: pipe.col, cap: true });
          return true;
        }
        return false;
      };
      const step = () => {
        if (!pipe && !newPipe()) { phase = "hold"; wait = 1.5; return; }
        let d = pipe.d;
        if (!free(add(pipe.p, d)) || Math.random() < .2) {
          const ways = DIRS.filter(dd => free(add(pipe.p, dd)));
          if (!ways.length) { const w = world(pipe.p); items.push({ ball: true, p: w, z: w[2], col: pipe.col, cap: true }); pipe = null; return; }
          const nd = pick(ways);
          if (nd !== d) { const w = world(pipe.p); items.push({ ball: true, p: w, z: w[2], col: pipe.col }); }
          d = nd;
        }
        const np = add(pipe.p, d), a = world(pipe.p), b = world(np);
        occ[idx(np)] = 1;
        items.push({ a, b, z: (a[2] + b[2]) / 2, col: pipe.col });
        pipe.p = np; pipe.d = d;
        if (--pipe.life <= 0) { items.push({ ball: true, p: b, z: b[2], col: pipe.col, cap: true }); pipe = null; }   // done: a new pipe, a new color
        if (items.length >= o.size) { phase = "hold"; wait = 1.5; }
      };
      const render = (g, W, H) => {
        g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
        g.lineCap = "round";
        for (const it of [...items].sort((p, q) => q.z - p.z)) {
          if (it.ball) {
            const [x, y, s] = proj(it.p), r = R * s * (o.balls && !it.cap ? 1.4 : 1);
            const gr = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
            gr.addColorStop(0, it.col.hi); gr.addColorStop(.35, it.col.lt); gr.addColorStop(.75, it.col.base); gr.addColorStop(1, it.col.dk);
            g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
          } else {
            const [x0, y0, s0] = proj(it.a), [x1, y1, s1] = proj(it.b), r = R * (s0 + s1) / 2;
            let nx = y0 - y1, ny = x1 - x0; const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
            if (nx + ny > 0) { nx = -nx; ny = -ny; }   // the lit side faces up and left
            const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
            const gr = g.createLinearGradient(mx + nx * r, my + ny * r, mx - nx * r, my - ny * r);
            gr.addColorStop(0, it.col.lt); gr.addColorStop(.25, it.col.hi); gr.addColorStop(.55, it.col.base); gr.addColorStop(1, it.col.dk);
            g.strokeStyle = gr; g.lineWidth = r * 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
          }
        }
      };
      return loop(canvas, {
        onSize: (W, H) => {
          const short = 8, ratio = W / H;
          N = ratio >= 1 ? [clamp(Math.round(short * ratio), short, 16), short, short] : [short, clamp(Math.round(short / ratio), short, 16), short];
          cx = W / 2; cy = H / 2; dist = N[2] + 5;
          const near = dist - (N[2] - 1) / 2;
          f = Math.min(cx * near / (N[0] / 2), cy * near / (N[1] / 2));
          reset();
        },
        draw: (g, dt, W, H) => {
          if (phase === "grow") {
            acc += dt;
            const every = 1 / o.speed;
            while (acc >= every && phase === "grow") { acc -= every; step(); dirty = true; }
          } else if (phase === "hold") {
            if ((wait -= dt) <= 0) { phase = "fade"; wait = 1; }
          } else {
            g.fillStyle = "rgb(0 0 0 / .12)"; g.fillRect(0, 0, W, H);
            if ((wait -= dt) <= 0) { reset(); acc = 0; }
            return;
          }
          if (dirty) { render(g, W, H); dirty = false; }
        },
      });
    },
  };

  // ---------- Starfield Simulation ----------
  const starfield = {
    name: "Starfield Simulation",
    opts: [
      { key: "warp", label: "&Warp Speed", min: 1, max: 10, def: 4, lo: "Slow", hi: "Fast" },
      { key: "density", label: "Starfield &Density", min: 50, max: 1000, step: 10, def: 300, lo: "Low", hi: "High" },
    ],
    start(canvas, o) {
      let stars = [];
      const spawn = (s, far) => Object.assign(s, { x: rand(-1, 1), y: rand(-1, 1), z: far ? rand(.85, 1) : rand(.05, 1), tint: Math.random() < .12 ? pick([C.periwinkle, C.gold, C.pink]) : "#fff" });
      return loop(canvas, {
        onSize: (W, H, k) => {
          const n = Math.round(o.density * clamp((W * H) / (k * k) / (1440 * 900), .3, 2));
          stars = Array.from({ length: n }, () => spawn({}, false));
        },
        draw: (g, dt, W, H, t, k) => {
          g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
          const cx = W / 2, cy = H / 2, sc = Math.max(cx, cy), v = .03 + o.warp * .05;
          for (const s of stars) {
            s.z -= v * dt;
            const x = cx + s.x / s.z * sc, y = cy + s.y / s.z * sc;
            if (s.z < .02 || x < -4 || y < -4 || x > W + 4 || y > H + 4) { spawn(s, true); continue; }
            const near = 1 - s.z, size = (.8 + near * near * 4.5) * k;
            g.globalAlpha = clamp(near * 1.8, .15, 1);
            g.fillStyle = s.tint;
            g.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), Math.max(1, Math.round(size)), Math.max(1, Math.round(size)));
          }
          g.globalAlpha = 1;
        },
      });
    },
  };

  // ---------- Mystify: bouncing quadrilaterals with trails, slowly changing color ----------
  const MYST_COLORS = [C.periwinkle, C.sky, C.gold, C.pink, C.orange, C.teal, C.white, C.red, C.green, C.blue].map(rgb);
  const mystify = {
    name: "Mystify",
    opts: [
      { key: "polys", label: "&Polygons", min: 1, max: 2, def: 2, lo: "1", hi: "2" },
      { key: "lines", label: "&Lines", min: 1, max: 12, def: 5, lo: "Few", hi: "Many" },
      { key: "speed", label: "&Speed", min: 1, max: 10, def: 5, lo: "Slow", hi: "Fast" },
      { key: "clear", label: "&Clear Screen", type: "check", def: true },
    ],
    start(canvas, o) {
      const GAP = 4, SNAP = 1 / 45;
      let polys = [], acc = 0;
      return loop(canvas, {
        onSize: (W, H, k) => {
          const base = (40 + o.speed * 30) * k;
          polys = Array.from({ length: o.polys }, () => {
            const a = pick(MYST_COLORS);
            return {
              pts: Array.from({ length: 4 }, () => { const ang = rand(0, Math.PI * 2), sp = base * rand(.5, 1); return { x: rand(0, W), y: rand(0, H), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp }; }),
              hist: [], from: a, to: pick(MYST_COLORS), mix: 0,
            };
          });
        },
        draw: (g, dt, W, H, t, k) => {
          for (const p of polys) {
            for (const q of p.pts) {
              q.x += q.vx * dt; q.y += q.vy * dt;
              if (q.x < 0) { q.x = -q.x; q.vx = Math.abs(q.vx); } else if (q.x > W) { q.x = 2 * W - q.x; q.vx = -Math.abs(q.vx); }
              if (q.y < 0) { q.y = -q.y; q.vy = Math.abs(q.vy); } else if (q.y > H) { q.y = 2 * H - q.y; q.vy = -Math.abs(q.vy); }
            }
            p.mix += dt / 3;
            if (p.mix >= 1) { p.mix = 0; p.from = p.to; p.to = pick(MYST_COLORS.filter(c => c !== p.from)); }
          }
          acc += dt;
          if (acc < SNAP) return;
          acc %= SNAP;
          const keep = (o.lines - 1) * GAP + 1;
          for (const p of polys) { p.hist.push(p.pts.map(q => [q.x, q.y])); if (p.hist.length > keep) p.hist.splice(0, p.hist.length - keep); }
          if (o.clear) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); }
          g.lineWidth = Math.max(1, k); g.lineJoin = "miter";
          for (const p of polys) {
            const c = p.from.map((v, i) => Math.round(v + (p.to[i] - v) * p.mix));
            g.strokeStyle = `rgb(${c.join(",")})`;
            g.beginPath();
            const n = p.hist.length;
            for (let i = n - 1; i >= 0 && (o.clear || i === n - 1); i -= GAP) {
              const s = p.hist[i];
              g.moveTo(s[0][0], s[0][1]); for (let j = 1; j < 4; j++) g.lineTo(s[j][0], s[j][1]); g.closePath();
            }
            g.stroke();
          }
        },
      });
    },
  };

  window.PM_SAVERS = { armadillos, pipes, starfield, mystify };
})();

// Landing-page background: arrivals and departures over a Dallas–Fort Worth base map, in south flow
// (the usual Texas wind): DFW lands on 17C, 17L and 18R from the corner posts and departs 17R and 18L;
// Love Field, Alliance, Meacham and Addison add their own traffic. Routes are schematic, not real procedures.
// The map is Bluebonnet's dfw.js (TIGER/Line roads and water, OurAirports runways), loaded when first shown.
// Registers itself in window.BACKDROPS; index.html starts and stops it. Colors come from the Bluebonnet tokens.
(() => {
  const cv = document.getElementById("dfw-bg");
  if (!cv) return;
  const MAP = "./design/bluebonnet-design-system/dist/1.2/maps/dfw.js";
  const ctx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const darkMq = matchMedia("(prefers-color-scheme: dark)");
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const rgb = hex => { const n = parseInt(hex.replace("#", ""), 16); return `${n >> 16},${n >> 8 & 255},${n & 255}`; };
  // Map pixels are about 9.9 to the kilometer; traffic runs at about 3.5x real speed.
  const V_ARR = 3.4, V_FINAL = 2.5, V_DEP = 4.4;
  let map, base, routes = [], planes = [], pal, w, h, s, ox, oy, dpr, active = false, loading = null;

  // ---------- routes, in map pixels ----------
  const runway = (ident, end) => {
    const ap = map.airports.find(a => a[0] === ident), r = ap[4].find(e => e[0] === end || e[3] === end);
    const [t, f] = r[0] === end ? [[r[1], r[2]], [r[4], r[5]]] : [[r[4], r[5]], [r[1], r[2]]];
    const len = Math.hypot(f[0] - t[0], f[1] - t[1]);
    return { t, len, u: [(f[0] - t[0]) / len, (f[1] - t[1]) / len] };
  };
  // A point d pixels down the runway from its threshold (negative: out on final), nudged by dx, dy.
  const at = (rw, d, dx = 0, dy = 0) => [rw.t[0] + rw.u[0] * d + dx, rw.t[1] + rw.u[1] * d + dy];

  // Catmull-Rom through the control points, sampled every 2 px, with arc length at each sample.
  function smooth(pts) {
    const out = [pts[0]], P = [pts[0], ...pts, pts[pts.length - 1]];
    for (let i = 1; i < P.length - 2; i++) {
      const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2));
      for (let k = 1; k <= n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
      }
    }
    const len = [0];
    for (let i = 1; i < out.length; i++) len.push(len[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
    return { pts: out, len, total: len[len.length - 1] };
  }

  // Arrivals join final `fin` pixels out and end with a rollout to 60% of the runway;
  // departures start from the threshold and climb out.
  const arrival = (rw, fin, ...fixes) => ({ kind: "arr", ...smooth([...fixes, at(rw, -fin), rw.t, at(rw, rw.len * 0.6)]), thr: null, rw });
  const departure = (rw, ...exit) => ({ kind: "dep", ...smooth([rw.t, at(rw, rw.len * 0.6), at(rw, rw.len + 80), ...exit]), rw });

  function buildRoutes() {
    const r17C = runway("KDFW", "17C"), r17L = runway("KDFW", "17L"), r18R = runway("KDFW", "18R"), r13R = runway("KDFW", "13R");
    const r17R = runway("KDFW", "17R"), r18L = runway("KDFW", "18L");
    const d13L = runway("KDAL", "13L"), d13R = runway("KDAL", "13R");
    const a16L = runway("KAFW", "16L"), a16R = runway("KAFW", "16R"), m16 = runway("KFTW", "16"), x16 = runway("KADS", "16");
    // name, route, seconds between aircraft
    const list = [
      // Downwind legs run 11 km out from the airport and turn base about 15 km north of it.
      ["DFW from the northeast", arrival(r17C, 150, at(r17C, -600, 380, 0), at(r17C, -300, 70, 0)), 15],
      ["DFW from the southeast", arrival(r17L, 100, at(r17L, 240, 560, 260), at(r17L, 60, 110, 0), at(r17L, -90, 110, 0), at(r17L, -150, 75, 0), at(r17L, -150, 25, 0)), 17],
      ["DFW from the northwest", arrival(r18R, 150, at(r18R, -600, -380, 0), at(r18R, -300, -70, 0)), 15],
      ["DFW from the southwest", arrival(r18R, 100, at(r18R, 240, -560, 260), at(r18R, 60, -110, 0), at(r18R, -90, -110, 0), at(r18R, -150, -75, 0), at(r18R, -150, -25, 0)), 18],
      ["DFW 13R", arrival(r13R, 150, at(r13R, -560, -120, -40), at(r13R, -300)), 34],
      ["DFW 17R east", departure(r17R, at(r17R, r17R.len + 220, 60, 0), at(r17R, r17R.len + 420, 460, 0)), 22],
      ["DFW 17R south", departure(r17R, at(r17R, r17R.len + 260, 20, 0), at(r17R, r17R.len + 640, 120, 0)), 24],
      ["DFW 18L west", departure(r18L, at(r18L, r18L.len + 220, -60, 0), at(r18L, r18L.len + 420, -460, 0)), 22],
      ["DFW 18L south", departure(r18L, at(r18L, r18L.len + 260, -20, 0), at(r18L, r18L.len + 640, -140, 0)), 24],
      ["Love Field", arrival(d13L, 110, [d13L.t[0] + 30, d13L.t[1] - 440], at(d13L, -230, 20, -40)), 20],
      ["Love Field out", departure(d13R, at(d13R, d13R.len + 160), at(d13R, d13R.len + 460, 220, 80)), 20],
      ["Alliance", arrival(a16L, 130, at(a16L, -520, 40, 0), at(a16L, -260)), 38],
      ["Alliance out", departure(a16R, at(a16R, a16R.len + 200, -50, 0), at(a16R, a16R.len + 420, -400, 40)), 38],
      ["Meacham", arrival(m16, 110, at(m16, -460, -160, 0), at(m16, -230)), 46],
      ["Addison", arrival(x16, 100, at(x16, -420, 120, -40), at(x16, -210)), 50],
    ];
    routes = list.map(([name, r, every]) => {
      if (r.kind === "arr") { // arc length at the threshold, for the slowdown on final and the rollout
        let i = r.pts.findIndex(p => Math.hypot(p[0] - r.rw.t[0], p[1] - r.rw.t[1]) < 1.5);
        r.thr = r.len[i < 0 ? r.len.length - 1 : i];
      } else r.lift = r.rw.len * 0.6;
      return Object.assign(r, { name, every, next: 0 });
    });
  }

  const speed = (r, d) => r.kind === "arr"
    ? d < r.thr - 220 ? V_ARR : d < r.thr ? V_FINAL + (V_ARR - V_FINAL) * Math.max(0, (r.thr - 60 - d) / 160) : Math.max(0.35, V_FINAL * (1 - (d - r.thr) / (r.total - r.thr)))
    : d < r.lift ? 0.45 + (V_FINAL - 0.45) * d / r.lift : Math.min(V_DEP, V_FINAL + (d - r.lift) * 0.012);

  function pointAt(r, d) {
    let lo = 0, hi = r.len.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; r.len[m] < d ? lo = m : hi = m; }
    const f = (d - r.len[lo]) / ((r.len[hi] - r.len[lo]) || 1), a = r.pts[lo], b = r.pts[hi];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])];
  }

  // Fill the sky as if traffic had been flowing for a while.
  function seed() {
    planes = [];
    for (const r of routes) {
      let d = r.total * Math.random();
      while (d > 0) { planes.push({ r, d }); d -= r.every * (0.7 + Math.random() * 0.6) * 3.2; }
      r.next = r.every * Math.random();
    }
  }

  // ---------- drawing ----------
  function colors() {
    const dark = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : darkMq.matches;
    pal = {
      dark, surface: css("--surface"), road: rgb(css("--map-boundary")), water: css("--map-water"), label: rgb(css("--map-label")),
      blue: rgb(css("--bluebonnet")), red: rgb(css("--paintbrush")), ink: rgb(css("--ink-muted")),
      ui: css("--font-ui") || "sans-serif", mono: css("--font-mono") || "monospace",
    };
  }

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    if (!map) return;
    const [, , W, H] = map.viewBox.split(" ").map(Number);
    s = Math.max(w / W, h / H) * (w < 700 ? 1.15 : 1);
    // Keep DFW in view: center on it, then clamp so the map still covers the screen.
    const dfw = map.airports.find(a => a[0] === "KDFW");
    ox = Math.min(0, Math.max(w - W * s, w * (w < 700 ? 0.5 : 0.55) - dfw[2] * s));
    oy = Math.min(0, Math.max(h - H * s, h * 0.42 - dfw[3] * s));
    drawBase();
  }

  function drawBase() {
    if (!map || !pal) return;
    base = base || document.createElement("canvas");
    base.width = cv.width; base.height = cv.height;
    const g = base.getContext("2d"), k = 1 / s;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = pal.surface; g.fillRect(0, 0, w, h);
    g.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    g.lineCap = g.lineJoin = "round";
    const P = d => new Path2D(d);
    g.fillStyle = pal.water; g.globalAlpha = pal.dark ? 0.8 : 0.9; g.fill(P(map.water.lakes), "evenodd"); g.globalAlpha = 1;
    g.strokeStyle = `rgba(${pal.blue},.28)`; g.lineWidth = 1.4 * k; g.stroke(P(map.water.rivers));
    g.setLineDash([6 * k, 5 * k]); g.strokeStyle = `rgba(${pal.road},.45)`; g.lineWidth = 1 * k;
    for (const c of Object.values(map.counties)) g.stroke(P(c.d));
    g.setLineDash([]);
    g.strokeStyle = `rgba(${pal.road},${pal.dark ? 0.32 : 0.38})`; g.lineWidth = 0.8 * k; g.stroke(P(map.roads.us));
    g.strokeStyle = `rgba(${pal.road},${pal.dark ? 0.6 : 0.7})`; g.lineWidth = 1.7 * k; g.stroke(P(map.roads.i));

    // Schematic routes, faint and dashed like an approach chart.
    g.setLineDash([2 * k, 5 * k]); g.lineWidth = 1 * k;
    for (const r of routes) {
      g.strokeStyle = `rgba(${r.kind === "arr" ? pal.blue : pal.red},${pal.dark ? 0.22 : 0.2})`;
      g.beginPath(); r.pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
    }
    g.setLineDash([]);
    // Runways.
    g.strokeStyle = `rgba(${pal.ink},${pal.dark ? 0.6 : 0.85})`; g.lineCap = "butt";
    for (const ap of map.airports) {
      g.lineWidth = (ap[0] === "KDFW" || ap[0] === "KDAL" || ap[0] === "KAFW" ? 3 : 2) * k;
      g.beginPath(); for (const e of ap[4]) { g.moveTo(e[1], e[2]); g.lineTo(e[4], e[5]); } g.stroke();
    }

    // Labels in screen pixels: cities, then airport codes.
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scr = (x, y) => [ox + x * s, oy + y * s];
    g.textBaseline = "middle";
    for (const [name, x, y, , tier, side] of map.cities) {
      if (tier > 2 || (tier === 2 && w < 700)) continue;
      const [sx, sy] = scr(x, y);
      g.font = `600 ${tier === 1 ? 13 : 11}px ${pal.ui}`; g.letterSpacing = "0.12em";
      g.fillStyle = `rgba(${pal.label},${tier === 1 ? 0.7 : 0.55})`;
      g.textAlign = side === "w" ? "right" : "left";
      g.fillText(name.toUpperCase(), sx + (side === "w" ? -6 : 6), sy);
      g.beginPath(); g.arc(sx, sy, tier === 1 ? 2.5 : 1.8, 0, Math.PI * 2); g.fill();
    }
    g.letterSpacing = "0px"; g.font = `500 11px ${pal.mono}`; g.fillStyle = `rgba(${pal.ink},.8)`; g.textAlign = "left";
    for (const [ident, , x, y, rws] of map.airports) {
      if (!["KDFW", "KDAL", "KAFW", "KFTW"].includes(ident)) continue;
      const xs = rws.flatMap(e => [e[1], e[4]]), [sx, sy] = scr(Math.max(...xs) + 6 / s, y);
      g.fillText(ident.slice(1), sx + 4, sy);
    }
  }

  function frame(dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(base, 0, 0);
    if (dt) {
      for (const r of routes) {
        r.next -= dt;
        if (r.next <= 0) { planes.push({ r, d: 0 }); r.next = r.every * (0.6 + Math.random() * 0.8); }
      }
      for (const p of planes) p.d += speed(p.r, p.d) * dt;
      planes = planes.filter(p => p.d < p.r.total);
    }
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    const k = 1 / s;
    ctx.lineCap = "round";
    for (const p of planes) {
      const r = p.r, c = r.kind === "arr" ? pal.blue : pal.red;
      // Fade in at the start of a route; arrivals fade out as they slow on the runway.
      const a = Math.min(1, p.d / 40, r.kind === "arr" && p.d > r.thr ? 1 - (p.d - r.thr) / (r.total - r.thr) : 1, (r.total - p.d) / 30);
      // Trail: the last 110 px of the route behind the aircraft, in steps that fade toward the tail.
      const tail = Math.max(0, p.d - 110), steps = 6;
      ctx.lineWidth = 1.6 * k;
      for (let i = 0; i < steps; i++) {
        const d0 = tail + (p.d - tail) * i / steps, d1 = tail + (p.d - tail) * (i + 1) / steps;
        if (d1 <= d0) continue;
        ctx.strokeStyle = `rgba(${c},${(0.05 + 0.4 * (i + 1) / steps) * a})`;
        ctx.beginPath();
        for (let d = d0; d <= d1 + 0.01; d += Math.max(2, (d1 - d0) / 6)) ctx.lineTo(...pointAt(r, Math.min(d, d1)).slice(0, 2));
        ctx.stroke();
      }
      const [x, y, th] = pointAt(r, p.d), z = 5.5 * k;
      ctx.save(); ctx.translate(x, y); ctx.rotate(th);
      ctx.fillStyle = `rgba(${c},${0.95 * a})`;
      ctx.beginPath(); ctx.moveTo(z * 1.3, 0); ctx.lineTo(-z * 0.8, z * 0.75); ctx.lineTo(-z * 0.35, 0); ctx.lineTo(-z * 0.8, -z * 0.75); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  let raf = 0, last = 0;
  const loop = t => {
    raf = requestAnimationFrame(loop);
    if (t - last < 30) return;
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    frame(dt);
  };
  async function start() {
    active = true; cancelAnimationFrame(raf); colors();
    if (!map) {
      loading ||= import(MAP).then(m => { map = m.default; buildRoutes(); seed(); });
      await loading;
      if (!active) return;
    }
    layout();
    if (reduce.matches) frame(0); else { last = 0; raf = requestAnimationFrame(loop); }
  }
  const stop = () => { active = false; cancelAnimationFrame(raf); };
  addEventListener("resize", () => { layout(); if (active && reduce.matches) frame(0); });
  darkMq.addEventListener("change", () => { if (active) { colors(); drawBase(); if (reduce.matches) frame(0); } });
  reduce.addEventListener("change", () => active && start());
  (window.BACKDROPS ||= {}).dfw = { canvas: cv, start, stop };
})();

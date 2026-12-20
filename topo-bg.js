// Landing-page background: topographic contour lines over made-up Hill Country terrain, drifting slowly
// as the ground under them shifts. Every fifth line is an index contour; valleys below the water line hold
// lakes; lines near the pointer brighten. The terrain is noise, not survey data.
// Registers itself in window.BACKDROPS; index.html starts and stops it. Colors come from the Bluebonnet tokens.
(() => {
  const cv = document.getElementById("topo-bg");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const darkMq = matchMedia("(prefers-color-scheme: dark)");
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const rgb = hex => { const n = parseInt(hex.replace("#", ""), 16); return `${n >> 16},${n >> 8 & 255},${n & 255}`; };
  // Elevation in feet: Hill Country runs about 700 to 1,900. 20 ft contours, index every 100 ft.
  const LO = 700, HI = 1900, STEP = 20, INDEX = 100, WATER = 860;
  let w, h, dpr, G, cols, rows, field, pal, active = false, mouse = null, lake, lakeCtx;

  // ---------- 3D gradient noise (Perlin's improved noise) ----------
  const perm = new Uint8Array(512);
  {
    let seed = 1836; // Texas independence
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (hh, x, y, z) => { const hv = hh & 15, u = hv < 8 ? x : y, v = hv < 4 ? y : hv === 12 || hv === 14 ? x : z; return ((hv & 1) ? -u : u) + ((hv & 2) ? -v : v); };
  function noise(x, y, z) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    const u = fade(x), v = fade(y), q = fade(z);
    const A = perm[X] + Y, AA = perm[A] + Z, AB = perm[A + 1] + Z, B = perm[X + 1] + Y, BA = perm[B] + Z, BB = perm[B + 1] + Z;
    const L = (a, b, t) => a + t * (b - a);
    return L(L(L(grad(perm[AA], x, y, z), grad(perm[BA], x - 1, y, z), u), L(grad(perm[AB], x, y - 1, z), grad(perm[BB], x - 1, y - 1, z), u), v),
      L(L(grad(perm[AA + 1], x, y, z - 1), grad(perm[BA + 1], x - 1, y, z - 1), u), L(grad(perm[AB + 1], x, y - 1, z - 1), grad(perm[BB + 1], x - 1, y - 1, z - 1), u), v), q);
  }
  const fbm = (x, y, z, oct) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f, z + i * 7.1); a *= 0.5; f *= 2.03; } return s; };

  // Terrain at a screen point: warped noise, stretched along a ridge direction, as feet.
  function elevation(x, y, t) {
    const sc = 1 / 520, X = x * sc + t * 0.012, Y = y * sc * 1.25, Z = t * 0.006;
    const wx = fbm(X + 5.2, Y + 1.3, Z, 2), wy = fbm(X - 3.7, Y + 8.1, Z, 2);
    const e = fbm(X + 0.9 * wx, Y + 0.9 * wy, Z * 0.7, 4);
    return LO + (HI - LO) * Math.min(1, Math.max(0, 0.5 + e * 1.05));
  }

  function colors() {
    const dark = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : darkMq.matches;
    pal = { dark, surface: css("--surface"), line: rgb(css(dark ? "--firewheel" : "--paintbrush")), blue: rgb(css("--bluebonnet")), water: css("--map-water") };
  }

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    G = w < 700 ? 9 : 11;
    cols = Math.ceil(w / G) + 1; rows = Math.ceil(h / G) + 1;
    field = new Float32Array(cols * rows);
    lake = lake || document.createElement("canvas");
    lake.width = cols; lake.height = rows; lakeCtx = lake.getContext("2d");
  }

  // Marching squares over the sampled field: one path for ordinary contours, one for index contours.
  function contours() {
    const thin = new Path2D(), thick = new Path2D();
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const a = field[j * cols + i], b = field[j * cols + i + 1], c = field[(j + 1) * cols + i + 1], d = field[(j + 1) * cols + i];
      const lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
      const x = i * G, y = j * G;
      for (let L = Math.ceil(lo / STEP) * STEP; L < hi; L += STEP) {
        const idx = (a > L) | (b > L) << 1 | (c > L) << 2 | (d > L) << 3;
        if (idx === 0 || idx === 15) continue;
        const e = [ // crossing points on the top, right, bottom and left edges
          [x + G * (L - a) / (b - a), y], [x + G, y + G * (L - b) / (c - b)],
          [x + G * (L - d) / (c - d), y + G], [x, y + G * (L - a) / (d - a)],
        ];
        const p = L % INDEX === 0 ? thick : thin;
        const seg = (m, n) => { p.moveTo(e[m][0], e[m][1]); p.lineTo(e[n][0], e[n][1]); };
        switch (idx) {
          case 1: case 14: seg(3, 0); break;
          case 2: case 13: seg(0, 1); break;
          case 3: case 12: seg(3, 1); break;
          case 4: case 11: seg(1, 2); break;
          case 6: case 9: seg(0, 2); break;
          case 7: case 8: seg(3, 2); break;
          case 5: case 10: { // saddle: the cell center decides which corners join
            const mid = (a + b + c + d) / 4 > L;
            if ((idx === 5) === mid) { seg(3, 2); seg(0, 1); } else { seg(3, 0); seg(1, 2); }
          }
        }
      }
    }
    return [thin, thick];
  }

  function frame(t) {
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) field[j * cols + i] = elevation(i * G, j * G, t);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = pal.surface; ctx.fillRect(0, 0, w, h);

    // Lakes: the field below the water line as a tiny image, scaled up smooth.
    const img = lakeCtx.createImageData(cols, rows), [wr, wg, wb] = rgb(pal.water).split(",").map(Number);
    for (let n = 0; n < field.length; n++) {
      const depth = WATER - field[n];
      if (depth <= -8) continue;
      img.data[n * 4] = wr; img.data[n * 4 + 1] = wg; img.data[n * 4 + 2] = wb;
      img.data[n * 4 + 3] = Math.min(1, (depth + 8) / 16) * (pal.dark ? 200 : 235);
    }
    lakeCtx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(lake, 0, 0, cols * G, rows * G);

    const [thin, thick] = contours();
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.strokeStyle = `rgba(${pal.line},${pal.dark ? 0.2 : 0.17})`; ctx.lineWidth = 0.8; ctx.stroke(thin);
    ctx.strokeStyle = `rgba(${pal.line},${pal.dark ? 0.42 : 0.36})`; ctx.lineWidth = 1.5; ctx.stroke(thick);
    if (mouse) { // a soft spotlight that recolors the lines near the pointer
      const g = ctx.createRadialGradient(mouse[0], mouse[1], 0, mouse[0], mouse[1], 240);
      g.addColorStop(0, `rgba(${pal.blue},.9)`); g.addColorStop(1, `rgba(${pal.blue},0)`);
      ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.stroke(thin); ctx.lineWidth = 1.8; ctx.stroke(thick);
    }
  }

  let raf = 0, last = 0;
  const t0 = performance.now() - 60000 * Math.random();
  // The terrain changes slowly: about 12 frames a second is plenty, and half the cost.
  const loop = now => { raf = requestAnimationFrame(loop); if (now - last < 80) return; last = now; frame((now - t0) / 1000); };
  const start = () => { active = true; cancelAnimationFrame(raf); colors(); if (reduce.matches) frame(40); else raf = requestAnimationFrame(loop); };
  const stop = () => { active = false; cancelAnimationFrame(raf); };
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mouse = [e.clientX, e.clientY]; } }, { passive: true });
  document.addEventListener("pointerleave", () => { mouse = null; });
  addEventListener("resize", () => { layout(); if (active && reduce.matches) frame(40); });
  darkMq.addEventListener("change", () => { if (active) { colors(); if (reduce.matches) frame(40); } });
  reduce.addEventListener("change", () => active && start());
  layout();
  (window.BACKDROPS ||= {}).topo = { canvas: cv, start, stop };
})();

/* Drawings: one cement-tile pattern per value, and the numerals.
 *
 * Every pattern repeats six times around the centre, so a tile turned by 60
 * degrees lands exactly on itself. The game uses that turn when tiles join.
 * Tiles are flat-top hexagons in a box from (-50, -43.3) to (50, 43.3).
 */
(function (root) {
  "use strict";

  const R = 47; // corner radius of a tile face; the rest of the cell is grout
  const EDGE = R * Math.sqrt(3) / 2; // centre to the middle of a side

  const C = {
    chalk: "#f6f2e7", bone: "#d3cbb8", sky: "#a6cfdc", ochre: "#e3a92f",
    clay: "#cf5a22", pink: "#f0bda8", red: "#a62a22", wine: "#5f1a33",
    blue: "#275fa8", navy: "#17294f", green: "#17614f", ink: "#18181d",
  };

  const n = (v) => +v.toFixed(2);
  const at = (r, deg) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)];
  const poly = (pts, fill) => `<path fill="${fill}" d="M${pts.map((p) => n(p[0]) + "," + n(p[1])).join("L")}Z"/>`;
  const hexPoints = (r) => [0, 60, 120, 180, 240, 300].map((a) => at(r, a));
  const hexPath = (r) => `M${hexPoints(r).map((p) => p.map(n).join(",")).join("L")}Z`;
  const hex = (r, fill) => `<path fill="${fill}" d="${hexPath(r)}"/>`;
  const ring = (r, color, w) => `<path fill="none" stroke="${color}" stroke-width="${w}" d="${hexPath(r)}"/>`;
  const six = (shape) => [0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a})">${shape}</g>`).join("");

  // Shapes drawn once and then repeated by six(). Corner shapes sit on the
  // right-hand corner, side shapes on the top side.
  const cornerFan = (r, fill) => {
    const [x, y] = [R - r / 2, r * Math.sqrt(3) / 2];
    return `<path fill="${fill}" d="M${R},0L${n(x)},${n(y)}A${r},${r} 0 0 1 ${n(x)},${n(-y)}Z"/>`;
  };
  const cornerKite = (r, half, fill) => poly([[R, 0], [R - r / 2, half], [R - r, 0], [R - r / 2, -half]], fill);
  const cornerPetal = (from, to, bulge, fill) =>
    `<path fill="${fill}" d="M${from},0Q${(from + to) / 2},${bulge} ${to},0Q${(from + to) / 2},${-bulge} ${from},0Z"/>`;
  const sideScallop = (r, fill) => `<path fill="${fill}" d="M${-r},${n(-EDGE)}A${r},${r} 0 0 0 ${r},${n(-EDGE)}Z"/>`;
  const sideTriangle = (half, depth, fill, x = 0) =>
    poly([[x - half, -EDGE], [x + half, -EDGE], [x, -EDGE + depth]], fill);
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${n(y)}" r="${r}" fill="${fill}"/>`;

  // The outer band of a hexagon cut into equilateral triangles, four to a
  // side. Takes seven colours for one sixth of the band; the leftover middle
  // is a plate for the number.
  const PLATE = R * 3 / 4;
  const mosaic = (colors, line) => {
    const s = R / 4;
    const h = s * Math.sqrt(3) / 2;
    const top = (k) => [-R / 2 + k * s, -4 * h];
    const low = (k) => [-PLATE / 2 + k * s, -3 * h];
    const cuts = [0, 1, 2, 3].flatMap((k) => [
      [top(k), top(k + 1), low(k)],
      k < 3 && [top(k + 1), low(k), low(k + 1)],
    ]).filter(Boolean);
    return six(cuts.map((pts, k) => poly(pts, colors[k])).join("")) + ring(PLATE, line, 1.6);
  };

  const DESIGNS = {
    2: { base: C.chalk, num: C.ink, art: ring(39.5, C.bone, 1.8) },
    4: { base: C.sky, num: C.navy, art: six(cornerFan(16, C.chalk) + cornerFan(7.5, C.blue)) },
    8: { base: C.ochre, num: C.ink, art: six(sideScallop(14, C.chalk) + sideScallop(6.5, C.clay)) },
    16: { base: C.clay, num: C.chalk, art: six(sideTriangle(R / 2, 13, C.pink)) + ring(R - 1.2, C.pink, 2.4) },
    32: { base: C.red, num: C.chalk, art: six(cornerKite(17, 5.5, C.chalk) + sideTriangle(8, 7, C.ochre)) },
    64: { base: C.wine, num: C.chalk, art: six(cornerPetal(26, 46, 11, C.pink) + cornerPetal(31, 43, 4.5, C.wine) + dot(0, -34, 3, C.ochre)) },
    128: { base: C.blue, num: C.chalk, art: six(poly([[R, 0], [R * 2 / 3, 9.05], [R * 2 / 3, -9.05]], C.sky) + sideTriangle(14.5, 8.4, C.navy)) + ring(R - 0.9, C.sky, 1.8) },
    256: { base: C.navy, num: C.chalk, art: six(cornerFan(17, C.ochre) + cornerFan(12, C.navy) + cornerFan(7, C.chalk) + sideScallop(6, C.sky)) },
    512: { base: C.green, num: C.chalk, art: six([-1.5, -0.5, 0.5, 1.5].map((k) => sideTriangle(R / 8, 8, C.chalk, k * R / 4)).join("")) + ring(33.5, C.ochre, 1.8) },
    1024: { base: C.ink, num: C.chalk, art: six([-1, 0, 1].map((k) => poly([[k * R / 3 - 5, -EDGE], [k * R / 3 + 5, -EDGE], [k * 10.4 + 1.6, -28], [k * 10.4 - 1.6, -28]], k ? C.chalk : C.red)).join("")) },
    2048: { base: C.chalk, num: C.ink, art: mosaic([C.red, C.navy, C.ochre, C.blue, C.ochre, C.navy, C.red], C.navy) },
    4096: { base: C.navy, num: C.chalk, art: mosaic([C.ochre, C.navy, C.sky, C.chalk, C.sky, C.navy, C.ochre], C.ochre) },
    8192: { base: C.red, num: C.chalk, art: mosaic([C.chalk, C.ink, C.pink, C.red, C.pink, C.ink, C.chalk], C.chalk) },
    16384: { base: C.green, num: C.chalk, art: mosaic([C.ochre, C.ink, C.chalk, C.green, C.chalk, C.ink, C.ochre], C.ochre) },
    32768: { base: C.ochre, num: C.ink, art: mosaic([C.ink, C.chalk, C.red, C.ochre, C.red, C.chalk, C.ink], C.ink) },
    65536: { base: C.ink, num: C.ochre, art: mosaic([C.ochre, C.wine, C.ochre, C.ink, C.ochre, C.wine, C.ochre], C.ochre) },
  };
  const LAST = 65536;
  const design = (value) => DESIGNS[value] || DESIGNS[LAST];

  // Numerals: single strokes that turn at the same 60 degree angles as the
  // tiles. Each sits on a centre line `w` wide and 11 tall.
  const STROKE = 2.7;
  const HALF = STROKE / 2;
  const NUMERALS = {
    0: [6, "M1.7,0H4.3L6,2.94V8.06L4.3,11H1.7L0,8.06V2.94Z"],
    1: [2.4, "M-1,2.9H.4L2.1,0V12.6"],
    2: [6, "M0,3.4V2.94L1.7,0H4.3L6,2.94V3.4L1.6,11H7.5"],
    3: [5.9, "M0,3V2.6L1.5,0H4.2L5.7,2.6V2.9L4.4,5.2H2.2M4.4,5.2L5.9,7.8V8.2L4.3,11H1.6L0,8.23V7.9"],
    4: [6.3, "M7.8,7.9H.6L6.1,-1.63M4.7,-1.5V12.6"],
    5: [5.9, "M5.6,0H.6V4.7H4.3L5.9,7.47V8.23L4.3,11H1.6L0,8.23V7.9"],
    6: [6, "M5.9,3V2.94L4.3,0H1.7L0,2.94V8.06L1.7,11H4.3L6,8.06V7.5L4.5,4.9H0"],
    7: [5.8, "M-1.5,0H5.5V1.2L-1,12.46"],
    8: [6, "M1.7,0H4.3L5.6,2.25V2.9L4.3,5.15H1.7L.4,2.9V2.25ZM1.7,5.15H4.3L6,8.1L4.3,11H1.7L0,8.1Z"],
    9: [6, "M.1,8V8.06L1.7,11H4.3L6,8.06V2.94L4.3,0H1.7L0,2.94V3.5L1.5,6.1H6"],
  };

  // The shared <symbol> sheet every <use> on the page points at.
  function sheet() {
    const faces = Object.entries(DESIGNS).map(([v, d]) =>
      `<symbol id="tile-${v}" viewBox="-50 -43.3 100 86.6" overflow="visible">${hex(R, d.base)}${d.art}</symbol>`);
    const digits = Object.entries(NUMERALS).map(([k, [w, d]]) =>
      `<symbol id="digit-${k}" viewBox="${-HALF} ${-HALF} ${n(w + STROKE)} ${11 + STROKE}">` +
      `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${STROKE}" stroke-miterlimit="8"/></symbol>`);
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${faces.join("")}${digits.join("")}</svg>`;
  }

  // Lays a number out from the left at the given height.
  function number(value, height) {
    const scale = height / (11 + STROKE);
    const gap = 1.5;
    let x = 0;
    const uses = [...String(value)].map((ch) => {
      const w = NUMERALS[ch][0] + STROKE;
      const use = `<use href="#digit-${ch}" x="${n(x * scale)}" y="0" width="${n(w * scale)}" height="${n(height)}"/>`;
      x += w + gap;
      return use;
    });
    return { markup: uses.join(""), width: n((x - gap) * scale), height };
  }

  function numberSvg(value, className = "") {
    const { markup, width, height } = number(value, 20);
    return `<svg class="${className}" viewBox="0 0 ${width} ${height}" aria-hidden="true">${markup}</svg>`;
  }

  const HEIGHTS = [0, 34, 31, 25.5, 20, 16.5, 13.5];

  const face = (value) =>
    `<svg class="face" viewBox="-50 -43.3 100 86.6" aria-hidden="true"><use href="#tile-${DESIGNS[value] ? value : LAST}" x="-50" y="-43.3" width="100" height="86.6"/></svg>`;

  function label(value) {
    const { markup, width, height } = number(value, HEIGHTS[Math.min(String(value).length, 6)]);
    return `<svg class="label" viewBox="-50 -43.3 100 86.6" style="color:${design(value).num}" aria-hidden="true"><g transform="translate(${n(-width / 2)} ${n(-height / 2)})">${markup}</g></svg>`;
  }

  root.HexTiles = { R, sheet, face, label, numberSvg, hexPath };
})(typeof window === "undefined" ? globalThis : window);

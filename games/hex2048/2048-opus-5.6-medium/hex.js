/* Rules only, no DOM. Flat-top hexes in axial coordinates (q, r). */
(function (root) {
  "use strict";
  // Clockwise from straight up, so index = round((screen angle + 90°) / 60°).
  const DIRS = [
    { name: "up", dq: 0, dr: -1 },
    { name: "up-right", dq: 1, dr: -1 },
    { name: "down-right", dq: 1, dr: 0 },
    { name: "down", dq: 0, dr: 1 },
    { name: "down-left", dq: -1, dr: 1 },
    { name: "up-left", dq: -1, dr: 0 },
  ];
  const key = (q, r) => q + "," + r;

  function cells(radius) {
    const out = [];
    for (let q = -radius; q <= radius; q++)
      for (let r = -radius; r <= radius; r++)
        if (Math.abs(q + r) <= radius) out.push({ q, r });
    return out;
  }

  // Every line of cells along each direction, ordered from the wall tiles slide towards.
  const lineCache = {};
  function lines(radius, dir) {
    const id = radius + ":" + dir;
    if (lineCache[id]) return lineCache[id];
    const { dq, dr } = DIRS[dir];
    const all = cells(radius);
    const inside = new Set(all.map((c) => key(c.q, c.r)));
    return (lineCache[id] = all
      .filter((c) => !inside.has(key(c.q + dq, c.r + dr)))
      .map((c) => {
        const line = [];
        for (let { q, r } = c; inside.has(key(q, r)); q -= dq, r -= dr) line.push(key(q, r));
        return line;
      }));
  }

  /* tiles: [{id, v, at}]. Returns {moved, gained, tiles, slides, merges}.
     slides: where every old tile ends up; merges: new tiles made from pairs. */
  function move(tiles, radius, dir, nextId) {
    const at = new Map(tiles.map((t) => [t.at, t]));
    const out = [], slides = [], merges = [];
    let gained = 0, moved = false;
    for (const line of lines(radius, dir)) {
      let slot = 0, open = null; // open: last placed tile, if it may still merge
      for (const cell of line) {
        const t = at.get(cell);
        if (!t) continue;
        let to;
        if (open && open.v === t.v) {
          to = open.at;
          const made = { id: nextId(), v: t.v * 2, at: to };
          out[out.indexOf(open)] = made;
          merges.push(made);
          gained += made.v;
          open = null; // a merged tile can't merge again this move
        } else {
          to = line[slot++];
          open = { id: t.id, v: t.v, at: to };
          out.push(open);
        }
        slides.push({ id: t.id, to });
        if (to !== cell) moved = true;
      }
    }
    return { moved, gained, tiles: out, slides, merges };
  }

  function spawn(tiles, radius, nextId, rnd = Math.random) {
    const used = new Set(tiles.map((t) => t.at));
    const free = cells(radius).map((c) => key(c.q, c.r)).filter((k) => !used.has(k));
    if (!free.length) return null;
    return { id: nextId(), v: rnd() < 0.9 ? 2 : 4, at: free[Math.floor(rnd() * free.length)] };
  }

  const canMove = (tiles, radius) =>
    DIRS.some((_, d) => move(tiles, radius, d, () => 0).moved);

  const api = { DIRS, key, cells, lines, move, spawn, canMove };
  if (typeof module !== "undefined") module.exports = api;
  else root.Hex = api;
})(this);

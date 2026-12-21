/* Rules for 2048 on a hexagonal board. No DOM in here, so it also runs in Node.
 *
 * Cells are flat-topped hexes in axial coordinates (q, r). A board of radius R
 * has 3R(R+1)+1 cells. A grid is a flat array holding each cell's exponent:
 * 0 is empty, 1 is a "2", 11 is a "2048".
 */
(function (root) {
  'use strict';

  const SQRT3 = Math.sqrt(3);

  // Clockwise from the top. Opposite directions are three apart.
  const DIRS = [
    { name: 'up',         q: 0,  r: -1 },
    { name: 'up-right',   q: 1,  r: -1 },
    { name: 'down-right', q: 1,  r: 0 },
    { name: 'down',       q: 0,  r: 1 },
    { name: 'down-left',  q: -1, r: 1 },
    { name: 'up-left',    q: -1, r: 0 },
  ];
  // Unit vectors on screen (y grows downward).
  DIRS.forEach((d) => {
    const x = 1.5 * d.q, y = SQRT3 * (d.r + d.q / 2), len = Math.hypot(x, y);
    d.x = x / len;
    d.y = y / len;
  });

  /** Cells, their centres (hex side = 1) and, per direction, the lines tiles slide along. */
  function createBoard(radius) {
    const cells = [];
    const index = new Map();
    for (let q = -radius; q <= radius; q++) {
      for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) {
        index.set(q + ',' + r, cells.length);
        cells.push({ q, r, x: 1.5 * q, y: SQRT3 * (r + q / 2) });
      }
    }
    // Each line starts at the edge the tiles are pushed against.
    const lines = DIRS.map((d) => {
      const out = [];
      cells.forEach((c, i) => {
        if (index.has((c.q + d.q) + ',' + (c.r + d.r))) return;
        const line = [];
        let q = c.q, r = c.r, at = i;
        while (at !== undefined) {
          line.push(at);
          q -= d.q;
          r -= d.r;
          at = index.get(q + ',' + r);
        }
        out.push(line);
      });
      return out;
    });
    return { radius, cells, lines };
  }

  /**
   * Slide everything one way. Equal tiles merge in pairs, nearest the wall
   * first, and a merged tile can't merge again in the same move.
   * `moves` maps every tile on the board to where it ends up.
   */
  function slide(board, grid, dir) {
    const next = new Array(grid.length).fill(0);
    const moves = [];
    const merges = [];
    let gained = 0;
    let changed = false;
    for (const line of board.lines[dir]) {
      let slot = -1;        // last filled position in this line
      let open = false;     // whether the tile there can still merge
      for (const from of line) {
        const v = grid[from];
        if (!v) continue;
        if (open && next[line[slot]] === v) {
          const to = line[slot];
          next[to] = v + 1;
          gained += 2 ** (v + 1);
          merges.push(to);
          moves.push({ from, to });
          open = false;
          changed = true;
        } else {
          const to = line[++slot];
          next[to] = v;
          moves.push({ from, to });
          open = true;
          if (to !== from) changed = true;
        }
      }
    }
    return { grid: next, moves, merges, gained, changed };
  }

  function legalMoves(board, grid) {
    return DIRS.map((_, d) => slide(board, grid, d).changed);
  }

  /** mulberry32, one step. The state lives in the save, so undoing can't re-roll a spawn. */
  function random(state) {
    const s = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, state: s };
  }

  /** Put one new tile on a random empty cell: a 2 nine times in ten, otherwise a 4. */
  function spawn(grid, rng) {
    const empty = [];
    grid.forEach((v, i) => { if (!v) empty.push(i); });
    if (!empty.length) return { grid, rng, at: -1 };
    const a = random(rng);
    const b = random(a.state);
    const at = empty[Math.floor(a.value * empty.length)];
    const next = grid.slice();
    next[at] = b.value < 0.9 ? 1 : 2;
    return { grid: next, rng: b.state, at };
  }

  const api = { DIRS, createBoard, slide, legalMoves, spawn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Hex2048 = api;
})(typeof self !== 'undefined' ? self : this);

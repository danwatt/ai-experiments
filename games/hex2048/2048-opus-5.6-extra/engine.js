/* Rules for 2048 on a hexagonal board. No DOM in here.
 *
 * Cells use axial coordinates (q, r) on a flat-top grid: q is the column, and
 * r counts down the column. A tile can slide in six directions.
 */
(function (root) {
  "use strict";

  const RADIUS = 2; // 19 cells
  const GOAL = 2048;

  const DIRS = {
    n: { q: 0, r: -1, name: "up" },
    ne: { q: 1, r: -1, name: "up and right" },
    se: { q: 1, r: 0, name: "down and right" },
    s: { q: 0, r: 1, name: "down" },
    sw: { q: -1, r: 1, name: "down and left" },
    nw: { q: -1, r: 0, name: "up and left" },
  };

  const CELLS = [];
  for (let q = -RADIUS; q <= RADIUS; q++) {
    for (let r = -RADIUS; r <= RADIUS; r++) {
      if (Math.abs(q + r) <= RADIUS) CELLS.push({ q, r });
    }
  }
  const indexOf = new Map(CELLS.map((c, i) => [c.q + "," + c.r, i]));
  const neighbor = (i, d) => {
    const j = indexOf.get(CELLS[i].q + d.q + "," + (CELLS[i].r + d.r));
    return j === undefined ? -1 : j;
  };

  // For each direction, every row of cells listed from the wall it slides
  // towards back to the far side.
  const LINES = {};
  for (const key in DIRS) {
    const d = DIRS[key];
    const back = { q: -d.q, r: -d.r };
    LINES[key] = CELLS.map((_, i) => i)
      .filter((i) => neighbor(i, d) < 0)
      .map((start) => {
        const line = [];
        for (let i = start; i >= 0; i = neighbor(i, back)) line.push(i);
        return line;
      });
  }

  // mulberry32, with its state kept in the game so that undoing a move and
  // playing it again brings the same new tile.
  function random(state) {
    state.rng = (state.rng + 0x6d2b79f5) | 0;
    let t = Math.imul(state.rng ^ (state.rng >>> 15), 1 | state.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Adds a 2 (or, one time in ten, a 4) to a random empty cell.
  function spawn(state) {
    const empty = [];
    state.cells.forEach((t, i) => t || empty.push(i));
    if (!empty.length) return -1;
    const i = empty[Math.floor(random(state) * empty.length)];
    state.cells[i] = { id: state.nextId++, value: random(state) < 0.9 ? 2 : 4 };
    return i;
  }

  // `perMove` is how many new tiles arrive after each move. One is the classic
  // rule. Two makes 19 cells about as tight as the 4 by 4 square game.
  function create(seed, perMove = 1) {
    const state = {
      perMove,
      cells: CELLS.map(() => null),
      score: 0,
      moves: 0,
      nextId: 1,
      rng: seed | 0,
      won: false,
    };
    spawn(state);
    spawn(state);
    return state;
  }

  // Slides everything one way. Returns null when nothing would move.
  //   dest[i]  where the tile that was in cell i ended up (-1 for empty cells)
  //   merges   cells that now hold a joined tile
  //   spawned  the cells new tiles landed in
  function move(state, dir) {
    const cells = CELLS.map(() => null);
    const dest = CELLS.map(() => -1);
    const merges = [];
    let nextId = state.nextId;
    let gained = 0;
    let moved = false;

    for (const line of LINES[dir]) {
      let slot = -1; // last filled position along this line
      let open = false; // whether the tile there may still be joined
      for (const i of line) {
        const tile = state.cells[i];
        if (!tile) continue;
        const target = line[slot];
        if (open && cells[target].value === tile.value) {
          cells[target] = { id: nextId++, value: tile.value * 2 };
          gained += tile.value * 2;
          merges.push(target);
          dest[i] = target;
          open = false;
        } else {
          slot++;
          cells[line[slot]] = tile;
          dest[i] = line[slot];
          open = true;
        }
        if (dest[i] !== i) moved = true;
      }
    }
    if (!moved) return null;

    const next = {
      perMove: state.perMove,
      cells,
      score: state.score + gained,
      moves: state.moves + 1,
      nextId,
      rng: state.rng,
      won: state.won || merges.some((i) => cells[i].value >= GOAL),
    };
    const spawned = [];
    for (let k = 0; k < next.perMove; k++) spawned.push(spawn(next));
    return { state: next, dest, merges, spawned: spawned.filter((i) => i >= 0), gained };
  }

  function canMove(state, dir) {
    for (const line of LINES[dir]) {
      for (let k = 1; k < line.length; k++) {
        const tile = state.cells[line[k]];
        const ahead = state.cells[line[k - 1]];
        if (tile && (!ahead || ahead.value === tile.value)) return true;
      }
    }
    return false;
  }

  const isOver = (state) => !Object.keys(DIRS).some((d) => canMove(state, d));
  const highest = (state) => Math.max(...state.cells.map((t) => (t ? t.value : 0)));

  root.HexEngine = {
    RADIUS, GOAL, DIRS, CELLS, LINES,
    create, move, canMove, isOver, highest,
  };
})(typeof window === "undefined" ? globalThis : window);

/*
 * Hex 2048 rules. No DOM, so the same file runs in the browser and under node.
 *
 * The board is a hexagon of 19 pointy-top cells (two rings around a centre) in
 * axial coordinates (q, r). States are never mutated, so keeping one around is
 * enough to undo.
 *
 * Why 19: with six directions, a 37-cell board is so roomy that random input
 * reaches 4096 and beyond. At 19, random input stalls at 1024 or lower.
 */
(function () {
  'use strict';

  const DIRECTIONS = Object.freeze({
    E: { q: 1, r: 0 },
    NE: { q: 1, r: -1 },
    NW: { q: 0, r: -1 },
    W: { q: -1, r: 0 },
    SW: { q: -1, r: 1 },
    SE: { q: 0, r: 1 },
  });

  // Counter-clockwise from east, 60 degrees apart.
  const COMPASS = ['E', 'NE', 'NW', 'W', 'SW', 'SE'];

  const RADIUS = 2;
  const START_TILES = 2;
  const GOAL = 2048;

  const keyOf = (q, r) => `${q},${r}`;

  function inBoard(q, r) {
    return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= RADIUS;
  }

  /** Every cell, top row first, left to right. */
  const CELLS = [];
  for (let r = -RADIUS; r <= RADIUS; r++) {
    for (let q = -RADIUS; q <= RADIUS; q++) {
      if (inBoard(q, r)) CELLS.push(Object.freeze({ q, r }));
    }
  }
  Object.freeze(CELLS);

  /** The rows of cells along a direction, each starting at the wall tiles slide into. */
  function lines(dir) {
    const step = DIRECTIONS[dir];
    return CELLS.filter(({ q, r }) => !inBoard(q + step.q, r + step.r)).map(({ q, r }) => {
      const line = [];
      for (; inBoard(q, r); q -= step.q, r -= step.r) line.push({ q, r });
      return line;
    });
  }

  /**
   * Push every tile as far as it goes, merging equal neighbours once each.
   * `slides` says where each existing tile travels; `merges` lists the new tiles
   * that replace a pair once that pair arrives.
   */
  function slide(state, dir) {
    const at = new Map(state.tiles.map((t) => [keyOf(t.q, t.r), t]));
    const tiles = [];
    const slides = [];
    const merges = [];
    let nextId = state.nextId;
    let gained = 0;
    let moved = false;

    for (const line of lines(dir)) {
      const stack = [];
      let topCanMerge = false;

      for (const cell of line) {
        const tile = at.get(keyOf(cell.q, cell.r));
        if (!tile) continue;
        const top = stack[stack.length - 1];

        if (topCanMerge && top.value === tile.value) {
          const merged = { id: nextId++, value: tile.value * 2, q: top.q, r: top.r };
          stack[stack.length - 1] = merged;
          merges.push({ ...merged, from: [top.id, tile.id] });
          slides.push({ id: tile.id, q: merged.q, r: merged.r });
          gained += merged.value;
          topCanMerge = false;
          moved = true;
        } else {
          const { q, r } = line[stack.length];
          stack.push({ id: tile.id, value: tile.value, q, r });
          slides.push({ id: tile.id, q, r });
          topCanMerge = true;
          if (q !== tile.q || r !== tile.r) moved = true;
        }
      }
      tiles.push(...stack);
    }
    return { moved, tiles, slides, merges, gained, nextId };
  }

  /** A 2 (90%) or a 4 (10%) on a random empty cell, or null if the board is full. */
  function spawnTile(tiles, id, rng) {
    const taken = new Set(tiles.map((t) => keyOf(t.q, t.r)));
    const empty = CELLS.filter((c) => !taken.has(keyOf(c.q, c.r)));
    if (!empty.length) return null;
    const { q, r } = empty[Math.floor(rng() * empty.length)];
    return { id, value: rng() < 0.9 ? 2 : 4, q, r };
  }

  function newGame(rng = Math.random) {
    const tiles = [];
    for (let id = 1; id <= START_TILES; id++) tiles.push(spawnTile(tiles, id, rng));
    return { tiles, nextId: START_TILES + 1, score: 0, keptGoing: false };
  }

  /** Play one move. Returns null if nothing can move that way. */
  function move(state, dir, rng = Math.random) {
    const slid = slide(state, dir);
    if (!slid.moved) return null;
    // A move that changes the board always leaves at least one empty cell.
    const spawned = spawnTile(slid.tiles, slid.nextId, rng);
    return {
      state: {
        ...state,
        tiles: [...slid.tiles, spawned],
        nextId: slid.nextId + 1,
        score: state.score + slid.gained,
      },
      slides: slid.slides,
      merges: slid.merges,
      spawned,
      gained: slid.gained,
    };
  }

  function canMove(state) {
    return COMPASS.some((dir) => slide(state, dir).moved);
  }

  function maxTile(state) {
    return state.tiles.reduce((max, t) => Math.max(max, t.value), 0);
  }

  /**
   * The direction closest to a screen vector (y grows downward), or null when
   * the vector sits within `deadZone` degrees of the line between two of them.
   * Straight up and straight down are exactly such lines.
   */
  function directionFromVector(dx, dy, deadZone = 6) {
    const degrees = (Math.atan2(-dy, dx) * 180) / Math.PI + 360;
    const nearest = Math.round(degrees / 60);
    if (Math.abs(degrees - nearest * 60) > 30 - deadZone) return null;
    return COMPASS[nearest % 6];
  }

  /** Guards against hand-edited or stale saved games. */
  function isValidState(state) {
    if (!state || !Array.isArray(state.tiles)) return false;
    if (!Number.isInteger(state.score) || state.score < 0) return false;
    if (!Number.isInteger(state.nextId) || !state.tiles.length) return false;
    const places = new Set();
    const ids = new Set();
    for (const t of state.tiles) {
      if (!t || !Number.isInteger(t.q) || !Number.isInteger(t.r)) return false;
      if (!inBoard(t.q, t.r)) return false;
      if (!Number.isInteger(t.id) || t.id >= state.nextId) return false;
      if (!Number.isInteger(t.value) || t.value < 2 || !Number.isInteger(Math.log2(t.value))) return false;
      places.add(keyOf(t.q, t.r));
      ids.add(t.id);
    }
    return places.size === state.tiles.length && ids.size === state.tiles.length;
  }

  const api = {
    CELLS,
    COMPASS,
    DIRECTIONS,
    GOAL,
    RADIUS,
    canMove,
    directionFromVector,
    inBoard,
    isValidState,
    lines,
    maxTile,
    move,
    newGame,
    slide,
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.Hex2048 = api;
})();

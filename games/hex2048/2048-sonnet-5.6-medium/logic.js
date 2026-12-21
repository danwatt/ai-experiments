/* Pure game rules for hexagonal 2048. No DOM access, so it also runs in Node. */
(function (root) {
  'use strict';

  // Axial coordinates (q, r) on a pointy-top hex grid.
  const DIRS = {
    E:  [1, 0],
    W:  [-1, 0],
    NE: [1, -1],
    NW: [0, -1],
    SE: [0, 1],
    SW: [-1, 1],
  };

  const onBoard = (q, r, radius) =>
    Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= radius;

  function cellsFor(radius) {
    const cells = [];
    for (let r = -radius; r <= radius; r++) {
      for (let q = -radius; q <= radius; q++) {
        if (onBoard(q, r, radius)) cells.push([q, r]);
      }
    }
    return cells;
  }

  // Every row of cells parallel to the move, each ordered from the wall tiles slide into.
  function linesFor(radius, dir) {
    const [dq, dr] = DIRS[dir];
    return cellsFor(radius)
      .filter(([q, r]) => !onBoard(q + dq, r + dr, radius))
      .map(([q, r]) => {
        const line = [];
        while (onBoard(q, r, radius)) {
          line.push([q, r]);
          q -= dq;
          r -= dr;
        }
        return line;
      });
  }

  /*
   * tiles: [{id, q, r, value}]
   * Returns the new tile list plus what happened, for animation:
   *   removed: tiles that merged away, carrying their destination q/r
   *   merged:  ids of surviving tiles whose value doubled
   * The input is not modified.
   */
  function move(tiles, radius, dir) {
    const at = new Map(tiles.map(t => [t.q + ',' + t.r, t]));
    const result = [];
    const removed = [];
    const merged = [];
    let moved = false;
    let gained = 0;

    for (const line of linesFor(radius, dir)) {
      let slot = 0;
      let last = null; // last placed tile, if it can still absorb a merge
      for (const [q, r] of line) {
        const tile = at.get(q + ',' + r);
        if (!tile) continue;
        if (last && last.value === tile.value) {
          last.value *= 2;
          gained += last.value;
          merged.push(last.id);
          removed.push({ ...tile, q: last.q, r: last.r });
          last = null;
          moved = true;
        } else {
          const [nq, nr] = line[slot++];
          if (nq !== q || nr !== r) moved = true;
          last = { ...tile, q: nq, r: nr };
          result.push(last);
        }
      }
    }
    return { tiles: result, removed, merged, moved, gained };
  }

  function emptyCells(tiles, radius) {
    const taken = new Set(tiles.map(t => t.q + ',' + t.r));
    return cellsFor(radius).filter(([q, r]) => !taken.has(q + ',' + r));
  }

  // New tile on a random empty cell: 2 (90%) or 4 (10%). Null when full.
  function spawn(tiles, radius, id, random = Math.random) {
    const empty = emptyCells(tiles, radius);
    if (!empty.length) return null;
    const [q, r] = empty[Math.floor(random() * empty.length)];
    return { id, q, r, value: random() < 0.9 ? 2 : 4 };
  }

  const canMove = (tiles, radius) =>
    Object.keys(DIRS).some(dir => move(tiles, radius, dir).moved);

  const api = { DIRS, onBoard, cellsFor, linesFor, move, emptyCells, spawn, canMove };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HexLogic = api;
})(this);

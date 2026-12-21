/*
 * Rules for 2048 on a hexagonal board. No DOM in here, so it runs in Node too.
 *
 * Cells use axial coordinates (q, r) with flat-topped hexes, which gives the
 * six move directions N, NE, SE, S, SW and NW.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Hex2048 = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DIRECTIONS = {
    n: [0, -1],
    ne: [1, -1],
    se: [1, 0],
    s: [0, 1],
    sw: [-1, 1],
    nw: [-1, 0],
  };

  const WIN_VALUE = 2048;

  // Two rings around the centre: 19 cells, rows of 3-4-5-4-3.
  const RADIUS = 2;

  const key = (q, r) => q + ',' + r;

  function onBoard(radius, q, r) {
    return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= radius;
  }

  function cells(radius) {
    const out = [];
    for (let q = -radius; q <= radius; q++) {
      for (let r = -radius; r <= radius; r++) {
        if (onBoard(radius, q, r)) out.push([q, r]);
      }
    }
    return out;
  }

  /* Every row of cells parallel to `dir`, each listed from the wall tiles move toward. */
  function lines(radius, dir) {
    const [dq, dr] = DIRECTIONS[dir];
    return cells(radius)
      .filter(([q, r]) => !onBoard(radius, q + dq, r + dr))
      .map(([q, r]) => {
        const line = [];
        for (let a = q, b = r; onBoard(radius, a, b); a -= dq, b -= dr) line.push([a, b]);
        return line;
      });
  }

  /*
   * Slide and merge. A tile takes part in at most one merge per move, and pairs
   * nearest the wall merge first.
   *
   * `tiles` in the result is the board afterwards. `retired` holds the pairs that
   * were consumed by a merge, moved to where they met, so they can be animated.
   */
  function slide(radius, tiles, dir, nextId) {
    const at = new Map(tiles.map((t) => [key(t.q, t.r), t]));
    const result = [];
    const retired = [];
    const merged = [];
    let gained = 0;
    let moved = false;

    for (const line of lines(radius, dir)) {
      const packed = [];
      for (const [q, r] of line) {
        const tile = at.get(key(q, r));
        if (!tile) continue;
        const last = packed[packed.length - 1];
        if (last && !last.fromMerge && last.tile.value === tile.value) {
          const [lq, lr] = line[packed.length - 1];
          retired.push({ ...last.tile, q: lq, r: lr }, { ...tile, q: lq, r: lr });
          last.tile = { id: nextId++, value: tile.value * 2, q: lq, r: lr };
          last.fromMerge = true;
          gained += tile.value * 2;
          moved = true;
        } else {
          const [tq, tr] = line[packed.length];
          if (tq !== q || tr !== r) moved = true;
          packed.push({ tile: { ...tile, q: tq, r: tr }, fromMerge: false });
        }
      }
      for (const p of packed) {
        result.push(p.tile);
        if (p.fromMerge) merged.push(p.tile.id);
      }
    }

    return { tiles: result, retired, merged, gained, moved, nextId };
  }

  /* A new 2 (90%) or 4 (10%) on a random empty cell, or null if the board is full. */
  function spawn(radius, tiles, nextId, rng) {
    const used = new Set(tiles.map((t) => key(t.q, t.r)));
    const empty = cells(radius).filter(([q, r]) => !used.has(key(q, r)));
    if (!empty.length) return null;
    const [q, r] = empty[Math.floor(rng() * empty.length)];
    return { id: nextId, value: rng() < 0.9 ? 2 : 4, q, r };
  }

  function canMove(radius, tiles) {
    if (tiles.length < cells(radius).length) return true;
    const at = new Map(tiles.map((t) => [key(t.q, t.r), t.value]));
    // Three of the six directions are enough to visit every neighbouring pair.
    return tiles.some((t) =>
      ['n', 'ne', 'se'].some((d) => {
        const [dq, dr] = DIRECTIONS[d];
        return at.get(key(t.q + dq, t.r + dr)) === t.value;
      })
    );
  }

  function newGame(rng = Math.random) {
    const first = spawn(RADIUS, [], 1, rng);
    const second = spawn(RADIUS, [first], 2, rng);
    return { tiles: [first, second], nextId: 3, score: 0, won: false, keepGoing: false, over: false };
  }

  /* One turn. Returns null if nothing would move; never mutates `game`. */
  function play(game, dir, rng = Math.random) {
    const s = slide(RADIUS, game.tiles, dir, game.nextId);
    if (!s.moved) return null;
    // A move that changes the board always frees or keeps at least one empty cell.
    const added = spawn(RADIUS, s.tiles, s.nextId, rng);
    const tiles = [...s.tiles, added];
    return {
      game: {
        ...game,
        tiles,
        nextId: s.nextId + 1,
        score: game.score + s.gained,
        won: game.won || tiles.some((t) => t.value >= WIN_VALUE),
        over: !canMove(RADIUS, tiles),
      },
      retired: s.retired,
      merged: s.merged,
      spawned: added.id,
      gained: s.gained,
    };
  }

  /* Guards against a damaged or hand-edited save. */
  function isValidGame(game) {
    if (!game || !Array.isArray(game.tiles) || !game.tiles.length) return false;
    if (![game.score, game.nextId].every(Number.isFinite)) return false;
    const seen = new Set();
    const ids = new Set();
    return game.tiles.every((t) => {
      if (!t || !Number.isInteger(t.q) || !Number.isInteger(t.r) || !onBoard(RADIUS, t.q, t.r)) return false;
      if (!Number.isInteger(t.value) || t.value < 2 || (t.value & (t.value - 1)) !== 0) return false;
      if (!Number.isInteger(t.id) || t.id >= game.nextId || ids.has(t.id) || seen.has(key(t.q, t.r))) return false;
      ids.add(t.id);
      seen.add(key(t.q, t.r));
      return true;
    });
  }

  return { DIRECTIONS, WIN_VALUE, RADIUS, onBoard, cells, lines, slide, spawn, canMove, newGame, play, isValidGame };
});

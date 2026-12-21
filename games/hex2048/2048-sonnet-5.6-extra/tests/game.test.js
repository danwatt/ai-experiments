// Rules tests. Run from the demo directory:  node --test tests/game.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../game.js');

/** Build a state from [q, r, value] triples. */
function board(triples) {
  const tiles = triples.map(([q, r, value], i) => ({ id: i + 1, q, r, value }));
  return { tiles, nextId: tiles.length + 1, score: 0, keptGoing: false };
}

/** The middle row (r = 0) as values from west to east, 0 for empty. */
function middleRow(tiles) {
  return [-2, -1, 0, 1, 2].map((q) => tiles.find((t) => t.q === q && t.r === 0)?.value ?? 0);
}

const row = (...values) => board(values.map((v, i) => [i - 2, 0, v]).filter(([, , v]) => v));

/** Small deterministic generator so failures can be replayed. */
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('the board has 19 cells', () => {
  assert.equal(G.CELLS.length, 19);
});

test('every direction splits the board into rows that cover each cell once', () => {
  for (const dir of G.COMPASS) {
    const lines = G.lines(dir);
    assert.deepEqual(lines.map((line) => line.length).sort(), [3, 3, 4, 4, 5], dir);
    const seen = lines.flat().map(({ q, r }) => `${q},${r}`);
    assert.equal(new Set(seen).size, 19, dir);
  }
});

test('the centre tile reaches the matching edge in all six directions', () => {
  for (const dir of G.COMPASS) {
    const [tile] = G.slide(board([[0, 0, 2]]), dir).tiles;
    const step = G.DIRECTIONS[dir];
    assert.deepEqual([tile.q, tile.r], [step.q * 2, step.r * 2], dir);
  }
});

test('the pair nearest the wall merges first', () => {
  assert.deepEqual(middleRow(G.slide(row(0, 0, 2, 2, 2), 'E').tiles), [0, 0, 0, 2, 4]);
  assert.deepEqual(middleRow(G.slide(row(0, 0, 2, 2, 2), 'W').tiles), [4, 2, 0, 0, 0]);
});

test('a tile merges only once per move', () => {
  assert.deepEqual(middleRow(G.slide(row(2, 2, 2, 2, 0), 'W').tiles), [4, 4, 0, 0, 0]);
  assert.deepEqual(middleRow(G.slide(row(4, 2, 2, 0, 0), 'W').tiles), [4, 4, 0, 0, 0]);
  assert.deepEqual(middleRow(G.slide(row(2, 2, 4, 0, 0), 'W').tiles), [4, 4, 0, 0, 0]);
});

test('merging scores the new value and reports where both sources went', () => {
  const result = G.slide(row(2, 0, 2, 0, 0), 'E');
  assert.equal(result.gained, 4);
  assert.equal(result.merges.length, 1);
  assert.deepEqual([...result.merges[0].from].sort(), [1, 2]);
  assert.deepEqual(result.slides.map((s) => [s.q, s.r]), [[2, 0], [2, 0]]);
});

test('a move that changes nothing is rejected and spawns nothing', () => {
  assert.equal(G.move(row(0, 0, 0, 2, 4), 'E'), null);
});

test('slide and move leave the previous state alone, so it can be undone', () => {
  const before = row(2, 0, 2, 0, 0);
  const copy = structuredClone(before);
  G.move(before, 'E', seeded(1));
  assert.deepEqual(before, copy);
});

test('a game starts with two tiles and each move adds one on an empty cell', () => {
  const rng = seeded(2);
  let state = G.newGame(rng);
  assert.equal(state.tiles.length, 2);
  for (const dir of G.COMPASS) {
    const result = G.move(state, dir, rng);
    if (!result) continue;
    assert.equal(result.state.tiles.length, state.tiles.length - result.merges.length + 1);
    assert.ok(G.isValidState(result.state), 'no two tiles share a cell');
    state = result.state;
  }
});

test('full board: stuck without equal neighbours, playable with one pair', () => {
  // (q - r) mod 3 is a proper three-colouring of a hex grid.
  const stuck = board(G.CELLS.map(({ q, r }) => [q, r, [2, 4, 8][(((q - r) % 3) + 3) % 3]]));
  assert.equal(G.canMove(stuck), false);

  const open = structuredClone(stuck);
  open.tiles.find((t) => t.q === 1 && t.r === 0).value = open.tiles.find((t) => t.q === 0 && t.r === 0).value;
  assert.equal(G.canMove(open), true);
});

test('whole random games stay consistent and end', () => {
  const total = (s) => s.tiles.reduce((sum, t) => sum + t.value, 0);
  for (let seed = 1; seed <= 40; seed++) {
    const rng = seeded(seed);
    let state = G.newGame(rng);
    let turns = 0;
    while (G.canMove(state) && turns < 5000) {
      const result = G.move(state, G.COMPASS[Math.floor(rng() * 6)], rng);
      if (!result) continue;
      assert.equal(total(result.state), total(state) + result.spawned.value, 'merging conserves the sum');
      assert.ok(G.isValidState(result.state));
      state = result.state;
      turns++;
    }
    assert.ok(turns < 5000, 'game should run out of moves');
  }
});

test('swipes map to the nearest of six directions', () => {
  const at = (degrees) => {
    const a = (degrees * Math.PI) / 180;
    return G.directionFromVector(Math.cos(a) * 100, -Math.sin(a) * 100);
  };
  assert.deepEqual([0, 60, 120, 180, 240, 300].map(at), G.COMPASS);
  assert.equal(at(-20), 'E');
  assert.equal(at(340), 'E');
  assert.equal(at(80), 'NE');
  assert.equal(at(100), 'NW');
});

test('swipes on the line between two directions are ignored', () => {
  assert.equal(G.directionFromVector(0, -100), null, 'straight up');
  assert.equal(G.directionFromVector(0, 100), null, 'straight down');
  assert.equal(G.directionFromVector(4, -100), null, 'almost straight up');
});

test('damaged saved games are rejected', () => {
  assert.equal(G.isValidState(row(2, 4, 0, 0, 0)), true);
  assert.equal(G.isValidState(null), false);
  assert.equal(G.isValidState(board([[0, 0, 3]])), false);
  assert.equal(G.isValidState(board([[3, 0, 2]])), false);
  assert.equal(G.isValidState(board([[0, 0, 2], [0, 0, 4]])), false);
});

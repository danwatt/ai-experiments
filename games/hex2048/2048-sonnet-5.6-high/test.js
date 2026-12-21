// Rules tests: node --test test.js
const test = require('node:test');
const assert = require('node:assert');
const G = require('./game.js');

const R = G.RADIUS;
const tile = (id, value, q, r) => ({ id, value, q, r });
const simple = (tiles) => tiles.map((t) => [t.q, t.r, t.value]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);

/* The middle column, top to bottom, is q = 0, r = -2..2. */
const column = (...values) => values.map((v, i) => v && tile(i + 1, v, 0, i - 2)).filter(Boolean);
const readColumn = (tiles) =>
  [-2, -1, 0, 1, 2].map((r) => tiles.find((t) => t.q === 0 && t.r === r)?.value ?? 0);

test('board has 19 cells', () => {
  assert.equal(G.cells(R).length, 19);
});

test('every direction splits the board into rows of 3-4-5-4-3', () => {
  for (const dir of Object.keys(G.DIRECTIONS)) {
    const lines = G.lines(R, dir);
    assert.deepEqual(lines.map((l) => l.length).sort(), [3, 3, 4, 4, 5], dir);
    assert.equal(new Set(lines.flat().map(String)).size, 19, dir);
  }
});

test('slides to the wall', () => {
  const up = G.slide(R, column(0, 0, 0, 2, 4), 'n', 9);
  assert.deepEqual(readColumn(up.tiles), [2, 4, 0, 0, 0]);
  const down = G.slide(R, column(2, 4, 0, 0, 0), 's', 9);
  assert.deepEqual(readColumn(down.tiles), [0, 0, 0, 2, 4]);
});

test('a tile merges only once per move, nearest the wall first', () => {
  const four = G.slide(R, column(2, 2, 2, 2), 'n', 9);
  assert.deepEqual(readColumn(four.tiles), [4, 4, 0, 0, 0]);
  assert.equal(four.gained, 8);
  const three = G.slide(R, column(2, 2, 2), 'n', 9);
  assert.deepEqual(readColumn(three.tiles), [4, 2, 0, 0, 0]);
  const chain = G.slide(R, column(4, 2, 2), 'n', 9);
  assert.deepEqual(readColumn(chain.tiles), [4, 4, 0, 0, 0]);
  const gap = G.slide(R, column(8, 0, 0, 0, 8), 's', 9);
  assert.deepEqual(readColumn(gap.tiles), [0, 0, 0, 0, 16]);
});

test('merge reports the consumed pair and the new tile', () => {
  const s = G.slide(R, column(2, 2), 'n', 9);
  assert.deepEqual(s.retired.map((t) => [t.id, t.q, t.r]), [[1, 0, -2], [2, 0, -2]]);
  assert.deepEqual(s.merged, [9]);
  assert.equal(s.nextId, 10);
});

test('a lone tile can cross from wall to wall in all six directions', () => {
  const pairs = [['n', 's'], ['s', 'n'], ['ne', 'sw'], ['sw', 'ne'], ['se', 'nw'], ['nw', 'se']];
  for (const [a, b] of pairs) {
    const there = G.slide(R, [tile(1, 2, 0, 0)], a, 2);
    assert.equal(there.moved, true);
    const back = G.slide(R, there.tiles, b, 2);
    const [dq, dr] = G.DIRECTIONS[b];
    assert.deepEqual(simple(back.tiles), [[dq * R, dr * R, 2]]);
  }
});

test('a move that changes nothing is refused', () => {
  const game = { tiles: column(2, 4), nextId: 3, score: 0 };
  assert.equal(G.play(game, 'n'), null);
});

test('a turn scores, spawns one tile and leaves the old state alone', () => {
  const game = { tiles: column(2, 2), nextId: 3, score: 10, won: false };
  const before = JSON.stringify(game);
  const turn = G.play(game, 'n', () => 0.5);
  assert.equal(turn.game.score, 14);
  assert.equal(turn.game.tiles.length, 2);
  assert.equal(turn.spawned, 4);
  assert.equal(JSON.stringify(game), before);
});

test('reaching 2048 sets won', () => {
  const turn = G.play({ tiles: column(1024, 1024), nextId: 3, score: 0, won: false }, 'n');
  assert.equal(turn.game.won, true);
});

test('game over only when full with no matching neighbours', () => {
  const full = G.cells(R).map(([q, r], i) => tile(i + 1, 2 ** (i + 1), q, r));
  assert.equal(G.canMove(R, full), false);
  for (const dir of Object.keys(G.DIRECTIONS)) assert.equal(G.slide(R, full, dir, 99).moved, false, dir);
  assert.equal(G.canMove(R, full.slice(1)), true);
  // A single matching pair along each axis is enough.
  for (const [q, r] of [[0, -1], [1, -1], [1, 0]]) {
    const copy = full.map((t) => ({ ...t }));
    const a = copy.find((t) => t.q === 0 && t.r === 0);
    copy.find((t) => t.q === q && t.r === r).value = a.value;
    assert.equal(G.canMove(R, copy), true);
  }
});

test('new games are valid and damaged saves are not', () => {
  const game = G.newGame();
  assert.equal(game.tiles.length, 2);
  assert.equal(G.isValidGame(game), true);
  assert.equal(G.isValidGame(null), false);
  assert.equal(G.isValidGame({ ...game, tiles: [tile(1, 3, 0, 0)] }), false);
  assert.equal(G.isValidGame({ ...game, tiles: [tile(1, 2, 3, 0)] }), false);
  assert.equal(G.isValidGame({ ...game, tiles: [tile(1, 2, 0, 0), tile(2, 2, 0, 0)] }), false);
});

test('random games stay consistent to the end', () => {
  const dirs = Object.keys(G.DIRECTIONS);
  for (let n = 0; n < 50; n++) {
    let game = G.newGame();
    while (!game.over) {
      const turns = dirs.map((d) => G.play(game, d)).filter(Boolean);
      assert.ok(turns.length, 'a live game always has a move');
      game = turns[Math.floor(Math.random() * turns.length)].game;
      assert.ok(G.isValidGame(game));
    }
    assert.ok(dirs.every((d) => G.play(game, d) === null));
  }
});

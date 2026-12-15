// The three worked examples in US 5,153,831 (sheets 2-4), transcribed from the
// drawings. The codec must reproduce each one from the text alone, given the
// lexicon row order the drawing uses (the patent says the rows are "purposely
// shown as not being ordered").
import test from "node:test";
import assert from "node:assert/strict";
import { terms, link, figure, read, search, near } from "../codec/linktext.js";

const TEXT =
  "PETER PIPER PICKED A PECK OF PICKLED PEPPERS. IF PETER PIPER DID PICK A PECK OF PICKLED PEPPERS, " +
  "HOW MANY PICKLED PEPPERS WERE PICKED BY PETER PIPER ?";
const W = terms(TEXT);

const FIG2_ROWS = ["A", "IF", "OF", "PECK", "PETER", "PEPPERS", "PICKLED", "PICKED", "WERE",
  "BY", "PIPER", ".", ",", "?", "HOW", "MANY", "DID", "PICK"];
const FIG2_LOC_AS_PRINTED = [4, 10, 17, 5, 1, 8, 7, 3, 25, 27, 2, 9, 20, 30, 21, 22, 13, 14];
const FIG2_TEXT = [
  10, 10, 23, 11, 11, 11, 11, 11, -12, -2,
  17, 17, -17, -18, -1, -4, -3, 5, 5, -13,
  -15, -16, -7, -6, -9, -8, -10, -5, -11, -14,
];

const SEARCH_ROWS = ["PECK", "PETER", "PEPPERS", "PICKLED", "PICKED", "PIPER", "PICK"];
const isSearch = (t) => SEARCH_ROWS.includes(t);

const FIG3_LOC = [5, 1, 8, 7, 3, 2, 14];
const FIG3_TEXT = [
  10, 10, 23, "A", 11, "OF", 11, 11, ".", "IF",
  17, 17, "DID", -7, "A", -1, "OF", 5, 5, ",",
  "HOW", "MANY", -4, -3, "WERE", -5, "BY", -2, -6, "?",
];

const FIG4_LOC = [4, 1, 6, 5, 3, 2, 9];
const FIG4_SEARCH_AS_PRINTED = [7, 7, 12, 6, 6, 6, 9, 9, -7, -1, 2, 2, -4, -3, -5, -2, -6];
const FIG4_MASTER = [
  "*", "*", "*", "A", "*", "OF", "*", "*", ".", "IF",
  "*", "*", "DID", "*", "A", "*", "OF", "*", "*", ",",
  "HOW", "MANY", "*", "*", "WERE", "*", "BY", "*", "*", "?",
];

test("the text has 30 terms and 18 distinct terms", () => {
  assert.equal(W.length, 30);
  assert.equal(new Set(W).size, 18);
});

test("FIG. 2, first embodiment: every term linked, text-file matches the drawing", () => {
  const f = figure(link(W, { lexicon: FIG2_ROWS }));
  assert.deepEqual(f.text, FIG2_TEXT);
});

test("FIG. 2 lexicon: drawing gives OF's second occurrence (17) instead of its first (6)", () => {
  const f = figure(link(W, { lexicon: FIG2_ROWS }));
  const diff = f.lexicon.map((r, i) => [r[1], FIG2_LOC_AS_PRINTED[i], r[2]]).filter(([, a, b]) => a !== b);
  assert.deepEqual(diff, [["OF", 17, 6]]);
  // As printed, a search for OF starts at word 17 (a type 1 entry) and misses word 6.
  const printed = { lexicon: FIG2_ROWS.map((term, r) => ({ term, first: FIG2_LOC_AS_PRINTED[r] - 1 })),
    text: FIG2_TEXT.map((v) => (v > 0 ? { next: v } : { row: -v - 1 })) };
  assert.deepEqual(search(printed, "OF").map((p) => p + 1), [17]);
  assert.deepEqual(read(printed).terms, W); // reading is unaffected
});

test("FIG. 3, second embodiment: seven search words linked, the rest direct", () => {
  const f = figure(link(W, { isSearch, lexicon: SEARCH_ROWS }));
  assert.deepEqual(f.lexicon.map((r) => r[2]), FIG3_LOC);
  assert.deepEqual(f.text, FIG3_TEXT);
});

test("FIG. 4, third embodiment: master-subfile matches the drawing", () => {
  const f = figure(link(W, { isSearch, lexicon: SEARCH_ROWS, split: true }));
  assert.deepEqual(f.lexicon.map((r) => r[2]), FIG4_LOC);
  assert.deepEqual(f.master, FIG4_MASTER);
});

test("FIG. 4 search-subfile: drawing has an arithmetic slip in its first two entries", () => {
  const f = figure(link(W, { isSearch, lexicon: SEARCH_ROWS, split: true }));
  // PETER is search entry 1 and 7, PIPER 2 and 8: the gap is 6, the drawing prints 7.
  const diff = f.search.map((v, i) => [i + 1, FIG4_SEARCH_AS_PRINTED[i], v]).filter(([, a, b]) => a !== b);
  assert.deepEqual(diff, [[1, 7, 6], [2, 7, 6]]);
});

test("the printed FIG. 4 numbers do not decode: PETER's chain skips to PICKED", () => {
  // Following the drawing's 7 from entry 1 lands on entry 8 (PIPER), not 7 (PETER).
  const printed = FIG4_SEARCH_AS_PRINTED.map((v) => (v > 0 ? { next: v } : { row: -v - 1 }));
  const s = { lexicon: SEARCH_ROWS.map((term, r) => ({ term, first: FIG4_LOC[r] - 1 })), search: printed, master: FIG4_MASTER.map((t) => (t === "*" ? { hold: true } : { term: t })) };
  const out = read(s).terms;
  assert.notDeepEqual(out, W);
  assert.equal(out[0], "PIPER"); // first word reads as PIPER instead of PETER
});

test("read mode round-trips all three embodiments", () => {
  for (const opt of [{}, { isSearch }, { isSearch, split: true }]) {
    assert.deepEqual(read(link(W, opt)).terms, W);
  }
});

test("search mode: 'peppers' first appears as the eighth word, then +11, +5", () => {
  const s = link(W, { lexicon: FIG2_ROWS });
  assert.deepEqual(search(s, "PEPPERS").map((p) => p + 1), [8, 19, 24]);
});

test("proximity search (claims 5, 6, 9)", () => {
  const s = link(W, { isSearch });
  const hits = near(s, "PICKLED", "PEPPERS", 1).map(([a, b]) => [W[a], W[b], a + 1, b + 1]);
  assert.deepEqual(hits, [["PICKLED", "PEPPERS", 7, 8], ["PICKLED", "PEPPERS", 18, 19], ["PICKLED", "PEPPERS", 23, 24]]);
});

test("type 4 shortcut: row carried on every n-th occurrence, chains still intact", () => {
  const s = link(W, { lexicon: FIG2_ROWS, shortcutEvery: 1 });
  // with n = 1 every non-final entry carries its row: no hops at all
  assert.equal(read(s).hops, 0);
  assert.deepEqual(search(s, "PEPPERS").map((p) => p + 1), [8, 19, 24]);
  assert.ok(read(link(W, { lexicon: FIG2_ROWS })).hops > 0);
});

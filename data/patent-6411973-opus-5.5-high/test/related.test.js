// Test vectors for the related patents' methods. "printed" = in the patent;
// "derived" = computed from the patent's printed data by hand and by a
// separate Python sketch, as noted in the README.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as novell from "../codec/related/novell.js";
import * as dm from "../codec/related/delmonte.js";
import * as mitel from "../codec/related/mitel.js";
import * as snap from "../codec/related/snapon.js";
import * as ibm from "../codec/related/ibmlist.js";
import * as brother from "../codec/related/brother.js";
import * as nib from "../codec/related/nibble.js";

const hex = (u8) => [...u8].map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
const range = (a, b, step = 1) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);

// ------------------------------------------------------------ Novell '459 / '209
test("Novell '459: triggering examples 1-6 and Table 5 (derived)", () => {
  assert.equal(hex(novell.encode([1, 3])), "74");
  assert.equal(hex(novell.encode([1, 5, 10942, 11050])), "71 D0 2A BE 80 6C");
  assert.equal(hex(novell.encode([...range(1, 14), 20])), "4E 06");
  assert.equal(hex(novell.encode([9, 10, 11, 12, 14])), "09 7D");
  assert.equal(hex(novell.encode([2, 3, 10, 24, 25, 29])), "A6 04 0C 71");
  assert.equal(hex(novell.encode(range(1, 121, 2))), "CF " + Array(15).fill("AA").join(" ") + " 41");
  const ex6 = [1, 5, 11, ...range(17, 26)];
  assert.equal(hex(novell.encode(ex6)), "C3 88 20 FF 42");
  assert.equal(hex(novell.encode(ex6, { fix93: false })), "41 04 06 06 49", "printed 'Delta > 1' rule");
});

test("Novell '459: decoder, including the negative jump", () => {
  assert.deepEqual(novell.decode(Uint8Array.from([0x74])), [1, 3]);
  assert.deepEqual(novell.decode(Uint8Array.from([0x74, 0xb9, 0x01])), [1, 3, 4], "the 5-bit fragment ends 2 past granule 3; a jump of 2 goes back");
  // KJV verse list for "God" (part): with a ">= 120" span rule granule 29675 sat on bit 120 and was lost
  const god = [29555, 29562, 29573, 29586, 29593, 29602, 29609, 29618, 29620, 29631, 29640, 29645, 29656, 29658, 29661, 29662, 29666, 29673, 29675, 29678];
  assert.deepEqual(novell.decode(novell.encode(god)), god);
  let seed = 1;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let t = 0; t < 3000; t++) {
    const s = [];
    let g = 0;
    for (let n = 1 + Math.floor(rnd() * 80); n > 0; n--) {
      const r = rnd();
      g += r < 0.4 ? 1 : r < 0.8 ? 2 + Math.floor(rnd() * 8) : 10 + Math.floor(rnd() * 6000);
      s.push(g);
    }
    assert.deepEqual(novell.decode(novell.encode(s)), s);
  }
});

test("Novell '209: Table 6 items give Table 7 rows; foliage remaps per Tables 11-13", () => {
  const T3 = "\\TEST3\\", T1 = "\\TEST1\\", T4 = "\\TEST4\\";
  const items = [T3, T3, T3, T3, T3, T3, T3, T1, T1, T1, T4, T4, T1].map((group, i) => ({ group, deleted: i === 4 || i === 6 }));
  const rows = novell.remapTable(items);
  assert.deepEqual(rows.map((r) => [+r.deleted, r.lo, r.hi, r.newLo, r.delta]), [
    [0, 1, 4, 1, 0], [1, 5, 5, 0, 0], [0, 6, 6, 5, -1], [1, 7, 7, 0, 0], [0, 8, 10, 6, -2], [0, 13, 13, 9, -4], [0, 11, 12, 10, -1],
  ]);
  const old = [1, 3, 4, 5, 11, 12, 13];
  const neu = novell.remap(old, rows);
  assert.deepEqual(neu, [1, 3, 4, 9, 10, 11]);
  assert.equal(hex(novell.encode(old)), "C2 B8 38");
  assert.equal(hex(novell.encode(neu)), "AB 0E");
});

// ------------------------------------------------------------ Del Monte
test("Del Monte Table 7: Hobbit word vectors and the glossary list (derived)", () => {
  const bits = (l) => dm.writeList(l).bits();
  assert.equal(bits([8, 23, 42, 56]), "000" + "001" + "0101" + "01000" + "01111" + "10011" + "01110");
  assert.equal(bits([15, 54]), "0" + "10" + "0110" + "001111" + "100111");
  assert.equal(bits([39]), "1" + "000000000100111");
  assert.equal(bits([1, 4, 8, 17, 18, 20]), "000" + "011" + "0100" + "0001" + "0011" + "0100" + "1001" + "0001" + "0010");
  for (const l of [[8, 23, 42, 56], [15, 54], [39], [1, 4, 8, 17, 18, 20], range(3, 3000, 2), range(1, 1100), [30000, 30001]]) {
    const w = dm.writeList(l);
    assert.equal(dm.listBits(l), w.length);
    assert.deepEqual(dm.readList(new dm.BitReader(w.finish())), l);
  }
  assert.throws(() => dm.writeList([40000, 40001]), /4-bit maxbits/);
});

test("Del Monte FIG. 7: thermocouple is 154 103 73 14 93", () => {
  const list = [];
  Object.entries({ 1: "a", 12: "c", 13: "co", 14: "cou", 72: "m", 73: "mo", 91: "p", 92: "pe", 93: "ple", 94: "pple", 103: "r", 104: "ra", 105: "re", 152: "t", 153: "th", 154: "the" })
    .forEach(([k, v]) => (list[k] = v));
  const codes = dm.blockEncode("thermocouple", [list]);
  assert.deepEqual(codes, [154, 103, 73, 14, 93]);
  assert.equal(dm.blockDecode(codes, [list]), "thermocouple");
});

test("Del Monte FIG. 8 trainer: lists hold the alphabet and round-trip", () => {
  const words = ["the", "there", "their", "then", "thermocouple", "couple", "people", "lord", "god", "said", "unto"].map((w, i) => ({ w, n: 10 - (i % 5) }));
  const lists = dm.trainBlocks(words, { K: 3, cap: 24 });
  for (const l of lists) for (const c of "acdeghilmnoprstu") assert.ok(l.includes(c), `list lacks ${c}`);
  for (const { w } of words) assert.equal(dm.blockDecode(dm.blockEncode(w, lists), lists), w);
});

test("Del Monte Tables 9 and 10: singularize and pluralize", () => {
  const pairs = { worms: "worm", ends: "end", means: "mean", analyses: "analysis", psyches: "psyche", quiches: "quiche", churches: "church", boxes: "box", men: "man", ladies: "lady", days: "day", glasses: "glass", wishes: "wish" };
  for (const [p, s] of Object.entries(pairs)) {
    assert.equal(dm.singularize(p), s, p);
    assert.equal(dm.pluralize(s), p, s);
    assert.equal(dm.lemmaPlural(p), s);
  }
  assert.equal(dm.singularize("is"), "is");
  assert.equal(dm.lemmaPlural("bus"), null);
});

// ------------------------------------------------------------ Mitel
test("Mitel: Table 1 token lists, Table 3 reference file at 100, packed buffer (derived)", () => {
  const strings = ["retrieve", "retrieve first", "retrieve next", "retrieve last", "retrieve previous", "add", "change", "delete"];
  const d = mitel.build(strings, { base: 100 });
  assert.deepEqual(d.tokens, ["add", "change", "delete", "first", "last", "next", "previous", "retrieve"]);
  assert.deepEqual(d.R, [8, 117, 1, 118, 2, 120, 2, 122, 2, 124, 2, 126, 1, 127, 1, 128, 1, 7, 7, 3, 7, 5, 7, 4, 7, 6, 0, 1, 2]);
  assert.equal(d.buffer.toUpperCase(), "PREVIOUSRETRIEVECHANGEDELETEFIRSTLASTNEXTADD");
  assert.deepEqual(d.table[d.id.get("previous")], [0, 8]);
  assert.deepEqual(d.table[d.id.get("add")], [41, 3]);
  strings.forEach((s, i) => assert.equal(mitel.retrieve(d, i), s));
});

test("Mitel: flags fold case and punctuation onto one token", () => {
  const forms = ["forever", "Forever", "FOREVER", "(forever)", "forever."];
  const refs = forms.map((f) => mitel.split(f, { flags: true })[0]);
  assert.deepEqual(new Set(refs.map((r) => r.t)), new Set(["forever"]));
  forms.forEach((f, i) => assert.equal(mitel.unsplit([refs[i]]), f));
});

// ------------------------------------------------------------ Snap-On
test("Snap-On FIG. 4 / FIG. 5 records and a phrase reference", () => {
  assert.equal(hex(snap.wordRecord(1, "EMISSION")), "00 01 45 4D 49 53 53 49 4F 4E 00");
  const phrase = ["EMISSION", "CONTROL", "DEVICE", "APPLICATIONS"];
  const words = [...phrase, "FOR", ...phrase, "AND", ...phrase, "OF", ...phrase];
  const c = snap.compress(words);
  assert.deepEqual(c.phrases, [[1, 2, 3, 4]]);
  assert.equal(hex(c.phraseDict), "00 01 00 01 00 02 00 03 00 04 00 00");
  assert.equal(hex(c.text), "FF 00 01 00 05 FF 00 01 00 06 FF 00 01 00 07 FF 00 01");
  assert.deepEqual(snap.decompress(c), words);
});

// ------------------------------------------------------------ IBM 4,803,651
test("IBM FIG. 8 run 1: 36 symbols, five 16-bit words (printed words, corrected E)", () => {
  const { E, A } = ibm.etree("((A B)(C D (E))(F (G)) H I ()(J))");
  assert.equal(E.join(""), "223130123131230012312300131312012300");
  assert.deepEqual(A, [..."ABCDEFGHIJ"]);
  assert.deepEqual(ibm.pack(E, 8), [44486, 56752, 28080, 30561, 45056]);
  assert.deepEqual(ibm.unpack(ibm.pack(E, 8), E.length, 8), E);
  assert.equal(ibm.dtree(E, A), "((A B) (C D (E)) (F (G)) H I () (J))");
});

test("IBM FIG. 8 runs 2 and 3, FIG. 6F/6G", () => {
  const r2 = ibm.etree("((FUZZ (WAS (UPON (A ROCK)) GATHERED)) G0003)");
  assert.equal(r2.E.join(""), "22312312312313001300130");
  assert.deepEqual(ibm.pack(r2.E, 8), [44470, 56176, 28784]);
  assert.equal(r2.A.join(","), "FUZZ,WAS,UPON,A,ROCK,GATHERED,G0003");
  const r3 = ibm.etree('((ZEROP N) NIL) ((LESSP 0 N) (APPEND (IOTA (SUB1 N)) (LIST N))) ((GREATERP 0 N) (ERROR "BAD "ARGUMENT N "TO "-IOTA-)))))');
  assert.equal(r3.E.join(""), "223130130122313130123123123130012313000122313130123131313131300000");
  assert.deepEqual(ibm.pack(r3.E, 8), [44487, 6877, 50907, 28097, 46849, 44508, 28125, 56768, 0]);
  const f6 = ibm.etree("( ( a b ) c ( d e ( f g ) ) ( ) h ( i j ) )");
  assert.equal(f6.E.join(""), "22313013123131231300120131231300");
});

// ------------------------------------------------------------ Brother 4,799,191
test("Brother: suffix blocks accept derived plurals and possessives", () => {
  const d = brother.makeDict({ B1: ["girl"], B3: ["man"], B4: ["men"], other: ["come", "consider"] });
  assert.equal(brother.check(d, "consyder"), false);
  assert.equal(brother.check(d, "man's"), true);
  assert.equal(brother.check(d, "girls'"), true);
  assert.equal(brother.check(d, "girls"), true);
  assert.equal(brother.check(d, "come's"), false);
  const v = brother.fromVocabulary(["girl", "girls", "box", "boxes", "girl's", "come"]);
  assert.equal(v.stored, 3);
});

// ------------------------------------------------------------ nibbles 4,597,057
test("4,597,057: affix stripping, generator 10, suffixes decoded innermost first", () => {
  assert.deepEqual(nib.parts("construction"), { P: [1, 11], S: [[9, 14]], stem: "ruc" });
  assert.deepEqual(nib.parts("hardened"), { P: [], S: [[9, 1], [9, 2]], stem: "hard" });
  const plain = nib.letterTables(Array.from({ length: 29 }, () => new Array(28).fill(0)));
  const m = new nib.Model(plain, []);
  const n = m.token("hardened", "a").nib;
  assert.deepEqual(n.slice(0, 4), [9, 1, 10, 2], "ed, then en on a 4-letter stem");
  assert.equal(m.decode(n), "hardened");
  assert.deepEqual(m.token("in", "a").nib, [15, 5, 0], "prefix, then an empty stem");
});

test("4,597,057: round trip with a trained model", () => {
  const text = [
    "In the beginning God created the heaven and the earth.",
    "And God said, Let there be light: and there was light.",
    "The LORD is my shepherd; I shall not want. LORD'S day, McDonald and Mahershalalhashbaz.",
    "Pi is 3.14159, about  3, and 1,000,000,000,000,000,000 is large!!! (really) ... 'quoted'",
    "Constructions, hardened, unconstitutional statements; preconditions.",
  ].join("\n");
  const m = nib.train(text + "\n" + text);
  const n = m.encode(text);
  assert.equal(m.decode(n), text);
  assert.deepEqual(nib.unpackNibbles(nib.packNibbles(n)), n);
});

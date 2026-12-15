// Run the related patents' methods over the same KJV text, verify each one
// decodes back, and write data/related.json for the page.
//
//   docker compose run --rm node node scripts/related_kjv.js
//
// Needs raw/kjv (scripts/fetch_kjv.sh) and data/results.json (scripts/build_kjv.js).
import fs from "node:fs";
import { parseVPL, tokenize } from "../codec/corpus.js";
import { STOP } from "../codec/stopwords.js";
import * as novell from "../codec/related/novell.js";
import * as dm from "../codec/related/delmonte.js";
import * as mitel from "../codec/related/mitel.js";
import * as snap from "../codec/related/snapon.js";
import * as nib from "../codec/related/nibble.js";
import * as brother from "../codec/related/brother.js";

const ROOT = new URL("..", import.meta.url).pathname;
const corpus = parseVPL(fs.readFileSync(`${ROOT}raw/kjv/vpl/eng-kjv2006_vpl.txt`, "utf8"));
const results = JSON.parse(fs.readFileSync(`${ROOT}data/results.json`, "utf8"));
const plain = corpus.verses.map((v) => v.text).join("\n");
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
const ceil8 = (bits) => Math.ceil(bits / 8);
const out = { kjv: {} };

// ---------------------------------------------------------------- postings
// Same word set as the conventional index in build_kjv.js: every surface form
// that starts with a letter and is not a stopword.
const isSearch = (t) => /^[A-Za-z]/.test(t) && !STOP.has(t.toLowerCase());
const versePost = new Map(); // word -> [verse numbers, 1-based]
const chapters = []; // [{words: Map(word -> [positions in chapter, 1-based])}]
let chapterKey = null;
corpus.verses.forEach((v, vi) => {
  const key = `${v.book}:${v.chapter}`;
  if (key !== chapterKey) { chapters.push({ words: new Map(), n: 0 }); chapterKey = key; }
  const ch = chapters[chapters.length - 1];
  for (const { t } of tokenize(v.text)) {
    ch.n++;
    if (!isSearch(t)) continue;
    if (!versePost.has(t)) versePost.set(t, []);
    const vp = versePost.get(t);
    if (vp[vp.length - 1] !== vi + 1) vp.push(vi + 1);
    if (!ch.words.has(t)) ch.words.set(t, []);
    ch.words.get(t).push(ch.n);
  }
});
const lexicon = [...versePost.keys()].sort();
const row = new Map(lexicon.map((w, i) => [w, i + 1]));
log(`${lexicon.length} search words, ${chapters.length} chapters`);

// ---------------------------------------------------------------- Novell '459
{
  let bytes = 0;
  for (const [w, list] of versePost) {
    const e = novell.encode(list);
    const d = novell.decode(e);
    if (d.length !== list.length || d.some((g, i) => g !== list[i])) throw new Error(`Novell round trip failed for ${w}`);
    bytes += e.length;
  }
  out.kjv.novell = { verseIndex: bytes, check: "every list decoded back" };
  log(`Novell verse index ${bytes}`);
}

// ---------------------------------------------------------------- Del Monte
{
  // Table 7 document index with verses as documents
  let verseIndex = 0;
  for (const list of versePost.values()) verseIndex += ceil8(dm.listBits(list));
  // positional: chapters as documents. Per chapter a ref/pos table (references
  // ascending and differenced in maxbits, each followed by its Table 7 position
  // list) plus a 5-byte header; and a Table 7 list of chapters per word.
  let refpos = 0;
  const chapterList = new Map();
  chapters.forEach((ch, ci) => {
    const refs = [...ch.words.keys()].map((w) => row.get(w)).sort((a, b) => a - b);
    let maxd = 1;
    refs.forEach((r, i) => (maxd = Math.max(maxd, i ? r - refs[i - 1] : r)));
    const rb = Math.floor(Math.log2(maxd)) + 1;
    let bits = 0;
    for (const [w, pos] of ch.words) {
      bits += rb + dm.listBits(pos);
      if (!chapterList.has(w)) chapterList.set(w, []);
      chapterList.get(w).push(ci + 1);
    }
    refpos += 5 + ceil8(bits);
  });
  let docIndex = 0;
  for (const l of chapterList.values()) docIndex += ceil8(dm.listBits(l));
  // spot-check the bit format on real lists
  for (const w of ["LORD", "God", "Jesus", "Mahershalalhashbaz", "begat"]) {
    const l = versePost.get(w);
    if (!l) continue;
    const back = dm.readList(new dm.BitReader(dm.writeList(l).finish()));
    if (back.join() !== l.join()) throw new Error(`Table 7 round trip failed for ${w}`);
  }
  // term pipeline on the lexicon: lowercase, drop 's, Table 9 plural (only when Table 10 gives it back)
  const lower = new Set(lexicon.map((w) => w.toLowerCase()));
  const terms = new Map();
  let possessive = 0, plural = 0;
  for (let w of lower) {
    if (w.endsWith("'s")) { w = w.slice(0, -2); possessive++; }
    const s = dm.lemmaPlural(w);
    if (s) { w = s; plural++; }
    terms.set(w, (terms.get(w) ?? 0) + 1);
  }
  const termList = [...terms.keys()];
  const lists = dm.trainBlocks(termList.map((w) => ({ w, n: 1 })), { K: 6, cap: 256 });
  let codes = 0, chars = 0;
  const dwords = new Map();
  for (const w of termList) {
    const c = dm.blockEncode(w, lists);
    if (dm.blockDecode(c, lists) !== w) throw new Error(`block round trip failed for ${w}`);
    codes += c.length; chars += w.length;
    const key = c.slice(0, 6).join(",");
    dwords.set(key, (dwords.get(key) ?? 0) + 1);
  }
  const collisions = [...dwords.values()].filter((n) => n > 1).reduce((a, n) => a + n, 0);
  out.kjv.delmonte = {
    verseIndex, positional: refpos + docIndex, refpos, docIndex,
    lexicon: { surface: lexicon.length, lower: lower.size, possessive, plural, terms: termList.length, chars, codes, codesPerTerm: codes / termList.length, longTerms: termList.filter((w) => dm.blockEncode(w, lists).length > 6).length, sharedDwords: collisions },
    check: "Table 7 lists and block codes decoded back",
  };
  log(`Del Monte verse index ${verseIndex}, positional ${refpos + docIndex} (ref/pos ${refpos} + doc index ${docIndex}), terms ${termList.length}, ${(codes / termList.length).toFixed(2)} codes/term`);
}

// ---------------------------------------------------------------- Mitel
{
  const d = mitel.build(corpus.verses.map((v) => v.text), { flags: true });
  let refs = 0;
  for (let i = 0; i < corpus.verses.length; i++) {
    const start = d.R[1 + 2 * i], cnt = d.R[2 + 2 * i];
    const list = d.R.slice(start, start + cnt).map((id, j) => ({ t: d.tokens[id], f: d.refFlags[refs + j] }));
    refs += cnt;
    if (mitel.unsplit(list) !== corpus.verses[i].text) throw new Error(`Mitel round trip failed at verse ${i}`);
  }
  if (d.tokens.length > 65535) throw new Error("Mitel token ids need more than 2 bytes");
  // field widths are not given: buffer bytes, 4 per token (3-byte location, 1-byte length),
  // 3 per reference (2-byte id, flag byte), 5 per string (4-byte position, 1-byte count)
  const sizes = { buffer: d.buffer.length, tokenTable: 4 * d.tokens.length, references: 3 * refs, stringIndex: 5 * corpus.verses.length };
  const raw = d.tokens.reduce((a, t) => a + t.length, 0);
  out.kjv.mitel = { tokens: d.tokens.length, refs, rawTokenChars: raw, ...sizes, total: Object.values(sizes).reduce((a, b) => a + b), check: "every verse retrieved exactly" };
  log(`Mitel ${d.tokens.length} tokens, buffer ${d.buffer.length} of ${raw} chars, total ${out.kjv.mitel.total}`);
}

// ---------------------------------------------------------------- Snap-On
{
  const words = [];
  corpus.verses.forEach((v, i) => {
    if (i) words.push("\n");
    for (const { t, flip } of tokenize(v.text)) words.push(flip ? "\u0001" + t : t);
  });
  const c = snap.compress(words, { minLen: 4, maxLen: 12 });
  const back = snap.decompress(c);
  if (back.length !== words.length || back.some((w, i) => w !== words[i])) throw new Error("Snap-On round trip failed");
  out.kjv.snapon = { words: c.list.length, phrases: c.phrases.length, text: c.text.length, wordDict: c.wordDict.length, phraseDict: c.phraseDict.length, total: c.text.length + c.wordDict.length + c.phraseDict.length, check: "token stream decoded back" };
  log(`Snap-On ${c.phrases.length} phrases, total ${out.kjv.snapon.total}`);
}

// ---------------------------------------------------------------- 4,597,057 nibbles
{
  const model = nib.train(plain);
  const n = model.encode(plain);
  if (model.decode(n) !== plain) throw new Error("nibble round trip failed");
  const packed = nib.packNibbles(n);
  if (model.decode(nib.unpackNibbles(packed)) !== plain) throw new Error("nibble packing round trip failed");
  // where the nibbles go: whole words from the dictionaries, words built from parts, the rest
  const toks = nib.tokens(nib.toBytes(plain));
  const by = { dictionary: 0, parts: 0, punctuation: 0 };
  let words = 0, dictWords = 0;
  for (const { t, k } of toks) {
    if (t === " ") continue;
    const r = model.token(t, k);
    if (k === "a") {
      words++;
      const fromDict = model.addr.has(t) || model.addr.has(t.toLowerCase());
      if (fromDict) dictWords++;
      by[fromDict ? "dictionary" : "parts"] += r.nib.length;
    } else by.punctuation += r.nib.length;
  }
  out.kjv.nibble = {
    nibbles: n.length, stream: packed.length, tables: nib.tableBytes(model), total: packed.length + nib.tableBytes(model),
    dictionary: model.dict.filter(Boolean).length, nibblesBy: by, words, dictWords,
    high: model.dict.slice(0, 20), check: "whole text decoded back",
  };
  log(`4,597,057 nibbles: stream ${packed.length}, tables ${out.kjv.nibble.tables}, ratio ${(packed.length / Buffer.byteLength(plain)).toFixed(3)}`);
}

// ---------------------------------------------------------------- Brother
{
  const vocab = [...new Set(corpus.verses.flatMap((v) => tokenize(v.text).map((x) => x.t)).filter((t) => /^[A-Za-z]/.test(t)))];
  const r = brother.fromVocabulary(vocab);
  for (const w of r.dict.other) if (!brother.check(r.dict, w)) throw new Error(`Brother rejects ${w}`);
  out.kjv.brother = { vocabulary: r.vocabulary, stored: r.stored, derived: r.derived };
  log(`Brother: ${r.vocabulary} words, ${r.stored} stored`);
}

out.kjv.reference = {
  plainBytes: results.plainBytes,
  fig3: results.variants["fig3-inline"].total,
  nolinks: results.variants.nolinks.total,
  gzip9: results.baselines.gzip9,
  verseLEB128: results.index.verseLevelLEB128,
  positionalLEB128: results.index.positionalLEB128,
};

// ---------------------------------------------------------------- family table rows
const K = out.kjv, R = K.reference;
const B = (n) => `${n.toLocaleString("en-US")} B`;
const pct = (n) => `${((100 * n) / R.plainBytes).toFixed(1)}%`;
const rows = [
  { pub: "US5153831A", relation: "companion, filed the same day; incorporated by reference", method: "Linked text: one lexicon, chains of next-occurrence distances",
    here: `Built: <code>codec/</code>. FIGS. 2-4 decode in the tests (two drawing slips found). KJV FIG. 3: ${B(K.reference.fig3)} (${pct(K.reference.fig3)}).` },
  { pub: "US5640552A", relation: "sibling continuation, same 1990 filing", method: "",
    here: "Level 1/2/3 search. Built: level 1 word forms in the reader's search." },
  { pub: "US6411973B1", relation: "this patent", method: "",
    here: "The user interface: Table I references, read and search modes, display map. Built in the reader above." },
  { pub: "US4597057A", relation: "cited by US 5,153,831", method: "Nibble strings: 80 + 512 word dictionary, prefix and suffix tables, letter tables by previous letter",
    here: `Built: <code>nibble.js</code>. KJV ${B(K.nibble.total)} (${pct(K.nibble.total)}), exact round trip. The dictionaries and letter tables are not printed; trained here.` },
  { pub: "US4803651A", relation: "cited by US 5,153,831", method: "2-bit structure code plus a list of atoms",
    here: "Built: <code>ibmlist.js</code>. FIG. 8 runs 1-3 and FIG. 6G reproduce; the printed run 1 string drops a symbol. Flat Bible text has no nesting to code." },
  { pub: "US4450520A", relation: "cited by US 5,153,831", method: "",
    here: "Not built: a ring of character-matching state machines for search, not storage." },
  { pub: "US4799191A", relation: "cited by US 6,411,973", method: "Noun blocks: regular plurals and possessives are derived, not stored",
    here: `Built: <code>brother.js</code>. KJV vocabulary ${K.brother.vocabulary.toLocaleString("en-US")} words, ${K.brother.stored.toLocaleString("en-US")} stored (upper bound: no part-of-speech list).` },
  { pub: "US5383121A", relation: "cites US 5,153,831 (examiner)", method: "Token lists plus one buffer where tokens overlap",
    here: `Built: <code>mitel.js</code>. Tables 1 and 3 reproduce. KJV ${B(K.mitel.total)} (${pct(K.mitel.total)}): meant for short menu phrases.` },
  { pub: "US5704060A", relation: "cites US 5,153,831 (examiner)", method: "Word vectors in Table 7 bit lists, block-compressed terms, Huffman-coded everything else",
    here: `Built: Table 7 lists, block compression with the FIG. 8 trainer, Tables 9-10. KJV verse index ${B(K.delmonte.verseIndex)}, positional ${B(K.delmonte.positional)}. The trained Huffman tables are not printed; the text file is not built.` },
  { pub: "US5701459A", relation: "cites US 5,153,831 (examiner)", method: "Granule lists in delta, run, bit-fragment and absolute codes",
    here: `Built: <code>novell.js</code>. Examples 1-6 reproduce. KJV verse index ${B(K.novell.verseIndex)}. Reading rule 9.2 as &ge; 120 loses granules; the printed &gt; 120 is right.` },
  { pub: "US5717912A", relation: "cites US 5,153,831 (examiner)", method: "Same codec as US 5,701,459",
    here: "Covered by <code>novell.js</code>." },
  { pub: "US5913209A", relation: "cites US 5,153,831 (examiner)", method: "Squeeze: remap granule numbers after deletions",
    here: "Built: remap in <code>novell.js</code>. Tables 6-13 reproduce." },
  { pub: "US6898605B2", relation: "cites US 5,640,552 (family of US 6,411,973)", method: "2-byte word tokens, FF + 2-byte phrase tokens",
    here: `Built: <code>snapon.js</code>. FIG. 4-5 records reproduce. KJV ${B(K.snapon.total)} (${pct(K.snapon.total)}) with ${K.snapon.phrases.toLocaleString("en-US")} phrases. Same scheme in US 7,117,194 and US 2003/0217025.` },
  { pub: "US7730088B2", relation: "cites US 5,153,831", method: "XML structure tree; values encrypted, then Huffman-coded",
    here: "Not built: XML only, and no byte layout is given." },
];

fs.writeFileSync(`${ROOT}data/related.json`, JSON.stringify({ rows, kjv: out.kjv }, null, 1));
log("wrote data/related.json");

// Compress the KJV with the US 5,153,831 linked text, verify every verse and
// every search chain, and record sizes against baselines.
//
//   docker compose run --rm node node scripts/build_kjv.js
//
// Input: raw/kjv/vpl/eng-kjv2006_vpl.txt (scripts/fetch_kjv.sh)
// Output: data/kjv.ltx (the file the page loads), data/results.json
import fs from "node:fs";
import zlib from "node:zlib";
import { parseVPL, tokenize } from "../codec/corpus.js";
import { encode, VMARK } from "../codec/encode.js";
import { LinkedText } from "../codec/reader.js";
import { STOP } from "../codec/stopwords.js";
import { pickPhrases } from "../codec/phrases.js";

const ROOT = new URL("..", import.meta.url).pathname;
const src = fs.readFileSync(`${ROOT}raw/kjv/vpl/eng-kjv2006_vpl.txt`, "utf8");
const corpus = parseVPL(src);
const plain = corpus.verses.map((v) => v.text).join("\n");
const plainBytes = Buffer.byteLength(plain);
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
log(`${corpus.verses.length} verses, ${corpus.books.length} books, ${plainBytes} bytes of plain text`);

// ---- token statistics
const freq = new Map();
let tokens = 0;
for (const v of corpus.verses) for (const { t } of tokenize(v.text)) { freq.set(t, (freq.get(t) ?? 0) + 1); tokens++; }
log(`${tokens} tokens, ${freq.size} distinct surface forms`);

// ---- verify a decoded file against the corpus
function verify(file, label) {
  const lt = new LinkedText(file);
  for (let i = 0; i < corpus.verses.length; i++) {
    const got = lt.readVerse(i).text;
    if (got !== corpus.verses[i].text) throw new Error(`${label}: ${lt.ref(i)} decodes as\n  ${got}\nexpected\n  ${corpus.verses[i].text}`);
  }
  // every chain must visit exactly the word's occurrences
  let visited = 0;
  for (let r = 0; r < lt.words.length; r++) {
    const n = lt.occurrences(r).length;
    if (n !== freq.get(lt.words[r])) throw new Error(`${label}: chain for "${lt.words[r]}" has ${n} entries, text has ${freq.get(lt.words[r])}`);
    visited += n;
  }
  return { lt, visited };
}

// ---- a file with boundary marks: find every verse by book table, chapter
// links and verse marks, and place every search hit the same way
function navCheck(lt, label) {
  const hops = [], stepped = [];
  corpus.verses.forEach((v, i) => {
    const loc = lt.locate(v.book, v.chapter, v.verse);
    if (!loc || loc.p !== lt.verseStart[i]) throw new Error(`${label}: locate ${lt.ref(i)} failed`);
    hops.push(loc.hops); stepped.push(loc.stepped);
  });
  const ps = [];
  for (let r = 0; r < lt.words.length; r++) ps.push(...lt.occurrences(r));
  ps.sort((a, b) => a - b);
  const placed = lt.refsAt(ps);
  placed.refs.forEach((x, k) => {
    const want = lt.refs[lt.verseOf(ps[k])];
    if (x.b !== want[0] || x.c !== want[1] || x.v !== want[2]) throw new Error(`${label}: hit at ${ps[k]} placed wrong`);
  });
  const worst = (a) => { let w = 0; a.forEach((x, i) => { if (x > a[w]) w = i; }); return { max: a[w], at: lt.ref(w) }; };
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  return {
    verses: hops.length, chapterHops: { mean: mean(hops), ...worst(hops) }, bytesStepped: { mean: mean(stepped), ...worst(stepped) },
    allHits: { hits: ps.length, chapterHops: placed.hops, bytesStepped: placed.stepped },
  };
}

// ---- phrases of non-search words (idea 8): 64 pair merges, see scripts/phrases_kjv.js
const isSearch = (t) => /^[A-Za-z]/.test(t) && !STOP.has(t.toLowerCase());
const PHRASES = pickPhrases(corpus, isSearch, 64).map((m) => m.parts);
log(`${PHRASES.length} phrases, first: ${PHRASES.slice(0, 6).map((p) => JSON.stringify(p.join(" "))).join(", ")}`);
// the same, picked with a verse mark at each verse start, so ". VMARK" can be one code
const PHRASES_M = pickPhrases(corpus, isSearch, 64, { verseMarks: true }).map((m) => m.parts);
const showPhrase = (p) => p.join(" ").replace(VMARK, "¶");
log(`${PHRASES_M.length} phrases with verse marks, first: ${PHRASES_M.slice(0, 8).map((p) => JSON.stringify(showPhrase(p))).join(", ")}`);

// ---- variants
const SHIP = "fig3-short1000-phrases64-marks"; // the file the page loads
const variants = [
  { key: "fig3-inline", label: "FIG. 3: search words linked, others direct", opt: { mode: "inline", stop: STOP } },
  { key: "fig3-inline-short1000", label: "FIG. 3 + type 4 row signal every 1000th occurrence", opt: { mode: "inline", stop: STOP, shortcutEvery: 1000 } },
  { key: "fig3-inline-phrases64", label: "FIG. 3 + 64 phrases of non-search words", opt: { mode: "inline", stop: STOP, phrases: PHRASES } },
  { key: "fig3-inline-short1000-phrases64", label: "FIG. 3 + type 4 every 1000th + 64 phrases, verse table", opt: { mode: "inline", stop: STOP, shortcutEvery: 1000, phrases: PHRASES } },
  { key: SHIP, label: "FIG. 3 + type 4 every 1000th + 64 phrases, chapter links and verse marks (shipped)", opt: { mode: "inline", stop: STOP, shortcutEvery: 1000, phrases: PHRASES_M, markers: true } },
  { key: "fig3-inline-short100", label: "FIG. 3 + type 4 every 100th", opt: { mode: "inline", stop: STOP, shortcutEvery: 100 } },
  { key: "fig4-split", label: "FIG. 4: search-subfile + master-subfile", opt: { mode: "split", stop: STOP } },
  { key: "fig4-split-short1000", label: "FIG. 4 + type 4 every 1000th", opt: { mode: "split", stop: STOP, shortcutEvery: 1000 } },
  { key: "fig2-all", label: "FIG. 2: every term linked", opt: { mode: "all", stop: STOP } },
  { key: "nolinks", label: "Baseline: same codes, rows instead of links (no index)", opt: { mode: "inline", stop: STOP, noLinks: true }, noVerify: true },
];

const results = { source: "eBible.org eng-kjv2006 (KJV, public domain), normalized", verses: corpus.verses.length, tokens, surfaceForms: freq.size, plainBytes, shipped: SHIP, phrases: PHRASES.map((p) => p.join(" ")), markPhrases: PHRASES_M.map(showPhrase), variants: {} };
for (const v of variants) {
  const r = encode(corpus, v.opt);
  const total = r.bytes.length;
  let check = "skipped", nav;
  if (!v.noVerify) {
    const { lt } = verify(r.bytes, v.key);
    check = "all verses and chains verified";
    if (v.opt.markers) {
      nav = navCheck(lt, v.key);
      check += "; every verse located and every hit placed by marks";
      log(`  marks: ${JSON.stringify(r.stats.markCode)} chapter-mark code, ${r.stats.chapterMarkBytes} bytes of chapter marks, ${r.stats.verseMarksInPhrase} verse marks in phrases, ${r.stats.verseMarksAlone} alone (${r.stats.verseMarksAloneBytes} bytes)`);
      log(`  locate: chapter hops mean ${nav.chapterHops.mean.toFixed(1)} max ${nav.chapterHops.max} (${nav.chapterHops.at}); bytes stepped mean ${nav.bytesStepped.mean.toFixed(0)} max ${nav.bytesStepped.max} (${nav.bytesStepped.at})`);
    }
  }
  results.variants[v.key] = { label: v.label, total, ratio: total / plainBytes, sizes: r.sizes, stats: r.stats, check, ...(nav ? { nav } : {}) };
  log(`${v.key.padEnd(24)} ${String(total).padStart(8)} bytes  ${(100 * total / plainBytes).toFixed(1)}%  hops/word ${r.stats.avgHops.toFixed(0)}  ${check}`);
  if (v.key === SHIP) fs.writeFileSync(`${ROOT}data/kjv.ltx`, r.bytes);
}

// ---- conventional index for the no-link baseline: positional postings, LEB128 gaps
{
  const pos = new Map();
  let i = 0;
  const vpost = new Map();
  corpus.verses.forEach((v, vi) => {
    for (const { t } of tokenize(v.text)) {
      if (/^[A-Za-z]/.test(t) && !STOP.has(t.toLowerCase())) {
        if (!pos.has(t)) { pos.set(t, []); vpost.set(t, []); }
        pos.get(t).push(i);
        const vp = vpost.get(t);
        if (vp[vp.length - 1] !== vi) vp.push(vi);
      }
      i++;
    }
  });
  const lebLen = (x) => (x < 128 ? 1 : x < 16384 ? 2 : x < 2097152 ? 3 : 4);
  const gaps = (list) => list.reduce((a, p, k) => a + lebLen(k ? p - list[k - 1] : p), 0);
  let positional = 0, verseLevel = 0;
  for (const [t, l] of pos) { positional += gaps(l); verseLevel += gaps(vpost.get(t)); }
  results.index = { positionalLEB128: positional, verseLevelLEB128: verseLevel, words: pos.size };
  log(`conventional index: positional ${positional} bytes, verse-level ${verseLevel} bytes`);
}

// ---- general-purpose compressors on the same plain text
results.baselines = {
  gzip9: zlib.gzipSync(plain, { level: 9 }).length,
  brotli11: zlib.brotliCompressSync(plain, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24 } }).length,
};
log(`gzip -9 ${results.baselines.gzip9}  brotli 11 ${results.baselines.brotli11}`);

fs.writeFileSync(`${ROOT}data/results.json`, JSON.stringify(results, null, 1));
log("wrote data/kjv.ltx and data/results.json");

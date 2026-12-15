// Sweeps and per-verse costs for the KJV linked text.
//
//   docker compose run --rm node node scripts/analyze_kjv.js
//
// Writes data/analysis.json:
//   stopSweep      size when the N most frequent word forms are coded directly
//   shortcutSweep  size and reading hops vs. the type 4 row-signal interval
//   bits           ideal bits per linked word: word id vs. gap (why links are cheap)
//   verseHops      hops needed to read each verse with the shipped file
import fs from "node:fs";
import { parseVPL, tokenize } from "../codec/corpus.js";
import { encode } from "../codec/encode.js";
import { LinkedText } from "../codec/reader.js";
import { STOP } from "../codec/stopwords.js";

const ROOT = new URL("..", import.meta.url).pathname;
const corpus = parseVPL(fs.readFileSync(`${ROOT}raw/kjv/vpl/eng-kjv2006_vpl.txt`, "utf8"));
const out = {};
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

// ---- frequency of lower-cased word forms
const lower = new Map();
const toks = corpus.verses.map((v) => tokenize(v.text).map((x) => x.t));
for (const vs of toks) for (const t of vs) if (/^[A-Za-z]/.test(t)) lower.set(t.toLowerCase(), (lower.get(t.toLowerCase()) ?? 0) + 1);
const ranked = [...lower.entries()].sort((a, b) => b[1] - a[1]).map(([w]) => w);

out.stopSweep = [];
for (const n of [0, 10, 25, 50, 75, 100, 150, 200, 300, 500]) {
  const stop = new Set(ranked.slice(0, n));
  const r = encode(corpus, { mode: "inline", stop });
  out.stopSweep.push({ n, total: r.bytes.length, linked: r.stats.linkedEntries, avgHops: r.stats.avgHops });
  log(`stop top ${n}: ${r.bytes.length}`);
}
{
  const r = encode(corpus, { mode: "inline", stop: STOP });
  out.stopList = { n: STOP.size, total: r.bytes.length, linked: r.stats.linkedEntries, avgHops: r.stats.avgHops };
  log(`stop list (${STOP.size} words): ${r.bytes.length}`);
}

out.shortcutSweep = [];
for (const every of [0, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10]) {
  const r = encode(corpus, { mode: "inline", stop: STOP, shortcutEvery: every });
  out.shortcutSweep.push({ every, total: r.bytes.length, avgHops: r.stats.avgHops, maxHops: r.stats.maxHops, shortcuts: r.stats.shortcuts });
  log(`shortcut ${every}: ${r.bytes.length} avg hops ${r.stats.avgHops.toFixed(1)} max ${r.stats.maxHops}`);
}

// ---- ideal bits: coding a word's identity vs. coding the gap to its next use
{
  const isSearch = (t) => /^[A-Za-z]/.test(t) && !STOP.has(t.toLowerCase());
  const all = toks.flat();
  const at = new Map(), atS = new Map();
  let s = 0;
  all.forEach((t, i) => {
    if (!isSearch(t)) return;
    if (!at.has(t)) { at.set(t, []); atS.set(t, []); }
    at.get(t).push(i);
    atS.get(t).push(s++);
  });
  const N = s, L = at.size;
  let idBits = 0, gap3 = 0, gap4 = 0;
  for (const [t, ps] of at) {
    idBits += ps.length * Math.log2(N / ps.length);
    const qs = atS.get(t);
    for (let k = 0; k < ps.length; k++) {
      if (k === ps.length - 1) { gap3 += Math.log2(L); gap4 += Math.log2(L); }
      else { gap3 += Math.log2(ps[k + 1] - ps[k]); gap4 += Math.log2(qs[k + 1] - qs[k]); }
    }
  }
  out.bits = { linkedWords: N, lexicon: L, allEntries: all.length, idBitsPerWord: idBits / N, gapBitsFig3: gap3 / N, gapBitsFig4: gap4 / N };
  log(out.bits);
}

// ---- reading cost per verse with the shipped file
{
  const lt = new LinkedText(fs.readFileSync(`${ROOT}data/kjv.ltx`));
  const hops = new Uint32Array(lt.verseCount);
  let worst = 0;
  for (let i = 0; i < lt.verseCount; i++) {
    hops[i] = lt.readVerse(i).tokens.reduce((a, t) => a + (t.hops ?? 0), 0);
    if (hops[i] > hops[worst]) worst = i;
  }
  const sorted = [...hops].sort((a, b) => a - b);
  const q = (p) => sorted[Math.floor(p * (sorted.length - 1))];
  out.verseHops = { median: q(0.5), p90: q(0.9), p99: q(0.99), max: sorted[sorted.length - 1], worst: lt.ref(worst), mean: sorted.reduce((a, b) => a + b, 0) / sorted.length };
  log(out.verseHops);
}

fs.writeFileSync(`${ROOT}data/analysis.json`, JSON.stringify(out, null, 1));
log("wrote data/analysis.json");

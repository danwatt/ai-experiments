// Idea 8: code common runs of non-search words and punctuation ("of the",
// ", and") as one direct term. Phrases never contain a search word, so search
// is unchanged: every linked word keeps its own chain entry.
//
//   docker compose run --rm node node scripts/phrases_kjv.js
//
// Phrases are picked by pair merging (repeatedly join the most frequent
// adjacent pair of direct terms, as digram coders of the 1970s-80s did),
// inside runs of direct terms only. Each phrase-table size is then encoded
// with the real FIG. 3 encoder (byte codes), and the direct stream's entropy
// is measured for a Huffman coder (idea 1).
import fs from "node:fs";
import { parseVPL } from "../codec/corpus.js";
import { encode, entries, JOIN } from "../codec/encode.js";
import { LinkedText } from "../codec/reader.js";
import { STOP } from "../codec/stopwords.js";
import { pickPhrases } from "../codec/phrases.js";

const ROOT = new URL("..", import.meta.url).pathname;
const corpus = parseVPL(fs.readFileSync(`${ROOT}raw/kjv/vpl/eng-kjv2006_vpl.txt`, "utf8"));
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
const isSearch = (t) => /^[A-Za-z]/.test(t) && !STOP.has(t.toLowerCase());
const SIZES = [0, 16, 32, 64, 128, 256, 512, 1024];

/** Bits for the direct stream under static Huffman: order 0, and order 1 (previous symbol). */
function entropy(opt) {
  const E = entries(corpus, opt);
  const starts = new Set(E.verseMaster);
  const stream = [];
  E.master.forEach((t, i) => { if (i && starts.has(i)) stream.push("<V>"); stream.push(t === null ? "<W>" : t); });
  stream.push("<V>");
  const c0 = new Map(), c1 = new Map();
  let prev = "<V>";
  for (const t of stream) {
    c0.set(t, (c0.get(t) ?? 0) + 1);
    const m = c1.get(prev) ?? new Map(); m.set(t, (m.get(t) ?? 0) + 1); c1.set(prev, m);
    prev = t;
  }
  const H = (m) => { let n = 0, h = 0; for (const c of m.values()) n += c; for (const c of m.values()) h -= c * Math.log2(c / n); return h; };
  let h1 = 0;
  for (const m of c1.values()) h1 += H(m);
  return { symbols: stream.length, order0: Math.round(H(c0) / 8), order1: Math.round(h1 / 8), distinct: c0.size };
}

const out = { sizes: SIZES, variants: {} };
for (const wordsOnly of [false, true]) {
  const key = wordsOnly ? "wordsOnly" : "withPunctuation";
  const merges = pickPhrases(corpus, isSearch, Math.max(...SIZES), { wordsOnly });
  log(`${key}: ${merges.length} merges`);
  const rows = [];
  for (const n of SIZES) {
    if (n > merges.length) break;
    const phrases = merges.slice(0, n).map((m) => m.parts);
    const opt = { mode: "inline", stop: STOP, phrases };
    const r = encode(corpus, opt);
    const h = entropy(opt);
    rows.push({ phrases: n, total: r.bytes.length, text: r.sizes.text, direct: r.sizes.direct, directEntries: r.stats.directEntries, ...h, bytes: r.bytes });
    log(`${key.padEnd(16)} ${String(n).padStart(5)} phrases: ${r.bytes.length} bytes, direct entries ${r.stats.directEntries}, Huffman direct stream ${h.order0} (order 0) / ${h.order1} (order 1)`);
  }
  // verify the smallest byte-coded file decodes every verse
  const best = rows.reduce((a, b) => (b.total < a.total ? b : a));
  const lt = new LinkedText(best.bytes);
  for (let i = 0; i < corpus.verses.length; i++) {
    if (lt.readVerse(i).text !== corpus.verses[i].text) throw new Error(`${key} ${best.phrases}: verse ${i} decodes wrong`);
  }
  log(`${key}: ${best.phrases} phrases verified, every verse`);
  // how often each phrase is actually used at the largest size
  const E = entries(corpus, { mode: "inline", stop: STOP, phrases: merges.map((m) => m.parts) });
  const used = new Map();
  for (const t of E.master) if (t && t.includes(JOIN)) used.set(t, (used.get(t) ?? 0) + 1);
  out.variants[key] = {
    rows: rows.map(({ bytes, ...r }) => r),
    best: best.phrases,
    verified: true,
    top: [...used].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([t, c]) => ({ phrase: t.split(JOIN).join(" "), uses: c })),
    longest: [...used].sort((a, b) => b[0].split(JOIN).length - a[0].split(JOIN).length || b[1] - a[1]).slice(0, 10).map(([t, c]) => ({ phrase: t.split(JOIN).join(" "), uses: c })),
  };
}
fs.writeFileSync(`${ROOT}data/phrases.json`, JSON.stringify(out, null, 1));
log("wrote data/phrases.json");

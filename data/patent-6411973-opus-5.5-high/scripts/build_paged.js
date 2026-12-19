// The KJV in the paged bit format (codec/paged.js): ideas 1, 2, 3 and 6 added
// one at a time, then sweeps of context tables, page size, phrases and the
// stop list (idea 5). Every file is decoded and checked against the text.
// Runs the encodings on worker threads.
//
//   docker compose run --rm node node scripts/build_paged.js
//
// Input: raw/kjv/vpl/eng-kjv2006_vpl.txt, data/results.json (the byte format's size)
// Output: data/kjv.lbt (the file the page loads), data/paged.json
import fs from "node:fs";
import os from "node:os";
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import { parseVPL, tokenize } from "../codec/corpus.js";
import { encodePaged } from "../codec/paged.js";
import { PagedText } from "../codec/pagedreader.js";
import { STOP } from "../codec/stopwords.js";
import { pickPhrases } from "../codec/phrases.js";

const ROOT = new URL("..", import.meta.url).pathname;
const corpus = parseVPL(fs.readFileSync(`${ROOT}raw/kjv/vpl/eng-kjv2006_vpl.txt`, "utf8"));
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

/** Decode every page, walk every chain from the lexicon, rebuild and locate every verse. */
function verify(bytes, label, full) {
  const lt = new PagedText(bytes);
  const rowOf = new Map();
  for (let r = 0; r < lt.words.length; r++) {
    for (const id of lt.occurrences(r)) {
      const e = lt.entry(id);
      if (e.row !== undefined && e.row !== r) throw new Error(`${label}: chain of ${lt.words[r]} names row ${e.row}`);
      if (rowOf.has(id)) throw new Error(`${label}: entry ${id} on two chains`);
      rowOf.set(id, r);
    }
  }
  const hops = [], stepped = [];
  corpus.verses.forEach((v, i) => {
    const got = lt.readVerse(i, rowOf).text;
    if (got !== v.text) throw new Error(`${label}: ${lt.ref(i)} decodes as\n  ${got}\nexpected\n  ${v.text}`);
    const loc = lt.locate(v.book, v.chapter, v.verse);
    if (!loc || loc.p !== lt.verseStart[i]) throw new Error(`${label}: locate ${lt.ref(i)} failed`);
    hops.push(loc.hops); stepped.push(loc.stepped);
  });
  const out = { linked: rowOf.size };
  if (full) {
    // the reader's own paths: chain walks to row signals, and hits placed by marks
    const ids = [...rowOf.keys()].sort((a, b) => a - b);
    for (let k = 0; k < ids.length; k += 997) if (lt.resolve(ids[k]).row !== rowOf.get(ids[k])) throw new Error(`${label}: resolve ${ids[k]}`);
    const placed = lt.refsAt(ids);
    placed.refs.forEach((x, k) => {
      const want = lt.refs[lt.verseOf(ids[k])];
      if (x.b !== want[0] || x.c !== want[1] || x.v !== want[2]) throw new Error(`${label}: hit ${ids[k]} placed wrong`);
    });
    const worst = (a) => { let w = 0; a.forEach((x, i) => { if (x > a[w]) w = i; }); return { max: a[w], at: lt.ref(w) }; };
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    out.nav = { chapterHops: { mean: mean(hops), ...worst(hops) }, entriesStepped: { mean: mean(stepped), ...worst(stepped) } };
  }
  return out;
}

function run({ label, opt, full }) {
  const r = encodePaged(corpus, opt);
  const v = verify(r.bytes, label, full);
  if (v.linked !== r.stats.linkedEntries) throw new Error(`${label}: chains reach ${v.linked} of ${r.stats.linkedEntries} linked entries`);
  return { label, total: r.bytes.length, sizes: r.sizes, stats: r.stats, nav: v.nav, bytes: r.bytes };
}

if (!isMainThread) {
  parentPort.on("message", (job) => {
    try {
      const r = run(job);
      parentPort.postMessage({ id: job.id, r }, [r.bytes.buffer]);
    } catch (e) {
      parentPort.postMessage({ id: job.id, error: e.stack });
    }
  });
} else {
  await main();
}

async function main() {
  const R = JSON.parse(fs.readFileSync(`${ROOT}data/results.json`, "utf8"));
  const searchTest = (stop) => (t) => /^[A-Za-z]/.test(t) && !stop.has(t.toLowerCase());
  const phraseCache = new Map();
  const phrasesFor = (name, stop, n) => {
    const k = `${name}:${n}`;
    if (!phraseCache.has(k)) phraseCache.set(k, pickPhrases(corpus, searchTest(stop), n, { verseMarks: true }).map((m) => m.parts));
    return phraseCache.get(k);
  };

  // ---- a pool of workers
  const pool = Array.from({ length: Math.min(8, os.cpus().length) }, () => new Worker(new URL(import.meta.url)));
  let nextId = 0;
  const waiting = new Map(), queue = [];
  const idle = [...pool];
  const pump = () => {
    while (idle.length && queue.length) {
      const wk = idle.pop(), job = queue.shift();
      wk.once("message", (m) => {
        idle.push(wk);
        const { resolve, reject, label } = waiting.get(m.id);
        waiting.delete(m.id);
        if (m.error) reject(new Error(m.error));
        else {
          const r = m.r;
          log(`${label.padEnd(46)} ${String(r.total).padStart(8)}  text ${r.sizes.text}  lexicon ${r.sizes.lexicon}  tables ${r.sizes.tables}  pad ${r.stats.padBytes}  link ${r.stats.bitsPerLinkField.toFixed(1)} bits  direct ${r.stats.bitsPerDirect.toFixed(2)} bits  verified`);
          resolve(r);
        }
        pump();
      });
      wk.postMessage(job);
    }
  };
  const submit = (label, opt, full = false) => new Promise((resolve, reject) => {
    const id = nextId++;
    waiting.set(id, { resolve, reject, label });
    queue.push({ id, label, opt, full });
    pump();
  });
  const strip = ({ bytes, ...x }) => x;

  const BASE = { stop: STOP, phrases: phrasesFor("fn", STOP, 64), shortcutEvery: 1000, pageBytes: 256 };
  const out = { base: { label: "Byte codes, phrases, chapter links (previous file)", total: R.variants[R.shipped].total }, steps: [], sweeps: {} };
  log(`byte format: ${out.base.total}`);

  // ---- ideas 1, 2, 3, 6, one at a time, then the page size
  const FINAL = { ...BASE, contexts: "auto", lexicon: "packed", caseFold: true };
  const steps = [
    ["1", "Huffman codes, page links", { ...BASE, contexts: 0, lexicon: "bytes" }],
    ["2", "+ code tables by previous entry", { ...BASE, contexts: "auto", lexicon: "bytes" }],
    ["3", "+ packed lexicon", { ...BASE, contexts: "auto", lexicon: "packed" }],
    ["6", "+ case folding", FINAL],
  ].map(([idea, label, opt]) => submit(`${idea} · ${label}`, opt).then((r) => ({ idea, ...strip(r) })));

  // ---- page size first; the other sweeps and the shipped file use the best one
  const pagesSweep = [128, 256, 512, 1024].map((pb) => submit(`pages of ${pb} bytes`, { ...FINAL, pageBytes: pb })
    .then((r) => ({ pageBytes: pb, total: r.total, pages: r.stats.pages, linkField: r.stats.bitsPerLinkField, padBytes: r.stats.padBytes, headerBytes: r.stats.headerBytes, entriesPerPage: r.stats.entriesPerPage })));
  out.sweeps.pages = await Promise.all(pagesSweep);
  const bestPages = out.sweeps.pages.reduce((a, b) => (b.total < a.total ? b : a)).pageBytes;
  const TUNED = { ...FINAL, pageBytes: bestPages };
  const ctx = [0, 16, 64, Infinity, "auto"].map((n) => submit(`contexts ${n}`, { ...TUNED, contexts: n })
    .then((r) => ({ contexts: n === Infinity ? "all" : n, own: r.stats.contextTables, total: r.total, tables: r.sizes.tables, text: r.sizes.text })));
  // the page distance's bucket coded inside the symbol, by the entry before (as YLK1 does)
  const jointRun = submit("joint distance codes", { ...TUNED, joint: true })
    .then((r) => ({ total: r.total, tables: r.sizes.tables, text: r.sizes.text, lexicon: r.sizes.lexicon, padBytes: r.stats.padBytes, contexts: r.stats.contextTables, escapes: r.stats.escapes, bitsPerLinkedEntry: r.stats.bitsPerLinkedEntry, bitsPerDirect: r.stats.bitsPerDirect }));
  const phr = [0, 16, 64, 256].map((n) => submit(`${n} phrases`, { ...TUNED, phrases: phrasesFor("fn", STOP, n) }).then((r) => ({ phrases: n, total: r.total })));

  // ---- idea 5: the stop list again, now that direct words cost bits
  const freq = new Map();
  for (const v of corpus.verses) for (const { t } of tokenize(v.text)) if (/^[A-Za-z]/.test(t)) freq.set(t.toLowerCase(), (freq.get(t.toLowerCase()) ?? 0) + 1);
  const ranked = [...freq.keys()].sort((a, b) => freq.get(b) - freq.get(a) || (a < b ? -1 : 1));
  // frequent words outside the list that no one would search for
  const EXTRA = ["thereof", "away", "forth", "according", "again", "like", "how", "many", "own", "together", "ever", "other", "another", "where", "none", "same", "round"];
  const lists = [0, 50, 100, 158, 250, 500, 1000].map((n) => [`top ${n}`, new Set(ranked.slice(0, n))]);
  lists.push(["function words (shipped)", STOP], [`function words + ${EXTRA.length}`, new Set([...STOP, ...EXTRA])]);
  const stop = lists.map(([name, st]) => submit(`stop list: ${name}`, { ...TUNED, stop: st, phrases: phrasesFor(name, st, 64) }).then((r) => {
    const lost = ranked.filter((w) => st.has(w) && !STOP.has(w));
    return { list: name, n: st.size, total: r.total, searchable: r.stats.lexiconWords, linked: r.stats.linkedEntries, newlyUnsearchable: lost.slice(0, 30), newlyUnsearchableCount: lost.length };
  }));

  const ship = await submit(`shipped (pages of ${bestPages} bytes)`, TUNED, true);
  out.steps = await Promise.all(steps);
  out.sweeps.contexts = await Promise.all(ctx);
  out.sweeps.phrases = await Promise.all(phr);
  out.sweeps.joint = await jointRun;
  out.sweeps.stop = await Promise.all(stop);
  out.extraStop = EXTRA;

  // ---- the shipped file (submitted above): the best page size, checked through the reader's own search paths too
  if (bestPages !== 256) out.steps.push({ idea: "1", ...strip(ship), label: `+ pages of ${bestPages} bytes` });
  out.shipped = { ...strip(ship), pageBytes: bestPages };
  for (const wk of pool) wk.terminate();
  fs.writeFileSync(`${ROOT}data/kjv.lbt`, ship.bytes);
  fs.writeFileSync(`${ROOT}data/paged.json`, JSON.stringify(out, null, 1));
  log(`locate: chapter hops mean ${ship.nav.chapterHops.mean.toFixed(1)}, entries stepped mean ${ship.nav.entriesStepped.mean.toFixed(0)} max ${ship.nav.entriesStepped.max} (${ship.nav.entriesStepped.at})`);
  log("wrote data/kjv.lbt and data/paged.json");
}

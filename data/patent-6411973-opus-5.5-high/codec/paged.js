// Bit-level linked text in fixed ROM pages: the FIG. 3 structure of
// encode.js (search words chained, other terms direct, chapter links and
// verse marks), with codes a 1990 ROM could have used instead of bytes.
//
// * Idea 1. Every entry starts with a static canonical Huffman code. The text
//   is cut into pages of `pageBytes`; each page starts with its entry count,
//   and no entry crosses a page end. A link names its target as (pages ahead,
//   entry number on that page): a Huffman-coded bucket of the page distance
//   plus extra bits, then the entry number in truncated binary. Byte
//   distances no longer work once codes are bits, and a reader only ever
//   decodes from the start of one page.
// * Idea 2. One code table per class of the entry before it on the same page
//   (`contexts`: how many of the most frequent previous symbols get their own
//   table; the rest share one). The first entry of a page uses a table over
//   every symbol.
// * Idea 3. `lexicon: "packed"`: front-coded words in Huffman-coded letters,
//   first-occurrence pointers as page and entry number.
// * `joint`: the page distance's bucket is part of the link's symbol, so it is
//   coded by the table of the entry before (as YLK1 codes its delta buckets)
//   rather than by one distance table. A context table that lacks a symbol
//   the layout needs gives an escape code, then the symbol from the page-start
//   table, which has a code for every symbol.
// * Idea 6. `caseFold`: one lexicon row per word regardless of case. Each
//   row keeps its usual shape (lord, Israel, LORD); after a verse start or a
//   full stop a lower-case word is predicted capitalised. An occurrence that
//   differs uses a link symbol that names its shape.
import { entries, VMARK, CMARK, FLIP, JOIN } from "./encode.js";
import {
  BitWriter, huffLengths, huffTable, writeSym, symLen, writeHuff,
  truncLen, writeTrunc, bucketOf, bucketBase, bucketExtra, bitsFor, BUCKETS,
} from "./bits.js";

export const KIND = { direct: 0, chapter: 1, link: 2, end: 3, short: 4 };
export const SENTENCE_ENDS = new Set([".", "?", "!"]);
export const LEX_BLOCK = 16;

/** Shapes: 0 lower, 1 capitalised, 2 upper case (a possessive 's stays lower). */
export function applyShape(key, s) {
  if (s === 0) return key;
  if (s === 1) return key.charAt(0).toUpperCase() + key.slice(1);
  return key.endsWith("'s") ? key.slice(0, -2).toUpperCase() + "'s" : key.toUpperCase();
}
export function shapeOf(t) {
  const k = t.toLowerCase();
  for (let s = 0; s < 3; s++) if (applyShape(k, s) === t) return s;
  return 3; // anything else keeps its own row, spelled as it is
}

const buildHuff = (counts) => huffTable(huffLengths(counts), counts);

/**
 * opt: stop, phrases, shortcutEvery (1000), pageBytes (256),
 * contexts ("auto": each previous symbol whose own table saves more than it
 * costs; or a number of most frequent symbols; Infinity for all),
 * lexicon ("packed" | "bytes"), caseFold (false), joint (false).
 */
export function encodePaged(corpus, opt) {
  const every = opt.shortcutEvery ?? 1000;
  const pageBytes = opt.pageBytes ?? 256, pageBits = pageBytes * 8;
  const w = Math.log2(pageBytes) + 1; // entry-count bits per page
  const maxN = 2 ** w - 1;
  const fold = !!opt.caseFold;
  const nCtx = opt.contexts ?? "auto";
  const joint = !!opt.joint;
  const E = entries(corpus, { mode: "inline", stop: opt.stop, phrases: opt.phrases, markers: true });
  const M = E.master, N = M.length;

  // ---- sentence starts before each linked slot (the reader tracks the same state)
  const slotAt = [], slotSS = [];
  {
    let ss = true;
    M.forEach((t, j) => {
      if (t === CMARK) ss = true;
      else if (t === null) { slotAt.push(j); slotSS.push(ss); ss = false; }
      else if (t !== FLIP) for (const x of t.split(JOIN)) ss = x === VMARK || SENTENCE_ENDS.has(x);
    });
  }

  // ---- lexicon rows
  const rowKeyOf = (t) => (fold && shapeOf(t) < 3 ? `f\u0000${t.toLowerCase()}` : `x\u0000${t}`);
  const groups = new Map();
  E.chain.forEach((t, c) => {
    const k = rowKeyOf(t);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(c);
  });
  const rows = [...groups].map(([k, cs]) => {
    const folded = k[0] === "f";
    const stored = k.slice(2); // lower-case key, or the exact spelling
    let shape = 3;
    if (folded) {
      // the usual shape: the one that needs the fewest exceptions
      let best = Infinity;
      for (let d = 0; d < 3; d++) {
        let ex = 0;
        for (const c of cs) if (shapeOf(E.chain[c]) !== (slotSS[c] && d === 0 ? 1 : d)) ex++;
        if (ex < best) { best = ex; shape = d; }
      }
    }
    return { stored, shape, word: folded ? applyShape(stored, shape) : stored, cs };
  });
  rows.sort((a, b) => {
    const x = a.stored.toLowerCase(), y = b.stored.toLowerCase();
    if (x !== y) return x < y ? -1 : 1;
    if (a.shape !== b.shape) return a.shape === 3 ? 1 : b.shape === 3 ? -1 : 0;
    return a.stored < b.stored ? -1 : a.stored > b.stored ? 1 : 0;
  });
  const rowBits = bitsFor(rows.length);

  // ---- entries: symbol, row, target entry
  const dCount = new Map();
  for (const t of M) if (t !== null && t !== CMARK) dCount.set(t, (dCount.get(t) ?? 0) + 1);
  const direct = [...dCount.keys()].sort((a, b) => dCount.get(b) - dCount.get(a) || (a < b ? -1 : 1));
  const dId = new Map(direct.map((t, i) => [t, i]));
  const D = direct.length;
  const SYM_CHAPTER = D, LINK0 = D + 1;
  const S = D + 1 + 12; // link symbols: 3 kinds x (predicted shape, lower, cap, upper)
  const symKind = (s) => (s < D ? KIND.direct : s === SYM_CHAPTER ? KIND.chapter : [KIND.link, KIND.end, KIND.short][Math.floor((s - LINK0) / 4)]);

  const sym = new Int32Array(N), row = new Int32Array(N).fill(-1), tgt = new Int32Array(N).fill(-1);
  let exceptions = 0;
  M.forEach((t, j) => { if (t !== null && t !== CMARK) sym[j] = dId.get(t); });
  const marks = [];
  M.forEach((t, j) => { if (t === CMARK) marks.push(j); });
  // the last chapter mark has no next one; it points at the last linked word (never followed)
  const lastLinked = slotAt[slotAt.length - 1];
  if (!(lastLinked > marks[marks.length - 1])) throw new Error("the last chapter has no search word");
  marks.forEach((j, k) => { sym[j] = SYM_CHAPTER; tgt[j] = marks[k + 1] ?? lastLinked; });
  rows.forEach((r, ri) => {
    r.cs.forEach((c, k) => {
      const j = slotAt[c];
      const last = k === r.cs.length - 1;
      const kind = last ? 1 : every && (k + 1) % every === 0 ? 2 : 0; // link, end, short
      let variant = 0;
      if (r.shape < 3) {
        const pred = slotSS[c] && r.shape === 0 ? 1 : r.shape;
        const s = shapeOf(E.chain[c]);
        if (s !== pred) { variant = 1 + s; exceptions++; }
      }
      sym[j] = LINK0 + kind * 4 + variant;
      if (kind !== 0) row[j] = ri;
      if (kind !== 1) tgt[j] = slotAt[r.cs[k + 1]];
    });
  });
  const hasLink = (s) => { const k = symKind(s); return k === KIND.chapter || k === KIND.link || k === KIND.short; };
  const hasRow = (s) => { const k = symKind(s); return k === KIND.end || k === KIND.short; };

  // ---- context classes and code tables (independent of the page layout:
  // context 0, a page's first entry, covers every symbol; the others count
  // every neighbouring pair, so any pair on a page has a code)
  const symCount = new Float64Array(S);
  for (let j = 0; j < N; j++) symCount[sym[j]]++;
  const pair = new Float64Array(S * S);
  for (let j = 1; j < N; j++) pair[sym[j - 1] * S + sym[j]]++;
  const byFreq = [...symCount.keys()].filter((s) => symCount[s] > 0).sort((a, b) => symCount[b] - symCount[a] || a - b);
  let own = nCtx === "auto" ? chooseContexts(pair, S, S, symCount) : byFreq.slice(0, Math.min(nCtx, byFreq.length));
  const ctxOf = new Int32Array(S);
  let C = 0, tables = null, lenOf = null;
  function setContexts(list) {
    own = list;
    ctxOf.fill(1);
    own.forEach((s, i) => (ctxOf[s] = 2 + i));
    C = 2 + own.length;
  }
  setContexts(own);
  {
    const counts = Array.from({ length: C }, () => new Float64Array(S));
    counts[0].set(symCount);
    for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) if (pair[a * S + b]) counts[ctxOf[a]][b] += pair[a * S + b];
    tables = counts.map((c) => buildHuff(c));
    lenOf = tables.map((t) => Float64Array.from({ length: S }, (_, s) => symLen(t, s)));
  }

  // ---- page layout. Sizes depend on the layout (page distances, entry
  // counts), so pack with each entry's size under the previous layout, keep a
  // few bits spare per page for the changes, and repeat; a layout is good when
  // every page's entries fit. Keep the good layout with the fewest pages.
  // Only linked words and chapter marks can be link targets, so a link names
  // its target by its number among those entries on the target page.
  const isAddr = Uint8Array.from(sym, (s) => (symKind(s) === KIND.direct ? 0 : 1));
  const hdr = 2 * w; // per page: entries, and how many of them are linked
  const page = new Int32Array(N), idx = new Int32Array(N), lidx = new Int32Array(N);
  let nPer = [], nLin = [];
  function pack(U, spare = 0) {
    nPer = []; nLin = [];
    let p = 0, fill = hdr, cnt = 0, lc = 0;
    const limit = pageBits - spare;
    for (let j = 0; j < N; j++) {
      if (fill + U[j] > limit || cnt === maxN) { nPer.push(cnt); nLin.push(lc); p++; fill = hdr; cnt = 0; lc = 0; }
      page[j] = p; idx[j] = cnt++; lidx[j] = lc; lc += isAddr[j]; fill += U[j];
    }
    nPer.push(cnt); nLin.push(lc);
  }
  const linkField = (j) => {
    const t = tgt[j], d = page[t] - page[j];
    return d === 0 ? [d, lidx[t] - lidx[j] - 1, nLin[page[j]] - lidx[j] - 1] : [d, lidx[t], nLin[page[t]]];
  };
  let distLen = null;
  // joint codes: a linked symbol and its distance bucket are one code
  let NB = 0, Sc = S, ESC = -1, jointOn = false;
  const linkBase = new Int32Array(S).fill(-1);
  let nLinkBase = 0;
  for (let s = 0; s < S; s++) if (hasLink(s)) linkBase[s] = nLinkBase++;
  const cidOf = (j) => (jointOn && hasLink(sym[j]) ? S + linkBase[sym[j]] * NB + bucketOf(page[tgt[j]] - page[j]) : sym[j]);
  const ctxAt = (j) => (idx[j] === 0 ? 0 : ctxOf[sym[j - 1]]);
  /** Bits of entry j's code: its own, or an escape and the page-start code. */
  function codeLen(j) {
    const c = cidOf(j), ctx = ctxAt(j), l = lenOf[ctx][c];
    if (Number.isFinite(l) || !jointOn || ctx === 0) return l;
    return lenOf[ctx][ESC] + lenOf[0][c];
  }
  let escapes = 0;
  function sizes(out) {
    for (let j = 0; j < N; j++) {
      const s = sym[j];
      let b = codeLen(j);
      if (!Number.isFinite(b)) throw new Error(`entry ${j}: symbol ${cidOf(j)} has no code`);
      if (hasRow(s)) b += rowBits;
      if (hasLink(s)) {
        const [d, v, range] = linkField(j), bk = bucketOf(d);
        const dl = jointOn ? 0 : distLen ? distLen[bk] : 2 * bk + 1;
        if (!Number.isFinite(dl)) throw new Error(`page distance ${d} has no bucket code`);
        b += dl + bucketExtra(bk) + truncLen(v, range);
      }
      out[j] = b;
    }
    return out;
  }
  const U = new Float64Array(N), Sz = new Float64Array(N);
  for (let j = 0; j < N; j++) U[j] = lenOf[j ? ctxOf[sym[j - 1]] : 0][sym[j]] + (hasRow(sym[j]) ? rowBits : 0) + (hasLink(sym[j]) ? 14 : 0);
  // a first layout fixes the distance-bucket table
  pack(U);
  sizes(Sz);
  pack(Sz);
  const bCount = new Float64Array(BUCKETS);
  bCount.fill(1, 0, bucketOf(Math.ceil(nPer.length * 1.5) + 16) + 1); // room for the layout to move
  for (let j = 0; j < N; j++) if (hasLink(sym[j])) bCount[bucketOf(page[tgt[j]] - page[j])] += 64;
  const distTable = buildHuff(bCount);
  distLen = Array.from(bCount, (_, b) => symLen(distTable, b));
  U.set(Sz);
  const fits = () => {
    let p = 0, used = hdr;
    for (let j = 0; j < N; j++) {
      if (page[j] !== p) { if (used > pageBits) return false; p = page[j]; used = hdr; }
      used += Sz[j];
    }
    return used <= pageBits;
  };
  let passes = 0, spareUsed = 0;
  function settle() {
    let spare = 0, best = null, misses = 0, sinceBest = 0;
    for (let pass = 0; pass < 200; pass++, passes++) {
      pack(U, spare);
      sizes(Sz);
      if (fits()) {
        if (!best || nPer.length < best.pages) { best = { pages: nPer.length, U: Float64Array.from(U), spare }; sinceBest = 0; } else sinceBest++;
        misses = 0;
        if (sinceBest >= 6) break;
      } else if (++misses >= 3) { spare += 8; misses = 0; } // predictions keep missing: keep more spare bits
      U.set(Sz);
    }
    if (!best) throw new Error("page layout did not settle");
    spareUsed = best.spare;
    pack(best.U, best.spare);
    sizes(Sz);
    if (!fits()) throw new Error("best page layout no longer fits");
  }
  settle();
  if (joint) {
    // Codes now depend on the layout and the layout on the codes: count the
    // joint symbols under the current layout, rebuild the tables, settle the
    // layout again, and repeat a few times. Escapes catch what still moves.
    NB = bucketOf(Math.ceil(nPer.length * 1.5) + 16) + 1;
    Sc = S + nLinkBase * NB + 1;
    ESC = Sc - 1;
    jointOn = true;
    for (let round = 0; round < 3; round++) {
      const symJ = new Float64Array(Sc), pairJ = new Float64Array(S * Sc);
      for (let j = 0; j < N; j++) {
        const c = cidOf(j);
        symJ[c]++;
        if (j) pairJ[sym[j - 1] * Sc + c]++;
      }
      if (round === 0 && nCtx === "auto") setContexts(chooseContexts(pairJ, S, Sc, symCount));
      const counts = Array.from({ length: C }, () => new Float64Array(Sc));
      counts[0].set(symJ);
      // the page-start table has a code for every symbol the layout could need
      for (let s = 0; s < S; s++) {
        if (!symCount[s]) continue;
        if (hasLink(s)) for (let bk = 0; bk < NB; bk++) counts[0][S + linkBase[s] * NB + bk] += 0.5;
        else counts[0][s] += 0.5;
      }
      for (let a = 0; a < S; a++) {
        const r = pairJ.subarray(a * Sc, a * Sc + Sc), t = counts[ctxOf[a]];
        for (let c = 0; c < Sc; c++) if (r[c]) t[c] += r[c];
      }
      for (let c = 1; c < C; c++) counts[c][ESC] = 1;
      tables = counts.map((c) => buildHuff(c));
      lenOf = tables.map((t) => Float64Array.from({ length: Sc }, (_, s) => symLen(t, s)));
      sizes(Sz);
      U.set(Sz);
      settle();
    }
    for (let j = 0; j < N; j++) if (idx[j] && !Number.isFinite(lenOf[ctxAt(j)][cidOf(j)])) escapes++;
  }
  const pages = nPer.length;
  const stride = 2 ** w;
  const gid = (j) => page[j] * stride + idx[j];
  const wl = Math.max(1, bitsFor(Math.max(...nLin)));

  // ---- write the pages
  const bw = new BitWriter();
  let curPage = -1;
  for (let j = 0; j < N; j++) {
    if (page[j] !== curPage) {
      curPage = page[j];
      bw.padTo(curPage * pageBits);
      bw.write(nPer[curPage], w);
      bw.write(nLin[curPage], w);
    }
    const start = bw.len, s = sym[j], c = cidOf(j), ctx = ctxAt(j);
    if (jointOn && ctx && !Number.isFinite(lenOf[ctx][c])) { writeSym(bw, tables[ctx], ESC); writeSym(bw, tables[0], c); }
    else writeSym(bw, tables[ctx], c);
    if (hasRow(s)) bw.write(row[j], rowBits);
    if (hasLink(s)) {
      const [d, v, range] = linkField(j), bk = bucketOf(d);
      if (!jointOn) writeSym(bw, distTable, bk);
      bw.write(d - bucketBase(bk), bucketExtra(bk));
      writeTrunc(bw, v, range);
    }
    if (bw.len - start !== Sz[j]) throw new Error(`entry ${j}: wrote ${bw.len - start} bits, sized ${Sz[j]}`);
    if (bw.len > (curPage + 1) * pageBits) throw new Error(`page ${curPage} overflows`);
  }
  const text = bw.finish();

  // ---- sections
  const enc = new TextEncoder();
  const pw = bitsFor(pages);
  const params = new BitWriter();
  // version 1; version 2 adds the bucket count of joint codes
  [[jointOn ? 2 : 1, 8], [fold ? 1 : 0, 8], [opt.lexicon === "bytes" ? 0 : 1, 8], [pageBytes, 16], [w, 8], [rows.length, 24], [pages, 24], [D, 16], [C, 16], [corpus.books.length, 8], [wl, 8], ...(jointOn ? [[NB, 8]] : [])]
    .forEach(([v, k]) => params.write(v, k));
  const directSec = [];
  for (const t of direct) {
    const b = t === FLIP ? [1] : [...enc.encode(t)];
    directSec.push(b.length, ...b);
  }
  const ctxSec = new BitWriter();
  for (const s of own) ctxSec.write(s, 16);
  const tabSec = new BitWriter();
  for (const t of tables) writeHuff(tabSec, t, Sc);
  if (!jointOn) writeHuff(tabSec, distTable, BUCKETS);
  // first occurrence: page, and number among that page's linked entries
  const firstOf = rows.map((r) => { const j = slotAt[r.cs[0]]; return page[j] * 2 ** wl + lidx[j]; });
  const lex = opt.lexicon === "bytes" ? lexiconBytes(rows, firstOf) : lexiconPacked(rows, firstOf, fold, pw, wl);
  const books = [];
  {
    let v = 0;
    corpus.books.forEach((b) => {
      const g = gid(E.verseMaster[v]);
      v += b.chapters.reduce((x, y) => x + y, 0);
      books.push(...[...b.code].map((c) => c.charCodeAt(0)), b.chapters.length, g >>> 16 & 255, g >>> 8 & 255, g & 255);
    });
  }
  const sections = [
    [1, "params", params.finish()], [2, "direct", Uint8Array.from(directSec)], [3, "contexts", ctxSec.finish()],
    [4, "tables", tabSec.finish()], [5, "lexicon", lex], [6, "books", Uint8Array.from(books)], [7, "text", text],
  ];
  const headLen = 8 + sections.length * 9;
  let total = headLen;
  for (const s of sections) total += s[2].length;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  out.set([76, 84, 80, 71], 0); // "LTPG"
  out[4] = 1;
  out[6] = sections.length;
  let p = headLen;
  sections.forEach(([id, , data], i) => {
    const h = 8 + i * 9;
    out[h] = id;
    dv.setUint32(h + 1, p);
    dv.setUint32(h + 5, data.length);
    out.set(data, p);
    p += data.length;
  });

  // ---- stats
  const sz = { header: headLen };
  for (const [, name, data] of sections) sz[name] = data.length;
  let linkBits = 0, links = 0, directBits = 0, directN = 0, rowEntryBits = 0, padBits = 0, used = 0, sameBits = 0, same = 0;
  for (let j = 0; j < N; j++) {
    const s = sym[j];
    used += Sz[j];
    if (symKind(s) === KIND.direct) { directBits += Sz[j]; directN++; }
    else { rowEntryBits += Sz[j]; if (hasLink(s)) links++; }
    if (hasLink(s)) {
      const [d, v, range] = linkField(j), bk = bucketOf(d);
      const b = (jointOn ? 0 : distLen[bk]) + bucketExtra(bk) + truncLen(v, range);
      linkBits += b;
      if (d === 0) { same++; sameBits += b; }
    }
  }
  padBits = pages * pageBits - used - pages * hdr;
  let hops = 0, linked = 0;
  for (const r of rows) {
    const last = r.cs.length - 1;
    for (let k = 0; k <= last; k++) {
      const sc = every ? k + ((every - ((k + 1) % every)) % every) : Infinity;
      hops += Math.min(last, sc) - k; linked++;
    }
  }
  return {
    bytes: out,
    sizes: sz,
    stats: {
      pageBytes, pages, entries: N, entriesPerPage: N / pages, contexts: C, directTerms: D, lexiconWords: rows.length,
      linkedEntries: E.chain.length, directEntries: directN, caseExceptions: exceptions,
      bitsPerDirect: directBits / directN, bitsPerLinkedEntry: rowEntryBits / (N - directN), bitsPerLinkField: linkBits / links,
      padBytes: Math.round(padBits / 8), headerBytes: Math.round((pages * hdr) / 8), layoutPasses: passes,
      linksSamePage: same / links, bitsPerSamePageLink: sameBits / same, contextTables: own.length,
      joint: jointOn, escapes, symbols: Sc, spareBits: spareUsed,
      avgHops: hops / linked,
    },
  };
}

/** Previous symbols whose own code table saves more bits than storing it costs. */
function chooseContexts(pair, S, Sc, symCount) {
  const sb = bitsFor(Sc + 1), ib = bitsFor(Sc);
  const tableBits = (L) => { let n = 0; for (const l of L) if (l) n++; return sb + 1 + Math.min(Sc * 5, Math.max(n, 1) * (ib + 5)); };
  const cost = (c, L) => { let b = 0; for (let s = 0; s < Sc; s++) if (c[s]) b += c[s] * L[s]; return b; };
  const cands = [];
  for (let a = 0; a < S; a++) if (symCount[a] > 0) cands.push(a);
  const own = cands.map((a) => { const r = pair.subarray(a * Sc, a * Sc + Sc); return { a, r, L: huffLengths(r) }; });
  let pick = new Set();
  for (let it = 0; it < 6; it++) {
    // the shared table: successors of every symbol without its own table
    const shared = new Float64Array(Sc);
    for (const { a, r } of own) if (!pick.has(a)) for (let s = 0; s < Sc; s++) shared[s] += r[s];
    for (let s = 0; s < Sc; s++) if (Sc === S ? symCount[s] > 0 : shared[s] > 0) shared[s] += 0.25; // keep a code for anything
    const LS = huffLengths(shared);
    const next = new Set(own.filter(({ r, L }) => cost(r, LS) - cost(r, L) - tableBits(L) > 0).map((x) => x.a));
    const same = next.size === pick.size && [...next].every((a) => pick.has(a));
    pick = next;
    if (same) break;
  }
  return [...pick].sort((a, b) => symCount[b] - symCount[a] || a - b);
}

// ---------------------------------------------------------------- lexicon

/** The byte format's lexicon: front-coded UTF-8, first pointer as LEB128 entry id. */
function lexiconBytes(rows, first) {
  const enc = new TextEncoder();
  const body = [], blocks = [];
  let prev = "";
  rows.forEach((r, i) => {
    if (i % LEX_BLOCK === 0) { blocks.push(body.length); prev = ""; }
    const w = r.word;
    let k = 0;
    while (k < 15 && k < prev.length && k < w.length && prev[k] === w[k]) k++;
    const suf = enc.encode(w.slice(k));
    body.push((k << 4) | Math.min(suf.length, 15));
    if (suf.length >= 15) body.push(suf.length - 15);
    body.push(...suf);
    let v = first[i];
    do { let b = v % 128; v = Math.floor(v / 128); if (v) b |= 128; body.push(b); } while (v);
    prev = w;
  });
  const head = [];
  for (const b of blocks) head.push(b >>> 16 & 255, b >>> 8 & 255, b & 255);
  return Uint8Array.from([...head, ...body]);
}

/**
 * Packed lexicon: per block of 16 a 24-bit bit offset; per row the shared
 * prefix length (Huffman), the rest of the word in Huffman-coded letters
 * ending with an end code, the usual shape (2 bits, case-folded files), and
 * the first occurrence as page and entry number.
 */
function lexiconPacked(rows, first, fold, pw, wl) {
  const stored = rows.map((r) => r.stored);
  const pre = [], chars = new Map();
  let prev = "";
  stored.forEach((s, i) => {
    if (i % LEX_BLOCK === 0) prev = "";
    let k = 0;
    while (k < 15 && k < prev.length && k < s.length && prev[k] === s[k]) k++;
    pre.push(k);
    for (const c of s.slice(k)) chars.set(c, (chars.get(c) ?? 0) + 1);
    chars.set("", (chars.get("") ?? 0) + 1);
    prev = s;
  });
  const alphabet = [...chars.keys()].sort();
  const cId = new Map(alphabet.map((c, i) => [c, i]));
  const preCount = new Float64Array(16);
  pre.forEach((k, i) => { if (i % LEX_BLOCK) preCount[k]++; });
  const preT = huffTable(huffLengths(preCount), preCount);
  const chrCount = Float64Array.from(alphabet, (c) => chars.get(c));
  const chrT = huffTable(huffLengths(chrCount), chrCount);
  const enc = new TextEncoder();
  const head = new BitWriter();
  head.write(alphabet.length, 16);
  for (const c of alphabet) { const b = enc.encode(c); head.write(b.length, 8); for (const x of b) head.write(x, 8); }
  writeHuff(head, preT, 16);
  writeHuff(head, chrT, alphabet.length);
  const body = new BitWriter(), blocks = [];
  stored.forEach((s, i) => {
    if (i % LEX_BLOCK === 0) blocks.push(body.len);
    else writeSym(body, preT, pre[i]);
    for (const c of s.slice(pre[i])) writeSym(body, chrT, cId.get(c));
    writeSym(body, chrT, cId.get(""));
    if (fold) body.write(rows[i].shape, 2);
    const g = first[i], stride = 2 ** wl;
    body.write(Math.floor(g / stride), pw);
    body.write(g % stride, wl);
  });
  const h = head.finish(), b = body.finish();
  const out = new Uint8Array(4 + h.length + blocks.length * 3 + b.length);
  out.set([h.length >>> 16 & 255, h.length >>> 8 & 255, h.length & 255, 0], 0);
  out.set(h, 4);
  blocks.forEach((x, i) => out.set([x >>> 16 & 255, x >>> 8 & 255, x & 255], 4 + h.length + i * 3));
  out.set(b, 4 + h.length + blocks.length * 3);
  return out;
}

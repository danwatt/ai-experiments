// Byte-level encoder for the linked text of US 5,153,831.
//
// The patent fixes the structure (lexicon-file, text-file, four linking
// signals, link distances "in terms of bytes rather than in terms of words")
// and leaves "encoding techniques for words and numbers" to the microfiche
// listing. Those choices are ours and are kept simple and 1990-plausible:
//
// * Every entry is a byte-aligned prefix code. The 256 values of an entry's
//   first byte are split between classes (direct word, forward link, last-
//   occurrence row, shortcut row) and, within a class, between 1-, 2-, 3- and
//   4-byte forms. The split is chosen per book to minimise size.
// * A forward link stores the byte distance to the next entry for the same
//   word. Because entry lengths depend on those distances, the layout is
//   relaxed until it stops growing, as an assembler does with branches.
// * The lexicon is sorted and front-coded in blocks of 16.
// * A verse index gives each chapter's byte offset and each verse's length.
//   With opt.markers the text carries its own boundaries instead: a chapter
//   mark (its own code class, holding the byte distance to the next chapter
//   mark) and a verse mark (a direct term, so it can join the punctuation
//   before it in a phrase). A book table gives each book's first chapter mark.
import { tokenize } from "./corpus.js";

export const MODE = { inline: 0, split: 1, all: 2 };
export const CLS = { direct: 0, fwd: 1, end: 2, short: 3, mark: 4 };
export const FLIP = "\u0001flip"; // next token's spacing differs from the default rule
export const JOIN = "\u0002"; // between the parts of a direct phrase ("of" JOIN "the")
export const HOLD = "\u0001hold"; // FIG. 4 place holder in the master-subfile
export const VMARK = "\u0003"; // verse mark: a new verse starts after the entry holding it
export const CMARK = "\u0004chapter"; // chapter mark (book starts are chapter marks too)
const TIER = [1, 256, 65536, 16777216];

// ---------------------------------------------------------------- allocation

/** Cumulative histogram: cum[x] = count of values < x. */
function hist(values) {
  let max = 0;
  for (const v of values) if (v > max) max = v;
  const cum = new Uint32Array(max + 2);
  for (const v of values) cum[v + 1]++;
  for (let i = 1; i < cum.length; i++) cum[i] += cum[i - 1];
  return { cum, n: values.length, max };
}

/** best[b] = cheapest {cost, n} using at most b first-byte values. */
function classTable(h, B, need = 0) {
  const best = Array.from({ length: B + 1 }, () => ({ cost: Infinity, n: null }));
  if (h.n === 0) {
    for (const x of best) { x.cost = 0; x.n = [0, 0, 0, 0]; }
    return best;
  }
  const top = Math.max(h.max + 1, need);
  const less = (x) => (x >= h.cum.length ? h.n : h.cum[x]);
  for (let n1 = 0; n1 <= B; n1++) {
    const C1 = n1;
    for (let n2 = 0; n1 + n2 <= B; n2++) {
      const C2 = C1 + n2 * 256;
      for (let n3 = 0; n1 + n2 + n3 <= B && n3 <= 64; n3++) {
        const C3 = C2 + n3 * 65536;
        for (let n4 = 0; n4 <= 1 && n1 + n2 + n3 + n4 <= B; n4++) {
          const C4 = C3 + n4 * TIER[3];
          if (C4 < top) continue;
          const b = n1 + n2 + n3 + n4;
          const cost = h.n + (h.n - less(C1)) + (h.n - less(C2)) + (h.n - less(C3));
          if (cost < best[b].cost) best[b] = { cost, n: [n1, n2, n3, n4] };
          break;
        }
        if (C3 >= top) break; // more tier-3 values buy nothing
      }
      if (C2 >= top) break;
    }
    if (C1 >= top) break;
  }
  for (let b = 1; b <= B; b++) if (best[b - 1].cost <= best[b].cost) best[b] = best[b - 1];
  return best;
}

/** Split 256 first-byte values between classes. hs: {cls: {h, need}} */
export function allocate(hs) {
  const keys = Object.keys(hs).map(Number);
  const tables = keys.map((k) => classTable(hs[k].h, 256, hs[k].need));
  // DP over classes
  let acc = Array.from({ length: 257 }, (_, b) => ({ cost: 0, pick: [] }));
  tables.forEach((t) => {
    const next = Array.from({ length: 257 }, () => ({ cost: Infinity, pick: null }));
    for (let b = 0; b <= 256; b++)
      for (let x = 0; x <= b; x++) {
        const c = acc[b - x].cost + t[x].cost;
        if (c < next[b].cost) next[b] = { cost: c, pick: [...acc[b - x].pick, t[x].n] };
      }
    acc = next;
  });
  const res = acc[256];
  if (!Number.isFinite(res.cost)) throw new Error("no allocation fits in 256 first-byte values");
  const alloc = [];
  let start = 0;
  keys.forEach((k, i) => {
    const n = res.pick[i];
    alloc[k] = codeClass(start, n);
    start += n.reduce((a, b) => a + b, 0);
  });
  return alloc;
}

/** A class's byte range and tier capacities. */
export function codeClass(start, n) {
  const cap = [];
  let c = 0;
  for (let t = 0; t < 4; t++) { c += n[t] * TIER[t]; cap.push(c); }
  return { start, n, cap };
}

export function codeLen(k, v) {
  for (let t = 0; t < 4; t++) if (v < k.cap[t]) return t + 1;
  return Infinity;
}

function writeCode(out, pos, k, v) {
  let first = k.start, base = 0;
  for (let t = 0; t < 4; t++) {
    if (v < k.cap[t]) {
      const r = v - base;
      const unit = TIER[t];
      out[pos++] = first + Math.floor(r / unit);
      for (let s = t - 1; s >= 0; s--) out[pos++] = Math.floor(r / TIER[s]) % 256;
      return pos;
    }
    first += k.n[t];
    base = k.cap[t];
  }
  throw new Error(`value ${v} does not fit class at ${k.start}`);
}

// ---------------------------------------------------------------- entries

/**
 * Turn the corpus into entry arrays.
 * opt.mode: 'inline' (FIG. 3), 'split' (FIG. 4) or 'all' (FIG. 2)
 * opt.stop: Set of lower-case non-search words
 * opt.shortcutEvery: type 4 row signal on every n-th occurrence (0 = none)
 */
export function entries(corpus, opt) {
  const mode = opt.mode ?? "inline";
  const split = mode === "split";
  const marks = !!opt.markers;
  if (marks && mode !== "inline") throw new Error("boundary marks need inline mode");
  const isSearch = (t) => t !== VMARK && (mode === "all" || (/^[A-Za-z]/.test(t) && !opt.stop.has(t.toLowerCase())));
  // opt.phrases: runs of direct terms coded as one direct term (longest match first)
  const byFirst = new Map();
  for (const parts of opt.phrases ?? []) {
    if (!byFirst.has(parts[0])) byFirst.set(parts[0], []);
    byFirst.get(parts[0]).push(parts);
  }
  for (const l of byFirst.values()) l.sort((a, b) => b.length - a.length);
  // One token list for the whole text. A verse boundary is a bare {verse}
  // record or, with opt.markers, a chapter or verse mark token.
  const items = [];
  corpus.verses.forEach((v, vi) => {
    const pv = corpus.verses[vi - 1];
    const chapter = !pv || pv.book !== v.book || pv.chapter !== v.chapter;
    items.push(marks ? { t: chapter ? CMARK : VMARK, flip: false } : {});
    for (const tk of tokenize(v.text)) items.push(tk);
  });
  const master = [];          // direct terms (and HOLD, CMARK) in reading order
  const chain = [];           // per chain-file entry: term
  const verseMaster = [];     // entry index where each verse starts
  const verseChain = [];
  let flips = 0;
  const startVerse = () => { verseMaster.push(master.length); verseChain.push(chain.length); };
  for (let i = 0; i < items.length; i++) {
    const { t, flip } = items[i];
    if (t === undefined) { startVerse(); continue; }
    if (t === CMARK) { startVerse(); master.push(CMARK); continue; }
    if (flip) { master.push(FLIP); flips++; }
    if (isSearch(t)) {
      if (split) master.push(HOLD);
      else master.push(null); // slot filled by a link
      chain.push(t);
      continue;
    }
    let term = t, last = t;
    for (const parts of byFirst.get(t) ?? []) {
      let j = 1;
      while (j < parts.length && items[i + j]?.t === parts[j] && !items[i + j].flip && !isSearch(parts[j])) j++;
      if (j === parts.length) { term = parts.join(JOIN); last = parts[j - 1]; i += j - 1; break; }
    }
    master.push(term);
    if (last === VMARK) startVerse(); // a verse mark ends its entry and the verse before it
  }
  return { mode, split, marks, master, chain, verseMaster, verseChain, flips };
}

// ---------------------------------------------------------------- encode

/**
 * Encode. Returns { bytes, sections: {name: size}, stats }.
 */
export function encode(corpus, opt = {}) {
  const E = entries(corpus, opt);
  const every = opt.shortcutEvery ?? 0;

  // Direct table, most frequent first so the commonest get 1-byte codes.
  const dCount = new Map();
  for (const t of E.master) if (t !== null && t !== CMARK) dCount.set(t, (dCount.get(t) ?? 0) + 1);
  const direct = [...dCount.keys()].sort((a, b) => dCount.get(b) - dCount.get(a) || (a < b ? -1 : 1));
  const dCode = new Map(direct.map((t, i) => [t, i]));

  // Lexicon rows, sorted, and each word's chain positions.
  const at = new Map();
  E.chain.forEach((t, i) => { if (!at.has(t)) at.set(t, []); at.get(t).push(i); });
  // Rows are sorted so search mode can binary-search the lexicon. The
  // no-link baseline (opt.noLinks) numbers rows by frequency instead, as a
  // word-coded text would.
  const words = opt.noLinks
    ? [...at.keys()].sort((a, b) => at.get(b).length - at.get(a).length || (a < b ? -1 : 1))
    : [...at.keys()].sort();
  const row = new Map(words.map((w, r) => [w, r]));

  // Chain-file entries: kind (CLS), row, target chain index.
  const C = E.chain.length;
  const kind = new Uint8Array(C), crow = new Int32Array(C), tgt = new Int32Array(C).fill(-1);
  for (const [w, ps] of at) {
    const r = row.get(w);
    ps.forEach((p, k) => {
      crow[p] = r;
      if (k === ps.length - 1 || opt.noLinks) kind[p] = CLS.end;
      else {
        kind[p] = every && (k + 1) % every === 0 ? CLS.short : CLS.fwd;
        tgt[p] = ps[k + 1];
      }
    });
  }

  // In inline/all mode the chain entries sit in the master sequence; map
  // chain index -> master index.
  const pos = new Int32Array(C);
  if (!E.split) {
    let c = 0;
    E.master.forEach((t, i) => { if (t === null) pos[c++] = i; });
  }

  const directValues = [];
  for (const t of E.master) if (t !== null && t !== CMARK) directValues.push(dCode.get(t));
  const endValues = [], shortValues = [];
  for (let i = 0; i < C; i++) {
    if (kind[i] === CLS.end) endValues.push(crow[i]);
    else if (kind[i] === CLS.short) shortValues.push(crow[i]);
  }

  // Layout the stream holding the chains. `seq` is that stream's entry list:
  // for split it is the chain alone, else the master with chain slots.
  const N = E.split ? C : E.master.length;
  const chainAt = (i) => (E.split ? i : pos[i]); // chain index -> stream entry index
  const streamKind = new Int8Array(N).fill(-1);   // -1 direct
  const streamChain = new Int32Array(N).fill(-1);
  for (let i = 0; i < C; i++) { streamKind[chainAt(i)] = kind[i]; streamChain[chainAt(i)] = i; }
  // chapter marks: each holds the distance to the next one; the last one points at the end of the text
  const markAt = [];
  if (E.marks) E.master.forEach((t, j) => { if (t === CMARK) markAt.push(j); });
  const markTgt = new Int32Array(N).fill(-1);
  markAt.forEach((j, k) => { streamKind[j] = CLS.mark; markTgt[j] = markAt[k + 1] ?? N; });

  function layout(alloc) {
    const size = new Uint8Array(N);
    const fixed = (j) => {
      const k = streamKind[j];
      if (k < 0) return codeLen(alloc[CLS.direct], dCode.get(E.master[j]));
      if (k === CLS.mark) return codeLen(alloc[CLS.mark], markTgt[j] - j - 1);
      const i = streamChain[j];
      if (k === CLS.end) return codeLen(alloc[CLS.end], crow[i]);
      const head = k === CLS.short ? codeLen(alloc[CLS.short], crow[i]) : 0;
      return head + codeLen(alloc[CLS.fwd], chainAt(tgt[i]) - j - 1); // at least one byte per entry
    };
    for (let j = 0; j < N; j++) {
      const f = fixed(j);
      if (!Number.isFinite(f)) return null;
      size[j] = f;
    }
    const off = new Float64Array(N + 1);
    for (let pass = 0; ; pass++) {
      for (let j = 0; j < N; j++) off[j + 1] = off[j] + size[j];
      let changed = false;
      for (let j = 0; j < N; j++) {
        const k = streamKind[j];
        let need;
        if (k === CLS.mark) need = codeLen(alloc[CLS.mark], off[markTgt[j]] - off[j] - 1);
        else if (k === CLS.fwd || k === CLS.short) {
          const i = streamChain[j];
          const d = off[chainAt(tgt[i])] - off[j];
          const head = k === CLS.short ? codeLen(alloc[CLS.short], crow[i]) : 0;
          need = head + codeLen(alloc[CLS.fwd], d - 1);
        } else continue;
        if (!Number.isFinite(need)) return null;
        if (need > size[j]) { size[j] = need; changed = true; }
      }
      if (!changed) return { size, off, passes: pass + 1 };
      if (pass > 2000) throw new Error("layout did not converge"); // sizes only grow, so it always ends
    }
  }

  function fwdValues(off) {
    const vals = [];
    for (let j = 0; j < N; j++) {
      const k = streamKind[j];
      if (k === CLS.fwd || k === CLS.short) vals.push(off[chainAt(tgt[streamChain[j]])] - off[j] - 1);
    }
    return vals;
  }
  const markValues = (off) => markAt.map((j) => off[markTgt[j]] - off[j] - 1);

  // Classes that share the chain stream's first byte.
  let headroom = 1.3;
  const histFor = (fv, mv) => {
    let mx = 0;
    for (const v of fv) if (v > mx) mx = v;
    const hs = {
      // headroom: distances grow when codes get longer
      [CLS.fwd]: { h: hist(fv), need: Math.ceil(mx * headroom) + 256 },
      [CLS.end]: { h: hist(endValues) },
      [CLS.short]: { h: hist(shortValues) },
    };
    if (!E.split) hs[CLS.direct] = { h: hist(directValues) };
    if (markAt.length) hs[CLS.mark] = { h: hist(mv), need: Math.ceil(Math.max(...mv) * headroom) + 256 };
    return hs;
  };

  // Initial guess: distances in entries times 1.5 bytes.
  let guess = [];
  for (let i = 0; i < C; i++) if (tgt[i] >= 0) guess.push(Math.round((chainAt(tgt[i]) - chainAt(i)) * 1.5));
  let mguess = markAt.map((j) => Math.round((markTgt[j] - j) * 1.5));
  let best = null;
  for (let iter = 0; iter < 8; iter++) {
    const alloc = allocate(histFor(guess, mguess));
    if (E.split) alloc[CLS.direct] = allocate({ [CLS.direct]: { h: hist(directValues) } })[CLS.direct];
    const L = layout(alloc);
    if (!L) { headroom *= 1.5; continue; } // a distance outgrew its class; give it more room
    const total = L.off[N];
    if (!best || total < best.total) best = { alloc, L, total, iter };
    else break;
    guess = fwdValues(L.off);
    mguess = markValues(L.off);
  }
  const { alloc, L } = best;

  // ---- write the chain stream
  const chainBytes = new Uint8Array(L.off[N]);
  for (let j = 0, p = 0; j < N; j++) {
    const k = streamKind[j];
    const start = p;
    if (k < 0) p = writeCode(chainBytes, p, alloc[CLS.direct], dCode.get(E.master[j]));
    else if (k === CLS.mark) p = writeCode(chainBytes, p, alloc[CLS.mark], L.off[markTgt[j]] - L.off[j] - 1);
    else {
      const i = streamChain[j];
      if (k === CLS.end) p = writeCode(chainBytes, p, alloc[CLS.end], crow[i]);
      else {
        if (k === CLS.short) p = writeCode(chainBytes, p, alloc[CLS.short], crow[i]);
        p = writeCode(chainBytes, p, alloc[CLS.fwd], L.off[chainAt(tgt[i])] - L.off[j] - 1);
      }
    }
    if (p - start !== L.size[j]) throw new Error(`entry ${j} wrote ${p - start} bytes, laid out ${L.size[j]}`);
  }

  // ---- master stream (split only)
  let masterBytes = null, masterOff = null;
  if (E.split) {
    masterOff = new Float64Array(E.master.length + 1);
    E.master.forEach((t, j) => (masterOff[j + 1] = masterOff[j] + codeLen(alloc[CLS.direct], dCode.get(t))));
    masterBytes = new Uint8Array(masterOff[E.master.length]);
    E.master.forEach((t, j) => writeCode(masterBytes, masterOff[j], alloc[CLS.direct], dCode.get(t)));
  }

  // ---- lexicon: sorted, front-coded, blocks of 16, first-occurrence byte offsets
  // (the no-link baseline has no chains to start, so its lexicon carries no pointers)
  const firstOff = opt.noLinks ? null : words.map((w) => L.off[chainAt(at.get(w)[0])]);
  const lex = encodeLexicon(words, firstOff);

  // ---- books and verse index
  const textOff = E.split ? masterOff : L.off;
  const verseStart = E.verseMaster.map((j) => textOff[j]);
  verseStart.push(textOff[E.master.length]);
  const chainStart = E.verseChain.map((i) => (E.split ? L.off[i] : 0));
  // with marks there is no verse index, only each book's first chapter mark
  let first = 0;
  const bookStart = corpus.books.map((b) => { const o = verseStart[first]; first += b.chapters.reduce((x, y) => x + y, 0); return o; });
  const idx = E.marks ? null : encodeIndex(corpus, verseStart, E.split ? chainStart : null);
  const books = encodeBooks(corpus, E.marks ? bookStart : null);

  // ---- header pieces
  const codes = encodeCodes(alloc, E.split);
  const dir = encodeDirect(direct);

  const sections = [
    [1, "codes", codes], [2, "direct", dir], [3, "lexicon", lex], [4, "books", books], [5, "index", idx],
    [6, E.split ? "master" : "text", E.split ? masterBytes : chainBytes],
  ].filter((x) => x[2]);
  if (E.split) sections.push([7, "search", chainBytes]);
  const headLen = 8 + sections.length * 9;
  let total = headLen;
  for (const s of sections) total += s[2].length;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  out.set([76, 84, 88, 84], 0); // "LTXT"
  out[4] = 1;
  out[5] = MODE[E.mode];
  out[6] = sections.length;
  out[7] = E.marks ? 1 : 0; // flags: 1 = boundary marks, no verse index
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
  // Reading occurrence k walks to the next row signal: the last occurrence
  // (type 1) or the next shortcut (type 4).
  let hopsRead = 0, linked = 0, maxHops = 0;
  for (const [, ps] of at) {
    const last = ps.length - 1;
    for (let k = 0; k <= last; k++) {
      const sc = every ? k + ((every - ((k + 1) % every)) % every) : Infinity;
      const h = Math.min(last, sc) - k;
      hopsRead += h; linked++; if (h > maxHops) maxHops = h;
    }
  }
  const sizes = { header: headLen };
  for (const [, name, data] of sections) sizes[name] = data.length;
  return {
    bytes: out,
    sizes,
    stats: {
      mode: E.mode, shortcutEvery: every,
      tokens: E.master.filter((t) => t !== FLIP).length,
      linkedEntries: C, directEntries: E.master.filter((t) => t !== null && t !== HOLD && t !== CMARK).length,
      ...(E.marks ? markStats(E, L, markAt, dCode, alloc) : {}),
      flips: E.flips, lexiconWords: words.length, directTerms: direct.length,
      shortcuts: shortValues.length, layoutPasses: L.passes, allocIterations: best.iter + 1,
      avgHops: hopsRead / linked, maxHops,
      alloc: alloc.map((k) => k && k.n),
    },
  };
}

/** What the boundary marks cost in the text. */
function markStats(E, L, markAt, dCode, alloc) {
  let markBytes = 0, alone = 0, aloneBytes = 0, inPhrase = 0;
  for (const j of markAt) markBytes += L.size[j];
  E.master.forEach((t, j) => {
    if (t === VMARK) { alone++; aloneBytes += L.size[j]; }
    else if (t && t.includes(JOIN) && t.endsWith(VMARK)) inPhrase++;
  });
  return { chapterMarks: markAt.length, chapterMarkBytes: markBytes, verseMarks: alone + inPhrase, verseMarksAlone: alone, verseMarksAloneBytes: aloneBytes, verseMarksInPhrase: inPhrase, markCode: alloc[CLS.mark].n };
}

// ---------------------------------------------------------------- sections

function leb(out, v) {
  do { let b = v % 128; v = Math.floor(v / 128); if (v) b |= 128; out.push(b); } while (v);
}

export const LEX_BLOCK = 16;

function encodeLexicon(words, first) {
  const enc = new TextEncoder();
  const body = [];
  const blocks = [];
  let prev = "";
  words.forEach((w, r) => {
    if (r % LEX_BLOCK === 0) { blocks.push(body.length); prev = ""; }
    let k = 0;
    while (k < 15 && k < prev.length && k < w.length && prev[k] === w[k]) k++;
    const suf = enc.encode(w.slice(k));
    body.push((k << 4) | Math.min(suf.length, 15));
    if (suf.length >= 15) body.push(suf.length - 15);
    body.push(...suf);
    if (first) leb(body, first[r]);
    prev = w;
  });
  const head = [];
  const n = words.length;
  head.push(n >>> 16 & 255, n >>> 8 & 255, n & 255);
  for (const b of blocks) head.push(b >>> 16 & 255, b >>> 8 & 255, b & 255);
  return Uint8Array.from([...head, ...body]);
}

function encodeBooks(corpus, start) {
  // without marks: code, chapter count, verses per chapter
  // with marks: code, chapter count, u32 byte offset of the book's first chapter mark
  const out = [corpus.books.length];
  corpus.books.forEach((b, i) => {
    out.push(...[...b.code].map((c) => c.charCodeAt(0)), b.chapters.length);
    if (start) out.push(start[i] >>> 24 & 255, start[i] >>> 16 & 255, start[i] >>> 8 & 255, start[i] & 255);
    else out.push(...b.chapters);
  });
  return Uint8Array.from(out);
}

function encodeIndex(corpus, verseStart, chainStart) {
  // per chapter: u32 text/master offset (+ u32 search offset); per verse: LEB128 byte length
  const out = [];
  const u32 = (v) => out.push(v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255);
  let vi = 0;
  const lens = [];
  for (const b of corpus.books)
    for (const n of b.chapters) {
      u32(verseStart[vi]);
      if (chainStart) u32(chainStart[vi]);
      for (let k = 0; k < n; k++, vi++) leb(lens, verseStart[vi + 1] - verseStart[vi]);
    }
  return Uint8Array.from([...out, ...lens]);
}

function encodeCodes(alloc, split) {
  // per class: stream (0 = text/master, 1 = search), start byte, four tier counts
  const out = [];
  for (let k = 0; k < (alloc[CLS.mark] ? 5 : 4); k++) {
    const c = alloc[k] ?? codeClass(0, [0, 0, 0, 0]);
    out.push(split && k !== CLS.direct ? 1 : 0, c.start, ...c.n);
  }
  return Uint8Array.from(out);
}

function encodeDirect(direct) {
  const enc = new TextEncoder();
  const out = [direct.length >>> 8, direct.length & 255];
  for (const t of direct) {
    const b = t === FLIP ? [1] : t === HOLD ? [2] : enc.encode(t);
    out.push(b.length, ...b);
  }
  return Uint8Array.from(out);
}

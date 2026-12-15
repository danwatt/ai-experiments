// Decoder for the files encode.js writes. Runs in the browser and in Node.
// Read mode resolves each linked entry by walking its chain to a row signal;
// search mode starts at the lexicon's first-occurrence pointer and walks the
// same chain forward.
//
// A file written with boundary marks has no verse index. A reference is found
// the way a 1990 reader would: the book table gives the book's first chapter
// mark, each chapter mark holds the distance to the next, and within a chapter
// the reader steps entry by entry, counting verse marks.
import { CLOSERS, defaultSpace } from "./corpus.js";

const CLS = { direct: 0, fwd: 1, end: 2, short: 3, mark: 4 };
const FLIP = "\u0001flip", HOLD = "\u0001hold", JOIN = "\u0002";
export const VMARK = "\u0003";
const TIER = [1, 256, 65536, 16777216];
export const LEX_BLOCK = 16;

export class LinkedText {
  constructor(buf) {
    const u8 = (this.u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf));
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (String.fromCharCode(...u8.subarray(0, 4)) !== "LTXT") throw new Error("not a linked text");
    this.mode = ["inline", "split", "all"][u8[5]];
    this.split = this.mode === "split";
    this.markers = (u8[7] & 1) === 1;
    const sec = {};
    for (let i = 0; i < u8[6]; i++) {
      const h = 8 + i * 9;
      const off = dv.getUint32(h + 1), len = dv.getUint32(h + 5);
      sec[u8[h]] = u8.subarray(off, off + len);
    }
    this.sizes = { header: 8 + u8[6] * 9 };
    const names = { 1: "codes", 2: "direct", 3: "lexicon", 4: "books", 5: "index", 6: this.split ? "master" : "text", 7: "search" };
    for (const k in sec) this.sizes[names[k]] = sec[k].length;

    this.#codes(sec[1]);
    this.#direct(sec[2]);
    this.#lexicon(sec[3]);
    this.#books(sec[4]);
    this.text = sec[6];
    this.chain = this.split ? sec[7] : sec[6];
    if (sec[5]) this.#index(sec[5]);
  }

  #codes(b) {
    // first-byte lookup per stream: [cls, tier, base value, first byte of tier]
    this.tables = [new Array(256).fill(null), new Array(256).fill(null)];
    for (let k = 0; k < b.length / 6; k++) {
      const p = k * 6, stream = b[p];
      let first = b[p + 1], base = 0;
      for (let t = 0; t < 4; t++) {
        const n = b[p + 2 + t];
        for (let i = 0; i < n; i++) this.tables[stream][first + i] = [k, t, base, first];
        first += n;
        base += n * TIER[t];
      }
    }
  }

  #direct(b) {
    const dec = new TextDecoder();
    const n = (b[0] << 8) | b[1];
    this.directTerms = [];
    for (let i = 0, p = 2; i < n; i++) {
      const len = b[p];
      const s = b.subarray(p + 1, p + 1 + len);
      this.directTerms.push(len === 1 && s[0] === 1 ? FLIP : len === 1 && s[0] === 2 ? HOLD : dec.decode(s));
      p += 1 + len;
    }
    this.endsVerse = this.directTerms.map((t) => t.endsWith(VMARK)); // a verse mark is always last in its entry
  }

  #lexicon(b) {
    const dec = new TextDecoder();
    const n = (b[0] << 16) | (b[1] << 8) | b[2];
    const blocks = Math.ceil(n / LEX_BLOCK);
    let p = 3 + blocks * 3;
    this.words = new Array(n);
    this.first = new Float64Array(n);
    let prev = "";
    for (let r = 0; r < n; r++) {
      if (r % LEX_BLOCK === 0) prev = "";
      const h = b[p++];
      let k = h >> 4, len = h & 15;
      if (len === 15) len += b[p++];
      const w = prev.slice(0, k) + dec.decode(b.subarray(p, p + len));
      p += len;
      let v = 0, mul = 1, c;
      do { c = b[p++]; v += (c & 127) * mul; mul *= 128; } while (c & 128);
      this.words[r] = w;
      this.first[r] = v;
      prev = w;
    }
  }

  #books(b) {
    this.books = [];
    let p = 1;
    for (let i = 0; i < b[0]; i++) {
      const code = String.fromCharCode(b[p], b[p + 1], b[p + 2]);
      const nc = b[p + 3];
      p += 4;
      if (this.markers) {
        this.books.push({ code, nChapters: nc, start: ((b[p] << 24) >>> 0) + (b[p + 1] << 16) + (b[p + 2] << 8) + b[p + 3] });
        p += 4;
      } else {
        this.books.push({ code, nChapters: nc, chapters: [...b.subarray(p, p + nc)] });
        p += nc;
      }
    }
  }

  #index(b) {
    const verses = this.books.reduce((a, bk) => a + bk.chapters.reduce((x, y) => x + y, 0), 0);
    const chapters = this.books.reduce((a, bk) => a + bk.chapters.length, 0);
    const per = this.split ? 8 : 4;
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    this._verseStart = new Float64Array(verses + 1);
    this._chainStart = this.split ? new Float64Array(verses + 1) : this._verseStart;
    this._refs = [];
    let lp = chapters * per, vi = 0, ci = 0;
    this.books.forEach((bk, bi) =>
      bk.chapters.forEach((nv, c) => {
        let off = dv.getUint32(ci * per);
        let soff = this.split ? dv.getUint32(ci * per + 4) : 0;
        ci++;
        for (let v = 0; v < nv; v++, vi++) {
          let len = 0, mul = 1, x;
          do { x = b[lp++]; len += (x & 127) * mul; mul *= 128; } while (x & 128);
          this._verseStart[vi] = off;
          this._refs.push([bi, c + 1, v + 1]);
          if (this.split) {
            this._chainStart[vi] = soff;
            // advance the search pointer by the number of place holders in this verse
            for (let p = off; p < off + len; ) {
              const e = this.entry(this.text, p, 0);
              if (this.directTerms[e.v] === HOLD) soff += this.entry(this.chain, soff, 1).len;
              p += e.len;
            }
          }
          off += len;
        }
      })
    );
    this._verseStart[vi] = this.text.length;
    if (this.split) this._chainStart[vi] = this.chain.length;
    this._verseCount = vi;
  }

  // A whole-text verse table, for tools and tests. A file with marks has none:
  // it is built here by stepping through the text once.
  #all() {
    if (this._refs) return;
    const vs = [], refs = [];
    this.books.forEach((bk, bi) => {
      let p = bk.start;
      for (let c = 1; c <= bk.nChapters; c++) {
        const next = this.entry(this.text, p, 0).next;
        for (let q = p, v = 1; ; v++) {
          vs.push(q); refs.push([bi, c, v]);
          const s = this.skipVerse(q);
          if (s.boundary !== "verse") break;
          q = s.next;
        }
        p = next;
      }
    });
    vs.push(this.text.length);
    this._verseStart = this._chainStart = Float64Array.from(vs);
    this._refs = refs;
    this._verseCount = refs.length;
  }
  get verseStart() { this.#all(); return this._verseStart; }
  get chainStart() { this.#all(); return this._chainStart; }
  get refs() { this.#all(); return this._refs; }
  get verseCount() { this.#all(); return this._verseCount; }

  /** Parse the entry at byte p of a stream: {cls, v, len, row, next}. */
  entry(s, p, stream = this.split ? 1 : 0) {
    const t0 = this.tables[stream][s[p]];
    if (!t0) throw new Error(`bad code byte ${s[p]} at ${p}`);
    const one = (q, t) => {
      const [k, tier, base, first] = t;
      let r = s[q] - first;
      for (let i = 0; i < tier; i++) r = r * 256 + s[q + 1 + i];
      return { k, v: base + r, len: tier + 1 };
    };
    const a = one(p, t0);
    if (a.k === CLS.direct) return { cls: "direct", v: a.v, len: a.len };
    if (a.k === CLS.end) return { cls: "end", row: a.v, len: a.len };
    if (a.k === CLS.fwd) return { cls: "fwd", next: p + a.v + 1, len: a.len };
    if (a.k === CLS.mark) return { cls: "mark", next: p + a.v + 1, len: a.len };
    const b = one(p + a.len, this.tables[stream][s[p + a.len]]);
    return { cls: "short", row: a.v, next: p + b.v + 1, len: a.len + b.len };
  }

  /** Follow a chain from byte p of the chain stream to its row signal. */
  resolve(p) {
    const path = [p];
    for (;;) {
      const e = this.entry(this.chain, p);
      if (e.row !== undefined) return { row: e.row, word: this.words[e.row], hops: path.length - 1, path };
      p = e.next;
      path.push(p);
    }
  }

  /** Read one verse: tokens with how each was found. */
  readVerse(vi) {
    if (this.markers) return this.readAt(this.verseStart[vi]);
    const toks = [];
    let flip = false, sp = this.chainStart[vi];
    for (let p = this.verseStart[vi]; p < this.verseStart[vi + 1]; ) {
      const e = this.entry(this.text, p, 0);
      let tok;
      if (e.cls === "direct") {
        const t = this.directTerms[e.v];
        if (t === FLIP) { flip = true; p += e.len; continue; }
        if (t === HOLD) {
          const r = this.resolve(sp);
          tok = { t: r.word, at: sp, hops: r.hops, linked: true };
          sp += this.entry(this.chain, sp, 1).len;
        } else tok = { t, linked: false };
      } else {
        const r = this.resolve(p);
        tok = { t: r.word, at: p, hops: r.hops, linked: true };
      }
      tok.flip = flip;
      flip = false;
      if (!tok.linked && tok.t.includes(JOIN)) {
        // a direct phrase: one code, several tokens
        tok.t.split(JOIN).forEach((t, j) => toks.push({ t, linked: false, flip: j ? false : tok.flip, phrase: true }));
      } else toks.push(tok);
      p += e.len;
    }
    return { tokens: toks, text: spell(toks) };
  }

  // ------------------------------------------------------------ boundary marks

  /**
   * Read the verse that starts at byte p (a chapter mark, or the entry after a
   * verse mark). Returns its tokens, where the next verse starts, and whether
   * that next verse opens a chapter ("chapter"), not ("verse"), or there is
   * none ("end").
   */
  readAt(p) {
    const toks = [], start = p;
    let flip = false, boundary = "end";
    while (p < this.text.length) {
      const e = this.entry(this.text, p, 0);
      if (e.cls === "mark") {
        if (p === start) { p += e.len; continue; }
        boundary = "chapter";
        break;
      }
      p += e.len;
      if (e.cls !== "direct") {
        const r = this.resolve(p - e.len);
        toks.push({ t: r.word, at: p - e.len, hops: r.hops, linked: true, flip });
        flip = false;
        continue;
      }
      const t = this.directTerms[e.v];
      if (t === FLIP) { flip = true; continue; }
      const parts = t.split(JOIN);
      parts.forEach((x, j) => { if (x !== VMARK) toks.push({ t: x, linked: false, flip: j ? false : flip, phrase: parts.length > 1 }); });
      flip = false;
      if (this.endsVerse[e.v]) { boundary = "verse"; break; }
    }
    return { tokens: toks, text: spell(toks), next: p, boundary };
  }

  /** Step over the verse at byte p without reading its words: {next, boundary}. */
  skipVerse(p) {
    const start = p;
    while (p < this.text.length) {
      const e = this.entry(this.text, p, 0);
      if (e.cls === "mark" && p !== start) return { next: p, boundary: "chapter" };
      p += e.len;
      if (e.cls === "direct" && this.endsVerse[e.v]) return { next: p, boundary: "verse" };
    }
    return { next: p, boundary: "end" };
  }

  /** Book holding byte p (binary search of the book table). */
  bookOf(p) {
    let lo = 0, hi = this.books.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.books[mid].start <= p) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  /**
   * Find book b, chapter c, verse v: the book table, then c-1 chapter links,
   * then v-1 verse marks. Returns {p, hops, stepped} or null if there is no
   * such verse.
   */
  locate(b, c, v) {
    const bk = this.books[b];
    if (!bk || c < 1 || c > bk.nChapters || v < 1) return null;
    let p = bk.start, hops = 0;
    for (let i = 1; i < c; i++) { p = this.entry(this.text, p, 0).next; hops++; }
    const chapter = p;
    for (let i = 1; i < v; i++) {
      const s = this.skipVerse(p);
      if (s.boundary !== "verse") return null;
      p = s.next;
    }
    return { p, hops, stepped: p - chapter };
  }

  /** Number of verses in book b, chapter c (steps through the chapter). */
  versesIn(b, c) {
    const loc = this.locate(b, c, 1);
    if (!loc) return 0;
    let n = 1;
    for (let p = loc.p; ; n++) {
      const s = this.skipVerse(p);
      if (s.boundary !== "verse") return n;
      p = s.next;
    }
  }

  /**
   * References for byte offsets given in text order (as a chain yields them):
   * [{b, c, v, start}] plus the chapter links followed and bytes stepped.
   */
  refsAt(ps) {
    const refs = [];
    let hops = 0, stepped = 0;
    let b = -1, c = 0, chap = 0, chapEnd = -1, v = 0, vStart = 0, vNext = 0;
    for (const p of ps) {
      if (p < vStart) throw new Error("refsAt needs offsets in text order");
      const nb = this.bookOf(p);
      if (nb !== b || p >= chapEnd) {
        if (nb !== b) { b = nb; c = 1; chap = this.books[b].start; }
        for (;;) {
          const n = this.entry(this.text, chap, 0).next;
          if (n > p) { chapEnd = n; break; }
          chap = n; c++; hops++;
        }
        v = 1; vStart = chap; vNext = this.skipVerse(chap).next; stepped += vNext - chap;
      }
      while (vNext <= p) { vStart = vNext; vNext = this.skipVerse(vStart).next; v++; stepped += vNext - vStart; }
      refs.push({ b, c, v, start: vStart });
    }
    return { refs, hops, stepped };
  }

  /** Lexicon row of an exact surface form, or -1 (binary search; rows are sorted). */
  row(word) {
    let lo = 0, hi = this.words.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, w = this.words[mid];
      if (w === word) return mid;
      if (w < word) lo = mid + 1; else hi = mid - 1;
    }
    return -1;
  }

  /** Search mode: chain-stream offsets of every occurrence of a lexicon row. */
  occurrences(row) {
    const at = [];
    for (let p = this.first[row]; ; ) {
      at.push(p);
      const e = this.entry(this.chain, p);
      if (e.next === undefined) return at;
      p = e.next;
    }
  }

  /** Verse holding chain-stream offset p. */
  verseOf(p) {
    const a = this.chainStart;
    let lo = 0, hi = this.verseCount - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (a[mid] <= p) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  /**
   * US 5,640,552 level 1 forms: the word, its possessive, capitalised and
   * upper-case forms, kept only if they are in the lexicon.
   */
  level1(word) {
    const w = word.toLowerCase();
    const cap = w[0].toUpperCase() + w.slice(1);
    const forms = [w, `${w}'s`, cap, `${cap}'s`, w.toUpperCase(), `${w.toUpperCase()}'s`, `${w}'`, `${cap}'`];
    return [...new Set(forms)].filter((f) => this.row(f) >= 0);
  }

  ref(vi) {
    const [b, c, v] = this.refs[vi];
    return `${this.books[b].code} ${c}:${v}`;
  }
}

function spell(toks) {
  let s = "", prev = null;
  for (const k of toks) {
    if (defaultSpace(prev, k.t) !== k.flip) s += " ";
    s += k.t;
    prev = k.t;
  }
  return s;
}

export { CLOSERS };

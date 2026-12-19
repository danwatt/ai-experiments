// Reader for the paged bit format (paged.js). Same interface as reader.js
// LinkedText where the page uses it. An entry is named by its id:
// page * 2^w + entry number on the page. Reaching an entry decodes its page
// from the start, as a ROM reader would; decoded pages are cached here.
import { BitReader, readHuff, readSym, readTrunc, bucketBase, bucketExtra, bitsFor, BUCKETS } from "./bits.js";
import { CLOSERS, defaultSpace } from "./corpus.js";
import { KIND, SENTENCE_ENDS, LEX_BLOCK, applyShape } from "./paged.js";

const FLIP = "\u0001flip", JOIN = "\u0002", VMARK = "\u0003";

export class PagedText {
  constructor(buf) {
    const u8 = (this.u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf));
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (String.fromCharCode(...u8.subarray(0, 4)) !== "LTPG") throw new Error("not a paged linked text");
    const sec = {};
    for (let i = 0; i < u8[6]; i++) {
      const h = 8 + i * 9;
      const off = dv.getUint32(h + 1), len = dv.getUint32(h + 5);
      sec[u8[h]] = u8.subarray(off, off + len);
    }
    const names = ["", "params", "direct", "contexts", "tables", "lexicon", "books", "text"];
    this.sizes = { header: 8 + u8[6] * 9 };
    for (const k in sec) this.sizes[names[k]] = sec[k].length;
    const pr = new BitReader(sec[1]);
    const [ver, fold, packed, pageBytes, w, nRows, pages, D, C, nBooks, wl] = [8, 8, 8, 16, 8, 24, 24, 16, 16, 8, 8].map((k) => pr.read(k));
    const joint = ver === 2, NB = joint ? pr.read(8) : 0;
    Object.assign(this, { fold: !!fold, packed: !!packed, pageBytes, pageBits: pageBytes * 8, w, wl, stride: 2 ** w, pages, D, joint: !!joint, NB, markers: true, mode: "paged" });
    this.S = D + 13;
    // joint files: a linked symbol carries its distance bucket; the last symbol is the escape
    this.linkBases = [];
    for (let s = D; s < this.S; s++) if (this.hasLink(s)) this.linkBases.push(s);
    this.Sc = this.joint ? this.S + this.linkBases.length * NB + 1 : this.S;
    this.ESC = this.joint ? this.Sc - 1 : -1;
    this.rowBits = bitsFor(nRows);
    this.text = sec[7];
    this.endId = pages * this.stride;
    this.#direct(sec[2]);
    // context of each symbol as the previous entry: its own table, or the shared one (1)
    this.ctxOf = new Int32Array(this.S).fill(1);
    const cr = new BitReader(sec[3]);
    for (let i = 0; i < C - 2; i++) this.ctxOf[cr.read(16)] = 2 + i;
    const tr = new BitReader(sec[4]);
    this.tables = Array.from({ length: C }, () => readHuff(tr, this.Sc));
    if (!this.joint) this.distTable = readHuff(tr, BUCKETS);
    this.#lexicon(sec[5], nRows);
    this.#books(sec[6], nBooks);
    this.cache = new Map();
    this.decoded = 0;
  }

  #direct(b) {
    const dec = new TextDecoder();
    this.directTerms = [];
    for (let p = 0; p < b.length; ) {
      const len = b[p];
      const s = b.subarray(p + 1, p + 1 + len);
      this.directTerms.push(len === 1 && s[0] === 1 ? FLIP : dec.decode(s));
      p += 1 + len;
    }
    this.endsVerse = this.directTerms.map((t) => t.endsWith(VMARK));
  }

  #lexicon(b, n) {
    this.words = new Array(n);
    this.stored = new Array(n);
    this.shape = new Int8Array(n).fill(3);
    this.first = new Float64Array(n); // page * 2^wl + number among the page's linked entries
    if (!this.packed) {
      const dec = new TextDecoder();
      let p = Math.ceil(n / LEX_BLOCK) * 3, prev = "";
      for (let r = 0; r < n; r++) {
        if (r % LEX_BLOCK === 0) prev = "";
        const h = b[p++];
        let k = h >> 4, len = h & 15;
        if (len === 15) len += b[p++];
        const w = prev.slice(0, k) + dec.decode(b.subarray(p, p + len));
        p += len;
        let v = 0, mul = 1, c;
        do { c = b[p++]; v += (c & 127) * mul; mul *= 128; } while (c & 128);
        this.words[r] = this.stored[r] = w;
        this.first[r] = v;
        prev = w;
      }
      return;
    }
    const hl = (b[0] << 16) | (b[1] << 8) | b[2];
    const hr = new BitReader(b.subarray(4, 4 + hl));
    const dec = new TextDecoder();
    const na = hr.read(16), alphabet = [];
    for (let i = 0; i < na; i++) { const len = hr.read(8); const x = []; for (let k = 0; k < len; k++) x.push(hr.read(8)); alphabet.push(dec.decode(Uint8Array.from(x))); }
    const preT = readHuff(hr, 16), chrT = readHuff(hr, na);
    const blocks = Math.ceil(n / LEX_BLOCK);
    const body = b.subarray(4 + hl + blocks * 3);
    const r = new BitReader(body);
    const pw = bitsFor(this.pages);
    let prev = "";
    for (let i = 0; i < n; i++) {
      const k = i % LEX_BLOCK === 0 ? 0 : readSym(r, preT);
      let s = prev.slice(0, k);
      for (let c; (c = alphabet[readSym(r, chrT)]) !== ""; ) s += c;
      if (this.fold) this.shape[i] = r.read(2);
      const pg = r.read(pw), m = r.read(this.wl);
      this.stored[i] = s;
      this.words[i] = this.shape[i] < 3 ? applyShape(s, this.shape[i]) : s;
      this.first[i] = pg * 2 ** this.wl + m;
      prev = s;
    }
  }

  #books(b, n) {
    this.books = [];
    for (let i = 0, p = 0; i < n; i++, p += 7) {
      this.books.push({ code: String.fromCharCode(b[p], b[p + 1], b[p + 2]), nChapters: b[p + 3], start: (b[p + 4] << 16) | (b[p + 5] << 8) | b[p + 6] });
    }
  }

  // ------------------------------------------------------------ pages

  /** A page's header: linked entries on it (entries first, then linked). */
  linkedOn(p) { const r = new BitReader(this.text, p * this.pageBits + this.w); return r.read(this.w); }

  /** Decode page p: per entry its symbol, row and target (page, number among linked entries). */
  page(p) {
    let pg = this.cache.get(p);
    if (pg) return pg;
    const r = new BitReader(this.text, p * this.pageBits);
    const n = r.read(this.w), nL = r.read(this.w);
    pg = { n, nL, sym: new Int16Array(n), row: new Int32Array(n).fill(-1), tp: new Int32Array(n).fill(-1), tm: new Int32Array(n), addr: [] };
    let prev = -1;
    for (let k = 0; k < n; k++) {
      let s = readSym(r, this.tables[k === 0 ? 0 : this.ctxOf[prev]]), bk = -1;
      if (s === this.ESC) s = readSym(r, this.tables[0]);
      if (this.joint && s >= this.S) { const x = s - this.S; s = this.linkBases[Math.floor(x / this.NB)]; bk = x % this.NB; }
      pg.sym[k] = s;
      const kind = this.kindOf(s);
      const my = pg.addr.length;
      if (kind !== KIND.direct) pg.addr.push(k);
      if (kind === KIND.end || kind === KIND.short) pg.row[k] = r.read(this.rowBits);
      if (kind === KIND.link || kind === KIND.short || kind === KIND.chapter) {
        if (!this.joint) bk = readSym(r, this.distTable);
        const d = bucketBase(bk) + r.read(bucketExtra(bk));
        pg.tp[k] = p + d;
        pg.tm[k] = d === 0 ? my + 1 + readTrunc(r, nL - my - 1) : readTrunc(r, this.linkedOn(p + d));
      }
      prev = s;
    }
    this.decoded++;
    this.cache.set(p, pg);
    return pg;
  }

  hasLink(s) { const k = this.kindOf(s); return k === KIND.link || k === KIND.short || k === KIND.chapter; }

  kindOf(s) { return s < this.D ? KIND.direct : s === this.D ? KIND.chapter : [KIND.link, KIND.end, KIND.short][Math.floor((s - this.D - 1) / 4)]; }

  /** Entry by id: {cls, sym, row, next}. cls as in reader.js: direct, mark, fwd, end, short. */
  entry(id) {
    const pg = this.page(Math.floor(id / this.stride)), k = id % this.stride;
    if (k >= pg.n) throw new Error(`no entry ${k} on page ${Math.floor(id / this.stride)}`);
    const s = pg.sym[k], kind = this.kindOf(s);
    const cls = ["direct", "mark", "fwd", "end", "short"][kind];
    const tp = pg.tp[k], tm = pg.tm[k], self = this;
    return {
      cls, sym: s, variant: s > this.D ? (s - this.D - 1) % 4 : 0, row: pg.row[k] >= 0 ? pg.row[k] : undefined,
      get next() { return tp < 0 ? undefined : self.linkedId(tp, tm); },
    };
  }

  /** Entry id of the m-th linked entry on page p (decodes that page). */
  linkedId(p, m) { return p * this.stride + this.page(p).addr[m]; }

  /** The entry after id, across a page end. */
  after(id) {
    const p = Math.floor(id / this.stride), k = id % this.stride;
    return k + 1 < this.page(p).n ? id + 1 : (p + 1) * this.stride;
  }

  // ------------------------------------------------------------ chains

  resolve(id) {
    const path = [id];
    for (;;) {
      const e = this.entry(id);
      if (e.row !== undefined) return { row: e.row, word: this.words[e.row], hops: path.length - 1, path, via: e.cls };
      id = e.next;
      path.push(id);
    }
  }

  occurrences(row) {
    const at = [];
    const f = this.first[row], s = 2 ** this.wl;
    for (let id = this.linkedId(Math.floor(f / s), f % s); ; ) {
      at.push(id);
      const e = this.entry(id);
      if (e.cls === "end") return at;
      id = e.next;
    }
  }

  /** The spelling of a linked occurrence: the row's usual shape, a capital at a sentence start, or the shape its symbol names. */
  spell(row, variant, ss) {
    const sh = this.shape[row];
    if (sh === 3) return this.words[row];
    const s = variant ? variant - 1 : ss && sh === 0 ? 1 : sh;
    return applyShape(this.stored[row], s);
  }

  // ------------------------------------------------------------ verses

  /** Read the verse starting at entry id. rowOf (optional Map id -> row) skips chain walks. */
  readAt(id, rowOf = null) {
    const toks = [], start = id;
    let flip = false, ss = true, boundary = "end";
    while (id < this.endId) {
      const e = this.entry(id);
      if (e.cls === "mark") {
        if (id === start) { id = this.after(id); continue; }
        boundary = "chapter";
        break;
      }
      const here = id;
      id = this.after(id);
      if (e.cls === "direct") {
        const t = this.directTerms[e.sym];
        if (t === FLIP) { flip = true; continue; }
        const parts = t.split(JOIN);
        parts.forEach((x, j) => {
          if (x === VMARK) { ss = true; return; }
          toks.push({ t: x, linked: false, flip: j ? false : flip, phrase: parts.length > 1 });
          ss = SENTENCE_ENDS.has(x);
        });
        flip = false;
        if (this.endsVerse[e.sym]) { boundary = "verse"; break; }
        continue;
      }
      const r = rowOf ? { row: rowOf.get(here), hops: 0 } : this.resolve(here);
      toks.push({ t: this.spell(r.row, e.variant, ss), at: here, hops: r.hops, linked: true, flip });
      flip = false;
      ss = false;
    }
    let s = "", prev = null;
    for (const k of toks) {
      if (defaultSpace(prev, k.t) !== k.flip) s += " ";
      s += k.t;
      prev = k.t;
    }
    return { tokens: toks, text: s, next: id, boundary };
  }

  skipVerse(id) {
    const start = id;
    while (id < this.endId) {
      const e = this.entry(id);
      if (e.cls === "mark" && id !== start) return { next: id, boundary: "chapter" };
      id = this.after(id);
      if (e.cls === "direct" && this.endsVerse[e.sym]) return { next: id, boundary: "verse" };
    }
    return { next: id, boundary: "end" };
  }

  bookOf(id) {
    let lo = 0, hi = this.books.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.books[mid].start <= id) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  /** Book table, c-1 chapter links, v-1 verse marks. stepped = entries stepped through. */
  locate(b, c, v) {
    const bk = this.books[b];
    if (!bk || c < 1 || c > bk.nChapters || v < 1) return null;
    let id = bk.start, hops = 0, stepped = 0;
    for (let i = 1; i < c; i++) { id = this.entry(id).next; hops++; }
    for (let i = 1; i < v; i++) {
      const s = this.skipVerse(id);
      if (s.boundary !== "verse") return null;
      stepped += this.#span(id, s.next);
      id = s.next;
    }
    return { p: id, hops, stepped };
  }

  #span(a, b) {
    // entries from a up to b
    let n = 0;
    for (let p = Math.floor(a / this.stride); p < Math.floor(b / this.stride); p++) n += this.page(p).n;
    return n - (a % this.stride) + (b % this.stride);
  }

  versesIn(b, c) {
    const loc = this.locate(b, c, 1);
    if (!loc) return 0;
    let n = 1;
    for (let id = loc.p; ; n++) {
      const s = this.skipVerse(id);
      if (s.boundary !== "verse") return n;
      id = s.next;
    }
  }

  refsAt(ids) {
    const refs = [];
    let hops = 0, stepped = 0;
    let b = -1, c = 0, chap = 0, chapEnd = -1, v = 0, vStart = 0, vNext = 0;
    for (const id of ids) {
      if (id < vStart) throw new Error("refsAt needs ids in text order");
      const nb = this.bookOf(id);
      if (nb !== b || id >= chapEnd) {
        if (nb !== b) { b = nb; c = 1; chap = this.books[b].start; }
        const nCh = this.books[b].nChapters;
        for (;;) {
          // the last chapter of a book ends where the next book starts
          const n = c < nCh ? this.entry(chap).next : this.books[b + 1]?.start ?? Infinity;
          if (n > id) { chapEnd = n; break; }
          chap = n; c++; hops++;
        }
        v = 1; vStart = chap; vNext = this.skipVerse(chap).next; stepped += this.#span(chap, vNext);
      }
      while (vNext <= id) { const s = this.skipVerse(vNext); stepped += this.#span(vNext, s.next); vStart = vNext; vNext = s.next; v++; }
      refs.push({ b, c, v, start: vStart });
    }
    return { refs, hops, stepped };
  }

  // ------------------------------------------------------------ lexicon lookups

  /** Rows whose word is `key` in any case. */
  rowsOf(key) {
    const k = key.toLowerCase();
    let lo = 0, hi = this.stored.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (this.stored[mid].toLowerCase() < k) lo = mid + 1; else hi = mid; }
    const out = [];
    for (let r = lo; r < this.stored.length && this.stored[r].toLowerCase() === k; r++) out.push(r);
    return out;
  }

  /** Row for a spelling: its exact row, else (case-folded files) the folded row. */
  row(word) {
    const rs = this.rowsOf(word);
    return rs.find((r) => this.words[r] === word) ?? rs.find((r) => this.shape[r] < 3) ?? -1;
  }

  /** US 5,640,552 level 1: the word and its possessive, in any case. */
  level1(word) {
    const w = word.toLowerCase();
    return [w, `${w}'s`, `${w}'`].flatMap((k) => this.rowsOf(k)).map((r) => this.words[r]);
  }

  // ------------------------------------------------------------ whole-text table (tools and tests)

  #all() {
    if (this._refs) return;
    const vs = [], refs = [];
    this.books.forEach((bk, bi) => {
      let id = bk.start;
      for (let c = 1; c <= bk.nChapters; c++) {
        const next = this.entry(id).next;
        for (let q = id, v = 1; ; v++) {
          vs.push(q); refs.push([bi, c, v]);
          const s = this.skipVerse(q);
          if (s.boundary !== "verse") break;
          q = s.next;
        }
        id = next;
      }
    });
    vs.push(this.endId);
    this._verseStart = Float64Array.from(vs);
    this._refs = refs;
  }
  get verseStart() { this.#all(); return this._verseStart; }
  get refs() { this.#all(); return this._refs; }
  get verseCount() { this.#all(); return this._refs.length; }
  readVerse(vi, rowOf) { return this.readAt(this.verseStart[vi], rowOf); }
  verseOf(id) {
    const a = this.verseStart;
    let lo = 0, hi = this.verseCount - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (a[mid] <= id) lo = mid; else hi = mid - 1; }
    return lo;
  }
  ref(vi) { const [b, c, v] = this.refs[vi]; return `${this.books[b].code} ${c}:${v}`; }
}

export { CLOSERS };

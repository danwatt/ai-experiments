// US 4,597,057 "System for compressed storage of 8-bit ASCII bytes using
// coded strings of 4 bit nibbles" (cited by US 5,153,831).
//
// Text is split into alpha, numeric and punctuation tokens. Every token is a
// string of 4-bit nibbles whose first nibble, the generator, says what follows:
//   0-4   high-frequency global: 1 more nibble (80 entries)
//   5-6   low-frequency global: 2 more nibbles (512 entries)
//   7     number: count, then one nibble per digit
//   8, 9  suffix from group II / group I, then its id
//   10,11 group I suffix on a stem of 4 / 5 letters
//   12    stem with a count;  13, 14  stem of 4 / 5 letters
//   15    prefix, then its id
// Stem letters take 1 nibble, or 15 + 1 nibble, from a table chosen by the
// previous letter. A single space between two words is implied.
//
// The patent does not publish its dictionaries or letter tables; they are
// built from the corpus here. Gaps filled (see README): suffixes are decoded
// innermost first, an affix always carries a stem length (0 allowed), REPEAT
// is escape + count + byte, long stems and odd case use reserved codes, and
// the nibble count is stored so the stream can end mid-byte.

export const PREFIXES = ["com", "con", "co", "de", "ex", "in", "pro", "re", "se", "sh", "sta", "st", "su", "te", "to", "un"];
export const SUFFIX1 = ["al", "ed", "en", "ent", "er", "ers", "es", "ic", "ing", "ly", "ry", "se", "st", "ted", "tion", "ts"];
export const SUFFIX2 = ["age", "ally", "ct", "ght", "ies", "ion", "ity", "ment", "ments", "nce", "ns", "th", "ther", "tions", "ure", "'s"];
const SUFS = [...SUFFIX1.map((s, i) => [s, 9, i]), ...SUFFIX2.map((s, i) => [s, 8, i])].sort((a, b) => b[0].length - a[0].length);
export const ALPHA = "abcdefghijklmnopqrstuvwxyz'-";
const ctxOf = (ch) => (ch == null ? 0 : ALPHA.indexOf(ch) + 1); // 0 = first-letter table
export const HIGH = 75, LOW = 512;
export const CODE = { CAP: 75, ALL: 76, JOIN: 77, REPEAT: 78, BYTES: 79 };

const TOKEN_RE = /([A-Za-z]+(?:['-][A-Za-z]+)*)|([0-9]+(?:[.,][0-9]+)*)|([^A-Za-z0-9]+)/g;
export function tokens(text) {
  const out = [];
  for (const m of text.matchAll(TOKEN_RE)) out.push({ t: m[0], k: m[1] ? "a" : m[2] ? "n" : "p" });
  return out;
}
const isAlphaEntry = (s) => /^[A-Za-z]/.test(s);
// one character per byte of the UTF-8 text, so the coder only ever sees 8-bit values
export const toBytes = (text) => Buffer.from(text, "utf8").toString("latin1");
const fromBytes = (s) => Buffer.from(s, "latin1").toString("utf8");

/** 0 lower, 1 Capitalized, 2 ALL CAPS, 3 anything else */
export function caseOf(t) {
  if (t === t.toLowerCase()) return 0;
  const rest = t.slice(1);
  if (/^[A-Z]/.test(t) && rest === rest.toLowerCase()) return 1;
  return t === t.toUpperCase() ? 2 : 3;
}

export function parts(w) {
  const P = [];
  for (;;) {
    const i = PREFIXES.findIndex((p) => w.startsWith(p));
    if (i < 0) break;
    P.push(i);
    w = w.slice(PREFIXES[i].length);
    if (!w) break;
  }
  const S = [];
  while (w) {
    const s = SUFS.find(([x]) => w.endsWith(x));
    if (!s) break;
    S.push([s[1], s[2]]);
    w = w.slice(0, -s[0].length);
  }
  return { P, S, stem: w };
}

const addrNibbles = (a) => (a < 80 ? [a >> 4, a & 15] : [5 + ((a - 80) >> 8), ((a - 80) >> 4) & 15, (a - 80) & 15]);

/** Letter tables: for each context, letters ordered by frequency; first 15 take one nibble. */
export function letterTables(stemCounts) {
  return stemCounts.map((counts) => [...ALPHA].sort((a, b) => (counts[ALPHA.indexOf(b)] - counts[ALPHA.indexOf(a)]) || ALPHA.indexOf(a) - ALPHA.indexOf(b)).join(""));
}

export class Model {
  /** letters: 29 strings of 28 letters; dict: array of up to 80 + 512 strings (reserved slots empty) */
  constructor(letters, dict) {
    this.letters = letters;
    this.dict = dict;
    this.addr = new Map();
    dict.forEach((s, i) => { if (s && !Object.values(CODE).includes(i)) this.addr.set(s, i); });
    this.lcode = letters.map((order) => new Map([...order].map((ch, i) => [ch, i < 15 ? [i] : [15, i - 15]])));
    this.memo = new Map();
  }

  stemNibbles(stem, ctx, out) {
    for (const ch of stem) { out.push(...this.lcode[ctxOf(ctx)].get(ch)); ctx = ch; }
  }

  wordNibbles(lw, out) {
    const { P, S, stem } = parts(lw);
    const n = stem.length;
    if (n > 15) return false;
    for (const i of P) out.push(15, i);
    const affix = P.length + S.length > 0;
    if (S.length && S[S.length - 1][0] === 9 && (n === 4 || n === 5)) S[S.length - 1] = [n === 4 ? 10 : 11, S[S.length - 1][1]];
    for (const [g, i] of S) out.push(g, i);
    const lg = S.length ? S[S.length - 1][0] : 0;
    if (lg === 10 || lg === 11);
    else if (affix && n < 8) out.push(n);
    else if (!affix && (n === 4 || n === 5)) out.push(n === 4 ? 13 : 14);
    else out.push(12, n);
    this.stemNibbles(stem, P.length ? PREFIXES[P[P.length - 1]].slice(-1) : null, out);
    return true;
  }

  /** Nibbles for one token, and whether the decoder will treat it as a word. */
  token(t, k, { exclude } = {}) {
    const key = k + t;
    if (!exclude && this.memo.has(key)) return this.memo.get(key);
    const has = (s) => s !== exclude && this.addr.has(s);
    const out = [];
    let alpha = false;
    if (has(t)) { out.push(...addrNibbles(this.addr.get(t))); alpha = isAlphaEntry(t); }
    else if (k === "a" && caseOf(t) < 3) {
      alpha = true;
      const c = caseOf(t), lw = t.toLowerCase();
      const caseCode = () => { if (c === 1) out.push(...addrNibbles(CODE.CAP)); if (c === 2) out.push(...addrNibbles(CODE.ALL)); };
      if (c && has(lw)) { caseCode(); out.push(...addrNibbles(this.addr.get(lw))); }
      else {
        caseCode();
        const mark = out.length;
        if (!this.wordNibbles(lw, out)) {
          // a stem over 15 letters: plain 15-letter pieces joined with JOIN
          out.length = mark;
          for (let i = 0; i < lw.length; i += 15) {
            if (i) { out.push(...addrNibbles(CODE.JOIN)); if (c === 2) out.push(...addrNibbles(CODE.ALL)); }
            const piece = lw.slice(i, i + 15);
            out.push(12, piece.length);
            this.stemNibbles(piece, null, out);
          }
        }
      }
    } else if (k === "n") {
      for (let i = 0; i < t.length; i += 15) {
        const piece = t.slice(i, i + 15);
        out.push(7, piece.length, ...[...piece].map((d) => (d === "." ? 10 : d === "," ? 11 : +d)));
      }
    } else {
      for (let i = 0; i < t.length; i += 15) {
        const piece = t.slice(i, i + 15);
        const bytes = [...piece].map((ch) => { const b = ch.charCodeAt(0); if (b > 255) throw new Error(`not 8-bit: ${ch}`); return b; });
        if (bytes.every((b) => b === bytes[0])) out.push(...addrNibbles(CODE.REPEAT), piece.length, bytes[0] >> 4, bytes[0] & 15);
        else out.push(...addrNibbles(CODE.BYTES), piece.length, ...bytes.flatMap((b) => [b >> 4, b & 15]));
      }
    }
    const r = { nib: out, alpha };
    if (!exclude) this.memo.set(key, r);
    return r;
  }

  /** Encode text to a nibble array. Text is taken as UTF-8 bytes (the patent is 8-bit ASCII). */
  encode(text) {
    const toks = tokens(toBytes(text));
    const coded = toks.map(({ t, k }) => this.token(t, k));
    const out = [];
    for (let i = 0; i < toks.length; i++) {
      if (toks[i].t === " " && coded[i - 1]?.alpha && coded[i + 1]?.alpha) continue; // implied space
      out.push(...coded[i].nib);
    }
    return out;
  }

  decode(nib) {
    let s = "", i = 0, prevAlpha = false, cap = false, all = false, join = false;
    const word = (w) => {
      if (prevAlpha && !join) s += " ";
      if (all) w = w.toUpperCase();
      else if (cap) w = w[0].toUpperCase() + w.slice(1);
      s += w;
      prevAlpha = true; cap = all = join = false;
    };
    const stem = (n, ctx) => {
      let w = "";
      for (let j = 0; j < n; j++) {
        const x = nib[i++];
        const ch = this.letters[ctxOf(ctx)][x < 15 ? x : 15 + nib[i++]];
        w += ch; ctx = ch;
      }
      return w;
    };
    while (i < nib.length) {
      let g = nib[i++];
      if (g <= 6) {
        const a = g < 5 ? g * 16 + nib[i++] : 80 + (g - 5) * 256 + nib[i++] * 16 + nib[i++];
        if (a === CODE.CAP) cap = true;
        else if (a === CODE.ALL) all = true;
        else if (a === CODE.JOIN) join = true;
        else if (a === CODE.REPEAT) { const c = nib[i++]; const b = nib[i++] * 16 + nib[i++]; s += String.fromCharCode(b).repeat(c); prevAlpha = false; }
        else if (a === CODE.BYTES) { const c = nib[i++]; for (let j = 0; j < c; j++) s += String.fromCharCode(nib[i++] * 16 + nib[i++]); prevAlpha = false; }
        else if (isAlphaEntry(this.dict[a])) word(this.dict[a]);
        else { s += this.dict[a]; prevAlpha = false; }
      } else if (g === 7) {
        const n = nib[i++];
        for (let j = 0; j < n; j++) { const d = nib[i++]; s += d === 10 ? "." : d === 11 ? "," : String(d); }
        prevAlpha = false;
      } else {
        const P = [], S = [];
        while (g === 15) { P.push(PREFIXES[nib[i++]]); g = nib[i++]; }
        while (g === 8 || g === 9) { S.push((g === 9 ? SUFFIX1 : SUFFIX2)[nib[i++]]); g = nib[i++]; }
        let n;
        if (g === 10 || g === 11) { S.push(SUFFIX1[nib[i++]]); n = g === 10 ? 4 : 5; }
        else if (g === 12) n = nib[i++];
        else if (g === 13 || g === 14) n = g === 13 ? 4 : 5;
        else n = g; // bare length after an affix
        const ctx = P.length ? P[P.length - 1].slice(-1) : null;
        word(P.join("") + stem(n, ctx) + S.reverse().join(""));
      }
    }
    return fromBytes(s);
  }
}

/**
 * Build dictionaries and letter tables for a text, as the patent leaves to the
 * implementer: letters ranked by bigram counts of the stems, globals ranked by
 * frequency x nibbles saved. Two rounds, so the second sees the first's
 * dictionary.
 */
export function train(text) {
  const toks = tokens(toBytes(text));
  const freq = new Map();
  for (let i = 0; i < toks.length; i++) {
    const { t, k } = toks[i];
    if (t === " " && toks[i - 1]?.k === "a" && toks[i + 1]?.k === "a") continue;
    const key = k + t;
    freq.set(key, (freq.get(key) ?? 0) + 1);
  }
  const stemCounts = (skip) => {
    const c = Array.from({ length: 29 }, () => new Array(28).fill(0));
    for (const [key, f] of freq) {
      if (key[0] !== "a" || skip?.has(key.slice(1))) continue;
      const { P, stem } = parts(key.slice(1).toLowerCase());
      let ctx = P.length ? PREFIXES[P[P.length - 1]].slice(-1) : null;
      for (const ch of stem) { c[ctxOf(ctx)][ALPHA.indexOf(ch)] += f; ctx = ch; }
    }
    return c;
  };
  let model = new Model(letterTables(stemCounts()), []);
  for (let round = 0; round < 2; round++) {
    const cost = [...freq].map(([key, f]) => {
      const t = key.slice(1);
      return { t, f, c: model.token(t, key[0], { exclude: t }).nib.length };
    });
    const high = cost.filter((x) => x.c > 2).sort((a, b) => b.f * (b.c - 2) - a.f * (a.c - 2)).slice(0, HIGH);
    const inHigh = new Set(high.map((x) => x.t));
    const low = cost.filter((x) => x.c > 3 && !inHigh.has(x.t)).sort((a, b) => b.f * (b.c - 3) - a.f * (a.c - 3)).slice(0, LOW);
    const dict = new Array(80 + LOW).fill("");
    high.forEach((x, i) => (dict[i] = x.t));
    low.forEach((x, i) => (dict[80 + i] = x.t));
    model = new Model(letterTables(stemCounts(new Set(dict))), dict);
  }
  return model;
}

/** Bytes the tables would take in ROM: dictionary strings with a length byte, letter tables, affix tables. */
export function tableBytes(model) {
  const strs = (a) => a.reduce((n, s) => n + (s ? s.length + 1 : 0), 0);
  return strs(model.dict) + model.letters.length * 28 + strs(PREFIXES) + strs(SUFFIX1) + strs(SUFFIX2);
}

export function packNibbles(nib) {
  const out = new Uint8Array(4 + Math.ceil(nib.length / 2));
  new DataView(out.buffer).setUint32(0, nib.length);
  for (let i = 0; i < nib.length; i++) out[4 + (i >> 1)] |= i & 1 ? nib[i] : nib[i] << 4;
  return out;
}
export function unpackNibbles(bytes) {
  const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0);
  const nib = new Array(n);
  for (let i = 0; i < n; i++) nib[i] = i & 1 ? bytes[4 + (i >> 1)] & 15 : bytes[4 + (i >> 1)] >> 4;
  return nib;
}

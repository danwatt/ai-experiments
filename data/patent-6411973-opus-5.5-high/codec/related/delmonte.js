// Del Monte, US 5,704,060 "Text storage and retrieval system and method".
// Three pieces are specified well enough to rebuild:
//   - Table 7: the bit format of a position or document list
//   - block compression with K lists of prefixes, and the FIG. 8 table trainer
//   - Table 9 / Table 10: singularize and pluralize
// The trained tables (block lists, Huffman tables, stopwords, irregular-plural
// lists, the "add e" matrix) were never published, so they are rebuilt here
// from the corpus, or left as the few members the patent names.

// ---------------------------------------------------------------- bits
export class BitWriter {
  constructor() { this.bytes = []; this.acc = 0; this.n = 0; this.length = 0; }
  write(v, w) {
    for (let i = w - 1; i >= 0; i--) {
      this.acc = (this.acc << 1) | (Math.floor(v / 2 ** i) & 1);
      if (++this.n === 8) { this.bytes.push(this.acc); this.acc = 0; this.n = 0; }
    }
    this.length += w;
  }
  bits() { return this.bytes.map((b) => b.toString(2).padStart(8, "0")).join("") + (this.n ? this.acc.toString(2).padStart(this.n, "0") : ""); }
  finish() { return Uint8Array.from(this.n ? [...this.bytes, this.acc << (8 - this.n)] : this.bytes); }
}
export class BitReader {
  constructor(bytes) { this.b = bytes; this.p = 0; }
  read(w) { let v = 0; for (let i = 0; i < w; i++, this.p++) v = v * 2 + ((this.b[this.p >> 3] >> (7 - (this.p & 7))) & 1); return v; }
}
const bitLength = (x) => (x === 0 ? 1 : Math.floor(Math.log2(x)) + 1);

/**
 * Table 7. list: ascending positions (or document serials). The first value is
 * stored as is, the rest as differences, all in maxbits bits.
 *   count 1, value < 32768:  1 + value(15)
 *   count <= 3:              0 + count(2) + maxbits(4) + diffs
 *   4..10:                   000 + (count-3)(3) + maxbits(4) + diffs
 *   11..1033:                000000 + (count-10)(10) + maxbits(4) + diffs
 *   more:                    16 zero bits + (count-1033)(32) + maxbits(4) + diffs
 * maxbits is 4 bits, so differences must stay below 32768.
 */
export function writeList(list, w = new BitWriter()) {
  const n = list.length;
  if (n === 1 && list[0] < 32768) { w.write(1, 1); w.write(list[0], 15); return w; }
  const diffs = list.map((p, i) => (i ? p - list[i - 1] : p));
  const maxbits = bitLength(Math.max(...diffs));
  if (maxbits > 15) throw new Error(`difference ${Math.max(...diffs)} does not fit Table 7's 4-bit maxbits`);
  if (n <= 3) { w.write(0, 1); w.write(n, 2); }
  else if (n <= 10) { w.write(0, 3); w.write(n - 3, 3); }
  else if (n <= 1033) { w.write(0, 6); w.write(n - 10, 10); }
  else { w.write(0, 16); w.write(n - 1033, 32); }
  w.write(maxbits, 4);
  for (const d of diffs) w.write(d, maxbits);
  return w;
}

export function readList(r) {
  let n;
  if (r.read(1)) return [r.read(15)];
  if ((n = r.read(2))) {}
  else if ((n = r.read(3))) n += 3;
  else if ((n = r.read(10))) n += 10;
  else n = r.read(32) + 1033;
  const maxbits = r.read(4);
  const out = [];
  for (let i = 0, p = 0; i < n; i++) out.push((p += r.read(maxbits)));
  return out;
}

/** Size in bits of a list in Table 7 form, without writing it. */
export function listBits(list) {
  const n = list.length;
  if (n === 1 && list[0] < 32768) return 16;
  let maxd = list[0];
  for (let i = 1; i < n; i++) maxd = Math.max(maxd, list[i] - list[i - 1]);
  const head = n <= 3 ? 3 : n <= 10 ? 6 : n <= 1033 ? 16 : 48;
  return head + 4 + n * bitLength(maxd);
}

// ---------------------------------------------------------------- block compression
/** lists: array of K arrays of strings; code = index in the list. Code k uses list min(k, K). */
export function blockEncode(s, lists) {
  const maps = lists.map((l) => new Map(l.flatMap((x, i) => (x ? [[x, i]] : []))));
  const out = [];
  for (let k = 0; s; k++) {
    const m = maps[Math.min(k, lists.length - 1)];
    let p = Math.min(s.length, 12);
    while (p > 0 && !m.has(s.slice(0, p))) p--;
    if (!p) throw new Error(`no block for "${s}" in list ${k}`);
    out.push(m.get(s.slice(0, p)));
    s = s.slice(p);
  }
  return out;
}
export const blockDecode = (codes, lists) => codes.map((c, k) => lists[Math.min(k, lists.length - 1)][c]).join("");

/**
 * FIG. 8 trainer (steps 200-217). words: [{w, n}] (n = weight). Builds K lists
 * of `cap` strings, value = frequency x length, iterating each list until it
 * stops changing; then makes sure every alphabet character is present.
 */
export function trainBlocks(words, { K = 6, cap = 256, maxLen = 7, alphabet, maxPass = 15 } = {}) {
  alphabet ??= [...new Set(words.flatMap(({ w }) => [...w]))].sort();
  const lists = [];
  for (let k = 0; k < K; k++) {
    // remainder after greedily taking one code from each earlier list
    const rest = words.map(({ w, n }) => {
      for (let j = 0; j < k && w; j++) {
        const set = lists[j].set;
        let p = Math.min(w.length, maxLen);
        while (p > 1 && !set.has(w.slice(0, p))) p--;
        w = w.slice(p);
      }
      return { w, n };
    }).filter((x) => x.w);
    let B = new Set();
    for (let pass = 1; pass <= maxPass; pass++) {
      const val = new Map();
      for (const { w, n } of rest) {
        let best = 0;
        if (pass > 1) for (let p = Math.min(w.length, maxLen); p > 0; p--) if (B.has(w.slice(0, p))) { best = p; break; }
        if (best) val.set(w.slice(0, best), (val.get(w.slice(0, best)) ?? 0) + n * best);
        else for (let p = 1; p <= Math.min(w.length, maxLen); p++) val.set(w.slice(0, p), (val.get(w.slice(0, p)) ?? 0) + n * p);
      }
      const next = new Set([...val].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, cap).map(([s]) => s));
      const same = next.size === B.size && [...next].every((s) => B.has(s));
      B = next;
      if (same) break;
    }
    // step 214: swap the lowest entries for any missing single characters
    const keep = [...B]; // highest value first
    const missing = alphabet.filter((c) => !B.has(c));
    let excess = keep.length + missing.length - cap;
    for (let i = keep.length - 1; excess > 0 && i >= 0; i--) if (!alphabet.includes(keep[i])) { keep.splice(i, 1); excess--; }
    const list = [...keep, ...missing];
    list.set = new Set(list);
    lists.push(list);
  }
  return lists.map((l) => [...l]);
}

// ---------------------------------------------------------------- morphology
// Irregular lists: the patent names twelve and gives members for two.
export const LISTS = {
  SES_SIS: new Set(["analyses", "neuroses", "analysis", "neurosis"]),
  ASES_AS: new Set(), ISES_IS: new Set(), OSES_OS: new Set(), USES_US: new Set(), I_US: new Set(),
  CES_X: new Set(), VES_F: new Set(), IES_IE: new Set(), OES_O: new Set(), ZES_Z: new Set(),
  CHES_CHE: new Set(["psyches", "quiches", "psyche", "quiche"]),
};
const V = new Set("aeiou");

/** Table 9. Returns the singular, or the word unchanged. */
export function singularize(w, L = LISTS) {
  const n = w.length, at = (i) => w[n - i] ?? "";
  const cut = (k, add = "") => w.slice(0, n - k) + add;
  if (n < 3) return w;
  switch (at(1)) {
    case "s":
      switch (at(2)) {
        case "e":
          switch (at(3)) {
            case "s":
              if (L.SES_SIS.has(w)) return cut(3, "sis");
              switch (at(4)) {
                case "a": return L.ASES_AS.has(w) ? cut(2) : cut(1);
                case "i": return L.ISES_IS.has(w) ? cut(2) : cut(1);
                case "o": return L.OSES_OS.has(w) ? cut(2) : cut(1);
                case "u": return L.USES_US.has(w) && !L.I_US.has(w) ? cut(2) : cut(1);
                case "s": return cut(2);
                default: return cut(1);
              }
            case "c": return L.CES_X.has(w) ? cut(3, "x") : cut(1);
            case "x": return at(4) === "a" ? cut(1) : !L.CES_X.has(w) ? cut(2) : w;
            case "v": return L.VES_F.has(w) ? cut(3, "f") : cut(1);
            case "i": return L.IES_IE.has(w) ? cut(1) : !V.has(at(4)) ? cut(3, "y") : w;
            case "o": return L.OES_O.has(w) ? cut(2) : cut(1);
            case "h":
              if (at(4) === "s") return cut(2);
              if (at(4) === "c") return L.CHES_CHE.has(w) ? cut(1) : cut(2);
              return cut(1);
            case "z":
              if (at(4) === "z" && !L.ZES_Z.has(w)) return cut(3);
              return L.ZES_Z.has(w) ? cut(2) : cut(1);
            default: return cut(1);
          }
        case "a": return L.ASES_AS.has(w) ? w : cut(1);
        case "i": return L.SES_SIS.has(w) || L.ISES_IS.has(w) ? w : cut(1);
        case "o": return !L.OES_O.has(w) ? cut(1) : w;
        case "u": return at(3) === "a" ? cut(1) : w;
        case "y": return V.has(at(3)) ? cut(1) : w;
        case "s": case "x": case "z": return w;
        case "f": return L.VES_F.has(w) ? w : cut(1);
        case "h": return at(3) === "c" || at(3) === "s" ? w : cut(1);
        case "n": return at(3) === "a" && at(4) === "m" ? w : cut(1);
        default: return cut(1);
      }
    case "i": return L.I_US.has(w) && !L.USES_US.has(w) ? cut(1, "us") : w;
    case "n": return at(2) === "e" && at(3) === "m" ? cut(3, "man") : w;
    default: return w;
  }
}

/** Table 10 (with its two slips fixed: -y -> -ies, ".CBS" = CES-to-X). */
export function pluralize(w, L = LISTS) {
  const n = w.length, at = (i) => w[n - i] ?? "";
  const cut = (k, add) => w.slice(0, n - k) + add;
  switch (at(1)) {
    case "s":
      if (n > 2) {
        if (at(2) === "i") return L.SES_SIS.has(w) ? cut(2, "es") : cut(2, "ises");
        if (at(2) === "u") return L.USES_US.has(w) ? cut(2, "uses") : cut(2, "i");
      }
      return w + "es";
    case "o": return L.OES_O.has(w) ? w + "es" : w + "s";
    case "y": return V.has(at(2)) ? w + "s" : cut(1, "ies");
    case "h": return at(2) === "c" || at(2) === "s" ? w + "es" : w + "s";
    case "x": return L.CES_X.has(w) ? cut(1, "ces") : w + "es";
    case "z": return L.ZES_Z.has(w) ? w + "es" : w + "zes";
    case "f": return L.VES_F.has(w) ? cut(1, "ves") : w + "s";
    case "n": return at(2) === "a" && at(3) === "m" ? cut(3, "men") : w + "s";
    default: return w + "s";
  }
}

/** Encoder rule from the spec notes: only flag a plural if Table 10 gives the word back. */
export function lemmaPlural(w, L = LISTS) {
  const s = singularize(w, L);
  return s !== w && pluralize(s, L) === w ? s : null;
}

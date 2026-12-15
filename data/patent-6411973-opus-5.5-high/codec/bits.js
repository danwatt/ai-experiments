// Bit streams and static canonical Huffman codes (Huffman 1952; canonical
// code assignment as in Schwartz & Kallick 1964), for the paged format.

export class BitWriter {
  constructor() { this.bytes = []; this.cur = 0; this.n = 0; this.len = 0; }
  bit(b) {
    this.cur = (this.cur << 1) | b;
    this.len++;
    if (++this.n === 8) { this.bytes.push(this.cur); this.cur = 0; this.n = 0; }
  }
  /** Write v in k bits, most significant first (k <= 32). */
  write(v, k) { for (let i = k - 1; i >= 0; i--) this.bit(Math.floor(v / 2 ** i) % 2); }
  padTo(bits) { if (this.len > bits) throw new Error(`stream at ${this.len} bits, past ${bits}`); while (this.len < bits) this.bit(0); }
  finish() {
    if (this.n) { this.bytes.push(this.cur << (8 - this.n)); this.cur = 0; this.n = 0; }
    return Uint8Array.from(this.bytes);
  }
}

export class BitReader {
  constructor(u8, pos = 0) { this.u8 = u8; this.pos = pos; }
  bit() { const b = (this.u8[this.pos >>> 3] >>> (7 - (this.pos & 7))) & 1; this.pos++; return b; }
  read(k) { let v = 0; for (let i = 0; i < k; i++) v = v * 2 + this.bit(); return v; }
}

export const bitsFor = (n) => (n <= 1 ? 0 : Math.ceil(Math.log2(n)));

// ------------------------------------------------------------ truncated binary
// A value in [0, range) in floor(log2 range) or one more bit.

export function truncLen(v, range) {
  if (range <= 1) return 0;
  const k = Math.floor(Math.log2(range)), u = 2 ** (k + 1) - range;
  return v < u ? k : k + 1;
}
export function writeTrunc(w, v, range) {
  if (v < 0 || v >= Math.max(range, 1)) throw new Error(`value ${v} outside 0..${range - 1}`);
  if (range <= 1) return;
  const k = Math.floor(Math.log2(range)), u = 2 ** (k + 1) - range;
  if (v < u) w.write(v, k); else w.write(v + u, k + 1);
}
export function readTrunc(r, range) {
  if (range <= 1) return 0;
  const k = Math.floor(Math.log2(range)), u = 2 ** (k + 1) - range;
  const v = r.read(k);
  return v < u ? v : v * 2 + r.bit() - u;
}

// ------------------------------------------------------------ distance buckets
// 0, 1, 2-3, 4-7, ...: a Huffman-coded bucket plus extra bits, as deflate does.

export const BUCKETS = 32; // distance buckets: up to 2^31 pages
export const bucketOf = (d) => (d < 2 ? d : Math.floor(Math.log2(d)) + 1);
export const bucketBase = (b) => (b < 2 ? b : 2 ** (b - 1));
export const bucketExtra = (b) => (b < 2 ? 0 : b - 1);

// ------------------------------------------------------------ Huffman

const MAX_LEN = 24;

/** Code lengths for symbol counts (0 = absent). A lone symbol gets length 0: it costs nothing. */
export function huffLengths(counts) {
  let c = Array.from(counts);
  for (;;) {
    const L = lengthsOnce(c);
    if (Math.max(0, ...L) <= MAX_LEN) return L;
    c = c.map((x) => (x ? Math.max(1, x >> 1) : 0)); // flatten until the longest code fits
  }
}

function lengthsOnce(counts) {
  const syms = [];
  counts.forEach((c, i) => { if (c > 0) syms.push(i); });
  syms.sort((a, b) => counts[a] - counts[b] || a - b);
  const L = new Array(counts.length).fill(0);
  const n = syms.length;
  if (n <= 1) return L;
  const W = new Float64Array(2 * n - 1), parent = new Int32Array(2 * n - 1);
  syms.forEach((s, i) => (W[i] = counts[s]));
  let leaf = 0, inner = n;
  for (let k = n; k < 2 * n - 1; k++) {
    const take = () => (leaf < n && (inner >= k || W[leaf] <= W[inner]) ? leaf++ : inner++);
    const a = take(), b = take();
    W[k] = W[a] + W[b];
    parent[a] = parent[b] = k;
  }
  const depth = new Int32Array(2 * n - 1);
  for (let k = 2 * n - 3; k >= 0; k--) depth[k] = depth[parent[k]] + 1;
  syms.forEach((s, i) => (L[s] = depth[i]));
  return L;
}

/** Canonical codes for lengths: shorter codes first, ties by symbol. */
export function huffTable(lengths, present = null) {
  const syms = [];
  lengths.forEach((l, s) => { if (l > 0) syms.push(s); });
  syms.sort((a, b) => lengths[a] - lengths[b] || a - b);
  const code = new Array(lengths.length).fill(-1);
  let c = 0, prev = syms.length ? lengths[syms[0]] : 0;
  for (const s of syms) { c *= 2 ** (lengths[s] - prev); prev = lengths[s]; code[s] = c++; }
  // a table with one symbol and length 0
  let single = -1;
  if (!syms.length && present) single = present.findIndex((x) => x);
  return { lengths, code, single };
}

export function writeSym(w, t, s) {
  if (t.single >= 0) { if (s !== t.single) throw new Error(`symbol ${s} not in single-symbol table`); return; }
  if (t.code[s] < 0) throw new Error(`symbol ${s} has no code`);
  w.write(t.code[s], t.lengths[s]);
}
export const symLen = (t, s) => (t.single >= 0 ? (s === t.single ? 0 : Infinity) : t.code[s] < 0 ? Infinity : t.lengths[s]);

/** Table storage: symbol count, then either every length (dense) or (symbol, length) pairs. */
export function writeHuff(w, t, S) {
  const sb = bitsFor(S + 1), ib = bitsFor(S);
  const present = t.single >= 0 ? [t.single] : t.lengths.flatMap((l, s) => (l ? [s] : []));
  w.write(present.length, sb);
  const dense = S * 5 < present.length * (ib + 5);
  w.bit(dense ? 1 : 0);
  if (dense) for (let s = 0; s < S; s++) w.write(t.lengths[s] ?? 0, 5);
  else for (const s of present) { w.write(s, ib); w.write(t.single >= 0 ? 0 : t.lengths[s], 5); }
}

export function readHuff(r, S) {
  const sb = bitsFor(S + 1), ib = bitsFor(S);
  const n = r.read(sb);
  const lengths = new Array(S).fill(0);
  let single = -1;
  if (r.bit()) for (let s = 0; s < S; s++) lengths[s] = r.read(5);
  else for (let i = 0; i < n; i++) { const s = r.read(ib), l = r.read(5); lengths[s] = l; if (l === 0) single = s; }
  return decoderFor(lengths, single);
}

/** Decoding tables: count per length and symbols in code order. */
export function decoderFor(lengths, single = -1) {
  const max = Math.max(0, ...lengths);
  const count = new Int32Array(max + 1);
  const sorted = [];
  lengths.forEach((l, s) => { if (l) { count[l]++; sorted.push(s); } });
  sorted.sort((a, b) => lengths[a] - lengths[b] || a - b);
  return { single, count, sorted, max };
}

export function readSym(r, d) {
  if (d.single >= 0) return d.single;
  let code = 0, first = 0, index = 0;
  for (let len = 1; len <= d.max; len++) {
    code |= r.bit();
    const cnt = d.count[len];
    if (code - first < cnt) return d.sorted[index + code - first];
    index += cnt; first += cnt; first <<= 1; code <<= 1;
  }
  throw new Error("bad Huffman code");
}

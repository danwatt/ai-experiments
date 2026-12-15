// Novell (Millett) granule-list codec, US 5,701,459 / US 5,717,912 code table
// and Phase IIC triggering rules, plus the US 5,913,209 "squeeze" remap.
//
// A posting list is a sorted list of granule numbers (here: verse numbers).
// Each byte starts with a prefix code:
//   00 + 6     delta 1..63           1000 + 12  delta up to 4095
//   010 + 5    run of n consecutive  1001 + 12  run up to 4095
//   011 + 5    5-bit fragment        1010 + 12  12-bit fragment
//   1100 + N   bit fragment of N bytes that follow
//   1101 / 1110 / 1111 + 4   absolute granule in 20 / 28 / 36 bits
//   10111 + 3  negative jump of 1..8 (used by merges, never by the encoder)
// A fragment is a bitmap of the granules after the current one.
//
// One fix applied: step 9.3 reads "Delta == 1" (printed "Delta > 1"
// contradicts the prose and example 6). The 120-granule span test stays ">"
// as printed; ">=" loses granules (found on the KJV, see the README).

const BOUNDS = [5, 12];
for (let b = 16; b <= 120; b += 8) BOUNDS.push(b);
const nextBound = (n) => BOUNDS.find((b) => b >= n) ?? 120;
const fragLen = (nbits) => (nbits === 5 ? 1 : nbits === 12 ? 2 : nbits / 8 + 1);

function elemLen([k, v]) {
  if (k === "D") return v < 64 ? 1 : 2;
  if (k === "R") return v < 32 ? 1 : 2;
  return v < 2 ** 20 ? 3 : v < 2 ** 28 ? 4 : 5;
}
const sumLen = (buf) => buf.reduce((a, e) => a + elemLen(e), 0);

function writeElem([k, v], out) {
  if (k === "D") {
    if (v < 64) out.push(v);
    else out.push(0x80 | (v >> 8), v & 0xff);
  } else if (k === "R") {
    if (v < 32) out.push(0x40 | v);
    else out.push(0x90 | (v >> 8), v & 0xff);
  } else if (v < 2 ** 20) out.push(0xd0 | (v >> 16), (v >> 8) & 0xff, v & 0xff);
  else if (v < 2 ** 28) out.push(0xe0 | (v >>> 24), (v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff);
  else {
    const hi = Math.floor(v / 2 ** 32), lo = v % 2 ** 32;
    out.push(0xf0 | hi, (lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff);
  }
}

function writeFrag(bits, nbits, out) {
  const b = (i) => bits[i] ?? 0;
  const val = (from, n) => { let x = 0; for (let i = 0; i < n; i++) x = (x << 1) | b(from + i); return x; };
  if (nbits === 5) out.push(0x60 | val(0, 5));
  else if (nbits === 12) out.push(0xa0 | val(0, 4), val(4, 8));
  else {
    const n = nbits / 8;
    out.push(0xc0 | n);
    for (let i = 0; i < n; i++) out.push(val(i * 8, 8));
  }
}

/** Encode a sorted list of granule numbers (all >= 1). */
export function encode(refs, { fix93 = true } = {}) {
  const out = [];
  let last = 0, buf = [], start = 0, bits = [], curbit = 0, nbits = 5, overflow = false;
  const top = () => buf[buf.length - 1];
  const emit = (els) => els.forEach((e) => writeElem(e, out));
  for (const g of refs) {
    let delta = g - last;
    if (delta < 1) throw new Error(`granules must be ascending and >= 1 (got ${g} after ${last})`);
    let trigger = false, writeRda = false;
    if (buf.length === 1) {
      const [k, v] = buf[0];
      if ((k === "R" && v >= 10 && delta !== 1) || (k === "R" && v >= 4095) || (k === "D" && v >= 8) || k === "A") writeRda = true;
    }
    if (!writeRda) {
      if (delta >= 8 + (nbits - curbit)) trigger = true; // 9.1
      // 9.2, as printed (">"). Read as ">=", a granule exactly 120 past the start
      // falls inside a full 120-bit fragment that is written without it.
      if (g - start > 120 && (buf.length > 1 || (buf.length && top()[0] !== "R"))) trigger = true;
      const cond = fix93 ? delta === 1 : delta > 1;
      if (buf.length > 1 && top()[0] === "R" && cond && top()[1] >= 5 && curbit === nbits) trigger = true; // 9.3
    }
    if (writeRda || trigger) {
      let keep = null;
      if (sumLen(buf) <= fragLen(nbits) || writeRda || overflow) {
        if (buf.length && top()[0] === "R" && delta === 1 && top()[1] < 4095) {
          keep = top();
          emit(buf.slice(0, -1));
        } else emit(buf);
      } else {
        writeFrag(bits, nbits, out);
        delta = delta - nbits + curbit; // re-base the gap to the fragment's end
        if (delta < 1) throw new Error(`granule ${g} falls inside the fragment just written`);
      }
      buf = []; overflow = false; start = g - delta; bits = []; curbit = 0; nbits = 5;
      if (keep) {
        buf = [keep]; start -= keep[1];
        bits = new Array(keep[1]).fill(1); curbit = keep[1]; nbits = nextBound(curbit);
      }
    }
    if (delta === 1 && buf.length && top()[0] === "R" && top()[1] < 4095) buf[buf.length - 1] = ["R", top()[1] + 1];
    else if (delta === 1) buf.push(["R", 1]);
    else if (delta <= 4095) buf.push(["D", delta]);
    else buf.push(["A", g]);
    if (curbit + delta <= 120 && !overflow) {
      curbit += delta;
      while (bits.length < curbit) bits.push(0);
      bits[curbit - 1] = 1;
      if (curbit > nbits) nbits = nextBound(curbit);
    } else overflow = true;
    last = g;
  }
  if (buf.length) {
    if (sumLen(buf) <= fragLen(nbits) || overflow) emit(buf);
    else writeFrag(bits, nbits, out);
  }
  return Uint8Array.from(out);
}

/** Decode bytes back to the granule list. */
export function decode(data) {
  const res = [];
  let pos = 0, i = 0;
  const bitsOut = (v, n) => { for (let k = 0; k < n; k++) if ((v >> (n - 1 - k)) & 1) res.push(pos + k + 1); pos += n; };
  while (i < data.length) {
    const b = data[i++];
    if (b >> 6 === 0) res.push((pos += b & 0x3f));
    else if (b >> 5 === 0b010) { const n = b & 0x1f; for (let k = 1; k <= n; k++) res.push(pos + k); pos += n; }
    else if (b >> 5 === 0b011) bitsOut(b & 0x1f, 5);
    else if (b >> 4 === 0b1000) res.push((pos += ((b & 0xf) << 8) | data[i++]));
    else if (b >> 4 === 0b1001) { const n = ((b & 0xf) << 8) | data[i++]; for (let k = 1; k <= n; k++) res.push(pos + k); pos += n; }
    else if (b >> 4 === 0b1010) bitsOut(((b & 0xf) << 8) | data[i++], 12);
    else if (b >> 3 === 0b10111) pos -= (b & 7) + 1;
    else if (b >> 3 === 0b10110) throw new Error(`unspecified control op ${b.toString(16)}`);
    else if (b >> 4 === 0b1100) {
      const n = b & 0xf;
      for (let j = 0; j < n; j++) {
        const byte = data[i++];
        for (let k = 0; k < 8; k++) if ((byte >> (7 - k)) & 1) res.push(pos + k + 1);
        pos += 8;
      }
    } else {
      const nb = { 0b1101: 2, 0b1110: 3, 0b1111: 4 }[b >> 4];
      let v = b & 0xf;
      for (let j = 0; j < nb; j++) v = v * 256 + data[i++];
      res.push((pos = v));
    }
  }
  return res;
}

/**
 * US 5,913,209 squeeze. items: [{group, deleted}] in item-number order
 * (item = granule here, as in the patent's worked example). Rows are maximal
 * runs of consecutive items with the same group and deleted status, taken
 * group by group in order of first appearance.
 */
export function remapTable(items) {
  const groups = [...new Set(items.map((it) => it.group))];
  const rows = [];
  for (const grp of groups) {
    let cur = null;
    items.forEach((it, i) => {
      const n = i + 1;
      if (it.group !== grp) { cur = null; return; }
      if (cur && cur.hi === n - 1 && cur.deleted === !!it.deleted) cur.hi = n;
      else rows.push((cur = { deleted: !!it.deleted, lo: n, hi: n }));
    });
  }
  let next = 1;
  for (const r of rows) {
    if (r.deleted) { r.newLo = 0; r.delta = 0; continue; }
    r.newLo = next; r.delta = next - r.lo; next += r.hi - r.lo + 1;
  }
  return rows;
}

/** Remap one decoded list through the rows (forward-only pointer over rows sorted by old low). */
export function remap(list, rows) {
  const order = rows.map((r, i) => i).sort((a, b) => rows[a].lo - rows[b].lo);
  const buckets = rows.map(() => []);
  let i = 0;
  for (const g of list) {
    while (g > rows[order[i]].hi) i++;
    const r = rows[order[i]];
    if (!r.deleted) buckets[order[i]].push(g + r.delta);
  }
  return buckets.flat();
}

// Snap-On, US 6,898,605 / US 7,117,194: 2-byte word tokens plus phrase tokens.
// Word dictionary record:   [record# 2 bytes][ASCII word][0x00]
// Phrase dictionary record: [record# 2 bytes][word token 2 bytes]... (end)
// Text: 2-byte word tokens; a phrase is 0xFF + 2-byte phrase number.
// Gaps filled: phrase records end with 0x0000 (a lone 0x00 is ambiguous because
// tokens like 00 05 start with 00), word tokens stay below 0xFF00, phrases are
// picked greedily, longest window first, and never nest.

export const be16 = (n) => [n >> 8, n & 0xff];

export function wordRecord(no, word) { return [...be16(no), ...Buffer.from(word, "latin1"), 0]; }
export function phraseRecord(no, toks) { return [...be16(no), ...toks.flatMap(be16), 0, 0]; }

/**
 * words: array of word strings (the token stream). Returns the dictionaries
 * and the compressed text.
 */
export function compress(words, { minLen = 4, maxLen = 12, maxPhrases = 65535 } = {}) {
  const dict = new Map(), list = [];
  const ids = words.map((w) => {
    if (!dict.has(w)) { list.push(w); dict.set(w, list.length); }
    return dict.get(w);
  });
  if (list.length >= 0xff00) throw new Error("too many words for 2-byte tokens below 0xFF00");
  // stream: positive = word token, negative = phrase id
  let stream = ids.slice();
  const phrases = []; // arrays of word tokens
  for (let n = maxLen; n >= minLen && phrases.length < maxPhrases; n--) {
    // count non-overlapping occurrences of every n-gram of plain word tokens
    const seen = new Map();
    for (let i = 0; i + n <= stream.length; i++) {
      let ok = true;
      for (let j = 0; j < n; j++) if (stream[i + j] < 0) { ok = false; i += j; break; }
      if (!ok) continue;
      const key = stream.slice(i, i + n).join(",");
      const s = seen.get(key);
      if (!s) seen.set(key, { c: 1, end: i + n });
      else if (i >= s.end) { s.c++; s.end = i + n; }
    }
    // keep phrases that pay for their record: each use saves 2n-3 bytes, the record costs 2n+4
    const pick = [...seen].filter(([, s]) => s.c * (2 * n - 3) > 2 * n + 4)
      .sort((a, b) => b[1].c - a[1].c).slice(0, maxPhrases - phrases.length);
    if (!pick.length) continue;
    const replace = (keys) => {
      const pid = new Map(keys.map((k, i) => [k, phrases.length + i + 1]));
      const next = [], uses = new Map();
      for (let i = 0; i < stream.length;) {
        if (i + n <= stream.length && stream[i] > 0) {
          const key = stream.slice(i, i + n).join(",");
          const p = pid.get(key);
          if (p && !key.includes("-")) { next.push(-p); uses.set(key, (uses.get(key) ?? 0) + 1); i += n; continue; }
        }
        next.push(stream[i++]);
      }
      return { next, uses };
    };
    // overlaps between different phrases can leave some used too rarely: drop those and redo
    let keys = pick.map(([k]) => k), r = replace(keys);
    const kept = keys.filter((k) => (r.uses.get(k) ?? 0) * (2 * n - 3) > 2 * n + 4);
    if (kept.length < keys.length) r = replace((keys = kept));
    for (const k of keys) phrases.push(k.split(",").map(Number));
    stream = r.next;
  }
  const text = stream.flatMap((t) => (t > 0 ? be16(t) : [0xff, ...be16(-t)]));
  const wordDict = list.flatMap((w, i) => wordRecord(i + 1, w));
  const phraseDict = phrases.flatMap((p, i) => phraseRecord(i + 1, p));
  return { list, phrases, text: Uint8Array.from(text), wordDict: Uint8Array.from(wordDict), phraseDict: Uint8Array.from(phraseDict) };
}

export function decompress({ list, phrases, text }) {
  const out = [];
  for (let i = 0; i < text.length;) {
    if (text[i] === 0xff) {
      for (const t of phrases[((text[i + 1] << 8) | text[i + 2]) - 1]) out.push(list[t - 1]);
      i += 3;
    } else { out.push(list[((text[i] << 8) | text[i + 1]) - 1]); i += 2; }
  }
  return out;
}

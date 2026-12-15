// Phrases of non-search terms ("of the", ", and") for encode()'s opt.phrases.
// Picked by pair merging: join the most frequent adjacent pair of direct terms,
// again and again, as digram coders of the 1970s-80s did. A phrase never
// crosses a search word, a spacing flip or a verse end, so search is unchanged.
import { tokenize } from "./corpus.js";
import { VMARK } from "./encode.js";

/**
 * corpus: parseVPL output. isSearch(t): true for search words.
 * Returns up to maxMerges [{parts, count}] in the order they were made; the
 * first n are the phrase list for n phrases. wordsOnly: punctuation also
 * breaks runs. verseMarks: a verse mark (encode.js VMARK) opens every verse
 * that does not open a chapter, and may end a phrase (". VMARK"); a chapter
 * start breaks runs.
 */
export function pickPhrases(corpus, isSearch, maxMerges, { wordsOnly = false, verseMarks = false } = {}) {
  const vocab = [], id = new Map();
  const sym = (t) => { if (!id.has(t)) { id.set(t, vocab.length); vocab.push([t]); } return id.get(t); };
  const seq = [];
  const barrier = () => { if (seq[seq.length - 1] !== -1) seq.push(-1); };
  corpus.verses.forEach((v, vi) => {
    const pv = corpus.verses[vi - 1];
    const chapter = !pv || pv.book !== v.book || pv.chapter !== v.chapter;
    if (verseMarks && !chapter) { seq.push(sym(VMARK)); seq.push(-1); } else barrier();
    for (const { t, flip } of tokenize(v.text)) {
      if (isSearch(t) || flip || (wordsOnly && !/^[A-Za-z]/.test(t))) { if (seq[seq.length - 1] !== -1) seq.push(-1); continue; }
      seq.push(sym(t));
    }
    if (!verseMarks) barrier();
  });
  barrier();
  const s = Int32Array.from(seq);
  let len = s.length;
  const merges = [];
  const cap = vocab.length + maxMerges;
  const counts = new Uint32Array(cap * cap);
  for (let m = 0; m < maxMerges; m++) {
    const touched = [];
    for (let i = 0; i + 1 < len; i++) {
      const a = s[i], b = s[i + 1];
      if (a < 0 || b < 0) continue;
      const k = a * cap + b;
      if (counts[k]++ === 0) touched.push(k);
    }
    let best = -1, bc = 0;
    for (const k of touched) { if (counts[k] > bc || (counts[k] === bc && k < best)) { bc = counts[k]; best = k; } counts[k] = 0; }
    if (bc < 2) break;
    const a = Math.floor(best / cap), b = best % cap, n = vocab.length;
    vocab.push([...vocab[a], ...vocab[b]]);
    merges.push({ parts: vocab[n], count: bc });
    let w = 0;
    for (let i = 0; i < len; i++) {
      if (i + 1 < len && s[i] === a && s[i + 1] === b) { s[w++] = n; i++; } else s[w++] = s[i];
    }
    len = w;
  }
  return merges;
}

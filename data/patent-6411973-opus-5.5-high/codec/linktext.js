// Term-level model of the "linked text" in US 5,153,831 (Yianilos, filed
// 1990-05-29, the compression patent incorporated by reference into
// US 6,411,973). Every occurrence of a lexicon ("search") word is stored as a
// number instead of the word:
//
//   type 2  +d    the next occurrence of the same word is d entries further on
//   type 1  -r    this is the last occurrence; the word is lexicon row r
//   type 3        lexicon row r stores the position of the word's first entry
//   type 4  +d/r  a type 2 entry that also carries the row, so reading does
//                 not have to walk the whole chain (claims 10 and 22)
//
// Words that are not lexicon words are encoded directly (FIG. 3), or moved to
// a separate master-subfile with a place holder for each lexicon word (FIG. 4).
//
// Positions are 0-based here. figure() turns a structure into the 1-based
// numbers the patent drawings print.

export const WORD_RE = /[A-Za-z]+(?:['-][A-Za-z]+)*'?|\S/g;

/** Split text into terms: words (with apostrophes or internal hyphens) and single symbols. */
export function terms(text) {
  return text.match(WORD_RE) ?? [];
}

/**
 * Build the linked structure.
 * @param {string[]} words   the text as terms
 * @param {object}   opt
 * @param {(t:string)=>boolean} [opt.isSearch]  which terms are lexicon words (default: all, FIG. 2)
 * @param {string[]} [opt.lexicon]  row order of the lexicon (default: sorted)
 * @param {boolean}  [opt.split]     FIG. 4: search-subfile + master-subfile
 * @param {number}   [opt.shortcutEvery]  add a type 4 row signal every n-th occurrence (0 = never)
 */
export function link(words, opt = {}) {
  const isSearch = opt.isSearch ?? (() => true);
  const split = !!opt.split;
  const every = opt.shortcutEvery ?? 0;

  // Which entries of which file stand for lexicon words.
  const master = [];        // split: direct terms and place holders
  const file = [];          // the text-file, or the search-subfile when split
  const slots = new Map();  // term -> positions in `file`
  for (const w of words) {
    if (isSearch(w)) {
      if (split) master.push({ hold: true });
      if (!slots.has(w)) slots.set(w, []);
      slots.get(w).push(file.length);
      file.push(null);
    } else if (split) {
      master.push({ term: w });
    } else {
      file.push({ term: w });
    }
  }

  const rows = opt.lexicon ? [...opt.lexicon] : [...slots.keys()].sort();
  for (const t of slots.keys()) if (!rows.includes(t)) throw new Error(`lexicon order is missing "${t}"`);
  const lexicon = rows.map((term) => ({ term, first: slots.get(term)?.[0] ?? -1 }));

  rows.forEach((term, row) => {
    const at = slots.get(term) ?? [];
    at.forEach((p, k) => {
      const last = k === at.length - 1;
      const e = last ? { row } : { next: at[k + 1] - p };
      if (!last && every && (k + 1) % every === 0) e.row = row; // type 4
      file[p] = e;
    });
  });

  return split ? { lexicon, search: file, master } : { lexicon, text: file };
}

/** The file that holds the link chains. */
const chains = (s) => s.search ?? s.text;

/** Follow links from entry i until a row signal (type 1 or 4). */
export function resolve(s, i) {
  const f = chains(s);
  let hops = 0;
  for (;;) {
    const e = f[i];
    if (e.row !== undefined) return { row: e.row, hops };
    i += e.next;
    hops++;
  }
}

/** Read mode: rebuild the whole term sequence. Returns terms and total hops. */
export function read(s) {
  const out = [];
  let hops = 0;
  const word = (i) => {
    const r = resolve(s, i);
    hops += r.hops;
    return s.lexicon[r.row].term;
  };
  if (s.master) {
    let k = 0;
    for (const e of s.master) out.push(e.hold ? word(k++) : e.term);
  } else {
    s.text.forEach((e, i) => out.push(e.term ?? word(i)));
  }
  return { terms: out, hops };
}

/** Search mode: every position in the chain file that stands for `term`. */
export function search(s, term) {
  const row = s.lexicon.findIndex((x) => x.term === term);
  if (row < 0) return [];
  const f = chains(s);
  const at = [];
  for (let i = s.lexicon[row].first; i >= 0; ) {
    at.push(i);
    const e = f[i];
    if (e.next === undefined) break;
    i += e.next;
  }
  return at;
}

/** Claims 5, 6, 9: occurrences of a and b within `dist` entries of each other. */
export function near(s, a, b, dist) {
  const pa = search(s, a), pb = search(s, b);
  const hits = [];
  let j = 0;
  for (const p of pa) {
    while (j < pb.length && pb[j] < p - dist) j++;
    for (let k = j; k < pb.length && pb[k] <= p + dist; k++) hits.push([p, pb[k]]);
  }
  return hits;
}

/** The structure as the patent drawings print it (1-based). */
export function figure(s) {
  const num = (e) => (e.term !== undefined ? e.term : e.hold ? "*" : e.next !== undefined ? (e.row !== undefined ? `${e.next}/${-(e.row + 1)}` : e.next) : -(e.row + 1));
  const fig = { lexicon: s.lexicon.map((x, r) => [r + 1, x.term, x.first + 1]) };
  if (s.master) {
    fig.search = s.search.map(num);
    fig.master = s.master.map(num);
  } else {
    fig.text = s.text.map(num);
  }
  return fig;
}

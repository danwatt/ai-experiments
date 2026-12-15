// IBM, US 4,803,651 "Method for encoding and decoding acyclic, linked-list data
// structures for efficient storage, retrieval and searching".
// A parenthesized list (or an outline turned into one) is split into
//   E: the shape, as 2-bit symbols  0 = ")"  1 = blank  2 = "("  3 = atom
//   A: the atoms (words) in order.
// This follows the FIG. 7 program (CANONIC + ETREE/ADDTO), the rule that
// produced the FIG. 8 runs.

export const RP = 0, BLANK = 1, LP = 2, ATOM = 3;

/** Collapse blanks, drop blanks next to parentheses, trim. */
export const canonic = (r) => r.replace(/ +/g, " ").replace(/ ?([()]) ?/g, "$1").trim();

export function etree(r) {
  const E = [], A = [];
  let ab = "", lc = null;
  const add = (cd) => {
    if ((lc === RP || lc === ATOM) && cd !== RP) E.push(BLANK); // step E5
    E.push(cd);
    lc = cd;
  };
  const flush = () => { if (ab) { add(ATOM); A.push(ab); ab = ""; } };
  for (const c of canonic(r)) {
    if (c === "(") { flush(); add(LP); }
    else if (c === ")") { flush(); add(RP); }
    else if (c === " ") flush();
    else ab += c;
  }
  flush();
  return { E, A };
}

export function dtree(E, A) {
  let i = 0;
  return E.map((s) => (s === RP ? ")" : s === BLANK ? " " : s === LP ? "(" : A[i++])).join("");
}

/** Pack WS symbols per word, first symbol in the most significant bit pair; last word zero-padded. */
export function pack(E, ws = 4) {
  const words = [];
  for (let k = 0; k < E.length; k += ws) {
    let w = 0;
    for (let j = 0; j < ws; j++) w = w * 4 + (E[k + j] ?? 0);
    words.push(w);
  }
  return words;
}

export function unpack(words, ns, ws = 4) {
  const E = [];
  for (let k = 0; k < ns; k++) {
    const j = k % ws;
    E.push(Math.floor((words[Math.floor(k / ws)] % 4 ** (ws - j)) / 4 ** (ws - j - 1)));
  }
  return E;
}

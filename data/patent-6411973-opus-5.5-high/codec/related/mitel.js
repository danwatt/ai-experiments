// Mitel, US 5,383,121 "Method of providing computer generated dictionary and
// for retrieving natural language phrases therefrom".
// Strings become lists of token numbers; token characters are packed into one
// buffer, reusing a token wherever it already occurs (also across two
// neighbours). Optional per-reference flags restore case and simple
// punctuation so "Forever", "(forever)" and "forever." share one token.

/** Split on runs of spaces; optional flags strip case, brackets and a trailing period. */
export function split(s, { flags = false } = {}) {
  return s.split(/ +/).filter(Boolean).map((t) => {
    if (!flags) return { t, f: 0 };
    let f = 0;
    if (t.length > 1 && t[0] === "(") { f |= 1; t = t.slice(1); }
    if (t.length > 1 && t.endsWith(".")) { f |= 4; t = t.slice(0, -1); }
    if (t.length > 1 && t.endsWith(")")) { f |= 2; t = t.slice(0, -1); }
    const letters = t.replace(/[^A-Za-z]/g, "");
    if (letters.length > 1 && letters === letters.toUpperCase()) { f |= 16; t = t.toLowerCase(); }
    else if (/^[A-Z]/.test(t) && t.slice(1) === t.slice(1).toLowerCase()) { f |= 8; t = t.toLowerCase(); }
    return { t, f };
  });
}

export function unsplit(refs) {
  return refs.map(({ t, f }) => {
    if (f & 16) t = t.toUpperCase();
    else if (f & 8) t = t[0].toUpperCase() + t.slice(1);
    if (f & 2) t += ")";
    if (f & 4) t += ".";
    if (f & 1) t = "(" + t;
    return t;
  }).join(" ");
}

/**
 * Build the dictionary for one table of strings.
 * Returns token ids (alphabetical), the reference file (index at `base`, then
 * the token lists), the packed buffer and the (location, length) table.
 */
export function build(strings, { base = 0, flags = false } = {}) {
  const lists = strings.map((s) => split(s, { flags }));
  const tokens = [...new Set(lists.flat().map((r) => r.t))].sort();
  const id = new Map(tokens.map((t, i) => [t, i]));
  const n = strings.length;
  const R = [n];
  let pos = base + 1 + 2 * n;
  for (const l of lists) { R.push(pos, l.length); pos += l.length; }
  for (const l of lists) for (const r of l) R.push(id.get(r.t));
  const refFlags = lists.flat().map((r) => r.f);
  const { buffer, table } = pack(tokens);
  return { tokens, id, R, refFlags, buffer, table, base };
}

/** Longest first (ties alphabetical); reuse a token found anywhere in the buffer, else append it. */
export function pack(tokens) {
  const order = tokens.map((t, i) => i).sort((a, b) => tokens[b].length - tokens[a].length || (tokens[a] < tokens[b] ? -1 : 1));
  let buffer = "";
  const table = new Array(tokens.length);
  for (const i of order) {
    const t = tokens[i];
    let at = buffer.indexOf(t);
    if (at < 0) { at = buffer.length; buffer += t; }
    table[i] = [at, t.length];
  }
  return { buffer, table };
}

/** Retrieve string i (0-based) of a table. */
export function retrieve(d, i) {
  const at = (p) => d.R[p - d.base];
  const pos = at(d.base + 1 + 2 * i), cnt = at(d.base + 2 + 2 * i);
  const words = [];
  for (let j = 0; j < cnt; j++) {
    const [loc, len] = d.table[at(pos + j)];
    words.push(d.buffer.slice(loc, loc + len));
  }
  return words.join(" ");
}

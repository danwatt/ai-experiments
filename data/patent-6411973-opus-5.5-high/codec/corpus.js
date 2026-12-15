// KJV verse-per-line text (eBible.org eng-kjv2006 VPL) to tokens.
import { WORD_RE } from "./linktext.js";

/** Symbols that attach to the word before them (no space). */
export const CLOSERS = new Set([".", ",", ";", ":", "?", "!", ")"]);

/**
 * The text this experiment compresses: brackets around translators' italics
 * and paragraph marks dropped, æ spelled ae, curly apostrophes made straight,
 * single spaces. A 1989 hand-held showed plain upper/lower case ASCII.
 */
export function normalize(s) {
  return s
    .replace(/[[\]¶]/g, "")
    .replace(/æ/g, "ae")
    .replace(/Æ/g, "Ae")
    .replace(/’/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Parse "GEN 1:1 In the beginning ..." lines. */
export function parseVPL(txt) {
  const books = [];
  const verses = [];
  for (const line of txt.split(/\r?\n/)) {
    const m = /^(\w{3}) (\d+):(\d+) (.*)$/.exec(line);
    if (!m) continue;
    const [, code, c, v, body] = m;
    let b = books[books.length - 1];
    if (!b || b.code !== code) books.push((b = { code, chapters: [] }));
    const ch = +c;
    while (b.chapters.length < ch) b.chapters.push(0);
    b.chapters[ch - 1]++;
    verses.push({ book: books.length - 1, chapter: ch, verse: +v, text: normalize(body) });
  }
  return { books, verses };
}

/**
 * Tokens of one verse. `flip` marks a token whose spacing differs from the
 * default rule (space before every token except closers, the first token,
 * and the token after "(").
 */
export function tokenize(text) {
  const out = [];
  const re = new RegExp(WORD_RE.source, "g");
  let m, prev = null;
  while ((m = re.exec(text))) {
    const t = m[0];
    const spaced = m.index > 0 && text[m.index - 1] === " ";
    out.push({ t, flip: spaced !== defaultSpace(prev, t) });
    prev = t;
  }
  return out;
}

export function defaultSpace(prev, t) {
  return prev !== null && !CLOSERS.has(t) && prev !== "(";
}

/** Inverse of tokenize. */
export function detokenize(toks) {
  let s = "", prev = null;
  for (const { t, flip } of toks) {
    if (defaultSpace(prev, t) !== !!flip) s += " ";
    s += t;
    prev = t;
  }
  return s;
}

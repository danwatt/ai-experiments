// Brother, US 4,799,191 "Memory saving electronic dictionary system for
// spell checking based on noun suffix". Regular plurals and possessives are
// not stored; a noun's block says which suffix it takes.
//   B1: plural adds "s"   B2: plural adds "es"   B3: other singulars   B4: plurals of B3

export function makeDict({ B1 = [], B2 = [], B3 = [], B4 = [], other = [] }) {
  return { B1: new Set(B1), B2: new Set(B2), B3: new Set(B3), B4: new Set(B4), other: new Set(other) };
}

const singular = (d, w) => d.B1.has(w) || d.B2.has(w) || d.B3.has(w);
const plural = (d, w) =>
  (w.endsWith("s") && d.B1.has(w.slice(0, -1))) || (w.endsWith("es") && d.B2.has(w.slice(0, -2))) || d.B4.has(w);

/** true = accept, false = flag. FIG. 5's step 17 YES branch goes to "display" as the text says. */
export function check(d, w) {
  w = w.toLowerCase();
  if (d.other.has(w) || singular(d, w) || plural(d, w)) return true;
  if (!w.includes("'")) return false;
  if (w.endsWith("'s")) return w.endsWith("s's") ? false : singular(d, w.slice(0, -2));
  if (w.endsWith("s'")) return plural(d, w.slice(0, -1));
  return false;
}

/**
 * Sort a plain vocabulary into the blocks: a word whose "+s" or "+es" form is
 * also in the vocabulary goes to B1/B2 and the plural is no longer stored;
 * possessives ('s, s') are derived too. Without a part-of-speech list every
 * such pair is treated as a noun, so this is an upper bound on the saving.
 */
export function fromVocabulary(words) {
  const v = new Set(words.map((w) => w.toLowerCase()));
  const B1 = [], B2 = [], derived = new Set();
  for (const w of v) {
    if (w.includes("'")) continue;
    if (v.has(w + "s")) { B1.push(w); derived.add(w + "s"); }
    else if (v.has(w + "es")) { B2.push(w); derived.add(w + "es"); }
  }
  const d = makeDict({ B1, B2 });
  for (const w of v) if (w.includes("'") && check(d, w)) derived.add(w);
  d.other = new Set([...v].filter((w) => !derived.has(w) && !d.B1.has(w) && !d.B2.has(w)));
  return { dict: d, vocabulary: v.size, stored: v.size - derived.size, derived: derived.size };
}

// Direct phrases: runs of non-search terms coded once, read back as separate tokens.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseVPL } from "../codec/corpus.js";
import { encode } from "../codec/encode.js";
import { LinkedText } from "../codec/reader.js";
import { STOP } from "../codec/stopwords.js";

const VPL = `GEN 1:1 In the beginning God created the heaven and the earth.
GEN 1:2 And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.
GEN 1:3 And God said, Let there be light: and there was light.
PSA 23:1 The LORD is my shepherd; I shall not want.`;

test("phrases of direct terms round-trip and never swallow a search word", () => {
  const corpus = parseVPL(VPL);
  const plain = encode(corpus, { mode: "inline", stop: STOP });
  const phrases = [["of", "the"], [",", "and"], ["and", "the"], ["upon", "the"], ["the"]].filter((p) => p.length > 1);
  const r = encode(corpus, { mode: "inline", stop: STOP, phrases });
  assert.ok(r.stats.directEntries < plain.stats.directEntries);
  assert.equal(r.stats.linkedEntries, plain.stats.linkedEntries);
  const lt = new LinkedText(r.bytes);
  corpus.verses.forEach((v, i) => assert.equal(lt.readVerse(i).text, v.text));
  // search is unchanged: "earth" still has both occurrences on its chain
  assert.equal(lt.occurrences(lt.row("earth")).length, 2);
});

// Paged bit format: round trip, locate, search, case folding.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseVPL } from "../codec/corpus.js";
import { VMARK } from "../codec/encode.js";
import { encodePaged } from "../codec/paged.js";
import { PagedText } from "../codec/pagedreader.js";
import { STOP } from "../codec/stopwords.js";
import { huffLengths, huffTable, BitWriter, BitReader, writeSym, readSym, decoderFor, writeTrunc, readTrunc } from "../codec/bits.js";

const VPL = `GEN 1:1 In the beginning God created the heaven and the earth.
GEN 1:2 And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.
GEN 1:3 And God said, Let there be light: and there was light.
GEN 2:1 Thus the heavens and the earth were finished, and all the host of them.
GEN 2:2 And on the seventh day God ended his work which he had made. Earth was still. EARTH (shouted).
PSA 1:1 The LORD is my shepherd; I shall not want. The Lord God.
PSA 1:2 He maketh me to lie down in green pastures: he leadeth me beside the still waters. Light! light.
PSA 2:1 The earth is the LORD's, and the fulness thereof; God's earth.`;

test("canonical Huffman and truncated binary round trip", () => {
  const counts = [5, 0, 1, 1, 12, 3, 0, 7];
  const t = huffTable(huffLengths(counts), counts);
  const w = new BitWriter();
  const msg = [0, 2, 3, 4, 5, 7, 4, 4, 0];
  for (const s of msg) writeSym(w, t, s);
  for (let range = 1; range < 20; range++) for (let v = 0; v < range; v++) writeTrunc(w, v, range);
  const r = new BitReader(w.finish());
  const d = decoderFor(t.lengths);
  assert.deepEqual(msg.map(() => readSym(r, d)), msg);
  for (let range = 1; range < 20; range++) for (let v = 0; v < range; v++) assert.equal(readTrunc(r, range), v);
});

for (const [name, opt] of [
  ["order 0, byte lexicon", { contexts: 0, lexicon: "bytes" }],
  ["contexts, packed lexicon", { contexts: Infinity, lexicon: "packed" }],
  ["case folding, tiny pages", { contexts: 8, lexicon: "packed", caseFold: true, pageBytes: 16 }],
  ["joint distance codes, tiny pages", { contexts: "auto", lexicon: "packed", caseFold: true, pageBytes: 16, joint: true }],
]) {
  test(`paged: ${name}`, () => {
    const corpus = parseVPL(VPL);
    const phrases = [[".", VMARK], [":", VMARK], [",", "and"]];
    const r = encodePaged(corpus, { stop: STOP, phrases, shortcutEvery: 3, ...opt });
    const lt = new PagedText(r.bytes);
    assert.equal(lt.verseCount, corpus.verses.length);
    corpus.verses.forEach((v, i) => {
      assert.equal(lt.readVerse(i).text, v.text, `${v.book} ${v.chapter}:${v.verse}`);
      assert.equal(lt.locate(v.book, v.chapter, v.verse).p, lt.verseStart[i]);
    });
    assert.equal(lt.locate(0, 1, 4), null);
    assert.equal(lt.versesIn(0, 2), 2);
    // every form of earth, then each hit's verse
    const rows = [...new Set(lt.level1("earth").map((f) => lt.row(f)))];
    const ids = rows.flatMap((x) => lt.occurrences(x)).sort((a, b) => a - b);
    assert.equal(ids.length, 7);
    const { refs } = lt.refsAt(ids);
    assert.deepEqual(refs.map((x) => `${x.b}.${x.c}.${x.v}`), ["0.1.1", "0.1.2", "0.2.1", "0.2.2", "0.2.2", "1.2.1", "1.2.1"]);
    for (const id of ids) assert.equal(lt.resolve(id).word.toLowerCase().startsWith("earth"), true);
    if (opt.caseFold) {
      assert.equal(lt.rowsOf("earth").length, 1); // earth, Earth, EARTH share a row
      assert.equal(lt.level1("lord").length, 2);  // LORD (with Lord, lord) and LORD's
      assert.ok(r.stats.caseExceptions > 0);
      assert.ok(r.stats.pages > 4); // many pages, so links cross pages
    }
  });
}

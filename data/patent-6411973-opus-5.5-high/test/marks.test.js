// Boundary marks: no verse index; chapter marks linked to the next chapter
// mark, verse marks as direct terms that may end a phrase.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseVPL } from "../codec/corpus.js";
import { encode, VMARK } from "../codec/encode.js";
import { LinkedText } from "../codec/reader.js";
import { STOP } from "../codec/stopwords.js";

const VPL = `GEN 1:1 In the beginning God created the heaven and the earth.
GEN 1:2 And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.
GEN 1:3 And God said, Let there be light: and there was light.
GEN 2:1 Thus the heavens and the earth were finished, and all the host of them.
GEN 2:2 And on the seventh day God ended his work which he had made.
PSA 1:1 The LORD is my shepherd; I shall not want.
PSA 1:2 He maketh me to lie down in green pastures: he leadeth me beside the still waters.
PSA 2:1 The earth is the LORD's, and the fulness thereof.`;

test("marks replace the verse index and find every verse", () => {
  const corpus = parseVPL(VPL);
  const phrases = [[".", VMARK], [":", VMARK], [",", "and"]];
  const table = encode(corpus, { mode: "inline", stop: STOP, phrases });
  const r = encode(corpus, { mode: "inline", stop: STOP, phrases, markers: true });
  assert.equal(r.sizes.index, undefined);
  assert.equal(r.stats.linkedEntries, table.stats.linkedEntries);
  assert.equal(r.stats.chapterMarks, 4);
  assert.equal(r.stats.verseMarks, 4);
  assert.equal(r.stats.verseMarksInPhrase, 4); // each verse before a verse mark ends with "."
  const lt = new LinkedText(r.bytes);
  assert.ok(lt.markers);
  assert.equal(lt.verseCount, corpus.verses.length);
  corpus.verses.forEach((v, i) => {
    assert.equal(lt.readVerse(i).text, v.text);
    const b = v.book;
    const loc = lt.locate(b, v.chapter, v.verse);
    assert.equal(loc.p, lt.verseStart[i], `${v.book} ${v.chapter}:${v.verse}`);
    assert.deepEqual(lt.refs[i], [b, v.chapter, v.verse]);
  });
  assert.equal(lt.locate(0, 1, 4), null);
  assert.equal(lt.locate(0, 3, 1), null);
  assert.equal(lt.versesIn(0, 1), 3);
  assert.equal(lt.versesIn(1, 2), 1);
  // reading on from a verse crosses chapter and book starts
  assert.equal(lt.readAt(lt.locate(0, 1, 3).p).boundary, "chapter");
  assert.equal(lt.readAt(lt.locate(0, 1, 2).p).boundary, "verse");
  assert.equal(lt.readAt(lt.locate(1, 2, 1).p).boundary, "end");
  // search hits placed by chapter links and verse marks
  const occ = lt.occurrences(lt.row("earth"));
  const { refs } = lt.refsAt(occ);
  assert.deepEqual(refs.map((x) => [x.b, x.c, x.v]), [[0, 1, 1], [0, 1, 2], [0, 2, 1], [1, 2, 1]]);
});

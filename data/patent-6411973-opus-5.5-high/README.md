# US 6,411,973: rebuilding the hand-held Bible's text compression

An experiment to recreate the compression behind US 6,411,973 and the
patents around it, starting from the patent text alone.

## What the patent family says

US 6,411,973, *Method for facilitating user access to stored information in
an electronic text* (Peter N. Yianilos, Franklin Electronic Publishers), issued
2002-06-25 and claims the search/read user interface of a hand-held King
James Bible. Its compression appears only as a microfiche listing: Appendix A,
6 microfiche, 311 frames, including a 92-page "Primary Compression Method
Listing" mostly in C. The printed patent does not describe the method.

Parent case text (continuation chain):

| Application | Filed | Status |
| --- | --- | --- |
| 07/529,867 | 1990-05-29 | abandoned; "User Interface For Electronic Text" |
| 08/153,869 | 1993-11-16 | continuation of 07/529,867, abandoned |
| 08/497,636 | 1995-06-30 | continuation of 08/153,869 |
| 08/767,220 | 1996-12-16 | continuation of 08/497,636: **US 6,411,973** |
| 08/036,622 | 1993-03-24 | divisional of 07/529,867, abandoned |
| 08/395,160 | 1995-02-27 | continuation of 08/036,622: US 5,640,552 (multi-level search) |
| 07/529,868 | 1990-05-29 | companion, same day: **US 5,153,831 "Electronic text"** |

The method is in the companion application filed the same day,
07/529,868, which issued as **US 5,153,831 "Electronic text"** (1992-10-06)
and is incorporated by reference. It carries the same 311-frame microfiche
and describes the scheme with three worked examples (FIGS. 2-4):

* a **lexicon-file** holds each search word once, with the position of its
  first occurrence (type 3 linking signal);
* the **text-file** holds a number for every occurrence of a search word: the
  distance to the same word's next occurrence (type 2), or, for the last one,
  the word's lexicon row (type 1, printed as a negative number);
* non-search words and punctuation are coded directly (FIG. 3), or kept in a
  separate master-subfile with a place holder per search word (FIG. 4);
* reading a word means walking its chain to the end; an optional type 4
  signal repeats the row every ~1000th occurrence so reading "LORD" or "God"
  does not walk thousands of links (claims 10, 22);
* link distances are counted in bytes, not words.

So the text is its own inverted index: search follows the same links that
reading does.

## Findings

* `codec/linktext.js` reproduces FIGS. 2, 3 and 4 exactly from the example
  text ("Peter Piper ...") and the lexicon row order the drawings use.
* The drawings contain two slips (see `test/figures.test.js`):
  FIG. 2 gives OF's text location as 17 (its second occurrence) instead of 6,
  which would make a search for OF miss its first occurrence;
  FIG. 4's search-subfile starts `7 7` where the gaps are `6 6`, so as printed
  the first word decodes as PIPER instead of PETER.
* At full scale (`codec/encode.js`, KJV, 31,102 verses, 4,143,995 bytes of
  plain text) every verse and every search chain round-trips. See
  `data/results.json` and `data/analysis.json` for sizes.

## What we had to invent

The patents leave the byte formats to the microfiche ("encoding techniques for
words and numbers which are not part of this invention"). Our choices, all in
`codec/encode.js`:

* byte-aligned prefix codes whose first byte selects the entry class (direct
  word, forward link, last-occurrence row, shortcut) and length (1-4 bytes),
  with the 256 first-byte values split to minimise size;
* layout relaxation: entry lengths depend on byte distances and vice versa,
  so sizes are grown until stable, as an assembler sizes branches;
* a sorted, front-coded lexicon in blocks of 16 with LEB128 first-occurrence
  offsets;
* a verse index: one 32-bit offset per chapter, one LEB128 length per verse;
* the non-search word list (`codec/stopwords.js`).

## Related patents, rebuilt

`scripts/fetch_patents.py` follows citations one hop out from US 6,411,973,
US 5,153,831 and US 5,640,552 (182 pages). The ones that describe a storage
method were read in full, tables and drawings included (Google Patents drops
the `<pre>` tables from its text, so they were read from the HTML and the
patent PDFs). Each method is in `codec/related/`, tested against the
patent's printed examples, or against values worked out from them, in
`test/related.test.js`, and run on the KJV by `scripts/related_kjv.js`, which
checks that each one decodes back.

| Patent | Relation | Method | KJV result |
| --- | --- | --- | --- |
| US 4,597,057 (1981) | cited by 5,153,831 | 4-bit nibble strings: 80 + 512 word dictionary, prefix/suffix tables, letter tables keyed by the previous letter | 1,430,428 B (34.5%) incl. 4,843 B of tables |
| US 4,803,651 (IBM) | cited by 5,153,831 | 2-bit structure code + list of atoms | FIG. 8 runs reproduce; nothing to nest in flat text |
| US 4,450,520 | cited by 5,153,831 | search hardware (character-matcher ring) | not built: not storage |
| US 4,799,191 (Brother) | cited by 6,411,973 | noun blocks; regular plurals/possessives derived | 11,486 of 12,828 words stored |
| US 5,383,121 (Mitel) | cites 5,153,831 | token lists + overlapping token buffer | 2,751,145 B (66.4%) |
| US 5,704,060 (Del Monte) | cites 5,153,831 | Table 7 bit lists, block-compressed terms, Huffman metacodes | verse index 456,935 B; positional 950,528 B |
| US 5,701,459 / 5,717,912 (Novell) | cite 5,153,831 | granule lists: delta, run, bit fragment, absolute | verse index 399,059 B |
| US 5,913,209 (Novell) | cites 5,153,831 | remap granules after deletions | Tables 6-13 reproduce |
| US 6,898,605 (Snap-On) | cites 5,640,552 | 2-byte word tokens, FF + 2-byte phrase tokens | 1,789,611 B (43.2%), 23,788 phrases |
| US 7,730,088 (IBM) | cites 5,153,831 | XML structure tree, encrypted + Huffman values | not built: XML only, no byte layout |

For comparison: the FIG. 3 linked text is 1,389,168 B (33.5%) and searches
itself; a LEB128 index of the same words is 392,979 B by verse and 587,314 B
by position.

Findings:

* The 1981 nibble coder is the strongest neighbour: about the same size as
  the linked text, which also carries its search index. 82% of KJV words come
  from its 587 dictionary entries. The patent claims "better than two to one";
  on the KJV it is 2.9 to 1.
* Novell's codec as first transcribed lost granules on 45 KJV word lists. The
  cause is rule 9.2: read as "span >= 120", a granule exactly 120 past the
  fragment start falls on the last bit of a full fragment that is written
  without it. The printed "> 120" is right. Rule 9.3's printed "Delta > 1"
  is wrong (the prose and example 6 need "== 1").
* Printed slips found while testing: IBM FIG. 8 run 1 drops one symbol from
  the E string (the packed words have it); Mitel's FIG. 3 gives "previous"
  at 5009 and length 9 (should be 5008, 8); Del Monte's Table 10 says
  "-ys to -ies" (means -y) and ".CBS" (means CES).

What we filled in, per patent:

* **4,597,057:** dictionaries and letter tables are not printed: dictionary
  entries are ranked by frequency x nibbles saved, letters by bigram counts of
  stems. Suffixes are decoded innermost first (the printed decoder appends
  them outermost first, wrong for two or more). An affix always carries a
  stem length. Reserved dictionary slots: CAP, ALL CAPS, JOIN (stems over 15
  letters), REPEAT, BYTES. UTF-8 bytes go through BYTES (one em dash).
* **Del Monte:** Table 7's 4-bit maxbits caps differences at 32767, so the
  positional index treats chapters as documents. Block lists are trained by
  FIG. 8 on the lexicon (6 lists x 256). Only two irregular-plural lists
  have printed members; plurals are folded only when Table 10 gives the word
  back. The Huffman-coded text file and its trained tables are not built.
* **Mitel:** field widths are not given: 2-byte token ids plus a flag byte
  per reference, 4 bytes per token (location, length), 5 per verse.
* **Snap-On:** phrase records end in 0x0000 (a lone 0x00 is ambiguous);
  phrases are picked greedily, 12 words down to 4, and kept only if they pay
  for their record.
* **Brother:** with no part-of-speech list, any word whose +s or +es form is
  also in the KJV is treated as a noun, so the saving is an upper bound.

## Phrases of non-search words (idea 8)

`scripts/phrases_kjv.js` joins the most frequent adjacent pair of direct
(non-search) terms, over and over, as digram coders of the 1970s-80s did.
Phrases stay inside a run of direct terms, so they never contain a search
word and every chain is unchanged. `encode()` takes the list as
`opt.phrases`; the reader splits a phrase back into tokens. Results in
`data/phrases.json`:

| Phrases | FIG. 3, byte codes | Huffman direct stream, order 0 | order 1 |
| --- | --- | --- | --- |
| 0 | 1,389,168 | 567,426 | 412,422 |
| 16 | 1,322,246 | 549,388 | 410,120 |
| 64 | 1,309,623 | 538,399 | 406,919 |
| 1024 | 1,300,468 | 512,923 | 390,895 |

With byte codes, 16 phrases (", and", "of the", "in the", ", and the" ...)
save 67 KB and 64 save 80 KB (5.7%); beyond that the extra phrases fall
into 2-byte codes and gain little. Without punctuation in phrases the gain
halves (64 phrases: 1,347,551). Under Huffman coding phrases mostly repeat
what a previous-word context already knows: 21 KB at most with order-1
codes. Phrases are the cheap substitute for context modelling, not an
addition to it.

## Chapter links and verse marks instead of a verse table

With `opt.markers` the file has no verse index (it was 35,859 bytes, plus
1,189 bytes of verses-per-chapter in the book table). The text marks its own
boundaries, one symbol at each:

- a chapter mark at every chapter start, in a code class of its own (one
  first-byte value, 3 bytes), holding the byte distance to the next chapter
  mark: the patent's skip link, applied to chapters. A book start is the
  chapter mark the book table points to (code, chapter count, u32 offset;
  529 bytes for 66 books).
- a verse mark before every other verse, as a direct term. The phrase picker
  (`pickPhrases(..., {verseMarks: true})`) joins it to the punctuation
  ending the verse before (". ¶", ": ¶", ", ¶", "? ¶", "; ¶", "him . ¶"),
  so 29,625 of 29,913 verse marks cost nothing. A verse mark is always the
  last part of its entry, so every verse starts on an entry boundary.

`LinkedText.locate(b, c, v)` uses the book table, `c - 1` chapter links, then
steps through the chapter counting verse marks: 20 links and 589 bytes on
average, at worst 149 links (Psalms 150) and 3,778 bytes (Psalms 119:176).
`refsAt(offsets)` names the verses of search hits the same way in one
forward walk. The file goes from 1,310,443 to 1,282,425 bytes (28,018
saved). `build_kjv.js` checks that every verse is located and every chain
hit placed correctly.

`data/kjv.ltx` (built, not committed) is FIG. 3 with a type 4 row signal every 1000th occurrence,
64 phrases (`build_kjv.js` picks them with `codec/phrases.js`), and these
marks. The page now loads the bit version below.

## Bits instead of bytes (ideas 1, 2, 3, 5, 6)

`codec/paged.js` writes the same linked text (FIG. 3, type 4 every 1000th,
64 phrases, chapter links and verse marks) with codes a 1990 ROM could use
instead of bytes; `codec/pagedreader.js` reads it, and the page loads
`data/kjv.lbt`. `scripts/build_paged.js` adds one idea at a time and
decodes every file back to the KJV, walks every chain from the lexicon,
and locates every verse:

| Step | Bytes |
| --- | --- |
| byte format (above) | 1,282,425 |
| 1 · Huffman codes, links as (pages ahead, number among the page's linked entries), 256-byte pages | 1,135,456 |
| 2 · + a code table per previous symbol, where the table pays for itself (233 of 380) | 1,044,715 |
| 3 · + packed lexicon (Huffman letters, front coding, page pointers) | 1,014,358 |
| 6 · + case folding (12,672 rows; 5,805 occurrences name their shape) | 997,543 |
| + 512-byte pages | **992,975** |

- **Pages.** Each page starts with its entry count and linked-entry count;
  no entry crosses a page end. A link is a Huffman-coded size class of the
  page distance plus extra bits (as deflate later did), then the target's
  number among the linked entries on that page in truncated binary
  (11.5 bits per link on average). Numbering only linked entries, not all
  entries, saved about 40 KB. Entry sizes depend on the layout, so the
  encoder packs with each entry's size under the previous layout, keeps a
  few spare bits per page, and repeats until every page fits; empty page
  ends total 6.9 KB.
- **Context tables.** The page's first entry uses a table over every
  symbol. After that, each previous symbol gets its own table only if it
  saves more bits than the table costs to store (`contexts: "auto"`). One
  table: 1,081,190; all 380: 998,165; the chosen 233: 992,975.
- **Stop list (idea 5).** With bits, a direct word costs 6.0 bits and a
  linked one 13.3. The 158 most frequent words as the stop list would give
  944,274 bytes, but LORD, God, Israel and 59 other words could not be
  searched. Adding 17 frequent words nobody searches for (thereof, away,
  forth, according, again ...) saves only 4 KB, so the page keeps the
  function words.
- **Distance inside the symbol** (`joint: true`). YLK1, an earlier
  rebuild of the same patent, codes a link's distance bucket as part of the
  symbol, in the table chosen by the entry before. Done here, with an escape
  to the page-start table for codes a context lacks, a searchable word costs
  12.8 bits instead of 13.3, but the tables grow from 18.8 to 22.3 KB, fewer
  previous symbols earn a table of their own (206), and because a link's
  code now depends on the layout, pages settle with more spare bits (empty
  page ends 13.7 KB instead of 6.9). Net: 991,391 bytes, 1.6 KB smaller, for
  three times the encode time. Not used.
- **What the pages cost.** Page headers (4.4 KB) and empty page ends
  (6.9 KB) are 11.3 KB. Counting links in linked entries instead of naming a
  page and an entry number would save about 11 KB more, but then a reader
  could not jump to a page. The pages stay: a reader decodes one page per
  hop, from its start, as a ROM reader would.
- **Phrases** matter less once codes depend on the previous symbol: 0
  phrases 995,132, 16 phrases 992,818, 64 phrases 992,975.

Finding a verse: 20 chapter links and 404 entries stepped on average, at
worst 149 links (Psalms 150) and 2,565 entries (Psalms 119:176).

## Run it

Everything runs in Docker.

```sh
docker compose build py
docker compose run --rm py python -I scripts/fetch_patents.py    # ~180 Google Patents pages -> raw/
docker compose run --rm py python -I scripts/extract_patents.py  # -> data/patents.json, raw/text/
scripts/fetch_kjv.sh                                             # eBible.org KJV -> raw/kjv/
docker compose run --rm node node --test 'test/*.test.js'
docker compose run --rm node node scripts/build_kjv.js           # -> data/kjv.ltx, data/results.json
docker compose run --rm node node scripts/analyze_kjv.js         # -> data/analysis.json
docker compose run --rm node node scripts/related_kjv.js         # -> data/related.json (needs results.json)
docker compose run --rm node node scripts/phrases_kjv.js         # -> data/phrases.json
docker compose run --rm node node scripts/build_paged.js         # -> data/kjv.lbt, data/paged.json (needs results.json)
```

`raw/` is gitignored.

## The microfiche

The C listings were filed as microfiche and never printed. USPTO Patent
Center (`patentcenter.uspto.gov/applications/08767220/ifw/docs`) refuses
automated clients, and applications closed before the 2003 image file wrapper
are generally not scanned. Microfiche appendices are viewable at the USPTO
Public Search Facility in Alexandria, VA; copies of file wrappers can be
ordered from the USPTO. Application numbers to ask for: 07/529,868
(US 5,153,831) and 08/767,220 (US 6,411,973).

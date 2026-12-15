# Prompts

- **Model:** claude-opus-5-5
- **Effort:** xhigh
- **Session(s):** fdb2f2a4-c698-4db5-ae9e-8fa167fc08c3
- **Tokens:** input 1018, output 746460, cache read 106475598, cache write 2118912
- **Cost (tokscale estimate):** $49.52

## You

I want to set up a new experiment to study patent 6,411,973. I've looked into this in the past, but I would like to disregard the existing work.

I want to see if we can recreate the compression algorithm as discussed in this patent, as well as any of the cited / cited by patents, as well as Parent Case Text, or any other references to this particular patent. The patent itself points to there being some C code in the application, but that is likely only available in microfilm at the actual patent office.

## Claude

Companion patent 5,153,831 holds the compression description. Reading full text.

![screenshot 1](prompt-assets/001.webp)

![screenshot 2](prompt-assets/002.webp)

![screenshot 3](prompt-assets/003.webp)

![screenshot 4](prompt-assets/004.png)

Writing the fetch/extract scripts that pull every related patent (citations both ways, family, parents) into `raw/` and index them.

![screenshot 5](prompt-assets/005.png)

Now writing the byte-level codec: variable-length codes, link distances counted in bytes as the patent specifies, and a lexicon + verse index.

Fetched 182 patent pages (seeds plus citations both ways), no failures. Writing the extractor and indexing them.

Triage done. Compression-relevant neighbors identified. Spawning parallel readers to pull exact algorithm specs from each candidate patent while I build the full-scale KJV test.

Full KJV round-trips in all three embodiments. First numbers:

![screenshot 6](prompt-assets/006.webp)

## You

I am signed in to the USPTO

## Claude

Checking Patent Center with your session.

![screenshot 7](prompt-assets/007.webp)

## You

I am signed in

## Claude

![screenshot 8](prompt-assets/008.webp)

![screenshot 9](prompt-assets/009.webp)

![screenshot 10](prompt-assets/010.webp)

Writing the page: patent-figure playground first, then the KJV reader/search on the real compressed file, then the size results.

![screenshot 11](prompt-assets/011.webp)

Page loads, and the figure playground works. Now checking the click trace, the KJV reader, and the chart.

![screenshot 12](prompt-assets/012.webp)

The Novell reader finished. Its '459 posting-list codec is fully specified, so it can be compared directly with Yianilos's links on the KJV. Checking the page first.

![screenshot 13](prompt-assets/013.webp)

Porting the Novell '459 posting-list codec. First, reading the agent's reference encoder.

Status: three spec reports done (Del Monte/Mitel/Snap-On/IBM, Novell, and nibble/IBM-outline/Illinois/Brother). Now porting the codecs to JS with tests from the patents' printed or derived vectors.

Writing the related-patent codecs now: Novell and Del Monte modules done; Mitel, Snap-On, the nibble coder and the IBM outline coder next, then tests.

Codecs written for all six schemes. Writing tests from the patents' printed and derived vectors.

All 26 tests pass. Next: a script that runs each scheme over the KJV and writes `data/related.json`.

While the rebuild runs, generating the family-table rows from the script so they carry the measured numbers.

Page section for the related methods added (chart plus an index-size table). Waiting on the KJV rebuild; meanwhile updating sources and README.

Section renders with real numbers. Checking how it looks.

![screenshot 14](prompt-assets/014.webp)

![screenshot 15](prompt-assets/015.webp)

Search mode and the LUKE book-or-word prompt both work. Checking phone width.

![screenshot 16](prompt-assets/016.webp)

Checking the phone layout after the chart fix.

![screenshot 17](prompt-assets/017.webp)

![screenshot 18](prompt-assets/018.webp)

Fixing the citations table, which was 1,200 px wide on a phone. It now wraps, and stacks as one block per patent on small screens.

![screenshot 19](prompt-assets/019.webp)

![screenshot 20](prompt-assets/020.webp)

Tests pass (26/26), page clean in light, dark and phone layouts. Last check of the demo folder contents.

The experiment is built at `data/patent-6411973-opus-5.5-high/`, and all 26 tests pass. I checked the page in the browser in light, dark and phone layouts. Nothing is committed yet.

**The algorithm.** US 6,411,973 claims only the user interface. Its compression is in US 5,153,831 "Electronic text", filed the same day and incorporated by reference. In that scheme each search word is stored once in a lexicon, and every occurrence in the text points to the next one, so the text acts as its own search index.
- My implementation reproduces the patent's FIGS. 2–4 exactly. It also exposed two slips in the drawings: a wrong lexicon entry in FIG. 2, and wrong first values in FIG. 4.
- On the whole King James Bible it comes to 1,389,168 bytes, 33.5% of the plain text. Every verse and every search chain decodes back.
- The search links add 9% over the same word codes without links. A standard positional index would add 46%.
- The byte format is my own design; the patents leave it to the microfiche. The README lists each choice.

**Cited and citing patents.** I rebuilt six methods from their patent text and tested each against the printed examples (or values worked out from them). Every one decodes the full Bible back exactly.

| Patent | Result on the KJV |
| --- | --- |
| US 4,597,057 (1981, 4-bit codes), cited by '831 | 34.5% of plain text, about the same as the linked text, though it has no search |
| Novell 5,701,459, with the 5,913,209 remap after deletions | verse index of 399,059 bytes, about the same as a simple gap-coded index (392,979) |
| Del Monte 5,704,060 | verse index 456,935 bytes; word-position index 950,528 bytes |
| Snap-On 6,898,605 | 43.2% of plain text |
| Mitel 5,383,121 | 66.4%; it was designed for short phone-menu phrases |
| IBM 4,803,651 and Brother 4,799,191 | printed examples reproduce |

- **Not built:** US 4,450,520 is search hardware, not storage. IBM 7,730,088 covers XML only and gives no byte layout.
- **Novell codec bug:** my first version lost occurrences on 45 Bible word lists. The cause was reading the patent's rule 9.2 as "≥ 120"; the printed "> 120" is correct. There is a regression test for it.

**The C source code.** The source is on microfiche (Appendix A: 6 fiche, 311 frames, including a 92-page compression listing), and was never printed. USPTO Patent Center refused the in-app browser even after you signed in (403 and 405 errors). That looks like bot protection, so I did not try to get around it. To check yourself:
1. In your own browser, open Patent Center and look up applications 08/767,220 (this patent) and 07/529,868 (US 5,153,831).
2. Open "Documents & transactions". Applications this old are often not scanned.
3. The fiche itself can be viewed at the USPTO Public Search Facility in Alexandria, VA, or a file-wrapper copy can be ordered.

The [README](README.md) has the full method list, the gaps I filled for each patent, and the commands to re-run everything. The page is [index.html](index.html).

Should I wrap up (generate `prompt.md`, take the landing-page screenshot, add the `demos.js` entry) and commit the demo?

## You

I know when it comes to the KJV, this particular patent did better than this. The device it is deployed to has 1.25MB of memory, and includes some program code as well as a thesarus and a limited dictionary, so the numbers we got here -1.48MB, 1.39MB - could be better. What incremental changes could we make, that would have been somewhat known in the early 90's / late 80's?

## Claude

**Where 1.39 MB goes now:**
- **Text stream, 1,253 KB.** The 600K direct words and punctuation take about 1 byte each. The 314K linked words take about 2.1 bytes each.
- **Lexicon, 97 KB.**
- **Verse index, 36 KB.**

Byte-aligned codes are the big waste. I ran quick entropy estimates on the KJV for the ideas below. They are rough and nothing is built yet.

**Ideas, biggest saving first:**

1. **Bit-level codes with ROM-page links.**
   - Use static canonical Huffman for the direct words and punctuation (Huffman 1952; canonical tables 1964).
   - A link becomes "pages ahead + entry number on that page", with 256-byte pages like bank-switched ROM. Byte addresses would no longer work once codes are bit-sized.
   - The reader decodes at most one page per hop.
   - Estimate: links drop from about 16.5 to 12 bits each. Text goes from 1,253 KB to about 1,010 KB.
2. **Context Huffman.** Switch code tables by the previous token's class, the way CCITT Group 3 fax (1980) switches tables by run colour. "And" after a verse break, "the" after "of" and ", and" all get cheaper.
   - A full previous-token model gives about 150 KB more. A handful of context classes that fit in ROM would land somewhere below that.
   - With idea 1, text is estimated at about 860–880 KB.
3. **Smaller lexicon.** Use 5-bit or Huffman-coded letters with front coding, and make first-occurrence pointers page numbers. Franklin's spelling products already packed word lists this way.
   - Estimate: 97 KB down to about 60 KB.
4. **Verse breaks as a symbol.** Put the verse break in the text as one more Huffman symbol, about 5 bits each. Keep only one page pointer per chapter, 1,189 of them.
   - Estimate: 36 KB down to about 3 KB, plus about 19 KB of symbols already counted in idea 2.
5. **Re-tune the stop list.** With byte codes, coding the top 500 words directly already saved 36 KB. With Huffman the best cut moves, so sweep it again.
6. **Case folding.** Capitalize after a verse start or a full stop. Each lexicon word keeps its usual case (LORD, Israel), and 10,780 exceptions carry a flag.
   - Small saving, about 5–20 KB. The lexicon drops from 13,508 to 12,672 words.
   - The patent's own examples are all caps. If the device showed one case, this is free.
7. **Stem and suffix links.** Strip -eth, -est, -ed and plural -s, and give each stem one chain with a suffix code at each use. This follows US 4,597,057, which Yianilos cites. The level-1 search in US 5,640,552 already groups word forms, so search gets simpler too.
   - Saving unknown: shorter chains and a smaller lexicon, against a few bits per word. Needs measuring.
8. **Digram or phrase codes** for runs like "of the", "unto the" and ", and" (digram coding, 1970s). This is a cheaper alternative to idea 2 if context tables cost too much ROM.

Ideas 1 to 4 together come to roughly **0.93–1.0 MB**, from 1.39 MB. Real Huffman runs 2–3% above entropy, and partly empty pages add a little more. Even 1.0 MB is tight next to program code, a thesaurus and a dictionary in 1.25 MB, so Franklin probably also used 5–7, or a reduced text.

Which ones should I build? You can reply with numbers like "1-4".

## You

for number 8, lets analyze if we can compress common stop word phrases/pairs that would not be searchable

## Claude

Phrase analysis ran, and every verse round-trips at 1,024 phrases. Pulling the top phrases and table costs.

Yes, it works, but the gain is modest: about 80 KB (5.7%) with today's byte codes. Search is untouched. Phrases are built only from non-search words and punctuation, so every search word keeps its own chain entry. A test checks that the number of linked entries stays the same, and at 1,024 phrases all 31,102 verses decode back exactly.

**How phrases were picked:** repeatedly join the most frequent adjacent pair of non-search tokens, the way 1970s–80s digram coders did. Phrases never cross a search word or a verse boundary. Each phrase-table size was then encoded with the real FIG. 3 encoder.

| Phrases | Byte codes, total (FIG. 3) | Huffman word stream, no context | Huffman, previous-word context |
| --- | --- | --- | --- |
| 0 | 1,389,168 | 567,426 | 412,422 |
| 16 | 1,322,246 | 549,388 | 410,120 |
| 64 | 1,309,623 | 538,399 | 406,919 |
| 1024 | 1,300,520 | 512,927 | 390,893 |

The two Huffman columns cover only the non-search words and punctuation, not the links.

- **Most-used phrases:** ", and" (11,885 uses), "of the" (10,237), "in the" (4,056), ", and the", ", the", "And the", "unto the", "to the", "shall be", "; and", ": and". The longest is ", and out of the".
- **With byte codes, 16–64 phrases is the sweet spot.**
  - 16 phrases save 67 KB.
  - 64 save 80 KB, and their table costs only 483 bytes.
  - Beyond that, the extra phrases end up with 2-byte codes and gain little: 1,024 phrases save 89 KB.
- **Punctuation matters.** Phrases made of words only save about half as much (64 phrases: 1,347,551), because ", and" and "; and" are among the biggest wins.
- **With Huffman, phrases mostly overlap with idea 2.**
  - With no context, they save 29 KB at 64 phrases and 54 KB at 1,024.
  - With codes that depend on the previous word, they save 21 KB at most, because that context already captures "of" followed by "the".
  - So phrases are a cheap substitute for context modelling, not an addition to it. A 1990 device would likely pick one or the other.
- **Decoding stays simple:** a phrase is one more entry in the table of non-search words, and the reader splits it back into tokens.

This alone does not reach a 1 MB target; it has to be combined with Huffman coding and page-based links (idea 1).

I added `opt.phrases` to [codec/encode.js](codec/encode.js), phrase splitting to [codec/reader.js](codec/reader.js), the analysis script [scripts/phrases_kjv.js](scripts/phrases_kjv.js) with results in `data/phrases.json`, a round-trip test in [test/phrases.test.js](test/phrases.test.js) (27/27 tests pass), and a README section. The page still loads the old `kjv.ltx`, so nothing on it changed.

Should I rebuild the page's `kjv.ltx` with the 64 phrases (1.31 MB instead of 1.39 MB) and add this table to the "What it costs" section?

## You

Yes, rebuild

## Claude

Page wiring done: the reader's description, two new bars for the 64-phrase files, and a phrase table under "What it costs". Rebuild of the Bible file and all the data is running (about 3 minutes).

## You

i do know for number 4 that book, chapter and verse transitions all likely were 1 symbol. we only need one - a book transition implies the other two, and a chapter transition implies a verse reset back to 1.

## Claude

The rebuild is still running; meanwhile, checking your point about verse, chapter and book markers against the data.

Rebuilt: the page's file is now 1,310,443 bytes (was 1,389,848), and every verse and chain was verified. Checking the page.

![screenshot 21](prompt-assets/021.webp)

![screenshot 22](prompt-assets/022.webp)

I rebuilt the page's Bible file with the 64 phrases: 1,310,443 bytes, down from 1,389,848. Every verse and every search chain decodes back exactly, and all 27 tests pass. On the page, reading (JOHN 3 16, PSA 23 1) and search ("meek earth", 7 verses) both work. The size chart has two new bars, and "What it costs" now has the phrase table; the console shows no errors.

**One symbol per boundary (your idea 4).** The KJV data fits your rule exactly:
- **Counts:** 66 book starts, 1,123 chapter starts and 29,913 verse starts, so exactly one symbol at each of the 31,102 boundaries.
- **No exceptions:** every chapter starts at verse 1, and no verse numbers are skipped. The reader can rebuild every reference from the symbols alone.

| How boundaries are stored | Bytes |
| --- | --- |
| Today: 4-byte offset per chapter + 1–2-byte length per verse | 35,862 |
| Huffman symbols, no context | about 20,100 |
| Huffman symbols, code depends on the previous symbol | about 3,800 |
| Byte codes, 1 byte per symbol | 31,102 (no real gain) |

- **Why context makes it so cheap:** 77% of verses end with "." (24,032). The rest end with ":" (2,288), "," (1,599), "?" (1,594) or ";" (1,332). After a ".", a boundary symbol is very likely, so it costs almost nothing.
- **It fits with the phrases:** with byte codes, the phrase merger would join ". + verse" into a single code. Most boundaries then cost nothing. My rough estimate is 25–30 KB saved.
- **What jumping to a reference costs:** keep 66 book offsets (264 bytes) and scan forward for the chapter and verse. Or keep 1,189 chapter offsets (4.7 KB) for faster jumps.

These numbers come from a scratch script; nothing in the file format has changed yet. I also corrected the 1,024-phrase row in the README: a tie-break I added when moving phrase picking into `codec/phrases.js` shifted it slightly.

Should I build the boundary symbols into the file format, replacing the verse-length table and letting the phrase merger fuse them with the final punctuation?

## You

what are we storing now in the verse table? how much space does that consume?

## Claude

The verse table takes 35,859 bytes. Together with the small book table that goes with it, navigation data is 37,313 bytes, 2.8% of the 1,310,443-byte file.

| Part | What it holds | Bytes |
| --- | --- | --- |
| Chapter offsets | Where each of the 1,189 chapters starts in the text, 4 bytes each | 4,756 |
| Verse lengths | Byte length of each of the 31,102 verses. All but one fit in 1 byte; the longest verse is 128 bytes, so it takes 2 | 31,103 |
| Book table (separate section) | Number of books, then each book's 3-letter code and chapter count, then the verse count of every chapter (1,189 bytes) | 1,454 |

A verse averages 37.7 bytes compressed.

Some of this is redundant:
- **Chapter offsets:** each one is just the sum of the verse lengths before it. The reader could add them up when it loads or looks up a reference, which would save 4,756 bytes.
- **Per-chapter verse counts:** they are only there to split the verse-length list into chapters. Boundary symbols in the text would make both the verse counts (1,189 bytes) and the verse lengths (31,103 bytes) unnecessary.

The real choice is boundary symbols versus this table. Symbols plus 66 book offsets would cost:
- about 4 KB with Huffman codes that depend on the previous symbol;
- close to nothing with byte codes, once each boundary is merged with the "." before it.

That is against 37 KB today. The cost is that jumping to a reference means scanning forward from the start of the book.

## You

The table does not need to know where verses are. And, I think we can use the skip-linking feature to our advantage. If we can get to the start of a book, we can then use the skipping feature to skip to the chapter markers fairly quickly.. Same with verses, I would think.

## Claude

Linking works well for chapters and books, but not for verses. I measured each option against the page's current file and its existing byte codes; these are estimates, nothing built yet.

| How to reach a reference | Bytes | What it costs to get there |
| --- | --- | --- |
| Today: chapter offsets + verse lengths + book table | 37,313 | direct lookup |
| Every boundary linked: each verse marker links to the next verse, each chapter marker to the next chapter, each book marker to the next book | about 37,454 | up to 149 chapter hops (Psalms) + 175 verse hops (Psalm 119) |
| **Mixed: chapters and books linked; verse marker is a plain symbol merged with the verse's final "."** | **about 2,400 + a few KB** | up to 149 chapter hops, then step through at most 3,779 bytes of one chapter (987 on average) |

**Why verse links don't pay:**
- A link only fits in 1 byte if the jump is under 53 bytes. Verses average 37.7 bytes, so 5,138 of the 29,913 verse links need 2 bytes. That comes to 35,051 bytes: as much as the length table it replaces.
- Each marker type would also need its own first-byte range, so it can be told apart without walking its chain. Those ranges come out of the 256 first-byte values the other codes share, which makes everything else slightly bigger. Folding the type into the link value instead gives 60,677 bytes.
- A verse marker as a plain symbol costs 1 byte, or nothing once it is merged with the "." that ends 77% of verses.
- Finding verse V then means stepping entry by entry through one chapter, counting markers. Each step reads one byte to get the entry's length and follows no chains. That is about as fast as hopping link to link.

**Chapter and book links are cheap:** 1,123 chapter links cost 2,244 bytes and 66 book links cost 159 bytes. They replace the 4,756 bytes of chapter offsets and the 1,189 per-chapter verse counts.

**One catch: search results.** A search hit is a byte position. To print "John 3:16" for it without a table, the reader has to find the book first. Keeping the 66 book offsets (264 bytes) lets it look up the book from the position, then hop chapters and scan verses. Following the book links from Genesis instead would save those 264 bytes, at up to 65 extra hops per hit.

**With Huffman codes:** verse links would cost about 6 bits each, against about 1 bit for a verse marker whose code depends on the "." before it. Same answer.

Should I build the mixed version: linked chapter and book markers, verse markers merged with the final punctuation, and a 66-entry book offset table?

## You

Yes, build it

## Claude

Encoder and reader now handle chapter links and verse marks. Next: a test, then a trial build on the KJV.

Rebuilt: file now 1,282,425 bytes (was 1,310,443), every verse located and every search hit placed by the marks. Running the analysis scripts, then the page.

Analysis data rebuilt from the new file. Page updated; checking it in the browser now.

Page works: reading, back and next, search, and the new marks table all check out. Checking the console and the phone layout.

Found an older bug, not from this change: clicking a lexicon row in the FIG. 3 demo throws, because the code treats text positions as chain numbers. Fixing it.

The FIG. 3 demo is fixed: no errors on any click, and the PETER chain (entries 1 → 11 → 28, holding 10, 17, −2) matches the drawing. Taking a phone screenshot of the new table.

![screenshot 23](prompt-assets/023.webp)

I built it. The page's file is now 1,282,425 bytes, down from 1,310,443 (28,018 bytes saved), and there is no verse table any more. The build checks that every one of the 31,102 verses is found through the marks and that all 314,484 search-word positions land in the right verse; all 28 tests pass.

| Part | Bytes |
| --- | --- |
| Old verse table + per-chapter verse counts | 37,313 |
| Book table: code, chapter count, where the book starts | 529 |
| Chapter marks: 1,189 of them, 3 bytes each | 3,567 |
| Verse marks: 29,625 merged with the punctuation before them, 288 standing alone | 576 |
| Phrases pushed out by the merges, and one fewer 1-byte code | 4,632 |

- **Book starts:** a book start is just the chapter mark that the book table points to, so each boundary is still one symbol.
- **Merged verse marks:** the phrase picker produced ". ¶", ": ¶", ", ¶", "? ¶", "; ¶" and "him . ¶". To make room it dropped 8 ordinary phrases such as "them ," and "I am", which is where most of the 4,632 bytes come from.
- **Chapter marks:** I estimated 2 bytes each, but they take 3. The encoder found that one 3-byte code cost less overall than giving chapter marks the 16 or so 2-byte codes they would need.

**Lookup cost:**
- **Reading a verse:** on average 20 chapter hops and 589 bytes of stepping. The worst cases are Psalms 150 (149 hops) and Psalms 119:176 (3,778 bytes). The read bar now shows this, for example "Found John 3:16 from the book table, 2 chapter links and 15 verse marks (476 bytes stepped)".
- **Search:** naming the verse for each hit takes one forward pass through the text. "meek earth" took 1,224 chapter hops and 306 KB of stepping, because "earth" appears all over the Bible. That is the real cost on a device with no verse table.
- **Back and next** work across chapter and book starts.

On the page, the size chart has a new bar for this file, and "What it costs" has a new "Chapter links and verse marks" section with the table above. It fits a phone screen, and the README is updated.

I also fixed an older bug in the Peter Piper demo at the top: clicking a lexicon row in the FIG. 3 view threw an error. It now highlights the right words and matches the drawing.

Nothing is committed.

## You

lets try 1,2,3,5 and 6

## Claude

Round trips pass in all three modes; my test counted 8 "earth"s where the text has 7. Fixing the test.

Tests pass (32/32). Now the KJV build: each idea added in turn, sweeps, then the full check.

While that runs, preparing the page changes.

Steps 1–3 done so far: 1.19 MB, then 1.13 MB, then 1.10 MB. Waiting on case folding and the sweeps.

The KJV rebuild is running, about 7 minutes. Meanwhile I'm checking which frequent words outside the stop list are function words, for idea 5.

While the build runs, I'm wiring the page.

Rebuilding with the new layout. I'll write the README section once the numbers are in.

Page loads, tables fill. Now checking reading and search in the browser.

Three new tables overflow at 375 px. Hiding the less important columns on phones.

![screenshot 24](prompt-assets/024.webp)

Ideas 1, 2, 3, 5 and 6 are built. The KJV file drops from **1,282,425 to 992,975 bytes (0.99 MB)**, with search and navigation unchanged. On a 1.25 MB device that leaves about 318 KB for the program, thesaurus and dictionary.

Every build was decoded back to the full KJV. Every chain was walked from the lexicon and every verse found through the book table and chapter links. Tests pass (32/32). The page now loads the new file, `data/kjv.lbt`.

| Step | Bytes | Saved |
| --- | --- | --- |
| Byte format (previous file) | 1,282,425 | |
| 1 · Huffman codes, 256-byte pages | 1,135,456 | −147 KB |
| 2 · + code tables by the entry before | 1,044,715 | −91 KB |
| 3 · + packed lexicon | 1,014,358 | −30 KB |
| 6 · + case folding | 997,543 | −17 KB |
| + 512-byte pages | **992,975** | −5 KB |

Three tweaks, beyond the first draft, saved about 50 KB:
- **Link targets:** a link now names its target by its number among the linked entries on that page, not among all entries, since only linked words and chapter marks are ever targets. That saved about 40 KB.
- **Page layout:** the layout now repeats until every page fits, with a few spare bits per page. Empty space at page ends fell from 47.5 KB to 6.9 KB.
- **Code tables:** only the 233 previous symbols whose own table saves more than it costs get one. That beats giving all 380 a table (998,165 bytes) and is far better than one shared table (1,081,190).

**Idea 5 (stop list):** I kept the current function words.
- Adding 17 frequent words nobody would search for (thereof, away, forth, according …) saves only 4 KB.
- Coding the 500 most frequent words directly gives 912,335 bytes, but 367 more words become unsearchable, starting with LORD, God, said, man and Israel. Not worth it.

**Other findings:**
- The 64 phrases now matter little, because the code tables already pick up common word pairs. 16 phrases is a few hundred bytes smaller than 64.
- Locating a verse still takes 20 chapter links and 404 entries stepped on average; the worst case is Psalms 119:176 at 2,565 entries.
- The size chart now puts this file at 24% of plain text, close to Brotli's 22%, and it can still be searched.

**Page:**
- There's a new "Bits instead of bytes" section with tables for the steps, code tables, page size and stop list, and a new bar in the size chart.
- On phones the new tables hide their extra columns, so nothing overflows at 375 px.
- In the browser, reading, word info, back/next, the missing-verse message and search ("meek earth" finds 7 verses) all work, with no console errors.

The README has a new section and the run command for `scripts/build_paged.js`, which now encodes on 8 worker threads and finishes in about 50 seconds. Idea 7 (stem/suffix links) is the one not yet tried. Nothing is committed.

Should I wrap up the demo (`prompt.md`, landing-page screenshot, `demos.js` entry) and commit it?

## You

Wrap up and commit

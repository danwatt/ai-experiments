import { terms, link, figure, search as chainSearch } from "./codec/linktext.js";
import { PagedText } from "./codec/pagedreader.js";
import { STOP } from "./codec/stopwords.js";
import { esc, fmt, tabs, themeToggle } from "../../design/bluebonnet-design-system/dist/1.2/bluebonnet-report.js";

const $ = (s, el = document) => el.querySelector(s);
const num = (n) => n.toLocaleString("en-US");  // keeps decimals, unlike fmt.num
const mb = (n) => fmt.unit(n / 1e6, "MB", { digits: 2 });
/** Fill a table: heads (a leading "|" marks a column of words, kept left) and its rows as HTML. */
const fill = (sel, heads, rows) => {
  $(sel).innerHTML = `<thead><tr>${heads.map((t) => (t[0] === "|" ? `<th scope="col" class="bb-txt">${t.slice(1)}</th>` : `<th scope="col">${t}</th>`)).join("")}</tr></thead><tbody>${rows}</tbody>`;
};
const setK = (k, v) => document.querySelectorAll(`[data-k="${k}"]`).forEach((el) => (el.textContent = v));

// =====================================================================
// FIG. 2-4 playground
// =====================================================================
const PATENT_TEXT =
  "PETER PIPER PICKED A PECK OF PICKLED PEPPERS. IF PETER PIPER DID PICK A PECK OF PICKLED PEPPERS, " +
  "HOW MANY PICKLED PEPPERS WERE PICKED BY PETER PIPER ?";
const FIG2_ROWS = ["A", "IF", "OF", "PECK", "PETER", "PEPPERS", "PICKLED", "PICKED", "WERE", "BY", "PIPER", ".", ",", "?", "HOW", "MANY", "DID", "PICK"];
const SEARCH_ROWS = ["PECK", "PETER", "PEPPERS", "PICKLED", "PICKED", "PIPER", "PICK"];

const F = { fig: 2, text: PATENT_TEXT, timer: null };

function model() {
  const W = terms(F.text);
  const patent = F.text.trim() === PATENT_TEXT;
  const isSearch = F.fig === 2 ? () => true
    : patent ? (t) => SEARCH_ROWS.includes(t)
    : (t) => /^[A-Za-z]/.test(t) && !STOP.has(t.toLowerCase());
  const lexicon = patent ? (F.fig === 2 ? FIG2_ROWS : SEARCH_ROWS) : undefined;
  const s = link(W, { isSearch, lexicon, split: F.fig === 4 });
  // chain index <-> text position
  const posToChain = [], chainToPos = [];
  W.forEach((t, p) => {
    if (isSearch(t)) { posToChain[p] = chainToPos.length; chainToPos.push(p); } else posToChain[p] = -1;
  });
  return { W, s, fig: figure(s), patent, isSearch, posToChain, chainToPos };
}

function renderFig() {
  const M = (F.m = model());
  const { W, fig, patent } = M;
  $("#fig-text").innerHTML = W.map((t, p) =>
    `<button class="tok${M.isSearch(t) ? "" : " direct"}" data-p="${p}"><sup>${p + 1}</sup>${esc(t)}</button>`).join(" ");

  const lexFix = patent && F.fig === 2 ? { 2: 17 } : {};
  // Laid out like the drawings: rows run down three columns.
  const perCol = Math.max(1, Math.ceil(fig.lexicon.length / 3));
  const lex = $("#fig-lex");
  lex.style.setProperty("--rows", perCol + 1);
  const head = `<div class="lh"><span>ROW</span><span>TERM</span><span>TEXT LOCATION</span></div>`;
  let cells = "";
  fig.lexicon.forEach(([r, t, loc], i) => {
    if (i % perCol === 0) cells += head;
    cells += `<div class="lr" data-row="${i}"><span class="n">${r}.</span><span>${esc(t)}</span><span class="n${lexFix[i] ? " fix" : ""}"${lexFix[i] ? ` data-printed="drawing: ${lexFix[i]}"` : ""}>${loc}</span></div>`;
  });
  lex.innerHTML = cells;

  const cell = (v, i, kind) => {
    const neg = typeof v === "number" && v < 0;
    const direct = typeof v === "string" && v !== "*";
    const fix = patent && kind === "search" && i < 2 ? ` fix" data-printed="drawing: 7` : "";
    return `<span class="cell${neg ? " neg" : ""}${direct ? " direct" : ""}${fix}" data-${kind}="${i}"><i>${i + 1}</i>${esc(v)}</span>`;
  };
  if (F.fig === 4) {
    $("#fig-files").innerHTML =
      `<div class="box-label">TEXT-FILE</div><div class="sub-label">SEARCH-SUBFILE</div><div class="cells">${fig.search.map((v, i) => cell(v, i, "search")).join("")}</div>` +
      `<div class="sub-label">MASTER-SUBFILE</div><div class="cells">${fig.master.map((v, i) => cell(v, i, "master")).join("")}</div>`;
  } else {
    $("#fig-files").innerHTML = `<div class="box-label">TEXT-FILE</div><div class="cells">${fig.text.map((v, i) => cell(v, i, "text")).join("")}</div>`;
  }
  const nLinked = M.chainToPos.length;
  $("#fig-trace").innerHTML = `${W.length} terms, ${fig.lexicon.length} lexicon words, ${nLinked} entries stored as links. Tap a word.`;
  $("#fig-errata").innerHTML = patent && F.fig === 2
    ? "The drawing gives OF's text location as 17, its second occurrence; the first is word 6. A search for OF would miss word 6. Reading is unaffected."
    : patent && F.fig === 4
    ? "The drawing's search-subfile starts 7 7. PETER and PIPER recur 6 entries later, so these should be 6 6. As printed, the first word decodes as PIPER."
    : "";
}

function clearMarks() {
  clearTimeout(F.timer);
  document.querySelectorAll("#fig .on, #fig .here").forEach((el) => el.classList.remove("on", "here"));
}

/** Highlight a word's chain and step through it. mode: 'read' from position p, or 'search' from the lexicon. */
// Entry index of the linked file (text-file, or search-subfile in FIG. 4) to word position.
const textPos = (c) => (F.fig === 4 ? F.m.chainToPos[c] : c);

function trace(p, mode) {
  clearMarks();
  const M = F.m;
  const t = M.W[p];
  if (!M.isSearch(t)) {
    $(`.tok[data-p="${p}"]`).classList.add("here");
    const mi = F.fig === 4 ? p : p;
    $(`.cell[data-${F.fig === 4 ? "master" : "text"}="${mi}"]`)?.classList.add("here");
    $("#fig-trace").innerHTML = `<b>${esc(t)}</b> is not a search word, so it is stored directly${F.fig === 4 ? " in the master-subfile" : " in the text-file"}. Nothing to follow.`;
    return;
  }
  const row = M.s.lexicon.findIndex((x) => x.term === t);
  const chain = chainSearch(M.s, t); // entry indices of the linked file, in order
  const kind = F.fig === 4 ? "search" : "text";
  for (const c of chain) {
    $(`.tok[data-p="${textPos(c)}"]`).classList.add("on");
    $(`.cell[data-${kind}="${c}"]`).classList.add("on");
    if (F.fig === 4) $(`.cell[data-master="${M.chainToPos[c]}"]`).classList.add("on");
  }
  $(`#fig-lex .lr[data-row="${row}"]`).classList.add("on");
  const start = mode === "search" ? 0 : chain.indexOf(F.fig === 4 ? M.posToChain[p] : p);
  const steps = chain.slice(start);
  const vals = F.fig === 4 ? M.fig.search : M.fig.text;
  const parts = steps.map((c) => `entry ${c + 1} holds <b>${vals[c]}</b>`);
  const head = mode === "search"
    ? `Search: lexicon row ${row + 1} (${esc(t)}) gives text location ${chain[0] + 1}. `
    : `Read word ${p + 1}: `;
  const tail = `. Row ${row + 1} is <b>${esc(t)}</b>. ${mode === "search" ? `${chain.length} occurrence${chain.length > 1 ? "s" : ""} found` : `${steps.length - 1} hop${steps.length === 2 ? "" : "s"}`}.`;
  let i = 0;
  const step = () => {
    document.querySelectorAll("#fig .here").forEach((el) => el.classList.remove("here"));
    const c = steps[i];
    $(`.tok[data-p="${textPos(c)}"]`).classList.add("here");
    $(`.cell[data-${kind}="${c}"]`).classList.add("here");
    $("#fig-trace").innerHTML = head + parts.slice(0, i + 1).join(" → ") + (i === steps.length - 1 ? tail : " …");
    if (++i < steps.length) F.timer = setTimeout(step, 650);
  };
  step();
}

function initFig() {
  $("#fig-input").value = PATENT_TEXT;
  renderFig();
  tabs(document.querySelector(".fig-tabs"), { onChange: (v) => { F.fig = +v; clearMarks(); renderFig(); } });
  $("#fig").addEventListener("click", (e) => {
    const tok = e.target.closest(".tok");
    if (tok) return trace(+tok.dataset.p, "read");
    const row = e.target.closest("#fig-lex .lr[data-row]");
    if (row) return trace(textPos(F.m.s.lexicon[+row.dataset.row].first), "search");
    const cell = e.target.closest(".cell");
    if (cell) {
      const c = cell.dataset.text ?? cell.dataset.search;
      if (c !== undefined) return trace(F.fig === 4 ? F.m.chainToPos[+c] : +c, "read");
      if (cell.dataset.master !== undefined) return trace(+cell.dataset.master, "read");
    }
  });
  $("#fig-input").addEventListener("input", (e) => {
    F.text = e.target.value || PATENT_TEXT;
    clearMarks();
    renderFig();
  });
  $("#fig-reset").addEventListener("click", () => {
    F.text = $("#fig-input").value = PATENT_TEXT;
    clearMarks();
    renderFig();
  });
}

// =====================================================================
// KJV read / search
// =====================================================================
const BOOKS = ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel",
  "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs",
  "Ecclesiastes", "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos",
  "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew", "Mark",
  "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians",
  "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James",
  "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"];
const BOOK = BOOKS.map((name, i) => {
  const m = /^(\d) (.*)$/.exec(name);
  return { i, name, vol: m ? +m[1] : 0, key: (m ? m[2] : name).toUpperCase().replace(/ /g, "") };
});
const VOLUME_ONLY = new Set(BOOK.filter((b) => b.vol && !BOOK.some((x) => x.key === b.key && !x.vol)).map((b) => b.key));
const VOL = { I: 1, II: 2, III: 3, 1: 1, 2: 2, 3: 3, FIRST: 1, SECOND: 2, THIRD: 3 };
const MARK = new Set(["CHAPTER", "CHAP", "CH", "VERSE", "VER", "VS", "V"]);

const isSubseq = (q, s) => { let j = 0; for (const c of s) if (c === q[j]) j++; return j === q.length; };

/** Table I of US 6,411,973: book (any unique prefix, or letters left out), volume in any form, chapter, verse. */
function parseRef(input) {
  let s = input.toUpperCase().replace(/[.,:;]/g, " ").replace(/\b([123])(ST|ND|RD)\b/g, "$1");
  s = s.replace(/([A-Z])(\d)/g, "$1 $2").replace(/(\d)([A-Z])/g, "$1 $2");
  const tk = s.split(/\s+/).filter(Boolean);
  const nameTk = [], nums = [];
  let vol = 0, seenName = false;
  for (const t of tk) {
    if (MARK.has(t)) continue;
    if (!seenName && t in VOL && !nameTk.length) { vol = VOL[t]; continue; }
    if (/^\d+$/.test(t)) { if (!nameTk.length) return null; nums.push(+t); seenName = true; continue; }
    if (/^[A-Z]+$/.test(t)) {
      if (seenName && t in VOL && !vol) { vol = VOL[t]; continue; } // KING I
      if (nums.length) return null;
      nameTk.push(t);
      continue;
    }
    return null;
  }
  if (!nameTk.length) return null;
  const q = nameTk.join("");
  const pick = (cands) => {
    const pre = cands.filter((b) => b.key.startsWith(q));
    if (pre.length) return new Set(pre.map((b) => b.key)).size === 1 ? pre : null;
    const sub = cands.filter((b) => b.key[0] === q[0] && isSubseq(q, b.key));
    return sub.length && new Set(sub.map((b) => b.key)).size === 1 ? sub : null;
  };
  let found = pick(BOOK);
  if (!found) return null;
  let book;
  if (found.length === 1) book = found[0];
  else {
    // same name in volumes: KG1 / KINGS 1 / I KINGS
    if (!vol && VOLUME_ONLY.has(found[0].key) && nums.length) vol = nums.shift();
    book = found.find((b) => b.vol === vol) ?? (vol ? null : found.find((b) => !b.vol));
    if (!book) return null;
  }
  return { book: book.i, chapter: nums[0] ?? 1, verse: nums[1] ?? 1, bookOnly: nums.length === 0 };
}

const K = {};

// A verse is {b, c, v} plus its byte offset `start`. The file has no verse
// table: the reader finds a verse from the book table, chapter links and
// verse marks (codec/reader.js locate, refsAt).
const refName = (r) => `${BOOKS[r.b]} ${r.c}:${r.v}`;

function verseHTML(lt, start, hits) {
  const r = lt.readAt(start);
  let s = "", prev = null, hops = 0;
  for (const tk of r.tokens) {
    if ((prev !== null && !",.;:?!)".includes(tk.t) && prev !== "(") !== tk.flip) s += " ";
    if (tk.linked) {
      hops += tk.hops;
      const h = Math.min(1, Math.log10(1 + tk.hops) / 3.5);
      const hit = hits?.has(tk.at) ? " hit" : "";
      s += `<span class="w${hit}" data-at="${tk.at}" style="--h: color-mix(in srgb, var(--brand) ${Math.round(15 + 85 * h)}%, transparent)" title="${tk.hops} hops">${esc(tk.t)}</span>`;
    } else s += esc(tk.t);
    prev = tk.t;
  }
  return { html: s, hops, next: r.next, boundary: r.boundary };
}

/** The verse after one that ended at `next` with `boundary`. */
function following(lt, ref, next, boundary) {
  if (boundary === "verse") return { b: ref.b, c: ref.c, v: ref.v + 1, start: next };
  if (boundary === "chapter") {
    const nb = lt.bookOf(next);
    return nb !== ref.b ? { b: nb, c: 1, v: 1, start: next } : { b: ref.b, c: ref.c + 1, v: 1, start: next };
  }
  return null;
}

function showRead(ref) {
  const lt = K.lt;
  const loc = lt.locate(ref.b, ref.c, ref.v);
  if (!loc) return;
  K.readAt = { ...ref, start: loc.p };
  let html = "", total = 0, n = 0;
  for (let r = K.readAt; r && n < 5; n++) {
    const h = verseHTML(lt, r.start);
    total += h.hops;
    html += `<p class="verse${n === 0 ? " target" : ""}"><span class="ref">${refName(r)}</span>${h.html}</p>`;
    r = following(lt, r, h.next, h.boundary);
    K.readNext = r;
  }
  const found = `Found ${esc(refName(ref))} from the book table, ${num(loc.hops)} chapter link${loc.hops === 1 ? "" : "s"} and ${num(ref.v - 1)} verse mark${ref.v === 2 ? "" : "s"} (${num(loc.stepped)} entries stepped).`;
  $("#q-out").innerHTML =
    `<div class="readbar"><button class="bb-btn bb-btn--secondary bb-btn--sm" data-nav="back">◀ back</button><button class="bb-btn bb-btn--secondary bb-btn--sm" data-nav="next"${K.readNext ? "" : " disabled"}>next ▶</button>` +
    `<span>Read mode · ${found} ${num(total)} link hops to show these ${n} verses. Underline depth = hops for that word; tap a word.</span></div>` +
    html + `<div id="wordinfo"></div>`;
}

/** Five verses back, stepping into the chapter before when needed. */
function backFive(lt, r) {
  if (r.v > 5) return { b: r.b, c: r.c, v: r.v - 5 };
  if (r.v > 1) return { b: r.b, c: r.c, v: 1 };
  let { b, c } = r;
  if (c > 1) c--;
  else if (b > 0) { b--; c = lt.books[b].nChapters; }
  else return r;
  return { b, c, v: Math.max(1, lt.versesIn(b, c) - 4) };
}

function wordInfo(at) {
  const lt = K.lt;
  const r = lt.resolve(at);
  const occ = lt.occurrences(r.row);
  const k = occ.indexOf(at);
  $("#wordinfo").innerHTML = `<div class="bb-notice"><b>${esc(r.word)}</b>: lexicon row ${num(r.row + 1)} of ${num(lt.words.length)}, ` +
    `occurrence ${num(k + 1)} of ${num(occ.length)}. Reading it walked ${num(r.hops)} link${r.hops === 1 ? "" : "s"} to ` +
    `${r.via === "short" ? "a type 4 shortcut" : "the last occurrence"}, which names the row. ` +
    `<button class="bb-btn bb-btn--secondary bb-btn--sm" data-search="${esc(r.word)}">Search ${esc(r.word)}</button></div>`;
}

function showSearch(input) {
  const lt = K.lt;
  const words = input.split(/\s+/).filter(Boolean);
  const echo = [], groups = [];
  for (const raw of words) {
    const w = raw.replace(/[^A-Za-z'-]/g, "");
    if (!w || STOP.has(w.toLowerCase())) { echo.push(esc(raw)); continue; }
    const forms = lt.level1(w);
    echo.push(`<u>${esc(raw)}</u>`);
    groups.push({ w, forms });
  }
  const missing = groups.filter((g) => !g.forms.length);
  if (!groups.length) { $("#q-out").innerHTML = `<p>Only common words: none of them is in the lexicon, so there is nothing to search (as in the patent's "the meek shall inherit the earth" example).</p>`; return; }
  if (missing.length) {
    const sugg = (w) => lt.words.filter((x) => x.toLowerCase().startsWith(w.toLowerCase().slice(0, 4))).slice(0, 8);
    $("#q-out").innerHTML = missing.map((g) => `<p><b>${esc(g.w)}</b> is not in the lexicon. ${sugg(g.w).length ? `Nearby: ${sugg(g.w).map((x) => `<button class="bb-btn bb-btn--secondary bb-btn--sm" data-search="${esc(x)}">${esc(x)}</button>`).join(" ")}` : ""}</p>`).join("");
    return;
  }
  // walk every form's chain; place each hit by chapter links and verse marks; intersect by verse
  let hops = 0, chapterHops = 0, stepped = 0;
  const hitAt = new Set(), refOf = new Map();
  let verses = null;
  for (const g of groups) {
    const ps = [];
    for (const f of g.forms) {
      const occ = lt.occurrences(lt.row(f));
      hops += occ.length;
      for (const p of occ) { ps.push(p); hitAt.add(p); }
    }
    ps.sort((a, b) => a - b);
    const placed = lt.refsAt(ps);
    chapterHops += placed.hops;
    stepped += placed.stepped;
    const vs = new Set();
    for (const r of placed.refs) { vs.add(r.start); refOf.set(r.start, r); }
    verses = verses ? new Set([...verses].filter((v) => vs.has(v))) : vs;
  }
  const list = [...verses].sort((a, b) => a - b).map((st) => refOf.get(st));
  const perBook = new Array(66).fill(0);
  for (const r of list) perBook[r.b]++;
  K.hits = { list, hitAt, shown: 0 };
  $("#q-out").innerHTML =
    `<p class="query-echo">Search mode: ${echo.join(" ")} · forms ${groups.map((g) => g.forms.map(esc).join(", ")).join(" + ")}</p>` +
    `<p>${num(list.length)} verse${list.length === 1 ? "" : "s"}, found by following ${num(hops)} links from the lexicon. Naming their verses took ${num(chapterHops)} chapter links and ${num(stepped)} entries of stepping past verse marks. Each book keeps its place on the map; books without a match are dimmed.</p>` +
    `<div class="map">${BOOK.map((b) => `<div class="${perBook[b.i] ? "has" : ""}" data-book="${b.i}" title="${b.name}">${esc(lt.books[b.i].code)}${perBook[b.i] ? `<b>${perBook[b.i]}</b>` : ""}</div>`).join("")}</div>` +
    `<div class="hits" id="hits"></div><div id="wordinfo"></div>`;
  moreHits();
}

function moreHits(fromBook) {
  const lt = K.lt, H = K.hits;
  const box = $("#hits");
  if (fromBook !== undefined) { box.innerHTML = ""; H.shown = H.list.findIndex((r) => r.b === fromBook); }
  const end = Math.min(H.shown + 25, H.list.length);
  let html = "";
  for (let i = H.shown; i < end; i++) {
    const r = H.list[i];
    html += `<p class="verse"><span class="ref"><a href="#" data-read="${r.b}.${r.c}.${r.v}">${refName(r)}</a></span>${verseHTML(lt, r.start, H.hitAt).html}</p>`;
  }
  $("#hits .more")?.remove();
  box.insertAdjacentHTML("beforeend", html + (end < H.list.length ? `<button class="bb-btn bb-btn--secondary bb-btn--sm more" data-more>Show more (${num(H.list.length - end)} left)</button>` : ""));
  H.shown = end;
}

function runQuery(input, force) {
  const lt = K.lt;
  $("#q-choice").hidden = true;
  const ref = force === "search" ? null : parseRef(input);
  const asWord = input.trim().split(/\s+/).length === 1 ? lt.level1(input.trim().replace(/[^A-Za-z'-]/g, "") || "x") : [];
  if (ref && !force && ref.bookOnly && asWord.length) {
    // claim 2: the entry names a book and also occurs in the text: ask
    $("#q-choice").hidden = false;
    $("#q-choice").innerHTML = `<span><b>${esc(input.toUpperCase())}</b> is a book and a word in the text.</span>` +
      `<button class="bb-btn bb-btn--secondary bb-btn--sm" data-force="read">1 · Read ${esc(BOOKS[ref.book])}</button><button class="bb-btn bb-btn--secondary bb-btn--sm" data-force="search">2 · Search the word</button>`;
    $("#q-out").innerHTML = "";
    return;
  }
  if (ref) {
    if (lt.locate(ref.book, ref.chapter, ref.verse)) return showRead({ b: ref.book, c: ref.chapter, v: ref.verse });
    $("#q-out").innerHTML = `<p>${esc(BOOKS[ref.book])} has no chapter ${ref.chapter} verse ${ref.verse}.</p>`;
    return;
  }
  showSearch(input);
}

async function initKJV() {
  const buf = await fetch("data/kjv.lbt").then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  K.lt = new PagedText(buf);
  setK("ltxSize", mb(buf.byteLength));
  $("#q-form").addEventListener("submit", (e) => { e.preventDefault(); runQuery($("#q").value); });
  $("#kjv").addEventListener("click", (e) => {
    const t = e.target;
    if (t.dataset.force) { e.preventDefault(); return runQuery($("#q").value, t.dataset.force); }
    if (t.dataset.nav === "next") return K.readNext && showRead(K.readNext);
    if (t.dataset.nav === "back") return showRead(backFive(K.lt, K.readAt));
    if (t.dataset.search) { $("#q").value = t.dataset.search; return runQuery(t.dataset.search, "search"); }
    if (t.dataset.read) {
      e.preventDefault();
      const [b, c, v] = t.dataset.read.split(".").map(Number);
      $("#q").value = refName({ b, c, v }).toUpperCase();
      return showRead({ b, c, v });
    }
    if (t.dataset.more !== undefined) return moreHits();
    const map = t.closest(".map div.has");
    if (map) return moreHits(+map.dataset.book);
    const w = t.closest(".w");
    if (w) {
      const verse = w.closest(".verse");
      let info = $("#wordinfo");
      verse.after(info);
      return wordInfo(+w.dataset.at);
    }
  });
  runQuery($("#q").value);
}

// =====================================================================
// Numbers
// =====================================================================
async function initNumbers() {
  const [R, A, P, REL, PH, PB] = await Promise.all(
    ["data/results.json", "data/analysis.json", "data/patents.json", "data/related.json", "data/phrases.json", "data/paged.json"].map((u) =>
      fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
  if (R) {
    const V = R.variants;
    setK("plain", mb(R.plainBytes));
    const nl = V.nolinks.total;
    setK("linkOverhead", `${fmt.pct(V["fig3-inline"].total / nl - 1, { digits: 0 })}`);
    setK("indexOverhead", `${fmt.pct(R.index.positionalLEB128 / nl, { digits: 0 })}`);
    setK("maxHops0", num(V["fig3-inline"].stats.maxHops));
    const rows = [
      { label: "Plain text", bytes: R.plainBytes, kind: "Reads only" },
      { label: "gzip -9", bytes: R.baselines.gzip9, kind: "Reads only" },
      { label: "Brotli q11", bytes: R.baselines.brotli11, kind: "Reads only" },
      { label: "Same codes, no links", bytes: nl, kind: "Reads only" },
      { label: "  + verse-level index", bytes: nl + R.index.verseLevelLEB128, kind: "Text plus a separate index" },
      { label: "  + positional index", bytes: nl + R.index.positionalLEB128, kind: "Text plus a separate index" },
      { label: "FIG. 2 every term linked", bytes: V["fig2-all"].total, kind: "Linked text (reads and searches)" },
      { label: "FIG. 3 search words linked", bytes: V["fig3-inline"].total, kind: "Linked text (reads and searches)" },
      { label: "FIG. 3 + type 4 per 1000", bytes: V["fig3-inline-short1000"].total, kind: "Linked text (reads and searches)" },
      { label: "FIG. 3 + 64 phrases", bytes: V["fig3-inline-phrases64"].total, kind: "Linked text (reads and searches)" },
      { label: "  + type 4 per 1000", bytes: V["fig3-inline-short1000-phrases64"].total, kind: "Linked text (reads and searches)" },
      { label: "  + marks, no verse table", bytes: V[R.shipped].total, kind: "Linked text (reads and searches)" },
      ...(PB ? [{ label: "Bits in ROM pages (this page)", bytes: PB.shipped.total, kind: "Linked text (reads and searches)" }] : []),
      { label: "FIG. 4 split files", bytes: V["fig4-split"].total, kind: "Linked text (reads and searches)" },
    ];
    barRows(rows, R.plainBytes);
    drawMarks(R);
    drawSizes(rows).catch(barFallback("#chart-sizes", rows, R.plainBytes));
  }
  if (A) {
    setK("bitsId", fmt.num(A.bits.idBitsPerWord, { digits: 1 }));
    setK("bitsGap3", fmt.num(A.bits.gapBitsFig3, { digits: 1 }));
    setK("bitsGap4", fmt.num(A.bits.gapBitsFig4, { digits: 1 }));
    setK("verseMedian", num(A.verseHops.median));
    const [bk, cv] = A.verseHops.worst.split(" ");
    const bi = K.lt ? K.lt.books.findIndex((b) => b.code === bk) : -1;
    setK("verseWorst", `${bi >= 0 ? BOOKS[bi] : bk} ${cv}, ${num(A.verseHops.max)}`);
    const base = A.shortcutSweep.find((r) => r.every === 0).total;
    fill("#t-short", ["Row signal every", "Bytes", "Extra", "Avg hops per word", "Worst word"],
      A.shortcutSweep.map((r) => `<tr class="${r.every === 1000 ? "is-highlight" : ""}"><td>${r.every ? `${num(r.every)}th occurrence${r.every === 1000 ? " (patent)" : ""}` : "never"}</td><td>${num(r.total)}</td><td>${r.every ? `+${num(r.total - base)}` : ""}</td><td>${fmt.num(r.avgHops, { digits: 1 })}</td><td>${num(r.maxHops)}</td></tr>`).join(""));
    const pickN = A.stopSweep.reduce((best, r) => (Math.abs(r.n - A.stopList.n) < Math.abs(best.n - A.stopList.n) ? r : best));
    setK("stopN", A.stopList.n);
    setK("stopCost", `${num(A.stopList.total - pickN.total)} bytes (${fmt.pct((A.stopList.total / pickN.total) - 1, { digits: 1 })})`);
    fill("#t-stop", ["Coded directly", "Bytes", "Linked words"],
      A.stopSweep.map((r) => `<tr><td>${r.n ? `${r.n} most frequent words` : "no words (punctuation only)"}</td><td>${num(r.total)}</td><td>${num(r.linked)}</td></tr>`).join("") +
      `<tr class="is-highlight"><td>our function-word list (${A.stopList.n})</td><td>${num(A.stopList.total)}</td><td>${num(A.stopList.linked)}</td></tr>`);
  }
  if (P) setK("nPatents", P.length);
  if (PH && R) drawPhrases(PH, R);
  if (PB) drawBits(PB);
  if (REL && R) drawRelated(REL, R);
  if (REL && P) drawFamily(REL.rows, P);
}

const KINDS = ["Linked text (reads and searches)", "Text plus a separate index", "Reads only"];
const KIND_COLORS = ["var(--chart-focus)", "var(--chart-1)", "var(--chart-context)"];
const drawSizes = (rows) => drawBars("#chart-sizes", rows, { height: 500, aria: "Compressed size of the KJV by method", id: "sizes" });

async function drawBars(sel, rows, { height, aria, id }) {
  const { barChart, chart, valueAxis } = await import("../../design/bluebonnet-design-system/dist/1.2/bluebonnet-marks.js");
  const kinds = KINDS.filter((k) => rows.some((r) => r.kind === k));
  const color = { domain: kinds, range: kinds.map((k) => KIND_COLORS[KINDS.indexOf(k)]) };
  const el = $(sel);
  // phones: shorter margins, and only the percentage beside each bar
  chart(el, (w, narrow = w < 560) => barChart(rows, {
    x: "bytes", y: "label", z: "kind", horizontal: true, padding: 0.28, radius: 3, color,
    labels: { format: (v, r) => r[narrow ? "pct" : "note"], fontWeight: 400 },
    valueAxis: valueAxis({ label: "Bytes", format: (d) => `${d / 1e6} MB`, count: narrow ? 3 : 5 }),
    margin: narrow ? { left: 150, right: 52 } : { left: 200, right: 120 },
  }), { height, label: aria, id });
  const key = Object.assign(document.createElement("div"), { className: "bb-legend bb-legend--inline" });
  key.innerHTML = `<ul class="bb-legend__items">${kinds.map((k, i) => `<li class="bb-legend__item"><span class="bb-legend__swatch" style="--bb-swatch: ${color.range[i]}"></span>${k}</li>`).join("")}</ul>`;
  el.after(key);
}

function barRows(rows, plain) {
  rows.forEach((r) => {
    r.id = r.label;
    r.pct = `${fmt.pct(r.bytes / plain, { digits: 1 })}`;
    r.note = `${mb(r.bytes)} · ${r.pct}`;
  });
  return rows;
}
const barFallback = (sel, rows, plain) => (e) => {
  $(sel).style.height = "auto"; // the table is taller than the plot
  $(sel).innerHTML = `<table class="bb-table bb-table--nums"><thead><tr><th scope="col">Form</th><th scope="col">Bytes</th><th scope="col">of plain</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(r.label)}</td><td>${num(r.bytes)}</td><td>${fmt.pct(r.bytes / plain, { digits: 1 })}</td></tr>`).join("")}</tbody></table>`;
  console.warn("chart fallback", e);
};

function drawMarks(R) {
  const T = R.variants["fig3-inline-short1000-phrases64"], M = R.variants[R.shipped], s = M.stats, n = M.nav;
  setK("markSave", `${num(T.total - M.total)} bytes`);
  setK("markInPhrase", `${num(s.verseMarksInPhrase)} of ${num(s.verseMarks)}`);
  setK("markPhrases", R.markPhrases.filter((p) => p.includes("¶")).map((p) => `"${p}"`).join(", "));
  setK("markHopsMean", fmt.num(n.chapterHops.mean, { digits: 0 }));
  setK("markStepMean", num(Math.round(n.bytesStepped.mean)));
  const name = (ref) => { const [bk, cv] = ref.split(" "); const i = K.lt ? K.lt.books.findIndex((b) => b.code === bk) : -1; return `${i >= 0 ? BOOKS[i] : bk} ${cv}`; };
  const rest = T.sizes.text - M.sizes.text + s.chapterMarkBytes + s.verseMarksAloneBytes; // text change not due to the marks themselves
  fill("#t-marks", ["Finding a verse", "Bytes", "|Cost of a lookup"],
    `<tr><td>Verse table: 4-byte offset per chapter, length per verse, verses per chapter</td><td>${num(T.sizes.index + T.sizes.books)}</td><td class="bb-txt">direct</td></tr>` +
    `<tr class="is-highlight"><td>Book table (code, chapters, first chapter mark)</td><td>${num(M.sizes.books)}</td><td class="bb-txt">one lookup</td></tr>` +
    `<tr class="is-highlight"><td>Chapter marks: ${num(s.chapterMarks)} links to the next chapter, 3 bytes each</td><td>${num(s.chapterMarkBytes)}</td><td class="bb-txt">${fmt.num(n.chapterHops.mean, { digits: 0 })} hops on average, ${num(n.chapterHops.max)} for ${name(n.chapterHops.at)}</td></tr>` +
    `<tr class="is-highlight"><td>Verse marks: ${num(s.verseMarksInPhrase)} joined to the punctuation before them, ${num(s.verseMarksAlone)} alone</td><td>${num(s.verseMarksAloneBytes)}</td><td class="bb-txt">${num(Math.round(n.bytesStepped.mean))} bytes stepped on average, ${num(n.bytesStepped.max)} for ${name(n.bytesStepped.at)}</td></tr>` +
    `<tr class="is-highlight"><td>Phrases those joins displaced, one fewer 1-byte code</td><td>${num(-rest)}</td><td></td></tr>` +
    `<tr><td>Whole file: verse table → marks</td><td>${num(T.total)} → ${num(M.total)}</td><td></td></tr>`);
}

function drawBits(PB) {
  const S = PB.shipped, st = S.stats;
  setK("bitsFrom", mb(PB.base.total));
  setK("bitsTo", `${mb(S.total)} (${num(S.total)} bytes)`);
  setK("bitsLink", fmt.num(st.bitsPerLinkField, { digits: 1 }));
  setK("bitsCtx", num(st.contextTables));
  setK("bitsLex", `${num(PB.steps.find((x) => x.idea === "3").sizes.lexicon)} bytes, from ${num(PB.steps.find((x) => x.idea === "2").sizes.lexicon)}`);
  setK("bitsCase", num(st.caseExceptions));
  setK("bitsDirect", fmt.num(st.bitsPerDirect, { digits: 1 }));
  setK("bitsLinked", fmt.num(st.bitsPerLinkedEntry, { digits: 1 }));
  let prev = PB.base.total;
  fill("#t-steps", ["Step", "Bytes", "Change", "Text", "Lexicon", "Code tables"],
    `<tr><td>${esc(PB.base.label)}</td><td>${num(PB.base.total)}</td><td></td><td></td><td></td><td></td></tr>` +
    PB.steps.map((x, i) => {
      const ch = x.total - prev;
      prev = x.total;
      return `<tr class="${i === PB.steps.length - 1 ? "is-highlight" : ""}"><td>${esc(x.label)}</td><td>${num(x.total)}</td><td>${num(ch)}</td><td>${num(x.sizes.text)}</td><td>${num(x.sizes.lexicon)}</td><td>${num(x.sizes.tables)}</td></tr>`;
    }).join(""));
  fill("#t-ctx", ["Code tables", "Bytes", "Text", "Tables"],
    PB.sweeps.contexts.map((c) => `<tr class="${c.contexts === "auto" ? "is-highlight" : ""}"><td>${c.contexts === "auto" ? `those that pay for themselves (${num(c.own)})` : c.contexts === "all" ? `one per previous symbol (${num(c.own)})` : c.contexts === 0 ? "one table" : `${c.contexts} most frequent previous symbols`}</td><td>${num(c.total)}</td><td>${num(c.text)}</td><td>${num(c.tables)}</td></tr>`).join(""));
  fill("#t-pages", ["Page", "Bytes", "Pages", "Entries per page", "Link field, bits", "Headers + empty ends"],
    PB.sweeps.pages.map((p) => `<tr class="${p.pageBytes === S.pageBytes ? "is-highlight" : ""}"><td>${num(p.pageBytes)} bytes</td><td>${num(p.total)}</td><td>${num(p.pages)}</td><td>${fmt.num(p.entriesPerPage, { digits: 0 })}</td><td>${fmt.num(p.linkField, { digits: 1 })}</td><td>${num(p.headerBytes + p.padBytes)}</td></tr>`).join(""));
  const J = PB.sweeps.joint;
  if (J) setK("jointNote", `a searchable word costs ${fmt.num(J.bitsPerLinkedEntry, { digits: 1 })} bits instead of ${fmt.num(st.bitsPerLinkedEntry, { digits: 1 })}, but the code tables grow from ${num(S.sizes.tables)} to ${num(J.tables)} bytes, and because a link's code then depends on where pages break, the layout needs more spare room (empty page ends ${num(J.padBytes)} bytes instead of ${num(st.padBytes)}). The file comes to ${num(J.total)} bytes, ${num(S.total - J.total)} smaller, for about three times the encode time. This page does not use it; the pages are kept because a reader decodes one page per hop, from its start.`);
  const fw = PB.sweeps.stop.find((x) => x.list.startsWith("function words (")), plus = PB.sweeps.stop.find((x) => x.list.startsWith("function words +"));
  const best = PB.sweeps.stop.filter((x) => x.list.startsWith("top")).reduce((a, b) => (b.total < a.total ? b : a));
  setK("stopNote", `Adding ${PB.extraStop.length} frequent words nobody searches for (${PB.extraStop.slice(0, 6).join(", ")} …) saves ${num(fw.total - plus.total)} bytes. ` +
    `The smallest file comes from the ${best.n} most frequent words, ${num(fw.total - best.total)} bytes less, but then ${best.newlyUnsearchable.slice(0, 5).join(", ")} and ${num(best.newlyUnsearchableCount - 5)} more words cannot be searched. This page keeps the function words.`);
  fill("#t-stoplist", ["Coded directly", "Bytes", "Searchable words", "|Newly unsearchable"],
    PB.sweeps.stop.map((x) => `<tr class="${x === fw ? "is-highlight" : ""}"><td>${esc(x.list === "top 0" ? "no words (punctuation only)" : x.list.replace(/^top (\d+)/, "$1 most frequent words"))}</td><td>${num(x.total)}</td><td>${num(x.searchable)}</td><td class="bb-txt">${x.newlyUnsearchableCount ? `${num(x.newlyUnsearchableCount)}: ${esc(x.newlyUnsearchable.slice(0, 4).join(", "))}${x.newlyUnsearchableCount > 4 ? " …" : ""}` : ""}</td></tr>`).join(""));
}

function drawPhrases(PH, R) {
  const v = PH.variants.withPunctuation, w = PH.variants.wordsOnly;
  const at = (rows, n) => rows.find((r) => r.phrases === n);
  const base = at(v.rows, 0);
  setK("phraseSave", `${num(base.total - at(v.rows, 64).total)} bytes (${fmt.pct(1 - at(v.rows, 64).total / base.total, { digits: 1 })})`);
  setK("phraseWords", num(at(w.rows, 64).total));
  setK("phraseTop", v.top.slice(0, 8).map((p) => `"${p.phrase}"`).join(", "));
  fill("#t-phrases", ["Phrases", "FIG. 3, byte codes", "Huffman, no context", "Huffman, by previous word"],
    v.rows.map((r) => `<tr class="${r.phrases === 64 ? "is-highlight" : ""}"><td>${r.phrases || "none"}</td><td>${num(r.total)}</td><td>${num(r.order0)}</td><td>${num(r.order1)}</td></tr>`).join("") +
    `<tr><td colspan="4" class="bb-muted">Huffman columns: the non-search words and punctuation only (links not included), as entropy.</td></tr>`);
}

function drawRelated(REL, R) {
  const k = REL.kjv, plain = R.plainBytes, V = R.variants;
  const nl = V.nolinks.total, links = V["fig3-inline"].total - nl;
  const rows = barRows([
    { label: "Plain text", bytes: plain, kind: "Reads only" },
    { label: "Mitel 5,383,121", bytes: k.mitel.total, kind: "Reads only" },
    { label: "Snap-On 6,898,605", bytes: k.snapon.total, kind: "Reads only" },
    { label: "Nibbles 4,597,057 (1981)", bytes: k.nibble.total, kind: "Reads only" },
    { label: "Yianilos FIG. 3", bytes: V["fig3-inline"].total, kind: "Linked text (reads and searches)" },
    { label: "gzip -9", bytes: R.baselines.gzip9, kind: "Reads only" },
  ], plain);
  drawBars("#chart-related", rows, { height: 260, aria: "KJV size under the related patents' methods", id: "related" }).catch(barFallback("#chart-related", rows, plain));
  setK("nibblePct", `${fmt.pct(k.nibble.total / plain, { digits: 1 })}`);
  setK("fig3Pct", `${fmt.pct(V["fig3-inline"].total / plain, { digits: 1 })}`);
  setK("nibbleDictWords", fmt.pct(k.nibble.dictWords / k.nibble.words, { digits: 0 }));
  setK("snapPhrases", num(k.snapon.phrases));
  setK("mitelTokens", num(k.mitel.tokens));
  setK("linkBytes", num(links));
  const idx = [
    ["Yianilos links (FIG. 3 minus the same codes without links)", "word position", links, "", true],
    ["LEB128 gaps (ours)", "word position", R.index.positionalLEB128, ""],
    ["Del Monte 5,704,060, Table 7 lists, chapters as documents", "word position", k.delmonte.positional, `${num(k.delmonte.refpos)} position tables + ${num(k.delmonte.docIndex)} chapter index`],
    ["LEB128 gaps (ours)", "verse", R.index.verseLevelLEB128, ""],
    ["Novell 5,701,459 granule codes", "verse", k.novell.verseIndex, ""],
    ["Del Monte 5,704,060, Table 7 lists", "verse", k.delmonte.verseIndex, ""],
  ];
  fill("#t-index", ["Search index", "|Finds", "Bytes", "of plain"],
    idx.map(([name, g, b, note, pick]) => `<tr class="${pick ? "is-highlight" : ""}"><td>${esc(name)}${note ? `<br><span class="bb-muted">${esc(note)}</span>` : ""}</td><td class="bb-txt">${g}</td><td>${num(b)}</td><td>${fmt.pct(b / plain, { digits: 1 })}</td></tr>`).join(""));
  const d = k.delmonte.lexicon;
  setK("dmTerms", num(d.terms));
  setK("dmSurface", num(d.surface));
  setK("dmPlural", num(d.plural));
  setK("dmCodes", fmt.num(d.codesPerTerm, { digits: 2 }));
  setK("dmChars", fmt.num(d.chars / d.terms, { digits: 2 }));
  setK("brStored", num(k.brother.stored));
  setK("brVocab", num(k.brother.vocabulary));
}

function drawFamily(rows, P) {
  const byPub = new Map(P.map((p) => [p.pub, p]));
  $("#t-family").innerHTML = `<thead><tr><th>Patent</th><th>Relation</th><th>Title</th><th>Method described</th><th>Here</th></tr></thead><tbody>` +
    rows.map((r) => {
      const p = byPub.get(r.pub) ?? {};
      return `<tr><td><a href="https://patents.google.com/patent/${r.pub}/en">${r.pub}</a><br><span class="bb-muted">${(p.priority ?? "").slice(0, 4)} · ${esc((p.assignee ?? [])[0] ?? "")}</span></td>` +
        `<td data-label="Relation">${esc(r.relation)}</td><td>${esc(p.title ?? r.title ?? "")}</td>` +
        `<td data-label="Method">${r.method ? esc(r.method) : `<span class="bb-muted">none described</span>`}</td>` +
        `<td data-label="Here">${r.here ?? ""}</td></tr>`; // r.here is our own generated HTML (scripts/related_kjv.js)
    }).join("") + "</tbody>";
}

themeToggle($("#themeSeg"), { key: "patent-6411973-theme" });
initFig();
initKJV().catch((e) => ($("#q-out").innerHTML = `<p>Could not load data/kjv.lbt: ${esc(e.message)}</p>`)).finally(initNumbers);

"use strict";
/* Phase 10 scorekeeper.
   Only starting values and per-round entries are stored. Phases, totals and the
   winner are always worked out from those, so fixing an old round fixes everything. */

const COLORS = ["red", "blue", "green", "yellow"];
const PHASES = [
  ["2 sets of 3", ["set", 3], ["set", 3]],
  ["1 set of 3 + 1 run of 4", ["set", 3], ["run", 4]],
  ["1 set of 4 + 1 run of 4", ["set", 4], ["run", 4]],
  ["1 run of 7", ["run", 7]],
  ["1 run of 8", ["run", 8]],
  ["1 run of 9", ["run", 9]],
  ["2 sets of 4", ["set", 4], ["set", 4]],
  ["7 cards of one color", ["color", 7]],
  ["1 set of 5 + 1 set of 2", ["set", 5], ["set", 2]],
  ["1 set of 5 + 1 set of 3", ["set", 5], ["set", 3]],
];
const MAX_PLAYERS = 8;
const KEY = "phase10-scorekeeper";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $("#app"), roundDlg = $("#round"), askDlg = $("#ask");

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const colorOf = phase => "c-" + COLORS[(phase - 1) % 4];
const tile = (n, cls = "") => `<span class="tile ${colorOf(n)} ${cls}" aria-hidden="true">${n}</span>`;
const names = list => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list.at(-1);
const clampInt = (v, lo, hi) => Math.min(hi, Math.max(lo, parseInt(v, 10) || 0));
const uid = () => Math.random().toString(36).slice(2, 9);
const say = msg => { $("#live").textContent = msg; };

/* ---------- state ---------- */
let game = null;      // {firstRound, players:[{id,name,phase,score}], rounds:[{id:{pts,done}}]}
let draft = null;     // round being entered: {index, sel, e:{id:{status,pts,tally}}}
let held = null;      // unfinished new round, set aside while an older one is corrected
let committing = false;
let setup = null;     // setup form contents
let showAll = false;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ game, draft, held })); } catch { /* private mode: play on without saving */ }
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.game?.players?.length) { game = s.game; draft = s.held || s.draft || null; }
  } catch { /* unreadable save: start clean */ }
}

/* Replay the game through `upto` rounds. The game stops at the first round where
   somebody finishes Phase 10; lowest total among that round's finishers wins. */
function replay(upto = game.rounds.length) {
  const st = new Map(game.players.map(p => [p.id, { ...p, delta: null, moved: false }]));
  let over = null;
  for (let i = 0; i < upto && !over; i++) {
    const finishers = [];
    for (const p of st.values()) {
      const e = game.rounds[i][p.id];
      p.delta = e ? e.pts : null;
      p.moved = !!e?.done;
      if (!e) continue;
      p.score += e.pts;
      if (e.done && ++p.phase > 10) finishers.push(p);
    }
    if (finishers.length) {
      const low = Math.min(...finishers.map(p => p.score));
      over = { round: i, finishers, winners: finishers.filter(p => p.score === low) };
    }
  }
  const players = [...st.values()];
  const wins = p => over?.winners.includes(p) ? 1 : 0;
  const ranked = [...players].sort((a, b) => wins(b) - wins(a) || b.phase - a.phase || a.score - b.score);
  return { players, ranked, over };
}

/* ---------- setup / edit players ---------- */
const blank = (name = "") => ({ id: uid(), name, phase: 1, score: 0 });
function openSetup(mode, players) {
  setup = {
    mode, // "new" | "edit"
    mid: mode === "edit" && (game.firstRound > 1 || game.players.some(p => p.phase > 1 || p.score)),
    round: mode === "edit" ? game.firstRound : 2,
    players: players || [blank(), blank(), blank()],
  };
  renderSetup();
  scrollTo(0, 0);
}
function renderSetup() {
  const s = setup, edit = s.mode === "edit";
  app.innerHTML = `
  <div class="setup">
    ${edit ? "" : `<div class="wordmark" role="img" aria-label="Phase 10">${["P", "H", "A", "S", "E", "10"].map((ch, i) =>
      `<span class="tile c-${COLORS[i % 4]}" style="--k:${i - 2.5};--i:${i}">${ch}</span>`).join("")}</div>`}
    <form class="paper ${s.mid ? "mid" : ""}" novalidate>
      <h1>${edit ? "Edit players" : "Who’s playing?"}</h1>
      <div class="seg" role="group" aria-label="Starting point">
        <button type="button" data-mid="0" aria-pressed="${!s.mid}">${edit ? "From round 1" : "New game"}</button>
        <button type="button" data-mid="1" aria-pressed="${s.mid}">${edit ? "Mid-game" : "Mid-game"}</button>
      </div>
      ${s.mid ? `<label class="roundno"><span>${edit ? "First round tracked here" : "Round you’re playing now"}</span>
        <input class="field num" data-round inputmode="numeric" maxlength="2" value="${s.round}"></label>` : ""}
      <ul class="people">${s.players.map((p, i) => `
        <li class="person" data-i="${i}">
          <input class="field" data-name aria-label="Player ${i + 1} name" placeholder="Player ${i + 1}" maxlength="18"
            autocomplete="off" autocapitalize="words" enterkeyhint="next" value="${esc(p.name)}">
          <button type="button" class="x" data-del aria-label="Remove ${esc(p.name || "player " + (i + 1))}" ${s.players.length <= 2 ? "disabled" : ""}>×</button>
          ${s.mid ? `<div class="start">
            <div class="stepper"><span class="lab">Phase</span>
              <button type="button" data-step="-1" aria-label="Lower phase" ${p.phase <= 1 ? "disabled" : ""}>−</button>
              ${tile(p.phase)}<span class="sr">Phase ${p.phase}</span>
              <button type="button" data-step="1" aria-label="Higher phase" ${p.phase >= 10 ? "disabled" : ""}>+</button></div>
            <label class="pts"><span class="lab">Points</span>
              <input class="field num" data-score inputmode="numeric" maxlength="4" placeholder="0" value="${p.score || ""}"></label>
          </div>` : ""}
        </li>`).join("")}</ul>
      ${s.players.length < MAX_PLAYERS ? `<button type="button" class="btn soft" data-add>Add a player</button>` : ""}
      ${edit && s.mid ? `<p>These are the phases and points from before round ${s.round}. To correct a later score, tap that round in the list instead.</p>` : ""}
      <p class="err" role="alert"></p>
      <div class="row">
        ${edit ? `<button type="button" class="btn soft" data-cancel style="min-height:56px">Cancel</button>` : ""}
        <button class="btn go">${edit ? "Save changes" : s.mid ? "Pick up the game" : "Start game"}</button>
      </div>
    </form>
    ${edit ? "" : `<p class="foot">Unofficial scorekeeper. Phase 10 is a trademark of Mattel.<br><a href="../../">More experiments</a></p>`}
  </div>`;
}
function rerenderSetup(focus) {
  renderSetup();
  $$(".wordmark .tile").forEach(t => { t.style.animation = "none"; });
  if (focus) $(focus)?.focus();
}
app.addEventListener("input", ev => {
  if (!setup) return;
  const t = ev.target;
  if (t.matches("[data-round]")) { t.value = t.value.replace(/\D/g, ""); setup.round = clampInt(t.value, 1, 99); return; }
  const p = setup.players[t.closest("[data-i]")?.dataset.i];
  if (!p) return;
  if (t.matches("[data-name]")) { p.name = t.value; t.classList.remove("bad"); $(".err").textContent = ""; }
  if (t.matches("[data-score]")) { t.value = t.value.replace(/\D/g, ""); p.score = clampInt(t.value, 0, 9999); }
});
app.addEventListener("keydown", ev => {
  if (!setup || ev.key !== "Enter" || !ev.target.matches("[data-name]")) return;
  ev.preventDefault();
  const all = $$("[data-name]"), i = all.indexOf(ev.target);
  if (all[i + 1]) all[i + 1].focus();
  else if (ev.target.value.trim() && setup.players.length < MAX_PLAYERS) addPerson();
});
function addPerson() {
  setup.players.push(blank());
  rerenderSetup(`[data-i="${setup.players.length - 1}"] [data-name]`);
}
app.addEventListener("submit", ev => {
  ev.preventDefault();
  if (!setup) return;
  const s = setup, edit = s.mode === "edit";
  // Untouched rows are ignored in a new game; an existing player can't lose their name.
  const kept = s.players.filter(p => p.name.trim() || (edit && game.players.some(q => q.id === p.id)));
  const fail = (msg, bad) => {
    $(".err").textContent = msg;
    $$("[data-name]").forEach((el, i) => el.classList.toggle("bad", bad(s.players[i])));
    $("[data-name].bad")?.focus();
  };
  if (kept.some(p => !p.name.trim())) return fail("Every player needs a name.", p => kept.includes(p) && !p.name.trim());
  if (kept.length < 2) return fail("Enter at least two names.", p => !p.name.trim());
  const seen = new Set(), dup = new Set();
  kept.forEach(p => { const k = p.name.trim().toLowerCase(); seen.has(k) ? dup.add(k) : seen.add(k); });
  if (dup.size) return fail("Two players have the same name. Add an initial to tell them apart.", p => dup.has(p.name.trim().toLowerCase()));
  const players = kept.map(p => ({ id: p.id, name: p.name.trim(), phase: s.mid ? p.phase : 1, score: s.mid ? p.score : 0 }));
  game = { firstRound: s.mid ? Math.max(1, s.round) : 1, players, rounds: edit ? game.rounds : [] };
  if (draft) { // keep a half-scored round in step with who is playing
    draft.e = Object.fromEntries(players.map(p => [p.id, draft.e[p.id] || { status: null, pts: null, tally: null }]));
    if (!draft.e[draft.sel]) draft.sel = players[0].id;
  }
  setup = null; showAll = false;
  save();
  renderGame();
  scrollTo(0, 0);
});

/* ---------- game screen ---------- */
function handHTML(n) {
  // One example hand per phase. Colors vary to show that only Phase 8 cares about them.
  let setNo = 0;
  const groups = PHASES[n - 1].slice(1).map(([kind, len]) => {
    const setValue = [7, 11][setNo] ?? 7;
    if (kind === "set") setNo++;
    const first = kind === "run" ? (len > 6 ? 2 : 3) : 0;
    const cards = Array.from({ length: len }, (_, i) => {
      const v = kind === "set" ? setValue : kind === "run" ? first + i : [1, 3, 4, 6, 8, 9, 12][i];
      const c = kind === "color" ? "green" : COLORS[(i * 3 + (i >> 2) + n) % 4];
      return `<span class="mini c-${c}" style="--k:${i - (len - 1) / 2}">${v}</span>`;
    });
    return `<div class="group">${cards.join("")}</div>`;
  });
  return `<div class="hand" aria-hidden="true">${groups.join("")}</div>`;
}
function phasesHTML(view) {
  const on = n => view.ranked.filter(p => p.phase === n).map(p => esc(p.name));
  const list = PHASES.map((_, i) => i + 1).filter(n => showAll || on(n).length);
  return list.map(n => `<article class="paper phase"><header>${tile(n)}<div>
      <h3><span class="sr">Phase ${n}: </span>${PHASES[n - 1][0]}</h3>
      <p class="on">${on(n).length ? names(on(n)) : "Nobody on this phase"}</p></div></header>${handHTML(n)}</article>`).join("");
}
function boardHTML(view) {
  const top = view.ranked[0], second = view.ranked[1];
  const clear = !view.over && (top.phase !== second.phase || top.score !== second.score);
  return view.ranked.map((p, i) => {
    const won = view.over?.winners.includes(p), done = p.phase > 10;
    const tag = won ? "Winner" : done ? "Finished" : clear && i === 0 ? "Leading" : "";
    return `<li class="paper player" data-id="${p.id}">
      ${tile(Math.min(p.phase, 10))}
      <div class="who"><div class="name"><span>${esc(p.name)}</span>${tag ? `<span class="tag">${tag}</span>` : ""}</div>
        <div class="pips" role="img" aria-label="${done ? "All 10 phases complete" : `On phase ${p.phase} of 10`}">${PHASES.map((_, j) =>
          `<i class="${colorOf(j + 1)} ${j + 1 < p.phase ? "done" : j + 1 === p.phase ? "now" : ""}"></i>`).join("")}</div></div>
      <div><div class="total num" data-total="${p.score}">${p.score}</div>
        <div class="delta">${p.delta == null ? "points" : p.delta ? "+" + p.delta : "went out"}</div></div>
    </li>`;
  }).join("");
}
function roundsHTML(view) {
  if (!game.rounds.length) return "";
  const phase = Object.fromEntries(game.players.map(p => [p.id, p.phase]));
  const rows = game.rounds.map((r, i) => {
    const after = view.over && i > view.over.round;
    const cells = game.players.map(p => {
      const e = r[p.id];
      if (!e) return "<td>–</td>";
      const n = phase[p.id];
      if (e.done) phase[p.id]++;
      return `<td>${e.pts}${e.done && n <= 10 ? `<span class="made ${colorOf(n)}"><span class="sr">completed phase </span>${n}</span>` : `<span class="made none"></span>`}</td>`;
    }).join("");
    const no = game.firstRound + i;
    return `<tr class="${after ? "after" : ""}"><th scope="row"><button class="btn soft small" data-edit="${i}" aria-label="Edit round ${no}">${no}</button></th>${cells}</tr>`;
  });
  return `<section><div class="head"><h2>Rounds</h2><span>Tap a round to fix it</span></div>
    <div class="paper rounds" tabindex="0" role="region" aria-label="Points by round"><table>
      <thead><tr><th scope="col">Round</th>${game.players.map(p => `<th scope="col">${esc(p.name)}</th>`).join("")}</tr></thead>
      <tbody>${rows.reverse().join("")}</tbody></table></div>
    <p class="key-note"><span class="made c-red" aria-hidden="true">1</span> A colored number is a phase completed that round.</p></section>`;
}
function winHTML({ winners, finishers }) {
  const others = finishers.filter(p => !winners.includes(p)).map(p => esc(p.name));
  const tie = winners.length > 1;
  const why = tie
    ? `Tied on ${winners[0].score} points. To break it, the tied players replay Phase 10 and the first to go out wins.`
    : others.length
      ? `Finished Phase 10 in the same round as ${names(others)}, with the lower total: ${winners[0].score}.`
      : `First to finish Phase 10, with ${winners[0].score} points.`;
  return `<section class="paper win"><h1>${names(winners.map(p => esc(p.name)))} ${tie ? "tie" : "wins"}!</h1><p>${why}</p>
    <div class="row"><button class="btn" data-rematch>Play again</button><button class="btn alt" data-new>New players</button></div></section>`;
}
function renderGame(before) {
  const view = replay(), over = view.over;
  const no = game.firstRound + (over ? over.round : game.rounds.length);
  app.innerHTML = `<div class="game">
    ${over ? winHTML(over) : ""}
    <div class="bar">${over ? `<h2>Final after round ${no}</h2>` : `<h1>Round ${no}</h1>`}
      <div class="row"><button class="btn table small" data-players>Players</button>${over ? "" : `<button class="btn table small" data-restart>New game</button>`}</div></div>
    <div class="cols">
      <section aria-label="Scoreboard"><ol class="board">${boardHTML(view)}</ol></section>
      ${over ? "" : `<section class="col-ref" id="ref"></section>`}
      ${roundsHTML(view)}
    </div></div>
    ${over ? "" : `<div class="dock"><button class="btn go" data-score-round>${draft && draft.index === game.rounds.length ? "Resume" : "Score"} round ${no}</button></div>`}`;
  if (!over) renderRef(view);
  if (before) animateFrom(before);
}
function renderRef(view = replay()) {
  $("#ref").innerHTML = `<div class="head"><h2>${showAll ? "All 10 phases" : "Phases in play"}</h2>
    <button class="btn table small" data-all>${showAll ? "Only in play" : "Show all 10"}</button></div>
    <div class="phases">${phasesHTML(view)}</div>`;
}

/* Slide rows to their new rank, count totals up, flip the tile of anyone who advanced. */
// measured from the board's own top, so a winner banner coming or going doesn't count as movement
const rowY = el => el.getBoundingClientRect().top - $(".board").getBoundingClientRect().top;
function snapshot() {
  return new Map($$(".player").map(el => [el.dataset.id, { y: rowY(el), score: +$("[data-total]", el).dataset.total, phase: $(".tile", el).textContent }]));
}
function animateFrom(before) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const el of $$(".player")) {
    const b = before.get(el.dataset.id);
    if (!b) continue;
    const dy = b.y - rowY(el);
    if (dy) el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 650, delay: 500, fill: "backwards", easing: "cubic-bezier(.3,1.2,.4,1)" });
    if ($(".tile", el).textContent !== b.phase) $(".tile", el).classList.add("flip");
    const t = $("[data-total]", el), to = +t.dataset.total, t0 = performance.now();
    if (to === b.score) continue;
    const tick = now => {
      const k = Math.min(1, Math.max(0, now - t0) / 600);
      t.textContent = Math.round(b.score + (to - b.score) * (1 - (1 - k) ** 3));
      if (k < 1 && t.isConnected) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
function confetti() {
  const box = $("#confetti");
  const rnd = (a, b) => a + Math.random() * (b - a);
  box.innerHTML = Array.from({ length: 44 }, (_, i) => `<span class="tile c-${COLORS[i % 4]}" style="left:${rnd(-2, 98)}%;--t:${rnd(2.4, 4.6)}s;--d:${rnd(0, 1.6)}s;--x:${rnd(-90, 90)}px;--rot:${rnd(-500, 500)}deg">${1 + i % 12}</span>`).join("");
  setTimeout(() => { box.innerHTML = ""; }, 6600);
}

app.addEventListener("click", ev => {
  const b = ev.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (setup) {
    const i = +b.closest("[data-i]")?.dataset.i;
    if ("mid" in d) { setup.mid = d.mid === "1"; rerenderSetup(`[data-mid="${d.mid}"]`); }
    else if ("add" in d) addPerson();
    else if ("del" in d) { setup.players.splice(i, 1); rerenderSetup(`[data-i="${Math.min(i, setup.players.length - 1)}"] [data-del]`); }
    else if ("step" in d) {
      const p = setup.players[i];
      p.phase = clampInt(p.phase + +d.step, 1, 10);
      rerenderSetup(`[data-i="${i}"] [data-step="${p.phase === 1 ? 1 : p.phase === 10 ? -1 : d.step}"]`);
    }
    else if ("cancel" in d) { setup = null; renderGame(); }
    return;
  }
  if ("scoreRound" in d) openRound(game.rounds.length);
  else if ("edit" in d) openRound(+d.edit);
  else if ("all" in d) { showAll = !showAll; renderRef(); $("[data-all]").focus(); }
  else if ("players" in d) openSetup("edit", game.players.map(p => ({ ...p })));
  else if ("rematch" in d) rematch();
  else if ("new" in d) newPlayers();
  else if ("restart" in d) ask("Start a new game?", "The scores from this game will be erased.", [
    ["Same players", rematch], ["Different players", newPlayers]], "Keep playing");
});
function rematch() {
  game = { firstRound: 1, players: game.players.map(p => blank(p.name)), rounds: [] };
  draft = null; showAll = false; save(); renderGame(); scrollTo(0, 0);
}
function newPlayers() { game = null; draft = null; showAll = false; save(); openSetup("new"); }

function ask(title, text, options, cancel) {
  askDlg.innerHTML = `<h2 id="ask-title">${title}</h2><p>${text}</p><div class="stack">${options.map(([label], i) =>
    `<button class="btn main" data-o="${i}">${label}</button>`).join("")}<button class="btn soft" data-o="-1" autofocus>${cancel}</button></div>`;
  askDlg.onclick = ev => {
    const o = ev.target.closest("[data-o]")?.dataset.o;
    if (o == null) return;
    askDlg.close();
    options[o]?.[1]();
  };
  askDlg.showModal();
}

/* ---------- scoring a round ---------- */
/* entry: status "out" | "made" | "missed" | null, pts number | null,
   tally: card values tapped so far (null while typing a number) */
let phaseAt = {}, tried = false;
const filled = e => e.status && e.pts != null;
const inRound = () => game.players.filter(p => draft.e[p.id]);

function openRound(index) {
  if (!draft || draft.index !== index) {
    held = draft;
    const old = game.rounds[index], e = {};
    for (const p of game.players) {
      const o = old?.[p.id];
      if (old && !o) continue; // joined after this round
      e[p.id] = o ? { status: o.done ? (o.pts ? "made" : "out") : "missed", pts: o.pts, tally: null } : { status: null, pts: null, tally: null };
    }
    draft = { index, e, sel: Object.keys(e)[0] };
  }
  phaseAt = Object.fromEntries(replay(index).players.map(p => [p.id, Math.min(10, p.phase)]));
  tried = false;
  roundDlg.innerHTML = `
    <div class="rhead"><h2 id="round-title">Round ${game.firstRound + index}</h2><button class="btn soft small" data-close>Close</button></div>
    <ul class="entries"></ul>
    <div class="pad">
      <div class="now"><div><strong></strong><span></span></div><output class="big num"></output></div>
      <div class="seg" role="group" aria-label="Result">
        <button data-status="missed">Missed it</button><button data-status="made">Made it</button><button data-status="out">Went out</button></div>
      <div class="keys">${[
        "1", "2", "3", ["red", 5, "1–9"], "4", "5", "6", ["blue", 10, "10–12"],
        "7", "8", "9", ["green", 15, "Skip"], "clear", "0", "back", ["yellow", 25, "Wild"],
      ].map(k => Array.isArray(k)
        ? `<button class="key add c-${k[0]}" data-add="${k[1]}" aria-label="Add ${k[1]} for a ${k[2]} card"><small>${k[2]}</small>+${k[1]}</button>`
        : k.length > 1 ? `<button class="key word" data-key="${k}">${k === "back" ? "Undo" : "Clear"}</button>` : `<button class="key" data-key="${k}">${k}</button>`).join("")}</div>
      <p class="hint" role="status"></p>
      <button class="btn go" data-next></button>
    </div>`;
  drawRound();
  if (!roundDlg.open) roundDlg.showModal();
  $(".pad [data-next]").focus({ preventScroll: true });
  showSelected();
  save();
}
const showSelected = () => $(".entry[aria-current=true]")?.scrollIntoView({ block: "nearest" });

function drawRound() {
  const ps = inRound();
  $(".entries").innerHTML = ps.map(p => {
    const e = draft.e[p.id], n = phaseAt[p.id];
    const st = { out: `<span class="ok">Went out</span>`, made: `<span class="ok">Made it</span>`, missed: `<span>Missed</span>` }[e.status] || "";
    return `<li><button class="entry ${tried && !filled(e) ? "miss" : ""}" data-sel="${p.id}" aria-current="${p.id === draft.sel}">
      ${tile(n)}<span class="nm">${esc(p.name)}</span><span class="st">${st}<b>${e.pts ?? "–"}</b></span></button></li>`;
  }).join("");
  const p = ps.find(q => q.id === draft.sel), e = draft.e[p.id], n = phaseAt[p.id];
  $(".pad strong").textContent = p.name;
  $(".pad .now span").textContent = `Phase ${n}: ${PHASES[n - 1][0]}`;
  const big = $(".pad .big");
  big.textContent = e.pts ?? 0;
  big.classList.toggle("empty", e.pts == null);
  $$("[data-status]").forEach(b => b.setAttribute("aria-pressed", b.dataset.status === e.status));
  $(".hint").textContent = hint(p, e, ps);
  const all = ps.every(q => filled(draft.e[q.id]));
  $("[data-next]").textContent = all ? `Save round ${game.firstRound + draft.index}` : "Next player";
}
function hint(p, e, ps) {
  if (tried && !filled(e)) return !e.status ? "Did they make their phase?" : "Add up the cards left in their hand";
  if (e.pts != null && e.pts % 5) return "Card values are all multiples of 5";
  if (e.status === "missed" && e.pts != null && e.pts < 50) return "Missing a phase leaves 10 cards, so at least 50";
  if (ps.every(q => filled(draft.e[q.id])) && !ps.some(q => draft.e[q.id].pts === 0)) return "Nobody went out this round. Is that right?";
  return "";
}
function touchPoints(e) {
  if (e.status === "out") e.status = "made";
}
function press(key) {
  const e = draft.e[draft.sel];
  if (key === "clear") { touchPoints(e); e.pts = null; e.tally = null; }
  else if (key === "back") {
    touchPoints(e);
    if (e.tally) { e.tally.pop(); e.pts = e.tally.length ? e.tally.reduce((a, b) => a + b) : null; if (!e.tally.length) e.tally = null; }
    else if (e.pts != null) e.pts = e.pts > 9 ? Math.floor(e.pts / 10) : null;
  } else {
    touchPoints(e);
    const base = e.tally || e.pts == null ? "" : String(e.pts); // a digit after card taps starts a new number
    if (base.length < 3) e.pts = +(base + key);
    e.tally = null;
  }
  changed();
}
function addCard(v) {
  const e = draft.e[draft.sel];
  touchPoints(e);
  if ((e.pts || 0) + v > 999) return;
  e.tally = [...(e.tally || (e.pts ? [e.pts] : [])), v];
  e.pts = (e.pts || 0) + v;
  changed();
}
function setStatus(s) {
  const e = draft.e[draft.sel];
  if (s === "out") {
    // only one player can go out
    for (const o of Object.values(draft.e)) if (o !== e && o.status === "out") Object.assign(o, { status: "made", pts: null, tally: null });
    Object.assign(e, { status: "out", pts: 0, tally: null });
  } else {
    if (e.status === "out") e.pts = null;
    e.status = s;
  }
  changed();
}
function changed() { drawRound(); save(); }

function next() {
  const ps = inRound(), at = ps.findIndex(p => p.id === draft.sel);
  if (!filled(draft.e[draft.sel])) { tried = true; drawRound(); return; }
  tried = false;
  const order = [...ps.slice(at + 1), ...ps.slice(0, at)];
  const todo = order.find(p => !filled(draft.e[p.id]));
  if (todo) { draft.sel = todo.id; changed(); showSelected(); return; }
  commitRound();
}
function commitRound() {
  const before = snapshot(), was = replay().over;
  const wasKey = was && was.winners.map(p => p.id).join();
  game.rounds[draft.index] = Object.fromEntries(Object.entries(draft.e).map(([id, e]) => [id, { pts: e.pts, done: e.status !== "missed" }]));
  draft = held; held = null;
  showAll = false;
  save();
  committing = true;
  roundDlg.close();
  const { over, ranked } = replay();
  scrollTo(0, 0);
  renderGame(before);
  if (over && over.winners.map(p => p.id).join() !== wasKey) confetti();
  say(over ? `${names(over.winners.map(p => p.name))} won the game.` : `Round saved. ${ranked[0].name} is in front.`);
}
roundDlg.addEventListener("click", ev => {
  const b = ev.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if ("close" in d) roundDlg.close();
  else if ("sel" in d) { draft.sel = d.sel; tried = false; changed(); $(`[data-sel="${d.sel}"]`).focus(); }
  else if ("status" in d) setStatus(d.status);
  else if ("key" in d) press(d.key);
  else if ("add" in d) addCard(+d.add);
  else if ("next" in d) next();
});
roundDlg.addEventListener("close", () => {
  if (committing) { committing = false; return; }
  if (draft.index < game.rounds.length) { draft = held; held = null; } // abandoned correction: keep the saved round
  save();
  renderGame();
});
roundDlg.addEventListener("keydown", ev => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if (/^\d$/.test(ev.key)) press(ev.key);
  else if (ev.key === "Backspace") press("back");
  else if (ev.key === "Enter" && !ev.target.closest("button:not([data-next])")) next();
  else return;
  ev.preventDefault();
});

load();
if (game) {
  renderGame();
  if (draft) openRound(draft.index);
} else openSetup("new");

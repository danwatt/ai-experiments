/* The page: draws the board, takes input, animates moves, remembers games. */
(function () {
  "use strict";

  const E = window.HexEngine;
  const T = window.HexTiles;
  const $ = (id) => document.getElementById(id);
  const ORDER = ["n", "ne", "se", "s", "sw", "nw"];
  const LETTER = { n: "W", ne: "E", se: "D", s: "S", sw: "A", nw: "Q" };
  const STORE = "hex2048:opus-5.6-extra";
  const UNDO_LIMIT = 60;

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const SLIDE = 130;
  const TURN = 240;
  const LAY = 170;

  // ---- Saved games: one for each "new tiles each move" setting ----

  const newSeed = () => (Math.random() * 2 ** 32) | 0;
  const freshGame = (perMove) => ({ state: E.create(newSeed(), perMove), history: [], best: 0, cheered: false });

  function load() {
    const fallback = { perMove: 1, games: { 1: freshGame(1), 2: freshGame(2) } };
    try {
      const saved = JSON.parse(localStorage.getItem(STORE));
      const ok = saved && saved.games[saved.perMove] &&
        [1, 2].every((k) => saved.games[k].state.cells.length === E.CELLS.length && Array.isArray(saved.games[k].history));
      return ok ? saved : fallback;
    } catch {
      return fallback;
    }
  }
  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify(store));
    } catch { /* private browsing or full storage: play on without saving */ }
  }

  const store = load();
  const game = () => store.games[store.perMove];

  // ---- Fixed drawings ----

  document.body.insertAdjacentHTML("afterbegin", T.sheet());
  $("wordmark").insertAdjacentHTML("beforeend", T.numberSvg(2) + T.face(2048) + T.numberSvg(48));

  // Cell centres in units of the cell's corner radius.
  const centre = E.CELLS.map((c) => ({ x: 1.5 * c.q, y: Math.sqrt(3) * (c.r + c.q / 2) }));
  const at = (i) => `translate(${(-50 + centre[i].x * 50).toFixed(2)}%, ${(-50 + (centre[i].y / Math.sqrt(3)) * 100).toFixed(2)}%)`;

  // The bed: bare mortar combed with a notched trowel, waiting for tiles.
  (function drawBed() {
    const place = (i) => `translate(${centre[i].x * 50} ${(centre[i].y * 50).toFixed(2)})`;
    const union = (stroke, width) => `<g fill="${stroke}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="miter">` +
      E.CELLS.map((_, i) => `<path transform="${place(i)}" d="${T.hexPath(50)}"/>`).join("") + "</g>";
    let comb = "";
    for (let y = -56; y <= 56; y += 8) comb += `M-60,${y}Q0,${y + 14} 60,${y}`;
    const cells = E.CELLS.map((c, i) => {
      const turn = ((c.q * 7 + c.r * 11 + 50) % 6) * 30 + 12;
      return `<g transform="${place(i)}"><path d="${T.hexPath(T.R)}" fill="var(--recess)"/>` +
        `<g clip-path="url(#cell-clip)"><path transform="rotate(${turn})" d="${comb}" fill="none" stroke="var(--comb)" stroke-width="2.6"/></g></g>`;
    }).join("");
    $("bed").innerHTML = `<svg viewBox="-200 -216.5 400 433"><clipPath id="cell-clip"><path d="${T.hexPath(T.R)}"/></clipPath>` +
      union("var(--curb)", 15) + union("var(--mortar)", 6) + cells + "</svg>";
  })();

  // Arrows sit straight out from the six corners of the board. On tall
  // screens the diagonal ones tuck into the free corners instead (--px, --py).
  const arrows = {};
  const ANGLE = { n: -90, ne: -30, se: 30, s: 90, sw: 150, nw: -150 };
  for (const dir of ORDER) {
    const a = ANGLE[dir] * Math.PI / 180;
    const [x, y] = [Math.cos(a), Math.sin(a)];
    const tuckX = Math.abs(x) < 0.01 ? 0 : Math.sign(x) * 3.3;
    const tuckY = Math.abs(x) < 0.01 ? y * 5 : Math.sign(y) * 3.5;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "arrow";
    button.dataset.dir = dir;
    button.style.cssText = `--x:${(x * 5).toFixed(3)};--y:${(y * 5).toFixed(3)};--px:${tuckX};--py:${tuckY.toFixed(3)}`;
    button.setAttribute("aria-label", `Slide ${E.DIRS[dir].name}`);
    button.innerHTML = `<svg viewBox="-50 -43.3 100 86.6" aria-hidden="true">
      <path class="plate" d="${T.hexPath(T.R)}"/>
      <path class="mark small" transform="rotate(${ANGLE[dir]})" d="M8,0H34M23,-10L34,0L23,10"/>
      <path class="mark large" transform="rotate(${ANGLE[dir]})" d="M-24,0H20M4,-18L22,0L4,18"/>
      <text x="${(-x * 14).toFixed(1)}" y="${(-y * 14 + 10).toFixed(1)}">${LETTER[dir]}</text></svg>`;
    $("arrows").append(button);
    arrows[dir] = button;
  }

  // ---- Tiles on the board ----

  const layer = $("tiles");
  const els = new Map(); // tile id -> element
  let leaving = []; // joined tiles still sliding to their last cell
  let leavingTimer = 0;

  function makeTile(tile, i) {
    const el = document.createElement("div");
    el.className = "tile";
    el.style.transform = at(i);
    el.innerHTML = `<svg viewBox="-50 -43.3 100 86.6" aria-hidden="true"><path d="${T.hexPath(T.R)}" transform="translate(0 3.4)" fill="#000" fill-opacity=".38"/></svg>` +
      T.face(tile.value) + T.label(tile.value);
    layer.append(el);
    els.set(tile.id, el);
    return el;
  }

  const animate = (el, frames, options) =>
    el.animate(frames, { easing: "ease-out", fill: "backwards", ...options, ...(calm.matches && { duration: 1, delay: 0 }) });

  const lay = (el, i, delay) =>
    animate(el, [
      { transform: at(i) + " scale(1.3)", opacity: 0 },
      { transform: at(i) + " scale(1)", opacity: 1 },
    ], { duration: LAY, delay });

  // Tiles share a six-fold pattern, so a 60 degree turn ends where it began.
  const turnFace = (el, options) =>
    animate(el.querySelector(".face"), [
      { transform: "rotate(-60deg) scale(1.02)" },
      { transform: "rotate(-15deg) scale(1.12)", offset: 0.6 },
      { transform: "rotate(0deg) scale(1)" },
    ], { duration: TURN, ...options });

  function clearLeaving() {
    clearTimeout(leavingTimer);
    leaving.forEach((el) => el.remove());
    leaving = [];
  }

  function rebuild(state) {
    clearLeaving();
    layer.replaceChildren();
    els.clear();
    state.cells.forEach((tile, i) => tile && makeTile(tile, i));
  }

  function animateMove(before, result) {
    clearLeaving();
    const { state, dest, merges, spawned } = result;
    const kept = new Set(state.cells.filter(Boolean).map((t) => t.id));
    before.cells.forEach((tile, i) => {
      if (!tile) return;
      const el = els.get(tile.id);
      el.getAnimations().forEach((a) => a.cancel());
      el.style.transform = at(dest[i]);
      if (dest[i] !== i) animate(el, [{ transform: at(i) }, { transform: at(dest[i]) }], { duration: SLIDE, easing: "cubic-bezier(.3,.1,.3,1)" });
      if (!kept.has(tile.id)) {
        els.delete(tile.id);
        leaving.push(el);
      }
    });
    for (const i of merges) {
      const el = makeTile(state.cells[i], i);
      el.style.zIndex = 1;
      animate(el, [{ opacity: 0 }, { opacity: 0 }], { duration: 1, delay: SLIDE - 1 });
      turnFace(el, { delay: SLIDE }).onfinish = () => { el.style.zIndex = ""; };
    }
    spawned.forEach((i, k) => lay(makeTile(state.cells[i], i), i, SLIDE * 0.7 + k * 50));
    leavingTimer = setTimeout(clearLeaving, calm.matches ? 0 : SLIDE);
  }

  // Undo runs the last slide backwards.
  function animateBack(state, dest) {
    rebuild(state);
    state.cells.forEach((tile, i) => {
      if (!tile) return;
      const el = els.get(tile.id);
      if (!dest) lay(el, i, 0);
      else if (dest[i] !== i) animate(el, [{ transform: at(dest[i]) }, { transform: at(i) }], { duration: SLIDE });
    });
  }

  // On making 2048 every tile turns, in a wave out from the new one.
  function wave(from) {
    game().state.cells.forEach((tile, i) => {
      if (!tile || i === from) return;
      const gap = Math.hypot(centre[i].x - centre[from].x, centre[i].y - centre[from].y);
      turnFace(els.get(tile.id), { duration: 420, delay: SLIDE + TURN * 0.6 + gap * 80 });
    });
  }

  function nudge(dir) {
    const a = ANGLE[dir] * Math.PI / 180;
    const off = `translate(${(Math.cos(a) * 7).toFixed(1)}px, ${(Math.sin(a) * 7).toFixed(1)}px)`;
    animate(layer, [{ transform: "none" }, { transform: off }, { transform: "none" }], { duration: 150 });
  }

  // ---- Everything around the board ----

  function showNumber(el, value) {
    if (el.dataset.value === String(value)) return;
    el.dataset.value = value;
    el.innerHTML = `<span class="sr">${value}</span>` + T.numberSvg(value);
  }

  function describe(state) {
    const columns = [];
    E.CELLS.forEach((c, i) => {
      const k = c.q + E.RADIUS;
      (columns[k] = columns[k] || []).push(state.cells[i] ? state.cells[i].value : "empty");
    });
    return columns.map((c, k) => `Column ${k + 1}: ${c.join(", ")}.`).join(" ");
  }

  function drawSamples(highest) {
    const end = Math.max(E.GOAL, highest);
    const list = $("samples");
    const key = String(highest);
    if (list.dataset.key === key) return;
    list.dataset.key = key;
    const last = Math.log2(end);
    list.innerHTML = Array.from({ length: 11 }, (_, i) => {
      const value = 2 ** (last - 10 + i);
      const made = value <= highest;
      const blank = `<svg viewBox="-50 -43.3 100 86.6" aria-hidden="true"><path d="${T.hexPath(T.R - 2)}"/></svg>`;
      return `<li class="${made ? "" : "blank"}" style="--i:${i};--odd:${i % 2}"><span class="sr">${value}${made ? "" : ", not yet"}</span>${made ? T.face(value) : blank}${T.label(value)}</li>`;
    }).join("");
  }

  function say(text) {
    $("status").textContent = text;
  }

  function refresh(message) {
    const g = game();
    const { state } = g;
    const over = E.isOver(state);
    if (state.score > g.best) g.best = state.score;

    showNumber($("score"), state.score);
    showNumber($("best"), g.best);
    drawSamples(E.highest(state));
    layer.setAttribute("aria-label", describe(state));
    for (const dir of ORDER) arrows[dir].setAttribute("aria-disabled", String(!E.canMove(state, dir)));
    $("undo").disabled = !g.history.length;
    document.querySelectorAll("[data-per-move]").forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.perMove) === store.perMove)));

    const moves = `${state.moves.toLocaleString("en")} ${state.moves === 1 ? "move" : "moves"}`;
    say(message || (state.moves ? moves : "Slide in six directions. Equal tiles join. Make 2048."));

    if (over) {
      notice({
        title: "No moves left", text: `Highest tile ${E.highest(state)}, in ${moves}.`, wait: 650,
        main: ["New game", newGame], other: g.history.length ? ["Undo", undo] : null,
      });
    } else if (state.won && !g.cheered) {
      notice({
        title: "You made 2048", text: `It took ${moves}.`, wait: 1100,
        main: ["Keep going", keepGoing], other: ["New game", newGame],
      });
    } else {
      closeNotice();
    }
    save();
  }

  let noticeTimer = 0;
  let noticeOpen = false;
  function notice({ title, text, wait, main, other }) {
    const open = () => {
      $("notice-title").textContent = title;
      $("notice-text").textContent = text;
      for (const [id, action] of [["notice-main", main], ["notice-other", other]]) {
        $(id).hidden = !action;
        if (action) [$(id).textContent, $(id).onclick] = action;
      }
      $("notice").hidden = false;
      $("notice-main").focus({ preventScroll: true });
    };
    clearTimeout(noticeTimer);
    noticeOpen = true;
    noticeTimer = setTimeout(open, calm.matches ? 0 : wait);
  }
  function closeNotice() {
    clearTimeout(noticeTimer);
    noticeOpen = false;
    if ($("notice").hidden) return;
    $("notice").hidden = true;
    document.activeElement?.blur();
  }

  // ---- Actions ----

  // `cheered` is whether the 2048 panel has been seen and dismissed.
  function remember(g, dest) {
    g.history.push({ state: g.state, dest, cheered: g.cheered });
    if (g.history.length > UNDO_LIMIT) g.history.shift();
  }

  function play(dir) {
    if (noticeOpen) return;
    const g = game();
    const before = g.state;
    const result = E.move(before, dir);
    flash(dir);
    if (!result) {
      nudge(dir);
      say(`Nothing can slide ${E.DIRS[dir].name}.`);
      return;
    }
    remember(g, result.dest);
    g.state = result.state;
    animateMove(before, result);
    if (result.gained) {
      const gain = $("gain");
      gain.textContent = `+${result.gained}`;
      gain.getAnimations().forEach((a) => a.cancel());
      gain.animate([
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none", offset: 0.15 },
        { opacity: 1, transform: "none", offset: 0.7 },
        { opacity: 0, transform: "none" },
      ], { duration: 900, delay: SLIDE });
    }
    if (result.state.won && !before.won) wave(result.merges.find((i) => result.state.cells[i].value >= E.GOAL));
    refresh();

    const value = (i) => result.state.cells[i].value;
    $("spoken").textContent = `Slid ${E.DIRS[dir].name}. ` +
      (result.merges.length ? `Made ${result.merges.map(value).join(", ")}. ` : "") + `Score ${result.state.score}.`;
  }

  function undo() {
    const g = game();
    const last = g.history.pop();
    if (!last) return;
    g.state = last.state;
    g.cheered = last.cheered;
    animateBack(last.state, last.dest);
    refresh(last.dest ? "" : "Back to your previous game.");
  }

  // The finished or abandoned game goes on the undo list, so starting over
  // needs no "are you sure".
  function newGame() {
    const g = game();
    if (g.state.moves) {
      remember(g, null);
    }
    g.cheered = false;
    g.state = E.create(newSeed(), store.perMove);
    animateBack(g.state, null);
    refresh();
  }

  function keepGoing() {
    game().cheered = true;
    refresh();
  }

  function setPerMove(count) {
    if (count === store.perMove) return;
    store.perMove = count;
    animateBack(game().state, null);
    refresh(game().state.moves ? "Picked up your other game." : "");
  }

  // ---- Input ----

  let side = ""; // "w" or "e" while the left or right arrow key is held
  let flashTimer = 0;
  function light(dirs) {
    clearTimeout(flashTimer);
    for (const dir of ORDER) arrows[dir].classList.toggle("lit", dirs.includes(dir));
  }
  // Back to normal, or to the pair of diagonals a held arrow key points at.
  const rest = () => light(side ? ["n" + side, "s" + side] : []);
  function flash(dir) {
    light([dir]);
    flashTimer = setTimeout(rest, 160);
  }

  // Keys are matched by position, so they form a ring on any keyboard layout.
  const KEYS = {
    KeyW: "n", KeyE: "ne", KeyD: "se", KeyS: "s", KeyA: "sw", KeyQ: "nw",
    Numpad8: "n", Numpad9: "ne", Numpad3: "se", Numpad2: "s", Numpad1: "sw", Numpad7: "nw",
  };
  const sides = { ArrowLeft: "w", ArrowRight: "e" };

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.code === "KeyZ") {
      event.preventDefault();
      undo();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { code } = event;
    if (sides[code]) {
      event.preventDefault();
      if (event.repeat || noticeOpen) return;
      side = sides[code];
      rest();
      say(`Hold ${side === "w" ? "left" : "right"} and press up or down to slide along a diagonal.`);
      return;
    }
    const dir = code === "ArrowUp" ? "n" + side : code === "ArrowDown" ? "s" + side : KEYS[code];
    if (dir) {
      event.preventDefault();
      if (!event.repeat) play(dir);
    } else if (event.repeat) {
      return;
    } else if (code === "KeyU" || code === "Backspace") {
      undo();
    } else if (code === "KeyN") {
      newGame();
    } else if (code === "Escape" && !$("notice").hidden && !E.isOver(game().state)) {
      keepGoing();
    }
  });
  const dropSide = () => { side = ""; rest(); };
  document.addEventListener("keyup", (event) => { if (sides[event.code] === side && side) dropSide(); });
  window.addEventListener("blur", dropSide);

  // Swipes: a move is made on release. Until then the matching arrow lights
  // up and the tiles lean, so a swipe can be corrected or taken back.
  const stage = $("stage");
  const START = 14; // px before a drag counts as aiming
  const COMMIT = 24; // px needed to make the move
  let swipe = null;
  let swiped = false; // the current press turned out to be a swipe, not a click

  function aim(dx, dy) {
    if (Math.hypot(dx, dy) < START) return "";
    if (Math.abs(dy) < Math.abs(dx) * 0.14) return "sideways";
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    return ORDER[((Math.round((angle + 90) / 60) % 6) + 6) % 6];
  }
  function lean(dir, distance) {
    const result = dir && dir !== "sideways" && E.move(game().state, dir);
    game().state.cells.forEach((tile, i) => {
      if (tile) els.get(tile.id).classList.toggle("leaning", Boolean(result) && result.dest[i] !== i);
    });
    if (!result) return;
    const a = ANGLE[dir] * Math.PI / 180;
    const amount = Math.min(distance * 0.22, stage.clientWidth * 0.03);
    layer.style.setProperty("--lean-x", `${(Math.cos(a) * amount).toFixed(1)}px`);
    layer.style.setProperty("--lean-y", `${(Math.sin(a) * amount).toFixed(1)}px`);
  }

  stage.addEventListener("pointerdown", (event) => {
    if (swipe) return;
    swiped = false;
    if (noticeOpen || event.button !== 0) return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, dir: "" };
  });
  window.addEventListener("pointermove", (event) => {
    if (!swipe || event.pointerId !== swipe.id) return;
    if (event.pointerType === "mouse" && !event.buttons) { // let go outside the window
      endSwipe(event, false);
      return;
    }
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    const dir = aim(dx, dy);
    if (dir !== swipe.dir) {
      swipe.dir = dir;
      light(dir && dir !== "sideways" ? [dir] : []);
    }
    lean(dir, Math.hypot(dx, dy));
  });
  function endSwipe(event, commit) {
    if (!swipe || event.pointerId !== swipe.id) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    lean("", 0);
    light([]);
    const dir = aim(dx, dy);
    if (!commit || !dir || Math.hypot(dx, dy) < COMMIT) return;
    swiped = true;
    if (dir === "sideways") say("No sideways slides. Aim up, down or along a diagonal.");
    else play(dir);
  }
  window.addEventListener("pointerup", (event) => endSwipe(event, true));
  window.addEventListener("pointercancel", (event) => endSwipe(event, false));

  $("arrows").addEventListener("click", (event) => {
    const button = event.target.closest(".arrow");
    const byKeyboard = event.detail === 0;
    if (button && (byKeyboard || !swiped)) play(button.dataset.dir);
  });
  $("undo").addEventListener("click", undo);
  $("new").addEventListener("click", newGame);
  document.querySelectorAll("[data-per-move]").forEach((b) =>
    b.addEventListener("click", () => setPerMove(Number(b.dataset.perMove))));

  rebuild(game().state);
  refresh(game().state.moves && !E.isOver(game().state) ? "Picked up where you left off." : "");
})();

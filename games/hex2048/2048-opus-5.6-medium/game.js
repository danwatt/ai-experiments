(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const S = 50, ROOT3 = Math.sqrt(3), STORE = "hex2048-opus-5.6-medium";

  // spawn = new tiles after every move
  const MODES = {
    classic: { label: "19 cells", radius: 2, spawn: 1 },
    crowded: { label: "19 cells, 2 new tiles a move", radius: 2, spawn: 2 },
    large: { label: "37 cells, 3 new tiles a move", radius: 3, spawn: 3 },
  };
  const CODES = {
    KeyW: 0, KeyE: 1, KeyD: 2, KeyS: 3, KeyA: 4, KeyQ: 5, ArrowUp: 0, ArrowDown: 3,
    Numpad8: 0, Numpad9: 1, Numpad3: 2, Numpad2: 3, Numpad1: 4, Numpad7: 5,
  };
  const LETTERS = ["W", "E", "D", "S", "A", "Q"];
  const COLORS = {
    2: "#f6f1e4", 4: "#fbe3a1", 8: "#fcc555", 16: "#f99b45", 32: "#f3704a", 64: "#d63d55",
    128: "#b83478", 256: "#9442ab", 512: "#6b56d0", 1024: "#2f73d6", 2048: "#fffbd6",
    4096: "#7ff0c0", 8192: "#3fc6c0",
  };
  const LIGHT_TEXT = new Set([64, 128, 256, 512, 1024]);
  const coarse = matchMedia("(pointer: coarse)").matches;
  const HINT = coarse
    ? "Swipe in any of six directions, or tap an arrow."
    : "Press Q W E A S D, drag the board, or click an arrow.";

  /* ---------- state ---------- */
  let store = {};
  try { store = JSON.parse(localStorage.getItem(STORE)) || {}; } catch {}
  store.best ||= {};
  store.games ||= {};
  if (!MODES[store.mode]) store.mode = "classic";

  let g; // {tiles, score, kept, history: [{tiles, score}]}
  let ids = 0;
  const nextId = () => ++ids;
  const mode = () => MODES[store.mode];
  const highest = () => Math.max(...g.tiles.map((t) => t.v));

  function save() {
    store.games[store.mode] = g;
    try { localStorage.setItem(STORE, JSON.stringify(store)); } catch {}
  }

  /* ---------- drawing ---------- */
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent?.append(n);
    return n;
  };
  const hexPath = (s) =>
    "M" + [0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i * Math.PI) / 3;
      return (s * Math.cos(a)).toFixed(2) + " " + (s * Math.sin(a)).toFixed(2);
    }).join("L") + "Z";
  const xy = (at) => {
    const [q, r] = at.split(",").map(Number);
    return [1.5 * S * q, ROOT3 * S * (r + q / 2)];
  };
  const place = (node, at) => {
    const [x, y] = xy(at);
    node.style.transform = `translate(${x}px, ${y}px)`;
  };

  const nodes = new Map(); // tile id -> <g>
  let doomed = [];         // merged-away tiles still sliding

  function drawBoard() {
    const R = mode().radius;
    const reach = ROOT3 * S * (R + 0.5) + 37;
    const w = reach * ROOT3 / 2 + 28, h = reach + 24;
    $("board").setAttribute("viewBox", [-w, -h, 2 * w, 2 * h].map((n) => n.toFixed(1)).join(" "));
    for (const id of ["rim", "wells", "arrows"]) $(id).replaceChildren();
    for (const c of Hex.cells(R)) {
      const [x, y] = xy(Hex.key(c.q, c.r));
      el("path", { d: hexPath(S), class: "rim", transform: `translate(${x} ${y})` }, $("rim"));
      el("path", { d: hexPath(S - 8), class: "well", transform: `translate(${x} ${y})` }, $("wells"));
    }
    Hex.DIRS.forEach((dir, i) => {
      const a = ((i * 60 - 90) * Math.PI) / 180;
      const arrow = el("g", {
        class: "arrow", role: "button", tabindex: 0, "aria-label": `Slide ${dir.name}`,
        transform: `translate(${reach * Math.cos(a)} ${reach * Math.sin(a)})`,
      }, $("arrows"));
      el("circle", { r: 32 }, arrow);
      el("path", { d: "M-15 5L0 -7L15 5", transform: `rotate(${i * 60})${coarse ? "" : " translate(0 -8)"}` }, arrow);
      if (!coarse) {
        const t = el("text", { x: -6 * Math.cos(a), y: -6 * Math.sin(a) }, arrow);
        t.textContent = LETTERS[i];
      }
      // Pointer clicks are handled by the board's pointerup; this covers screen readers.
      arrow.addEventListener("click", (e) => { if (e.detail === 0) play(i); });
      arrow.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); play(i); }
      });
    });
  }

  function addTile(t, cls) {
    const n = el("g", { class: "tile " + (cls || "") }, $("tiles"));
    const face = el("g", { class: "face" }, n);
    const fill = COLORS[t.v] || "#3fc6c0";
    el("path", { d: hexPath(S - 8), fill, stroke: fill }, face);
    const digits = String(t.v).length;
    const text = el("text", {
      "font-size": [0, 42, 40, 34, 28, 23, 19][digits] || 16,
      fill: LIGHT_TEXT.has(t.v) ? "#fff" : "#1d2440",
    }, face);
    text.textContent = t.v;
    place(n, t.at);
    nodes.set(t.id, n);
  }

  function drawAll() {
    $("tiles").replaceChildren();
    nodes.clear();
    doomed = [];
    g.tiles.forEach((t) => addTile(t));
    drawStatus();
  }

  function drawStatus() {
    const top = highest();
    $("score").textContent = g.score.toLocaleString();
    $("best").textContent = (store.best[store.mode] || 0).toLocaleString();
    $("undo").disabled = !g.history.length;
    document.body.dataset.sky = [32, 128, 256, 512, 1024].filter((v) => top >= v).length;
    const over = !Hex.canMove(g.tiles, mode().radius);
    if (over) {
      showCard("No moves left", `You scored ${g.score.toLocaleString()} and reached ${top.toLocaleString()}.`,
        "New game", newGame, "Undo", undo);
    } else if (top >= 2048 && !g.kept) {
      showCard("You made 2048", "Keep going for 4096, or start over.",
        "Keep going", () => { g.kept = true; save(); drawStatus(); }, "New game", newGame);
    } else $("card").hidden = true;
  }

  function showCard(title, text, main, onMain, alt, onAlt) {
    $("card-title").textContent = title;
    $("card-text").textContent = text;
    $("card-main").textContent = main;
    $("card-main").onclick = onMain;
    $("card-alt").textContent = alt;
    $("card-alt").onclick = onAlt;
    $("card").hidden = false;
    $("live").textContent = `${title}. ${text}`;
  }

  let hintTimer;
  function hint(text) {
    clearTimeout(hintTimer);
    $("hint").textContent = text || HINT;
    if (text) hintTimer = setTimeout(hint, 3500);
  }

  /* ---------- actions ---------- */
  function newGame() {
    g = { tiles: [], score: 0, kept: false, history: [] };
    for (let i = 0; i <= mode().spawn; i++) g.tiles.push(Hex.spawn(g.tiles, mode().radius, nextId));
    save();
    drawAll();
  }

  function play(dir) {
    if (!$("card").hidden) return;
    const { radius, spawn } = mode();
    const res = Hex.move(g.tiles, radius, dir, nextId);
    if (!res.moved) return hint(`Nothing can slide ${Hex.DIRS[dir].name}.`);
    hint();

    g.history.push({ tiles: g.tiles, score: g.score });
    if (g.history.length > 30) g.history.shift();
    g.tiles = res.tiles;
    g.score += res.gained;

    doomed.forEach((n) => n.remove()); // a fast second move cuts the last animation short
    doomed = [];
    const alive = new Set(g.tiles.map((t) => t.id));
    for (const s of res.slides) {
      const n = nodes.get(s.id);
      place(n, s.to);
      if (!alive.has(s.id)) { doomed.push(n); nodes.delete(s.id); }
    }
    res.merges.forEach((t) => addTile(t, "made"));
    for (let i = 0; i < spawn; i++) {
      const t = Hex.spawn(g.tiles, radius, nextId);
      if (t) { g.tiles.push(t); addTile(t, "born"); }
    }
    const sweep = doomed;
    setTimeout(() => sweep.forEach((n) => n.remove()), 340);

    store.best[store.mode] = Math.max(store.best[store.mode] || 0, g.score);
    save();
    $("live").textContent = `Score ${g.score}, highest tile ${highest()}`;
    drawStatus();
  }

  function undo() {
    const last = g.history.pop();
    if (!last) return;
    g.tiles = last.tiles;
    g.score = last.score;
    if (highest() < 2048) g.kept = false;
    save();
    hint();
    drawAll();
  }

  function openMode(name) {
    store.mode = name;
    g = store.games[name];
    drawBoard();
    if (!g) return newGame();
    ids = Math.max(ids, ...[g, ...g.history].flatMap((s) => s.tiles.map((t) => t.id)));
    save();
    drawAll();
  }

  /* ---------- input ---------- */
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) {
      if (e.code === "KeyZ" && !e.shiftKey && !e.altKey) { e.preventDefault(); undo(); }
      return;
    }
    if (e.target.tagName === "SELECT") return;
    if (e.code in CODES) { e.preventDefault(); if (!e.repeat) play(CODES[e.code]); }
    else if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      e.preventDefault();
      hint(e.code === "ArrowLeft"
        ? "There is no straight left on hexagons. Use Q or A."
        : "There is no straight right on hexagons. Use E or D.");
    }
  });

  const board = $("board");
  let drag = null;
  const aim = (dir) =>
    [...$("arrows").children].forEach((n, i) => n.classList.toggle("aim", i === dir));
  const heading = (e) => {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 22) return null;
    return (Math.round((Math.atan2(dy, dx) * 180 / Math.PI + 90) / 60) + 6) % 6;
  };
  board.addEventListener("pointerdown", (e) => {
    if (drag || e.button) return;
    const arrow = e.target.closest(".arrow");
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, tap: arrow ? [...arrow.parentNode.children].indexOf(arrow) : null };
    try { board.setPointerCapture(e.pointerId); } catch {}
  });
  board.addEventListener("pointermove", (e) => {
    if (drag?.id === e.pointerId) aim(heading(e) ?? drag.tap);
  });
  board.addEventListener("pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    const dir = heading(e) ?? drag.tap; // back at the start point: a drag is cancelled
    drag = null;
    aim(null);
    if (dir !== null) play(dir);
  });
  board.addEventListener("pointercancel", () => { drag = null; aim(null); });

  $("undo").onclick = undo;
  $("new").onclick = newGame;
  for (const [name, m] of Object.entries(MODES)) $("mode").add(new Option(m.label, name));
  $("mode").value = store.mode;
  $("mode").onchange = (e) => { openMode(e.target.value); e.target.blur(); };

  hint();
  openMode(store.mode);
})();

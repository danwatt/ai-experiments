(function () {
  'use strict';

  const { DIRS, createBoard, slide, legalMoves, spawn } = window.Hex2048;
  const board = createBoard(2);
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const S = 50;                    // hex side, in SVG units
  const STEP = S * Math.sqrt(3);   // distance between neighbouring cells
  const GOAL = 11;                 // 2 ** 11 = 2048
  const HISTORY = 40;
  const KEY = 'hex2048-opus-5.6-high';
  const LETTERS = ['W', 'E', 'D', 'S', 'A', 'Q'];

  const pos = board.cells.map((c) => ({ x: c.x * S, y: c.y * S }));

  // [glaze, number], from 2 upward: cool to hot, gold at 2048, black beyond it.
  const DARK = '#1b2233', LIGHT = '#fff', GOLD = '#f6c62d';
  const GLAZE = [
    null,
    ['#efeadd', DARK], ['#c9d8ea', DARK], ['#8dbbe6', DARK], ['#3f7fc9', LIGHT],
    ['#2b4fae', LIGHT], ['#5b3da6', LIGHT], ['#92308c', LIGHT], ['#c62f5c', LIGHT],
    ['#d9482b', LIGHT], ['#f0912b', DARK], [GOLD, DARK],
    ['#0c0f18', GOLD], ['#0c0f18', '#ff8f6b'], ['#0c0f18', '#8dbbe6'], ['#0c0f18', LIGHT],
  ];
  const glaze = (rank) => GLAZE[Math.min(rank, GLAZE.length - 1)];

  const shade = (hex, k) => '#' + [1, 3, 5].map((i) =>
    Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

  /* ------------------------------------------------ SVG helpers */

  function el(name, attrs, parent) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  /** Closed path through points, with rounded corners. */
  function roundedPath(points, radius) {
    let d = '';
    points.forEach((p, i) => {
      const a = points[(i + points.length - 1) % points.length];
      const b = points[(i + 1) % points.length];
      const toward = (t) => {
        const k = radius / Math.hypot(t[0] - p[0], t[1] - p[1]);
        return (p[0] + (t[0] - p[0]) * k).toFixed(2) + ' ' + (p[1] + (t[1] - p[1]) * k).toFixed(2);
      };
      d += `${i ? 'L' : 'M'}${toward(a)}Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${toward(b)}`;
    });
    return d + 'Z';
  }

  function hexPath(side, radius) {
    return roundedPath([0, 1, 2, 3, 4, 5].map((i) => {
      const a = i * Math.PI / 3;
      return [Math.cos(a) * side, Math.sin(a) * side];
    }), radius);
  }

  /* ------------------------------------------------ board drawing */

  const ARROW_AT = STEP * 2 + S * 1.52;
  const HALF_W = ARROW_AT * DIRS[1].x + 24;
  const HALF_H = ARROW_AT + 24;
  const stage = $('stage');
  const svg = $('board');
  svg.setAttribute('viewBox', `${-HALF_W} ${-HALF_H} ${HALF_W * 2} ${HALF_H * 2}`);
  stage.style.setProperty('--ratio', HALF_W / HALF_H);

  const at = (p) => `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`;
  [['slab-edge', hexPath(S * 1.17, 9), 8], ['slab', hexPath(S * 1.17, 9), 0], ['well', hexPath(S * 0.91, 7), 0]]
    .forEach(([cls, d, dy]) => pos.forEach((p) =>
      el('path', { class: cls, d, transform: at({ x: p.x, y: p.y + dy }) }, svg)));
  const layer = el('g', {}, svg);

  const TILE = hexPath(S * 0.9, 7);
  const FONT = [0, 50, 47, 37, 29, 23, 19];

  function paintTile(g, rank) {
    const [color, ink] = glaze(rank);
    const label = String(2 ** rank);
    g.replaceChildren();
    el('path', { d: TILE, fill: rank > GOAL ? '#4a3a10' : shade(color, 0.68), transform: 'translate(0 3)' }, g);
    el('path', { d: TILE, fill: color, transform: 'translate(0 -3)' }, g);
    // Three-digit tiles get an inlaid ring, 2048 and up a heavier one.
    if (rank >= 7) {
      el('path', {
        class: 'inlay', d: hexPath(S * 0.81, 6), stroke: ink, transform: 'translate(0 -3)',
        'stroke-width': rank >= GOAL ? 3.5 : 1.5, 'stroke-opacity': rank >= GOAL ? 0.8 : 0.5,
      }, g);
    }
    const size = FONT[Math.min(label.length, FONT.length - 1)];
    el('text', { y: (size * 0.35 - 3).toFixed(1), 'font-size': size, fill: ink }, g).textContent = label;
  }

  /* ------------------------------------------------ direction buttons */

  const arrows = DIRS.map((d, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'arrow';
    b.setAttribute('aria-label', `Slide ${d.name.replace('-', ' and ')}`);
    b.title = `Slide ${d.name} (${LETTERS[i]})`;
    b.style.left = (50 + (d.x * ARROW_AT) / HALF_W * 50) + '%';
    b.style.top = (50 + (d.y * ARROW_AT) / HALF_H * 50) + '%';
    // A pointer aimed outward. (An equilateral triangle looks the same turned 120 degrees.)
    const pointer = [[0, -25], [17, 0], [11, 15], [-11, 15], [-17, 0]];
    b.innerHTML = `<svg viewBox="-26 -26 52 52" aria-hidden="true"><path transform="rotate(${i * 60})" d="${roundedPath(pointer, 4)}"/></svg><span aria-hidden="true">${LETTERS[i]}</span>`;
    b.addEventListener('click', () => play(i));
    $('arrows').appendChild(b);
    return b;
  });

  /* ------------------------------------------------ saved state */

  const save = { mode: 2, sound: false, games: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && raw.games) {
      if (raw.mode === 1 || raw.mode === 2) save.mode = raw.mode;
      save.sound = raw.sound === true;
      for (const m of [1, 2]) {
        const g = raw.games[m];
        if (g && Array.isArray(g.grid) && g.grid.length === board.cells.length && Array.isArray(g.history)) save.games[m] = g;
      }
    }
  } catch (e) { /* storage blocked or damaged: start fresh */ }

  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* play on without saving */ }
  }

  function deal(previous) {
    let grid = new Array(board.cells.length).fill(0);
    let rng = Math.floor(Math.random() * 2 ** 32);
    for (let i = 0; i < 2; i++) ({ grid, rng } = spawn(grid, rng));
    return {
      grid, rng, score: 0, moves: 0, won: false,
      best: previous ? previous.best : 0,
      history: previous ? previous.history : [],
    };
  }

  const snapshot = (g) => ({ grid: g.grid, rng: g.rng, score: g.score, moves: g.moves, won: g.won });

  function remember(g) {
    g.history.push(snapshot(g));
    if (g.history.length > HISTORY) g.history.shift();
  }

  let game;

  /* ------------------------------------------------ animation
   * The game state changes the moment a move is made. Everything below only
   * catches the picture up, and settle() can finish it early at any time. */

  let nodes = new Map();     // cell index -> tile on screen
  let motion = null;         // the slide in progress
  let drag = null;           // the drag in progress
  let raf = 0, last = 0;

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const easeOut = (t) => 1 - (1 - t) ** 3;

  function addNode(cell, rank, grow) {
    const n = { g: el('g', { class: 'tile' }, layer), x: pos[cell].x, y: pos[cell].y, tx: pos[cell].x, ty: pos[cell].y, scale: 1, fx: null };
    paintTile(n.g, rank);
    if (grow && !reduced.matches) n.fx = { kind: 'grow', t0: performance.now() };
    place(n);
    nodes.set(cell, n);
    return n;
  }

  function place(n) {
    n.g.setAttribute('transform', `translate(${n.x.toFixed(2)} ${n.y.toFixed(2)})${n.scale === 1 ? '' : ` scale(${n.scale.toFixed(3)})`}`);
  }

  function rebuild(grow) {
    motion = null;
    layer.replaceChildren();
    nodes = new Map();
    game.grid.forEach((v, i) => { if (v) addNode(i, v, grow); });
    wake();
  }

  function wake() {
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(50, now - last);
    last = now;
    let busy = false;

    if (motion) {
      const t = clamp((now - motion.t0) / motion.time);
      const e = easeOut(t);
      nodes.forEach((n) => { n.x = n.sx + (n.tx - n.sx) * e; n.y = n.sy + (n.ty - n.sy) * e; });
      if (t >= 1) settle();
      busy = true;
    } else {
      // Follow the finger, or drift home after a cancelled drag.
      const k = reduced.matches ? 1 : 1 - Math.exp(-dt / 22);
      nodes.forEach((n) => {
        const dx = n.tx - n.x, dy = n.ty - n.y;
        if (Math.abs(dx) + Math.abs(dy) < 0.1) { n.x = n.tx; n.y = n.ty; }
        else { n.x += dx * k; n.y += dy * k; busy = true; }
      });
    }

    nodes.forEach((n) => {
      if (n.fx) {
        const t = clamp((now - n.fx.t0) / (n.fx.kind === 'grow' ? 150 : 170));
        n.scale = n.fx.kind === 'grow' ? 0.3 + 0.7 * easeOut(t) : 1 + 0.16 * Math.sin(Math.PI * t);
        if (t >= 1) { n.scale = 1; n.fx = null; }
        busy = true;
      }
      place(n);
    });
    if (busy) wake();
  }

  /** Finish the running slide: join merged tiles, add the new ones. */
  function settle() {
    if (!motion) return;
    const { result, spawned, after } = motion;
    motion = null;
    const old = nodes;
    nodes = new Map();
    for (const { from, to } of result.moves) {
      const n = old.get(from);
      if (nodes.has(to)) { n.g.remove(); continue; }
      n.x = n.tx = pos[to].x;
      n.y = n.ty = pos[to].y;
      nodes.set(to, n);
    }
    for (const cell of result.merges) {
      const n = nodes.get(cell);
      paintTile(n.g, result.grid[cell]);
      layer.appendChild(n.g);
      if (!reduced.matches) n.fx = { kind: 'pop', t0: performance.now() };
    }
    nodes.forEach(place);
    for (const cell of spawned) addNode(cell, after[cell], true);
    wake();
  }

  /** Tiles lean toward a wall they can't move closer to. */
  function bump(dir) {
    if (reduced.matches || !layer.animate) return;
    const d = DIRS[dir];
    layer.animate([
      { transform: 'translate(0, 0)' },
      { transform: `translate(${d.x * 6}px, ${d.y * 6}px)`, offset: 0.35 },
      { transform: 'translate(0, 0)' },
    ], { duration: 150, easing: 'ease-out' });
  }

  /* ------------------------------------------------ moves */

  function play(dir) {
    if (dialogOpen()) return;
    settle();
    const result = slide(board, game.grid, dir);
    if (!result.changed) { bump(dir); return; }

    remember(game);
    let grid = result.grid, rng = game.rng;
    const spawned = [];
    for (let i = 0; i < save.mode; i++) {
      const s = spawn(grid, rng);
      if (s.at < 0) break;
      ({ grid, rng } = s);
      spawned.push(s.at);
    }
    game.grid = grid;
    game.rng = rng;
    game.score += result.gained;
    game.moves++;
    game.best = Math.max(game.best, game.score);

    const reached = !game.won && Math.max(...result.grid) >= GOAL;
    if (reached) game.won = true;
    store();

    let far = 0;
    for (const { from, to } of result.moves) {
      const n = nodes.get(from);
      n.sx = n.x; n.sy = n.y;
      n.tx = pos[to].x; n.ty = pos[to].y;
      far = Math.max(far, Math.hypot(n.tx - n.sx, n.ty - n.sy));
    }
    const time = reduced.matches || document.hidden ? 0 : 60 + 75 * Math.min(1, far / (2 * STEP));
    motion = { result, spawned, after: grid, t0: performance.now(), time };
    if (!time) settle();
    wake();

    clang(result, time);
    refresh();
    showGain(result.gained);
    announce(DIRS[dir].name, result, spawned);
    if (reached) openDialog('won', 1100);   // let the new tile be seen first
    else if (isOver()) openDialog('over', 800);
  }

  const isOver = () => !legalMoves(board, game.grid).some(Boolean);

  function undo() {
    if (!game.history.length) return;
    closeDialog();
    Object.assign(game, game.history.pop());
    store();
    rebuild(false);
    refresh();
    $('live').textContent = `Undone. Score ${game.score}.`;
  }

  function newGame() {
    closeDialog();
    // The old game goes on the undo stack, so this needs no confirmation.
    if (game.moves) remember(game);
    game = save.games[save.mode] = deal(game);
    store();
    rebuild(true);
    refresh();
    $('live').textContent = 'New game.';
  }

  /** Each mode keeps its own game and best score. */
  function setMode(mode) {
    closeDialog();
    drag = null;
    save.mode = mode;
    game = save.games[mode] = save.games[mode] || deal(null);
    store();
    rebuild(true);
    refresh();
    if (isOver()) openDialog('over', 0);
  }

  /* ------------------------------------------------ everything around the board */

  const number = (n) => n.toLocaleString('en-US');

  function refresh() {
    $('score').textContent = number(game.score);
    $('best').textContent = number(game.best);
    $('undo').disabled = !game.history.length;
    $('hint').classList.toggle('done', game.moves > 2);
    legalMoves(board, game.grid).forEach((ok, i) => arrows[i].setAttribute('aria-disabled', String(!ok)));
    document.querySelector(`input[name=mode][value="${save.mode}"]`).checked = true;
    $('sound').textContent = save.sound ? 'Sound on' : 'Sound off';
    $('sound').setAttribute('aria-pressed', String(save.sound));
    svg.setAttribute('aria-label', describe());
    drawLadder();
  }

  /** The board read column by column, for screen readers. */
  function describe() {
    const columns = [];
    board.cells.forEach((c, i) => {
      (columns[c.q + board.radius] = columns[c.q + board.radius] || []).push(game.grid[i] ? 2 ** game.grid[i] : 'empty');
    });
    return 'Game board. ' + columns.map((c, i) => `Column ${i + 1}: ${c.join(', ')}.`).join(' ');
  }

  let ladderTop = -1;
  function drawLadder() {
    const top = Math.max(...game.grid);
    if (top === ladderTop) return;
    ladderTop = top;
    const ladder = $('ladder');
    const end = Math.max(GOAL, top), first = end - GOAL + 1;
    ladder.setAttribute('viewBox', `0 0 ${GOAL * 32 - 2} 28`);
    ladder.setAttribute('aria-label', `Highest tile ${2 ** top}`);
    ladder.replaceChildren();
    for (let r = first; r <= end; r++) {
      const g = el('g', { class: (r <= top ? 'got' : '') + (r === top ? ' top' : ''), transform: `translate(${(r - first) * 32 + 15} 14)` }, ladder);
      const p = el('path', { d: hexPath(14.5, 2.5) }, g);
      const label = String(2 ** r);
      const size = [0, 15, 14, 11.5, 9, 7.5, 6][Math.min(label.length, 6)];
      const t = el('text', { y: size * 0.36, 'font-size': size }, g);
      t.textContent = label;
      if (r <= top) { p.style.fill = glaze(r)[0]; t.style.fill = glaze(r)[1]; }
    }
  }

  function showGain(points) {
    if (!points || !$('gain').animate) return;
    $('gain').textContent = '+' + number(points);
    $('gain').animate([
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 1, transform: 'translateY(0)', offset: 0.5 },
      { opacity: 0, transform: reduced.matches ? 'none' : 'translateY(5px)' },
    ], { duration: 800 });
  }

  function announce(name, result, spawned) {
    const merged = result.merges.map((c) => 2 ** result.grid[c]).sort((a, b) => b - a);
    $('live').textContent = `${name.replace('-', ' ')}. ${merged.length ? 'Made ' + merged.join(', ') + '. ' : ''}` +
      `New ${spawned.map((c) => 2 ** game.grid[c]).join(', ')}. Score ${game.score}.`;
  }

  /* ------------------------------------------------ win / game over */

  let dialogTimer = 0;
  let dialogKind = null;
  const dialogOpen = () => dialogKind !== null;

  function openDialog(kind, delay) {
    dialogKind = kind;
    drag = null;
    clearTimeout(dialogTimer);
    dialogTimer = setTimeout(() => {
      const won = kind === 'won';
      $('dialog-title').textContent = won ? 'You made 2048' : 'No moves left';
      $('dialog-text').textContent = won
        ? `${number(game.score)} points in ${number(game.moves)} moves. The tiles keep doubling from here.`
        : `${number(game.score)} points in ${number(game.moves)} moves. Your highest tile was ${2 ** Math.max(...game.grid)}.`;
      $('dialog-main').textContent = won ? 'Keep playing' : 'New game';
      $('dialog-other').textContent = won ? 'New game' : 'Undo last move';
      $('arrows').inert = true;
      $('dialog').hidden = false;
      $('dialog-main').focus({ preventScroll: true });
    }, delay);
  }

  function closeDialog() {
    clearTimeout(dialogTimer);
    dialogKind = null;
    $('dialog').hidden = true;
    $('arrows').inert = false;
  }

  function keepPlaying() {
    closeDialog();
    // The winning move can also be the one that fills the board.
    if (isOver()) openDialog('over', 0);
  }

  $('dialog-main').addEventListener('click', () => (dialogKind === 'won' ? keepPlaying() : newGame()));
  $('dialog-other').addEventListener('click', () => (dialogKind === 'won' ? newGame() : undo()));

  /* ------------------------------------------------ sound: a tap of porcelain, higher for bigger tiles */

  let audio = null;
  function clang(result, delay) {
    if (!save.sound) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio = audio || new Ctx();
    if (audio.state === 'suspended') audio.resume();
    const ranks = [...new Set(result.merges.map((c) => result.grid[c]))].sort((a, b) => a - b).slice(-3);
    const start = audio.currentTime + delay / 1000;
    const note = (freq, when, volume, length) => {
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(volume, when + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(when);
      osc.stop(when + length);
    };
    if (!ranks.length) note(190, start, 0.05, 0.07);
    ranks.forEach((r, i) => {
      const steps = [0, 2, 4, 7, 9];
      const f = 330 * 2 ** ((steps[r % 5] + 12 * Math.floor(r / 5)) / 12);
      note(f, start + i * 0.045, 0.12, 0.35);
      note(f * 2.76, start + i * 0.045, 0.04, 0.12);
    });
  }

  /* ------------------------------------------------ dragging and swiping */

  function aim(e) {
    const scale = svg.getBoundingClientRect().width / (HALF_W * 2);   // px per unit
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.px = Math.hypot(dx, dy);
    let dir = -1;
    if (drag.px > 7) {
      const along = DIRS.map((d) => dx * d.x + dy * d.y);
      dir = along.indexOf(Math.max(...along));
      // Don't flicker between two directions near the line dividing them.
      if (drag.dir >= 0 && along[dir] - along[drag.dir] < drag.px * 0.1) dir = drag.dir;
      drag.along = along[dir];
    }
    if (dir !== drag.dir) {
      drag.dir = dir;
      drag.result = dir < 0 ? null : slide(board, game.grid, dir);
      arrows.forEach((a, i) => a.classList.toggle('on', i === dir && drag.result.changed));
    }
    nodes.forEach((n, cell) => { n.tx = pos[cell].x; n.ty = pos[cell].y; });
    if (dir >= 0) {
      const d = DIRS[dir];
      const reach = Math.max(0, drag.along / scale);
      for (const { from, to } of drag.result.moves) {
        const room = Math.hypot(pos[to].x - pos[from].x, pos[to].y - pos[from].y);
        const go = drag.result.changed ? Math.min(reach, room) : Math.min(reach * 0.1, 6);
        const n = nodes.get(from);
        n.tx += d.x * go;
        n.ty += d.y * go;
      }
    }
    wake();
  }

  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!cancelled) aim(e);
    const { dir, along, t0, result } = drag;
    drag = null;
    stage.classList.remove('dragging');
    arrows.forEach((a) => a.classList.remove('on'));
    nodes.forEach((n, cell) => { n.tx = pos[cell].x; n.ty = pos[cell].y; });
    // Short but quick counts as a flick; a slow drag has to go a bit further.
    const enough = dir >= 0 && along > (performance.now() - t0 < 250 ? 14 : 26);
    if (!cancelled && enough && result.changed) play(dir);
    else wake();
  }

  const area = stage.parentElement;   // swipes may start beside the board too
  area.addEventListener('pointerdown', (e) => {
    if (drag || dialogOpen() || e.button !== 0 || e.target.closest('button')) return;
    settle();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: performance.now(), dir: -1, along: 0, px: 0, result: null };
    try { area.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    stage.classList.add('dragging');
  });
  area.addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id) aim(e); });
  area.addEventListener('pointerup', (e) => endDrag(e, false));
  area.addEventListener('pointercancel', (e) => endDrag(e, true));
  area.addEventListener('contextmenu', (e) => { if (drag) e.preventDefault(); });

  /* ------------------------------------------------ keyboard */

  // Physical keys, so the hexagon of letters keeps its shape on any layout.
  const KEYS = {
    KeyW: 0, KeyE: 1, KeyD: 2, KeyS: 3, KeyA: 4, KeyQ: 5,
    Numpad8: 0, Numpad9: 1, Numpad3: 2, Numpad2: 3, Numpad1: 4, Numpad7: 5,
    ArrowUp: 0, ArrowDown: 3,
  };

  addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.code === 'KeyZ') {
      e.preventDefault();
      undo();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code.startsWith('Arrow') && e.target.closest && e.target.closest('input')) return;
    let dir = KEYS[e.code];
    if (e.code === 'ArrowLeft') dir = e.shiftKey ? 4 : 5;
    if (e.code === 'ArrowRight') dir = e.shiftKey ? 2 : 1;
    if (dir !== undefined) {
      e.preventDefault();
      if (e.repeat || drag) return;
      arrows[dir].classList.add('on');
      setTimeout(() => arrows[dir].classList.remove('on'), 110);
      play(dir);
    } else if (!e.repeat && !drag) {
      if (e.code === 'KeyU') undo();
      if (e.code === 'KeyN') newGame();
    }
  });

  /* ------------------------------------------------ controls and start */

  $('undo').title = 'Undo (U)';
  $('new').title = 'New game (N)';
  $('undo').addEventListener('click', undo);
  $('new').addEventListener('click', newGame);
  $('sound').addEventListener('click', () => { save.sound = !save.sound; store(); refresh(); });
  document.querySelectorAll('input[name=mode]').forEach((i) => i.addEventListener('change', () => setMode(+i.value)));
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle(); });

  setMode(save.mode);
})();

/* Drawing, input and saving. The rules live in game.js. */
(function () {
  'use strict';

  const G = window.Hex2048;
  // Every demo on a shared host shares localStorage, so keep the keys specific.
  const SAVE_KEY = 'hex2048-sonnet-5.6-high:save';
  const BEST_KEY = 'hex2048-sonnet-5.6-high:best';
  const UNDO_LIMIT = 3;
  const SIZE = 50; // hex circumradius in SVG units
  const SQRT3 = Math.sqrt(3);
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const DIR_NAMES = { n: 'up', ne: 'up-right', se: 'down-right', s: 'down', sw: 'down-left', nw: 'up-left' };
  const KEYS = {
    KeyQ: 'nw', KeyW: 'n', KeyE: 'ne', KeyA: 'sw', KeyS: 's', KeyD: 'se',
    Numpad7: 'nw', Numpad8: 'n', Numpad9: 'ne', Numpad1: 'sw', Numpad2: 's', Numpad3: 'se',
    ArrowUp: 'n', ArrowDown: 's',
  };

  const $ = (id) => document.getElementById(id);
  const boardEl = $('board');
  const areaEl = $('board-area');
  const newButton = $('new');
  const undoButton = $('undo');

  let game;
  let history = [];
  let best = 0;
  let tileLayer;
  let tileEls = new Map(); // tile id -> <g>
  let armTimer = 0;
  let helpTimer = 0;
  const helpHtml = $('help').innerHTML;

  /* ---------- storage ---------- */

  function read(name) {
    try {
      return JSON.parse(localStorage.getItem(name));
    } catch {
      return null;
    }
  }

  function write(name, value) {
    try {
      localStorage.setItem(name, JSON.stringify(value));
    } catch {
      /* private browsing or full: the game still works, it just isn't kept */
    }
  }

  const save = () => write(SAVE_KEY, { game, history });

  /* ---------- drawing ---------- */

  function el(name, attrs, parent) {
    const node = document.createElementNS(SVG_NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  const center = (q, r) => [SIZE * 1.5 * q, SIZE * SQRT3 * (r + q / 2)];

  /* Flat-topped hexagon around the origin, corners optionally rounded. */
  function hexPath(radius, round = 0, rotate = 0) {
    const pts = [0, 1, 2, 3, 4, 5].map((i) => {
      const a = (Math.PI / 180) * (60 * i + rotate);
      return [radius * Math.cos(a), radius * Math.sin(a)];
    });
    const toward = (from, to) => {
      const t = round / radius; // side length equals radius
      return `${(from[0] + (to[0] - from[0]) * t).toFixed(2)} ${(from[1] + (to[1] - from[1]) * t).toFixed(2)}`;
    };
    return (
      pts
        .map((p, i) => {
          const prev = pts[(i + 5) % 6];
          const next = pts[(i + 1) % 6];
          return `${i ? 'L' : 'M'}${toward(p, prev)}Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${toward(p, next)}`;
        })
        .join('') + 'Z'
    );
  }

  function drawBoard() {
    const R = G.RADIUS;
    const pad = 12;
    const halfW = SIZE * (1.5 * R + 1) + pad;
    const halfH = SIZE * SQRT3 * (R + 0.5) + pad;
    boardEl.setAttribute('viewBox', `${-halfW} ${-halfH} ${halfW * 2} ${halfH * 2}`);

    // The backing is each cell drawn oversized, which merges into one outline.
    for (const [q, r] of G.cells(R)) {
      const [x, y] = center(q, r);
      el('path', { d: hexPath(SIZE * 1.04), transform: `translate(${x} ${y})`, class: 'board-edge' }, boardEl);
    }
    for (const [q, r] of G.cells(R)) {
      const [x, y] = center(q, r);
      el('path', { d: hexPath(SIZE * 0.93, 8), transform: `translate(${x} ${y})`, class: 'cell' }, boardEl);
    }
    tileLayer = el('g', {}, boardEl);
  }

  function place(node, tile) {
    const [x, y] = center(tile.q, tile.r);
    node.style.transform = `translate(${x}px, ${y}px)`;
  }

  function makeTile(tile, effect) {
    const tier = tile.value > G.WIN_VALUE ? 'vmax' : 'v' + tile.value;
    const node = el('g', { class: `tile ${tier} ${effect || ''}`, 'data-value': tile.value }, tileLayer);
    const inner = el('g', {}, node);
    el('path', { d: hexPath(SIZE * 0.93, 8) }, inner);
    const digits = String(tile.value).length;
    const fontSize = [0, 40, 40, 34, 28, 23, 20][Math.min(digits, 6)];
    el('text', { 'font-size': fontSize }, inner).textContent = tile.value;
    place(node, tile);
    tileEls.set(tile.id, node);
    return node;
  }

  /* Redraw from scratch, with no movement: load, new game and undo. */
  function redraw(effect) {
    tileLayer.replaceChildren();
    tileEls = new Map();
    for (const tile of game.tiles) makeTile(tile, effect);
    updateHud();
  }

  function animate(turn) {
    // Consumed tiles slide to the meeting cell, then leave.
    for (const tile of turn.retired) {
      const node = tileEls.get(tile.id);
      if (!node) continue;
      tileEls.delete(tile.id);
      place(node, tile);
      setTimeout(() => node.remove(), 130);
    }
    const fresh = new Set([...turn.merged, turn.spawned]);
    for (const tile of game.tiles) {
      if (!fresh.has(tile.id)) place(tileEls.get(tile.id), tile);
    }
    // Added after the sliding tiles so they paint on top.
    for (const tile of game.tiles) {
      if (fresh.has(tile.id)) makeTile(tile, tile.id === turn.spawned ? 'appear' : 'pop');
    }
  }

  const winPending = () => game.won && !game.keepGoing;

  function updateHud() {
    $('score').textContent = game.score;
    if (game.score > best) {
      best = game.score;
      write(BEST_KEY, best);
    }
    $('best').textContent = best;

    undoButton.disabled = !history.length;
    undoButton.textContent = history.length ? `Undo (${history.length})` : 'Undo';

    const top = Math.max(...game.tiles.map((t) => t.value));
    boardEl.setAttribute('aria-label', `Hexagonal game board. ${game.tiles.length} of 19 cells filled, highest tile ${top}.`);

    const overlay = $('overlay');
    overlay.hidden = !(game.over || winPending());
    if (overlay.hidden) return;

    const primary = $('overlay-primary');
    const secondary = $('overlay-secondary');
    if (game.over) {
      $('overlay-title').textContent = 'No moves left';
      $('overlay-text').textContent = `You scored ${game.score}. Highest tile: ${top}.`;
      primary.textContent = 'New game';
      primary.onclick = restart;
      secondary.textContent = 'Undo';
      secondary.onclick = undo;
      secondary.hidden = !history.length;
    } else {
      $('overlay-title').textContent = 'You made 2048';
      $('overlay-text').textContent = 'Stop here, or keep merging for a higher score.';
      primary.textContent = 'Keep going';
      primary.onclick = () => {
        game = { ...game, keepGoing: true };
        save();
        updateHud();
      };
      secondary.textContent = 'New game';
      secondary.onclick = restart;
      secondary.hidden = false;
    }
  }

  /* ---------- actions ---------- */

  function move(dir) {
    if (game.over || winPending()) return;
    disarm();
    const turn = G.play(game, dir);
    if (!turn) return;

    history = [...history, game].slice(-UNDO_LIMIT);
    game = turn.game;
    animate(turn);
    updateHud();
    save();

    if (turn.gained) {
      const gain = $('gain');
      gain.textContent = '+' + turn.gained;
      gain.classList.remove('rise');
      void gain.offsetWidth; // restart the animation
      gain.classList.add('rise');
    }
    $('announce').textContent =
      `Moved ${DIR_NAMES[dir]}.` +
      (turn.gained ? ` Plus ${turn.gained}.` : '') +
      (game.over ? ' No moves left.' : winPending() ? ' You made 2048.' : '');
    if (game.over || winPending()) $('overlay-primary').focus({ preventScroll: true });
  }

  function undo() {
    if (!history.length) return;
    disarm();
    game = history[history.length - 1];
    history = history.slice(0, -1);
    redraw();
    save();
    $('announce').textContent = 'Move undone.';
  }

  function restart() {
    disarm();
    game = G.newGame();
    history = [];
    redraw('appear');
    save();
    $('announce').textContent = 'New game.';
  }

  function disarm() {
    clearTimeout(armTimer);
    newButton.classList.remove('arm');
    newButton.textContent = 'New game';
  }

  /* A game in progress takes a second click to throw away. */
  function requestRestart() {
    if (!game.score || game.over || newButton.classList.contains('arm')) {
      restart();
      return;
    }
    newButton.classList.add('arm');
    newButton.textContent = 'Discard?';
    armTimer = setTimeout(disarm, 3000);
  }

  /* ---------- input ---------- */

  const padButtons = new Map(
    [...document.querySelectorAll('.pad button')].map((b) => [b.dataset.dir, b])
  );

  function light(dir) {
    for (const [d, button] of padButtons) button.classList.toggle('lit', d === dir);
  }

  for (const [dir, button] of padButtons) button.addEventListener('click', () => move(dir));
  newButton.addEventListener('click', requestRestart);
  undoButton.addEventListener('click', undo);

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
      if (e.code === 'KeyZ' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      return;
    }
    if (e.altKey) return;
    if (KEYS[e.code]) {
      e.preventDefault();
      if (!e.repeat) move(KEYS[e.code]);
    } else if (e.code === 'KeyU') {
      undo();
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      // There is no straight left or right on this grid; say what to press.
      e.preventDefault();
      const help = $('help');
      help.classList.add('nudge');
      help.textContent = 'No straight left or right here. Use Q W E on top, A S D below.';
      clearTimeout(helpTimer);
      helpTimer = setTimeout(() => {
        help.classList.remove('nudge');
        help.innerHTML = helpHtml;
      }, 4000);
    }
  });

  /*
   * Swipe: the drag angle picks one of six 60° sectors. The direction lights up
   * on the pad while dragging and only commits on release, so it can be changed
   * or cancelled (drag back to the start).
   */
  const SWIPE_MIN = 24;
  let drag = null;

  function swipeDir(dx, dy) {
    if (Math.hypot(dx, dy) < SWIPE_MIN) return null;
    const angle = ((Math.atan2(-dy, dx) * 180) / Math.PI + 360) % 360;
    // Dead flat is exactly between two directions, so don't guess.
    if (angle < 6 || angle > 354 || Math.abs(angle - 180) < 6) return null;
    return ['ne', 'n', 'nw', 'sw', 's', 'se'][Math.floor(angle / 60)];
  }

  areaEl.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('.overlay')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    areaEl.setPointerCapture(e.pointerId);
  });
  areaEl.addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.id) light(swipeDir(e.clientX - drag.x, e.clientY - drag.y));
  });
  areaEl.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dir = swipeDir(e.clientX - drag.x, e.clientY - drag.y);
    drag = null;
    light(null);
    if (dir) move(dir);
  });
  areaEl.addEventListener('pointercancel', () => {
    drag = null;
    light(null);
  });

  /* ---------- start ---------- */

  function start() {
    drawBoard();
    best = Number(read(BEST_KEY)) || 0;
    const saved = read(SAVE_KEY);
    if (saved && G.isValidGame(saved.game)) {
      game = saved.game;
      history = (Array.isArray(saved.history) ? saved.history : []).filter(G.isValidGame).slice(-UNDO_LIMIT);
      redraw();
    } else {
      restart();
    }
  }

  start();
})();

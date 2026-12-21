/* Drawing, input and saving. The rules live in game.js. */
(function () {
  'use strict';

  const G = globalThis.Hex2048;
  const SVG = 'http://www.w3.org/2000/svg';
  const CELL = 50; // centre-to-corner of one cell, in viewBox units
  const SLIDE_MS = 110; // keep in step with --slide in style.css
  const SWIPE_MIN = 24; // CSS pixels before a drag counts as a swipe
  // Namespaced: sibling versions of this game may share the same origin.
  const STORE = 'hex2048-sonnet-5.6-extra';

  const NAMES = { E: 'right', NE: 'up-right', NW: 'up-left', W: 'left', SW: 'down-left', SE: 'down-right' };

  // Physical key positions, so the six keys around S form a hexagon on any layout.
  const KEYS = {
    KeyW: 'NW', KeyE: 'NE', KeyA: 'W', KeyD: 'E', KeyZ: 'SW', KeyX: 'SE',
    KeyQ: 'NW', KeyC: 'SE',
    Numpad7: 'NW', Numpad9: 'NE', Numpad4: 'W', Numpad6: 'E', Numpad1: 'SW', Numpad3: 'SE',
  };

  const $ = (id) => document.getElementById(id);
  const board = $('board');
  const stage = $('stage');
  const tileLayer = $('tiles');
  const overlay = $('overlay');
  const padButtons = [...document.querySelectorAll('#pad button')];

  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const HINT = touch
    ? 'Swipe the board or tap an arrow. Equal tiles merge.'
    : 'Press W E A D Z X, drag the board, or click an arrow. Equal tiles merge.';

  let state; // current position
  let previous = null; // one step of undo
  let best = 0;

  const nodes = new Map(); // tile id -> <g>
  let leaving = []; // merged-away tiles still sliding
  let leavingTimer = 0;
  let overlayTimer = 0;
  let hintTimer = 0;

  /* ---------- Saving ---------- */

  function load() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORE));
    } catch {
      // Storage blocked or garbled: start fresh.
    }
    if (saved && Number.isFinite(saved.best)) best = saved.best;
    if (saved && G.isValidState(saved.state)) {
      state = saved.state;
      previous = G.isValidState(saved.previous) ? saved.previous : null;
    } else {
      state = G.newGame();
    }
    best = Math.max(best, state.score);
  }

  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify({ state, previous, best }));
    } catch {
      // Not being able to save should never stop play.
    }
  }

  /* ---------- Drawing ---------- */

  function centre(q, r) {
    return { x: Math.sqrt(3) * CELL * (q + r / 2), y: 1.5 * CELL * r };
  }

  /** A hexagon with rounded corners; startDegrees sets where the first point is. */
  function hexPath(size, startDegrees, round) {
    const points = [0, 1, 2, 3, 4, 5].map((i) => {
      const a = ((startDegrees + 60 * i) * Math.PI) / 180;
      return [size * Math.cos(a), size * Math.sin(a)];
    });
    // Sides of a regular hexagon are as long as its radius.
    const t = round / size;
    const toward = (from, to) => `${from[0] + (to[0] - from[0]) * t} ${from[1] + (to[1] - from[1]) * t}`;
    return points
      .map((p, i) => {
        const before = points[(i + 5) % 6];
        const after = points[(i + 1) % 6];
        return `${i ? 'L' : 'M'}${toward(p, before)}Q${p[0]} ${p[1]} ${toward(p, after)}`;
      })
      .join('') + 'Z';
  }

  const TILE_PATH = hexPath(CELL * 0.92, -90, 8);

  function svg(tag, attributes = {}) {
    const el = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
    return el;
  }

  function place(el, q, r) {
    const { x, y } = centre(q, r);
    el.style.transform = `translate(${x}px, ${y}px)`;
  }

  function buildBoard() {
    // The outline is a flat-topped hexagon just big enough to hold the top row.
    const top = 1.5 * CELL * G.RADIUS + CELL;
    const half = (top + 9) / (Math.sqrt(3) / 2);
    const height = top + 9;
    board.setAttribute('viewBox', `${-half} ${-height} ${half * 2} ${height * 2}`);
    $('plate').setAttribute('d', hexPath(half, 0, 18));

    const cellPath = hexPath(CELL * 0.94, -90, 8);
    for (const { q, r } of G.CELLS) {
      const cell = svg('path', { class: 'cell', d: cellPath });
      place(cell, q, r);
      $('cells').append(cell);
    }
  }

  function addTile(tile, effect) {
    const digits = String(tile.value).length;
    const colour = tile.value > G.GOAL ? 'vmax' : `v${tile.value}`;
    const el = svg('g', { class: `tile ${colour} d${digits}` });
    const body = svg('g', { class: effect ? `tile-body ${effect}` : 'tile-body' });
    const label = svg('text', { dy: '0.35em' });
    label.textContent = tile.value;
    body.append(svg('path', { d: TILE_PATH }), label);
    el.append(body);
    place(el, tile.q, tile.r);
    tileLayer.append(el);
    nodes.set(tile.id, el);
  }

  function clearLeaving() {
    clearTimeout(leavingTimer);
    for (const el of leaving) el.remove();
    leaving = [];
  }

  /** Finish the last move at once, for a player who doesn't wait to watch it. */
  function settle() {
    clearLeaving();
    for (const body of tileLayer.querySelectorAll('.merge, .spawn')) body.classList.remove('merge', 'spawn');
  }

  function drawAll() {
    clearLeaving();
    nodes.clear();
    tileLayer.replaceChildren();
    for (const tile of state.tiles) addTile(tile);
  }

  function animate({ slides, merges, spawned }) {
    settle();
    for (const { id, q, r } of slides) place(nodes.get(id), q, r);
    for (const merged of merges) {
      for (const id of merged.from) {
        leaving.push(nodes.get(id));
        nodes.delete(id);
      }
      addTile(merged, 'merge');
    }
    addTile(spawned, 'spawn');
    leavingTimer = setTimeout(clearLeaving, SLIDE_MS);
  }

  function updateHud(gained = 0) {
    $('score').textContent = state.score;
    $('best').textContent = best;
    $('undo').disabled = !previous;
    if (gained) {
      document.querySelector('.gain')?.remove(); // fast moves would stack them
      const pop = document.createElement('span');
      pop.className = 'gain';
      pop.textContent = `+${gained}`;
      pop.setAttribute('aria-hidden', 'true');
      pop.addEventListener('animationend', () => pop.remove());
      $('score').parentElement.append(pop);
    }
  }

  function hint(message) {
    clearTimeout(hintTimer);
    $('hint').textContent = message || HINT;
    if (message) hintTimer = setTimeout(() => hint(), 3000);
  }

  function announce(message) {
    $('status').textContent = message;
  }

  function light(dir) {
    for (const button of padButtons) button.classList.toggle('lit', button.dataset.dir === dir);
  }

  function flash(dir) {
    light(dir);
    setTimeout(() => light(null), 120);
  }

  /** Lean the board toward a direction that has nothing to move. */
  function nudge(dir) {
    if (calm.matches || !board.animate) return;
    const step = G.DIRECTIONS[dir];
    const { x, y } = centre(step.q, step.r);
    const scale = 7 / Math.hypot(x, y);
    board.animate(
      [{ transform: 'none' }, { transform: `translate(${x * scale}px, ${y * scale}px)` }, { transform: 'none' }],
      { duration: 160, easing: 'ease-out' },
    );
  }

  /* ---------- Win and loss ---------- */

  function ending() {
    if (!G.canMove(state)) return 'over';
    if (!state.keptGoing && G.maxTile(state) >= G.GOAL) return 'won';
    return null;
  }

  function hideOverlay() {
    clearTimeout(overlayTimer);
    overlay.hidden = true;
  }

  function showOverlay(kind) {
    const won = kind === 'won';
    $('overlay-title').textContent = won ? 'You made 2048!' : 'No moves left';
    $('overlay-text').textContent = won
      ? `Score ${state.score}`
      : `Score ${state.score}, best tile ${G.maxTile(state)}`;
    $('overlay-primary').textContent = won ? 'Keep going' : 'New game';
    $('overlay-secondary').textContent = won ? 'New game' : 'Undo last move';
    $('overlay-secondary').hidden = !won && !previous;
    $('overlay-primary').onclick = won ? keepGoing : restart;
    $('overlay-secondary').onclick = won ? restart : undo;
    overlay.hidden = false;
    $('overlay-primary').focus({ preventScroll: true });
    announce(`${$('overlay-title').textContent} ${$('overlay-text').textContent}`);
  }

  /** Let the last tiles land before covering them. */
  function checkEnding(delay) {
    hideOverlay();
    const kind = ending();
    if (kind) overlayTimer = setTimeout(showOverlay, delay, kind);
  }

  /* ---------- Actions ---------- */

  function play(dir) {
    if (ending()) return; // the overlay has the floor
    flash(dir);
    const result = G.move(state, dir);
    if (!result) {
      nudge(dir);
      announce(`Nothing moves ${NAMES[dir]}.`);
      return;
    }
    previous = state;
    state = result.state;
    best = Math.max(best, state.score);
    animate(result);
    updateHud(result.gained);
    save();
    const merged = result.merges.map((m) => m.value).join(', ');
    announce(`Moved ${NAMES[dir]}.${merged ? ` Made ${merged}.` : ''} Score ${state.score}.`);
    checkEnding(450);
  }

  function refresh() {
    drawAll();
    updateHud();
    save();
    checkEnding(0);
  }

  function undo() {
    if (!previous) return;
    state = previous;
    previous = null;
    refresh();
    announce('Move undone.');
  }

  function restart() {
    // Keep the game being abandoned, so a mistaken tap can be undone.
    if (state.score > 0) previous = state;
    state = G.newGame();
    refresh();
    if (previous) hint('New game. Undo brings the last one back.');
    announce('New game.');
  }

  function keepGoing() {
    state = { ...state, keptGoing: true };
    save();
    hideOverlay();
    document.activeElement?.blur();
  }

  /* ---------- Input ---------- */

  const held = new Set(); // ArrowUp / ArrowDown, which tilt left and right

  addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      undo();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const { code } = event;
    if (code === 'ArrowUp' || code === 'ArrowDown') {
      event.preventDefault();
      held.add(code);
      if (!event.repeat) hint('Hold ↑ or ↓, then press ← or → for a diagonal.');
      return;
    }

    let dir = KEYS[code];
    if (code === 'ArrowLeft') dir = held.has('ArrowUp') ? 'NW' : held.has('ArrowDown') ? 'SW' : 'W';
    if (code === 'ArrowRight') dir = held.has('ArrowUp') ? 'NE' : held.has('ArrowDown') ? 'SE' : 'E';

    if (dir) {
      event.preventDefault();
      play(dir);
    } else if (code === 'KeyU' || code === 'Backspace') {
      event.preventDefault();
      undo();
    }
  });
  addEventListener('keyup', (event) => held.delete(event.code));
  addEventListener('blur', () => held.clear());

  for (const button of padButtons) {
    button.addEventListener('click', () => play(button.dataset.dir));
  }

  let drag = null;

  /** The direction of the drag so far: null if too short, '' if between two. */
  function dragDirection(event) {
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < SWIPE_MIN) return null;
    return G.directionFromVector(dx, dy) ?? '';
  }

  stage.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || !overlay.hidden) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', (event) => {
    // Light the matching arrow so the player can adjust before letting go.
    if (drag?.id === event.pointerId) light(dragDirection(event));
  });
  stage.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return;
    const dir = dragDirection(event);
    drag = null;
    light(null);
    if (dir) play(dir);
    else if (dir === '') hint('Straight up and down aren’t directions here. Swipe on a slant.');
  });
  stage.addEventListener('pointercancel', () => {
    drag = null;
    light(null);
  });

  $('undo').addEventListener('click', undo);
  $('new-game').addEventListener('click', restart);

  /* ---------- Start ---------- */

  buildBoard();
  load();
  hint();
  refresh();
})();

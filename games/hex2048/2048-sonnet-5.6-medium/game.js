(function () {
  'use strict';
  const { cellsFor, move, spawn, canMove } = window.HexLogic;

  const SVG = 'http://www.w3.org/2000/svg';
  const SIZE = 50;           // hex circumradius in SVG units
  const SQ3 = Math.sqrt(3);
  const UNDO_LIMIT = 10;
  const KEYS = {
    q: 'NW', e: 'NE', a: 'W', d: 'E', z: 'SW', c: 'SE',
    ArrowLeft: 'W', ArrowRight: 'E',
    // numeric keypad / navigation cluster
    Home: 'NW', PageUp: 'NE', End: 'SW', PageDown: 'SE',
  };
  const COLORS = {
    2: '#e9e4f5', 4: '#cfc6ee', 8: '#8fc7f0', 16: '#5aa2e8', 32: '#6c78dc', 64: '#8a5cc9',
    128: '#c0569f', 256: '#e05a6d', 512: '#ee7b4b', 1024: '#f29b3f', 2048: '#f7c948',
  };
  const DARK_TEXT = new Set([2, 4, 8, 16, 512, 1024, 2048]);

  const $ = id => document.getElementById(id);
  const board = $('board');
  const tileLayer = document.createElementNS(SVG, 'g');
  const nodes = new Map();   // tile id -> <g>

  // localStorage can throw (private mode, blocked storage); the game still works without it.
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem('hex2048-s56m:' + key)); } catch { return null; } },
    set(key, value) { try { localStorage.setItem('hex2048-s56m:' + key, JSON.stringify(value)); } catch { /* ignore */ } },
  };

  let radius = store.get('radius') === 3 ? 3 : 2;
  let state;                 // {tiles, score, nextId, won, over, history}

  const center = (q, r) => [SIZE * SQ3 * (q + r / 2), SIZE * 1.5 * r];

  function hexPoints(s) {
    return Array.from({ length: 6 }, (_, i) => {
      const a = Math.PI / 180 * (60 * i - 90);
      return `${(s * Math.cos(a)).toFixed(2)},${(s * Math.sin(a)).toFixed(2)}`;
    }).join(' ');
  }

  function el(name, attrs, parent) {
    const node = document.createElementNS(SVG, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  }

  function drawBoard() {
    const w = SIZE * SQ3 * (2 * radius + 1) + 16;
    const h = SIZE * (3 * radius + 2) + 16;
    board.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`);
    board.textContent = '';
    for (const [q, r] of cellsFor(radius)) {
      const [x, y] = center(q, r);
      el('polygon', { class: 'cell', points: hexPoints(SIZE - 3), transform: `translate(${x} ${y})` }, board);
    }
    tileLayer.textContent = '';
    nodes.clear();
    board.appendChild(tileLayer);
  }

  const place = (node, t) => {
    const [x, y] = center(t.q, t.r);
    node.style.transform = `translate(${x}px, ${y}px)`;
  };

  function paint(node, value) {
    const body = node.firstChild;
    const [shape, label] = body.children;
    shape.style.fill = COLORS[value] || '#fff3b0';
    label.style.fill = DARK_TEXT.has(value) || value > 2048 ? '#1f1b33' : '#fff';
    label.style.fontSize = [34, 34, 34, 28, 22, 18][Math.min(String(value).length, 5)] + 'px';
    label.textContent = value;
  }

  function addNode(t, animation) {
    const node = el('g', { class: 'tile' });
    const body = el('g', { class: 'body' + (animation ? ' ' + animation : '') }, node);
    el('polygon', { points: hexPoints(SIZE - 4) }, body);
    el('text', {}, body);
    place(node, t);
    paint(node, t.value);
    tileLayer.appendChild(node);
    nodes.set(t.id, node);
  }

  // Draw the current state from scratch (new game, undo, load).
  function redraw() {
    finishAnimation();
    tileLayer.textContent = '';
    nodes.clear();
    state.tiles.forEach(t => addNode(t, 'appear'));
  }

  let pending = null;        // {timer, run} for the second half of a move animation
  function finishAnimation() {
    if (!pending) return;
    clearTimeout(pending.timer);
    pending.run();
  }

  function animate(result, fresh) {
    for (const t of [...result.removed, ...result.tiles]) place(nodes.get(t.id), t);
    const run = () => {
      pending = null;
      for (const t of result.removed) {
        nodes.get(t.id).remove();
        nodes.delete(t.id);
      }
      for (const t of result.tiles) {
        if (!result.merged.includes(t.id)) continue;
        const node = nodes.get(t.id);
        paint(node, t.value);
        const body = node.firstChild;
        body.setAttribute('class', 'body');
        body.getBoundingClientRect(); // restart the animation
        body.setAttribute('class', 'body pop');
      }
      if (fresh) addNode(fresh, 'appear');
    };
    pending = { run, timer: setTimeout(run, 110) };
  }

  const bestKey = () => 'best:' + radius;
  const gameKey = () => 'game:' + radius;

  function updateHud() {
    const best = Math.max(store.get(bestKey()) || 0, state.score);
    store.set(bestKey(), best);
    store.set(gameKey(), state);
    $('score').textContent = state.score;
    $('best').textContent = best;
    $('undo').disabled = !state.history.length;

    const showWin = state.won === 'now';
    $('overlay').hidden = !showWin && !state.over;
    $('keep').hidden = !showWin;
    $('over-undo').hidden = showWin || !state.history.length;
    $('message').textContent = showWin ? 'You made 2048!' : state.over ? 'No moves left' : '';
    if (showWin || state.over) $('status').textContent = $('message').textContent + ` Score ${state.score}.`;
  }

  function newGame() {
    state = { tiles: [], score: 0, nextId: 1, won: false, over: false, history: [] };
    for (let i = 0; i < 2; i++) state.tiles.push(spawn(state.tiles, radius, state.nextId++));
    redraw();
    updateHud();
  }

  function validSave(s) {
    return s && Array.isArray(s.tiles) && s.tiles.length && Array.isArray(s.history) &&
      s.tiles.every(t => window.HexLogic.onBoard(t.q, t.r, radius) && t.value >= 2);
  }

  function setRadius(r) {
    finishAnimation();
    radius = r;
    store.set('radius', r);
    document.querySelectorAll('[data-radius]').forEach(b =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.radius) === r)));
    drawBoard();
    const saved = store.get(gameKey());
    if (validSave(saved)) {
      state = saved;
      redraw();
      updateHud();
    } else {
      newGame();
    }
  }

  function play(dir) {
    if (state.over || state.won === 'now') return;
    finishAnimation();
    const result = move(state.tiles, radius, dir);
    if (!result.moved) return;

    state.history.push({ tiles: state.tiles, score: state.score, won: state.won });
    if (state.history.length > UNDO_LIMIT) state.history.shift();

    state.tiles = result.tiles;
    state.score += result.gained;
    const fresh = spawn(state.tiles, radius, state.nextId++);
    if (fresh) state.tiles = [...state.tiles, fresh];
    if (!state.won && state.tiles.some(t => t.value >= 2048)) state.won = 'now';
    state.over = !canMove(state.tiles, radius);

    animate(result, fresh);
    updateHud();

    if (result.gained) {
      const gain = $('gain');
      gain.textContent = '+' + result.gained;
      gain.classList.remove('show');
      void gain.offsetWidth;
      gain.classList.add('show');
    }
  }

  function undo() {
    const previous = state.history.pop();
    if (!previous) return;
    Object.assign(state, previous, { over: false });
    redraw();
    updateHud();
  }

  document.addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (key === 'u') return undo();
    const dir = KEYS[key];
    if (!dir) return;
    ev.preventDefault();
    if (!ev.repeat) play(dir);
  });

  // Swipe: snap the drag angle to the nearest of the six directions (60° sectors).
  let start = null;
  board.addEventListener('pointerdown', ev => {
    start = [ev.clientX, ev.clientY];
    board.setPointerCapture(ev.pointerId);
  });
  board.addEventListener('pointerup', ev => {
    if (!start) return;
    const dx = ev.clientX - start[0];
    const dy = ev.clientY - start[1];
    start = null;
    if (Math.hypot(dx, dy) < 24) return;
    const sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 3));
    play(['E', 'SE', 'SW', 'W', 'NW', 'NE'][(sector + 6) % 6]);
  });
  board.addEventListener('pointercancel', () => { start = null; });

  document.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('click', () => play(b.dataset.dir)));
  document.querySelectorAll('[data-radius]').forEach(b => b.addEventListener('click', () => setRadius(Number(b.dataset.radius))));
  $('undo').addEventListener('click', undo);
  $('over-undo').addEventListener('click', undo);
  $('new').addEventListener('click', newGame);
  $('again').addEventListener('click', newGame);
  $('keep').addEventListener('click', () => { state.won = true; updateHud(); });

  setRadius(radius);
})();

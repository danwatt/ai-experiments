import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LEVELS } from './level.js';
import { Mine, SIDE_V, HAZARD, rng } from './mine.js';
import { FOES, roster } from './robots.js';
import { HoloTank, TANK_H } from './holo.js';
import { buildTextures } from './textures.js';
import { U, MAXL, buildMineMeshes, Particles, BoltView } from './render.js';
import { model, pose } from './models.js';
import { Automap } from './automap.js';
import { audio } from './audio.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rand = (a, b) => a + Math.random() * (b - a);
const TOUCH = matchMedia('(pointer: coarse)').matches; if (TOUCH) document.body.classList.add('touch');

// ---------------------------------------------------------------- tuning
const SHIP_R = 2.5, THRUST = 98, DRAG = 2.7, BOOST = 1.75;
const GUNS = [
  { name: 'Laser', cost: 0.5, rate: 0.19, dmg: 9, speed: 150, color: [1, 0.28, 0.12], sound: 'laser' },
  { name: 'Scatter gun', cost: 2, rate: 0.62, dmg: 8, speed: 125, color: [1, 0.65, 0.15], sound: 'scatter' },
  { name: 'Plasma', cost: 0.8, rate: 0.095, dmg: 12, speed: 135, color: [0.62, 0.3, 1], sound: 'plasma' },
];
const SKILL = [{ dmg: 0.55, rate: 1.4, name: 'Trainee' }, { dmg: 0.8, rate: 1.05, name: 'Pilot' }, { dmg: 1.3, rate: 0.75, name: 'Ace' }];
const REACTOR_R = 8;
const LOADOUT = [{ guns: [true, false, false], missiles: 4 }, { guns: [true, true, false], missiles: 7 }, { guns: [true, true, true], missiles: 10 }];   // when a level is started from the menu

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.setClearColor(0x000000);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(72, 1, 0.3, 900);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.55, 0.95);
composer.addPass(new RenderPass(scene, cam)); composer.addPass(bloom); composer.addPass(new OutputPass());
let scaleIx = 0, slow = 0; const SCALES = [1, 0.8, 0.62, 0.5];
function resize() {
  const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio, 1.75) * SCALES[scaleIx];
  renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer.setPixelRatio(r); composer.setSize(w, h);
  cam.aspect = w / h; cam.fov = w < h ? 86 : 72; cam.updateProjectionMatrix(); if (parts) parts.mat.uniforms.uScale.value = h * r / (2 * Math.tan(cam.fov * Math.PI / 360));
}
addEventListener('resize', resize);

// ---------------------------------------------------------------- state
let mine, parts, bolts, map, tank, textures, group = null, L = LEVELS[0];
const G = { state: 'load', level: 0, pick: 0, carry: null, time: 0, skill: 1, score: 0, kills: 0, shots: 0, hits: 0, lives: 3, meltdown: 0, won: false };
const P = { pos: V(), vel: V(), q: new THREE.Quaternion(), seg: 0, r: SHIP_R, shield: 100, energy: 100, boost: 1, gun: 0, guns: [true, false, false], missiles: 4, keys: {}, cool: 0, mcool: 0, dead: 0, lavaT: 0, side: 1, roll: 0, head: true, spawn: null };
let foes = [], shots = [], items = [], flashes = [], props = [], reactor = null, boss = null, visList = [], visSet;
const opts = Object.assign({ invert: false, level: TOUCH, sens: 1, music: true, sound: true }, (() => { try { return JSON.parse(localStorage.getItem('sublevel-six') || '{}'); } catch { return {}; } })());
const saveOpts = () => { try { localStorage.setItem('sublevel-six', JSON.stringify(opts)); } catch { /* storage blocked */ } };
const A = V(), B = V(), D = V(), E = V(), F = V(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), UP = V(0, 1, 0);
const fwd = (o = V()) => o.set(0, 0, -1).applyQuaternion(P.q), right = (o = V()) => o.set(1, 0, 0).applyQuaternion(P.q), upv = (o = V()) => o.set(0, 1, 0).applyQuaternion(P.q);
const segC = id => A.fromArray(mine.segs[id].center);

function say(text, cls = '', ms = 3200) {
  const log = $('log'); if (log.lastChild?.textContent === text) return;
  const d = document.createElement('div'); d.textContent = text; d.className = cls; log.append(d); while (log.children.length > 3) log.firstChild.remove();
  setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 500); }, ms);
}
function sfx(name, pos, vol = 1) { if (!pos) return audio.play(name, vol); D.copy(pos).sub(P.pos); const d = D.length(); audio.play(name, vol / (1 + (d / 26) ** 2), D.normalize().dot(right(E)) * 0.7); }
function flash(pos, color, power, r, life) { flashes.push({ pos: pos.clone(), color, power, r, life, full: life }); }

// ---------------------------------------------------------------- level reset
function place(cell, off = [0, 0, 0]) {
  const s = mine.rooms[cell[0]].cell(cell[1], cell[2], cell[3]), d = mine.rooms[cell[0]].def.cell;
  return { seg: s.id, pos: V(s.center[0] + off[0] * d[0], s.center[1] + off[1] * d[1], s.center[2] + off[2] * d[2]) };
}
const core = () => reactor && !reactor.dead ? [reactor] : [];
function spawnFoe([kind, ...cell], alert = false) {
  const s = FOES[kind], at = place(cell, [rand(-0.15, 0.15), rand(-0.1, 0.1), rand(-0.15, 0.15)]), m = model(kind); m.group.visible = false; m.group.position.copy(at.pos); scene.add(m.group);
  G.spawned++; const f = { kind, s, hp: s.hp, r: s.r, pos: at.pos, seg: at.seg, home: at.pos.clone(), vel: V(), q: new THREE.Quaternion().setFromAxisAngle(UP, rand(0, 6.28)), m, alert, cool: rand(0.8, 2), burst: 0, charge: 0, strafe: V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), st: 0, los: false, lt: rand(0, 0.2), t: rand(0, 9), bite: 0, back: 0, flash: 0, cl: kind === 'phantom' ? 0.87 : 0, seen: 0, n: 0 }; foes.push(f); return f;
}
function addItem(type, seg, pos, vel = null) { const m = model(type); m.mat.uniforms.uGlow.value = 1; m.group.position.copy(pos); m.group.visible = false; scene.add(m.group); items.push({ type, seg, pos: pos.clone(), vel, m, t: rand(0, 6) }); }
function clearLevel() {
  for (const o of [...foes, ...items]) scene.remove(o.m.group); if (reactor) scene.remove(reactor.m.group); for (const s of shots) if (s.m) scene.remove(s.m.group);
  foes = []; items = []; shots = []; flashes = []; reactor = boss = null; bolts?.begin(); bolts?.end();
}
function reset() {
  clearLevel(); const load = G.carry?.level === G.level ? G.carry : { ...LOADOUT[G.level], score: 0 };
  Object.assign(G, { time: 0, score: load.score, kills: 0, spawned: 0, shots: 0, hits: 0, lives: 3, meltdown: 0, won: false, secret: false, escape: null, blockSaid: false });
  Object.assign(P, { shield: 100, energy: 100, boost: 1, gun: load.guns.lastIndexOf(true), guns: [...load.guns], missiles: load.missiles, keys: {}, cool: 0, mcool: 0, dead: 0, target: null });
  for (const s of mine.segs) s.seen = s.visited = false; for (const d of mine.doors) { d.open = d.target = d.timer = 0; d.used = false; d.said = -9; d.view.update(); }
  for (const e of L.enemies) spawnFoe(e); for (const i of L.items) { const p = place(i.cell, i.off); addItem(i.type, p.seg, p.pos); }
  if (L.boss) boss = spawnFoe(L.boss);
  if (L.core) {
    const rc = place(L.core), m = model('reactor'); m.group.position.copy(rc.pos); m.group.visible = false; scene.add(m.group);
    reactor = { pos: rc.pos, seg: rc.seg, room: L.core[0], hp: L.coreHp, r: REACTOR_R, m, cool: 2, flash: 0, dead: false };
  }
  P.spawn = { room: 'bay', ...place(L.start.cell), q: new THREE.Quaternion() }; respawn(); U.uAlarm.value = 0; audio.siren(false); $('timer').hidden = true; $('boss').hidden = true; $('fade').style.transition = ''; $('fade').style.opacity = 0; $('log').replaceChildren();
}
function respawn() { P.pos.copy(P.spawn.pos); P.seg = P.spawn.seg; P.q.copy(P.spawn.q); P.vel.set(0, 0, 0); P.dead = 0; P.shield = Math.max(P.shield, 100); P.energy = Math.max(P.energy, 100); P.lastRoom = null; look.x = look.y = 0; cam.position.copy(P.pos); cam.quaternion.copy(P.q); }

// ---------------------------------------------------------------- input
const keys = new Set(), look = { x: 0, y: 0 }, stick = { x: 0, y: 0 }, pad = { fire: false };
let mouseFire = false, fireTap = false, noLock = false;
const canvas = $('view'), locked = () => document.pointerLockElement === canvas;
function lock() { if (TOUCH || locked()) return; try { const p = canvas.requestPointerLock(); p?.catch?.(() => { noLock = true; }); } catch { noLock = true; } }
addEventListener('keydown', e => {
  if (G.state === 'map') { map.keys.add(e.code); if (e.code === 'KeyR') map.home(P); }
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && G.state !== 'menu' && G.state !== 'pause') e.preventDefault();
  if (e.repeat) return; if (e.code === 'Tab' || e.code === 'KeyM') return toggleMap();
  if (e.code === 'Escape' || e.code === 'KeyP') { if (G.state === 'map') return toggleMap(); if (G.state === 'play') return pause(); if (G.state === 'pause' && e.code === 'KeyP') return resume(); }
  if (G.state !== 'play') return; keys.add(e.code);
  if (e.code === 'KeyF') missile(); if (e.code === 'KeyH') { P.head = !P.head; } if (/^Digit[123]$/.test(e.code)) pick(+e.code[5] - 1);
});
addEventListener('keyup', e => { keys.delete(e.code); map?.keys.delete(e.code); });
addEventListener('blur', () => { keys.clear(); mouseFire = false; map?.keys.clear(); if (G.state === 'play' && !DEBUG) pause(); });
document.addEventListener('pointerlockerror', () => { noLock = true; });
document.addEventListener('pointerlockchange', () => { if (locked()) noLock = false; if (!locked() && G.state === 'play') pause(); });
addEventListener('mousemove', e => { if (G.state !== 'play' || TOUCH || !(locked() || noLock)) return; const k = 0.0021 * opts.sens; look.x -= clamp(e.movementX, -250, 250) * k; look.y -= clamp(e.movementY, -250, 250) * k * (opts.invert ? -1 : 1); });
canvas.addEventListener('mousedown', e => { if (G.state !== 'play' || TOUCH) return; if (!locked()) lock(); if (e.button === 0) mouseFire = fireTap = true; if (e.button === 2) missile(); });
addEventListener('mouseup', e => { if (e.button === 0) mouseFire = false; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (G.state === 'play' && Math.abs(e.deltaY) > 8) cycle(Math.sign(e.deltaY)); }, { passive: true });
let wheelT = 0; function cycle(d) { const n = performance.now(); if (n - wheelT < 160) return; wheelT = n; let i = P.gun; do i = (i + d + 3) % 3; while (!P.guns[i]); pick(i); }
function pick(i) { if (!P.guns[i]) return say('No gun in slot ' + (i + 1)); if (P.gun !== i) { P.gun = i; audio.play('tick'); say(GUNS[i].name, '', 1200); } }

if (TOUCH) {
  const st = $('stick'), knob = st.firstElementChild; let sid = null, lid = null, lp = null;
  const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; knob.style.transform = `translate(${x * 42}px,${y * 42}px)`; };
  st.addEventListener('pointerdown', e => { sid = e.pointerId; st.setPointerCapture(sid); mv(e); }); st.addEventListener('pointermove', e => { if (e.pointerId === sid) mv(e); });
  const end = () => { sid = null; stick.x = stick.y = 0; knob.style.transform = ''; }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerdown', e => { if (lid === null) { lid = e.pointerId; lp = [e.clientX, e.clientY]; canvas.setPointerCapture(lid); } });
  canvas.addEventListener('pointermove', e => { if (e.pointerId !== lid || G.state !== 'play') return; look.x -= (e.clientX - lp[0]) * 0.0062; look.y -= (e.clientY - lp[1]) * 0.0062 * (opts.invert ? -1 : 1); lp = [e.clientX, e.clientY]; });
  const lend = e => { if (e.pointerId === lid) lid = null; }; canvas.addEventListener('pointerup', lend); canvas.addEventListener('pointercancel', lend);
  for (const b of document.querySelectorAll('#touch button')) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('held'); if (b.dataset.hold) keys.add(b.dataset.hold); else ({ missile, map: toggleMap, pause, weapon: () => cycle(1) })[b.dataset.tap](); });
    const u = () => { b.classList.remove('held'); keys.delete(b.dataset.hold); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u);
  }
}
let padPrev = [];
function gamepad(dt) {
  const g = [...(navigator.getGamepads?.() || [])].find(p => p?.connected && p.mapping === 'standard'); pad.on = !!g; if (!g) return;
  const dz = v => Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86, b = i => g.buttons[i]?.pressed, tap = i => b(i) && !padPrev[i];
  pad.x = dz(g.axes[0]); pad.y = dz(g.axes[1]); const lx = dz(g.axes[2]), ly = dz(g.axes[3]); look.x -= lx * Math.abs(lx) * 2.9 * dt; look.y -= ly * Math.abs(ly) * 2.6 * dt * (opts.invert ? -1 : 1);
  pad.roll = (b(4) ? 1 : 0) - (b(5) ? 1 : 0); pad.up = (b(0) ? 1 : 0) - (b(1) ? 1 : 0); pad.fire = b(7); pad.boost = b(10); if (tap(6)) missile(); if (tap(3)) cycle(1); if (tap(8)) toggleMap(); if (tap(9)) pause(); padPrev = g.buttons.map(x => x.pressed);
}

// ---------------------------------------------------------------- movement shared by ship and robots
const hitInfo = { lava: false, speed: 0, door: null, nx: 0, ny: 0, nz: 0 };
function moveBody(o, dt, bounce) {
  const n = Math.max(1, Math.ceil(o.vel.length() * dt / (o.r * 0.5))); hitInfo.lava = false; hitInfo.speed = 0; hitInfo.door = null;
  for (let k = 0; k < n; k++) {
    B.copy(o.pos); o.pos.addScaledVector(o.vel, dt / n);
    mine.resolve(o.pos, o.vel, o.seg, o.r, bounce, (tri, s, door, sp) => { if (sp > hitInfo.speed) hitInfo.speed = sp; if (door) hitInfo.door = door; if (!door && HAZARD.has(s.tex[tri.side])) { hitInfo.lava = s.tex[tri.side]; hitInfo.nx = tri.nx; hitInfo.ny = tri.ny; hitInfo.nz = tri.nz; } });
    const t = mine.trace(o.seg, B, o.pos); if (t.hit) { o.pos.copy(B); o.vel.multiplyScalar(-0.2); break; } o.seg = t.seg;
  }
  return hitInfo;
}
const sees = (a, seg, b) => !mine.trace(seg, a, b).hit;
function segDist(a, b, c) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = x * x + y * y + z * z || 1, t = clamp(((c.x - a.x) * x + (c.y - a.y) * y + (c.z - a.z) * z) / l, 0, 1); return Math.hypot(a.x + x * t - c.x, a.y + y * t - c.y, a.z + z * t - c.z); }

// ---------------------------------------------------------------- player
let shake = 0, bank = 0;
function hurt(n, from, quiet) {
  if (P.dead || G.state !== 'play' || G.escape || P.god) return; P.shield -= n * SKILL[G.skill].dmg; shake = Math.min(1.4, shake + n * 0.035); $('vignette').style.opacity = clamp(0.35 + n * 0.03, 0, 1); if (!quiet) audio.play('hurt', 0.9);
  if (P.shield <= 0) { P.shield = 0; P.dead = 2.6; G.lives--; explode(P.pos, 2, P.seg); audio.play('bigboom'); say(G.lives > 0 ? 'Ship lost' : 'Last ship lost', 'warn'); keys.clear(); }
}
function updatePlayer(dt) {
  if (P.dead > 0) { P.dead -= dt; P.vel.multiplyScalar(Math.exp(-3 * dt)); if (Math.random() < dt * 14) parts.burst(E.copy(P.pos).add(fwd(F).multiplyScalar(5)), 8, 14, [1.4, 0.6, 0.15], 2.2, 0.7); if (P.dead <= 0) { if (G.lives > 0) { respawn(); say('Ship ' + (4 - G.lives) + ' of 3'); } else finish(false, 'All three ships lost'); } return; }
  const k = c => keys.has(c) ? 1 : 0;
  look.x += (k('ArrowLeft') - k('ArrowRight')) * 1.9 * dt; look.y += (k('ArrowUp') - k('ArrowDown')) * 1.6 * dt * (opts.invert ? -1 : 1);
  const f = 1 - Math.exp(-20 * dt), yaw = look.x * f, pitch = look.y * f; look.x -= yaw; look.y -= pitch;
  const rollIn = k('KeyQ') - k('KeyE') + (pad.on ? pad.roll : 0); P.roll += (rollIn * 2.3 - P.roll) * (1 - Math.exp(-9 * dt)); let roll = P.roll * dt;
  if (opts.level && !rollIn) { const r = right(A), fy = Math.abs(fwd(B).y); if (fy < 0.92) roll -= Math.asin(clamp(r.y, -1, 1)) * (1 - fy) * 1.6 * dt * (upv(D).y < 0 ? -1 : 1); }
  P.q.multiply(Q.setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'))).normalize();
  const x = clamp(k('KeyD') - k('KeyA') + stick.x + (pad.on ? pad.x : 0), -1, 1), y = clamp(k('Space') - k('KeyC') + (pad.on ? pad.up : 0), -1, 1), z = clamp(k('KeyS') - k('KeyW') + stick.y + (pad.on ? pad.y : 0), -1, 1);
  const boosting = (k('ShiftLeft') || k('ShiftRight') || pad.boost && pad.on) && z < 0 && P.boost > 0.02 && !P.burnt; P.boost = clamp(P.boost + (boosting ? -dt / 2.6 : dt / 6), 0, 1); if (P.boost <= 0.02) P.burnt = true; if (P.boost > 0.25) P.burnt = false;
  D.set(x, y, z); if (D.lengthSq() > 1) D.normalize(); if (boosting) D.z *= BOOST; const push = D.length();
  P.vel.addScaledVector(D.applyQuaternion(P.q), THRUST * dt).multiplyScalar(Math.exp(-DRAG * dt)); audio.engine(clamp(push, 0, 1.6) * 0.7);
  const h = moveBody(P, dt, 0.25); P.lavaT -= dt;
  if (h.lava) { P.vel.addScaledVector(E.set(h.nx, h.ny, h.nz), 16); if (P.lavaT <= 0) { P.lavaT = 0.4; hurt(12, null, true); audio.play('sizzle'); say(h.lava === 'lava' ? 'Lava is burning the hull' : 'Acid is eating the hull', 'warn', 1500); E.copy(P.pos).addScaledVector(F.set(h.nx, h.ny, h.nz), -SHIP_R); const hc = h.lava === 'lava' ? [2.4, 0.8, 0.1] : [0.7, 2.0, 0.2]; parts.burst(E, 26, 22, hc, 1.1, 0.9, 1, 22, F); flash(E, hc.map(c => c * 0.42), 3, 30, 0.35); } }
  else if (h.speed > 16) { audio.play('bump', clamp(h.speed / 50, 0.2, 0.9)); shake = Math.min(1, shake + h.speed * 0.004); }
  if (h.door) touchDoor(h.door, true);
  for (const o of [...props, ...foes, ...core()]) { const r = P.r + o.r * 0.85; D.copy(P.pos).sub(o.pos); const d = D.length(); if (d < r && d > 0.01) { D.divideScalar(d); B.copy(P.pos).addScaledVector(D, r - d); const t = mine.trace(P.seg, P.pos, B); if (!t.hit) { P.pos.copy(B); P.seg = t.seg; } const vn = P.vel.dot(D); if (vn < 0) P.vel.addScaledVector(D, -1.3 * vn); if (o.vel) o.vel.addScaledVector(D, vn * 0.5); } }
  const s = mine.segs[P.seg]; s.visited = s.seen = true;
  if (s.special === 'recharge' && P.energy < 100) { P.energy = Math.min(100, P.energy + 26 * dt); P.rt = (P.rt || 0) - dt; if (P.rt <= 0) { P.rt = 0.2; audio.play('recharge'); } } else if (P.energy < 12) P.energy += 1.6 * dt;
  if (s.room !== P.lastRoom) enterRoom(s);
  P.cool -= dt; P.mcool -= dt; if ((mouseFire || fireTap || keys.has('Fire') || keys.has('Enter') || pad.on && pad.fire) && P.cool <= 0) { fireTap = false; fire(); }
  bank += (clamp(-yaw / Math.max(dt, 0.001) * 0.05 - x * 0.05, -0.14, 0.14) - bank) * (1 - Math.exp(-7 * dt));
}
function enterRoom(s) {
  const r = mine.rooms[s.room]; P.lastRoom = s.room; if (r.tunnel) return; $('room').textContent = r.name;
  if (!r.entered || r.entered !== G.run) { r.entered = G.run; say(r.name, 'big', 2200); if (r.secret) { G.secret = true; G.score += 1000; say('Secret found'); audio.play('weapon'); } if (r.def.hint) say(r.def.hint); if (r.def.warn && !(G.meltdown && r.id === (L.core || L.boss.slice(1))[0])) say(r.def.warn, 'warn'); }
  if (r.def.checkpoint && P.spawn.room !== r.id) P.spawn = { room: r.id, seg: s.id, pos: V(...s.center), q: P.q.clone() };
}
function aim(o) { fwd(D); o.copy(P.pos).addScaledVector(D, 260); const t = mine.trace(P.seg, P.pos, o); let d = Math.max(14, 260 * t.t); for (const f of foes) { E.copy(f.pos).sub(P.pos); const a = E.dot(D); if (a > 0 && a < d && E.lengthSq() - a * a < (f.r * 1.3) ** 2) d = Math.max(9, a); } return o.copy(P.pos).addScaledVector(D, d); }
function fire() {
  const g = GUNS[P.gun]; if (P.energy < g.cost) { P.cool = 0.3; audio.play('empty'); if (P.gun) { say('Low energy, back to laser', 'warn'); P.gun = 0; } return; }
  P.energy -= g.cost; P.cool = g.rate; const tgt = aim(V()), r = right(), u = upv(), f = fwd(); audio.play(g.sound, 0.75); G.shots++;
  const shoot = (sx, spread) => { const p = V().copy(P.pos).addScaledVector(r, sx).addScaledVector(u, -1.1).addScaledVector(f, 1.6), t = mine.trace(P.seg, P.pos, p); if (t.hit) { p.copy(P.pos); } const dir = V().copy(tgt).sub(p).normalize(); if (spread) dir.addScaledVector(r, rand(-spread, spread)).addScaledVector(u, rand(-spread, spread)).normalize(); shots.push({ pos: p, seg: t.hit ? P.seg : t.seg, vel: dir.multiplyScalar(g.speed), dmg: g.dmg, mine: true, life: 2.2, color: g.color, w: P.gun === 2 ? 0.42 : 0.2, l: P.gun === 2 ? 0.9 : P.gun === 1 ? 1 : 2.3, r: 0.35 }); };
  if (P.gun === 0) { shoot(-1.7); shoot(1.7); } else if (P.gun === 1) { for (let i = 0; i < 8; i++) shoot(i % 2 ? 0.8 : -0.8, 0.075); P.vel.addScaledVector(f, -7); shake += 0.12; } else { shoot(P.side * 1.4, 0.008); P.side *= -1; }
  flash(E.copy(P.pos).addScaledVector(f, 3), g.color, 0.9, 26, 0.07);
}
function lockTarget() { fwd(D); let best = null, bs = 0.9; for (const f of [...foes, ...core()]) { if (f.cl > 0.5) continue; E.copy(f.pos).sub(P.pos); const d = E.length(); if (d > 150) continue; const c = E.dot(D) / d; if (c > bs && sees(P.pos, P.seg, f.pos)) { bs = c; best = f; } } return best; }
function missile() {
  if (G.state !== 'play' || P.dead || P.mcool > 0) return; if (P.missiles < 1) { audio.play('empty'); return say('No missiles'); } P.missiles--; P.mcool = 0.55; audio.play('missile', 0.9);
  const p = V().copy(P.pos).addScaledVector(upv(E), -1.3), t = mine.trace(P.seg, P.pos, p), m = model('rocket'); scene.add(m.group);
  shots.push({ pos: t.hit ? P.pos.clone() : p, seg: t.hit ? P.seg : t.seg, vel: fwd().multiplyScalar(58), dmg: 55, splash: 13, mine: true, life: 5, color: [1, 0.6, 0.25], m, home: lockTarget(), turn: 3.4, r: 0.5, trail: 0 });
}

// ---------------------------------------------------------------- doors
function touchDoor(d, bump) {
  if (d.target === 1) { d.timer = 3.5; return; }
  const ok = d.kind === 'normal' || P.keys[d.kind] || (d.kind === 'secret' && bump) || (d.kind === 'exit' && G.meltdown > 0);
  if (!ok) { if (d.kind !== 'secret' && G.time - (d.said || -9) > 3) { d.said = G.time; audio.play('locked'); say(d.kind === 'exit' ? 'Exit is sealed until the ' + (L.boss ? 'Overseer' : 'reactor') + ' is destroyed' : d.kind[0].toUpperCase() + d.kind.slice(1) + ' key required', 'warn'); } return; }
  d.target = 1; d.used = true; d.timer = 3.5; sfx('door', E.fromArray(d.c), 1);
}
function updateDoors(dt) {
  for (const d of mine.doors) {
    E.fromArray(d.c); const near = P.pos.distanceTo(E);
    if (!P.dead && d.kind !== 'secret' && near < d.r + 9 && (P.seg === d.a.seg || P.seg === d.b.seg || mine.segs[d.a.seg].n.includes(P.seg) || mine.segs[d.b.seg].n.includes(P.seg))) touchDoor(d, false);
    if (d.target === 1 && d.open >= 1) { d.timer -= dt; if (near < d.r + 10) d.timer = Math.max(d.timer, 1.5); if (d.kind === 'exit' || d.kind === 'secret') d.timer = 9; if (d.timer <= 0) { let clear = true; for (const f of foes) if (f.pos.distanceTo(E) < d.r + 3) clear = false; if (clear) { d.target = 0; sfx('door', E, 0.7); } } }
    if (d.open !== d.target) { d.open = clamp(d.open + Math.sign(d.target - d.open) * dt * 1.9, 0, 1); d.view.update(); if (d.target === 0 && near < d.r + 3) d.target = 1; }
  }
}

// ---------------------------------------------------------------- bolts and explosions
function explode(pos, size, seg) {
  parts.burst(pos, 46 * size, 26 * size ** 0.5, [2.6, 1.0, 0.22], 1.5 * size, 0.95, 2.4); parts.burst(pos, 14 * size, 9, [0.9, 0.45, 0.25], 5 * size, 0.8, 1.6); parts.burst(pos, 26 * size, 48 * size ** 0.5, [2.6, 2.0, 1.1], 0.55, 0.8, 1.1, 14); parts.emit(pos.x, pos.y, pos.z, 0, 0, 0, 4, 2.6, 1.4, 15 * size, 0.2);
  flash(pos, [1, 0.55, 0.2], 4.5 * size ** 0.5, 58 * size ** 0.4, 0.55); shake = Math.min(1.5, shake + size * 9 / (8 + P.pos.distanceTo(pos)));
}
function damageFoe(f, n, dir) {
  if (dir && f.kind === 'bulwark') {                                   // plate in front, exposed core behind
    const k = E.set(0, 0, 1).applyQuaternion(f.q).dot(dir); if (k < -0.4) { rouse(f); sfx('block', f.pos, 0.9); if (!G.blockSaid) { G.blockSaid = true; say('Shield plate. Get behind it'); } n *= 0.08; f.hp -= n; if (f.hp > 0) return; } else if (k > 0.55) n *= 1.6;
  }
  f.flash = 1; f.seen = 0.7; if (f === reactor) { f.hp -= n; if (f.hp <= 0 && !f.dead) meltdown(); return; }
  f.hp -= n; rouse(f); if (f.hp > 0) return; foes.splice(foes.indexOf(f), 1); scene.remove(f.m.group); explode(f.pos, 1, f.seg); sfx('boom', f.pos, 1.2); G.kills++; G.score += f.s.score; if (f === boss) return meltdown();
  if (G.meltdown && L.boss) return; const r = Math.random(); if (r < 0.62) addItem(r < 0.3 ? 'shield' : r < 0.5 ? 'energy' : 'missile', f.seg, f.pos, V(rand(-6, 6), rand(-6, 6), rand(-6, 6)));
}
function rouse(f) { if (f.alert || f === reactor) return; f.alert = true; f.cool = Math.max(f.cool, 0.5); sfx(f.kind === 'ripper' ? 'screech' : 'alert', f.pos); for (const o of foes) if (!o.alert && o.pos.distanceTo(f.pos) < 48 && sees(f.pos, f.seg, o.pos)) { o.alert = true; o.cool = rand(0.6, 1.5); } }
function blast(s, pos) { explode(pos, 1.1, s.seg); sfx('boom', pos); for (const f of [...foes, ...core()]) { const d = f.pos.distanceTo(pos) - f.r; if (d < s.splash) damageFoe(f, s.dmg * (1 - Math.max(0, d) / s.splash * 0.7), F.copy(f.pos).sub(pos).normalize().clone()); } const d = P.pos.distanceTo(pos); if (d < s.splash * 0.7) hurt(18 * (1 - d / s.splash)); }
function updateShots(dt) {
  bolts.begin();
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; let gone = (s.life -= dt) <= 0; const old = A.copy(s.pos);
    if (s.home && (s.home === P ? !P.dead : s.home.hp > 0)) { const sp = s.vel.length(); D.copy(s.home.pos).sub(s.pos).normalize(); E.copy(s.vel).divideScalar(sp); const k = clamp(s.turn * dt / Math.max(0.05, E.angleTo(D)), 0, 1); s.vel.copy(E.lerp(D, k).normalize().multiplyScalar(sp)); }
    if (s.m && s.vel.length() < 85) s.vel.multiplyScalar(1 + 0.6 * dt);
    B.copy(s.pos).addScaledVector(s.vel, dt); const t = mine.trace(s.seg, s.pos, B); s.seg = t.seg; s.pos.set(t.x, t.y, t.z);
    let hitF = null; if (s.mine) { for (const f of foes) if (segDist(old, s.pos, f.pos) < f.r + s.r) { hitF = f; break; } if (!hitF) for (const c of core()) if (segDist(old, s.pos, c.pos) < c.r + s.r) hitF = c; }
    if (hitF) { D.copy(s.vel).normalize(); s.pos.copy(old).addScaledVector(D, Math.max(0, E.copy(hitF.pos).sub(old).dot(D) - hitF.r * 0.8)); G.hits++; $('hitmark').style.opacity = 1; if (s.splash) blast(s, s.pos); else { damageFoe(hitF, s.dmg, D.clone()); D.copy(s.vel).normalize(); parts.burst(s.pos, 7, 18, [s.color[0] * 2 + 0.6, s.color[1] * 2 + 0.5, s.color[2] * 2 + 0.3], 0.7, 0.35); sfx('clang', s.pos, 0.6); if (hitF.vel && !hitF.s.boss) hitF.vel.addScaledVector(D, s.dmg * (hitF.kind === 'bulwark' ? 0.08 : 0.25)); } gone = true; }
    else if (!s.mine && !P.dead && segDist(old, s.pos, P.pos) < P.r * 0.85 + s.r) { hurt(s.dmg); P.vel.addScaledVector(D.copy(s.vel).normalize(), s.dmg * 0.5); parts.burst(s.pos, 10, 16, s.color.map(c => c * 2), 0.8, 0.3); gone = true; }
    else if (t.hit) {
      const T = t.tri, lava = !t.door && HAZARD.has(mine.segs[t.seg].tex[t.side]); F.set(T.nx, T.ny, T.nz); s.pos.addScaledVector(F, 0.3); if (t.door && s.mine) touchDoor(t.door, true);
      if (s.splash) blast(s, s.pos); else { parts.burst(s.pos, lava ? 12 : 6, lava ? 14 : 17, lava ? (mine.segs[t.seg].tex[t.side] === 'lava' ? [2.4, 0.8, 0.1] : [0.7, 2.0, 0.2]) : [s.color[0] + 0.7, s.color[1] + 0.5, s.color[2] + 0.3], 0.6, 0.45, 1.5, 12, F); flash(s.pos, s.color, 1.1, 18, 0.14); if (Math.random() < 0.5) sfx('tick', s.pos, 0.5); } gone = true;
    }
    if (gone) { if (s.m) scene.remove(s.m.group); shots.splice(i, 1); continue; }
    if (s.m) { s.m.group.position.copy(s.pos); s.m.group.quaternion.setFromUnitVectors(D.set(0, 0, 1), E.copy(s.vel).normalize()); s.m.mat.uniforms.uAmb.value.fromArray(mine.segs[s.seg].amb); s.trail -= dt; if (s.trail < 0) { s.trail = 0.012; parts.emit(s.pos.x - E.x, s.pos.y - E.y, s.pos.z - E.z, rand(-2, 2) - E.x * 9, rand(-2, 2) - E.y * 9, rand(-2, 2) - E.z * 9, 0.9, 0.4, 0.14, 0.75, 0.4); } }
    else { const c = s.color.map(c => c * c * c); bolts.add(s.pos, s.vel, s.w, s.l, c, 2.1); parts.emit(s.pos.x, s.pos.y, s.pos.z, 0, 0, 0, c[0] * 1.5, c[1] * 1.5, c[2] * 1.5, 1.6 + s.w * 3, 0.045, 0); }
  }
  bolts.end();
}

// ---------------------------------------------------------------- robots
let navT = 0; const canPass = d => d.open > 0.7 || (d.kind === 'normal' && d.used);
function foeShot(f, off, speed, dmg, color, w, l, spread, lead, extra) { const p = V(...off).applyQuaternion(f.q).add(f.pos), t = mine.trace(f.seg, f.pos, p); if (t.hit) return; const seg = t.seg; const d = p.distanceTo(P.pos), dir = V().copy(P.pos).addScaledVector(P.vel, d / speed * lead).sub(p).normalize(); dir.x += rand(-spread, spread); dir.y += rand(-spread, spread); dir.z += rand(-spread, spread); shots.push({ pos: p, seg, vel: dir.normalize().multiplyScalar(speed), dmg, mine: false, life: 4, color, w, l, r: w, ...extra }); }
function updateFoes(dt) {
  if ((navT -= dt) <= 0) { navT = 0.25; mine.flood(P.seg, canPass); }
  const rate = SKILL[G.skill].rate;
  for (const f of foes) {
    if (f.s.boss) { updateBoss(f, dt, rate); continue; }
    f.t += dt; f.flash = Math.max(0, f.flash - dt * 7); f.seen -= dt; f.cool -= dt; f.st -= dt; f.bite -= dt; f.back -= dt;
    const nav = mine.navDist[f.seg], d = f.pos.distanceTo(P.pos), live = !P.dead && !G.escape;
    if ((f.lt -= dt) <= 0) { f.lt = 0.16; f.los = live && d < 130 && sees(f.pos, f.seg, P.pos); if (f.los && !f.alert && d < 85) rouse(f); }
    if (f.st <= 0) { f.st = rand(0.7, 1.9); f.strafe.set(rand(-1, 1), rand(-0.8, 0.8), rand(-1, 1)).normalize(); }
    const want = F.set(0, 0, 0); D.copy(P.pos).sub(f.pos).normalize(); let faceDir = null, acc = 2.6;
    if (f.alert && f.los) {
      faceDir = D;
      if (f.kind === 'drone') { want.addScaledVector(D, d > 34 ? 1 : d < 20 ? -1 : 0).addScaledVector(E.copy(f.strafe).addScaledVector(D, -f.strafe.dot(D)), 0.85).multiplyScalar(f.s.speed); if (f.cool <= 0 && d < 100) { f.burst = 3; f.cool = rand(1.9, 2.8) * rate; } if (f.burst > 0 && (f.bt = (f.bt || 0) - dt) <= 0) { f.bt = 0.17; f.burst--; const s = f.burst % 2 ? 3.1 : -3.1; foeShot(f, [s, -0.3, 2.4], 46, f.s.dmg, [1, 0.2, 0.05], 0.5, 1.1, 0.035, 0.7); sfx('enemy', f.pos, 0.8); } }
      else if (f.kind === 'lancer') {
        const ch = f.charge > 0; want.addScaledVector(D, d > 72 ? 0.9 : d < 42 ? -1 : 0).addScaledVector(E.copy(f.strafe).addScaledVector(D, -f.strafe.dot(D)), 0.7).multiplyScalar(f.s.speed * (ch ? 0.15 : 1));
        if (!ch) for (const s of shots) if (s.mine && s.pos.distanceToSquared(f.pos) < 900) { E.copy(f.pos).sub(s.pos); const vl = s.vel.length(), a = E.dot(s.vel) / vl; if (a > 0 && E.lengthSq() - a * a < 20 && (f.dodge || 0) < f.t) { f.dodge = f.t + 1.1; E.cross(s.vel).normalize(); f.vel.addScaledVector(E.lengthSq() ? E : UP, 26); f.st = 0; } }
        if (ch) { f.charge -= dt; if (f.charge <= 0) { foeShot(f, [0, -0.25, 4.9], 165, f.s.dmg, [0.55, 1, 0.3], 0.24, 4.6, 0.004, 0.45); sfx('lance', f.pos, 1.3); f.vel.addScaledVector(D, -12); f.cool = rand(2.4, 3.6) * rate; } } else if (f.cool <= 0) { f.charge = 0.95; sfx('charge', f.pos, 1.1); }
      } else if (f.kind === 'bulwark') {
        want.addScaledVector(D, d > 30 ? 1 : d < 18 ? -0.6 : 0.15).addScaledVector(E.copy(f.strafe).addScaledVector(D, -f.strafe.dot(D)), 0.35).multiplyScalar(f.s.speed);
        if (f.cool <= 0 && d < 95) { f.cool = rand(2.7, 3.7) * rate; for (const sx of [1.5, -1.5]) foeShot(f, [sx, 2.3, 1.4], 36, f.s.dmg, [1, 0.5, 0.12], 0.62, 1.3, 0.09, 0.4, { home: P, turn: 1.0, life: 3.4 }); sfx('missile', f.pos, 1.1); }
      } else if (f.kind === 'phantom') {
        acc = 3.2; if (f.strike > 0) { f.strike -= dt; want.addScaledVector(E.copy(f.strafe).addScaledVector(D, -f.strafe.dot(D)), 9); if (f.strike < 1.15 && (f.bt = (f.bt || 0) - dt) <= 0) { f.bt = 0.42; for (let i = 0; i < 5; i++) foeShot(f, [i % 2 ? 1.05 : -1.05, -0.3, 2.3], 66, f.s.dmg, [0.8, 0.35, 1], 0.26, 1.2, 0.075, 0.6, { life: 1.3 }); sfx('scatter', f.pos, 0.8); } if (f.strike <= 0) { f.cool = rand(2.4, 3.4) * rate; sfx('cloak', f.pos, 0.7); } }
        else { fwd(E); E.multiplyScalar(-15).addScaledVector(f.strafe, 7).add(P.pos).sub(f.pos); const l = E.length(); want.copy(E).divideScalar(l || 1).multiplyScalar(f.s.speed * clamp(l / 12, 0.2, 1)); if (d < 11) want.addScaledVector(D, -18); if (f.cool <= 0 && d < 30) { f.strike = 1.55; f.bt = 0; sfx('cloak', f.pos, 1.2); } }
      } else { acc = 3.4; if (f.back > 0) want.addScaledVector(D, -0.7).addScaledVector(f.strafe, 0.8); else { want.copy(D); E.set(Math.sin(f.t * 4.1), Math.cos(f.t * 3.3), Math.sin(f.t * 2.7)); want.addScaledVector(E, clamp((d - 8) / 40, 0, 0.55)); } want.multiplyScalar(f.s.speed); if (d < f.r + P.r + 1.5 && f.bite <= 0) { f.bite = 0.75; f.back = rand(0.5, 0.9); hurt(f.s.dmg); P.vel.addScaledVector(D, 16); parts.burst(E.copy(f.pos).lerp(P.pos, 0.5), 16, 24, [2.2, 1.7, 0.8], 0.5, 0.35); } }
    } else {
      f.charge = 0; f.burst = 0; f.strike = 0;
      if (f.alert && live && nav > 0 && nav < 11) {                      // chase through open doors
        const s = mine.segs[f.seg], side = mine.navSide[f.seg], door = s.door[side]; E.set(0, 0, 0); for (const n of SIDE_V[side]) { const v = mine.verts[s.v[n]]; E.x += v[0] / 4; E.y += v[1] / 4; E.z += v[2] / 4; }
        const pd = f.pos.distanceTo(E); if (door && pd < 15 && door.target === 0) { door.target = 1; door.timer = 2.5; sfx('door', E); } if (pd < 5) E.fromArray(mine.segs[mine.navNext[f.seg]].center); want.copy(E).sub(f.pos).normalize().multiplyScalar(f.s.speed * 0.85); faceDir = D.copy(want).normalize();
      } else { want.copy(f.home).sub(f.pos); if (want.length() > 30) want.set(0, 0, 0); want.multiplyScalar(0.4); want.y += Math.sin(f.t * 1.4) * 1.3; if (f.alert && nav < 0) f.alert = false; }
    }
    for (const o of foes) if (o !== f) { E.copy(f.pos).sub(o.pos); const dd = E.length(); if (dd < f.r + o.r + 1.5 && dd > 0.01) want.addScaledVector(E, 14 / dd); }
    for (const o of props) { E.copy(f.pos).sub(o.pos); const dd = E.length(); if (dd < f.r + o.r) want.addScaledVector(E, 22 / Math.max(dd, 0.1)); }
    if (f.seg !== undefined && HAZARD.has(mine.segs[f.seg].tex[2]) && f.pos.y - mine.segs[f.seg].center[1] < -2) want.y += 14;
    f.vel.lerp(want, 1 - Math.exp(-acc * dt)); if (faceDir) { M.lookAt(E.copy(f.pos).add(faceDir), f.pos, UP); Q.setFromRotationMatrix(M); f.q.rotateTowards(Q, f.s.turn * dt); }
    moveBody(f, dt, 0.4);
    const m = f.m; m.group.visible = visSet[f.seg] > 0; m.group.position.copy(f.pos); m.group.quaternion.copy(f.q); m.mat.uniforms.uFlash.value = f.flash * 0.55; m.mat.uniforms.uAmb.value.lerp(A.fromArray(mine.segs[f.seg].amb) && new THREE.Color(A.x, A.y, A.z), 0.1);
    if (f.kind === 'phantom') { const c = f.strike > 0 || f.seen > 0 ? 0 : 0.87; f.cl += clamp(c - f.cl, -dt * 4, dt * 1.6); m.mat.uniforms.uCloak.value = f.cl; }
    pose(f.kind, m.parts, f.t, dt, f.kind === 'lancer' ? (f.charge > 0 ? 0.05 + (0.95 - f.charge) : 0) : f.alert && f.los ? 1 : 0);
  }
}

// ---------------------------------------------------------------- the Overseer
function bossSpot(f, min, max) {                                          // a clear cube centre in its chamber, in view of the player
  const c = []; for (const id of mine.rooms[L.boss[1]].segs) { segC(id); const d = A.distanceTo(P.pos); if (d > min && d < max && sees(A, id, P.pos)) c.push(id); } return c.length ? c[Math.floor(Math.random() * c.length)] : f.seg;
}
function updateBoss(f, dt, rate) {
  f.t += dt; f.flash = Math.max(0, f.flash - dt * 7); f.cool -= dt; const d = f.pos.distanceTo(P.pos), live = !P.dead && !G.escape, k = f.hp / f.s.hp, ph = k > 0.66 ? 0 : k > 0.33 ? 1 : 2;
  if ((f.lt -= dt) <= 0) { f.lt = 0.15; f.los = live && sees(f.pos, f.seg, P.pos); }
  if (!f.alert && f.los && d < 110 || f.alert === true && !f.awake) { f.alert = f.awake = true; f.cool = 1.8; f.tp = 7; f.ph = 0; audio.play('roar', 1.1); shake = 1; say('The Overseer', 'big'); }
  const want = F.set(0, 0, 0); D.copy(P.pos).sub(f.pos).normalize();
  if (f.awake && live) {
    if (ph > f.ph) { f.ph = ph; f.tp = 0; audio.play('roar', 1); say(ph === 1 ? 'It is calling for help' : 'Its hull is failing', 'warn'); const cells = mine.rooms[L.boss[1]].segs.filter(i => segC(i).distanceTo(P.pos) > 40); for (const kind of ph === 1 ? ['ripper', 'drone'] : ['ripper', 'phantom', 'drone']) { const id = cells[Math.floor(Math.random() * cells.length)] ?? f.seg, a = spawnFoe([kind, ...L.boss.slice(1)], true); a.seg = id; a.pos.copy(segC(id)); a.home.copy(a.pos); parts.burst(a.pos, 30, 24, [0.9, 0.4, 2.2], 1.2, 0.6); flash(a.pos, [0.7, 0.4, 1], 3, 40, 0.5); } }
    f.tp -= dt; if (f.tp <= 0 && !f.fade && !(f.charge > 0)) { f.fade = 0.55; sfx('teleport', f.pos, 1.5); }
    if (f.fade > 0) { f.fade -= dt; f.cl = clamp(1 - f.fade / 0.55, 0, 1); if (f.fade <= 0) { parts.burst(f.pos, 60, 34, [1.0, 0.4, 2.2], 1.6, 0.7); const id = bossSpot(f, 34, 85); f.seg = id; f.pos.copy(segC(id)); f.vel.set(0, 0, 0); f.way = null; f.fade = 0; f.cl = 0.99; parts.burst(f.pos, 60, 34, [1.0, 0.4, 2.2], 1.6, 0.7); flash(f.pos, [0.8, 0.4, 1], 4, 70, 0.5); f.tp = rand(8, 11) - ph * 2; f.cool = Math.max(f.cool, 0.7); } }
    else { f.cl = Math.max(0, f.cl - dt * 2.6);
      if (!f.way || f.pos.distanceTo(f.way) < 6 || (f.wt -= dt) <= 0) { const id = bossSpot(f, 22, 70); segC(id); if (sees(f.pos, f.seg, A)) f.way = A.clone(); f.wt = 4; }
      if (f.way) want.copy(f.way).sub(f.pos).normalize().multiplyScalar(f.s.speed * (1 + ph * 0.3) * (f.charge > 0 ? 0.2 : 1));
      if (f.charge > 0) { f.charge -= dt; if (f.charge <= 0) { for (const sx of [2, -2]) foeShot(f, [sx, -0.7, 7], 170, f.s.dmg * 0.6, [1, 0.25, 0.5], 0.34, 5, 0.01, 0.45); sfx('lance', f.pos, 1.6); } }
      else if (f.spiral > 0) { f.spiral -= dt; if ((f.bt -= dt) <= 0) { f.bt = 0.075; const a = f.spiral * 6.5; for (const q of [0, Math.PI]) { E.crossVectors(D, UP).normalize(); const u = V().crossVectors(E, D), dir = D.clone().addScaledVector(E, Math.cos(a + q) * 0.3 * (0.3 + f.spiral / 2.4)).addScaledVector(u, Math.sin(a + q) * 0.3 * (0.3 + f.spiral / 2.4)).normalize(); shots.push({ pos: f.pos.clone().addScaledVector(D, 4), seg: f.seg, vel: dir.multiplyScalar(44), dmg: 6, mine: false, life: 4, color: [0.8, 0.35, 1], w: 0.5, l: 0.9, r: 0.45 }); } if (Math.random() < 0.4) sfx('enemy', f.pos, 0.8); } }
      else if (f.cool <= 0 && f.los) {
        f.cool = [2.3, 1.8, 1.35][ph] * rate; const move = f.n++ % (ph === 0 ? 2 : 4);
        if (move === 0) { for (let i = -2; i <= 2; i++) { const a = i * 0.13; E.crossVectors(D, UP).normalize(); const dir = D.clone().addScaledVector(E, Math.tan(a)).normalize(); shots.push({ pos: f.pos.clone().addScaledVector(D, 4), seg: f.seg, vel: dir.multiplyScalar(52), dmg: 8, mine: false, life: 4, color: [1, 0.4, 0.12], w: 0.6, l: 1.2, r: 0.55 }); } sfx('enemy', f.pos, 1.5); }
        else if (move === 1) { for (const o of [[6, 3, 2], [-6, 3, 2], [0, 7, 2]]) foeShot(f, o, 33, 11, [1, 0.5, 0.12], 0.8, 1.1, 0.12, 0.2, { home: P, turn: 0.95, life: 4.5 }); sfx('missile', f.pos, 1.5); }
        else if (move === 2) { f.charge = 0.9; f.cool += 0.9; sfx('charge', f.pos, 1.6); }
        else { f.spiral = 2.2; f.bt = 0; f.cool += 2.2; }
      } }
    M.lookAt(E.copy(f.pos).add(D), f.pos, UP); Q.setFromRotationMatrix(M); f.q.rotateTowards(Q, f.s.turn * dt);
  } else { want.copy(f.home).sub(f.pos).multiplyScalar(0.3); f.charge = 0; f.spiral = 0; f.cl = Math.max(0, f.cl - dt); f.fade = 0; }
  f.vel.lerp(want, 1 - Math.exp(-2 * dt)); moveBody(f, dt, 0.3);
  const m = f.m, a = mine.segs[f.seg].amb; m.group.visible = visSet[f.seg] > 0 || visList.some(i => mine.segs[i].room === L.boss[1]); m.group.position.copy(f.pos); m.group.quaternion.copy(f.q); m.group.scale.setScalar(0.85); m.mat.uniforms.uFlash.value = f.flash * 0.25; m.mat.uniforms.uCloak.value = f.cl; m.mat.uniforms.uAmb.value.setRGB(a[0] + 0.12, a[1] + 0.1, a[2] + 0.14);
  pose('overseer', m.parts, f.t, dt, f.awake ? 0.3 + ph * 0.35 : 0); if (k < 0.5 && Math.random() < dt * 9 * (1 - k)) parts.burst(E.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(4.5).add(f.pos), 5, 14, [2.2, 1.0, 0.3], 0.9, 0.5);
}

// ---------------------------------------------------------------- reactor
function updateReactor(dt) {
  if (!reactor) return; const R = reactor; R.flash = Math.max(0, R.flash - dt * 6); const k = R.hp / L.coreHp, m = R.m; m.group.visible = visSet[R.seg] > 0 || visList.some(i => mine.segs[i].room === R.room);
  m.mat.uniforms.uAmb.value.setRGB(0.6, 0.75, 0.8); m.mat.uniforms.uFlash.value = R.flash * 0.25;
  if (!R.dead) { const s = 1 + 0.05 * Math.sin(G.time * (3 + (1 - k) * 12)); m.parts[0].scale.setScalar(s); m.parts[0].rotation.y += dt * 0.5; m.parts[1].rotation.x += dt * (0.7 + (1 - k) * 2); m.parts[1].rotation.y += dt * 0.4; m.parts[2].rotation.y -= dt * (0.5 + (1 - k) * 2); m.parts[2].rotation.x += dt * 0.3; if (k < 0.5 && Math.random() < dt * 8 * (1 - k)) parts.burst(E.copy(R.pos).add(F.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(6)), 6, 16, [0.6, 1.8, 2.2], 0.8, 0.5); }
  if (R.dead || P.dead || (R.cool -= dt) > 0) return; const d = R.pos.distanceTo(P.pos); if (d > 75) { R.cool = 0.3; return; }
  D.copy(P.pos).sub(R.pos).normalize(); E.copy(R.pos).addScaledVector(D, 8); if (!sees(R.pos, R.seg, P.pos)) { R.cool = 0.4; return; } R.cool = (k < 0.4 ? 1.15 : 1.7) * SKILL[G.skill].rate;
  for (let i = -1; i <= 1; i++) { const dir = D.clone().addScaledVector(F.crossVectors(D, UP).normalize(), i * 0.32).addScaledVector(UP, rand(-0.12, 0.12)).normalize(); const t = mine.trace(R.seg, R.pos, E); shots.push({ pos: E.clone(), seg: t.seg, vel: dir.multiplyScalar(36), dmg: 10, mine: false, life: 4, color: [0.25, 0.85, 1], w: 0.85, l: 1.0, r: 0.8, home: P, turn: 0.55 }); } sfx('enemy', R.pos, 1.3);
}
function meltdown() {
  const at = boss ? boss.pos : reactor.pos, seg = boss ? boss.seg : reactor.seg; if (reactor) { reactor.dead = true; reactor.hp = 0; for (const i of [0, 1, 2]) reactor.m.parts[i].visible = false; reactor.m.parts[4].visible = true; G.score += 5000; }
  G.meltdown = L.countdown; explode(at, 3.5, seg); if (boss) for (let i = 0; i < 5; i++) explode(E.copy(at).add(V(rand(-7, 7), rand(-7, 7), rand(-7, 7))), 1.6, seg); audio.play('bigboom'); audio.siren(true); shake = 1.5; $('fade').style.opacity = 0.9; for (const s of shots) if (!s.mine) s.life = 0;
  say(boss ? 'Overseer destroyed' : 'Reactor destroyed', 'big', 4000); say('Get to ' + L.exitAt + '!', 'warn', 6000); $('timer').hidden = false; $('boss').hidden = true; for (const d of mine.doors) if (d.kind === 'exit') { d.target = 1; d.used = true; d.timer = 9; } for (const e of L.ambush) spawnFoe(e, true);
}
function updateMeltdown(dt) {
  if (G.escape) return updateEscape(dt); if (!G.meltdown || G.state !== 'play') { U.uAlarm.value = 0; return; }
  G.meltdown -= dt; const t = Math.max(0, G.meltdown), prev = Math.ceil(t + dt); U.uAlarm.value = Math.min(1, U.uAlarm.value + dt); shake = Math.max(shake, 0.12 + (1 - t / L.countdown) * 0.35); if (Math.ceil(t) !== prev && t < 10) audio.play('locked', 0.8);
  if (Math.random() < dt * (0.9 + (1 - t / L.countdown) * 3)) rumble(); if (t < 2.2) $('fade').style.opacity = 1 - t / 2.2;
  if (G.meltdown <= 0) { audio.play('bigboom'); return finish(false, 'The mine went up with you in it'); }
  const r = mine.segs[P.seg].room; if ((r === 't_exit' && mine.rooms.t_exit.segs.indexOf(P.seg) >= 1) || r === 'exit') startEscape();
}
function rumble() { const id = visList[Math.floor(Math.random() * visList.length)] ?? P.seg, s = mine.segs[id], t = s.tris.filter(t => s.n[t.side] < 0); if (!t.length) return; const T = t[Math.floor(Math.random() * t.length)]; E.set((T.a[0] + T.b[0] + T.c[0]) / 3 + T.nx, (T.a[1] + T.b[1] + T.c[1]) / 3 + T.ny, (T.a[2] + T.b[2] + T.c[2]) / 3 + T.nz); if (E.distanceTo(P.pos) < 9) return; explode(E, 0.7, id); sfx('boom', E, 0.9); }
function startEscape() {
  const ex = mine.rooms.exit.segs, steps = [], open = () => true; mine.flood(P.seg, open); const end = ex.reduce((a, b) => mine.navDist[b] > mine.navDist[a] ? b : a); mine.flood(end, open);
  for (let i = P.seg; i !== end;) steps.push(i = mine.navNext[i]); G.escape = { path: steps.length ? steps : [end], i: 0, t: 0 }; G.score += Math.round(G.meltdown) * 100; $('timer').hidden = true; audio.play('missile', 1.2); say('Exit reached', 'big'); }
function updateEscape(dt) {
  const S = G.escape; S.t += dt; const last = S.path[S.path.length - 1], tgt = segC(S.path[Math.min(S.i, S.path.length - 1)]); if (P.pos.distanceTo(tgt) < 8 && S.i < S.path.length - 1) S.i++;
  D.copy(tgt).sub(P.pos); const d = D.length(); D.normalize(); P.vel.lerp(D.multiplyScalar(d < 6 && S.path[S.i] === last ? 0 : 62), 1 - Math.exp(-4 * dt)); moveBody(P, dt, 0.1); mine.segs[P.seg].visited = mine.segs[P.seg].seen = true;
  if (d > 7) { M.lookAt(P.pos, tgt, Math.abs(tgt.y - P.pos.y) > d * 0.9 ? upv(E) : UP); Q.setFromRotationMatrix(M); P.q.rotateTowards(Q, 3 * dt); } if (Math.random() < dt * 9) { E.copy(P.pos).addScaledVector(fwd(F), -rand(6, 16)); explode(E, 0.8); sfx('boom', E, 0.7); } shake = 0.4;
  $('fade').style.opacity = clamp((S.t - 1.2) / 1.6, 0, 1); if (S.t > 3) { audio.play('bigboom'); finish(true); }
}

// ---------------------------------------------------------------- pickups
const gunUp = (i, msg) => { if (P.guns[i]) { P.energy = Math.min(200, P.energy + 40); return 'Spare ' + GUNS[i].name.toLowerCase() + ': energy +40'; } P.guns[i] = true; P.gun = i; return msg; };
const TAKE = {
  shield: () => P.shield >= 200 ? 0 : (P.shield = Math.min(200, P.shield + 22), 'Shield +22'), energy: () => P.energy >= 200 ? 0 : (P.energy = Math.min(200, P.energy + 25), 'Energy +25'), missile: () => (P.missiles += 3, 'Homing missiles +3'),
  scatter: () => gunUp(1, 'Scatter gun acquired (2)'), plasma: () => gunUp(2, 'Plasma cannon acquired (3)'),
  ...Object.fromEntries(['red', 'blue', 'yellow'].map(k => [k + 'key', () => (P.keys[k] = true, G.score += 1000, k[0].toUpperCase() + k.slice(1) + ' key acquired')])),
};
function updateItems(dt) {
  for (let i = items.length - 1; i >= 0; i--) {
    const o = items[i]; o.t += dt; if (o.vel) { o.vel.multiplyScalar(Math.exp(-2.5 * dt)); o.r = 1.4; moveBody(o, dt, 0.5); } o.m.group.position.copy(o.pos); o.m.group.position.y += Math.sin(o.t * 2) * 0.3; o.m.group.rotation.y = o.t * 1.5; o.m.group.visible = visSet[o.seg] > 0; o.m.mat.uniforms.uAmb.value.fromArray(mine.segs[o.seg].amb).addScalar(0.15);
    if (P.dead || P.pos.distanceTo(o.pos) > 4.9) continue; const msg = TAKE[o.type](); if (!msg) { if (G.time - (o.said || -9) > 4) { o.said = G.time; say('Already full'); } continue; }
    const isKey = o.type.endsWith('key'); say(msg, isKey ? 'big' : ''); audio.play(isKey ? 'key' : o.type === 'scatter' || o.type === 'plasma' ? 'weapon' : 'pickup'); G.score += 50; scene.remove(o.m.group); items.splice(i, 1);
  }
}

// ---------------------------------------------------------------- lights, camera, HUD
const GLOW = { shield: [0.25, 0.5, 1], energy: [1, 0.75, 0.15], redkey: [1, 0.15, 0.08], bluekey: [0.15, 0.35, 1], yellowkey: [1, 0.75, 0.1], scatter: [1, 0.6, 0.2], plasma: [0.7, 0.4, 1], missile: [1, 0.5, 0.3] };
function updateLights(dt) {
  const L = []; const add = (p, c, i, r) => { const d = p.distanceTo(cam.position); if (d < r + 130) L.push({ p, c, i, r, k: i * r / (12 + d) }); };
  for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i]; if ((f.life -= dt) <= 0) { flashes.splice(i, 1); continue; } add(f.pos, f.color, f.power * f.life / f.full, f.r); }
  for (const s of shots) add(s.pos, s.color, s.m ? 1.6 : 1.1, s.m ? 28 : 22); for (const o of items) if (visSet[o.seg]) { const key = o.type.endsWith('key'); add(o.pos, GLOW[o.type], key ? 1.4 : 0.75, key ? 30 : 15); }
  for (const f of foes) if (f.charge > 0) add(f.pos, [0.55, 1, 0.3], 2 * (0.95 - f.charge) + 0.3, 24); if (boss?.hp > 0 && boss.m.group.visible) add(boss.pos, boss.charge > 0 ? [1, 0.25, 0.5] : [1, 0.3, 0.35], (boss.charge > 0 ? 2.6 : 1.1) * (1 - boss.cl), 48); if (G.state === 'menu') add(A.copy(tank.group.position).setY(tank.group.position.y + 6).clone(), tank.tint.toArray(), 0.85, 26); if (reactor && !reactor.dead && reactor.m.group.visible) add(reactor.pos, [0.3, 0.9, 1], 1.7 + 0.3 * Math.sin(G.time * 5), 62);
  if (G.meltdown) for (const d of mine.doors) if (d.kind === 'exit') add(V(...d.c), [0.2, 1, 0.3], 2.2 + 1.6 * Math.sin(G.time * 9), 46);
  L.sort((a, b) => b.k - a.k); const n = Math.min(MAXL, L.length); U.uLN.value = n; for (let i = 0; i < n; i++) { const l = L[i]; U.uLP.value[i].set(l.p.x, l.p.y, l.p.z, l.r); U.uLC.value[i].set(l.c[0] * l.i, l.c[1] * l.i, l.c[2] * l.i); }
}
function updateCamera(dt) {
  shake = Math.max(0, shake - dt * 1.6); const s = shake * shake * 0.5; cam.position.copy(P.pos); cam.quaternion.copy(P.q).multiply(Q.setFromEuler(new THREE.Euler(rand(-1, 1) * s * 0.06, rand(-1, 1) * s * 0.06, bank + rand(-1, 1) * s * 0.05)));
  cam.updateMatrixWorld(); U.uHeadPos.value.copy(P.pos); fwd(U.uHeadDir.value); U.uHead.value += ((P.head && !P.dead ? 1 : 0) - U.uHead.value) * Math.min(1, dt * 10);
  M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); for (const i of visList) { visSet[i] = 0; for (const m of mine.segs[i].meshes) m.visible = false; }
  mine.visible(P.seg, M.elements, visList); for (const i of visList) { visSet[i] = 1; const g = mine.segs[i]; for (const m of g.meshes) m.visible = true; if (G.state === 'play') g.seen = true; }
  for (const d of mine.doors) d.view.mesh.visible = d.open < 1 && (visSet[d.a.seg] > 0 || visSet[d.b.seg] > 0); for (const p of props) p.mesh.visible = visSet[p.seg] > 0;
}
const HV = {}; const put = (id, v, f) => { if (HV[id] === v) return; HV[id] = v; f ? f($(id), v) : ($(id).textContent = v); };
function updateHud(dt) {
  put('shield', Math.ceil(P.shield)); put('energy', Math.floor(P.energy)); put('missiles', P.missiles); put('weapon', GUNS[P.gun].name); put('score', G.score.toLocaleString('en-US')); put('lives', G.lives > 1 ? G.lives + ' ships' : 'Last ship');
  put('shieldring', Math.round(Math.min(100, P.shield)), (e, v) => { e.style.strokeDasharray = v + ' 100'; e.style.stroke = v < 30 ? 'var(--red)' : ''; $('shield').classList.toggle('low', v < 30); }); put('energybar', Math.round(Math.min(100, P.energy)), (e, v) => e.style.transform = `scaleX(${v / 100})`); put('boostbar', Math.round(P.boost * 50), (e, v) => e.style.transform = `scaleX(${v / 50})`);
  put('keychips', L.keys.map(k => k + !!P.keys[k]).join(), e => e.replaceChildren(...L.keys.map(k => { const c = document.createElement('span'); c.className = k + (P.keys[k] ? ' on' : ''); c.textContent = k[0].toUpperCase() + k.slice(1); return c; }))); put('slots', P.gun + P.guns.join(), e => [...e.children].forEach((c, i) => { c.className = (P.guns[i] ? 'have ' : '') + (i === P.gun ? 'on' : ''); }));
  const next = L.keys.find(k => !P.keys[k]); put('objective', G.meltdown ? 'Get to ' + L.exitAt : next ? `Find the ${next} key` : L.boss ? 'Destroy the Overseer' : 'Destroy the reactor'); put('boss', !!boss?.awake && boss.hp > 0, (e, v) => e.hidden = !v); if (boss) put('bossbar', Math.ceil(boss.hp / boss.s.hp * 200), (e, v) => e.style.transform = `scaleX(${v / 200})`); if (G.meltdown) put('timer', Math.max(0, G.meltdown).toFixed(1));
  const v = $('vignette'), o = +v.style.opacity; if (o > 0) v.style.opacity = Math.max(0, o - dt * 1.6); const h = $('hitmark'), ho = +h.style.opacity; if (ho > 0) h.style.opacity = Math.max(0, ho - dt * 6); const w = $('fade'), wo = +w.style.opacity; if (wo > 0 && !G.escape && !(G.meltdown && G.meltdown < 2.2)) w.style.opacity = Math.max(0, wo - dt * 1.1);
  const lk = $('lock'); let on = 0; if (P.missiles > 0 && !P.dead && !G.escape) { P.lt = (P.lt || 0) - dt; if (P.lt <= 0) { P.lt = 0.12; P.target = lockTarget(); } if (P.target?.hp > 0) { E.copy(P.target.pos).project(cam); if (E.z < 1) { on = 0.85; lk.style.transform = `translate(${(E.x + 1) / 2 * innerWidth}px,${(1 - E.y) / 2 * innerHeight}px) rotate(45deg)`; } } } lk.style.opacity = on;
}
let ember = 0;
function ambience(dt) { ember += dt * 26; while (ember > 1) { ember--; const id = visList[Math.floor(Math.random() * visList.length)], s = mine.segs[id]; if (!s) continue; const lava = HAZARD.has(s.tex[2]), en = s.special === 'recharge'; if (!lava && !en) { if (Math.random() < 0.25) parts.emit(s.center[0] + rand(-7, 7), s.center[1] + rand(-5, 5), s.center[2] + rand(-7, 7), rand(-1, 1), rand(-1, 1), rand(-1, 1), 0.16, 0.14, 0.12, 0.28, 4, 0.1); continue; } const y = Math.min(...[0, 1, 4, 5].map(n => mine.verts[s.v[n]][1])) + 1; lava ? parts.emit(s.center[0] + rand(-9, 9), y, s.center[2] + rand(-9, 9), rand(-2, 2), rand(5, 15), rand(-2, 2), ...(s.tex[2] === 'lava' ? [2.2, 0.7, 0.1] : [0.5, 1.5, 0.15]), 0.5, 2.4, 0.4, 1) : parts.emit(s.center[0] + rand(-8, 8), y, s.center[2] + rand(-8, 8), 0, rand(5, 9), 0, 1.4, 1.0, 0.25, 0.5, 1.4, 0.2); } }

// ---------------------------------------------------------------- flow
function step(dt) {
  G.time += dt; U.uTime.value += dt; if (!G.escape) updatePlayer(dt); if (G.state !== 'play') return; updateDoors(dt); updateFoes(dt); updateReactor(dt); updateShots(dt); updateItems(dt); updateMeltdown(dt); if (G.state !== 'play') return;
  updateCamera(dt); ambience(dt); parts.update(dt); updateLights(dt); updateHud(dt); audio.danger(G.meltdown ? 2 : foes.some(f => f.alert && f.los) || (reactor && !reactor.dead && reactor.m.group.visible) || boss?.awake ? 1 : 0);
}
function draw() { renderer.toneMapping = G.state === 'map' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; if (G.state === 'map') { renderer.setRenderTarget(null); renderer.render(map.scene, map.cam); } else composer.render(); }
let prev = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - prev) / 1000, dt = Math.min(raw, 1 / 20); prev = t; if (DEBUG && window.__hold) return;
  if (G.state === 'load') return;
  if (G.state === 'play') { gamepad(dt); const n = dt > 1 / 45 ? 2 : 1; for (let i = 0; i < n && G.state === 'play'; i++) step(dt / n); if (raw < 0.25) { slow += raw > 1 / 38 ? 1 : -1.5; slow = clamp(slow, 0, 100); if (slow > 90 && scaleIx < SCALES.length - 1) { slow = 0; scaleIx++; resize(); } } }
  else if (G.state === 'map') { gamepad(0); map.update(dt, innerWidth / innerHeight); } else if (G.state === 'menu') idle(dt);
  draw();
}
const tankBox = $('tank');
function idle(dt) {                                                       // main menu: camera parked in the bay, aimed so the tank fills its slot in the page
  U.uTime.value += dt; G.time += dt; const at = place(L.start.cell), b = tankBox.getBoundingClientRect(), w = innerWidth, h = innerHeight; P.pos.copy(at.pos); P.seg = at.seg; P.q.identity(); shake = bank = 0;
  const dist = P.pos.z - tank.group.position.z; P.pos.y = tank.group.position.y + TANK_H / 2; cam.fov = clamp(2 * Math.atan(TANK_H * 1.06 / 2 / dist * h / Math.max(b.height, 80)) * 180 / Math.PI, 12, 100); cam.setViewOffset(w, h, w / 2 - (b.left + b.width / 2), h / 2 - (b.top + b.height / 2), w, h);
  parts.mat.uniforms.uScale.value = h * renderer.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360)); tank.group.visible = true; tank.update(dt, mine.segs[tank.seg].amb); updateCamera(dt); ambience(dt); parts.update(dt); updateLights(dt);
}
const radio = (name, v) => { for (const e of document.getElementsByName(name)) e.checked = +e.value === v; };
function showMenu(title, brief, btn, o = {}) {
  document.querySelector('h1').textContent = title; $('brief').textContent = brief; $('go').textContent = btn; $('restart').hidden = !o.restart; $('home').hidden = !!o.main; $('skill').hidden = !o.main && !o.result; $('levels').hidden = $('holo').hidden = !o.main; $('menu').className = o.main ? 'main' : ''; $('menu').scrollTop = 0;
  $('result').hidden = !o.result; if (o.result) $('result').replaceChildren(o.result); $('menu').hidden = false; $('hud').hidden = $('touch').hidden = true; if (locked()) document.exitPointerLock(); mouseFire = fireTap = false; keys.clear();
}
function choose(n) {                                                      // briefing for level n: text, robots, starting guns
  G.pick = n; opts.last = n; saveOpts(); radio('level', n); const D = LEVELS[n], kit = G.carry?.level === n ? G.carry : LOADOUT[n], kinds = roster(D), old = n ? roster(LEVELS[n - 1]) : kinds;
  $('brief').textContent = D.brief; $('kit').textContent = 'You start with: ' + GUNS.filter((g, i) => kit.guns[i]).map(g => g.name.toLowerCase()).join(', ') + ' and ' + kit.missiles + ' missiles.';
  $('tabs').replaceChildren(...kinds.map(k => { const b = document.createElement('button'); b.type = 'button'; b.dataset.kind = k; b.textContent = FOES[k].name; if (!old.includes(k)) b.className = 'new'; b.onclick = () => inspect(k); return b; })); inspect(n ? kinds[kinds.length - 1] : kinds[0]);
}
function inspect(k) {
  const f = FOES[k]; tank.show(k); for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.kind === k); $('foe-name').textContent = f.name; $('foe-role').textContent = f.role; $('foe-text').textContent = f.text;
  $('foe-hull').textContent = f.hp.toLocaleString('en-US'); $('foe-speed').textContent = f.speed; $('foe-dmg').textContent = { drone: '3 × 7', phantom: '5 × 4', bulwark: '2 × 11' }[k] || f.dmg;
}
let dragId = null, dragAt = null;
tankBox.addEventListener('pointerdown', e => { dragId = e.pointerId; dragAt = [e.clientX, e.clientY]; tankBox.setPointerCapture(dragId); tank.held = true; });
tankBox.addEventListener('pointermove', e => { if (e.pointerId !== dragId) return; tank.drag(e.clientX - dragAt[0], TOUCH ? 0 : e.clientY - dragAt[1]); dragAt = [e.clientX, e.clientY]; });
const dragEnd = () => { dragId = null; tank.held = false; }; tankBox.addEventListener('pointerup', dragEnd); tankBox.addEventListener('pointercancel', dragEnd);

function enterMenu(n = G.pick) { reset(); G.state = 'menu'; G.time = 0; audio.siren(false); audio.danger(0); audio.engine(0); showMenu('Sublevel Six', '', 'Launch', { main: true }); choose(n); }
async function loadLevel(n, prog = () => {}) {
  clearLevel(); if (group) { scene.remove(group); group.traverse(o => o.geometry?.dispose()); for (const d of mine.doors) d.view.mesh.material.dispose(); }
  L = LEVELS[n]; G.level = n; mine = new Mine(L); visSet = new Uint8Array(mine.segs.length); visList = []; props = []; group = new THREE.Group(); scene.add(group); if (map) map.mine = mine; growCrystals();
  await buildMineMeshes(mine, textures, group, prog); const t = place(['bay', 1, 0, 0]); tank.group.position.set(t.pos.x, mine.rooms.bay.def.pos[1] - 8, t.pos.z); tank.seg = t.seg;
}
async function launch(n) {
  if (G.state === 'load') return; lock(); audio.start(); audio.resume();
  if (n !== G.level) { G.state = 'load'; const bar = $('load').firstElementChild, set = v => { bar.style.transform = `scaleX(${v})`; }; set(0); $('load').hidden = false; $('actions').hidden = true; await new Promise(r => setTimeout(r, 30)); await loadLevel(n, set); $('load').hidden = true; $('actions').hidden = false; }
  start();
}
function start() { G.run = (G.run || 0) + 1; G.skill = +document.querySelector('[name=skill]:checked').value; tank.group.visible = false; cam.clearViewOffset(); reset(); play(); resize(); say(L.name, 'big'); say(`Find the ${L.keys[0]} key`); }
function play() { G.state = 'play'; $('menu').hidden = true; $('mapui').hidden = true; $('hud').hidden = false; $('touch').hidden = !TOUCH; audio.start(); audio.resume(); lock(); }
function pause() { if (G.state !== 'play') return; G.state = 'pause'; audio.engine(0); showMenu('Paused', $('objective').textContent + '.', 'Resume', { restart: true }); setTimeout(() => G.state === 'pause' && audio.suspend(), 200); }
function resume() { play(); }
function finish(won, why) {
  G.state = 'over'; G.won = won; $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 0;   // the per-frame HUD update has stopped, so clear the white-out here
  audio.siren(false); audio.danger(0); audio.engine(0); $('timer').hidden = true; const t = document.createElement('table'), mm = Math.floor(G.time / 60), all = mine.segs.length, last = G.level === LEVELS.length - 1, row = (a, b) => { const r = t.insertRow(); r.insertCell().textContent = a; r.insertCell().textContent = b; };
  row('Score', G.score.toLocaleString('en-US')); row('Time', mm + ':' + String(Math.floor(G.time % 60)).padStart(2, '0')); row('Robots destroyed', G.kills + ' of ' + G.spawned); row('Mine explored', Math.round(mine.segs.filter(s => s.visited).length / all * 100) + '%'); row('Secret', G.secret ? 'Found' : 'Not found'); row('Difficulty', SKILL[G.skill].name);
  if (won && !last) G.carry = { level: G.level + 1, guns: [...P.guns], missiles: Math.max(P.missiles, 4), score: G.score }; if (won) { opts.last = last ? 0 : G.level + 1; saveOpts(); }
  if (won && last) showMenu('All clear', 'The Overseer is scrap and every sublevel is quiet. Nice flying.', 'Main menu', { result: t }); else if (won) showMenu('You got out', `${L.name} is finished. Next is level ${G.level + 2}, ${LEVELS[G.level + 1].name}. Your guns and missiles come with you.`, 'Next briefing', { result: t }); else showMenu('Ship lost', why + '.', 'Try again', { result: t });
  if (won) $('skill').hidden = true; if (won && last) { $('home').hidden = true; G.carry = null; }
}
function toggleMap() {
  if (G.state === 'map') { G.state = 'play'; $('mapui').hidden = true; $('hud').hidden = false; $('touch').hidden = !TOUCH; map.keys.clear(); lock(); audio.play('map'); return; } if (G.state !== 'play' || P.dead || G.escape) return;
  G.state = 'map'; keys.clear(); mouseFire = false; audio.engine(0); audio.play('map'); const mk = []; for (const i of items) if (i.type.endsWith('key')) { const k = i.type.slice(0, -3); mk.push({ seg: i.seg, pos: i.pos, color: { red: 0xff3320, blue: 0x4f86ff, yellow: 0xffcf24 }[k], label: k[0].toUpperCase() + k.slice(1) + ' key', size: 3.4 }); } if (boss?.awake && boss.hp > 0) mk.push({ seg: boss.seg, pos: boss.pos, color: 0xff4a6a, label: 'Overseer', size: 6 }); if (reactor && !reactor.dead) mk.push({ seg: reactor.seg, pos: reactor.pos, color: 0x5fe8ff, size: 6 });
  const pct = map.open(P, mk); $('mapstat').textContent = `${pct}% of the mine charted. ${$('objective').textContent}.`; $('hud').hidden = $('touch').hidden = true; $('mapui').hidden = false; if (locked()) document.exitPointerLock();
}

$('go').onclick = () => { if (G.state === 'pause') resume(); else if (G.state === 'over') { if (!G.won) { lock(); start(); } else enterMenu(G.level === LEVELS.length - 1 ? 0 : G.level + 1); } else if (G.state === 'menu') launch(G.pick); };
$('restart').onclick = () => start(); $('home').onclick = () => enterMenu(G.level); for (const e of document.getElementsByName('level')) e.onchange = () => choose(+e.value); $('mapclose').onclick = toggleMap;
const bind = (id, k, fn) => { const e = $(id); if (e.type === 'range') e.value = opts[k]; else e.checked = opts[k]; e.oninput = () => { opts[k] = e.type === 'range' ? +e.value : e.checked; saveOpts(); fn?.(); }; };
bind('o-invert', 'invert'); bind('o-level', 'level'); bind('o-sens', 'sens'); bind('o-music', 'music', () => audio.toggleMusic()); bind('o-sound', 'sound', () => audio.toggleSound()); if (!opts.music) audio.toggleMusic(); if (!opts.sound) audio.toggleSound();
const DEBUG = new URLSearchParams(location.search).has('debug');

function growCrystals() {
  const R = rng(91); for (const id of mine.rooms[L.crystals].segs) { const s = mine.segs[id]; for (let side = 0; side < 6; side++) { if (s.n[side] >= 0 || R() > 0.62) continue; const T = s.tris.filter(t => t.side === side)[R() < 0.5 ? 0 : 1], a = 0.25 + R() * 0.3, b = 0.2 + R() * 0.3, c = 1 - a - b, p = V(...[0, 1, 2].map(i => T.a[i] * a + T.b[i] * b + T.c[i] * c)), n = V(T.nx, T.ny, T.nz), m = model('shard'), k = 1.5 + R() * 1.6; m.group.position.copy(p).addScaledVector(n, -0.4); m.group.quaternion.setFromUnitVectors(UP, n); m.group.rotateY(R() * 6); m.group.scale.setScalar(k); m.mat.uniforms.uAmb.value.setRGB(0.25, 0.28, 0.5); group.add(m.group); mine.lights.push({ seg: id, p: p.clone().addScaledVector(n, k * 1.6).toArray(), color: R() < 0.3 ? [0.75, 0.42, 0.85] : [0.42, 0.62, 1], i: 0.1 + k * 0.07, r: 42 }); props.push({ seg: id, mesh: m.group, pos: p.clone().addScaledVector(n, k * 1.1), r: k * 1.05 }); } }
}
async function boot() {
  const bar = $('load').firstElementChild, prog = v => { bar.style.transform = `scaleX(${v})`; }; prog(0.05); await new Promise(r => setTimeout(r, 30));
  textures = buildTextures(); prog(0.3); await new Promise(r => setTimeout(r)); tank = new HoloTank(scene, matchMedia('(prefers-reduced-motion: reduce)').matches);
  const first = clamp(opts.last | 0, 0, LEVELS.length - 1); await loadLevel(first, v => prog(0.3 + v * 0.65)); parts = new Particles(scene); bolts = new BoltView(scene); map = new Automap(mine, $('mapsurface'));
  resize(); prog(1); $('load').hidden = true; $('actions').hidden = $('opts').hidden = false; enterMenu(first); $('go').focus({ preventScroll: true });
  if (DEBUG) window.__g = { G, P, LEVELS, step, draw, map, keys, look, U, start, launch, loadLevel, enterMenu, choose, inspect, place, toggleMap, missile, fire, damageFoe, THREE, cam, renderer, tank, get L() { return L; }, get mine() { return mine; }, get foes() { return foes; }, get items() { return items; }, get shots() { return shots; }, get reactor() { return reactor; }, get boss() { return boss; }, get vis() { return visList; }, resize };
  requestAnimationFrame(frame);
}
boot();

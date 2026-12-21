// Paste-in / import helper for ?debug: flies whichever level is loaded (await __g.loadLevel(n) first) with the real physics, doors,
// robots and countdown, as fast as the CPU allows. Returns a log. Not loaded by the game.
export function autopilot(g, { god = false, max = 900, aimError = 0.05, fireRate = 1 } = {}) {
  window.__hold = true; g.start(); const { P, G, mine, THREE } = g; P.god = god;
  const log = [], V = THREE.Vector3, note = m => log.push(`${G.time.toFixed(1)}s ${m} (shield ${Math.ceil(P.shield)}, energy ${Math.floor(P.energy)}, lives ${G.lives}, kills ${G.kills})`);
  const N = mine.segs.length, dist = new Int16Array(N), next = new Int16Array(N), side = new Int8Array(N), t = new V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), err = new V();
  const room = (r, i, j, k) => ({ get seg() { return mine.rooms[r].cell(i, j, k).id; }, get pos() { return new V(...mine.rooms[r].cell(i, j, k).center); } });
  const item = type => { const o = g.items.find(x => x.type === type); return o && { seg: o.seg, pos: o.pos, done: () => !g.items.includes(o) }; };
  const L = g.L, bossy = !!L.boss, core = () => bossy ? g.boss : g.reactor, coreRoom = (L.core || L.boss.slice(1))[0], cr = mine.rooms.energy.segs.map(i => mine.segs[i]).find(x => x.special === 'recharge') || mine.segs[mine.rooms.energy.segs[0]];
  const recharge = ['recharge', () => ({ seg: cr.id, pos: new V(...cr.center), done: () => P.energy >= 99 })], guns = L.items.filter(i => ['scatter', 'plasma'].includes(i.type) && G.level === 0 && !mine.rooms[i.cell[0]].secret).map(i => [i.type, () => item(i.type)]);
  const shieldIn = r => { const o = g.items.filter(x => x.type === 'shield' && mine.segs[x.seg].room === r)[0]; return o ? { seg: o.seg, pos: o.pos, done: () => !g.items.includes(o) || P.shield > 170 } : { seg: P.seg, pos: P.pos, done: () => true }; };
  const plan = [...guns, ...(G.level === 0 ? [['shield in shaft', () => ({ ...room('shaft', 0, 0, 1), ...item('shield') })]] : []), ...L.keys.flatMap(k => [[k + ' key', () => item(k + 'key')], ['shield near ' + k, () => shieldIn(L.items.find(i => i.type === k + 'key').cell[0])]]), recharge, ...(bossy ? [['shield at threshold', () => shieldIn('threshold')], ['second shield', () => shieldIn('threshold')]] : G.level ? [['shield at control', () => shieldIn('control')], ['second shield', () => shieldIn('control')]] : []),
    [bossy ? 'boss' : 'reactor', () => ({ get seg() { return core().seg; }, get pos() { return core().pos; }, done: () => bossy ? !(core().hp > 0) : core().dead, stand: 34 })],
    ['exit', () => ({ ...{ seg: mine.rooms.exit.segs[1], pos: new V(...mine.segs[mine.rooms.exit.segs[1]].center) }, done: () => !!G.escape })]];
  const hits = {}; let step = 0, goal = plan[0][1](), last = '', stuck = 0, lp = P.pos.clone(), lives = 3; const pass = d => d.kind === 'normal' || d.open > 0.7 || P.keys[d.kind] || (d.kind === 'exit' && G.meltdown > 0);
  for (let n = 0; G.time < max; n++) {
    if (G.state !== 'play') { note('END ' + G.state + ' won=' + G.won); break; }
    if (G.lives < lives) { lives = G.lives; note('DIED in ' + mine.segs[P.seg].room); }
    if (G.escape || P.dead) { g.keys.clear(); g.step(1 / 60); continue; }
    if (goal.done()) { note('done: ' + plan[step][0]); step++; if (step >= plan.length) { note('plan done'); break; } goal = plan[step][1](); }
    const r = mine.segs[P.seg].room; if (r !== last && !mine.rooms[r].tunnel) { last = r; note('enter ' + r); }
    mine.flood(goal.seg, pass, dist, next, side);
    if (P.seg === goal.seg || (goal.stand && r === coreRoom && !mine.trace(P.seg, P.pos, goal.pos).hit)) t.copy(goal.pos); else if (dist[P.seg] < 0) { note('NO PATH'); break; } else {
      const vs = mine.segs[P.seg], c = mine.verts, s = side[P.seg], ids = [[0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6], [0, 1, 3, 2], [4, 6, 7, 5]][s]; t.set(0, 0, 0); for (const i of ids) { const v = c[vs.v[i]]; t.x += v[0] / 4; t.y += v[1] / 4; t.z += v[2] / 4; } if (t.distanceTo(P.pos) < 4) t.set(...mine.segs[next[P.seg]].center);
    }
    // nearest visible robot gets shot at while flying
    let foe = null, bd = 95; for (const f of g.foes) { const d = f.pos.distanceTo(P.pos); if (d < bd && !mine.trace(P.seg, P.pos, f.pos).hit) { bd = d; foe = f; } } if (!foe && goal.stand && r === coreRoom) foe = bossy ? null : g.reactor;
    if (n % 20 === 0) err.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(aimError * 2);
    const look = new V().copy(foe ? foe.pos : t).sub(P.pos).normalize(); if (foe) look.add(err).normalize(); m.lookAt(P.pos, look.clone().add(P.pos), new V(0, 1, 0)); q.setFromRotationMatrix(m); P.q.rotateTowards(q, 3.2 / 60);
    const facing = new V(0, 0, -1).applyQuaternion(P.q).dot(look); g.keys.clear(); if (foe && facing > 0.985 && Math.random() < fireRate) g.keys.add('Fire');
    const mv = t.clone().sub(P.pos); if (goal.stand && r === coreRoom) { const d = mv.length(); mv.multiplyScalar(d > goal.stand + 4 ? 1 : d < goal.stand - 4 ? -1 : 0).add(new V(Math.sin(G.time * 1.3), Math.cos(G.time * 0.9), Math.cos(G.time * 1.1)).multiplyScalar(d * 0.8)); } else if (foe && (!g.reactor || foe !== g.reactor) && (foe !== g.boss) && !G.meltdown && bd > 16) { mv.multiplyScalar(0.12).add(new V(Math.sin(G.time * 1.9), Math.cos(G.time * 1.3), Math.cos(G.time * 1.6)).multiplyScalar(mv.length() * 2)); }
    if (foe && foe.kind === 'bulwark') { mv.copy(new V(0, 0, 1).applyQuaternion(foe.q)).multiplyScalar(-20).add(foe.pos).sub(P.pos); const to = foe.pos.clone().sub(P.pos).normalize(); mv.addScaledVector(to, -mv.dot(to) * 0.8); }   // go round it
    if (foe && facing > 0.97 && P.missiles > 0 && (foe.hp > 60 && foe.kind !== 'bulwark' || foe === g.boss)) g.missile();
    mv.normalize().applyQuaternion(P.q.clone().invert()); if (mv.x > 0.25) g.keys.add('KeyD'); if (mv.x < -0.25) g.keys.add('KeyA'); if (mv.y > 0.25) g.keys.add('Space'); if (mv.y < -0.25) g.keys.add('KeyC'); if (mv.z > 0.25) g.keys.add('KeyS'); if (mv.z < -0.25) g.keys.add('KeyW');
    const s0 = P.shield; g.step(1 / 60); if (P.shield < s0 - 0.5) { const k = Math.round(s0 - P.shield); hits[k] = (hits[k] || 0) + k; } if (n % 600 === 599) { if (lp.distanceTo(P.pos) < 1.5 && !foe) { if (++stuck > 1) { note(`STUCK seg ${P.seg} ${r} -> ${plan[step][0]}`); break; } } else stuck = 0; lp.copy(P.pos); }
  }
  g.keys.clear(); log.push('damage by hit size ' + JSON.stringify(hits)); return log;
}

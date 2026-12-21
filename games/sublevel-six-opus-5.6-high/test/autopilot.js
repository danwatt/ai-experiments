// Paste-in / import helper for ?debug: flies the whole level with the real physics, doors,
// robots and countdown, as fast as the CPU allows. Returns a log. Not loaded by the game.
export function autopilot(g, { god = false, max = 900, aimError = 0.05, fireRate = 1 } = {}) {
  window.__hold = true; g.start(); const { P, G, mine, THREE } = g; P.god = god;
  const log = [], V = THREE.Vector3, note = m => log.push(`${G.time.toFixed(1)}s ${m} (shield ${Math.ceil(P.shield)}, energy ${Math.floor(P.energy)}, lives ${G.lives}, kills ${G.kills})`);
  const N = mine.segs.length, dist = new Int16Array(N), next = new Int16Array(N), side = new Int8Array(N), t = new V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), err = new V();
  const room = (r, i, j, k) => ({ get seg() { return mine.rooms[r].cell(i, j, k).id; }, get pos() { return new V(...mine.rooms[r].cell(i, j, k).center); } });
  const item = type => { const o = g.items.find(x => x.type === type); return o && { seg: o.seg, pos: o.pos, done: () => !g.items.includes(o) }; };
  const plan = [['scatter', () => item('scatter')], ['shield in shaft', () => ({ ...room('shaft', 0, 0, 1), ...item('shield') })], ['red key', () => item('redkey')], ['recharge', () => { const r = room('energy', 1, 0, 1); return { seg: r.seg, pos: r.pos, done: () => P.energy >= 99 }; }], ['reactor', () => ({ seg: g.reactor.seg, pos: g.reactor.pos, done: () => g.reactor.dead, stand: 34 })], ['exit', () => ({ ...{ seg: mine.rooms.exit.segs[2], pos: new V(...mine.segs[mine.rooms.exit.segs[2]].center) }, done: () => !!G.escape })]];
  let step = 0, goal = plan[0][1](), last = '', stuck = 0, lp = P.pos.clone(), lives = 3; const pass = d => d.kind === 'normal' || d.open > 0.7 || (d.kind === 'red' && P.redkey) || (d.kind === 'exit' && G.meltdown > 0);
  for (let n = 0; G.time < max; n++) {
    if (G.state !== 'play') { note('END ' + G.state + ' won=' + G.won); break; }
    if (G.lives < lives) { lives = G.lives; note('DIED in ' + mine.segs[P.seg].room); }
    if (G.escape || P.dead) { g.keys.clear(); g.step(1 / 60); continue; }
    if (goal.done()) { note('done: ' + plan[step][0]); step++; if (step >= plan.length) { note('plan done'); break; } goal = plan[step][1](); }
    const r = mine.segs[P.seg].room; if (r !== last && !mine.rooms[r].tunnel) { last = r; note('enter ' + r); }
    mine.flood(goal.seg, pass, dist, next, side);
    if (P.seg === goal.seg || (goal.stand && r === 'reactor')) t.copy(goal.pos); else if (dist[P.seg] < 0) { note('NO PATH'); break; } else {
      const vs = mine.segs[P.seg], c = mine.verts, s = side[P.seg], ids = [[0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6], [0, 1, 3, 2], [4, 6, 7, 5]][s]; t.set(0, 0, 0); for (const i of ids) { const v = c[vs.v[i]]; t.x += v[0] / 4; t.y += v[1] / 4; t.z += v[2] / 4; } if (t.distanceTo(P.pos) < 4) t.set(...mine.segs[next[P.seg]].center);
    }
    // nearest visible robot gets shot at while flying
    let foe = null, bd = 95; for (const f of g.foes) { const d = f.pos.distanceTo(P.pos); if (d < bd && !mine.trace(P.seg, P.pos, f.pos).hit) { bd = d; foe = f; } } if (!foe && goal.stand && r === 'reactor') foe = g.reactor;
    if (n % 20 === 0) err.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(aimError * 2);
    const look = new V().copy(foe ? foe.pos : t).sub(P.pos).normalize(); if (foe) look.add(err).normalize(); m.lookAt(P.pos, look.clone().add(P.pos), new V(0, 1, 0)); q.setFromRotationMatrix(m); P.q.rotateTowards(q, 3.2 / 60);
    const facing = new V(0, 0, -1).applyQuaternion(P.q).dot(look); g.keys.clear(); if (foe && facing > 0.985 && Math.random() < fireRate) g.keys.add('Fire');
    const mv = t.clone().sub(P.pos); if (goal.stand && r === 'reactor') { const d = mv.length(); mv.multiplyScalar(d > goal.stand + 4 ? 1 : d < goal.stand - 4 ? -1 : 0).add(new V(Math.sin(G.time * 1.3), Math.cos(G.time * 0.9), Math.cos(G.time * 1.1)).multiplyScalar(d * 0.8)); } else if (foe && foe !== g.reactor && !G.meltdown && bd > 16) { mv.multiplyScalar(0.12).add(new V(Math.sin(G.time * 1.9), Math.cos(G.time * 1.3), Math.cos(G.time * 1.6)).multiplyScalar(mv.length() * 2)); }
    mv.normalize().applyQuaternion(P.q.clone().invert()); if (mv.x > 0.25) g.keys.add('KeyD'); if (mv.x < -0.25) g.keys.add('KeyA'); if (mv.y > 0.25) g.keys.add('Space'); if (mv.y < -0.25) g.keys.add('KeyC'); if (mv.z > 0.25) g.keys.add('KeyS'); if (mv.z < -0.25) g.keys.add('KeyW');
    g.step(1 / 60); if (n % 600 === 599) { if (lp.distanceTo(P.pos) < 1.5 && !foe) { if (++stuck > 1) { note(`STUCK seg ${P.seg} ${r} -> ${plan[step][0]}`); break; } } else stuck = 0; lp.copy(P.pos); }
  }
  g.keys.clear(); return log;
}

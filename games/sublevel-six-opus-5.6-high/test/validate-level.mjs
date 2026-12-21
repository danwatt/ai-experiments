// node test/validate-level.mjs  -- checks every level's geometry and its key/door order
import { readFileSync } from 'node:fs';
const load = async f => import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../js/' + f, import.meta.url), 'utf8')));
const { LEVELS } = await load('level.js'), { Mine } = await load('mine.js');
let bad = 0;
for (const L of LEVELS) {
  const m = new Mine(L), fail = s => { bad++; console.log(`FAIL ${L.name}: ${s}`); };
  const inside = (s, p, e = 0.05) => s.tris.every(t => p[0] * t.nx + p[1] * t.ny + p[2] * t.nz - t.d > e);
  const tag = s => { const r = m.rooms[s.room]; return `${s.id}:${r.tunnel ? r.def.a[0] + '>' + r.def.b[0] : s.room}[${r.segs.indexOf(s.id)}]`; };
  for (const s of m.segs) if (!inside(s, s.center, 1)) fail('not star-shaped ' + tag(s));
  for (const s of m.segs) {
    const mixTo = k => s.v.map(i => m.verts[i].map((c, a) => c * k + s.center[a] * (1 - k))), pts = [s.center, ...mixTo(0.8), ...mixTo(0.5)];
    for (const o of m.segs) if (o !== s && !s.n.includes(o.id) && pts.some(p => inside(o, p))) fail(`overlap ${tag(s)} / ${tag(o)}`);
  }
  for (const s of m.segs) for (const n of s.n) if (n >= 0 && !m.segs[n].n.includes(s.id)) fail('one-way link ' + tag(s));
  const cell = c => m.rooms[c[0]]?.cell(...c.slice(1, 4)), start = cell(L.start.cell).id;
  for (const [t, ...c] of [...L.enemies, ...L.ambush]) if (!cell(c)) fail(`enemy in rock ${t} ${c}`);
  for (const it of L.items) if (!cell(it.cell)) fail(`item in rock ${it.type} ${it.cell}`);
  if (L.core && !cell(L.core)) fail('core in rock'); if (L.boss && !cell(L.boss.slice(1))) fail('boss in rock');
  // walk the key chain: each key must be reachable with the ones before it, and not sooner
  const have = new Set(['normal']), reach = c => m.navDist[cell(c).id] >= 0, goal = L.core || L.boss.slice(1);
  for (const key of [...L.keys, null]) {
    m.flood(start, d => have.has(d.kind));
    for (const k of L.keys) if (!have.has(k)) { const got = reach(L.items.find(i => i.type === k + 'key').cell); if (got !== (k === key)) fail(`${k} key reachable=${got} while holding ${[...have]}`); }
    if (reach(goal) !== (key === null)) fail(`goal reachable=${reach(goal)} while holding ${[...have]}`);
    if (key) have.add(key);
  }
  for (const r of Object.values(m.rooms)) if (!r.tunnel && m.navDist[r.segs[0]] < 0 && !r.secret && r.id !== 'exit') fail('never reachable ' + r.id);
  m.flood(cell(goal).id, d => d.kind !== 'secret'); const exitSteps = m.navDist[m.rooms.exit.segs[0]];
  m.flood(start, () => true); if ([...m.navDist].some(d => d < 0)) fail('unreachable cubes');
  let leaks = 0, lost = 0;                                   // long random rays, then bouncing spheres
  for (let i = 0; i < 20000; i++) {
    const s = m.segs[i % m.segs.length], a = { x: s.center[0], y: s.center[1], z: s.center[2] }, d = [0, 0, 0].map(() => Math.random() - 0.5), l = Math.hypot(...d);
    if (!m.trace(s.id, a, { x: a.x + d[0] / l * 900, y: a.y + d[1] / l * 900, z: a.z + d[2] / l * 900 }, true).hit) leaks++;
  }
  if (leaks) fail(`ray leaks ${leaks}`);
  for (let i = 0; i < 400; i++) {
    let seg = i % m.segs.length; const c = m.segs[seg].center, p = { x: c[0], y: c[1], z: c[2] }, v = { x: (Math.random() - .5) * 120, y: (Math.random() - .5) * 120, z: (Math.random() - .5) * 120 };
    for (let k = 0; k < 600; k++) { const o = { ...p }; p.x += v.x / 60; p.y += v.y / 60; p.z += v.z / 60; m.resolve(p, v, seg, 2.5, 1); const t = m.trace(seg, o, p); if (t.hit) { lost++; Object.assign(p, o); v.x *= -1; v.y *= -1; v.z *= -1; } else seg = t.seg; }
  }
  console.log(`${L.name}: ${m.segs.length} cubes, ${Object.values(m.rooms).filter(r => !r.tunnel).length} rooms, ${m.doors.length} doors, ${L.enemies.length} robots of ${new Set(L.enemies.map(e => e[0])).size} types, keys ${L.keys.join(' > ')}, goal to exit ${exitSteps} cubes, fallback steps ${lost}/240000`);
}
console.log(bad ? bad + ' problems' : 'levels ok'); process.exit(bad ? 1 : 0);

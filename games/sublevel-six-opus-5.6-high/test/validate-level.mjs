// node test/validate-level.mjs  -- checks the level geometry and the key/door logic
import { readFileSync } from 'node:fs';
const load = async f => import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../js/' + f, import.meta.url), 'utf8')));
const { LEVEL } = await load('level.js'), { Mine } = await load('mine.js');
const m = new Mine(LEVEL); let bad = 0;
const fail = s => { bad++; console.log('FAIL', s); };
const inside = (s, p, e = 0.05) => s.tris.every(t => p[0] * t.nx + p[1] * t.ny + p[2] * t.nz - t.d > e);
const tag = s => `${s.id}:${s.room}[${m.rooms[s.room].segs.indexOf(s.id)}]`;
for (const s of m.segs) if (!inside(s, s.center, 1)) fail('not star-shaped ' + tag(s));
for (const s of m.segs) {
  const pts = [s.center, ...s.v.map(i => m.verts[i].map((c, a) => c * 0.8 + s.center[a] * 0.2)), ...s.v.map(i => m.verts[i].map((c, a) => c * 0.5 + s.center[a] * 0.5))];
  for (const o of m.segs) if (o !== s && !s.n.includes(o.id)) if (pts.some(p => inside(o, p))) fail(`overlap ${tag(s)} / ${tag(o)}`);
}
for (const s of m.segs) s.n.forEach((n, side) => { if (n >= 0 && !m.segs[n].n.includes(s.id)) fail('one-way link ' + tag(s)); });
const at = r => m.rooms[r].segs[0], start = m.rooms.bay.cell(1, 0, 2).id;
m.flood(start, d => d.kind === 'normal');
for (const r in m.rooms) { const got = m.navDist[at(r)] >= 0, want = !['reactor', 'cache', 'exit'].includes(r) && !m.rooms[r].tunnel; if (!m.rooms[r].tunnel && got !== want) fail(`reach ${r}: ${got}`); }
m.flood(start, () => true); if ([...m.navDist].some(d => d < 0)) fail('unreachable cubes');
for (const [t, r, i, j, k] of [...LEVEL.enemies, ...LEVEL.ambush]) if (!m.rooms[r].cell(i, j, k)) fail(`enemy in rock ${t} ${r} ${i},${j},${k}`);
for (const it of LEVEL.items) if (!m.rooms[it.cell[0]].cell(...it.cell.slice(1))) fail('item in rock ' + it.type);
// fuzz: random long rays from cube centres must end inside the mine
let leaks = 0;
for (let i = 0; i < 20000; i++) {
  const s = m.segs[i % m.segs.length], a = { x: s.center[0], y: s.center[1], z: s.center[2] }, d = [0, 0, 0].map(() => Math.random() - 0.5), l = Math.hypot(...d);
  const r = m.trace(s.id, a, { x: a.x + d[0] / l * 600, y: a.y + d[1] / l * 600, z: a.z + d[2] / l * 600 }, true); if (!r.hit) leaks++;
}
if (leaks) fail(`ray leaks ${leaks}`);
// fuzz: bouncing spheres must stay in
let lost = 0;
for (let i = 0; i < 400; i++) {
  let seg = i % m.segs.length; const c = m.segs[seg].center, p = { x: c[0], y: c[1], z: c[2] }, v = { x: (Math.random() - .5) * 120, y: (Math.random() - .5) * 120, z: (Math.random() - .5) * 120 };
  for (let k = 0; k < 600; k++) {
    const o = { ...p }; p.x += v.x / 60; p.y += v.y / 60; p.z += v.z / 60; m.resolve(p, v, seg, 2.5, 1);
    const t = m.trace(seg, o, p); if (t.hit) { lost++; Object.assign(p, o); v.x *= -1; v.y *= -1; v.z *= -1; } else seg = t.seg;
  }
}
console.log(`${m.segs.length} cubes, ${Object.values(m.rooms).filter(r => !r.tunnel).length} rooms, ${m.doors.length} doors, ${m.lights.length} lights, sphere fallback steps ${lost}/240000`);
console.log(bad ? bad + ' problems' : 'level ok'); process.exit(bad ? 1 : 0);

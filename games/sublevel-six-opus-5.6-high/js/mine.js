// Segment engine: builds the mine out of deformed cubes joined at shared faces,
// and answers every spatial question (raycast, collision, visibility, paths) by
// walking from cube to cube through open faces.

// Corner n of a cube has bits x=1, y=2, z=4. Quads wind so the normal points inward.
export const SIDE_V = [[0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6], [0, 1, 3, 2], [4, 6, 7, 5]];

export const LAMP = {
  white: [1.0, 0.95, 0.86], amber: [1.0, 0.68, 0.32], yellow: [1.0, 0.86, 0.3], teal: [0.35, 0.9, 0.95],
  red: [1.0, 0.27, 0.16], green: [0.4, 1.0, 0.45], violet: [0.62, 0.5, 1.0], lava: [1.0, 0.38, 0.08], crystal: [0.45, 0.55, 1.0], blue: [0.3, 0.5, 1.0], acid: [0.45, 1.0, 0.16],
};

export const HAZARD = new Set(['lava', 'acid']);

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => mul(a, 1 / (len(a) || 1));
const avg = ps => mul(ps.reduce(add, [0, 0, 0]), 1 / ps.length);

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHAPES = {
  box: () => p => p,
  octa: amt => (p, f) => {
    const corner = Math.abs(f[0]) === 1 && Math.abs(f[2]) === 1;
    return corner ? [p[0] * (1 - amt * 0.6), p[1], p[2] * (1 - amt * 0.6)] : p;
  },
  dome: drop => (p, f) => f[1] === 1 ? [p[0] * 0.82, p[1] - drop * Math.max(f[0] ** 2, f[2] ** 4 * 0.6), p[2]] : p,
  octadome: (amt, drop) => (p, f) => {
    const q = SHAPES.octa(amt)(p, f);
    return f[1] === 1 ? [q[0], q[1] - drop * (Math.max(Math.abs(f[0]), Math.abs(f[2])) ** 2), q[2]] : q;
  },
  cave: amp => (p, f, rnd) => p.map(v => v + (rnd() - 0.5) * 2 * amp),
  cavern: (amp, drop) => (p, f, rnd) => {
    const q = SHAPES.octadome(0.35, drop)(p, f);
    const floor = f[1] === -1;
    return q.map((v, a) => v + (rnd() - 0.5) * 2 * (a === 1 && floor ? amp * 0.35 : amp));
  },
  sphere: amt => (p, f) => {
    const m = Math.max(Math.abs(f[0]), Math.abs(f[1]), Math.abs(f[2])), l = Math.hypot(...f) || 1;
    const k = 1 - amt + (amt * m * 1.12) / l;
    return mul(p, k);
  },
};

export class Mine {
  constructor(def) {
    this.def = def;
    this.verts = []; this.segs = []; this.doors = []; this.lights = []; this.rooms = {};
    this.rnd = rng(def.seed);
    for (const id in def.rooms) this.addRoom(id, def.rooms[id]);
    for (const t of def.tunnels) this.addTunnel(t);
    this.finish();
  }

  newSeg(v, room, tex) {
    const s = { id: this.segs.length, v, n: [-1, -1, -1, -1, -1, -1], door: [null, null, null, null, null, null], tex, room, tris: [], seen: false, visited: false, special: null, lamp: [null, null, null, null, null, null] };
    this.segs.push(s);
    return s;
  }

  addRoom(id, r) {
    const [nx, ny, nz] = r.n, [cx, cy, cz] = r.cell, cells = {}, vid = {};
    const solid = new Set((r.solid || []).map(c => c.join()));
    const shape = SHAPES[r.shape[0]](...r.shape.slice(1));
    const V = (i, j, k) => {
      const key = i + ',' + j + ',' + k;
      if (vid[key] === undefined) {
        const f = [2 * i / nx - 1, 2 * j / ny - 1, 2 * k / nz - 1];
        const p = shape([f[0] * nx * cx / 2, f[1] * ny * cy / 2, f[2] * nz * cz / 2], f, this.rnd);
        vid[key] = this.verts.push(add(p, r.pos)) - 1;
      }
      return vid[key];
    };
    const room = this.rooms[id] = { id, name: r.name, def: r, segs: [], secret: !!r.secret, tunnel: false };
    room.cell = (i, j, k) => cells[i + ',' + j + ',' + k];
    for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      if (solid.has([i, j, k].join())) continue;
      const v = [];
      for (let b = 0; b < 8; b++) v.push(V(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2)));
      const wall = Array.isArray(r.tex.wall) ? r.tex.wall[j] : r.tex.wall;
      const s = this.newSeg(v, id, [wall, wall, r.tex.floor, r.tex.ceil, wall, wall]);
      if (r.special) for (const sp in r.special) if (r.special[sp](i, j, k)) s.special = sp;
      cells[i + ',' + j + ',' + k] = s;
      room.segs.push(s.id);
    }
    const D = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]];
    for (const key in cells) {
      const [i, j, k] = key.split(',').map(Number);
      D.forEach((d, side) => { const o = room.cell(i + d[0], j + d[1], k + d[2]); if (o) cells[key].n[side] = o.id; });
    }
    for (const [i, j, k, side] of r.lamps || []) { const s = room.cell(i, j, k); s.lamp[side] = r.lamp; s.tex[side] = 'lamp_' + r.lamp; }
    for (const [i, j, k, side, tex] of r.paint || []) room.cell(i, j, k).tex[side] = tex;
  }

  face(ref) {
    const [room, i, j, k, side] = ref, seg = this.rooms[room].cell(i, j, k);
    const ids = SIDE_V[side].map(n => seg.v[n]), q = ids.map(n => this.verts[n]);
    return { seg, side, ids, c: avg(q), n: norm(cross(sub(q[2], q[0]), sub(q[3], q[1]))) };
  }

  addTunnel(t) {
    const A = this.face(t.a), B = this.face(t.b), rnd = this.rnd, n = t.n;
    const d0 = mul(A.n, -1), d1 = B.n, dist = len(sub(B.c, A.c)), k = dist * (t.k || 0.4);
    const P = [A.c, add(A.c, mul(d0, k)), sub(B.c, mul(d1, k)), B.c];
    const bez = s => { const m = 1 - s; return add(add(mul(P[0], m * m * m), mul(P[1], 3 * m * m * s)), add(mul(P[2], 3 * m * s * s), mul(P[3], s * s * s))); };
    const tan = s => { const m = 1 - s; return norm(add(add(mul(sub(P[1], P[0]), m * m), mul(sub(P[2], P[1]), 2 * m * s)), mul(sub(P[3], P[2]), s * s))); };
    const ortho = (u, d) => norm(sub(u, mul(d, dot(u, d))));
    // rotation-minimising frame along the curve
    let u = ortho(Math.abs(d0[1]) < 0.8 ? [0, 1, 0] : [0, 0, 1], d0);
    const frames = [{ u, d: d0 }];
    for (let s = 1; s <= n; s++) {
      let d;
      for (let q = 1; q <= 12; q++) { d = tan((s - 1 + q / 12) / n); u = ortho(u, d); }
      frames.push({ u, d });
    }
    const corners = (x, y) => [mul(add(x, y), -1), sub(x, y), add(x, y), sub(y, x)];
    const match = (ids, c, x, y) => {
      const cs = corners(x, y); let best = -1e9, bs = 0;
      for (let s = 0; s < 4; s++) { let sum = 0; for (let i = 0; i < 4; i++) sum += dot(norm(sub(this.verts[ids[(i + s) % 4]], c)), cs[i]); if (sum > best) { best = sum; bs = s; } }
      return [0, 1, 2, 3].map(i => ids[(i + bs) % 4]);
    };
    const f0 = frames[0], fe = frames[n];
    const ringA = match([...A.ids].reverse(), A.c, cross(f0.u, f0.d), f0.u);
    const xe = cross(fe.u, fe.d), ringB = match(B.ids, B.c, xe, fe.u);
    const b = ringB.map(i => this.verts[i]), xb = norm(add(sub(b[1], b[0]), sub(b[2], b[3])));
    const twist = Math.atan2(dot(xb, fe.u), dot(xb, xe));
    const rings = [ringA];
    const doorAt = t.door ? t.door[0] : -1;
    for (let s = 1; s < n; s++) {
      const { u: fu, d } = frames[s], fx = cross(fu, d), a = twist * s / n, c = bez(s / n);
      const x = add(mul(fx, Math.cos(a)), mul(fu, Math.sin(a))), y = add(mul(fx, -Math.sin(a)), mul(fu, Math.cos(a)));
      const isDoor = s === doorAt, jit = isDoor ? 0 : (t.jitter || 0), sc = isDoor ? 0.92 : 1;
      rings.push(corners(mul(x, t.w / 2 * sc), mul(y, t.h / 2 * sc)).map(o => this.verts.push(add(add(c, o), [(rnd() - 0.5) * 2 * jit, (rnd() - 0.5) * 2 * jit, (rnd() - 0.5) * 2 * jit])) - 1));
    }
    rings.push(ringB);
    const id = t.id ? 't_' + t.id : 't' + this.segs.length;
    const room = this.rooms[id] = { id, name: '', def: t, segs: [], tunnel: true, theme: t.b[0] };
    let prev = null;
    for (let s = 0; s < n; s++) {
      const p = rings[s], q = rings[s + 1];
      const isFrame = doorAt > 0 && (s === doorAt || s === doorAt - 1), wall = isFrame ? 'frame' : t.tex;
      const seg = this.newSeg([p[0], p[1], p[3], p[2], q[0], q[1], q[3], q[2]], id, [wall, wall, isFrame ? 'frame' : (['rock', 'basalt', 'ice'].includes(t.tex) ? t.tex : 'plate'), wall, wall, wall]);
      room.segs.push(seg.id);
      if (prev) { prev.n[5] = seg.id; seg.n[4] = prev.id; } else { seg.n[4] = A.seg.id; A.seg.n[A.side] = seg.id; }
      if (s === n - 1) { seg.n[5] = B.seg.id; B.seg.n[B.side] = seg.id; }
      if (t.lamp && (isFrame ? s === doorAt : s % 2 === 1) || (n <= 3 && s === 1)) { seg.lamp[3] = t.lamp; seg.tex[3] = 'lamp_' + t.lamp; }
      if (s === doorAt) {
        const a = prev ? { seg: prev.id, side: 5 } : { seg: A.seg.id, side: A.side };
        const door = { id: this.doors.length, kind: t.door[1], a, b: { seg: seg.id, side: 4 }, ring: p, open: 0, target: 0, timer: 0, used: false, tex: t.door[1] === 'secret' ? A.seg.tex[A.side] : 'door_' + t.door[1] };
        this.doors.push(door);
        this.segs[a.seg].door[a.side] = door; seg.door[4] = door;
      }
      prev = seg;
    }
  }

  finish() {
    for (const s of this.segs) {
      s.center = avg(s.v.map(i => this.verts[i]));
      for (let side = 0; side < 6; side++) {
        const ids = SIDE_V[side].map(n => s.v[n]), min = ids.indexOf(Math.min(...ids));
        const diag02 = min % 2 === 0;                    // same split from both sides of a shared face
        for (const tri of diag02 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) {
          const [a, b, c] = tri.map(i => this.verts[ids[i]]);
          const nn = norm(cross(sub(b, a), sub(c, a)));
          s.tris.push({ side, a, b, c, nx: nn[0], ny: nn[1], nz: nn[2], d: dot(nn, a) });
        }
        if (s.n[side] < 0) {
          const q = ids.map(i => this.verts[i]), fc = avg(q), fn = norm(cross(sub(q[2], q[0]), sub(q[3], q[1])));
          const tunnel = this.rooms[s.room].tunnel;
          if (s.lamp[side]) this.lights.push({ seg: s.id, p: add(fc, mul(fn, 1.6)), color: LAMP[s.lamp[side]], i: tunnel ? 0.62 : 1.05, r: tunnel ? 34 : 66 });
          else if (HAZARD.has(s.tex[side])) this.lights.push({ seg: s.id, p: add(fc, mul(fn, 2)), color: LAMP[s.tex[side]], i: s.tex[side] === 'lava' ? 0.85 : 0.6, r: 58 });
          else if (s.tex[side] === 'energy') this.lights.push({ seg: s.id, p: add(fc, mul(fn, 2)), color: LAMP.yellow, i: 0.28, r: 34 });
        }
      }
    }
    for (const d of this.doors) {
      const q = d.ring.map(i => this.verts[i]);
      d.c = avg(q); d.n = norm(cross(sub(q[2], q[0]), sub(q[3], q[1])));
      d.r = Math.max(...q.map(p => len(sub(p, d.c))));
    }
    const N = this.segs.length;
    this.stamp = new Int32Array(N); this.tick = 0;
    this.navDist = new Int16Array(N).fill(-1); this.navNext = new Int16Array(N).fill(-1); this.navSide = new Int8Array(N);
    this.rect = new Float32Array(N * 4);
    this.queue = new Int32Array(8192);
  }

  // Walk a straight line from a (inside cube seg) to b. Stops at walls and shut doors.
  trace(seg, a, b, ignoreDoors = false) {
    const out = this._tr || (this._tr = { hit: false, t: 1, seg: 0, tri: null, side: -1, door: null, x: 0, y: 0, z: 0 });
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    let t0 = 0;
    for (let it = 0; it < 96; it++) {
      const s = this.segs[seg];
      let best = 1.0000001, bt = null;
      for (const tr of s.tris) {
        const dn = dx * tr.nx + dy * tr.ny + dz * tr.nz;
        if (dn >= -1e-12) continue;
        const t = (tr.d - (a.x * tr.nx + a.y * tr.ny + a.z * tr.nz)) / dn;
        if (t < t0 - 1e-5 || t >= best) continue;
        if (!inTri(tr, a.x + dx * t, a.y + dy * t, a.z + dz * t)) continue;
        best = t; bt = tr;
      }
      if (!bt) { out.hit = false; out.t = 1; out.seg = seg; out.tri = null; out.door = null; out.x = b.x; out.y = b.y; out.z = b.z; return out; }
      const nb = s.n[bt.side], door = s.door[bt.side];
      if (nb < 0 || (door && door.open < 0.7 && !ignoreDoors)) {
        out.hit = true; out.t = best; out.seg = seg; out.tri = bt; out.side = bt.side; out.door = nb < 0 ? null : door;
        out.x = a.x + dx * best; out.y = a.y + dy * best; out.z = a.z + dz * best;
        return out;
      }
      seg = nb; t0 = best;
    }
    out.hit = true; out.t = t0; out.seg = seg; out.tri = this.segs[seg].tris[0]; out.side = 0; out.door = null; out.x = a.x; out.y = a.y; out.z = a.z;
    return out;
  }

  // Push a sphere out of nearby walls. Mutates p and v, calls onHit(tri, seg, door, speed).
  resolve(p, v, seg, r, bounce, onHit) {
    const q = this.queue;
    for (let it = 0; it < 6; it++) {
      const tick = ++this.tick; let h = 0, n = 0, pen = 1e-4, px = 0, py = 0, pz = 0, ht = null, hs = null;
      q[n++] = seg; this.stamp[seg] = tick;
      while (h < n) {
        const s = this.segs[q[h++]];
        for (const tr of s.tris) {
          const sd = p.x * tr.nx + p.y * tr.ny + p.z * tr.nz - tr.d;
          if (sd > r || sd < -r) continue;
          const nb = s.n[tr.side], door = s.door[tr.side], solid = nb < 0 || (door && door.open < 0.7);
          if (solid && sd < -0.02) continue;
          if (!solid && this.stamp[nb] === tick) continue;
          closest(tr, p);
          const ex = p.x - C.x, ey = p.y - C.y, ez = p.z - C.z, d2 = ex * ex + ey * ey + ez * ez;
          if (d2 >= r * r) continue;
          if (!solid) { this.stamp[nb] = tick; q[n++] = nb; continue; }
          const d = Math.sqrt(d2);
          if (r - d > pen) {
            pen = r - d; ht = tr; hs = s;
            if (d > 1e-4) { px = ex / d; py = ey / d; pz = ez / d; } else { px = tr.nx; py = tr.ny; pz = tr.nz; }
          }
        }
      }
      if (!ht) return;
      p.x += px * pen; p.y += py * pen; p.z += pz * pen;
      const vn = v.x * px + v.y * py + v.z * pz;
      if (vn < 0) { const j = -(1 + bounce) * vn; v.x += px * j; v.y += py * j; v.z += pz * j; }
      if (onHit) onHit(ht, hs, hs.n[ht.side] >= 0 ? hs.door[ht.side] : null, -vn);
    }
  }

  // Portal traversal: every cube reachable from the camera through on-screen open faces.
  visible(seg, e, out) {
    const tick = ++this.tick, q = this.queue, R = this.rect;
    let h = 0, n = 0; out.length = 0;
    q[n++] = seg; this.stamp[seg] = tick; out.push(seg);
    R[seg * 4] = R[seg * 4 + 1] = -1; R[seg * 4 + 2] = R[seg * 4 + 3] = 1;
    while (h < n && n < 8000) {
      const id = q[h++], s = this.segs[id], o = id * 4;
      for (let side = 0; side < 6; side++) {
        const nb = s.n[side]; if (nb < 0) continue;
        const door = s.door[side]; if (door && door.open <= 0.02) continue;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, any = false;
        const sv = SIDE_V[side];
        for (let i = 0; i < 4; i++) {
          const p = this.verts[s.v[sv[i]]], g = this.verts[s.v[sv[(i + 1) & 3]]];
          const w = e[3] * p[0] + e[7] * p[1] + e[11] * p[2] + e[15], w2 = e[3] * g[0] + e[7] * g[1] + e[11] * g[2] + e[15];
          const x = e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], y = e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13];
          if (w >= 0.05) { any = true; const X = x / w, Y = y / w; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
          if ((w >= 0.05) !== (w2 >= 0.05)) {
            const k = (0.05 - w) / (w2 - w), xx = x + (e[0] * g[0] + e[4] * g[1] + e[8] * g[2] + e[12] - x) * k, yy = y + (e[1] * g[0] + e[5] * g[1] + e[9] * g[2] + e[13] - y) * k;
            any = true; const X = xx / 0.05, Y = yy / 0.05; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
          }
        }
        if (!any) continue;
        x0 = Math.max(x0, R[o]); y0 = Math.max(y0, R[o + 1]); x1 = Math.min(x1, R[o + 2]); y1 = Math.min(y1, R[o + 3]);
        if (x1 - x0 < 0.002 || y1 - y0 < 0.002) continue;
        const m = nb * 4;
        if (this.stamp[nb] !== tick) {
          this.stamp[nb] = tick; R[m] = x0; R[m + 1] = y0; R[m + 2] = x1; R[m + 3] = y1; q[n++] = nb; out.push(nb);
        } else if (x0 < R[m] - 1e-3 || y0 < R[m + 1] - 1e-3 || x1 > R[m + 2] + 1e-3 || y1 > R[m + 3] + 1e-3) {
          R[m] = Math.min(R[m], x0); R[m + 1] = Math.min(R[m + 1], y0); R[m + 2] = Math.max(R[m + 2], x1); R[m + 3] = Math.max(R[m + 3], y1); q[n++] = nb;
        }
      }
    }
    return out;
  }

  // Breadth-first distance to `from` for every cube; navNext points one step closer.
  flood(from, pass, dist = this.navDist, next = this.navNext, sides = this.navSide) {
    dist.fill(-1); next.fill(-1);
    const q = this.queue; let h = 0, n = 0; q[n++] = from; dist[from] = 0;
    while (h < n) {
      const id = q[h++], s = this.segs[id];
      for (let side = 0; side < 6; side++) {
        const nb = s.n[side]; if (nb < 0 || dist[nb] >= 0) continue;
        if (s.door[side] && !pass(s.door[side])) continue;
        dist[nb] = dist[id] + 1; next[nb] = id; sides[nb] = this.segs[nb].n.indexOf(id); q[n++] = nb;
      }
    }
  }
}

function inTri(t, x, y, z) {
  const e = -1e-3;
  return edge(t.a, t.b, t, x, y, z) > e && edge(t.b, t.c, t, x, y, z) > e && edge(t.c, t.a, t, x, y, z) > e;
}
function edge(a, b, t, x, y, z) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = x - a[0], wy = y - a[1], wz = z - a[2];
  return (uy * wz - uz * wy) * t.nx + (uz * wx - ux * wz) * t.ny + (ux * wy - uy * wx) * t.nz;
}

const C = { x: 0, y: 0, z: 0 };
function closest(t, p) {           // Ericson, closest point on triangle
  const { a, b, c } = t;
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2], acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
  const apx = p.x - a[0], apy = p.y - a[1], apz = p.z - a[2];
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return set(a[0], a[1], a[2]);
  const bpx = p.x - b[0], bpy = p.y - b[1], bpz = p.z - b[2];
  const d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return set(b[0], b[1], b[2]);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return set(a[0] + abx * v, a[1] + aby * v, a[2] + abz * v); }
  const cpx = p.x - c[0], cpy = p.y - c[1], cpz = p.z - c[2];
  const d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return set(c[0], c[1], c[2]);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return set(a[0] + acx * w, a[1] + acy * w, a[2] + acz * w); }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return set(b[0] + (c[0] - b[0]) * w, b[1] + (c[1] - b[1]) * w, b[2] + (c[2] - b[2]) * w); }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
  return set(a[0] + abx * v + acx * w, a[1] + aby * v + acy * w, a[2] + abz * v + acz * w);
}
function set(x, y, z) { C.x = x; C.y = y; C.z = z; }

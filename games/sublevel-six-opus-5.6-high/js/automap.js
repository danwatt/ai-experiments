// Automap: rebuilt from the cubes flagged seen/visited every time it opens.
import * as THREE from 'three';
import { SIDE_V } from './mine.js';

const THEME = { bay: 0xb9c4cc, hub: 0xe0a04c, stores: 0xc07a48, energy: 0xffd84a, exit: 0x59e06a, shaft: 0x4fc3cc, lava: 0xff5a26, cavern: 0x8793ff, cache: 0xd9d9d9, armory: 0xa9b27a, gallery: 0xd98d5a, hangar: 0xa4b4c4, control: 0xe06a5a, reactor: 0x5fe8ff };
const DOOR = { normal: 0x9fd0ff, red: 0xff3320, exit: 0x46ff5c, secret: 0xffffff };

export class Automap {
  constructor(mine, el) {
    this.mine = mine; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x05070a); this.cam = new THREE.PerspectiveCamera(50, 1, 1, 4000);
    this.root = new THREE.Group(); this.scene.add(this.root); this.yaw = 0.7; this.pitch = 0.6; this.dist = 190; this.target = new THREE.Vector3();
    const sh = new THREE.Shape(); sh.moveTo(0, 7); sh.lineTo(4.6, -5); sh.lineTo(0, -2.4); sh.lineTo(-4.6, -5);
    this.ship = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false }).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true })); this.ship.renderOrder = 10; this.scene.add(this.ship);
    this.keys = new Set(); this.el = el; const pts = new Map(); let pinch = 0;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
    el.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.zoom(pinch / d); pinch = d; this.pan(dx / 2, dy / 2); }
      else if (e.buttons & 2 || e.shiftKey) this.pan(dx, dy); else { this.yaw -= dx * 0.006; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + dy * 0.006)); }
    });
    const up = e => { pts.delete(e.pointerId); pinch = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault());
  }
  zoom(k) { this.dist = Math.max(40, Math.min(900, this.dist * k)); }
  pan(dx, dy) { const k = this.dist * 0.0011, r = new THREE.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 1); this.target.addScaledVector(r, -dx * k).addScaledVector(u, dy * k); }

  // What the map is allowed to show. Kept separate so it can be tested.
  shown() { return this.mine.segs.filter(s => s.seen || s.visited); }

  open(player, markers) {
    this.root.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); this.root.clear();
    const { mine } = this, segs = this.shown(), P = [], C = [], LP = [], LC = [], edges = new Map(), c = new THREE.Color(), dim = new THREE.Color(0x3c4a58), L = new THREE.Vector3(0.35, 0.85, 0.4).normalize();
    for (const s of segs) {
      const room = mine.rooms[s.room]; c.set(THEME[room.tunnel ? room.theme : s.room] || 0x999999); if (room.tunnel) c.multiplyScalar(0.75); if (!s.visited) c.lerp(dim, 0.72);
      for (const t of s.tris) { if (s.n[t.side] >= 0) continue; const k = 0.35 + 0.65 * Math.abs(t.nx * L.x + t.ny * L.y + t.nz * L.z), lava = s.tex[t.side] === 'lava' ? 1.6 : 1; for (const v of [t.a, t.b, t.c]) { P.push(...v); C.push(c.r * k * lava, c.g * k * lava, c.b * k * lava); } }
      for (let side = 0; side < 6; side++) {
        if (s.n[side] >= 0) continue; const t = s.tris.find(t => t.side === side), ids = SIDE_V[side].map(n => s.v[n]);
        for (let e = 0; e < 4; e++) { const a = ids[e], b = ids[(e + 1) & 3], key = a < b ? a * 1e5 + b : b * 1e5 + a; let E = edges.get(key); if (!E) edges.set(key, E = { a, b, n: [], c: c.clone(), v: false }); E.n.push([t.nx, t.ny, t.nz]); if (s.visited) { E.v = true; E.c.copy(c); } }
      }
    }
    for (const E of edges.values()) { if (E.n.length === 2 && E.n[0][0] * E.n[1][0] + E.n[0][1] * E.n[1][1] + E.n[0][2] * E.n[1][2] > 0.95) continue; const k = E.v ? 1 : 0.8; LP.push(...mine.verts[E.a], ...mine.verts[E.b]); LC.push(E.c.r * k, E.c.g * k, E.c.b * k, E.c.r * k, E.c.g * k, E.c.b * k); }
    const buf = (p, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; };
    this.root.add(new THREE.Mesh(buf(P, C), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false })));
    this.root.add(new THREE.LineSegments(buf(LP, LC), new THREE.LineBasicMaterial({ vertexColors: true })));
    const known = new Set(segs.map(s => s.id));
    for (const d of mine.doors) {
      if (!known.has(d.a.seg) && !known.has(d.b.seg)) continue; if (d.kind === 'secret' && !d.used) continue;
      const q = d.ring.map(i => mine.verts[i]), g = buf([...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]]);
      this.root.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: DOOR[d.kind], side: THREE.DoubleSide, transparent: true, opacity: d.used ? 0.3 : 0.85, depthWrite: false })));
      this.root.add(new THREE.LineLoop(buf(q.flat()), new THREE.LineBasicMaterial({ color: DOOR[d.kind] })));
    }
    for (const r of Object.values(mine.rooms)) if (!r.tunnel && r.segs.some(i => mine.segs[i].visited)) { const b = new THREE.Box3(); for (const i of r.segs) if (known.has(i)) for (const v of mine.segs[i].v) b.expandByPoint(new THREE.Vector3(...mine.verts[v])); const p = b.getCenter(new THREE.Vector3()); p.y = b.max.y + 7; this.root.add(this.label(r.name, p, THEME[r.id])); }
    for (const m of markers) if (known.has(m.seg)) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(m.size || 3), new THREE.MeshBasicMaterial({ color: m.color, depthTest: false, transparent: true })); s.position.copy(m.pos); s.renderOrder = 9; this.root.add(s); if (m.label) this.root.add(this.label(m.label, new THREE.Vector3(m.pos.x, m.pos.y + 7, m.pos.z), m.color)); }
    this.ship.position.copy(player.pos); this.ship.quaternion.copy(player.q); this.home(player);
    const all = mine.segs.filter(s => !mine.rooms[s.room].secret).length; return Math.min(100, Math.round(segs.filter(s => !mine.rooms[s.room].secret).length / all * 100));
  }
  home(p) { this.target.copy(p.pos); const f = new THREE.Vector3(0, 0, 1).applyQuaternion(p.q); this.yaw = Math.atan2(f.x, f.z) + 0.35; this.pitch = 0.62; this.dist = 280; }
  label(text, pos, color) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 64; x.font = '600 40px "DIN Condensed","Avenir Next Condensed","Roboto Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = '#05070a'; x.strokeText(text.toUpperCase(), 256, 34); x.fillStyle = '#' + new THREE.Color(color).getHexString(); x.fillText(text.toUpperCase(), 256, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false })); s.position.copy(pos); s.scale.set(0.3, 0.0375, 1); s.renderOrder = 11; return s;
  }
  update(dt, aspect) {
    const k = this.keys, m = 420 * dt; if (k.has('KeyA') || k.has('ArrowLeft')) this.pan(m, 0); if (k.has('KeyD') || k.has('ArrowRight')) this.pan(-m, 0); if (k.has('KeyW') || k.has('ArrowUp')) this.pan(0, m); if (k.has('KeyS') || k.has('ArrowDown')) this.pan(0, -m);
    const cp = Math.cos(this.pitch); this.cam.position.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp).multiplyScalar(this.dist).add(this.target); this.cam.lookAt(this.target); this.cam.aspect = aspect; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    const s = Math.max(0.7, this.dist / 210); this.ship.scale.setScalar(s * (1 + 0.12 * Math.sin(performance.now() * 0.006)));
  }
}

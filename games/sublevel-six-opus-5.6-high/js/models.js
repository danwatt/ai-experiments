// Robots, reactor and pickups, assembled from primitives into single flat-shaded meshes.
// Everything faces +Z.
import * as THREE from 'three';
import { objectMaterial } from './render.js';

const g = {
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl: (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), cone: (r, h, n = 6) => new THREE.ConeGeometry(r, h, n),
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d), oct: (r, d = 0) => new THREE.OctahedronGeometry(r, d), sph: (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b), tor: (r, t, a = 6, b = 16) => new THREE.TorusGeometry(r, t, a, b),
};
const m4 = new THREE.Matrix4(), eul = new THREE.Euler(), quat = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
// part: [geometry, colour, glow, position, rotation, scale]
export function merge(parts) {
  const P = [], N = [], C = [], G = [], c = new THREE.Color();
  for (const [geo, color, glow = 0, pos = [0, 0, 0], rot = [0, 0, 0], sc = [1, 1, 1]] of parts) {
    const x = geo.index ? geo.toNonIndexed() : geo.clone();
    x.applyMatrix4(m4.compose(pv.set(...pos), quat.setFromEuler(eul.set(...rot)), sv.set(...sc)));
    const flip = sc[0] * sc[1] * sc[2] < 0, a = x.attributes.position.array;
    c.set(color);
    for (let i = 0; i < a.length; i += 9) for (const k of flip ? [0, 2, 1] : [0, 1, 2]) { P.push(a[i + k * 3], a[i + k * 3 + 1], a[i + k * 3 + 2]); C.push(c.r, c.g, c.b); G.push(glow); }
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); out.setAttribute('glow', new THREE.Float32BufferAttribute(G, 1)); out.computeVertexNormals();
  return out;
}
const H = Math.PI / 2;
const mirror = parts => parts.flatMap(p => [p, [p[0], p[1], p[2], [-(p[3]?.[0] || 0), p[3]?.[1] || 0, p[3]?.[2] || 0], [p[4]?.[0] || 0, -(p[4]?.[1] || 0), -(p[4]?.[2] || 0)], p[5]]]);

let cache;
function geos() {
  if (cache) return cache; cache = {};
  // Drone: squat hovering gun platform
  cache.drone = [merge([
    [g.sph(2.1, 8, 6), 0x9c6b2c, 0, [0, 0, 0], [0, 0.39, 0], [1.15, 0.72, 1]], [g.cyl(2.75, 2.75, 0.5, 8), 0x4c4f52, 0, [0, -0.1, 0], [0, 0.39, 0]], [g.cyl(1.0, 1.5, 0.8, 8), 0x3a3d40, 0, [0, 1.5, -0.2]],
    [g.box(2.2, 0.55, 0.5), 0x17191b, 0, [0, 0.55, 1.75], [-0.35, 0, 0]], [g.box(1.6, 0.26, 0.4), 0xff3a1a, 1.4, [0, 0.55, 1.98], [-0.35, 0, 0]],
    [g.cyl(0.9, 0.5, 0.6, 8), 0x2c2e30, 0, [0, -1.6, 0]], [g.cyl(0.55, 0.3, 0.3, 8), 0x58b8ff, 1.2, [0, -1.95, 0]], [g.box(0.12, 1.5, 0.12), 0x8a8d90, 0, [0.5, 2.4, -0.4]],
    ...mirror([[g.box(0.7, 0.5, 1.2), 0x4c4f52, 0, [2.7, -0.1, 0]], [g.cyl(0.42, 0.42, 2.6, 7), 0x33363a, 0, [3.1, -0.3, 0.9], [H, 0, 0]], [g.cyl(0.3, 0.3, 0.2, 7), 0xff7a30, 1, [3.1, -0.3, 2.25], [H, 0, 0]], [g.box(0.9, 0.25, 1.6), 0xc98a34, 0, [3.0, 0.3, 0.3]]]),
  ])];
  // Lancer: long thin sniper with a glowing rail
  cache.lancer = [merge([
    [g.oct(1.5), 0x3f6f74, 0, [0, 0, -0.6], [0, 0, 0], [0.75, 0.85, 1.9]], [g.box(0.5, 0.5, 5.2), 0x23282b, 0, [0, -0.25, 1.9]], [g.box(0.22, 0.7, 4.4), 0x586a6e, 0, [0.42, -0.25, 1.9]], [g.box(0.22, 0.7, 4.4), 0x586a6e, 0, [-0.42, -0.25, 1.9]],
    [g.sph(0.42, 8, 6), 0x9dff6a, 1.3, [0, 0.85, 0.7]], [g.box(0.5, 0.35, 1), 0x1b1e20, 0, [0, 0.75, 0.2]],
    ...mirror([[g.box(0.16, 3.4, 1.2), 0x5b8f92, 0, [1.35, 0.9, -1.5], [0.35, 0, -0.75]], [g.box(0.16, 2.6, 0.9), 0x5b8f92, 0, [1.15, -1.1, -1.5], [-0.35, 0, 0.8 + Math.PI]], [g.box(0.2, 0.5, 0.9), 0x9dff6a, 1, [2.4, 2.0, -2.0], [0.35, 0, -0.75]]]),
    [g.cyl(0.6, 0.35, 0.8, 7), 0x2b2f31, 0, [0, 0, -3.3], [H, 0, 0]], [g.cyl(0.4, 0.4, 0.1, 7), 0x9dff6a, 1, [0, 0, -3.72], [H, 0, 0]],
  ]), merge([[g.oct(0.62, 1), 0x9dff6a, 1.6]])];
  // Ripper: melee, two scissoring claw arms and a saw
  const claw = [[g.box(0.55, 0.7, 2.2), 0x6b2420, 0, [0.5, 0, 1.0], [0, 0.3, 0]], [g.cone(0.55, 3.0, 4), 0xc9c4b8, 0, [0.6, 0.35, 3.1], [H, 0, -0.28]], [g.cone(0.45, 2.4, 4), 0xa9a498, 0, [0.95, -0.4, 2.7], [H, 0, -0.1]], [g.sph(0.55, 7, 5), 0x2a2a2c, 0, [0, 0, 0]]];
  const saw = [[g.cyl(1.7, 1.7, 0.14, 18), 0xb4b2ab, 0, [0, 0, 0]], [g.cyl(0.5, 0.5, 0.4, 8), 0x2a2a2c]];
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; saw.push([g.cone(0.34, 0.8, 3), 0xd8d4c8, 0, [Math.cos(a) * 1.85, 0, Math.sin(a) * 1.85], [0, -a, -H], [1, 1, 0.3]]); }
  cache.ripper = [merge([
    [g.ico(1.7), 0x8c2c22, 0, [0, 0, 0], [0.3, 0, 0], [1.05, 0.95, 1.2]], [g.box(2.6, 0.5, 2.4), 0x35373a, 0, [0, 0.9, -0.5], [0.15, 0, 0]], [g.cone(1.0, 2.6, 5), 0x35373a, 0, [0, 0.2, -2.2], [-H, 0, 0]],
    ...mirror([[g.sph(0.34, 7, 5), 0xffd23a, 1.6, [0.62, 0.45, 1.75]], [g.cone(0.3, 1.7, 4), 0xc9c4b8, 0, [1.1, 1.7, -0.8], [-0.7, 0, -0.35]]]), [g.box(1.5, 0.2, 0.3), 0x101010, 0, [0, -0.35, 1.8]],
  ]), merge(claw), merge(claw.map(p => [p[0], p[1], p[2], [-(p[3]?.[0] || 0), p[3]?.[1] || 0, p[3]?.[2] || 0], [p[4]?.[0] || 0, -(p[4]?.[1] || 0), -(p[4]?.[2] || 0)]])), merge(saw)];
  // Bulwark: walking wall. Everything vulnerable is behind the slab.
  cache.bulwark = [merge([
    [g.box(3.2, 3.0, 3.4), 0x4b5560, 0, [0, 0, -0.9]], [g.box(2.4, 0.9, 2.6), 0x2b3138, 0, [0, 1.8, -1.0]], [g.cyl(1.05, 1.3, 1.5, 8), 0x23282d, 0, [0, 0, -3.0], [H, 0, 0]], [g.sph(0.85, 10, 7), 0xff8a1f, 1.5, [0, 0, -3.5]],
    [g.box(1.5, 0.3, 0.3), 0x15181b, 0, [0, 0, 0.9]],
    ...mirror([[g.box(0.6, 1.1, 3.6), 0x2b3138, 0, [1.85, 0, 0.7]], [g.cyl(0.55, 0.55, 2.4, 7), 0x737d86, 0, [1.5, 2.3, -0.6], [H, 0, 0]], [g.cyl(0.4, 0.4, 0.2, 7), 0xff6a1f, 0.9, [1.5, 2.3, 0.65], [H, 0, 0]], [g.cyl(0.5, 0.75, 1.2, 6), 0x33393f, 0, [1.2, -2.0, -1.2]], [g.cyl(0.55, 0.35, 0.25, 6), 0x58b8ff, 1.1, [1.2, -2.7, -1.2]]]),
  ]), merge([
    [g.box(5.2, 5.4, 0.55), 0x6f7f8f, 0, [0, 0, 2.5]], [g.box(4.2, 0.35, 0.7), 0xffb03a, 1.2, [0, 0.9, 2.52]], [g.box(4.6, 0.5, 0.75), 0x3b444d, 0, [0, -1.2, 2.5]], [g.box(0.5, 5.0, 0.75), 0x3b444d, 0, [0, 0, 2.48]],
    ...mirror([[g.box(1.5, 5.0, 0.5), 0x596775, 0, [3.05, 0, 2.05], [0, 0.65, 0]], [g.box(0.7, 0.7, 0.8), 0xc98a34, 0, [2.0, 2.1, 2.5]], [g.box(0.7, 0.7, 0.8), 0xc98a34, 0, [2.0, -2.1, 2.5]]]),
  ])];
  // Phantom: flat dark manta with knife edges
  cache.phantom = [merge([
    [g.oct(1.4), 0x3a3352, 0, [0, 0, 0], [0, 0, 0], [0.9, 0.55, 2.2]], [g.cone(0.45, 2.2, 4), 0x5a4d86, 0, [0, 0.5, -1.7], [-H - 0.4, 0, 0]], [g.box(0.95, 0.14, 0.3), 0xd05cff, 1.5, [0, 0.36, 1.45], [0.25, 0, 0]],
    ...mirror([[g.oct(1.5), 0x2a2540, 0, [1.9, 0, -0.5], [0, -0.5, -0.12], [1.5, 0.16, 0.85]], [g.oct(1.1), 0x54487e, 0, [3.5, -0.25, -1.3], [0, -0.9, -0.25], [1.4, 0.12, 0.45]], [g.box(0.14, 0.1, 2.0), 0xd05cff, 0.9, [2.3, 0.18, -0.2], [0, -0.75, 0]], [g.cyl(0.2, 0.26, 1.6, 6), 0x1c1a26, 0, [1.05, -0.3, 1.3], [H, 0, 0]]]),
  ])];
  // Overseer: boss. Hull, exposed core, two counter-rotating gun rings, jaw
  const crown = []; for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36; crown.push([g.cone(0.75, 4.2 - Math.abs(i - 3) * 0.45, 4), i % 2 ? 0x8c2c3c : 0xc9c4b8, 0, [Math.sin(a) * 5.0, Math.cos(a) * 5.0 + 0.6, -1.2], [-0.25, 0, -a]]); }
  const guns = (rad, n, c, col) => { const a = [[g.tor(rad, 0.42, 6, 30), 0x4a4550]]; for (let i = 0; i < n; i++) { const k = i / n * 6.283, x = Math.cos(k) * rad, y = Math.sin(k) * rad; a.push([g.box(1.6, 1.6, 2.0), c, 0, [x, y, 0], [0, 0, k]], [g.cyl(0.42, 0.5, 2.6, 7), 0x26232c, 0, [x, y, 1.8], [H, 0, 0]], [g.cyl(0.3, 0.3, 0.2, 7), col, 1.2, [x, y, 3.15], [H, 0, 0]]); } return merge(a); };
  cache.overseer = [merge([
    [g.ico(4.6, 1), 0x5c2430, 0, [0, 0, -1.2], [0, 0, 0], [1, 1.05, 0.95]], [g.box(7.4, 1.5, 3.2), 0x35303a, 0, [0, 2.5, 1.3], [0.35, 0, 0]], [g.box(1.0, 6.4, 2.2), 0x3f3946, 0, [0, -0.6, -4.8]], ...crown,
    ...mirror([[g.box(1.9, 0.75, 0.8), 0xffe04a, 1.6, [1.75, 1.35, 3.0], [0.1, 0.25, -0.32]], [g.box(2.0, 5.2, 4.4), 0x35303a, 0, [4.1, -0.6, -0.4], [0, 0.18, 0.12]], [g.box(0.35, 3.6, 0.4), 0xff3a5a, 1, [4.75, -0.6, 1.95], [0, 0.18, 0.12]], [g.cyl(0.9, 1.3, 2.4, 8), 0x26232c, 0, [2.2, -4.6, -1.6]], [g.cyl(1.0, 0.6, 0.4, 8), 0xff7a3a, 1.2, [2.2, -5.9, -1.6]]]),
  ]), merge([[g.ico(1.7, 1), 0xff3a5a, 1.7]]), guns(7.2, 4, 0x7a2f3c, 0xff5a3a), guns(8.8, 6, 0x4f4a58, 0xc060ff),
  merge([[g.box(4.6, 0.9, 2.2), 0x35303a, 0, [0, 0, 0]], ...[-1.7, -0.85, 0, 0.85, 1.7].map(x => [g.cone(0.32, 1.2, 4), 0xc9c4b8, 0, [x, 0.9, 0.7]])])];
  const ring = (r, t, c, n) => { const a = [[g.tor(r, t, 5, 28), c]]; for (let i = 0; i < n; i++) { const k = i / n * 6.283; a.push([g.box(t * 3.4, t * 2.2, t * 3.4), 0x8d979c, 0, [Math.cos(k) * r, Math.sin(k) * r, 0], [0, 0, k]]); } return merge(a); };
  const pyl = []; for (const s of [1, -1]) { pyl.push([g.cyl(3.2, 5.2, 7, 8), 0x3c464c, 0, [0, s * 14.5, 0], [s < 0 ? 0 : Math.PI, 0, 0]], [g.cyl(1.8, 2.6, 5, 8), 0x6a777e, 0, [0, s * 9, 0], [s < 0 ? 0 : Math.PI, 0, 0]], [g.tor(2.6, 0.35, 5, 14), 0x59e8ff, 1.2, [0, s * 9.4, 0], [H, 0, 0]], [g.cyl(1.5, 1.5, 40, 8), 0x2a3034, 0, [0, s * 36, 0]]); }
  cache.reactor = [merge([[g.ico(4.6, 1), 0x38c8e8, 1.0], ...[]]), ring(7.4, 0.45, 0x55646c, 8), ring(8.9, 0.35, 0x6d5530, 6), merge(pyl), merge([[g.ico(5.3, 1), 0x2c3a40, 0]].map(p => p))];
  // pickups
  cache.shield = [merge([[g.ico(0.95, 1), 0x3d8bff, 1.1], [g.tor(1.5, 0.13, 5, 20), 0xb9d6ff, 0.5], [g.tor(1.5, 0.13, 5, 20), 0xb9d6ff, 0.5, [0, 0, 0], [0, H, 0]]])];
  cache.energy = [merge([[g.oct(1.0), 0xffc928, 1.2, [0, 0, 0], [0, 0, 0], [0.75, 1.5, 0.75]], [g.tor(1.45, 0.13, 5, 20), 0xfff0b0, 0.5, [0, 0, 0], [H, 0, 0]]])];
  cache.missile = [merge([-0.75, 0.75].flatMap(x => [[g.cyl(0.36, 0.36, 2, 8), 0xc8ccd0, 0, [x, 0, 0]], [g.cone(0.36, 0.8, 8), 0xff4326, 0.5, [x, 1.4, 0]], [g.box(1.1, 0.5, 0.08), 0x8b2a1c, 0, [x, -0.8, 0]], [g.box(0.08, 0.5, 1.1), 0x8b2a1c, 0, [x, -0.8, 0]]]))];
  const key = (hi, lo, ink) => merge([[g.box(1.9, 2.8, 0.28), hi, 0.75], [g.box(1.3, 0.7, 0.36), ink, 0, [0, 0.7, 0]], [g.box(0.24, 1.0, 0.36), 0xf4f0ea, 1, [-0.4, -0.6, 0]], [g.box(0.24, 1.0, 0.36), 0xf4f0ea, 1, [0, -0.6, 0]], [g.box(0.24, 1.0, 0.36), 0xf4f0ea, 1, [0.4, -0.6, 0]], [g.tor(2.5, 0.12, 5, 26), lo, 1]]);
  cache.redkey = [key(0xff2414, 0xff5a3a, 0x2a0604)]; cache.bluekey = [key(0x1f55ff, 0x5a94ff, 0x040a2a)]; cache.yellowkey = [key(0xffc814, 0xffe27a, 0x2a1f04)];
  const gun = (c, extra) => merge([[g.box(1.0, 0.9, 3), 0x62686e, 0, [0, 0, -0.4]], [g.box(0.5, 1.1, 0.7), 0x2c2f32, 0, [0, -0.8, -1.2]], [g.tor(2.6, 0.12, 5, 26), c, 0.9], ...extra]);
  cache.scatter = [gun(0xffa53a, [-0.42, 0, 0.42].flatMap(x => [[g.cyl(0.2, 0.2, 2.4, 7), 0x8c9298, 0, [x, 0.12, 2], [H, 0, 0]], [g.cyl(0.15, 0.15, 0.1, 7), 0xffa53a, 1, [x, 0.12, 3.22], [H, 0, 0]]]))];
  cache.plasma = [gun(0xb06bff, [[g.cyl(0.42, 0.5, 2.6, 8), 0x3b3450, 0, [0, 0.1, 2], [H, 0, 0]], ...[1.2, 1.9, 2.6].map(z => [g.tor(0.55, 0.13, 5, 12), 0xb06bff, 1.2, [0, 0.1, z]])])];
  cache.rocket = [merge([[g.cyl(0.24, 0.24, 1.3, 7), 0xd0d4d8, 0, [0, 0, 0], [H, 0, 0]], [g.cone(0.24, 0.5, 7), 0xff4326, 0.4, [0, 0, 0.9], [H, 0, 0]], [g.box(0.9, 0.06, 0.4), 0x8b2a1c, 0, [0, 0, -0.6]], [g.box(0.06, 0.9, 0.4), 0x8b2a1c, 0, [0, 0, -0.6]]])];
  cache.shard = [merge([[g.oct(1), 0x7a94ff, 0.55, [0, 1.1, 0], [0, 0, 0], [0.45, 2.1, 0.45]], [g.oct(1), 0x9aaeff, 0.4, [0.7, 0.6, 0.2], [0, 0.4, -0.55], [0.3, 1.4, 0.3]], [g.oct(1), 0x6a7dff, 0.5, [-0.6, 0.5, -0.3], [0.4, 0, 0.6], [0.32, 1.3, 0.32]]])];
  return cache;
}

export function model(kind, mat = objectMaterial()) {
  const group = new THREE.Group(), parts = geos()[kind].map(x => { const m = new THREE.Mesh(x, mat); group.add(m); return m; });
  if (kind === 'ripper') { parts[1].position.set(1.7, -0.1, 0.5); parts[2].position.set(-1.7, -0.1, 0.5); parts[3].position.set(0, -1.2, 0.2); parts[3].scale.setScalar(0.75); }
  if (kind === 'lancer') parts[1].position.set(0, -0.25, 4.7);
  if (kind === 'reactor') parts[4].visible = false;
  if (kind === 'overseer') { parts[1].position.set(0, -0.7, 3.0); parts[2].position.z = parts[3].position.z = -0.6; parts[4].position.set(0, -2.9, 2.6); }
  return { group, parts, mat };
}

// Moving parts, shared by the game and the holo-tank. `hot` is 0 idle to 1 attacking.
export function pose(kind, p, t, dt, hot) {
  if (kind === 'ripper') { const c = 0.35 + 0.4 * Math.sin(t * (hot ? 17 : 2.5)); p[1].rotation.y = c; p[2].rotation.y = -c; p[3].rotation.y -= dt * (hot ? 26 : 3); }
  if (kind === 'lancer') p[1].scale.setScalar(0.4 + hot * 2.1);
  if (kind === 'overseer') { p[1].scale.setScalar(1 + 0.12 * Math.sin(t * 5)); p[2].rotation.z += dt * (0.5 + hot * 1.8); p[3].rotation.z -= dt * (0.35 + hot * 1.3); p[4].position.y = -2.9 - (0.5 + 0.5 * Math.sin(t * (2 + hot * 6))) * (0.3 + hot * 0.6); }
}

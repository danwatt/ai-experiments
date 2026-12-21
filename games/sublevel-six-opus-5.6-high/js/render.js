// Shaders, baked lighting, mine meshes, doors, particles and bolts.
import * as THREE from 'three';
import { SIDE_V, HAZARD } from './mine.js';

export const MAXL = 12;
export const U = {
  uLP: { value: Array.from({ length: MAXL }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: MAXL }, () => new THREE.Vector3()) }, uLN: { value: 0 },
  uTime: { value: 0 }, uHeadPos: { value: new THREE.Vector3() }, uHeadDir: { value: new THREE.Vector3(0, 0, -1) }, uHead: { value: 1 }, uAlarm: { value: 0 }, uFog: { value: new THREE.Color(0.012, 0.011, 0.014) },
};

const LIGHT = /* glsl */`
#define MAXL ${MAXL}
uniform vec4 uLP[MAXL]; uniform vec3 uLC[MAXL]; uniform int uLN; uniform float uTime, uHead, uAlarm; uniform vec3 uHeadPos, uHeadDir, uFog;
vec3 dyn(vec3 P, vec3 N, vec3 V, float gloss, inout vec3 spec) {
  vec3 sum = vec3(0.);
  for (int i = 0; i < MAXL; i++) {
    if (i >= uLN) break;
    vec3 L = uLP[i].xyz - P; float d = length(L); float a = max(0., 1. - d / uLP[i].w); if (a <= 0.) continue;
    L /= max(d, .01); a *= a;
    sum += uLC[i] * a * (max(dot(N, L), 0.) * .85 + .15);
    spec += uLC[i] * a * pow(max(dot(N, normalize(L + V)), 0.), 40.) * gloss;
  }
  vec3 L = uHeadPos - P; float d = length(L); L /= max(d, .01);
  float a = uHead * smoothstep(.70, .97, dot(-L, uHeadDir)) / (1. + d * d * .0022);
  sum += vec3(1., .97, .9) * a * max(dot(N, L), 0.) * .62;
  spec += vec3(1., .97, .9) * a * pow(max(dot(N, normalize(L + V)), 0.), 40.) * gloss * .5;
  return sum;
}
vec3 fog(vec3 c, float d) { return mix(uFog + vec3(.05, .004, .0) * uAlarm, c, exp(-d * .0052)); }
float pulse() { return .55 + .45 * sin(uTime * 7.); }
`;
const TAIL = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

export function wallMaterial(tex, emit = 1.6) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, map: { value: tex.map }, nmap: { value: tex.nmap }, uEmit: { value: emit } },
    vertexShader: /* glsl */`
      attribute vec3 bake, bakeDir; varying vec3 vP, vN, vB, vD; varying vec2 vUv;
      void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vB = bake; vD = bakeDir; vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: LIGHT + /* glsl */`
      uniform sampler2D map, nmap; uniform float uEmit; varying vec3 vP, vN, vB, vD; varying vec2 vUv;
      void main() {
        vec4 m = texture2D(map, vUv), n = texture2D(nmap, vUv);
        vec3 Ng = normalize(vN), t = n.xyz * 2. - 1.;
        vec3 q0 = dFdx(vP), q1 = dFdy(vP); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv);
        vec3 c1 = cross(q1, Ng), c0 = cross(Ng, q0), T = c1 * s0.x + c0 * s1.x, B = c1 * s0.y + c0 * s1.y;
        float k = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
        vec3 N = normalize(T * t.x * k + B * t.y * k + Ng * t.z);
        vec3 E = cameraPosition - vP; float d = length(E); vec3 V = E / d, D = normalize(vD + Ng * 1e-3);
        float f = clamp((.35 + max(dot(N, D), 0.)) / (.35 + max(dot(Ng, D), 0.)), .25, 2.2);
        vec3 b = vB * f; b = mix(b, dot(b, vec3(.4)) * vec3(1.9, .32, .2) * pulse(), uAlarm * .75);
        vec3 spec = b * pow(max(dot(N, normalize(D + V)), 0.), 40.) * n.a * 1.2;
        vec3 l = b + dyn(vP, N, V, n.a, spec);
        vec3 col = m.rgb * l * (1. - m.a) + spec * .55 + m.rgb * m.a * uEmit;
        gl_FragColor = vec4(fog(col, d), 1.); ${TAIL}
      }`,
  });
}

const POOL = {
  lava: { hot0: [1.05, 0.13, 0.008], hot1: [1.9, 0.62, 0.06], cold0: [0.05, 0.016, 0.012], cold1: [0.34, 0.03, 0.004] },
  acid: { hot0: [0.1, 0.42, 0.012], hot1: [0.62, 1.35, 0.1], cold0: [0.012, 0.035, 0.012], cold1: [0.03, 0.16, 0.01] },
};
export function poolMaterial(kind) {
  const c = Object.fromEntries(Object.entries(POOL[kind]).map(([k, v]) => [k, { value: new THREE.Vector3(...v) }]));
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...c },
    vertexShader: `varying vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: LIGHT + /* glsl */`
      varying vec3 vP, vN; uniform vec3 hot0, hot1, cold0, cold1;
      float h(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 17.; a *= .5; } return s; }
      void main() {
        vec3 a = abs(vN); vec2 p = a.y > .5 ? vP.xz : (a.x > .5 ? vP.zy : vP.xy); if (a.y <= .5) p.y += uTime * 3.;
        p *= .085; float t = uTime * .06;
        vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t)), r = vec2(fbm(p + 3. * q + vec2(1.7, 9.2) + t * 1.5), fbm(p + 3. * q + vec2(8.3, 2.8) - t));
        float f = fbm(p + 2.6 * r), crust = smoothstep(.36, .56, f + .1 * sin(uTime * .7 + p.x * 3.));
        vec3 hot = mix(hot0, hot1, smoothstep(.34, .18, f)), cold = mix(cold0, cold1, smoothstep(.7, .45, f));
        gl_FragColor = vec4(fog(mix(hot, cold, crust), length(cameraPosition - vP) * .5), 1.); ${TAIL}
      }`,
  });
}

// Vertex-coloured material for ships, robots and pickups
export function objectMaterial(o = {}) {
  return new THREE.ShaderMaterial({
    side: o.side ?? THREE.FrontSide,
    uniforms: { ...U, uAmb: { value: new THREE.Color(0.4, 0.4, 0.4) }, uFlash: { value: 0 }, uGlow: { value: 1 }, uCloak: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `attribute vec3 color; attribute float glow; varying vec3 vP, vN, vC; varying float vG;
      void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vC = color; vG = glow; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: LIGHT + /* glsl */`
      uniform vec3 uAmb, uTint; uniform float uFlash, uGlow, uCloak; varying vec3 vP, vN, vC; varying float vG;
      void main() {
        vec3 N = normalize(vN), E = cameraPosition - vP; float d = length(E); vec3 V = E / d;
        if (uCloak > 0.) {                                                // cloaked robots dissolve into a shimmer
          float r = pow(clamp(1. - dot(N, V), 0., 1.), 2.), band = .5 + .5 * sin(vP.y * 5. + uTime * 9.);
          float n = fract(sin(dot(floor(gl_FragCoord.xy * .5) + floor(uTime * 24.), vec2(12.9898, 78.233))) * 43758.5453);
          if (n < uCloak * (1. - r * (.16 + .2 * band)) * (vG > .5 ? .8 : 1.)) discard;
        }
        vec3 amb = uAmb; amb = mix(amb, dot(amb, vec3(.4)) * vec3(1.9, .32, .2) * pulse(), uAlarm * .75);
        vec3 spec = amb * pow(max(dot(N, normalize(vec3(.2, 1., .1) + V)), 0.), 30.) * .6;
        vec3 l = amb * (.72 + .5 * N.y) + dyn(vP, N, V, .6, spec);
        float rim = pow(1. - max(dot(N, V), 0.), 3.);
        vec3 c = vC * uTint, col = c * l * (1. - min(vG, 1.)) + spec + amb * rim * .35 + c * vG * uGlow * (1.25 - .45 * pow(1. - max(dot(N, V), 0.), 1.5));
        gl_FragColor = vec4(fog(mix(col, vec3(1.6, 1.3, 1.), uFlash), d), 1.); ${TAIL}
      }`,
  });
}

// Additive projection used in the holo-tank
export function hologramMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: true,
    uniforms: { ...U, uReveal: { value: 0 }, uY0: { value: 0 }, uH: { value: 1 }, uGlitch: { value: 1 }, uTint: { value: new THREE.Color(0.25, 0.75, 1) } },
    vertexShader: `attribute vec3 color; attribute float glow; varying vec3 vP, vN, vC; varying float vG; uniform float uTime, uGlitch;
      void main() { vec4 w = modelMatrix * vec4(position, 1.); float b = floor(w.y * 1.6), t = floor(uTime * 9.); float r = fract(sin(b * 91.7 + t * 47.3) * 4375.85);
        w.x += uGlitch * step(.985, r) * (fract(r * 713.) - .5) * 1.6; vP = w.xyz; vN = mat3(modelMatrix) * normal; vC = color; vG = glow; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uReveal, uY0, uH; uniform vec3 uTint; varying vec3 vP, vN, vC; varying float vG;
      void main() { float y = (vP.y - uY0) / uH; if (y > uReveal) discard;
        vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float rim = pow(clamp(1. - dot(N, V), 0., 1.), 1.8), lam = .3 + .7 * max(dot(N, normalize(vec3(-.4, .7, .6))), 0.);
        float scan = .72 + .28 * sin(vP.y * 34. - uTime * 5.), roll = 1. + .35 * smoothstep(.92, 1., sin(vP.y * .55 - uTime * 1.7));
        vec3 body = mix(uTint, vC * 1.7 + uTint * .12, .62);
        vec3 c = (body * lam * .62 + uTint * rim * .8 + (vC + uTint * .2) * vG * .9) * scan * roll; c += uTint * 1.1 * (1. - smoothstep(0., .03, uReveal - y)) * step(uReveal, 1.05); c = max(mix(vec3(dot(c, vec3(.333))), c, 1.75), 0.) * .8;
        gl_FragColor = vec4(c, 1.); ${TAIL} }`,
  });
}
export function glassMaterial(tint = [0.35, 0.75, 0.95]) {
  return new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTint: { value: new THREE.Vector3(...tint) } },
    vertexShader: `varying vec3 vP, vN; varying vec2 vUv; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uTint; varying vec3 vP, vN; varying vec2 vUv; void main() { vec3 V = normalize(cameraPosition - vP); float f = clamp(1. - abs(dot(normalize(vN), V)), 0., 1.); float s = smoothstep(.80, .84, fract(vUv.x * 4. + .12)) * (1. - smoothstep(.89, .93, fract(vUv.x * 4. + .12))); gl_FragColor = vec4(uTint * (.018 + pow(f, 5.) * .55 + s * .03), 1.); ${TAIL} }`,
  });
}

const ONE_PER_SIDE = t => t.startsWith('lamp_') || t.startsWith('door_');
const TILE = { rock: 16, ice: 17, basalt: 18, crystal: 16, panel: 12, panelDark: 14, rust: 12, plate: 10, tech: 13, reactor: 15, hazard: 14, frame: 11, energy: 14 };

const V3 = (a = 0, b = 0, c = 0) => ({ x: a, y: b, z: c });
export function lightAt(mine, seg, p, n, out, dir) {
  out[0] = out[1] = out[2] = 0.05; if (dir) dir[0] = dir[1] = dir[2] = 0;
  for (const L of mine.lights) {
    const dx = L.p[0] - p.x, dy = L.p[1] - p.y, dz = L.p[2] - p.z, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > L.r * L.r) continue;
    const d = Math.sqrt(d2) || 0.01, nl = n ? (dx * n[0] + dy * n[1] + dz * n[2]) / d : 0.6;
    const k = L.i * (1 - d / L.r) ** 1.7 * (0.22 + 0.78 * Math.max(nl, 0)); if (k < 0.004) continue;
    const tr = mine.trace(seg, p, V3(p.x + dx * 0.98, p.y + dy * 0.98, p.z + dz * 0.98));
    if (tr.hit) continue;
    for (let i = 0; i < 3; i++) out[i] += L.color[i] * k;
    if (dir) { dir[0] += dx / d * k; dir[1] += dy / d * k; dir[2] += dz / d * k; }
  }
  return out;
}

let MATS = null;          // shared by every level
export async function buildMineMeshes(mine, textures, scene, progress) {
  if (!MATS) { MATS = {}; for (const k in textures) MATS[k] = wallMaterial(textures[k], k.startsWith('lamp_') ? 1.7 : 1.5); for (const k in POOL) MATS[k] = poolMaterial(k); }
  const mats = MATS;
  const G = 4, col = [0, 0, 0], dir = [0, 0, 0];
  let last = performance.now();
  for (const s of mine.segs) {
    const groups = {};
    for (let side = 0; side < 6; side++) {
      if (s.n[side] >= 0) continue;
      const tex = s.tex[side], g = groups[tex] || (groups[tex] = { p: [], n: [], uv: [], b: [], d: [], i: [] });
      const sv = SIDE_V[side], ids = sv.map(n => s.v[n]), q = ids.map(i => mine.verts[i]), tris = s.tris.filter(t => t.side === side);
      const diag02 = ids.indexOf(Math.min(...ids)) % 2 === 0;
      const ax = side < 2 ? [4, 2] : side < 4 ? [1, 4] : [1, 2];         // corner bits that drive u and v
      const cuv = sv.map(n => [n & ax[0] ? 1 : 0, n & ax[1] ? 1 : 0]);
      const L = (a, b) => Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1], q[a][2] - q[b][2]);
      const e0 = (L(0, 1) + L(2, 3)) / 2, e1 = (L(1, 2) + L(3, 0)) / 2, uFirst = cuv[0][0] !== cuv[1][0], lu = uFirst ? e0 : e1, lv = uFirst ? e1 : e0;
      const ru = ONE_PER_SIDE(tex) ? 1 : Math.max(1, Math.round(lu / (TILE[tex] || 12))), rv = ONE_PER_SIDE(tex) ? 1 : Math.max(1, Math.round(lv / (TILE[tex] || 12)));
      const solidEdge = [0, 1, 2, 3].map(e => { const a = sv[e], b = sv[(e + 1) & 3]; for (let o = 0; o < 6; o++) if (o !== side && SIDE_V[o].includes(a) && SIDE_V[o].includes(b)) return s.n[o] < 0; return false; });
      const lit = HAZARD.has(tex) || tex.startsWith('lamp_');
      // each half of the folded quad gets its own vertices so the crease stays sharp
      for (let half = 0; half < 2; half++) {
        const T = tris[half], N = [T.nx, T.ny, T.nz], base = g.p.length / 3, index = {};
        const vert = (a, b) => {
          const key = a * 8 + b; if (index[key] !== undefined) return index[key];
          const u = a / G, v = b / G; let P;
          const mixp = (o, x, y, ku, kv) => [0, 1, 2].map(i => q[o][i] + ku * (q[x][i] - q[o][i]) + kv * (q[y][i] - q[o][i]));
          if (diag02) P = half === 0 ? [0, 1, 2].map(i => q[0][i] + u * (q[1][i] - q[0][i]) + v * (q[2][i] - q[1][i])) : [0, 1, 2].map(i => q[0][i] + v * (q[3][i] - q[0][i]) + u * (q[2][i] - q[3][i]));
          else P = half === 0 ? mixp(0, 1, 3, u, v) : mixp(2, 3, 1, 1 - u, 1 - v);
          g.p.push(...P); g.n.push(...N);
          const w = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
          g.uv.push(w.reduce((t, k, i) => t + k * cuv[i][0], 0) * ru, w.reduce((t, k, i) => t + k * cuv[i][1], 0) * rv);
          if (lit) { g.b.push(0.5, 0.5, 0.5); g.d.push(...N); } else {
            const pull = 0.03, c = s.center;                              // sample just inside the cube
            const sp = V3(P[0] + N[0] * 0.25 + (c[0] - P[0]) * pull, P[1] + N[1] * 0.25 + (c[1] - P[1]) * pull, P[2] + N[2] * 0.25 + (c[2] - P[2]) * pull);
            lightAt(mine, s.id, sp, N, col, dir);
            let ao = 1; if (b === 0 && solidEdge[0]) ao *= 0.6; if (a === G && solidEdge[1]) ao *= 0.6; if (b === G && solidEdge[2]) ao *= 0.6; if (a === 0 && solidEdge[3]) ao *= 0.6;
            g.b.push(col[0] * ao, col[1] * ao, col[2] * ao); g.d.push(...dir);
          }
          return (index[key] = g.p.length / 3 - 1);
        };
        for (let a = 0; a < G; a++) for (let b = 0; b < G; b++) {
          const A = [a, b], B = [a + 1, b], C = [a + 1, b + 1], D = [a, b + 1], tri = (x, y, z) => g.i.push(vert(...x), vert(...y), vert(...z));
          if (diag02) { if (a === b) half === 0 ? tri(A, B, C) : tri(A, C, D); else if ((a > b) === (half === 0)) { tri(A, B, C); tri(A, C, D); } }
          else { const k = a + b; if (k === G - 1) half === 0 ? tri(A, B, D) : tri(B, C, D); else if ((k < G - 1) === (half === 0)) { tri(A, B, D); tri(B, C, D); } }
        }
      }
    }
    s.meshes = [];
    for (const tex in groups) {
      const g = groups[tex], geo = new THREE.BufferGeometry(), F = (n, a, k) => geo.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
      F('position', g.p, 3); F('normal', g.n, 3); F('uv', g.uv, 2); F('bake', g.b, 3); F('bakeDir', g.d, 3); geo.setIndex(g.i);
      const m = new THREE.Mesh(geo, mats[tex]); m.matrixAutoUpdate = false; m.visible = false; scene.add(m); s.meshes.push(m);
    }
    s.amb = [...lightAt(mine, s.id, V3(...s.center), null, [0, 0, 0])];
    if (performance.now() - last > 60) { progress(s.id / mine.segs.length); await new Promise(r => setTimeout(r)); last = performance.now(); }
  }
  for (const d of mine.doors) d.view = new DoorView(mine, d, wallMaterial(textures[d.tex], 1.7), scene);
  return mats;
}

class DoorView {
  constructor(mine, d, mat, scene) {
    this.d = d; this.q = d.ring.map(i => mine.verts[i]); this.shown = -1;
    const n = 2 * 3 * 4, g = this.geo = new THREE.BufferGeometry();
    for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['bake', 3], ['bakeDir', 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s));
    const idx = []; for (let i = 0; i < 6; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); g.setIndex(idx);
    this.amb = [mine.segs[d.b.seg].amb, mine.segs[d.a.seg].amb];
    this.mesh = new THREE.Mesh(g, mat); mat.side = THREE.DoubleSide; this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
    this.rep = d.kind === 'secret' ? 1.25 : 1; this.update();
  }
  update() {
    const o = this.d.open; if (o === this.shown) return; this.shown = o;
    const { q, d, geo } = this, a = geo.attributes, n = d.n; let v = 0;
    const P = (u, w, off) => [0, 1, 2].map(i => (q[0][i] * (1 - u) + q[1][i] * u) * (1 - w) + (q[3][i] * (1 - u) + q[2][i] * u) * w + n[i] * off);
    const put = (p, nn, tu, tv, amb) => { a.position.setXYZ(v, ...p); a.normal.setXYZ(v, ...nn); a.uv.setXY(v, tu * this.rep, tv * this.rep); a.bake.setXYZ(v, amb[0] * 0.8, amb[1] * 0.8, amb[2] * 0.8); a.bakeDir.setXYZ(v, nn[0], nn[1] + 0.8, nn[2]); v++; };
    const h = o * 0.5, T = 0.55, neg = n.map(x => -x);
    for (const [u0, u1, sh] of [[0, 0.5 - h, h], [0.5 + h, 1, -h]]) {
      const e = sh > 0 || (sh === 0 && u0 === 0) ? u1 : u0, en = P(e === u1 ? 1 : 0, 0.5, 0).map((x, i) => x - P(0.5, 0.5, 0)[i]), l = Math.hypot(...en);
      put(P(u0, 0, T), n, u0 + sh, 0, this.amb[1]); put(P(u1, 0, T), n, u1 + sh, 0, this.amb[1]); put(P(u1, 1, T), n, u1 + sh, 1, this.amb[1]); put(P(u0, 1, T), n, u0 + sh, 1, this.amb[1]);
      put(P(u0, 0, -T), neg, u0 + sh, 0, this.amb[0]); put(P(u1, 0, -T), neg, u1 + sh, 0, this.amb[0]); put(P(u1, 1, -T), neg, u1 + sh, 1, this.amb[0]); put(P(u0, 1, -T), neg, u0 + sh, 1, this.amb[0]);
      const m = this.amb[0].map((x, i) => (x + this.amb[1][i]) / 2), nn = en.map(x => x / l);
      put(P(e, 0, T), nn, 0.02, 0, m); put(P(e, 0, -T), nn, 0.08, 0, m); put(P(e, 1, -T), nn, 0.08, 1, m); put(P(e, 1, T), nn, 0.02, 1, m);
    }
    for (const k in a) a[k].needsUpdate = true;
  }
}

export class Particles {
  constructor(scene, max = 3500) {
    this.max = max; this.i = 0; this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.c = new Float32Array(max * 3); this.s = new Float32Array(max); this.life = new Float32Array(max); this.full = new Float32Array(max); this.size = new Float32Array(max); this.drag = new Float32Array(max); this.grav = new Float32Array(max); this.base = new Float32Array(max * 3);
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.s, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 600 } },
      vertexShader: `attribute vec3 color; attribute float size; varying vec3 vC; uniform float uScale; void main() { vC = color; vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = size <= 0. ? 0. : min(size * uScale / -m.z, 340.); }`,
      fragmentShader: `varying vec3 vC; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = max(0., 1. - d); gl_FragColor = vec4(vC * a * a, 1.); ${TAIL} }`,
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; scene.add(this.pts);
  }
  emit(x, y, z, vx, vy, vz, r, g, b, size, life, drag = 1, grav = 0) {
    const i = this.i = (this.i + 1) % this.max, k = i * 3;
    this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z; this.v[k] = vx; this.v[k + 1] = vy; this.v[k + 2] = vz; this.base[k] = r; this.base[k + 1] = g; this.base[k + 2] = b; this.size[i] = size; this.life[i] = this.full[i] = life; this.drag[i] = drag; this.grav[i] = grav;
  }
  burst(p, n, speed, color, size, life, drag = 2, grav = 0, dir = null) {
    for (let i = 0; i < n; i++) {
      const z = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - z * z), s = speed * (0.25 + Math.random() * 0.75); let x = Math.cos(a) * r, y = Math.sin(a) * r, w = z;
      if (dir) { x = x * 0.7 + dir.x; y = y * 0.7 + dir.y; w = w * 0.7 + dir.z; }
      this.emit(p.x, p.y, p.z, x * s, y * s, w * s, color[0], color[1], color[2], size * (0.5 + Math.random()), life * (0.4 + Math.random() * 0.8), drag, grav);
    }
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.s[i] = 0; continue; }
      this.life[i] -= dt; const k = i * 3, f = Math.exp(-this.drag[i] * dt), t = Math.max(0, this.life[i] / this.full[i]);
      this.v[k] *= f; this.v[k + 1] = this.v[k + 1] * f - this.grav[i] * dt; this.v[k + 2] *= f;
      this.p[k] += this.v[k] * dt; this.p[k + 1] += this.v[k + 1] * dt; this.p[k + 2] += this.v[k + 2] * dt;
      this.c[k] = this.base[k] * t; this.c[k + 1] = this.base[k + 1] * t * t; this.c[k + 2] = this.base[k + 2] * t * t; this.s[i] = this.size[i] * (0.4 + 0.6 * t);
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.color.needsUpdate = this.geo.attributes.size.needsUpdate = true;
  }
}

// Every bolt in flight is one instance of a stretched octahedron
export class BoltView {
  constructor(scene, max = 260) {
    const g = new THREE.OctahedronGeometry(1, 1); this.max = max;
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff }), max); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(this.mesh); this.n = 0;
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.z = new THREE.Vector3(0, 0, 1); this.d = new THREE.Vector3(); this.sc = new THREE.Vector3(); this.col = new THREE.Color();
  }
  begin() { this.n = 0; }
  add(pos, vel, w, l, c, k = 1) { if (this.n >= this.max) return; this.d.copy(vel).normalize(); this.q.setFromUnitVectors(this.z, this.d); this.m.compose(pos, this.q, this.sc.set(w, w, l)); this.mesh.setMatrixAt(this.n, this.m); this.mesh.setColorAt(this.n++, this.col.setRGB(c[0] * k, c[1] * k, c[2] * k)); }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; }
}

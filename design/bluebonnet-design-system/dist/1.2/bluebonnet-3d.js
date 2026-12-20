// Bluebonnet 1.2 · three.js helpers for 3D map stages (.bb-stage). three (and OrbitControls) are passed in, like L
// for the tiles helpers, so this module imports only its Bluebonnet sibling:
//   import * as THREE from "three";
//   import { OrbitControls } from "three/addons/controls/OrbitControls.js";
//   import { mapStage, stageColors, cameraRig, labelLayer, dotField, ease } from "…/dist/1.2/bluebonnet-3d.js";
//   const { renderer, scene, camera, controls } = mapStage(THREE, OrbitControls, { stage, label: "3D map of …" });
import { insideRings, rng } from "./bluebonnet-report.js";

/** Ease-out cubic, for tweens: fast start, gentle landing. */
export const ease = (t) => 1 - Math.pow(1 - t, 3);

/**
 * Camera presets and fly-to tweens for a map laid out on the x–y plane (z up), centered on 0.
 *   const rig = cameraRig(THREE, { camera, controls, stage, width: 1240, height: 1100 });   // the map's size in scene units
 *   rig.fly("tilt"); rig.flyTo(position, target); rig.bindButtons();                         // [data-cam="tilt|low|top"]
 *   // in the frame loop, before controls.update():  const flying = rig.tick(now);
 * Presets: tilt (a three-quarter view from the south), low (closer to the horizon) and top (straight down, the whole
 * map in view). tilt and low pull back on a narrow stage so the map still fits. onFly runs when a flight starts
 * (hide a tooltip). viewRect(grow) is the part of the ground plane in view (grown by grow), with kmPerPx: the scene
 * units per screen pixel, for level-of-detail work such as dot-density maps.
 */
export function cameraRig(THREE, { camera, controls, stage, width, height, duration = 900, onFly } = {}) {
  const span = width;
  const fitted = (f) => () => {
    const [p, t] = f(), k = Math.max(1, 1.3 / camera.aspect);
    return [p.clone().sub(t).multiplyScalar(k).add(t), t];
  };
  const presets = {
    tilt: fitted(() => [new THREE.Vector3(span * 0.18, -span * 1.05, span * 0.75), new THREE.Vector3(0, -span * 0.04, 0)]),
    low: fitted(() => [new THREE.Vector3(span * 0.35, -span * 1.05, span * 0.22), new THREE.Vector3(span * 0.1, span * 0.02, span * 0.05)]),
    top: () => {
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const d = 1.1 * Math.max(height / 2 / t, width / 2 / (t * camera.aspect));
      return [new THREE.Vector3(0, -1, d), new THREE.Vector3(0, 0, 0)];
    },
  };
  let fly = null;
  const rig = {
    presets,
    get flying() { return !!fly; },
    flyTo(pos, target, dur = duration) {
      onFly?.();
      fly = { t0: performance.now(), dur, p0: camera.position.clone(), t0v: controls.target.clone(), p1: pos, t1: target };
    },
    fly(name, dur) { const [p, t] = presets[name](); rig.flyTo(p, t, dur); },
    /** Jump to a preset with no tween. */
    jump(name) { const [p, t] = presets[name](); fly = null; camera.position.copy(p); controls.target.copy(t); },
    /** Advance a flight; true while one is still under way after this frame. */
    tick(now = performance.now()) {
      if (!fly) return false;
      const t = Math.min(1, (now - fly.t0) / fly.dur), e = ease(t);
      camera.position.lerpVectors(fly.p0, fly.p1, e);
      controls.target.lerpVectors(fly.t0v, fly.t1, e);
      if (t >= 1) fly = null;
      return !!fly;
    },
    bindButtons(root = document) {
      root.querySelectorAll("[data-cam]").forEach((b) => b.addEventListener("click", () => rig.fly(b.dataset.cam)));
      return rig;
    },
    viewRect(grow = 1.15) {
      const dist = camera.position.distanceTo(controls.target);
      const hh = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), hw = hh * camera.aspect, c = controls.target;
      return { x0: c.x - hw * grow, x1: c.x + hw * grow, y0: c.y - hh * grow, y1: c.y + hh * grow, kmPerPx: (2 * hw) / (stage?.clientWidth || innerWidth) };
    },
  };
  return rig;
}

/** A round white sprite for THREE.PointsMaterial({ map, alphaTest: 0.5 }): crisp dots that take vertex colors. */
export function dotTexture(THREE, size = 32) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.beginPath(); g.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2); g.fill();
  return new THREE.CanvasTexture(c);
}

/**
 * Draw a material a little nearer the camera than it is, by share of its distance (default 1%). A point sprite has
 * one depth for the whole dot, so over a tilted view the surface just below it on screen is nearer and cuts off the
 * dot's lower half; nudgeDepth(siteMat) keeps dots sitting on a roof or the ground whole, while anything really in
 * front still hides them. Works with or without mapStage's logarithmic depth buffer. Returns the material.
 *   const siteMat = nudgeDepth(new THREE.PointsMaterial({ map: dotTexture(THREE), alphaTest: 0.5, sizeAttenuation: false }));
 */
export function nudgeDepth(material, share = 0.01) {
  const k = (1 - share).toFixed(6);
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <logdepthbuf_vertex>", `#include <logdepthbuf_vertex>
#ifdef USE_LOGDEPTHBUF
  vFragDepth = 1.0 + gl_Position.w * ${k};
#else
  gl_Position.z -= ${share.toFixed(6)} * gl_Position.w;
#endif`);
  };
  material.customProgramCacheKey = () => "bb-nudge-" + k;
  material.needsUpdate = true;
  return material;
}

/**
 * Token colors for a 3D stage, as CSS strings (material.color.set() takes them): the stage's own ground, line, ink,
 * road and focus, plus any named here. Read again on a theme change.
 *   let pal = stageColors({ dem: "--chart-1", rep: "--chart-2" });   onThemeChange(() => { pal = stageColors(…); … });
 */
export function stageColors(names = {}) {
  const cs = getComputedStyle(document.documentElement);
  const all = { ground: "--surface-raised", line: "--line-strong", ink: "--ink", road: "--line-strong", focus: "--paintbrush", ...names };
  return Object.fromEntries(Object.entries(all).map(([k, v]) => [k, cs.getPropertyValue(v).trim()]));
}

/**
 * A map stage: a WebGL renderer prepended to stage (an img with label as its accessible name), a scene lit from the
 * south-west, a z-up perspective camera, orbit controls kept above the horizon, and a ResizeObserver that keeps
 * the renderer and camera the stage's size. keys: arrow keys pan once the map has focus. The renderer uses a
 * logarithmic depth buffer; for point sprites sitting on a surface, see nudgeDepth().
 */
export function mapStage(THREE, OrbitControls, { stage, label, fov = 35, near = 1, far = 20000, minDistance = 12, maxDistance = 5000, keys = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.prepend(renderer.domElement);
  renderer.domElement.setAttribute("role", "img");
  if (label) renderer.domElement.setAttribute("aria-label", label);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, near, far);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, maxPolarAngle: Math.PI * 0.49, minDistance, maxDistance, screenSpacePanning: false });
  if (keys) { controls.keyPanSpeed = 40; renderer.domElement.tabIndex = 0; controls.listenToKeyEvents(renderer.domElement); }
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8890a8, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-600, -900, 1400);
  scene.add(sun);
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);
  resize();
  return { renderer, scene, camera, controls, resize };
}

/**
 * Screen labels (.bb-stage__label) over 3D points. items come largest first: a later label yields when two collide,
 * and a label shows only when all of it is on screen.
 *   const labels = labelLayer(THREE, { stage, camera, items: cities, pin: 64 });
 *   // each frame, after rendering: anchor(item, v) sets v to the label's point and returns false to hide it;
 *   // hidden(item, x, y) says whether something stands in front of it (occlusion, checked by the page)
 *   labels.place((ct, v) => { v.set(ct.x, ct.y, top(ct) + 2); return true; }, (ct) => ct.behind);
 * pin: a label whose point is above the frame sits pin px from the top while its ground point is in view.
 */
export function labelLayer(THREE, { stage, camera, items, text = (d) => d.name, pin = 0 }) {
  const v = new THREE.Vector3(), g = new THREE.Vector3();
  const list = items.map((d) => {
    const el = document.createElement("div");
    el.className = "bb-stage__label"; el.textContent = text(d);
    stage.append(el);
    return { d, el, w: 0 };
  });
  return {
    items: list,
    place(anchor, hidden) {
      const w = stage.clientWidth, h = stage.clientHeight, boxes = [];
      for (const L of list) {
        if (!anchor(L.d, v)) { L.el.hidden = true; continue; }
        g.copy(v).setZ(0);
        v.project(camera);
        const x = ((v.x + 1) / 2) * w;
        let y = ((1 - v.y) / 2) * h;
        if (pin && y < pin && v.z < 1) { // above the frame: pin it under the camera buttons if its ground point is in view
          g.project(camera);
          const gy = ((1 - g.y) / 2) * h;
          if (gy > pin && gy < h) y = pin;
        }
        L.w ||= L.el.offsetWidth || text(L.d).length * 7;
        const box = [x - L.w / 2 - 3, y - 22, x + L.w / 2 + 3, y + 2];
        const vis = v.z < 1 && box[0] > 0 && box[2] < w && y > 20 && y < h && !(hidden && hidden(L.d, x, y)) &&
          !boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
        L.el.hidden = !vis;
        if (vis) { boxes.push(box); L.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`; }
      }
    },
  };
}

/**
 * A flat dot-density layer: each dot stands for `ppd` people, fewer as you zoom in, so the map is about as full
 * (fill dots per screen pixel at the average density on screen) at every zoom. Space is cut into fixed cells
 * of cell scene units, each with its own seeded random sequence per unit, so a dot keeps its place at every
 * zoom level, zooming in only adds dots, and only cells near the screen are generated. A dot's group comes from
 * a golden-ratio sequence, so each cell splits between the groups in the unit's proportions.
 *   const dots = dotField(THREE, { scene, renderer, viewRect: rig.viewRect, cell: 4, onStep: (ppd) => note(ppd) });
 *   // each frame in the dots view; units are { seed, x0, y0, x1, y1, area, rings } (rings: flat [x, y, …] arrays)
 *   dots.update(units, { key: state.base, groups: (u) => [{ n, color, weight }] });
 * groups draw back to front: a group with weight null sits at the back; the others get a random rank scaled by
 * weight (say, a candidate's share of the votes), so the biggest group is usually, not always, on top.
 * reset() rebuilds on the next update (after a theme change, or when the view comes back).
 */
export function dotField(THREE, { scene, renderer, viewRect, cell = 4, steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000],
  maxDots = 450000, fill = 0.12, z = 0.1, buckets = 64, onStep } = {}) {
  const mat = new THREE.PointsMaterial({ vertexColors: true, map: dotTexture(THREE), alphaTest: 0.5, sizeAttenuation: false });
  const points = new THREE.Points(new THREE.BufferGeometry(), mat);
  points.frustumCulled = false;
  points.renderOrder = -1; // before the ground and lines: a lower ground fails the depth test, roads and borders draw on top
  points.visible = false;
  scene.add(points);
  const PHI = 0.6180339887498949;
  const cellSeed = (f, ix, iy) => { let h = Math.imul(f, 374761393) ^ Math.imul(ix, 668265263) ^ Math.imul(iy, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return h ^ (h >>> 16); };
  const overlap = (d, q) => Math.max(0, Math.min(d.x1, q.x1) - Math.max(d.x0, q.x0)) * Math.max(0, Math.min(d.y1, q.y1) - Math.max(d.y0, q.y0));
  const share = (d, q) => overlap(d, q) / Math.max(1e-6, (d.x1 - d.x0) * (d.y1 - d.y0));
  const colors = new Map();
  const colorOf = (c) => { if (typeof c !== "string") return c; let k = colors.get(c); if (!k) colors.set(c, (k = new THREE.Color(c))); return k; };
  let lastKey = "", built = null, ppd = 0;
  const field = {
    points,
    get ppd() { return ppd; },
    reset() { lastKey = ""; built = null; colors.clear(); },
    update(units, { key = "", groups }) {
      const r = viewRect(1), R = viewRect(1.8);
      const vis = units.filter((d) => d.x1 >= R.x0 && d.x0 <= R.x1 && d.y1 >= R.y0 && d.y0 <= R.y1);
      const parts = new Map(vis.map((d) => { const g = groups(d); return [d, { g, total: g.reduce((a, x) => a + x.n, 0) }]; }));
      let people = 0, land = 0;
      for (const d of vis) { const f = share(d, r); people += parts.get(d).total * f; land += d.area * f; }
      const want = land ? (people / land) * r.kmPerPx * r.kmPerPx / fill : steps.at(-1);
      let i = steps.findIndex((s) => s >= want);
      if (i < 0) i = steps.length - 1;
      const total = vis.reduce((a, d) => a + parts.get(d).total * share(d, R), 0);
      while (i < steps.length - 1 && total / steps[i] > maxDots) i++;
      const step = steps[i], k = `${step}|${key}`;
      if (built && lastKey === k && r.x0 >= built.x0 && r.x1 <= built.x1 && r.y0 >= built.y0 && r.y1 <= built.y1) return false;
      lastKey = k; built = R;
      const layers = Array.from({ length: buckets + 1 }, () => ({ xyz: [], rgb: [] }));
      for (const d of vis) {
        const { g, total: t } = parts.get(d);
        if (!t || !d.area) continue;
        const perCell = (t / d.area / step) * cell * cell, cum = [];
        let acc = 0;
        for (const x of g) { acc += x.n / t; cum.push(acc); }
        const cols = g.map((x) => colorOf(x.color)), last = g.length - 1;
        const ix0 = Math.floor(Math.max(d.x0, R.x0) / cell), ix1 = Math.floor(Math.min(d.x1, R.x1) / cell);
        const iy0 = Math.floor(Math.max(d.y0, R.y0) / cell), iy1 = Math.floor(Math.min(d.y1, R.y1) / cell);
        for (let ix = ix0; ix <= ix1; ix++) for (let iy = iy0; iy <= iy1; iy++) {
          const rand = rng(cellSeed(d.seed, ix, iy));
          const m = Math.floor(perCell) + (rand() < perCell % 1 ? 1 : 0), phase = rand();
          for (let q = 0; q < m; q++) {
            const x = (ix + rand()) * cell, y = (iy + rand()) * cell, rank = rand();
            if (x < d.x0 || x > d.x1 || y < d.y0 || y > d.y1 || !insideRings(d.rings, x, y)) continue;
            const u = (phase + q * PHI) % 1;
            let c = 0; while (c < last && u >= cum[c]) c++;
            const wgt = g[c].weight, cc = cols[c];
            const L = layers[wgt == null ? 0 : 1 + Math.min(buckets - 1, Math.floor(rank * wgt * buckets))];
            L.xyz.push(x, y, z); L.rgb.push(cc.r, cc.g, cc.b);
          }
        }
      }
      points.geometry.dispose();
      points.geometry = new THREE.BufferGeometry()
        .setAttribute("position", new THREE.Float32BufferAttribute(layers.flatMap((L) => L.xyz), 3))
        .setAttribute("color", new THREE.Float32BufferAttribute(layers.flatMap((L) => L.rgb), 3));
      mat.size = 2.8 * renderer.getPixelRatio();
      if (step !== ppd) { ppd = step; onStep?.(ppd); }
      return true;
    },
  };
  return field;
}

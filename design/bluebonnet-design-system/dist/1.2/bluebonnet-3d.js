// Bluebonnet 1.2 · three.js helpers for 3D map stages (.bb-stage). three is passed in, like L for the tiles
// helpers, so this module adds no import of its own:
//   import * as THREE from "three";
//   import { cameraRig, dotTexture, ease } from "…/dist/1.2/bluebonnet-3d.js";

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

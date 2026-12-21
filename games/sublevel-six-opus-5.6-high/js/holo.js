// The holo-tank: a real object standing in the launch bay, with a projected robot inside.
import * as THREE from 'three';
import { merge, model, pose } from './models.js';
import { objectMaterial, hologramMaterial, glassMaterial } from './render.js';

const TINT = { drone: [0.25, 0.75, 1], lancer: [0.3, 0.95, 0.75], ripper: [1, 0.42, 0.22], bulwark: [1, 0.66, 0.2], phantom: [0.7, 0.4, 1], overseer: [1, 0.25, 0.4] };
export const TANK_H = 12.6;
const REST = 0.24;   // resting tilt, so flat robots show their tops

export class HoloTank {
  constructor(scene, reduced) {
    const cyl = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n), g = this.group = new THREE.Group(); this.reduced = reduced;
    this.metal = objectMaterial(); const rim = [];
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; rim.push([new THREE.BoxGeometry(0.7, 1.5, 0.5), 0xb08a3c, 0, [Math.cos(a) * 5.35, 0.75, Math.sin(a) * 5.35], [0, -a + Math.PI / 2, 0]]); }
    g.add(new THREE.Mesh(merge([[cyl(5.2, 5.8, 1.3), 0x4a4f55, 0, [0, 0.65, 0]], [cyl(4.95, 5.2, 0.35), 0x2a2d31, 0, [0, 1.45, 0]], [new THREE.TorusGeometry(4.7, 0.13, 6, 48), 0x5fd0ff, 1, [0, 1.65, 0], [Math.PI / 2, 0, 0]], [cyl(1.5, 2.1, 0.3, 16), 0x1b1e21, 0, [0, 1.7, 0]], [cyl(1.1, 1.1, 0.1, 16), 0x9fe4ff, 1.1, [0, 1.88, 0]],
      [cyl(5.4, 4.95, 0.9), 0x4a4f55, 0, [0, 12.1, 0]], [new THREE.TorusGeometry(4.7, 0.1, 6, 48), 0x5fd0ff, 1, [0, 11.6, 0], [Math.PI / 2, 0, 0]], [cyl(3.2, 4.2, 0.5, 20), 0x2a2d31, 0, [0, 12.6, 0]], ...rim]), this.metal));
    this.holo = hologramMaterial(); this.holo.uniforms.uGlitch.value = reduced ? 0 : 1; this.slot = new THREE.Group(); this.slot.position.y = 6.5; g.add(this.slot);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 1.1, 9.6, 32, 1, true).translate(0, 6.6, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTint: this.holo.uniforms.uTint }, vertexShader: 'varying float y; void main() { y = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uTint; varying float y; void main() { gl_FragColor = vec4(uTint * .09 * pow(clamp(1. - y, 0., 1.), 2.2), 1.); }' })); g.add(this.beam);
    const back = new THREE.Mesh(new THREE.CylinderGeometry(4.75, 4.75, 9.9, 40, 1, true).translate(0, 6.65, 0), new THREE.MeshBasicMaterial({ color: 0x02060a, transparent: true, opacity: 0.86, side: THREE.BackSide, depthWrite: false })); back.renderOrder = 1; g.add(back); this.beam.renderOrder = 2;   // smoked rear glass, so the projection reads against a dark field
    this.glass = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 10, 40, 1, true).translate(0, 6.65, 0), glassMaterial()); this.glass.renderOrder = 5; g.add(this.glass);
    this.kind = null; this.t = 0; this.yaw = 0; this.spin = 0.5; this.tilt = REST; this.held = false; this.cloak = 0; g.visible = false; scene.add(g);
  }
  show(kind) {
    if (this.kind === kind) return; this.slot.clear(); const m = this.m = model(kind, this.holo); this.kind = kind; this.reveal = this.reduced ? 1.1 : -0.05; this.yaw = 0.5; this.tilt = REST;
    const b = new THREE.Box3(), v = new THREE.Vector3(); let rad = 0; m.group.updateMatrixWorld(true); m.group.traverse(o => { const p = o.geometry?.attributes.position; if (!p) return; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); b.expandByPoint(v); rad = Math.max(rad, Math.hypot(v.x, v.z)); } });
    const k = Math.min(4.15 / rad, 7.8 / (b.max.y - b.min.y)); m.group.scale.setScalar(k); m.group.position.y = -(b.max.y + b.min.y) / 2 * k; this.slot.add(m.group); m.group.traverse(o => { o.renderOrder = 3; }); this.holo.uniforms.uTint.value.setRGB(...TINT[kind]);
  }
  drag(dx, dy) { this.yaw += dx * 0.01; this.spin = THREE.MathUtils.clamp(dx * 0.25, -4, 4); this.tilt = THREE.MathUtils.clamp(this.tilt + dy * 0.006, -0.7, 0.7); }
  update(dt, amb) {
    if (!this.m) return; this.t += dt; const u = this.holo.uniforms, y = this.group.position.y; if (this.reveal < 1.1) this.reveal += dt * 1.1;
    if (!this.held) { this.spin += ((this.reduced ? 0 : 0.5) - this.spin) * Math.min(1, dt * 1.5); this.yaw += this.spin * dt; this.tilt += (REST - this.tilt) * Math.min(1, dt * 0.8); }
    this.slot.rotation.set(this.tilt, this.yaw, 0, 'XYZ'); if (!this.reduced) this.slot.position.y = 6.5 + Math.sin(this.t * 1.3) * 0.18;
    const hot = (this.t % 5) > 3.2 ? 1 : 0; pose(this.kind, this.m.parts, this.t, dt, this.kind === 'lancer' ? (hot ? ((this.t % 5) - 3.2) / 1.8 : 0) : hot);
    // the phantom fades in and out so you know what to expect
    let r = this.reveal; if (this.kind === 'phantom' && r >= 1.1) r = 0.5 + 0.62 * THREE.MathUtils.clamp(2.2 * Math.sin(this.t * 0.8) + 1.2, -0.75, 1);
    u.uReveal.value = r; u.uY0.value = y + 1.9; u.uH.value = 9.6; this.metal.uniforms.uAmb.value.setRGB(amb[0] * 0.9 + 0.05, amb[1] * 0.9 + 0.05, amb[2] * 0.9 + 0.07);
  }
  get tint() { return this.holo.uniforms.uTint.value; }
}

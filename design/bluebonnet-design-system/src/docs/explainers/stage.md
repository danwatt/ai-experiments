---
title: Stage for 3D and tile maps
nav: Stage
summary: A box for a 3D map or a tile map, with tools, a hint and labels over it, and helpers for three.js.
keywords: three.js, webgl, 3d map, towers, extrude, camera, orbit, dot density, dots, tilt, overlay, map frame
classes: bb-stage
js: bluebonnet-3d.js: mapStage, stageColors, cameraRig, labelLayer, dotField, dotTexture, nudgeDepth, ease
needs: three
related: maps/maplibre, maps/leaflet, maps/choropleth, helpers/theme-and-size, helpers/geometry
---

```html thumb
<div class="bb-stage" style="--bb-stage-h:6.4rem;--bb-stage-h-sm:6.4rem;min-height:0;width:13rem"><svg class="bb-stage__fill" viewBox="0 0 208 102" preserveAspectRatio="none" style="width:100%;height:100%"><path d="M20 78 100 50 192 74 106 100Z" style="fill:var(--surface-sunken);stroke:var(--line-strong)"/><path d="M62 68V38l16-6 16 6v30l-16 7z" style="fill:var(--chart-1)"/><path d="M62 38l16-6 16 6-16 7z" style="fill:var(--surface-raised);opacity:.5"/><path d="M114 74V56l14-5 14 5v18l-14 6z" style="fill:var(--chart-1);opacity:.75"/></svg><div class="bb-stage__tools"><span class="bb-btn bb-btn--secondary bb-btn--sm">Tilt</span></div></div>
```

```html demo flush
<div class="bb-stage bb-stage--grab" id="towers" style="--bb-stage-h: 30rem; --bb-stage-h-sm: 26rem">
  <p class="bb-stage__loading">Loading the 3D view…</p>
  <div class="bb-stage__tools">
    <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" data-cam="tilt">Tilt</button>
    <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" data-cam="low">Low</button>
    <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" data-cam="top">Top</button>
  </div>
  <p class="bb-stage__hint">Drag to turn · right-drag or two fingers to move · scroll or pinch to zoom</p>
</div>
```
```js run
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mapStage, stageColors, cameraRig, labelLayer, ease } from "./dist/1.2/bluebonnet-3d.js";
import { onThemeChange } from "./dist/1.2/bluebonnet-report.js";
import { bounds } from "./dist/1.2/bluebonnet-canvas.js";
import texas from "./dist/1.2/maps/texas.js";

// Census Bureau estimates for July 2025
const people = { 48453: 1389670, 48491: 752827, 48027: 402248, 48209: 304390, 48091: 209166, 48187: 201111, 48021: 118908, 48053: 57015, 48055: 55150,
  48259: 53289, 48171: 28527, 48331: 26258, 48281: 23657, 48299: 23353, 48287: 18729, 48031: 13581, 48411: 5787, 48319: 3990 };
const lines = (d) => d.split("M").filter(Boolean).map((part) => part.replace("Z", "").split("L").map((xy) => xy.split(",").map(Number)));

const el = document.getElementById("towers");
const { renderer, scene, camera, controls } = mapStage(THREE, OrbitControls, {
  stage: el, label: "3D map of 18 counties around Austin. The taller the county, the more people. Travis is tallest, then Williamson and Bell.", keys: true, maxDistance: 1200,
});

// the map lies flat, centered on 0, with y up the page and z toward the reader
const box = bounds(Object.keys(people).flatMap((id) => lines(texas.counties[id].d).flat()));
const colors = { tower: "--chart-1" }, tones = stageColors(colors);
const wall = new THREE.MeshLambertMaterial({ color: tones.tower }), ground = new THREE.MeshLambertMaterial({ color: tones.ground });
const edge = new THREE.LineBasicMaterial({ color: tones.line });
const counties = Object.entries(people).map(([id, n]) => {
  const { name, d, x, y } = texas.counties[id];
  const shapes = lines(d).map((ring) => new THREE.Shape(ring.map(([a, b]) => new THREE.Vector2(a - box.cx, box.cy - b))));
  const tower = new THREE.Mesh(new THREE.ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false }), wall);
  const roof = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.ShapeGeometry(shapes)), edge);
  scene.add(tower, roof, new THREE.Mesh(new THREE.ShapeGeometry(shapes), ground));
  return { name, tower, roof, x: x - box.cx, y: box.cy - y, height: (n / 1389670) * 60 };
}).sort((a, b) => b.height - a.height);

const rig = cameraRig(THREE, { camera, controls, stage: el, width: box.w, height: box.h }).bindButtons(el);
rig.jump("tilt");
const labels = labelLayer(THREE, { stage: el, camera, items: counties, pin: 52 });
const ray = new THREE.Raycaster(), aim = new THREE.Vector3(), towers = counties.map((c) => c.tower);
const behind = (c) => { // is another tower between the camera and this label?
  aim.set(c.x, c.y, c.top + 1).sub(camera.position);
  ray.far = aim.length() - 2;
  ray.set(camera.position, aim.normalize());
  return ray.intersectObjects(towers).length > 0;
};

const still = matchMedia("(prefers-reduced-motion: reduce)").matches, began = performance.now();
let seen = true; // draw only while the stage is on screen
new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(el);
renderer.setAnimationLoop((now) => {
  if (!seen) return;
  const grown = still ? 1 : ease(Math.min(1, Math.max(0, now - began) / 900));
  for (const c of counties) { c.top = Math.max(0.1, c.height * grown); c.tower.scale.z = c.top; c.roof.position.z = c.top + 0.05; }
  rig.tick(now);
  controls.update();
  renderer.render(scene, camera);
  labels.place((c, point) => { point.set(c.x, c.y, c.top + 1); return true; }, behind);
  el.querySelector(".bb-stage__loading").hidden = true;
});
onThemeChange(() => {
  const t = stageColors(colors);
  wall.color.set(t.tower); ground.color.set(t.ground); edge.color.set(t.line);
});
```

The stage is plain HTML. `bluebonnet-3d.js` takes `THREE` and `OrbitControls` as arguments, so the page picks the version. Heights are Census Bureau estimates for July 2025.

## When to use

- For a 3D map, when height adds a value that color alone can't carry, and the reader can turn it.
- For a tile map that needs tools, a hint and labels over it.

## When not to use

- To compare numbers closely. Tall counties hide short ones. Use a [flat county map](page:maps/choropleth) or [bars](page:components/bars), at least beside it.
- For a map with panels, a legend and pins. Use a [Bluebonnet map](page:maps/base-map).
- For a story the reader watches. Use [the player](page:explainers/player).

## Around a tile map or a picture

`.bb-stage__fill` takes the place of the canvas. Put it on the `div` a [tile map](page:maps/maplibre) goes in, or on an SVG. Labels here are placed with `left` and `top`, and one of the tools is a switch.

```html demo flush
<div class="bb-stage" style="--bb-stage-h: 15rem; --bb-stage-h-sm: 15rem; min-height: 0">
  <svg class="bb-stage__fill" viewBox="0 0 600 200" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true"><path d="M0 150 C120 120 200 160 300 110 S480 60 600 90 V200 H0Z" style="fill: var(--surface-sunken)"/></svg>
  <div class="bb-stage__tools bb-stage__tools--start">
    <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" aria-pressed="true">Names</button>
  </div>
  <div class="bb-stage__tools">
    <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button">Tilt</button>
    <button class="bb-btn bb-btn--secondary bb-btn--sm" type="button">Top</button>
  </div>
  <span class="bb-stage__label" style="left: 32%; top: 62%">Dallas</span>
  <span class="bb-stage__label" style="left: 62%; top: 48%">Austin</span>
  <p class="bb-stage__hint">Drag to turn · tap a county</p>
</div>
```

## Setting up three.js

Load three.js with an import map, before any module script:

```html
<script type="importmap">{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/" } }</script>
```

It is a large download, so wait until the stage is near the screen, and say so when it can't start:

```js
const stage = document.querySelector(".bb-stage"), loading = stage.querySelector(".bb-stage__loading");
new IntersectionObserver(async ([entry], observer) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  try {
    const [THREE, { OrbitControls }] = await Promise.all([import("three"), import("three/addons/controls/OrbitControls.js")]);
    start(THREE, OrbitControls);   // your scene; hide loading after the first frame
  } catch {
    loading.textContent = "The 3D view needs WebGL and a network connection.";
  }
}, { rootMargin: "400px" }).observe(stage);
```

`mapStage()` adds the lights, a camera with z pointing up, and the drag controls, which stop at the horizon. Lay your map out on x and y with its middle at 0.

## Camera and labels

- `cameraRig()` knows three views: `tilt`, `low` and `top`. They pull back on a narrow stage, so the map still fits. `rig.fly("top")` goes there, `rig.jump("top")` is there at once, and `rig.flyTo(position, target)` goes anywhere.
- Call `rig.tick(now)` on each frame, before `controls.update()`.
- `labelLayer()` places a `.bb-stage__label` for each item, the most important first. One that would cover another hides, and so does one at the edge. Whether a tower stands in front is for the page to say, as `behind()` does above.
- `stageColors()` reads the tokens for your materials. Read them again in `onThemeChange()`.

## Dots on the ground

`dotField()` draws a dot map that keeps its fullness: zoom in and each dot stands for fewer people. A dot never moves, because it is placed by a seed. Here the colored dots are people added since 2020. Zoom in to split them.

```html demo flush
<div class="bb-stage bb-stage--grab" id="dots" style="--bb-stage-h: 26rem; --bb-stage-h-sm: 24rem">
  <p class="bb-stage__loading">Loading the 3D view…</p>
  <p class="bb-stage__hint">Drag to move · scroll or pinch to zoom</p>
</div>
<p class="bb-chart__note" id="dots-note" style="padding: 0 var(--space-4) var(--space-3)"></p>
```
```js run
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mapStage, stageColors, cameraRig, labelLayer, dotField, dotTexture, nudgeDepth } from "./dist/1.2/bluebonnet-3d.js";
import { fmt, ringArea, onThemeChange } from "./dist/1.2/bluebonnet-report.js";
import { bounds } from "./dist/1.2/bluebonnet-canvas.js";
import texas from "./dist/1.2/maps/texas.js";

// people in the 2020 Census base, and added by July 2025
const people = { 48453: [1290157, 99513], 48491: [609059, 143768], 48209: [241064, 63326], 48021: [97229, 21679], 48055: [45882, 9268], 48053: [49125, 7890], 48031: [11378, 2203] };
const lines = (d) => d.split("M").filter(Boolean).map((part) => part.replace("Z", "").split("L").map((xy) => xy.split(",").map(Number)));

const el = document.getElementById("dots");
const { renderer, scene, camera, controls } = mapStage(THREE, OrbitControls, {
  stage: el, label: "Dot map of the people in seven counties around Austin, densest in Travis and Williamson", minDistance: 8, maxDistance: 600,
});
controls.enableRotate = false;
controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
controls.touches.ONE = THREE.TOUCH.PAN;

const box = bounds(Object.keys(people).flatMap((id) => lines(texas.counties[id].d).flat()));
const colors = { before: "--chart-context", added: "--chart-1" };
let tones = stageColors(colors);
const edge = new THREE.LineBasicMaterial({ color: tones.line });
const units = Object.entries(people).map(([id, [before, added]]) => {
  const county = texas.counties[id];
  const rings = lines(county.d).map((ring) => ring.map(([x, y]) => [x - box.cx, box.cy - y]));
  for (const ring of rings) scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring.map(([x, y]) => new THREE.Vector3(x, y, 0.2))), edge));
  const { x0, y0, x1, y1 } = bounds(rings.flat());
  return { seed: +id, x0, y0, x1, y1, rings: rings.map((ring) => ring.flat()), area: rings.reduce((sum, ring) => sum + Math.abs(ringArea(ring)), 0),
    name: county.name, x: county.x - box.cx, y: box.cy - county.y, before, added };
});

// Austin, as a dot of its own. nudgeDepth keeps it whole where it touches the ground.
const [, ax, ay] = texas.cities.find(([name]) => name === "Austin");
const mark = nudgeDepth(new THREE.PointsMaterial({ map: dotTexture(THREE), alphaTest: 0.5, size: 9 * renderer.getPixelRatio(), sizeAttenuation: false, color: tones.ink }));
scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(ax - box.cx, box.cy - ay, 0.4)]), mark));

const rig = cameraRig(THREE, { camera, controls, stage: el, width: box.w, height: box.h });
rig.jump("top");
const labels = labelLayer(THREE, { stage: el, camera, items: units, text: (u) => `${u.name} County` });
const dots = dotField(THREE, { scene, renderer, viewRect: rig.viewRect, cell: 2, fill: 0.05, onStep: (n) => {
  document.getElementById("dots-note").textContent = `Each dot is ${fmt.num(n)} ${n === 1 ? "person" : "people"}. Gray: here in 2020. Color: added by July 2025. Large dot: Austin.`;
} });
dots.points.visible = true;

let seen = true;
new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(el);
renderer.setAnimationLoop(() => {
  if (!seen) return;
  controls.update();
  dots.update(units, { groups: (u) => [{ n: u.before, color: tones.before, weight: null }, { n: u.added, color: tones.added, weight: 1 }] });
  renderer.render(scene, camera);
  labels.place((u, point) => { point.set(u.x, u.y, 0); return true; });
  el.querySelector(".bb-stage__loading").hidden = true;
});
onThemeChange(() => { tones = stageColors(colors); edge.color.set(tones.line); mark.color.set(tones.ink); dots.reset(); });
```

- `onStep` runs when a dot changes meaning. Keep the note under the map in step with it.
- Dots are placed at random inside each area. Say so when a reader could take one for an address.
- A dot sprite sitting on a tilted surface loses its lower half to it. `nudgeDepth()` draws the material a hair nearer the camera and keeps it whole.

## On a phone

- Under 600px, `--bb-stage-h-sm` sets the height, 60% of the screen by default. Leave room above and below, so a thumb can scroll past.
- The canvas takes every touch that starts on it. Never let it fill the whole screen.
- Keep to three or four tools, in a word each.
- Draw only while the stage is on screen, as the examples do, to save the battery.

## Accessibility

- The canvas is an image to a screen reader. `label` says what it shows: write the finding, not just "3D map".
- Offer the same numbers in a [table](page:components/table) or a [flat map](page:maps/choropleth). A 3D view is never the only way to read them.
- The camera buttons work from the keyboard. With `keys: true` the canvas takes focus and the arrow keys move the map.
- Say in the hint how to move the view. Turning a map by dragging isn't obvious.
- When the reader asks for less motion, skip the opening move: use `rig.jump()`, and draw at full height.

// Bluebonnet 1.2 · three.js helpers for 3D map stages. three and OrbitControls are passed in; this module imports only bluebonnet-report.js.

/** Starts fast and lands gently, for a move that runs from 0 to 1. */
export declare const ease: (t: number) => number;

export interface CameraRig {
  /** The three views, as functions that give a camera position and the point it looks at. */
  presets: Record<"tilt" | "low" | "top", () => [any, any]>;
  /** Whether a flight is under way. */
  readonly flying: boolean;
  /** Flies to a position, looking at a target. Both are `THREE.Vector3`. */
  flyTo(position: any, target: any, duration?: number): void;
  /** Flies to one of the three views. */
  fly(preset: "tilt" | "low" | "top", duration?: number): void;
  /** Goes to a view at once. Use it for the first frame. */
  jump(preset: "tilt" | "low" | "top"): void;
  /** Moves a flight along. Call it in the frame loop, before `controls.update()`. True while a flight is under way. */
  tick(now?: number): boolean;
  /** Makes buttons marked `data-cam="tilt"`, `"low"` and `"top"` fly there. */
  bindButtons(root?: ParentNode): CameraRig;
  /** The part of the ground in view, a little larger by `grow`, with `kmPerPx`: scene units per pixel. For drawing more detail as the reader zooms in. */
  viewRect(grow?: number): { x0: number; x1: number; y0: number; y1: number; kmPerPx: number };
}
/** Three camera views and the flights between them, for a flat map centered on 0 with z up. */
export declare function cameraRig(THREE: any, opts: {
  /** The camera from `mapStage()`. */
  camera: any;
  /** The controls from `mapStage()`. */
  controls: any;
  /** The stage, for `viewRect()`. */
  stage?: HTMLElement;
  /** The map's width, in scene units. */
  width: number;
  /** The map's height, in scene units. */
  height: number;
  /** How long a flight takes, in milliseconds. Default 900. */
  duration?: number;
  /** Runs when a flight starts, such as to hide a tooltip. */
  onFly?: () => void;
}): CameraRig;

/** A round white picture for `THREE.PointsMaterial`, so points are dots and not squares. `size` is in pixels, 32 unless given. Use it with `alphaTest: 0.5`. */
export declare function dotTexture(THREE: any, size?: number): any;
/** Draws a material a little nearer the camera, by 1% of its distance unless `share` says otherwise, so dots on a roof or the ground stay whole. Returns the material. */
export declare function nudgeDepth<M>(material: M, share?: number): M;

/** Reads token colors as they are now: `ground`, `line`, `ink`, `road` and `focus`, plus any you name, such as `{ tower: "--chart-1" }`. */
export declare function stageColors<K extends string>(names?: Record<K, string>): Record<K | "ground" | "line" | "ink" | "road" | "focus", string>;

/** Sets up a 3D map in a `.bb-stage`: the renderer, a lit scene, a camera with z up and the drag controls, all kept the stage's size. */
export declare function mapStage(THREE: any, OrbitControls: any, opts: {
  /** The `.bb-stage`. The canvas goes in first. */
  stage: HTMLElement;
  /** What the picture shows, for a screen reader. */
  label?: string;
  /** The camera's angle of view, in degrees. Default 35. */
  fov?: number;
  /** The nearest thing drawn, in scene units. Default 1. */
  near?: number;
  /** The farthest thing drawn. Default 20000. */
  far?: number;
  /** How close the reader can zoom. Default 12. */
  minDistance?: number;
  /** How far out the reader can zoom. Default 5000. */
  maxDistance?: number;
  /** Lets the canvas take focus, so the arrow keys pan the map. Default false. */
  keys?: boolean;
}): { renderer: any; scene: any; camera: any; controls: any; resize(): void };

export interface LabelLayer<T> {
  /** Each label's item, element and width. */
  items: { d: T; el: HTMLElement; w: number }[];
  /** Places the labels. Call it after each render. `anchor(item, v)` sets `v` to the label's point, or returns false to hide it. `hidden(item, x, y)` can say that something stands in front. */
  place(anchor: (item: T, v: any) => boolean, hidden?: (item: T, x: number, y: number) => boolean): void;
}
/** Puts a `.bb-stage__label` over points in the scene. A label that would cover an earlier one, or leave the frame, hides. */
export declare function labelLayer<T>(THREE: any, opts: {
  /** The `.bb-stage`. */
  stage: HTMLElement;
  /** The camera from `mapStage()`. */
  camera: any;
  /** What to label, the most important first. */
  items: T[];
  /** Writes the label. Without it, the item's `name`. */
  text?: (d: T) => string;
  /** When a tall tower's top is above the frame, its label sits this many pixels from the top instead of hiding. Default 0. */
  pin?: number;
}): LabelLayer<T>;

export interface DotUnit {
  /** A number of its own, such as a FIPS code. The same seed always gives the same dots. */
  seed: number;
  /** The left edge of its box, in scene units. */
  x0: number;
  /** The bottom edge. */
  y0: number;
  /** The right edge. */
  x1: number;
  /** The top edge. */
  y1: number;
  /** Its area, in square scene units. */
  area: number;
  /** Its outline, as flat lists of x, y, x, y. */
  rings: ArrayLike<number>[];
}
export interface DotGroup {
  /** How many people or things. */
  n: number;
  /** The dots' color. */
  color: string | any;
  /** Which dots end up on top: the larger, the more often. A share of the total works well. `null` puts the group at the back. */
  weight: number | null;
}
export interface DotField {
  /** The `THREE.Points`. It starts hidden: set `points.visible`. */
  points: any;
  /** How many people or things each dot stands for now. */
  readonly ppd: number;
  /** Builds again on the next update. Call it after a theme change, or when the dots come back into view. */
  reset(): void;
  /** Builds the dots when the view has moved or zoomed far enough. Call it each frame. `groups(unit)` gives a unit's groups, and a new `key` says that the groups changed. */
  update(units: DotUnit[], opts: { key?: string; groups: (u: DotUnit) => DotGroup[] }): boolean;
}
/** A dot-density map on the ground. Zoom in and each dot stands for fewer people, and every dot keeps its place. */
export declare function dotField(THREE: any, opts: {
  /** The scene from `mapStage()`. */
  scene: any;
  /** The renderer from `mapStage()`. */
  renderer: any;
  /** `rig.viewRect` from `cameraRig()`. */
  viewRect: CameraRig["viewRect"];
  /** The size of the squares the dots are made in, in scene units. Default 4. */
  cell?: number;
  /** What a dot may stand for, smallest first. Default 1, 2, 5, 10 and so on to 10,000. */
  steps?: number[];
  /** The most dots to draw. Past it, each dot stands for more. Default 450000. */
  maxDots?: number;
  /** How full the map looks: dots per pixel, on average. Default 0.12. */
  fill?: number;
  /** How far above the ground the dots sit. Default 0.1. */
  z?: number;
  /** How many layers the dots are sorted into, back to front. Default 64. */
  buckets?: number;
  /** Runs when what a dot stands for changes. Update the note under the map here. */
  onStep?: (ppd: number) => void;
}): DotField;

// Bluebonnet 1.2 · three.js helpers for 3D map stages. three and OrbitControls are passed in; this module imports only bluebonnet-report.js.

/** Ease-out cubic, for tweens. */
export declare const ease: (t: number) => number;

export interface CameraRig {
  /** tilt, low and top: functions giving [position, target] for the current aspect. */
  presets: Record<"tilt" | "low" | "top", () => [any, any]>;
  readonly flying: boolean;
  flyTo(position: any, target: any, duration?: number): void;
  fly(preset: "tilt" | "low" | "top", duration?: number): void;
  /** Jump to a preset with no tween. */
  jump(preset: "tilt" | "low" | "top"): void;
  /** Advance a flight in the frame loop, before controls.update(); true while one is under way. */
  tick(now?: number): boolean;
  /** Wire [data-cam] buttons to the presets. */
  bindButtons(root?: ParentNode): CameraRig;
  /** The ground plane in view, grown by grow, with scene units per screen pixel. */
  viewRect(grow?: number): { x0: number; x1: number; y0: number; y1: number; kmPerPx: number };
}
/** Camera presets and fly-to tweens for a map on the x–y plane (z up) centered on 0; width and height in scene units. */
export declare function cameraRig(THREE: any, opts: {
  camera: any; controls: any; stage?: HTMLElement; width: number; height: number; duration?: number; onFly?: () => void;
}): CameraRig;

/** A round white sprite for THREE.PointsMaterial({ map, alphaTest: 0.5 }). */
export declare function dotTexture(THREE: any, size?: number): any;
/** Draw a material nearer the camera by share of its distance (default 0.01), so point sprites on a surface stay whole. Returns the material. */
export declare function nudgeDepth<M>(material: M, share?: number): M;

/** Token colors as CSS strings: ground, line, ink, road and focus, plus the names given (key → custom property). */
export declare function stageColors<K extends string>(names?: Record<K, string>): Record<K | "ground" | "line" | "ink" | "road" | "focus", string>;

/** A renderer, lit scene, z-up camera and orbit controls, kept the stage's size. */
export declare function mapStage(THREE: any, OrbitControls: any, opts: {
  stage: HTMLElement; label?: string; fov?: number; near?: number; far?: number; minDistance?: number; maxDistance?: number; keys?: boolean;
}): { renderer: any; scene: any; camera: any; controls: any; resize(): void };

export interface LabelLayer<T> {
  items: { d: T; el: HTMLElement; w: number }[];
  /** anchor sets v to the label's point (false hides it); hidden(item, x, y) reports occlusion. */
  place(anchor: (item: T, v: any) => boolean, hidden?: (item: T, x: number, y: number) => boolean): void;
}
/** Screen labels over 3D points, largest first; overlapping and off-screen labels hide. */
export declare function labelLayer<T>(THREE: any, opts: { stage: HTMLElement; camera: any; items: T[]; text?: (d: T) => string; pin?: number }): LabelLayer<T>;

export interface DotUnit { seed: number; x0: number; y0: number; x1: number; y1: number; area: number; rings: ArrayLike<number>[] }
export interface DotGroup { n: number; color: string | any; weight: number | null }
export interface DotField {
  points: any;
  readonly ppd: number;
  reset(): void;
  /** Rebuild if the step, key or view moved past the built area; true when it rebuilt. */
  update(units: DotUnit[], opts: { key?: string; groups: (u: DotUnit) => DotGroup[] }): boolean;
}
/** A seeded, zoom-stable dot-density layer on the ground plane. */
export declare function dotField(THREE: any, opts: {
  scene: any; renderer: any; viewRect: CameraRig["viewRect"]; cell?: number; steps?: number[]; maxDots?: number; fill?: number; z?: number; buckets?: number;
  onStep?: (ppd: number) => void;
}): DotField;

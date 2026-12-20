// Bluebonnet 1.2 · three.js helpers for 3D map stages. three is passed in; this module imports nothing.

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

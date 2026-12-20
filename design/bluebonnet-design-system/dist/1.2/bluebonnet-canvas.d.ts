// Bluebonnet 1.2 · helpers for hand-drawn <canvas> graphics.

export declare const clamp: (x: number, a?: number, b?: number) => number;
export declare const lerp: (a: number, b: number, t: number) => number;
/** How far t is through [a, b], clamped to 0–1. */
export declare const ramp: (t: number, a: number, b: number) => number;
/** Smoothstep, input clamped to 0–1. */
export declare const smooth: (x: number) => number;
export declare const easeOut: (x: number) => number;
export declare const easeInOut: (x: number) => number;
/** Eased progress through [a, b]. */
export declare const span: (t: number, a: number, b: number, ease?: (x: number) => number) => number;

/** A hex color at alpha a (clamped), as rgba(). */
export declare function rgba(hex: string, a?: number): string;

export interface CanvasColors {
  surface: string; raised: string; sunken: string; line: string; lineStrong: string; ink: string; muted: string;
  blue: string; blueDeep: string; blueSoft: string; onBlue: string; paint: string; fire: string; onFire: string; wine: string;
  success: string; successSoft: string; warning: string; danger: string; dangerSoft: string;
  dark: boolean;
  fonts: { display: string; body: string; mono: string };
}
/** Read the color and font tokens into target (call again after a theme change). */
export declare function canvasColors<T extends object = {}>(target?: T): T & CanvasColors;
export declare function canvasFont(ctx: CanvasRenderingContext2D, size: number, weight?: number, fam?: "display" | "body" | "mono"): void;
export declare function canvasText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, opts?: {
  size?: number; weight?: number; fam?: "display" | "body" | "mono"; color?: string; align?: CanvasTextAlign;
  base?: CanvasTextBaseline; spacing?: number; halo?: string; haloWidth?: number;
}): void;

export interface CanvasStage {
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D;
  /** Pixel density, the box in CSS px, CSS px per design unit, the design space's offset, and scale × dpr. */
  dpr: number; w: number; h: number; scale: number; ox: number; oy: number; k: number;
  X(x: number): number; Y(y: number): number;
  measure(): CanvasStage;
  resize(): void;
}
/** Keep a canvas sized and sharp, with a width × height design space fitted in it. */
export declare function canvasStage(canvas: HTMLCanvasElement, opts: {
  width: number; height?: number; fit?: "contain" | "width"; maxDpr?: number; extra?: HTMLCanvasElement[];
  observe?: Element; onResize?: (stage: CanvasStage) => void;
}): CanvasStage;

/** #t=95 or ?t=95 seeks a player() timeline; ?frame adds frameClass to <html>. Returns the time or null. */
export declare function seekFromURL(player: { seek(t: number): void }, opts?: { param?: string; frameClass?: string | null }): number | null;

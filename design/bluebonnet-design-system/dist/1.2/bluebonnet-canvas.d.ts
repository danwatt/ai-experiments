// Bluebonnet 1.2 · helpers for hand-drawn <canvas> graphics.

/** Keeps x between a and b, which are 0 and 1 unless given. */
export declare const clamp: (x: number, a?: number, b?: number) => number;
/** The value t of the way from a to b. */
export declare const lerp: (a: number, b: number, t: number) => number;
/** How far t is through the time from a to b: 0 before, 1 after. */
export declare const ramp: (t: number, a: number, b: number) => number;
/** Eases in and out, softly. Takes and gives 0 to 1. */
export declare const smooth: (x: number) => number;
/** Starts fast and lands gently. */
export declare const easeOut: (x: number) => number;
/** Eases in and out, more sharply than `smooth`. For camera moves. */
export declare const easeInOut: (x: number) => number;
/** `ramp` with an ease on it, `smooth` unless given. `span(t, 2, 3)` is 0 until 2 seconds in and 1 from 3. */
export declare const span: (t: number, a: number, b: number, ease?: (x: number) => number) => number;

/** A hex color such as a token, made see-through: `rgba(C.blue, .25)`. */
export declare function rgba(hex: string, a?: number): string;

export interface CanvasColors {
  /** `surface`, the page. */
  surface: string;
  /** `surface-raised`, for cards. */
  raised: string;
  /** `surface-sunken`, the player's stage. */
  sunken: string;
  /** `line`. */
  line: string;
  /** `line-strong`. */
  lineStrong: string;
  /** `ink`, for text. */
  ink: string;
  /** `ink-muted`, for quiet text. */
  muted: string;
  /** `bluebonnet`. */
  blue: string;
  /** `bluebonnet-deep`. */
  blueDeep: string;
  /** `bluebonnet-soft`. */
  blueSoft: string;
  /** `on-bluebonnet`, for text on blue. */
  onBlue: string;
  /** `paintbrush`. */
  paint: string;
  /** `firewheel`. */
  fire: string;
  /** `on-firewheel`, for text on it. */
  onFire: string;
  /** `winecup`. */
  wine: string;
  /** `success`. */
  success: string;
  /** `success-soft`. */
  successSoft: string;
  /** `warning`. */
  warning: string;
  /** `danger`. */
  danger: string;
  /** `danger-soft`. */
  dangerSoft: string;
  /** Whether the page is in a dark theme. */
  dark: boolean;
  /** The three font stacks. `body` is the interface face. */
  fonts: { display: string; body: string; mono: string };
}
/** Reads the color and font tokens as they are now. Pass the same object after a theme change to fill it again. */
export declare function canvasColors<T extends object = {}>(target?: T): T & CanvasColors;
/** Sets `ctx.font` from the font tokens. Call it before `measureText()`. */
export declare function canvasFont(ctx: CanvasRenderingContext2D, size: number, weight?: number, fam?: "display" | "body" | "mono"): void;
/** Draws one line of text. */
export declare function canvasText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, opts?: {
  /** The size, in the units being drawn in. Default 13. */
  size?: number;
  /** The weight. Default 400. */
  weight?: number;
  /** The face. `"body"` is the interface face. Default `"body"`. */
  fam?: "display" | "body" | "mono";
  /** The color. Default `ink`. */
  color?: string;
  /** Which part of the text sits at x. Default `"left"`. */
  align?: CanvasTextAlign;
  /** Which part sits at y. Default `"alphabetic"`. */
  base?: CanvasTextBaseline;
  /** Letter spacing, in pixels. */
  spacing?: number;
  /** A color drawn behind the letters, so a label reads over lines and fills. Use the color of the ground. */
  halo?: string;
  /** How wide the halo is. Default 4. */
  haloWidth?: number;
}): void;

/** Traces points as the current path. Fill or stroke it next. */
export declare function canvasPath(ctx: CanvasRenderingContext2D, pts: [number, number][], opts?: {
  /** Join the last point to the first. Default false. */
  closed?: boolean;
  /** Turns each point into a place on the canvas, such as a map view. */
  at?: (p: [number, number]) => [number, number];
}): void;
/** Draws a circle: filled, outlined or both. */
export declare function canvasDot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, opts?: {
  /** The fill color. */
  fill?: string;
  /** The outline color. */
  stroke?: string;
  /** How wide the outline is. Default 2. */
  lineWidth?: number;
}): void;
/** Draws a straight line from a to b. */
export declare function canvasLine(ctx: CanvasRenderingContext2D, a: [number, number], b: [number, number], opts?: {
  /** The color. Default `ink`. */
  stroke?: string;
  /** The width. Default 1. */
  width?: number;
  /** Lengths of dash and gap, such as `[4, 4]`. */
  dash?: number[];
}): void;
/** Draws a rounded card with a border and the shadow token, darker in a dark theme. */
export declare function canvasCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, opts?: {
  /** The corner radius. Default 8. */
  radius?: number;
  /** The fill. `null` leaves it out. Default `raised`. */
  fill?: string | null;
  /** The border. `null` leaves it out. Default `line`. */
  stroke?: string | null;
  /** Whether it casts a shadow. Default true. */
  shadow?: boolean;
  /** Scales the radius, border and shadow. Default 1. */
  k?: number;
}): void;
export interface PanelRow {
  /** The text. Leave it out for a gap. */
  t?: string;
  /** Its size. Default 13. */
  size?: number;
  /** Its weight. Default 400. */
  weight?: number;
  /** Its face. Default `"body"`. */
  fam?: "display" | "body" | "mono";
  /** Its color. Default `ink`. */
  color?: string;
  /** The height of the row. Without one, 1.55 times the size. */
  lh?: number;
  /** How far in it starts. */
  indent?: number;
  /** How solid it is, from 0 to 1, to fade in one row. Default 1. */
  a?: number;
  /** A value at the right edge. */
  right?: string;
  /** The value's weight. Default 600. */
  rweight?: number;
  /** The value's face. Without one, the row's. */
  rfam?: "display" | "body" | "mono";
  /** The value's color. Without one, the row's. */
  rcolor?: string;
}
/** Draws a card of text rows and returns its height. */
export declare function canvasPanel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, rows: PanelRow[], opts?: {
  /** Fades the whole panel, from 0 to 1. Default 1. */
  alpha?: number;
  /** Scales everything but the place and the width. Default 1. */
  k?: number;
  /** The space inside the edge. Default 14. */
  pad?: number;
  /** The corner radius. Default 8. */
  radius?: number;
  /** The border color. Default `line`. */
  border?: string;
}): number;
/** Draws a status: a dot and a word on a soft ground, centered on the point. */
export declare function canvasPill(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, opts?: {
  /** What it means. Default `"neutral"`. */
  tone?: "danger" | "success" | "neutral" | "blue";
  /** The size of the text. Default 20. */
  size?: number;
  /** Fades it, from 0 to 1. Default 1. */
  alpha?: number;
}): void;

export interface Bounds {
  /** The left edge. */
  x0: number;
  /** The top edge, when y runs down. */
  y0: number;
  /** The right edge. */
  x1: number;
  /** The bottom edge. */
  y1: number;
  /** The center, across. */
  cx: number;
  /** The center, down. */
  cy: number;
  /** The width. */
  w: number;
  /** The height. */
  h: number;
}
export interface View {
  /** The point of the map at the middle of the view, across. */
  cx: number;
  /** The same, down. */
  cy: number;
  /** The scale. */
  s: number;
  /** Where that point lands on the stage, across. */
  ox: number;
  /** The same, down. */
  oy: number;
}
/** The box around a list of `[x, y]` points. */
export declare function bounds(pts: Iterable<[number, number]>): Bounds;
/** A view that fits a box into the rectangle `[left, top, right, bottom]` of the stage, centered. */
export declare function fitView(b: Bounds, rect: [number, number, number, number], opts?: {
  /** The largest scale allowed, so a small place doesn't fill the stage. */
  max?: number;
}): View;
/** A view partway between two others. Ease `t` first for a camera move. */
export declare const lerpView: (a: View, b: View, t: number) => View;
/** Turns a view into a function from map points to stage points. */
export declare const project: (v: View) => (p: [number, number]) => [number, number];

export interface CanvasStage {
  /** The canvas. */
  canvas: HTMLCanvasElement;
  /** Its drawing context. */
  ctx: CanvasRenderingContext2D;
  /** Screen pixels per CSS pixel. */
  dpr: number;
  /** The canvas's width, in CSS pixels. */
  w: number;
  /** Its height, in CSS pixels. */
  h: number;
  /** CSS pixels per design unit. */
  scale: number;
  /** Where the design space starts, across, in CSS pixels. */
  ox: number;
  /** The same, down. */
  oy: number;
  /** Screen pixels per design unit. */
  k: number;
  /** Turns a design x into CSS pixels. */
  X(x: number): number;
  /** Turns a design y into CSS pixels. */
  Y(y: number): number;
  /** Measures the canvas again. It runs by itself when the box changes size. */
  measure(): CanvasStage;
  /** Measures, then calls `onResize`. */
  resize(): void;
}
/** Keeps a canvas the size of its box and sharp on any screen, with a design space of fixed size fitted inside. */
export declare function canvasStage(canvas: HTMLCanvasElement, opts: {
  /** The width of the design space, in units of your choice. */
  width: number;
  /** Its height. Leave it out to scale by the width alone. */
  height?: number;
  /** `"contain"` keeps the whole space in view, centered. `"width"` fills the width, from the top left. Default `"contain"`. */
  fit?: "contain" | "width";
  /** The most screen pixels per CSS pixel, to save work on dense screens. Default 2. */
  maxDpr?: number;
  /** Other canvases to keep at the same size, such as buffers. */
  extra?: HTMLCanvasElement[];
  /** The element whose size to watch. Without one, the canvas. */
  observe?: Element;
  /** Runs when the size changes and once the web fonts load. Draw again here. */
  onResize?: (stage: CanvasStage) => void;
}): CanvasStage;

/** Opens a player at the time in the address: `#t=95` or `?t=95` is 1:35, paused. Returns the time, or null. */
export declare function seekFromURL(player: {
  /** `player()` has this. Anything else that can go to a time in seconds works too. */
  seek(t: number): void;
}, opts?: {
  /** The name to look for in the address. Default `"t"`. */
  param?: string;
  /** With `?frame` in the address, `<html>` gets this class, for a page that shows only the stage in a screenshot. `null` turns it off. Default `"frame-only"`. */
  frameClass?: string | null;
}): number | null;

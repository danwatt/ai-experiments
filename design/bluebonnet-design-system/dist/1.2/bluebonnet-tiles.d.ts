// Types for bluebonnet-tiles.js (Bluebonnet 1.2): MapLibre and Leaflet base layers in the map-* tokens.

/** OpenFreeMap's Positron style URL, the default that maplibreStyle() recolors. */
export declare const OPENFREEMAP: string;

/** The current theme's base-map colors as rgb() strings, for MapLibre paint properties. */
export interface TileColors {
  land: string; landAlt: string; building: string;
  water: string; waterLabel: string;
  road: string; roadMinor: string; roadPath: string; casing: string; rail: string;
  boundary: string; label: string; place: string; halo: string;
}
export declare function tileColors(el?: Element): TileColors;

/** Fetch an OpenMapTiles style (OpenFreeMap Positron by default) and recolor it with the map tokens. */
export declare function maplibreStyle(opts?: { url?: string; el?: Element }): Promise<object>;

/** Call fn when the theme changes (OS setting or data-theme on <html>). Returns a function that stops. */
export declare function onThemeChange(fn: () => void): () => void;

/** Recolor a MapLibre map's base layers on theme changes; onChange gets the new colors for your own layers. */
export declare function followTheme(map: any, opts?: { el?: Element; onChange?: (colors: TileColors) => void }): () => void;

/** Esri light or dark gray canvas tiles for Leaflet, labels in a pane above your layers, swapped with the theme. */
export declare function leafletTiles(L: any, map: any, opts?: { labels?: boolean; maxZoom?: number; el?: Element }):
  { base: any; labels: any | null; stop(): void };

/** A Leaflet map with leafletTiles(), quarter-step zoom and scroll-zoom only after a click. null (and a note in el) without L. */
export declare function leafletMap(L: any, el: HTMLElement | string, opts?: {
  /** A click on the map itself, not on a point. */
  onBlankClick?: (e: any) => void;
  tiles?: boolean; labels?: boolean;
  /** HTML for the note when Leaflet didn't load. */
  fallback?: string;
  [option: string]: unknown;
}): { map: any; tiles: { base: any; labels: any | null; stop(): void } | null } | null;

export interface OutlineShape { geometry: object; /** a color or token */ color?: string; /** strong outline; default true */ on?: boolean }
/** Outlines into a layer group (cleared first); returns the bounds of the "on" shapes, or null. */
export declare function leafletOutlines(L: any, group: any, shapes: OutlineShape[], opts?: { style?: (shape: OutlineShape) => object }): any | null;

/** Circle markers into a layer group (cleared first), with a floating tip, a pick, and an ink ring on the selected one. */
export declare function leafletPoints<P>(L: any, group: any, items: P[], opts?: {
  id?: (d: P) => string | number;
  latLng?: (d: P) => [number, number];
  radius?: (d: P) => number;
  /** A color or token. */
  fill?: (d: P) => string;
  selected?: (d: P) => boolean;
  /** HTML for the floating .bb-tip. */
  tip?: (d: P) => string;
  /** A floatingTip() to share; default one for the page. */
  floating?: { show(html: string, x: number, y: number): void; move(x: number, y: number): void; hide(): void };
  onPick?: (d: P) => void;
  opacity?: number;
}): { markers: Record<string, any>; tip: unknown };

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

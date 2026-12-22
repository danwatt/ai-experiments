// Types for bluebonnet-tiles.js (Bluebonnet 1.2): MapLibre and Leaflet base layers in the map-* tokens.

/** The address of OpenFreeMap's Positron style, which `maplibreStyle()` recolors unless you give another. */
export declare const OPENFREEMAP: string;

/** The colors of the base layer, as `rgb()` text. */
export interface TileColors {
  /** `map-land`. Also right for a halo or an outline around your own marks. */
  land: string;
  /** Parks, woods and built-up ground: a shade off the land. */
  landAlt: string;
  /** Buildings. */
  building: string;
  /** `map-water`. */
  water: string;
  /** Names of rivers and lakes. */
  waterLabel: string;
  /** `map-road`: main roads. */
  road: string;
  /** Minor roads and tunnels. */
  roadMinor: string;
  /** Paths. */
  roadPath: string;
  /** The edges of roads. */
  casing: string;
  /** Railways. */
  rail: string;
  /** `map-boundary`: borders. */
  boundary: string;
  /** `map-label`: street names and other small text. */
  label: string;
  /** Names of cities, towns and countries, in ink. */
  place: string;
  /** The halo behind text: the land color, slightly see-through. */
  halo: string;
}
/** The base map's colors in the current theme, for MapLibre, which can't read CSS variables. Pass an element to read the theme there. */
export declare function tileColors(el?: Element): TileColors;

/** Fetch a MapLibre style and recolor it with the `map-*` tokens. Wait for it and pass it as `style` to `new maplibregl.Map()`. */
export declare function maplibreStyle(opts?: {
  /** A style built on the OpenMapTiles layers. Default `OPENFREEMAP`. */
  url?: string;
  /** Where to read the tokens. The page's root element unless you say. */
  el?: Element;
}): Promise<object>;

/** Call fn when the theme changes (OS setting or data-theme on <html>). Returns a function that stops. */
export declare function onThemeChange(fn: () => void): () => void;

/** Recolor a MapLibre map's base layers whenever the theme or palette changes. Returns a function that stops it. */
export declare function followTheme(map: any, opts?: {
  /** Where to read the tokens. The page's root element unless you say. */
  el?: Element;
  /** Called with the new colors, to recolor your own layers. */
  onChange?: (colors: TileColors) => void;
}): () => void;

/** Put Esri's light or dark gray tiles under a Leaflet map you made, and swap them with the theme. Returns the two tile layers and `stop()`. */
export declare function leafletTiles(L: any, map: any, opts?: {
  /** Place names, in a layer above yours. Default true. */
  labels?: boolean;
  /** The closest zoom the tiles go to. Default 16. */
  maxZoom?: number;
  /** Where to read the theme. The page's root element unless you say. */
  el?: Element;
}): { base: any; labels: any | null; stop(): void };

/** A Leaflet map with gray tiles, quarter-step zoom, and scroll-wheel zoom only after a click. `el` is an element or its id. Other options go to `L.map()`. When Leaflet didn't load it writes a note in the box and returns null. */
export declare function leafletMap(L: any, el: HTMLElement | string, opts?: {
  /** Called for a click on the map itself, not on a point. */
  onBlankClick?: (e: any) => void;
  /** Add `leafletTiles()`. Default true. */
  tiles?: boolean;
  /** Place names above your layers. Default true. */
  labels?: boolean;
  /** HTML for the note when Leaflet didn't load. */
  fallback?: string;
  [option: string]: unknown;
}): { map: any; tiles: { base: any; labels: any | null; stop(): void } | null } | null;

/** One outline for `leafletOutlines()`. */
export interface OutlineShape {
  /** A GeoJSON Polygon or MultiPolygon. */
  geometry: object;
  /** A color or a token such as `"var(--chart-2)"`. Muted ink unless you say. */
  color?: string;
  /** Draw it strong, with a faint fill. False draws it thin and faded. Default true. */
  on?: boolean;
}
/** Draw outlines into a layer group, clearing it first. They never take the pointer. Returns the bounds of the strong ones for `fitBounds()`, or null. */
export declare function leafletOutlines(L: any, group: any, shapes: OutlineShape[], opts?: {
  /** Leaflet path options to add or change for a shape. */
  style?: (shape: OutlineShape) => object;
}): any | null;

/** Draw circles into a layer group, clearing it first, in the order given. Returns the markers by id, and the tip. */
export declare function leafletPoints<P>(L: any, group: any, items: P[], opts?: {
  /** The point's id. Its `id` unless you say. */
  id?: (d: P) => string | number;
  /** Latitude, then longitude. The point's `lat` and `lon` unless you say. */
  latLng?: (d: P) => [number, number];
  /** Radius in px. 5 unless you say. */
  radius?: (d: P) => number;
  /** A color or a token. `chart-1` unless you say. */
  fill?: (d: P) => string;
  /** Whether a point is the picked one: it gets an ink ring and comes to the front. */
  selected?: (d: P) => boolean;
  /** HTML for the tip. `tipHTML()` writes it. */
  tip?: (d: P) => string;
  /** A `floatingTip()` to share with the rest of the page. */
  floating?: { show(html: string, x: number, y: number): void; move(x: number, y: number): void; hide(): void };
  /** Called when someone clicks a point. The click doesn't reach the map. */
  onPick?: (d: P) => void;
  /** How solid the fill is, 0 to 1. Default 0.9. */
  opacity?: number;
}): { markers: Record<string, any>; tip: unknown };

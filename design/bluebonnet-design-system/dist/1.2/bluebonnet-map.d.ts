// Types for bluebonnet-map.js and maps/*.js (Bluebonnet 1.2). Plain ES module.

/** The constants a base map was drawn with, for `project()`. */
export interface MapProjection {
  /** Albers equal-area, the only one Bluebonnet's maps use. */
  type: "albers";
  /** Standard parallels, degrees. */
  parallels: [number, number];
  /** Center [longitude, latitude], degrees. */
  origin: [number, number];
  /** Left edge of the map, in projected units. */
  x0: number;
  /** Top edge of the map, in projected units. */
  y0: number;
  /** Map units per projected unit. */
  k: number;
  /** Parts drawn to their own scale, such as Alaska, and the `[west, south, east, north]` each covers. */
  insets?: (MapProjection & { bounds: [number, number, number, number] })[];
}

/** A base map file, such as `maps/texas.js`. The scripts in `maps/` build them. */
export interface BaseMapData {
  /** What the map shows. Names the map when you give no label. */
  name: string;
  /** The map's size in map units, as an SVG viewBox. */
  viewBox: string;
  /** How longitude and latitude become map units. A tile layout has none, so `project()` doesn't work on one. */
  proj?: MapProjection;
  /** The state or county outline, as SVG path data. */
  outline?: string;
  /** Set when the areas are the tiles of a layout. */
  shape?: "square" | "hex" | "circle";
  /** The lines around groups of tiles, as SVG path data. */
  borders?: string;
  /** Whether a tile layout writes ids on its tiles. */
  labels?: boolean;
  /** Counties by FIPS code (texas.js, dfw.js): name, path data and a point for a label. */
  counties?: Record<string, { name: string; d: string; x: number; y: number }>;
  /** States by postal code (us.js), or school districts by Census GEOID, which is also the NCES id (tarrant.js). w is the room for a label. share is the part of the district inside the county. */
  areas?: Record<string, { name: string; d: string; x: number; y: number; w?: number; share?: number }>;
  /** Limited-access highways (i) and other main highways (us), as SVG path data. */
  roads?: { i: string; us: string };
  /** Water as SVG path data. The Gulf and lakes are shapes, rivers are lines. */
  water?: { gulf?: string; lakes?: string; rivers?: string };
  /** Name, x, y, population, tier and side. Tier 1 is named on phones, 2 on wider maps, 3 is a dot. Side "w" puts the name left of the dot. Population is null in tarrant.js and dfw.js. */
  cities: [string, number, number, number | null, 1 | 2 | 3, ("w" | undefined)?][];
  /** ICAO id, name, x, y and runways (dfw.js). A runway is its two ends, each a number and x, y, the low-numbered end first. */
  airports?: [string, string, number, number, [string, number, number, string, number, number][]][];
}

/** A tile layout, such as `squares` or `hexes` from `maps/tiles/us.js`: one equal tile per place. `basemap()` and `choropleth()` take one in place of a base map. */
export interface TileLayout {
  /** What the map shows. Names the map when you give no label. */
  name: string;
  /** Squares, or hexes with a point at the top. */
  shape: "square" | "hex";
  /** Each area by id: its name, column and row, from 0, or its name and a list of `[column, row]` for an area of several tiles. Odd rows of hexes sit half a tile to the right. */
  tiles: Record<string, [name: string, column: number, row: number] | [name: string, cells: [number, number][]]>;
  /** Names of groups, such as `{ TX: "Texas" }`. A line goes around the tiles whose id is `TX` or starts with `TX-`, and `labels` gets the group's id. */
  groups?: Record<string, string>;
  /** Write each tile's id on it unless the page says otherwise. On in `us.js`. */
  labels?: boolean;
  /** Cities to help readers find their place: name, the tile's id, population, tier and side. */
  cities?: [string, string, number | null, 1 | 2 | 3, ("w" | undefined)?][];
}
/** A tile layout as base map data, for the middle of each tile in map units. `basemap()` and `choropleth()` call it for you. A tile is 100 units wide. */
export declare function tileBase(layout: TileLayout): BaseMapData;

export interface SizedBaseOptions {
  /** A circle or a square for each area. Default "circle". */
  shape?: "circle" | "square";
  /** The share of the map's box the shapes cover. Raise it for bigger shapes that move farther from their places. Default 0.32. */
  fill?: number;
  /** Space between shapes, as a share of the map's width. Default 0.004. */
  gap?: number;
  /** Write ids on the shapes with room for them. On when the base map does. */
  labels?: boolean;
}
/** A base map or tile layout redrawn with a circle or square per area, its size set by a value, near its true place. Give the result to `choropleth()` or `basemap()`. Areas with no value are left out. */
export declare function sizedBase(base: BaseMapData | TileLayout, values: Record<string, number> | ((id: string) => number | null | undefined), opts?: SizedBaseOptions): BaseMapData & {
  /** Half the width of the shape for a value, in map units. Divide by `map.scale()` for pixels in a legend. */
  radius(value: number): number;
};

export interface TileLinesOptions {
  /** One scale for every tile, so heights compare. False gives each tile its own low and high, so only shapes do. Default true. */
  shared?: boolean;
  /** The bottom of the scale. The lowest value unless you say. */
  min?: number;
  /** The top of the scale. The highest value unless you say. */
  max?: number;
  /** A color, or a function of the id. Default `var(--chart-1)`. */
  color?: string | ((id: string) => string);
  /** Fill under the line. Start the scale at 0 with it. Default false. */
  area?: boolean;
  /** The index of a point to mark on every line, such as the month a slider is on. */
  at?: number;
  /** A level to draw across every tile. */
  ref?: number;
}
/** Draw a small line in every tile of a map made from a layout. Series are lists of numbers by id; null leaves a gap. Call it again to redraw. */
export declare function tileLines(map: BaseMap, series: Record<string, (number | null)[]> | ((id: string) => (number | null)[] | undefined), opts?: TileLinesOptions): void;

export interface BaseMapOptions {
  /** Words on each tile of a tile layout: a function of the id that returns a string, or two for a second line such as the value. True writes the id, false nothing. It runs again on every fill. */
  labels?: boolean | ((id: string) => string | [string, string] | null);
  /** The id of the element that names the map: the figure's title. */
  labelledby?: string;
  /** The map's name for screen readers, when there's no title to point at. Default is the file's `name`. */
  label?: string;
  /** HTML for the tip over an area or a mark with a `data-id`: `tipHTML()` writes it. Return "" for none. */
  tip?: (id: string, target: Element) => string;
  /** Called with the id when someone clicks or taps an area, or a mark with a `data-id`. */
  onPick?: (id: string, target: Element, event: MouseEvent) => void;
  /** Whether areas answer `tip` and `onPick`, with a pointer and an outline. On when you give either. Set false to keep areas plain while marks with a `data-id` still answer. */
  interactive?: boolean;
  /** Interstates and U.S. highways. "strong" draws them dark, for light or mid-tone fills that hide the quiet ones. Default true. */
  roads?: boolean | "strong";
  /** Name cities up to one tier and draw dots up to another; false hides them all. Default { label: 2, dots: 3 }. */
  cities?: false | { label?: 0 | 1 | 2 | 3; dots?: 0 | 1 | 2 | 3 };
  /** The Gulf, under the areas, and lakes and rivers, over them. Turn one off with `{ rivers: false }`, or all with false. All on by default. */
  water?: false | { gulf?: boolean; lakes?: boolean; rivers?: boolean };
  /** Draw city names above the marks in `map.over`. Default false. */
  citiesOver?: boolean;
  /** Let the reader zoom and pan: true, or `mapZoom()`'s options. Zooming in also names more cities. Default false. */
  zoom?: boolean | MapZoomOptions;
}

/** What `basemap()` returns. */
export interface BaseMap {
  /** The box you passed in. */
  el: HTMLElement;
  /** The SVG inside it. */
  svg: SVGSVGElement;
  /** The map file you passed in. For a tile layout, what `tileBase()` made of it. */
  data: BaseMapData;
  /** Area paths by id. */
  paths: Map<string, SVGPathElement>;
  /** Zoom and pan, from `mapZoom()`. Null unless the zoom option is on. */
  zoom: MapZoom | null;
  /** Layer for marks below the city names. */
  under: SVGGElement;
  /** Layer for marks above the city names. */
  over: SVGGElement;
  /** Color every area. Null or undefined leaves the land color and adds `.is-nodata`. */
  fill(colors: ((id: string) => string | null | undefined) | Record<string, string | null | undefined>): void;
  /** Outline one area or several; null clears. `--bb-map-selected` sets the color. */
  select(ids: string | string[] | null): void;
  /** Longitude and latitude to map units. */
  project(lon: number, lat: number): [number, number];
  /** The same as the `pin()` export. */
  pin: typeof pin;
  /** Map units per screen pixel, at the current size and zoom. */
  scale(): number;
}

/** Draw a base map into an element: areas, outline, highways, water and city names. Replaces what's there. */
export declare function basemap(el: HTMLElement, data: BaseMapData | TileLayout, opts?: BaseMapOptions): BaseMap;

export interface MapZoomOptions {
  /** How far in the map goes: 8 shows an eighth of its width. Default 8. */
  max?: number;
  /** How far past its edges the map may go once zoomed in, as a share of its size. Use it when an area at the edge should sit in the middle. Default 0. */
  margin?: number;
  /** Show the zoom in, zoom out and reset buttons. Set false when the page has its own. Default true. */
  controls?: boolean;
  /** One finger moves the map once it's zoomed in. Set false for a map that starts zoomed in, so a swipe on a phone still scrolls the page; two fingers then move it. Default true. */
  oneFinger?: boolean;
  /** Called as the map moves. level is 1 for the whole map, view is `[x, y, width, height]` in map units, and moving is false once a move has finished. */
  onZoom?: (state: { level: number; view: [number, number, number, number]; moving: boolean }) => void;
}
/** What `mapZoom()` returns, and what `map.zoom` is. */
export interface MapZoom {
  /** How far in the map is. 1 is the whole map. */
  readonly level: number;
  /** The part in view, `[x, y, width, height]` in map units. */
  readonly view: [number, number, number, number];
  /** Zoom to an area or a mark by its `data-id`, an element, a point `[x, y]`, a box `[x0, y0, x1, y1]`, or a list of ids or elements. pad is the share of the view to keep clear on each side (0.1), max how far in to go, and `animate: false` jumps. Returns false when it finds nothing. */
  zoomTo(target: string | Element | Array<string | Element> | [number, number] | [number, number, number, number], opts?: { pad?: number; max?: number; animate?: boolean }): boolean;
  /** Zoom in by a factor, or out with one under 1. */
  zoomBy(factor: number, opts?: { animate?: boolean }): void;
  /** Back to the whole map. */
  reset(opts?: { animate?: boolean }): void;
  /** Take the zoom off the map: its buttons, listeners and tab stop. */
  stop(): void;
}
/** Zoom and pan for an SVG map you drew yourself. `basemap()` calls it when its `zoom` option is on. Give the SVG its `viewBox` first. */
export declare function mapZoom(svg: SVGSVGElement, opts?: MapZoomOptions & {
  /** The box that holds the buttons and takes the keys. Default is the SVG's parent. */
  frame?: HTMLElement;
  /** Move this `<g>` and leave the viewBox alone, so what sits outside the group stays put. */
  layer?: SVGGElement | null;
}): MapZoom;

/** Longitude and latitude to map units, `[x, y]`, on a base map drawn with `proj`. The same as `map.project()`, for when there is no map yet. */
export declare function project(proj: MapProjection, lon: number, lat: number): [number, number];

/** SVG text for a mark at x, y that keeps its screen size. Draw `inner` in screen pixels around 0,0. `attrs` go on the outer group: `'data-id="48453"'`. */
export declare function pin(x: number, y: number, inner: string, attrs?: string): string;

export interface BinOptions {
  /** Number of steps. Ignored when you give breaks. Default 7. */
  n?: number;
  /** "quantile" puts about as many areas in each step. "equal" makes the steps equally wide. Default "quantile". */
  method?: "quantile" | "equal";
  /** Your own cut points: one fewer than the number of steps. A value on a break goes in the step above it. */
  breaks?: number[];
  /** "sequential" is the `chart-seq` ramp, low to high. "diverging" is `chart-div`, two hues with gray between. Default "sequential". */
  scheme?: "sequential" | "diverging";
  /** The middle of a diverging scale with equal steps. Default 0. */
  center?: number;
  /** Flip the colors. Default false. */
  reverse?: boolean;
  /** Round computed breaks to two significant figures. Default true. */
  round?: boolean;
}

/** What `bins()` returns. */
export interface Bins {
  /** The cut points, low to high. */
  breaks: number[];
  /** One color for each step, low to high. */
  colors: string[];
  /** How many steps there are. */
  n: number;
  /** Step index, or −1 for a missing value. */
  index(v: number | null | undefined): number;
  /** Step color, or null for a missing value. */
  color(v: number | null | undefined): string | null;
}

/** Sort values into colored steps. Pass every value the map shows, or `[]` with your own `breaks`. */
export declare function bins(values: Array<number | null | undefined>, opts?: BinOptions): Bins;

/** What `continuous()` returns. */
export interface Continuous {
  /** The two ends you gave. */
  domain: [number, number];
  /** The color for a value, or null for a missing one. It follows the theme by itself. */
  color(v: number | null | undefined): string | null;
  /** CSS linear-gradient of the ramp, for the legend. */
  gradient: string;
  /** The ends, plus 0 when diverging: legend ticks. */
  ticks: number[];
}

/** A ramp that blends instead of stepping. Values outside the domain take the end colors. */
export declare function continuous(domain: [number, number], opts?: {
  /** The `chart-seq` ramp or `chart-div`. Default "sequential". */
  scheme?: "sequential" | "diverging";
  /** Flip the colors. Default false. */
  reverse?: boolean;
  /** Your own color for the low end, instead of a scheme. */
  from?: string;
  /** Your own color for the high end. */
  to?: string;
  /** Your own color for 0, between from and to. */
  mid?: string;
  /** With your own colors: how much of the end color shows at the near end and at the far end. Default [0, 1]. */
  mix?: [number, number];
  /** With mid: scale each side of 0 by its own end of the domain. Default false. */
  split?: boolean;
  /** With from and to: space the ramp by powers of ten. Default false. */
  log?: boolean;
}): Continuous;

export interface RampLegendOptions {
  /** The measure and its unit. */
  title?: string;
  /** Steps from bins(). */
  bins?: Bins;
  /** A gradient from continuous(). */
  continuous?: Continuous;
  /** Writes the numbers at the breaks and ticks. Default String. */
  format?: (v: number) => string;
  /** Where a continuous legend has numbers. Both ends and the middle, unless you say. */
  ticks?: number[];
  /** Labels for the two ends of a stepped legend, e.g. ["0", "5K+"]. */
  ends?: [string, string];
  /** Label for the no-data swatch; false leaves it out. Default "No data". */
  noData?: string | false;
}

/** Draw the legend of a shaded map: the steps or the gradient, the numbers at the breaks, and a swatch for missing values. */
export declare function rampLegend(el: HTMLElement, opts?: RampLegendOptions): HTMLElement;

export interface MarkerLegendOptions {
  /** What the markers show. */
  title?: string;
  /** One dot for each color. An item's own r wins over the shared one. */
  items?: { label: string; color: string; r?: number }[];
  /** Radius of the item dots in px. Pass the map's own. Default 5. */
  r?: number;
  /** Nested circles, for markers sized by a value. Give the values to show, the map's radius function `r`, and optionally a title, a number format and a fill color. Without a color the circles are outlines. */
  sizes?: {
    title?: string;
    values: number[];
    r: (value: number) => number;
    format?: (value: number) => string;
    color?: string;
  };
  /** Lay the colors out in a row instead of a column. Default false. */
  row?: boolean;
}
/** Draw the legend of a map of points: a dot for each color, and nested circles for sizes. */
export declare function markerLegend(el: HTMLElement, opts?: MarkerLegendOptions): HTMLElement;

/** What `mapPanel()` returns. */
export interface MapPanel {
  /** The element you passed in. */
  el: HTMLElement;
  /** The part that holds your HTML, beside the close button. */
  body: HTMLElement;
  /** Show the summary, in place. Lowers the sheet and doesn't call `onClose`. */
  show(html?: string): void;
  /** Show a pick: in place on a wide screen, as a sheet on a narrow one. The sheet comes up only right after a tap or a key press, so a pick from the URL doesn't cover the page. */
  open(html?: string): void;
  /** Lower the sheet and call `onClose`. The close button and Escape do this. */
  close(): void;
  /** Show html for a pick, or the summary when key is null. The same key again updates in place, so a year change doesn't move the sheet. */
  set(html: string, key?: string | number | null): void;
  /** Whether a pick is showing. */
  readonly isOpen: boolean;
}

/** The details beside a map in a `.bb-mapgrid`. On a narrow screen a pick comes up as a sheet at the bottom. */
export declare function mapPanel(el: HTMLElement, opts?: {
  /** Called by the close button and Escape. Clear the pick here. */
  onClose?: () => void;
  /** Name of the close button. Default "Close". */
  closeLabel?: string;
  /** Show the close button beside a pick on wide screens too. Default false. */
  desktopClose?: boolean;
}): MapPanel;

export interface ChoroplethOptions extends BaseMapOptions {
  /** Each area's value: a function of the id, or an object of ids and values. */
  value?: ((id: string) => number | null | undefined) | Record<string, number | null | undefined>;
  /** From `bins()` or `continuous()`, or your own object with `color(v)`, `domain` and `gradient`. */
  scale?: Bins | Continuous | { color(v: number | null | undefined): string | null; domain: [number, number]; gradient: string };
  /** `rampLegend()` options, and the element to draw it in. */
  legend?: Omit<RampLegendOptions, "bins" | "continuous"> & { el: HTMLElement };
  /** A `mapPanel()` beside the map. `html(selected)` returns what it shows: a pick, or the summary for null. Return null to leave it as it is. */
  panel?: { el: HTMLElement; html?: (selected: string | null) => string | null; desktopClose?: boolean; closeLabel?: string };
  /** The area picked at the start. Default null. */
  selected?: string | null;
  /** Called with the next pick, null when it is cleared, and the area someone picked. The page then calls `update({ selected })`. Without it the map keeps the pick itself. */
  onSelect?: (next: string | null, picked: string | null) => void;
}
/** What `choropleth()` returns. */
export interface Choropleth {
  /** The base map under the shading. */
  map: BaseMap;
  /** The panel, or null without one. */
  panel: MapPanel | null;
  /** Change any of these and redraw the shading, the pick, the legend and the panel. */
  update(next?: Partial<Pick<ChoroplethOptions, "value" | "scale" | "legend" | "panel" | "selected" | "onSelect">>): Choropleth;
  /** The area picked now, or null. */
  readonly selected: string | null;
}
/** A base map shaded by a value, with its legend, a detail panel and a pick that clears when you pick the same area again. */
export declare function choropleth(el: HTMLElement, data: BaseMapData | TileLayout, opts?: ChoroplethOptions): Choropleth;

export interface PointLayerOptions<P> {
  /** Across, in map units. The point's `x` unless you say. */
  x?: (d: P) => number;
  /** Down, in map units. The point's `y` unless you say. */
  y?: (d: P) => number;
  /** An id for each mark, so the map's `tip` and `onPick` answer it. */
  id?: (d: P) => string | number;
  /** The shape, or a function that returns your own SVG around 0,0. Default "dot". */
  mark?: "dot" | "ring" | "diamond" | "square" | ((d: P) => string);
  /** Radius in px: half the width. Default 4. */
  r?: number | ((d: P) => number);
  /** Color of the mark, or of a ring's outline. `chart-1` unless you say. */
  fill?: string | ((d: P) => string);
  /** A class of your own on the mark. */
  className?: string | ((d: P) => string);
  /** A plain browser tooltip, for a map without a `tip`. */
  title?: (d: P) => string;
  /** Text beside the mark. */
  label?: (d: P) => string;
  /** Put the label on the left. Default false. */
  labelLeft?: boolean | ((d: P) => boolean);
  /** Attributes for one `<g>` around all the marks: `'class="dc" id="dc"'`. */
  group?: string;
}
/** Draw a mark at each point into `map.under`, `map.over` or a `<g>` of your own, replacing what's there. Returns the layer. */
export declare function pointLayer<P>(layer: SVGGElement, points: P[], opts?: PointLayerOptions<P>): SVGGElement;

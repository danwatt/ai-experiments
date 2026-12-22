// Types for bluebonnet-map.js and maps/*.js (Bluebonnet 1.2). Plain ES module.

/** Albers equal-area constants a base map was drawn with. */
export interface MapProjection {
  type: "albers";
  /** Standard parallels, degrees. */
  parallels: [number, number];
  /** Center [longitude, latitude], degrees. */
  origin: [number, number];
  x0: number;
  y0: number;
  /** Page pixels per projected unit. */
  k: number;
}

/** A base map from maps/build_*.py, e.g. `import texas from "./maps/texas.js"`. */
export interface BaseMapData {
  name: string;
  viewBox: string;
  proj: MapProjection;
  /** The state or county outline, as SVG path data. */
  outline: string;
  /** texas.js: areas by county FIPS, with name, path data and a label point. */
  counties?: Record<string, { name: string; d: string; x: number; y: number }>;
  /** tarrant.js: school districts by Census GEOID (= NCES LEAID); share is the part of the district inside the county. */
  areas?: Record<string, { name: string; d: string; x: number; y: number; share?: number }>;
  /** Limited-access highways (i) and other main highways (us), as SVG path data. */
  roads: { i: string; us: string };
  /** Water as SVG path data: gulf and lakes are filled with fill-rule evenodd, rivers are lines. */
  water?: { gulf?: string; lakes?: string; rivers?: string };
  /** [name, x, y, population, tier, side]: tier 1 is labeled on phones, 2 on wider maps, 3 is a dot; side "w" labels left of the dot. population is null on tarrant.js. */
  cities: [string, number, number, number | null, 1 | 2 | 3, ("w" | undefined)?][];
  /** dfw.js: [ICAO id, name, x, y, runways]; each runway is its two ends, [ident, x, y, ident, x, y], low-numbered end first. */
  airports?: [string, string, number, number, [string, number, number, string, number, number][]][];
}

export interface BaseMapOptions {
  /** id of the element that names the map (the figure title). */
  labelledby?: string;
  /** Accessible name when there's no title to point at. */
  label?: string;
  /** HTML for the floating tip over an area or any [data-id] mark; return "" for none. */
  tip?: (id: string, target: Element) => string;
  /** Click or tap on an area or any [data-id] mark. */
  onPick?: (id: string, target: Element, event: MouseEvent) => void;
  /** Areas answer tip and onPick, with a pointer and hover outline. Defaults to true when tip or onPick is given; false keeps areas plain while [data-id] marks still answer. */
  interactive?: boolean;
  /** Draw Interstates and U.S. highways. Default true; "strong" draws them dark, for light or mid-tone fills where the quiet ones get lost. */
  roads?: boolean | "strong";
  /** Label cities up to this tier and draw dots up to that one. Default { label: 2, dots: 3 }; false for none. */
  cities?: false | { label?: 0 | 1 | 2 | 3; dots?: 0 | 1 | 2 | 3 };
  /** Gulf (under the areas), lakes and rivers (over them) in map-water. Default all true; false for none. */
  water?: false | { gulf?: boolean; lakes?: boolean; rivers?: boolean };
  /** Draw city labels above the `over` layer too. Default false. */
  citiesOver?: boolean;
}

export interface BaseMap {
  el: HTMLElement;
  svg: SVGSVGElement;
  data: BaseMapData;
  /** Area paths by id. */
  paths: Map<string, SVGPathElement>;
  /** Layer for marks under the city labels. */
  under: SVGGElement;
  /** Layer for marks over the city labels. */
  over: SVGGElement;
  /** Fill each area; null or undefined leaves map-land and adds .is-nodata. */
  fill(colors: ((id: string) => string | null | undefined) | Record<string, string | null | undefined>): void;
  /** Outline one or more areas as selected; null clears. Color: --bb-map-selected (default ink). */
  select(ids: string | string[] | null): void;
  /** Longitude and latitude to map units. */
  project(lon: number, lat: number): [number, number];
  pin: typeof pin;
  /** Map units per screen pixel at the current size. */
  scale(): number;
}

/** Draw a base map (areas, outline, roads, city labels) into el. */
export declare function basemap(el: HTMLElement, data: BaseMapData, opts?: BaseMapOptions): BaseMap;

/** Longitude and latitude to page pixels on a base map drawn with `proj`. */
export declare function project(proj: MapProjection, lon: number, lat: number): [number, number];

/** SVG for a mark that keeps its screen size: inner is drawn in screen pixels around 0,0. */
export declare function pin(x: number, y: number, inner: string, attrs?: string): string;

export interface BinOptions {
  /** Number of steps. Default 7. Ignored when breaks is given. */
  n?: number;
  /** quantile (default): about as many areas per step, breaks rounded to two figures. equal: equal widths. */
  method?: "quantile" | "equal";
  /** Your own cut points, ascending: n − 1 of them for n steps. */
  breaks?: number[];
  /** chart-seq (default) or chart-div. */
  scheme?: "sequential" | "diverging";
  /** Center of a diverging equal-width scale. Default 0. */
  center?: number;
  /** Flip the colors (diverging: bluebonnet at the low end). */
  reverse?: boolean;
  /** Round computed breaks to two significant figures. Default true. */
  round?: boolean;
}

export interface Bins {
  breaks: number[];
  colors: string[];
  n: number;
  /** Step index, or −1 for a missing value. */
  index(v: number | null | undefined): number;
  /** Step color, or null for a missing value. */
  color(v: number | null | undefined): string | null;
}

/** Sort values into colored steps for a choropleth. */
export declare function bins(values: Array<number | null | undefined>, opts?: BinOptions): Bins;

export interface Continuous {
  domain: [number, number];
  /** color-mix() of the neighboring ramp tokens; null for a missing value. */
  color(v: number | null | undefined): string | null;
  /** CSS linear-gradient of the ramp, for the legend. */
  gradient: string;
  /** The ends, plus 0 when diverging: legend ticks. */
  ticks: number[];
}

/** A continuous ramp over domain; values outside it take the end colors. */
export declare function continuous(domain: [number, number], opts?: {
  scheme?: "sequential" | "diverging"; reverse?: boolean;
  /** Your own end colors instead of a scheme; mid makes it diverging around 0. */
  from?: string; to?: string; mid?: string;
  /** Share of the end color at the near and far end, 0–1. */
  mix?: [number, number];
  /** Diverging: scale each side of 0 by its own end of the domain. */
  split?: boolean;
  /** Sequential: space the ramp by log10. */
  log?: boolean;
}): Continuous;

export interface RampLegendOptions {
  title?: string;
  /** Steps from bins(). */
  bins?: Bins;
  /** A gradient from continuous(). */
  continuous?: Continuous;
  /** Formats the break and tick labels. */
  format?: (v: number) => string;
  /** Tick values for a continuous legend. Default: both ends and the middle. */
  ticks?: number[];
  /** Labels for the two ends of a stepped legend, e.g. ["0", "5K+"]. */
  ends?: [string, string];
  /** Label for the no-data swatch; false leaves it out. Default "No data". */
  noData?: string | false;
}

/** Render a ramp legend (.bb-legend.bb-ramp) into el. */
export declare function rampLegend(el: HTMLElement, opts?: RampLegendOptions): HTMLElement;

export interface MarkerLegendOptions {
  title?: string;
  /** One dot per color. */
  items?: { label: string; color: string; r?: number }[];
  /** Radius of the item dots, in px. Default 5. */
  r?: number;
  /** Nested circles for a sized marker. */
  sizes?: {
    title?: string;
    values: number[];
    /** The radius the map gives a value, in px. */
    r: (value: number) => number;
    format?: (value: number) => string;
    /** Fill for the circles; omitted, they are outlines. */
    color?: string;
  };
  /** Lay the color items out in a row instead of a column. */
  row?: boolean;
}
/** A legend for point markers: colors as dots, sizes as nested circles with leaders. */
export declare function markerLegend(el: HTMLElement, opts?: MarkerLegendOptions): HTMLElement;

export interface MapPanel {
  el: HTMLElement;
  body: HTMLElement;
  /** Show the summary inline; drops the sheet without calling onClose. */
  show(html?: string): void;
  /** Show a selection: inline on wide screens, a bottom sheet on narrow ones when called just after a tap or key press (not on page load from the URL). */
  open(html?: string): void;
  /** Drop the sheet and call onClose (the close button and Escape do this). */
  close(): void;
  /** show() when key is null; open() for a new key or when the sheet is up; otherwise update in place. */
  set(html: string, key?: string | number | null): void;
  readonly isOpen: boolean;
}

/** The detail part of a .bb-mapgrid side panel, which becomes a bottom sheet on narrow screens. */
export declare function mapPanel(el: HTMLElement, opts?: { onClose?: () => void; closeLabel?: string; /** show × beside a pick on wide screens too */ desktopClose?: boolean }): MapPanel;

export interface ChoroplethOptions extends BaseMapOptions {
  /** Each area's value: a function of id, or an object of id → value. */
  value?: ((id: string) => number | null | undefined) | Record<string, number | null | undefined>;
  /** bins() or continuous() (or any { color(v), domain, gradient }). */
  scale?: Bins | Continuous | { color(v: number | null | undefined): string | null; domain: [number, number]; gradient: string };
  /** rampLegend() options plus the element to draw it in. */
  legend?: Omit<RampLegendOptions, "bins" | "continuous"> & { el: HTMLElement };
  /** mapPanel() beside the map: html(selected) gives its HTML (null keeps it); opens for a pick, shows the summary otherwise. */
  panel?: { el: HTMLElement; html?: (selected: string | null) => string | null; desktopClose?: boolean; closeLabel?: string };
  selected?: string | null;
  /** Called with the next pick (null when the selected area is picked again or the panel closed) and the area picked.
   *  The page then calls update({ selected }). Without it, the map keeps its own pick. */
  onSelect?: (next: string | null, picked: string | null) => void;
}
export interface Choropleth {
  map: BaseMap;
  panel: MapPanel | null;
  /** Merge these options and redraw the fill, the pick, the legend and the panel. */
  update(next?: Partial<Pick<ChoroplethOptions, "value" | "scale" | "legend" | "panel" | "selected" | "onSelect">>): Choropleth;
  readonly selected: string | null;
}
/** A base map shaded by a value, with its legend, a detail panel and a pick that toggles. */
export declare function choropleth(el: HTMLElement, data: BaseMapData, opts?: ChoroplethOptions): Choropleth;

export interface PointLayerOptions<P> {
  /** Projected coordinates; default d.x and d.y. */
  x?: (d: P) => number; y?: (d: P) => number;
  /** data-id, so the map's tip and onPick answer the point. */
  id?: (d: P) => string | number;
  mark?: "dot" | "ring" | "diamond" | "square" | ((d: P) => string);
  /** Radius, half the width. Default 4. */
  r?: number | ((d: P) => number);
  fill?: string | ((d: P) => string);
  className?: string | ((d: P) => string);
  /** Text for <title>. */
  title?: (d: P) => string;
  /** Text beside the mark. */
  label?: (d: P) => string;
  labelLeft?: boolean | ((d: P) => boolean);
  /** Attributes for one <g> around every pin, e.g. 'class="dc" id="dc"'. */
  group?: string;
}
/** Point marks into map.under or map.over, replacing what's there. Returns the layer. */
export declare function pointLayer<P>(layer: SVGGElement, points: P[], opts?: PointLayerOptions<P>): SVGGElement;

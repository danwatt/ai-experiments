// Types for bluebonnet-report.js (Bluebonnet 1.2). Plain ES module, no dependencies.

type Num = number | null | undefined;

export declare const fmt: Readonly<{
  /** 1,234 or 1,234.5 with `digits` decimals. Missing values print as an en dash. */
  num(v: Num, opts?: { digits?: number }): string;
  /** 18.0B, 3.76B, 116M, 12.5K: three significant figures. */
  compact(v: Num, opts?: { digits?: number }): string;
  /** $18.0B, or $1,234 with { compact: false }. */
  money(v: Num, opts?: { compact?: boolean; digits?: number }): string;
  /** Axis ticks: $1.2B, $500M, 40K, 0. */
  tick(v: Num, opts?: { unit?: "" | "$" }): string;
  /** A ratio as a percent: 0.208 → 20.8%. Pass { from: "percent" } when the value is already 20.8. */
  pct(v: Num, opts?: { digits?: number; from?: "ratio" | "percent" }): string;
  /** A signed change: +8, −1.2%, +$4.1M. */
  change(v: Num, opts?: { digits?: number; unit?: "" | "%" | "pp" | "$" }): string;
  /** Percentage points: +1.4 pp. */
  pp(v: Num, opts?: { digits?: number }): string;
  /** A value with its unit: 38.2 mi. */
  unit(v: Num, unit: string, opts?: { digits?: number }): string;
  /** A range with an en dash: 12–18%. */
  range(a: Num, b: Num, f?: (x: Num) => string): string;
  /** Mar 30, 2026 */
  date(d: Date | string | number): string;
  /** Mar 2026 */
  month(d: Date | string | number): string;
  /** FY2024 */
  fy(year: number | string): string;
  /** 1st, 2nd, 23rd. */
  ordinal(n: number): string;
}>;

/** A sparkline as an SVG string, colored with currentColor. */
export declare function sparkline(values: Num[], opts?: {
  label?: string; min?: number; max?: number; dot?: boolean; band?: [number, number]; width?: number; height?: number;
}): string;

type Key<R> = keyof R | ((row: R) => any);

/** Labeled horizontal bars in plain HTML (.bb-bars). Returns el. */
export declare function bars<R>(el: HTMLElement, rows: R[], opts?: {
  label?: Key<R>; value?: Key<R>; format?: (v: any, row: R) => string;
  focus?: string | string[] | ((row: R) => boolean); est?: (row: R) => boolean; max?: number; ariaLabel?: string;
}): HTMLElement;

export interface Column<R = any> { key: Key<R>; label?: string; numeric?: boolean; format?: (v: any, row: R) => string }

/** The data behind a chart as HTML for a folded <details class="bb-chart__table">. */
export declare function dataTable<R>(rows: R[], cols: Column<R>[], opts?: { caption?: string; summary?: string }): string;
/** CSV text from rows. Without cols, every key of the first row. */
export declare function toCSV<R>(rows: R[], cols?: Column<R>[]): string;
/** Download rows as a CSV file. */
export declare function downloadCSV<R>(rows: R[], filename?: string, cols?: Column<R>[]): void;

/** The current view in the URL. Types follow the defaults. */
export declare function urlState<S extends Record<string, number | boolean | string | string[]>>(defaults: S, opts?: { push?: boolean }): {
  get(): S;
  set(patch: Partial<S>): void;
  subscribe(f: (state: S) => void): () => boolean;
};

/** Wire a "Copy link" button. */
export declare function copyLink(button: HTMLButtonElement, opts?: { url?: () => string; done?: string }): void;

/** Wire a .bb-seg of buttons with data-value. */
/** Auto / Light / Dark switch as a .bb-seg; sets data-theme on <html> and remembers the choice under key. */
export declare function themeToggle(el: HTMLElement, opts?: { key?: string; onChange?: (theme: "auto" | "light" | "dark") => void; /** before the reader picks; defaults to el's data-bb-theme-default, else "auto" */ fallback?: "auto" | "light" | "dark" }): {
  value: string;
  set(v: string, fire?: boolean): void;
};
export declare function segmented(root: HTMLElement, opts?: { onChange?: (value: string) => void; value?: string }): {
  value: string | undefined;
  set(value: string, fire?: boolean): void;
};

/** A from–to year range on one track, built inside root. play adds a button that slides the range to max. */
export declare function yearRange(root: HTMLElement, opts: {
  min: number; max: number; from?: number; to?: number; step?: number; label?: string; onChange?: (range: [number, number]) => void;
  /** Add a play button that steps the range, keeping its width, to max. */
  play?: boolean;
  /** Milliseconds between steps while playing. Default 700. */
  interval?: number;
}): { get(): [number, number]; set(range: [number, number]): void; play(): void; stop(): void; readonly playing: boolean };

/** Number .bb-fn footnote markers by the source they point to. */
export declare function footnotes(root?: ParentNode): void;
/** Open every <details> before printing and close them again after. */
export declare function printReady(root?: ParentNode): void;

/** Call fn when the OS light/dark setting or data-theme on <html> changes. Returns a function that stops listening. */
export declare function onThemeChange(fn: () => void): () => void;
export interface SourceSpec { title: string; lines?: string[]; links?: { href: string; label: string }[] }
/** Numbers that open their source: hover/focus preview, click/Enter dialog with links. Cells get .bb-src and a tab stop. */
export declare function sourceCells(lookup: (el: Element) => SourceSpec | null | undefined, opts?: { root?: Document | Element; selector?: string; note?: string; closeLabel?: string }): { open(el: Element): void; hide(): void };
/** Tab stops and Enter/Space for the rows of every .bb-table--rows under root, including rows rendered later.
 *  Skips .is-gap and .is-total rows; if a pick re-renders the table, focus returns to the row with the same first data-* value. */
export declare function clickableRows(root?: Document | Element): void;

/** A floating .bb-tip for hand-drawn SVG charts. */
export declare function floatingTip(opts?: { offset?: number; margin?: number }): {
  el: HTMLDivElement;
  /** yAbove: the y to flip above when there is no room below (defaults to y). */
  show(html: string, x: number, y: number, yAbove?: number): void;
  showFor(el: Element, html: string): void;
  /** Move a showing tip to follow the pointer, keeping what it shows. */
  move(x: number, y: number, yAbove?: number): void;
  hide(): void;
};

export interface ComboboxOptions<T> {
  /** Everything that can be picked, in the order matches should appear. An array or a function that returns one. */
  items?: T[] | (() => T[]);
  /** The text shown and matched for an item. Default String(item). */
  label?: (item: T) => string;
  /** Plain text at the right of each suggestion ("4.8M people"). */
  meta?: (item: T) => string | number | null | undefined;
  /** Called when the reader picks an item (click, or Enter). Not called by set(). */
  onPick?: (item: T) => void;
  /** Called when the choice is cleared (× button, or Enter on an empty field). */
  onClear?: () => void;
  /** Most suggestions to show. Default 10. */
  limit?: number;
  /** What focus on an empty field lists. Default the first `limit` items. */
  defaults?: T[] | (() => T[]);
  /** Runs on the trimmed, lowercased query before matching, e.g. (q) => q.replace(/ county$/, ""). */
  normalize?: (query: string) => string;
  /** Text when nothing matches. Default "No matches". */
  empty?: string;
  /** aria-label and title of the clear button, when combobox() creates it. Default "Clear". */
  clearLabel?: string;
  /** false when something is always picked, so the × button never shows. Default true. */
  clearable?: boolean;
}

export interface Combobox<T> {
  input: HTMLInputElement;
  list: HTMLUListElement;
  /** The current choice, or null. */
  readonly value: T | null;
  /** Show item (or null) as the choice without calling onPick or onClear. */
  set(item: T | null): void;
  /** Clear the choice and call onClear. */
  clear(): void;
  open(): void;
  close(): void;
}

/**
 * A search field with its own suggestion list (.bb-combobox): starts-with matches first, then contains,
 * matched part bolded, up/down/Enter/Escape, role=combobox with aria-activedescendant, and a clear button.
 */
export declare function combobox<T>(input: HTMLInputElement, opts?: ComboboxOptions<T>): Combobox<T>;

/** One row of a heat strip. */
export interface HeatStripRow {
  key: string;
  label: string;
  /** One value per period, starting at `start`; null for none. */
  values: (number | null)[];
  /** "lg" for a taller summary row. */
  size?: "lg";
  /** Space above this row. */
  gap?: boolean;
  [extra: string]: unknown;
}
/** Rows of colored cells, one per period, on one time axis. Labels are buttons when onSelect is given. */
export declare function heatStrip(el: HTMLElement, opts: {
  rows: HeatStripRow[];
  /** The period of values[0], e.g. the first year. */
  start?: number;
  /** Axis labels, in the same units as start. */
  ticks?: number[];
  /** Cell color; null leaves it empty. */
  color: (value: number, row: HeatStripRow, index: number) => string | null;
  /** HTML for the floating tip over a cell; "" for none. */
  tip?: (row: HeatStripRow, index: number) => string;
  selected?: string;
  onSelect?: (key: string) => void;
  /** Accessible name for the group. */
  label?: string;
}): HTMLElement;

/** Numbered notes under a chart, keyed to noteBadges() in bluebonnet-marks.js. Adds .bb-chartnotes to el (an <ol>). */
export declare function chartNotes(
  el: HTMLElement,
  notes: { n: number | string; title: string; when?: string; text?: string; source?: string; href?: string }[],
  opts?: { label?: string },
): HTMLElement;

// Bluebonnet chart colors for TanStack Charts (@tanstack/charts). Plain ES module, no dependencies.
//
//   import { theme, categorical, sequential, diverging, focus, story, dash } from "./bluebonnet-charts.js";
//
// Every value is a CSS var() reference to a token in dist/bluebonnet.css, so a chart follows the
// page's light or dark theme without being rebuilt. Hand-maintained: keep in step with tokens.json.

const v = (name) => `var(--${name})`;
const steps = (prefix, n) => Object.freeze(Array.from({ length: n }, (_, i) => v(`${prefix}-${i + 1}`)));

/** The eight categorical series colors, in their fixed order. Assign in order; never skip or cycle. */
export const palette = steps("chart", 8);

/**
 * All twelve series colors. Slots 9–12 are opt-in: each sits close to one of the first eight, so use
 * them only in stacked bars and areas or in line charts with direct labels, never in scatterplots or maps.
 */
export const extendedPalette = steps("chart", 12);

/** The neutral for an "Other" bucket. */
export const other = v("chart-other");

/** Seven-step bluebonnet ramp for magnitude, low to high. */
export const sequential = steps("chart-seq", 7);

/** Seven-step paintbrush–gray–bluebonnet ramp for values around a meaningful center. Index 3 is the midpoint. */
export const diverging = steps("chart-div", 7);

/** Pass as `theme` in defineChart so automatic color uses all eight slots. Text and grid follow currentColor. */
export const theme = Object.freeze({ palette });

/**
 * Fixed color mapping for named series: `color: categorical(["Hill Country", "Coastal Bend"])`.
 * Colors follow the entity, not its rank, so keep the domain in the same order when data is filtered.
 * Name an `other` key to paint that series with the neutral. Past eight named series it throws, unless
 * you pass `extended: true` (up to twelve, with direct labels or a table). Past that, fold the rest into
 * "Other" or split the chart into small multiples.
 */
export function categorical(domain, { other: otherKey, legend, extended = false } = {}) {
  const colors = extended ? extendedPalette : palette;
  const named = domain.filter((d) => d !== otherKey);
  if (named.length > colors.length) {
    const hint = extended ? "" : " Pass extended: true for up to 12 in stacked bars or labeled lines,";
    throw new RangeError(`Bluebonnet has ${colors.length} series colors here; got ${named.length}.${hint} or fold the rest into "Other" or use small multiples.`);
  }
  let i = 0;
  const range = domain.map((d) => (d === otherKey ? other : colors[i++]));
  return legend ? { domain, range, legend } : { domain, range };
}

/** Story colors: one focus series in paintbrush, everything else context gray, plus spans and annotations. */
export const story = Object.freeze({
  focus: v("chart-focus"),
  context: v("chart-context"),
  band: v("chart-band"),
  annotation: v("chart-annotation"),
  reference: v("line-strong"),
  ink: v("ink"),
});

/** Dash patterns: projected or estimated lines, and reference lines. Pass as strokeDasharray. */
export const dash = Object.freeze({ projected: "5 4", reference: "3 3" });

/**
 * Highlight the series a chart is about: `color: focus(domain, "Llano")`. The focus keys (one, or an
 * array of up to three) take chart-focus; every other series takes chart-context. Use it whenever the
 * text talks about one series against the rest. Label the focus series directly.
 */
export function focus(domain, keys, { legend } = {}) {
  const on = new Set([].concat(keys));
  if (on.size > 3) throw new RangeError("Bluebonnet: focus() takes at most three series; use categorical() to color more.");
  const extra = [v("chart-1"), v("chart-3")];
  let k = 0;
  const range = domain.map((d) => (on.has(d) ? (k++ === 0 ? v("chart-focus") : extra[k - 2]) : v("chart-context")));
  return legend ? { domain, range, legend } : { domain, range };
}

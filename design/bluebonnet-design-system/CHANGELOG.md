# Changelog

## 1.1 · Nov 27, 2026
- Added `Select`, `Dialog`, `Tooltip`, `Popover`, `Pagination`, `Navbar`, `Breadcrumbs`, `SideNav`, `Toast` and `Toaster`, `Stat`, `Legend`, `Skeleton` and `Spinner`. Each has a plain HTML version.
- `Table` columns take `sortable`, with controlled or uncontrolled sorting and `aria-sort` on the header. `Table` also takes `compact`.
- `Button` takes `loading`. Buttons with `aria-pressed="true"` get a selected style.
- `data-density="compact"` on `<html>` or any container tightens buttons, fields, tabs, tables and tiles.
- Five `map-*` tokens for the base map: land, water, road, boundary and label.
- `.is-hover` and `.is-focus` force those states on every control, for specimens and visual tests.
- The specimen page gained a states matrix, a contrast checker, do and don't pairs, a map specimen, three template pages with phone, tablet and desktop previews, copy buttons on swatches, and code under every component.
- Light `paintbrush` darkened from `#c93f24` to `#bb3a20` so paintbrush text on `paintbrush-soft` reaches 4.5:1 (it was 4.14:1, found by the new contrast checker). Dark theme is unchanged.
- `build.py` also writes `dist/tailwind.preset.js` and `dist/tokens.figma.json`.

## 1.0
- Tokens for color, type, space, radii and shadow, in light and dark.
- Classless base layer and seven components: `Button`, `Field`, `Choice`, `Badge`, `Alert`, `Tabs`, `Table`.
- Chart colors for TanStack Charts: eight series, four opt-in, a sequential ramp and a diverging ramp.

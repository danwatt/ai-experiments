---
title: React
summary: Load the React versions of the interface components, and which page documents each one.
keywords: jsx, components, props, window.Bluebonnet, umd, typescript, hooks, createElement
needs: react
related: get-started/install, components/button, components/table, get-started/versions
---

`bluebonnet.js` has 32 components for React 18. They write the same HTML and classes as the examples on the component pages, so the two mix on one page. Load React, then the file, which puts everything on `window.Bluebonnet`.

```html
<link rel="stylesheet" href="./dist/1.2/bluebonnet.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js"></script>
<script src="./dist/1.2/bluebonnet.js"></script>
```

## A form

```html demo nocode
<div id="react-form"></div>
```
```js run hidden
const { createElement: h, useState } = React, { Alert, Button, Choice, Field, Select } = window.Bluebonnet;
function Sighting() {
  const [acres, setAcres] = useState("2.5"), [saved, setSaved] = useState("");
  const bad = !(Number(acres) > 0);
  const save = (e) => { e.preventDefault(); if (!bad) setSaved(`${acres} acres`); };
  return h("form", { onSubmit: save, style: { display: "grid", gap: "var(--space-4)", justifyItems: "start" } },
    h(Select, { label: "County", options: ["Llano", "Burnet", "Blanco"] }),
    h(Field, { label: "Patch size (acres)", inputMode: "decimal", value: acres, onChange: (e) => { setAcres(e.target.value); setSaved(""); }, error: bad ? "Enter a number above 0." : undefined }),
    h(Choice, { label: "Email me at peak bloom", defaultChecked: true }),
    h(Button, { type: "submit" }, "Save sighting"),
    saved && h(Alert, { tone: "success", title: "Sighting saved" }, saved));
}
ReactDOM.createRoot(document.getElementById("react-form")).render(h(Sighting));
```

```jsx
const { Alert, Button, Choice, Field, Select } = window.Bluebonnet;

function Sighting() {
  const [acres, setAcres] = useState("2.5");
  const [saved, setSaved] = useState("");
  const bad = !(Number(acres) > 0);
  const save = (e) => {
    e.preventDefault();
    if (!bad) setSaved(`${acres} acres`);
  };

  return (
    <form onSubmit={save}>
      <Select label="County" options={["Llano", "Burnet", "Blanco"]} />
      <Field label="Patch size (acres)" inputMode="decimal" value={acres}
        onChange={(e) => { setAcres(e.target.value); setSaved(""); }}
        error={bad ? "Enter a number above 0." : undefined} />
      <Choice label="Email me at peak bloom" defaultChecked />
      <Button type="submit">Save sighting</Button>
      {saved && <Alert tone="success" title="Sighting saved">{saved}</Alert>}
    </form>
  );
}
```

Labels, hints and errors are props, and the component links them to the control for screen readers. Any other prop, such as `inputMode` or `onChange`, goes to the element itself.

## A table that sorts itself

```html demo nocode
<div id="react-table"></div>
```
```js run hidden
const { createElement: h } = React, { Table } = window.Bluebonnet;
const rows = [["Harris", 5045026, 6.7], ["Dallas", 2661397, 1.9], ["Tarrant", 2248466, 6.5], ["Bexar", 2160088, 7.5], ["Travis", 1389670, 7.7]]
  .map(([county, people, change]) => ({ id: county, county, people, change }));
const columns = [
  { key: "county", label: "County", sortable: true },
  { key: "people", label: "People, 2025", numeric: true, sortable: true, render: (r) => r.people.toLocaleString("en-US") },
  { key: "change", label: "Since 2020", numeric: true, sortable: true, render: (r) => `+${r.change}%` },
];
ReactDOM.createRoot(document.getElementById("react-table")).render(
  h(Table, { caption: "The five largest counties", columns, rows, defaultSort: { key: "change", dir: "descending" } }));
```

```jsx
const columns = [
  { key: "county", label: "County", sortable: true },
  { key: "people", label: "People, 2025", numeric: true, sortable: true,
    render: (r) => r.people.toLocaleString("en-US") },
  { key: "change", label: "Since 2020", numeric: true, sortable: true,
    render: (r) => `+${r.change}%` },
];

<Table caption="The five largest counties" columns={columns} rows={rows}
  defaultSort={{ key: "change", dir: "descending" }} />
```

Pass `sort` and `onSort` instead of `defaultSort` when you page through rows and need to sort them all first.

## Every component

Each page lists the props, next to the plain HTML.

| Component | Page |
| --- | --- |
| `Button` | [Button](page:components/button) |
| `Field` | [Field](page:components/field) |
| `Select` | [Select](page:components/select) |
| `Choice` | [Choice](page:components/choice) |
| `Segmented` | [Segmented](page:components/segmented) |
| `Navbar` | [Navbar](page:components/navbar) |
| `SideNav` | [Side navigation](page:components/side-nav) |
| `Breadcrumbs` | [Breadcrumbs](page:components/breadcrumbs) |
| `Tabs` | [Tabs](page:components/tabs) |
| `Pagination` | [Pagination](page:components/pagination) |
| `Alert` | [Alert](page:components/alert) |
| `Badge` | [Badge](page:components/badge) |
| `Dialog` | [Dialog](page:components/dialog) |
| `Toast`, `Toaster` | [Toast](page:components/toast) |
| `Tooltip`, `Popover` | [Tooltip and popover](page:components/tooltip) |
| `Spinner`, `Skeleton` | [Loading](page:components/loading) |
| `Table` | [Table](page:components/table) |
| `Bars` | [Bars](page:components/bars) |
| `ReportHeader` | [Report header](page:components/report-header) |
| `Takeaway` | [Takeaway](page:components/takeaway) |
| `Caveat` | [Caveat](page:components/caveat) |
| `Update` | [Caveat](page:components/caveat) |
| `Stat`, `StatStrip` | [Stat](page:components/stat) |
| `Cite` | [Notes and citations](page:components/notes-and-citations) |
| `Sources`, `Methods` | [Sources](page:components/sources) |
| `Legend` | [Tips and legends](page:charts/tips-and-legends) |
| `Sparkline` | [Sparkline](page:charts/sparkline) |

## Good to know

- `bluebonnet.d.ts` has the types. In a project with a bundler, `React` must be a global before `bluebonnet.js` runs.
- The [charts](page:charts), [maps](page:maps) and [helpers](page:helpers) aren't React. Call them from an effect with a ref to an empty element, and let them own what's inside it.
- For a table with source links, cell bars, sections or CSV, use [`table()`](page:components/table-from-rows), which does more than the React one.

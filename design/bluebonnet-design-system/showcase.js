/* Specimen page behavior: live components with code, the states matrix, contrast checks,
   do and don't pairs, the map specimen and the template previews. Needs React and dist/bluebonnet.js. */
(function () {
  "use strict";
  var host = document.getElementById("components");
  if (!window.React || !window.Bluebonnet) {
    host.textContent = "React didn't load, so the live components can't render. Check your connection to cdnjs.cloudflare.com.";
    return;
  }
  var B = window.Bluebonnet, h = React.createElement, useState = React.useState;
  var root = function (id) { return ReactDOM.createRoot(document.getElementById(id)); };
  function stopLinks(e) { var a = e.target.closest && e.target.closest("a"); if (a && /^#?$/.test(a.getAttribute("href") || "")) e.preventDefault(); }

  /* ---------- Code snippets ---------- */
  function copyText(text, done) {
    function fallback() {
      var t = document.createElement("textarea"); t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(t); done();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  }
  function CodeBlock(p) {
    var s = useState(false), copied = s[0], setCopied = s[1];
    return h("div", { className: "snip__code" },
      h("pre", { tabIndex: 0 }, h("code", null, p.code)),
      h(B.Button, { size: "sm", variant: "secondary", className: "snip__copy", onClick: function () { copyText(p.code, function () { setCopied(true); setTimeout(function () { setCopied(false); }, 1400); }); } }, copied ? "Copied" : "Copy"));
  }
  function Snippet(p) {
    return h("details", { className: "snip" },
      h("summary", null, "Code"),
      h(B.Tabs, { label: "Code format", items: [
        { id: "react", label: "React", content: h(CodeBlock, { code: p.react }) },
        { id: "html", label: "HTML", content: h(CodeBlock, { code: p.html }) }
      ] }));
  }

  /* ---------- Demo data ---------- */
  var tone = { Peak: "success", Budding: "bluebonnet", "Gone to seed": "neutral" };
  var ALL = [
    ["Llano", "Peak", 14, 38.2], ["Burnet", "Budding", 9, 21.0], ["Washington", "Peak", 12, 44.7], ["Ellis", "Gone to seed", 7, 12.5],
    ["Blanco", "Peak", 11, 17.9], ["Gillespie", "Budding", 8, 26.3], ["Travis", "Budding", 6, 9.4], ["Williamson", "Budding", 5, 14.1],
    ["Bastrop", "Gone to seed", 4, 8.8], ["Lee", "Gone to seed", 3, 6.2], ["Brazos", "Peak", 10, 31.5], ["Navarro", "Gone to seed", 5, 18.0],
    ["Hays", "Budding", 7, 11.0], ["Kendall", "Peak", 9, 15.6], ["Caldwell", "Gone to seed", 2, 5.1]
  ].map(function (r, i) { return { id: i + 1, county: r[0], stage: r[1], n: r[2], miles: r[3] }; });
  var PAGE_SIZE = 3;
  var COLUMNS = [
    { key: "county", label: "County", sortable: true },
    { key: "stage", label: "Stage", render: function (r) { return h(B.Badge, { tone: tone[r.stage] }, r.stage); } },
    { key: "n", label: "Reports", numeric: true, sortable: true },
    { key: "miles", label: "Route mi", numeric: true, sortable: true, render: function (r) { return r.miles.toFixed(1); } }
  ];

  /* ---------- Live component panels ---------- */
  function Panel(p) { return h("div", { className: "panel" + (p.wide ? " panel--wide" : "") }, h("h3", null, p.title), p.children); }

  function ButtonsPanel() {
    var s = useState(false), saving = s[0], setSaving = s[1];
    return h(Panel, { title: "Buttons and spinner" },
      h("div", { className: "stack" },
        h("div", { className: "row" }, h(B.Button, null, "Save report"), h(B.Button, { variant: "accent" }, "Plan a drive")),
        h("div", { className: "row" }, h(B.Button, { variant: "secondary" }, "Export CSV"), h(B.Button, { variant: "quiet" }, "Cancel"), h(B.Button, { variant: "danger" }, "Delete")),
        h("div", { className: "row" }, h(B.Button, { size: "sm" }, "Small"), h(B.Button, { disabled: true }, "Disabled"),
          h(B.Button, { loading: saving, onClick: function () { setSaving(true); setTimeout(function () { setSaving(false); }, 1800); } }, saving ? "Saving…" : "Save with spinner")),
        h("div", { className: "row" }, h(B.Spinner, null), h(B.Spinner, { size: "lg", label: "Loading reports" }), h("small", null, "Spinner, 20 and 32 px"))),
      h(Snippet, {
        react: 'import { Button, Spinner } from "bluebonnet";\n\n<Button>Save report</Button>\n<Button variant="secondary">Export CSV</Button>\n<Button variant="danger">Delete</Button>\n<Button size="sm" disabled>Disabled</Button>\n\n// loading sets aria-busy and disables the button\n<Button loading={saving}>Saving…</Button>\n\n<Spinner label="Loading reports" />',
        html: '<button class="bb-btn bb-btn--primary">Save report</button>\n<button class="bb-btn bb-btn--secondary">Export CSV</button>\n<button class="bb-btn bb-btn--danger">Delete</button>\n<button class="bb-btn bb-btn--primary bb-btn--sm" disabled>Disabled</button>\n\n<button class="bb-btn bb-btn--primary bb-btn--loading" disabled aria-busy="true">\n  <span class="bb-spinner"></span>Saving…\n</button>\n\n<span class="bb-spinner" role="status"><span class="bb-sr-only">Loading reports</span></span>'
      }));
  }

  function BadgesPanel() {
    return h(Panel, { title: "Badges and alerts" },
      h("div", { className: "stack" },
        h("div", { className: "row" }, h(B.Badge, { tone: "success", dot: true }, "Peak bloom"), h(B.Badge, { tone: "warning", dot: true }, "Dry week"), h(B.Badge, { tone: "danger", dot: true }, "Road closed"), h(B.Badge, { tone: "firewheel" }, "New"), h(B.Badge, { tone: "paintbrush" }, "Featured")),
        h(B.Alert, { tone: "info", title: "Peak bloom is about 10 days out" }, "Reports from Burnet and Llano counties show mostly budding plants."),
        h(B.Alert, { tone: "danger", title: "Upload failed" }, "The photo is larger than 20 MB. Choose a smaller file and try again.")),
      h(Snippet, {
        react: '<Badge tone="success" dot>Peak bloom</Badge>\n\n<Alert tone="danger" title="Upload failed">\n  The photo is larger than 20 MB. Choose a smaller file and try again.\n</Alert>',
        html: '<span class="bb-badge bb-badge--success"><span class="bb-badge__dot"></span>Peak bloom</span>\n\n<div class="bb-alert bb-alert--danger" role="alert">\n  <svg class="bb-alert__icon" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">…</svg>\n  <div>\n    <p class="bb-alert__title">Upload failed</p>\n    <div class="bb-alert__body">The photo is larger than 20 MB. Choose a smaller file and try again.</div>\n  </div>\n</div>'
      }));
  }

  function FormPanel() {
    var s = useState(""), acres = s[0], setAcres = s[1];
    var bad = acres !== "" && !(parseFloat(acres) > 0);
    return h(Panel, { title: "Report a sighting" },
      h("form", { className: "stack", onSubmit: function (e) { e.preventDefault(); } },
        h(B.Select, { label: "County", placeholder: "Choose a county", hint: "Where you saw the bloom.", options: ["Llano", "Burnet", "Blanco", "Gillespie", "Washington"] }),
        h(B.Field, { label: "Patch size (acres)", value: acres, onChange: function (e) { setAcres(e.target.value); }, inputMode: "decimal", placeholder: "2.5", error: bad ? "Enter a number above 0." : undefined }),
        h(B.Choice, { label: "Email me when peak bloom is reported", defaultChecked: true }),
        h("div", { className: "row", role: "radiogroup", "aria-label": "Bloom stage" },
          h(B.Choice, { type: "radio", name: "stage", label: "Budding" }),
          h(B.Choice, { type: "radio", name: "stage", label: "Peak", defaultChecked: true })),
        h("div", { className: "row" }, h(B.Button, { type: "submit" }, "Save sighting"))),
      h(Snippet, {
        react: '<Select label="County" placeholder="Choose a county"\n  hint="Where you saw the bloom."\n  options={["Llano", "Burnet", "Blanco"]} />\n\n<Field label="Patch size (acres)" inputMode="decimal"\n  error={bad ? "Enter a number above 0." : undefined} />\n\n<Choice label="Email me when peak bloom is reported" defaultChecked />\n<Choice type="radio" name="stage" label="Peak" />',
        html: '<div class="bb-field">\n  <label class="bb-field__label" for="county">County</label>\n  <select class="bb-field__control bb-select" id="county">\n    <option>Llano</option><option>Burnet</option>\n  </select>\n</div>\n\n<div class="bb-field bb-field--invalid">\n  <label class="bb-field__label" for="acres">Patch size (acres)</label>\n  <input class="bb-field__control" id="acres" aria-invalid="true" aria-describedby="acres-err">\n  <p class="bb-field__error" id="acres-err">Enter a number above 0.</p>\n</div>\n\n<label class="bb-choice">\n  <input type="checkbox" checked>\n  <span class="bb-choice__text">Email me when peak bloom is reported</span>\n</label>'
      }));
  }

  function TablePanel() {
    var c = useState(false), compact = c[0], setCompact = c[1];
    var pg = useState(1), page = pg[0], setPage = pg[1];
    var so = useState({ key: "n", dir: "descending" }), sort = so[0], setSort = so[1];
    var sorted = ALL.slice();
    if (sort) {
      var col = COLUMNS.filter(function (x) { return x.key === sort.key; })[0];
      sorted.sort(function (a, b) {
        var x = a[col.key], y = b[col.key];
        var d = typeof x === "number" ? x - y : String(x).localeCompare(String(y));
        return sort.dir === "ascending" ? d : -d;
      });
    }
    var count = Math.ceil(ALL.length / PAGE_SIZE);
    var start = (page - 1) * PAGE_SIZE;
    return h(Panel, { title: "Tabs, table and pagination", wide: true },
      h(B.Choice, { label: "Compact rows", checked: compact, onChange: function (e) { setCompact(e.target.checked); } }),
      h(B.Tabs, { label: "Report sections", items: [
        { id: "list", label: "Sightings", content: h("div", { className: "stack" },
          h(B.Table, { compact: compact, caption: "Week of Mar 30, 2026, most reports first", rows: sorted.slice(start, start + PAGE_SIZE), columns: COLUMNS, sort: sort, onSort: function (s) { setSort(s); setPage(1); } }),
          h("div", { className: "row row--between" },
            h("small", null, "Showing " + (start + 1) + "–" + Math.min(start + PAGE_SIZE, ALL.length) + " of " + ALL.length + " counties"),
            h(B.Pagination, { page: page, pageCount: count, onChange: setPage, label: "Sightings pages" }))) },
        { id: "season", label: "Season", content: h("p", null, "Bluebonnets usually peak from late March to mid April, a week or two later in North Texas than in the Hill Country.") }
      ] }),
      h(Snippet, {
        react: 'const columns = [\n  { key: "county", label: "County", sortable: true },\n  { key: "n", label: "Reports", numeric: true, sortable: true },\n];\n\n// Uncontrolled: the table sorts its own rows.\n<Table caption="Week of Mar 30, 2026" columns={columns} rows={rows}\n  defaultSort={{ key: "n", dir: "descending" }} />\n\n// Controlled: you own sort and paging, so sort all rows before slicing a page.\n<Table columns={columns} rows={pageRows} sort={sort} onSort={setSort} />\n<Pagination page={page} pageCount={5} onChange={setPage} />',
        html: '<div class="bb-table-wrap">\n  <table class="bb-table">\n    <caption>Week of Mar 30, 2026</caption>\n    <thead><tr>\n      <th scope="col" aria-sort="none">\n        <button class="bb-sort">County <span class="bb-sort__icon" aria-hidden="true"></span></button>\n      </th>\n      <th scope="col" class="bb-num" aria-sort="descending">\n        <button class="bb-sort">Reports <span class="bb-sort__icon" aria-hidden="true"></span></button>\n      </th>\n    </tr></thead>\n    <tbody>…</tbody>\n  </table>\n</div>\n\n<nav class="bb-pagination" aria-label="Sightings pages">\n  <button class="bb-page" disabled>Previous</button>\n  <ul class="bb-pagination__list">\n    <li><button class="bb-page" aria-current="page" aria-label="Page 1">1</button></li>\n    <li><button class="bb-page" aria-label="Page 2">2</button></li>\n  </ul>\n  <button class="bb-page">Next</button>\n</nav>\n\n<!-- Compact: add bb-table--compact to the table, or data-density="compact" to any ancestor. -->'
      }));
  }

  function OverlaysPanel() {
    var d = useState(false), open = d[0], setOpen = d[1];
    var t = useState([]), toasts = t[0], setToasts = t[1];
    var seq = React.useRef(0);
    function push(item) { setToasts(function (list) { return list.concat([Object.assign({ id: ++seq.current }, item)]).slice(-3); }); }
    function drop(id) { setToasts(function (list) { return list.filter(function (x) { return x.id !== id; }); }); }
    return h(Panel, { title: "Dialog, tooltip, popover and toast" },
      h("div", { className: "stack" },
        h("div", { className: "row" },
          h(B.Button, { variant: "danger", onClick: function () { setOpen(true); } }, "Delete report…"),
          h(B.Tooltip, { text: "Opens in a new tab" }, h(B.Button, { variant: "secondary" }, "Field map")),
          h(B.Popover, { label: "Filters" },
            h("p", { style: { margin: "0 0 var(--space-3)" } }, h("strong", null, "Show reports from")),
            h(B.Choice, { label: "This week", defaultChecked: true }), h(B.Choice, { label: "Last week" }))),
        h("div", { className: "row" },
          h(B.Button, { variant: "quiet", onClick: function () { push({ tone: "success", title: "Report saved", message: "Llano County, 2.5 acres." }); } }, "Success toast"),
          h(B.Button, { variant: "quiet", onClick: function () { push({ tone: "danger", title: "Upload failed", message: "The photo is larger than 20 MB.", action: { label: "Try again", onClick: function () {} }, duration: 0 }); } }, "Error toast"),
          h(B.Button, { variant: "quiet", onClick: function () { push({ tone: "info", title: "Peak bloom update", message: "Burnet County moved to peak." }); } }, "Info toast"))),
      h(B.Dialog, { open: open, onClose: function () { setOpen(false); }, title: "Delete this report?",
        actions: [h(B.Button, { key: "c", variant: "quiet", onClick: function () { setOpen(false); } }, "Keep report"),
          h(B.Button, { key: "d", variant: "danger", onClick: function () { setOpen(false); push({ tone: "success", title: "Report deleted" }); } }, "Delete report")] },
        h("p", null, "The Llano County sighting from Mar 30 and its photo will be removed. You can't undo this.")),
      h(B.Toaster, { toasts: toasts, onDismiss: drop }),
      h(Snippet, {
        react: '<Button variant="danger" onClick={() => setOpen(true)}>Delete report…</Button>\n<Dialog open={open} onClose={() => setOpen(false)} title="Delete this report?"\n  actions={<>\n    <Button variant="quiet" onClick={() => setOpen(false)}>Keep report</Button>\n    <Button variant="danger" onClick={remove}>Delete report</Button>\n  </>}>\n  <p>The sighting and its photo will be removed.</p>\n</Dialog>\n\n<Tooltip text="Opens in a new tab"><Button variant="secondary">Field map</Button></Tooltip>\n\n<Popover label="Filters">…</Popover>\n\n// Keep toasts in state; the Toaster renders them and each one dismisses itself.\n<Toaster toasts={toasts} onDismiss={(id) => drop(id)} />',
        html: '<dialog class="bb-dialog" id="confirm" aria-labelledby="confirm-title">\n  <div class="bb-dialog__head"><h2 class="bb-dialog__title" id="confirm-title">Delete this report?</h2></div>\n  <div class="bb-dialog__body"><p>The sighting and its photo will be removed.</p></div>\n  <form class="bb-dialog__foot" method="dialog">\n    <button class="bb-btn bb-btn--quiet" value="cancel">Keep report</button>\n    <button class="bb-btn bb-btn--danger" value="delete">Delete report</button>\n  </form>\n</dialog>\n<button class="bb-btn bb-btn--danger" onclick="confirm.showModal()">Delete report…</button>\n\n<span class="bb-tooltip">\n  <button class="bb-btn bb-btn--secondary" aria-describedby="tip1">Field map</button>\n  <span class="bb-tooltip__tip" role="tooltip" id="tip1">Opens in a new tab</span>\n</span>\n\n<div class="bb-popover">\n  <button class="bb-btn bb-btn--secondary" aria-expanded="false" aria-controls="filters">Filters</button>\n  <div class="bb-popover__panel" id="filters" role="dialog" aria-label="Filters" hidden>…</div>\n</div>\n<!-- Toggle aria-expanded and hidden in script; close on Escape and outside click. -->\n\n<div class="bb-toaster" aria-live="polite">\n  <div class="bb-toast bb-toast--success" role="status">\n    <svg class="bb-toast__icon" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">…</svg>\n    <div><p class="bb-toast__title">Report saved</p><p class="bb-toast__body">Llano County, 2.5 acres.</p></div>\n    <button class="bb-toast__close" aria-label="Dismiss">×</button>\n  </div>\n</div>'
      }));
  }

  function NavPanel() {
    return h(Panel, { title: "Navigation", wide: true },
      h("div", { className: "stack", onClick: stopLinks },
        h("div", { className: "nav-demo" },
          h(B.Navbar, { brand: "Bluebonnet Trails", brandHref: "#", links: [{ label: "Overview", href: "#", current: true }, { label: "Reports", href: "#" }, { label: "Routes", href: "#" }] },
            h(B.Button, { size: "sm", variant: "secondary" }, "Sign in"))),
        h("div", { className: "nav-split" },
          h(B.SideNav, { sections: [
            { heading: "Field reports", links: [{ label: "This week", href: "#", current: true, badge: "42" }, { label: "Last week", href: "#" }, { label: "Season", href: "#" }] },
            { heading: "Account", links: [{ label: "Saved routes", href: "#", badge: "3", badgeTone: "bluebonnet" }, { label: "Settings", href: "#" }] }] }),
          h("div", null,
            h(B.Breadcrumbs, { items: [{ label: "Home", href: "#" }, { label: "Reports", href: "#" }, { label: "Llano County" }] }),
            h("h3", { style: { marginTop: "var(--space-4)" } }, "Llano County"),
            h("p", null, "Breadcrumbs say where you are; the side navigation says what else is here. Use a navbar for the top level, one side navigation per section, and breadcrumbs only when pages nest at least three deep.")))),
      h(Snippet, {
        react: '<Navbar brand="Bluebonnet Trails" brandHref="/"\n  links={[{ label: "Overview", href: "/", current: true }, { label: "Reports", href: "/reports" }]}>\n  <Button size="sm" variant="secondary">Sign in</Button>\n</Navbar>\n\n<Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Reports", href: "/reports" }, { label: "Llano County" }]} />\n\n<SideNav sections={[{ heading: "Field reports",\n  links: [{ label: "This week", href: "/week", current: true, badge: "42" }] }]} />',
        html: '<nav class="bb-nav" aria-label="Main">\n  <a class="bb-nav__brand" href="/">Bluebonnet Trails</a>\n  <ul class="bb-nav__links">\n    <li><a class="bb-nav__link" href="/" aria-current="page">Overview</a></li>\n    <li><a class="bb-nav__link" href="/reports">Reports</a></li>\n  </ul>\n  <div class="bb-nav__end"><button class="bb-btn bb-btn--secondary bb-btn--sm">Sign in</button></div>\n</nav>\n\n<nav class="bb-crumbs" aria-label="Breadcrumb">\n  <ol>\n    <li><a href="/">Home</a></li>\n    <li><a href="/reports">Reports</a></li>\n    <li><a aria-current="page">Llano County</a></li>\n  </ol>\n</nav>\n\n<nav class="bb-sidenav" aria-label="Section">\n  <p class="bb-sidenav__heading">Field reports</p>\n  <a class="bb-sidenav__link" href="/week" aria-current="page">This week <span class="bb-badge bb-badge--neutral">42</span></a>\n</nav>'
      }));
  }

  function DataPanel() {
    var s = useState(true), loading = s[0], setLoading = s[1];
    return h(Panel, { title: "Stat strip, skeleton and legend", wide: true },
      h("div", { className: "stack" },
        h(B.StatStrip, { label: "Spring 2026 at a glance" },
          h(B.Stat, { label: "Median peak bloom", value: "Mar 27", compare: h(React.Fragment, null, h("b", null, "10 days"), " before the Apr 6 average"), focus: true, spark: { values: [97, 95, 99, 94, 96, 93, 101, 95, 98, 92, 96, 104, 99, 103, 100, 94, 91, 95, 97, 93, 92, 96, 94, 90, 91, 92, 86], label: "Peak day since 2000", band: [92, 100] } }),
          h(B.Stat, { label: "Reports filed", value: "1,030", delta: "+24% from 828 in 2025", trend: "up" }),
          h(B.Stat, { label: "Route in bloom at peak", value: "55%", meter: { value: 0.55, ref: 0.45 }, compare: h(React.Fragment, null, "Line marks the ", h("b", null, "45%"), " typical year") }),
          h(B.Stat, { label: "Road closures", value: "3", delta: "2 more than last week", trend: "up", tone: "danger", note: "Burnet and Llano counties" })),
        h("div", { className: "skel-demo" },
          h("div", { className: "row" }, h(B.Choice, { label: "Show loading state", checked: loading, onChange: function (e) { setLoading(e.target.checked); } })),
          h("div", { className: "skel-card", "aria-busy": loading ? "true" : "false" },
            loading
              ? h(React.Fragment, null, h(B.Skeleton, { shape: "circle", width: 48, height: 48 }), h("div", { style: { flex: 1 } }, h(B.Skeleton, { width: "40%" }), h(B.Skeleton, { lines: 2 })))
              : h(React.Fragment, null, h("span", { className: "skel-avatar", "aria-hidden": "true" }, "LC"), h("div", null, h("strong", null, "Llano County"), h("p", { style: { margin: 0 } }, "14 reports this week, mostly peak bloom along Ranch Road 152."))))),
        h("div", { className: "row row--top" },
          h(B.Legend, { title: "Bloom stage", items: [{ label: "Budding", color: "var(--chart-1)" }, { label: "Peak", color: "var(--chart-2)" }, { label: "Gone to seed", color: "var(--chart-3)" }], noData: "No report" }),
          h(B.Legend, { title: "Share of roadside in bloom", ramp: [1, 2, 3, 4, 5, 6, 7].map(function (i) { return "var(--chart-seq-" + i + ")"; }), min: "0%", max: "100%", noData: "No report" }))),
      h(Snippet, {
        react: '<StatStrip label="Spring 2026 at a glance">\n  <Stat label="Median peak bloom" value="Mar 27" focus\n    compare={<><b>10 days</b> before the Apr 6 average</>}\n    spark={{ values: peaks, label: "Peak day since 2000", band: [92, 100] }} />\n  <Stat label="Route in bloom at peak" value="55%"\n    meter={{ value: 0.55, ref: 0.45 }} compare="Line marks the 45% typical year" />\n  <Stat label="Reports filed" value="1,030" delta="+24% from 828 in 2025" trend="up" />\n</StatStrip>\n\n// Skeletons are decorative. Put aria-busy on the region that is loading.\n<div aria-busy={loading}>\n  {loading ? <Skeleton lines={3} /> : <Report />}\n</div>\n\n<Legend title="Bloom stage" noData="No report"\n  items={[{ label: "Peak", color: "var(--chart-2)" }]} />\n<Legend title="Share in bloom" min="0%" max="100%"\n  ramp={["var(--chart-seq-1)", /* … */ "var(--chart-seq-7)"]} />',
        html: '<div class="bb-stats">\n  <div class="bb-stat is-focus">\n    <p class="bb-stat__label">Median peak bloom</p>\n    <p class="bb-stat__value">Mar 27</p>\n    <p class="bb-stat__compare"><b>10 days</b> before the Apr 6 average</p>\n    <span class="bb-stat__spark">${sparkline(peaks, { label: "…" })}</span>\n  </div>\n  <div class="bb-stat">\n    <p class="bb-stat__label">Route in bloom at peak</p>\n    <p class="bb-stat__value">55%</p>\n    <span class="bb-stat__meter" style="--v:.55; --ref:.45" aria-hidden="true"></span>\n    <p class="bb-stat__compare">Line marks the <b>45%</b> typical year</p>\n  </div>\n</div>\n\n<div aria-busy="true">\n  <span class="bb-skeleton bb-skeleton--text" aria-hidden="true"></span>\n  <span class="bb-skeleton bb-skeleton--circle" style="width:48px;height:48px" aria-hidden="true"></span>\n</div>\n\n<div class="bb-legend">\n  <p class="bb-legend__title">Bloom stage</p>\n  <ul class="bb-legend__items">\n    <li class="bb-legend__item"><span class="bb-legend__swatch" style="background:var(--chart-2)"></span>Peak</li>\n  </ul>\n</div>\n<div class="bb-legend">\n  <p class="bb-legend__title">Share of roadside in bloom</p>\n  <div class="bb-legend__ramp"><i style="background:var(--chart-seq-1)"></i>…</div>\n  <div class="bb-legend__ends"><span>0%</span><span>100%</span></div>\n</div>'
      }));
  }


  function ReportPanel() {
    var s = useState("Hill Country"), region = s[0], setRegion = s[1];
    var ROWS = { "Hill Country": [["Llano", 164], ["Burnet", 141], ["Gillespie", 109], ["Blanco", 83], ["Kendall", 58, true]], "Brazos Valley": [["Washington", 122], ["Brazos", 80]], "North Texas": [["Ellis", 71], ["Navarro", 44]] };
    var rows = ROWS[region].map(function (r) { return { label: r[0], value: r[1], estimate: !!r[2] }; });
    return h(Panel, { title: "Report pieces", wide: true },
      h("div", { className: "report-demo" },
        h(B.ReportHeader, { kicker: "Wildflowers · Hill Country", title: "Peak bloom came 10 days early this spring", dek: "Across 12 counties the median peak fell on Mar 27, the earliest in 27 years of reports.", byline: [h(React.Fragment, null, "By ", h("b", null, "the field desk")), "Published Apr 14, 2026", "Data as of Apr 12, 2026"] }),
        h(B.Update, { date: "Apr 15, 2026" }, "Kendall County reports that arrived late are now included."),
        h(B.Takeaway, { items: ["Median peak bloom was Mar 27, 10 days earlier than average.", "Every county peaked earlier than last year.", "Reports rose 24%, to 1,030."] }),
        h("p", null, "Peak bloom came on Mar 27 at the median county", h(B.Cite, { source: "spec-src-1", n: 1 }), ", ten days before the average."),
        h("div", { className: "row", style: { marginTop: "var(--space-6)" } }, h(B.Segmented, { label: "Region", options: Object.keys(ROWS), value: region, onChange: setRegion })),
        h(B.Bars, { rows: rows, focus: region === "Hill Country" ? "Llano" : undefined, label: "Reports by county", format: function (v, r) { return v + (r.estimate ? "*" : ""); } }),
        h(B.Caveat, null, h("p", null, "Reports follow where volunteers drive, so busy highways are over-counted.")),
        h(B.Methods, null, h("p", null, "Peak is the week with the highest median share of route in bloom.")),
        h(B.Sources, { items: [{ id: "spec-src-1", title: "Field reports, 2000–2026", meta: "Sample data." }] })),
      h(Snippet, {
        react: 'import { ReportHeader, Update, Takeaway, Cite, Segmented, Bars, Caveat, Methods, Sources } from "bluebonnet";\n\n<ReportHeader kicker="Wildflowers · Hill Country"\n  title="Peak bloom came 10 days early this spring"\n  dek="Across 12 counties the median peak fell on Mar 27…"\n  byline={["By the field desk", "Published Apr 14, 2026", "Data as of Apr 12, 2026"]} />\n<Update date="Apr 15, 2026">Kendall County reports are now included.</Update>\n<Takeaway items={["Median peak bloom was Mar 27…", "Every county peaked earlier…"]} />\n<p>…at the median county<Cite source="src-reports" n={1} />…</p>\n<Segmented label="Region" options={regions} value={region} onChange={setRegion} />\n<Bars rows={[{ label: "Llano", value: 164 }, { label: "Kendall", value: 58, estimate: true }]} focus="Llano" />\n<Caveat><p>Reports follow where volunteers drive…</p></Caveat>\n<Methods><p>Peak is the week with…</p></Methods>\n<Sources items={[{ id: "src-reports", title: "Field reports, 2000–2026", href: "…" }]} />',
        html: '<header class="bb-head">\n  <p class="bb-head__kicker">Wildflowers · Hill Country</p>\n  <h1 class="bb-head__title">Peak bloom came 10 days early this spring</h1>\n  <p class="bb-head__dek">Across 12 counties…</p>\n  <p class="bb-byline"><span>By <b>the field desk</b></span><span>Published <time datetime="2026-04-14">Apr 14, 2026</time></span></p>\n</header>\n<p class="bb-update"><b>Updated Apr 15, 2026.</b> Kendall County reports are now included.</p>\n<aside class="bb-takeaway"><p class="bb-takeaway__label">The short version</p><ul><li>…</li></ul></aside>\n<p>…at the median county<sup class="bb-fn"><a href="#src-reports"></a></sup>…\n  <span class="bb-margin">A margin note, beside the paragraph on wide screens.</span></p>\n<div class="bb-seg" role="group" aria-label="Region"><button aria-pressed="true">Hill Country</button><button aria-pressed="false">Brazos Valley</button></div>\n<ol class="bb-bars bb-bars--focus"><li class="is-focus" style="--v:1"><span class="bb-bars__label">Llano</span><span class="bb-bars__bar"></span><span class="bb-bars__value">164</span></li></ol>\n<div class="bb-caveat"><p class="bb-caveat__label">What this doesn\'t show</p><p>…</p></div>\n<details class="bb-methods"><summary>How we did this</summary><div class="bb-methods__body">…</div></details>\n<ol class="bb-sources"><li id="src-reports">Field reports…</li></ol>\n<script type="module">import { footnotes } from "./dist/bluebonnet-report.js"; footnotes();</script>'
      }));
  }

  function Components() {
    return h(React.Fragment, null, h(ReportPanel), h(DataPanel), h(ButtonsPanel), h(BadgesPanel), h(FormPanel), h(OverlaysPanel), h(TablePanel), h(NavPanel));
  }
  root("components").render(h(Components));

  /* ---------- States matrix ---------- */
  var NA = h("span", { className: "na", "aria-label": "Not applicable" }, "—");
  function stateRows() {
    function btn(variant) {
      return {
        id: "btn-" + variant, name: "Button, " + variant,
        cells: [
          h(B.Button, { variant: variant }, "Save"), h(B.Button, { variant: variant, className: "is-hover" }, "Save"), h(B.Button, { variant: variant, className: "is-focus" }, "Save"),
          NA, h(B.Button, { variant: variant, disabled: true }, "Save"), NA, h(B.Button, { variant: variant, loading: true }, "Saving")]
      };
    }
    function field(kind) {
      var C = kind === "select" ? B.Select : B.Field;
      function f(extra) {
        var props = Object.assign({ label: kind === "select" ? "County" : "Acres", className: "specimen" }, kind === "select" ? { options: ["Llano", "Burnet"] } : { defaultValue: "2.5" }, extra);
        return h(C, props);
      }
      return {
        id: kind, name: kind === "select" ? "Select" : "Text field",
        cells: [f(), f({ controlClassName: "is-hover" }), f({ controlClassName: "is-focus" }), NA, f({ disabled: true }), f({ error: "Enter a value." }), NA]
      };
    }
    function choice(type) {
      function c(extra) { return h(B.Choice, Object.assign({ type: type, name: "st-" + type, label: "Notify me" }, extra)); }
      return {
        id: type, name: type === "radio" ? "Radio" : "Checkbox",
        cells: [c(), c({ className: "is-hover" }), c({ className: "is-focus" }), c({ defaultChecked: true }), c({ disabled: true }), NA, NA]
      };
    }
    function tab(extra, selected) {
      return h("div", { role: "tablist", "aria-label": "Tab specimen" }, h("button", { type: "button", role: "tab", tabIndex: -1, className: "bb-tabs__tab" + (extra ? " " + extra : ""), "aria-selected": selected ? "true" : "false" }, "Sightings"));
    }
    function link(cls, current) { return h("a", { href: "#states", className: "bb-nav__link" + (cls ? " " + cls : ""), "aria-current": current ? "page" : undefined }, "Reports"); }
    function page(cls, extra) { return h("button", Object.assign({ type: "button", className: "bb-page" + (cls ? " " + cls : "") }, extra), "3"); }
    function sort(cls) { return h("span", { className: "bb-table specimen-th" }, h("button", { type: "button", className: "bb-sort" + (cls ? " " + cls : "") }, "County", h("span", { className: "bb-sort__icon", "aria-hidden": "true" }))); }
    return [
      btn("primary"), btn("accent"), btn("secondary"), btn("quiet"), btn("danger"),
      field("input"), field("select"), choice("checkbox"), choice("radio"),
      { id: "tab", name: "Tab", cells: [tab("", false), tab("is-hover", false), tab("is-focus", false), tab("", true), NA, NA, NA] },
      { id: "navlink", name: "Navigation link", cells: [link("", false), link("is-hover", false), link("is-focus", false), link("", true), NA, NA, NA] },
      { id: "page", name: "Page button", cells: [page(""), page("is-hover"), page("is-focus"), page("", { "aria-current": "page" }), page("", { disabled: true }), NA, NA] },
      { id: "sort", name: "Sort header", cells: [sort(""), sort("is-hover"), sort("is-focus"), NA, NA, NA, NA] }
    ];
  }
  var STATE_NAMES = ["Default", "Hover", "Focus", "Selected", "Disabled", "Error", "Loading"];
  function States() {
    var rows = stateRows();
    var cols = [{ key: "name", label: "Component" }].concat(STATE_NAMES.map(function (n, i) {
      return { key: "s" + i, label: n, render: function (r) { return r.cells[i]; } };
    }));
    return h(B.Table, { compact: true, className: "states", caption: "Every state, side by side, in the current theme", rows: rows, columns: cols });
  }
  root("states").render(h(States));

  /* ---------- Contrast checker ---------- */
  var PAIRS = [
    ["ink", "surface", 4.5, "Body text on the page"], ["ink", "surface-raised", 4.5, "Body text on panels"],
    ["ink-muted", "surface", 4.5, "Secondary text"], ["ink-muted", "surface-raised", 4.5, "Secondary text on panels"], ["ink-muted", "surface-sunken", 4.5, "Table header text"],
    ["bluebonnet", "surface", 4.5, "Links"], ["bluebonnet", "surface-raised", 4.5, "Links on panels"], ["bluebonnet-deep", "surface", 4.5, "Link hover"], ["link-visited", "surface", 4.5, "Visited links"],
    ["on-bluebonnet", "bluebonnet", 4.5, "Primary button label"], ["on-paintbrush", "paintbrush", 4.5, "Accent button label"], ["on-danger", "danger", 4.5, "Danger button label"], ["on-firewheel", "firewheel", 4.5, "Firewheel badge and selection"],
    ["bluebonnet", "bluebonnet-soft", 4.5, "Info badge and alert"], ["paintbrush", "paintbrush-soft", 4.5, "Paintbrush badge"], ["success", "success-soft", 4.5, "Success badge and alert"],
    ["warning", "warning-soft", 4.5, "Warning badge and alert"], ["danger", "danger-soft", 4.5, "Danger badge and alert"], ["danger", "surface-raised", 4.5, "Field error text"],
    ["map-label", "map-land", 4.5, "Map labels on land"], ["map-label", "map-water", 4.5, "Map labels on water"],
    ["line-strong", "surface-raised", 3, "Input and checkbox border (non-text)"], ["line-strong", "surface", 3, "Control border on the page (non-text)"],
    ["bluebonnet", "surface", 3, "Focus ring on the page (non-text)"], ["bluebonnet", "surface-raised", 3, "Focus ring on panels (non-text)"]
  ];
  function lum(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
      .reduce(function (a, v, i) { return a + v * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function Contrast(p) {
    var colors = {};
    p.tokens.color.tokens.forEach(function (t) { colors[t.name] = t.value; });
    function resolve(name, theme) {
      var v = colors[name]; if (typeof v === "string") { var m = /^\{(.+)\}$/.exec(v); return m ? resolve(m[1], theme) : v; }
      return v[theme] || v.light;
    }
    var fails = 0;
    var rows = PAIRS.map(function (pr, i) {
      var r = { id: i, fg: pr[0], bg: pr[1], need: pr[2], what: pr[3] };
      ["light", "dark"].forEach(function (th) { r[th] = ratio(resolve(pr[0], th), resolve(pr[1], th)); if (r[th] < pr[2]) fails++; });
      return r;
    });
    function cell(th) {
      return function (r) {
        var v = r[th], ok = v >= r.need;
        var grade = !ok ? "Fail" : r.need === 3 ? "Pass" : v >= 7 ? "AAA" : "AA";
        return h("span", { className: "contrast-cell" }, h("span", null, v.toFixed(2) + ":1"), h(B.Badge, { tone: ok ? "success" : "danger" }, grade));
      };
    }
    return h(React.Fragment, null,
      h(B.Alert, { tone: fails ? "warning" : "success", title: fails ? fails + " pairs fall short of their target" : "Every pair meets its target in both themes" },
        "Text pairs need 4.5:1 (WCAG AA); borders and focus rings need 3:1. Ratios are computed from tokens.json when the page loads, so they stay in step with the tokens."),
      h(B.Table, { compact: true, caption: "Foreground and background token pairs", rows: rows, columns: [
        { key: "sample", label: "Sample", render: function (r) { return h("span", { className: "contrast-sample", style: { color: "var(--" + r.fg + ")", background: "var(--" + r.bg + ")" } }, "Aa"); } },
        { key: "what", label: "Used for", sortable: true },
        { key: "pair", label: "Tokens", render: function (r) { return h("code", null, r.fg + " on " + r.bg); } },
        { key: "need", label: "Needs", numeric: true, sortable: true, render: function (r) { return r.need + ":1"; } },
        { key: "light", label: "Light", numeric: true, sortable: true, render: cell("light") },
        { key: "dark", label: "Dark", numeric: true, sortable: true, render: cell("dark") }
      ] }));
  }

  /* ---------- Do and don't ---------- */
  function Card(p) {
    return h("figure", { className: "dd dd--" + (p.good ? "do" : "dont") },
      h("div", { className: "dd__demo" }, p.children),
      h("figcaption", null, h(B.Badge, { tone: p.good ? "success" : "danger", dot: true }, p.good ? "Do" : "Don't"), h("span", null, p.text)));
  }
  function miniTable(unitInHeader) {
    return h("table", { className: "bb-table bb-table--compact", style: { background: "var(--surface-raised)" } },
      h("thead", null, h("tr", null, h("th", { scope: "col" }, "County"), h("th", { scope: "col", className: unitInHeader ? "bb-num" : undefined }, unitInHeader ? "Route (mi)" : "Route"))),
      h("tbody", null, [["Llano", "38.2"], ["Burnet", "21.0"]].map(function (r) {
        return h("tr", { key: r[0] }, h("td", null, r[0]), h("td", { className: unitInHeader ? "bb-num" : undefined }, unitInHeader ? r[1] : r[1] + " mi"));
      })));
  }
  function Guidance() {
    return h("div", { className: "dd-grid" },
      h(Card, { good: true, text: "Sentence case, a verb and a noun: the label says what happens." }, h("div", { className: "row" }, h(B.Button, null, "Save report"), h(B.Button, { variant: "quiet" }, "Cancel"))),
      h(Card, { good: false, text: "Title Case and vague labels make people read twice." }, h("div", { className: "row" }, h(B.Button, null, "Submit"), h(B.Button, { variant: "quiet" }, "Go Back"))),
      h(Card, { good: true, text: "One primary action. Everything else steps back." }, h("div", { className: "row" }, h(B.Button, null, "Plan a drive"), h(B.Button, { variant: "secondary" }, "Export CSV"), h(B.Button, { variant: "quiet" }, "Cancel"))),
      h(Card, { good: false, text: "Three loud buttons: nothing is the next step." }, h("div", { className: "row" }, h(B.Button, null, "Plan a drive"), h(B.Button, { variant: "accent" }, "Export CSV"), h(B.Button, { variant: "danger" }, "Cancel"))),
      h(Card, { good: true, text: "Say what happened and how to fix it. No apology, no exclamation." }, h(B.Alert, { tone: "danger", title: "Upload failed" }, "The photo is larger than 20 MB. Choose a smaller file and try again.")),
      h(Card, { good: false, text: "Cute and unhelpful: nothing to act on." }, h(B.Alert, { tone: "danger", title: "Oops! Something went wrong :(" }, "Please try again later.")),
      h(Card, { good: true, text: "Units in the header, numbers right-aligned." }, miniTable(true)),
      h(Card, { good: false, text: "Units repeated in every cell, numbers left-aligned." }, miniTable(false)),
      h(Card, { good: true, text: "Status in words, with the color as a second cue." }, h("div", { className: "row" }, h(B.Badge, { tone: "success", dot: true }, "Peak bloom"), h(B.Badge, { tone: "danger", dot: true }, "Road closed"))),
      h(Card, { good: false, text: "Color alone fails for one in twelve men and in bright sun." }, h("div", { className: "row" }, h("span", { className: "bb-legend__swatch", style: { background: "var(--success)", width: 18, height: 18 } }), h("span", { className: "bb-legend__swatch", style: { background: "var(--danger)", width: 18, height: 18 } }))));
  }

  /* ---------- Map specimen ---------- */
  var COUNTIES = [
    ["San Saba", 12], ["Lampasas", 24], ["Bell", 31], ["Milam", 8],
    ["Llano", 78], ["Burnet", 64], ["Williamson", 41], ["Lee", 19],
    ["Gillespie", 55], ["Blanco", 47], ["Travis", 36], ["Bastrop", 22],
    ["Kendall", 29], ["Hays", 26], ["Caldwell", 14], ["Gonzales", 6]
  ];
  var BINS = [10, 25, 40, 55, 70, 85];
  function binOf(v) { var i = 0; while (i < BINS.length && v >= BINS[i]) i++; return i + 1; }
  function MapSpecimen() {
    var W = 84, H = 64, X0 = 12, Y0 = 12;
    var tiles = COUNTIES.map(function (c, i) {
      var x = X0 + (i % 4) * W, y = Y0 + Math.floor(i / 4) * H;
      return h("g", { key: c[0] },
        h("rect", { x: x, y: y, width: W, height: H, fill: "var(--chart-seq-" + binOf(c[1]) + ")", stroke: "var(--map-boundary)", strokeWidth: 1 }),
        h("text", { x: x + W / 2, y: y + H / 2 - 2, textAnchor: "middle", className: "map-label" }, c[0]),
        h("text", { x: x + W / 2, y: y + H / 2 + 12, textAnchor: "middle", className: "map-label map-label--num" }, c[1] + "%"));
    });
    return h("div", { className: "map-wrap" },
      h("svg", { viewBox: "0 0 360 280", role: "img", "aria-label": "Schematic county map, shaded by share of roadside in bloom. Llano 78 percent, Burnet 64 percent, Gillespie 55 percent, lowest in Gonzales at 6 percent." },
        h("rect", { x: 0, y: 0, width: 360, height: 280, fill: "var(--map-land)" }),
        tiles,
        h("path", { d: "M12 204 C 60 198, 100 208, 150 203 S 250 199, 348 205", fill: "none", stroke: "var(--map-water)", strokeWidth: 8, strokeLinecap: "round" }),
        h("g", { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" },
          h("polyline", { points: "12,140 96,137 180,142 264,138 348,141", stroke: "var(--map-boundary)", strokeWidth: 4.5 }),
          h("polyline", { points: "12,140 96,137 180,142 264,138 348,141", stroke: "var(--map-road)", strokeWidth: 2.5 })),
        h("circle", { cx: 22, cy: 150, r: 3.5, fill: "var(--map-label)", stroke: "var(--map-land)", strokeWidth: 1.5 }),
        h("text", { x: 29, y: 154, className: "map-label map-label--city" }, "Fredericksburg"),
        h("circle", { cx: 190, cy: 150, r: 3.5, fill: "var(--map-label)", stroke: "var(--map-land)", strokeWidth: 1.5 }),
        h("text", { x: 197, y: 154, className: "map-label map-label--city" }, "Austin")),
      h("p", { className: "bb-chart__source" }, "Schematic: sixteen counties as tiles, not to scale. Sample data."));
  }
  function MapLegend() {
    return h("div", { className: "stack" },
      h(B.Legend, { title: "Share of roadside in bloom", ramp: [1, 2, 3, 4, 5, 6, 7].map(function (i) { return "var(--chart-seq-" + i + ")"; }), min: "0%", max: "100%", noData: "No survey" }),
      h("p", { className: "map-note" }, "Bins at 10, 25, 40, 55, 70 and 85 percent give seven classes, one per step. Lower classes are lighter in the light theme and darker in the dark theme."));
  }
  function MapTokens(p) {
    var theme = "light";
    return h("div", { className: "map-tokens" }, p.tokens.color.tokens.filter(function (t) { return /^map-/.test(t.name); }).map(function (t) {
      return h("div", { key: t.name, className: "map-token" },
        h("span", { className: "map-token__chip", style: { background: "var(--" + t.name + ")" } }),
        h("div", null, h("code", null, t.name), h("div", { className: "sw__use" }, t.usage.replace(/`/g, ""))));
    }));
  }

  /* ---------- Template previews ---------- */
  function setupTemplates() {
    var frame = document.getElementById("tpl-frame"), stage = document.getElementById("tpl-stage");
    if (!frame) return;
    function sync() {
      try {
        var d = frame.contentDocument && frame.contentDocument.documentElement, r = document.documentElement;
        if (!d) return;
        ["data-theme", "data-density"].forEach(function (a) { if (r.hasAttribute(a)) d.setAttribute(a, r.getAttribute(a)); else d.removeAttribute(a); });
      } catch (e) {}
    }
    frame.addEventListener("load", sync);
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-density"] });
    function pick(groupId, attr, apply) {
      var group = document.getElementById(groupId);
      group.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        group.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        apply(b.getAttribute(attr));
      });
    }
    pick("tpl-pick", "data-tpl", function (v) { frame.src = "templates/" + v + ".html"; });
    pick("tpl-size", "data-w", function (v) { stage.style.setProperty("--tpl-w", v); });
  }

  /* ---------- Changelog ---------- */
  function setupChangelog() {
    var box = document.getElementById("changelog");
    if (!box) return;
    fetch("CHANGELOG.md").then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (md) {
      box.textContent = "";
      var list = null;
      function inline(el, text) {
        text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).forEach(function (part) {
          if (/^`.*`$/.test(part)) { var c = document.createElement("code"); c.textContent = part.slice(1, -1); el.appendChild(c); }
          else if (/^\*\*.*\*\*$/.test(part)) { var b = document.createElement("strong"); inline(b, part.slice(2, -2)); el.appendChild(b); }
          else el.appendChild(document.createTextNode(part));
        });
      }
      md.split("\n").forEach(function (line) {
        var m;
        if ((m = /^## (.+)/.exec(line))) { list = null; var h3 = document.createElement("h3"); inline(h3, m[1]); box.appendChild(h3); }
        else if ((m = /^- (.+)/.exec(line))) { if (!list) { list = document.createElement("ul"); box.appendChild(list); } var li = document.createElement("li"); inline(li, m[1]); list.appendChild(li); }
        else if (line.trim() && !/^# /.test(line)) { list = null; var p = document.createElement("p"); inline(p, line); box.appendChild(p); }
      });
    }).catch(function () { box.textContent = "Couldn't load CHANGELOG.md."; });
  }

  /* ---------- Boot ---------- */
  fetch("tokens.json").then(function (r) { return r.json(); }).then(function (tokens) {
    root("contrast").render(h(Contrast, { tokens: tokens }));
    root("map-tokens").render(h(MapTokens, { tokens: tokens }));
  }).catch(function () { document.getElementById("contrast").textContent = "Couldn't load tokens.json. Open this page through a web server, not as a file."; });
  root("guidance").render(h(Guidance));
  root("map-art").render(h(MapSpecimen));
  root("map-legend").render(h(MapLegend));
  setupTemplates();
  setupChangelog();
})();

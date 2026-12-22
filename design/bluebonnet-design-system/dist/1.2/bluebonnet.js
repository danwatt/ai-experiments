/* @ds-bundle: {"format":4,"namespace":"Bluebonnet","components":[{"name":"Button"},{"name":"Field"},{"name":"Choice"},{"name":"Badge"},{"name":"Alert"},{"name":"Tabs"},{"name":"Table"},{"name":"Select"},{"name":"Spinner"},{"name":"Skeleton"},{"name":"Dialog"},{"name":"Tooltip"},{"name":"Popover"},{"name":"Pagination"},{"name":"Navbar"},{"name":"Breadcrumbs"},{"name":"SideNav"},{"name":"Toast"},{"name":"Toaster"},{"name":"Stat"},{"name":"Legend"},{"name":"StatStrip"},{"name":"Sparkline"},{"name":"ReportHeader"},{"name":"Takeaway"},{"name":"Caveat"},{"name":"Update"},{"name":"Methods"},{"name":"Sources"},{"name":"Cite"},{"name":"Segmented"},{"name":"Bars"}]} */
(function () {
  var R = window.React, h = R.createElement;
  var uid = 0;
  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(" "); }
  function rest(props, keys) {
    var out = {};
    for (var k in props) if (Object.prototype.hasOwnProperty.call(props, k) && keys.indexOf(k) < 0) out[k] = props[k];
    return out;
  }
  function useId(given) {
    var ref = R.useRef(null);
    if (ref.current === null) ref.current = given || "bb-" + (++uid);
    return ref.current;
  }
  var ICONS = {
    info: "M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4.2a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2ZM11.2 14H8.8v-1.4h.6V10h-.6V8.8h1.8v3.8h.6Z",
    success: "M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-1.2 11.4L5.4 10l1.1-1.1 2.3 2.3 4.7-4.7 1.1 1.1Z",
    warning: "M10 2.2 1.6 17h16.8ZM10.9 14.6H9.1v-1.8h1.8Zm0-3H9.1V7.4h1.8Z",
    danger: "M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm.9 12.6H9.1v-1.8h1.8Zm0-3.2H9.1V5.6h1.8Z"
  };
  function Icon(p) {
    return h("svg", { className: p.className, viewBox: "0 0 20 20", width: 20, height: 20, "aria-hidden": "true", fill: "currentColor" },
      h("path", { d: ICONS[p.name] }));
  }

  function Spinner(p) {
    return h("span", { className: cx("bb-spinner", p.size === "lg" && "bb-spinner--lg", p.className), role: p.label === null ? undefined : "status" },
      p.label === null ? null : h("span", { className: "bb-sr-only" }, p.label || "Loading"));
  }

  function Button(p) {
    var variant = p.variant || "primary", size = p.size || "md";
    return h("button", Object.assign({ type: "button" }, rest(p, ["variant", "size", "className", "children", "loading"]), {
      disabled: p.disabled || p.loading,
      "aria-busy": p.loading ? "true" : undefined,
      className: cx("bb-btn", "bb-btn--" + variant, size === "sm" && "bb-btn--sm", p.loading && "bb-btn--loading", p.className)
    }), p.loading ? h(Spinner, { label: null }) : null, p.children);
  }

  function Field(p) {
    var id = useId(p.id);
    var hintId = id + "-hint", errId = id + "-err";
    var described = [p.hint && hintId, p.error && errId].filter(Boolean).join(" ") || undefined;
    var control = h(p.multiline ? "textarea" : "input", Object.assign(
      rest(p, ["label", "hint", "error", "multiline", "id", "className", "controlClassName"]),
      { id: id, className: cx("bb-field__control", p.controlClassName), "aria-invalid": p.error ? "true" : undefined, "aria-describedby": described }
    ));
    return h("div", { className: cx("bb-field", p.error && "bb-field--invalid", p.className) },
      h("label", { className: "bb-field__label", htmlFor: id }, p.label),
      control,
      p.hint ? h("p", { className: "bb-field__hint", id: hintId }, p.hint) : null,
      p.error ? h("p", { className: "bb-field__error", id: errId }, h(Icon, { name: "danger" }), p.error) : null
    );
  }

  function Choice(p) {
    var type = p.type === "radio" ? "radio" : "checkbox";
    return h("label", { className: cx("bb-choice", p.className) },
      h("input", Object.assign(rest(p, ["label", "hint", "type", "className"]), { type: type })),
      h("span", { className: "bb-choice__text" }, p.label),
      p.hint ? h("span", { className: "bb-choice__hint" }, p.hint) : null
    );
  }

  function Badge(p) {
    var tone = p.tone || "neutral";
    return h("span", Object.assign(rest(p, ["tone", "dot", "className", "children"]), { className: cx("bb-badge", "bb-badge--" + tone, p.className) }),
      p.dot ? h("span", { className: "bb-badge__dot", "aria-hidden": "true" }) : null, p.children);
  }

  function Alert(p) {
    var tone = p.tone || "info";
    var role = tone === "danger" || tone === "warning" ? "alert" : "status";
    return h("div", Object.assign({ role: role }, rest(p, ["tone", "title", "className", "children"]), { className: cx("bb-alert", "bb-alert--" + tone, p.className) }),
      h(Icon, { name: tone, className: "bb-alert__icon" }),
      h("div", null,
        p.title ? h("p", { className: "bb-alert__title" }, p.title) : null,
        p.children ? h("div", { className: "bb-alert__body" }, p.children) : null));
  }

  function Tabs(p) {
    var items = p.items || [];
    var base = useId(p.id);
    var st = R.useState(p.defaultId || (items[0] && items[0].id));
    var active = p.value !== undefined ? p.value : st[0];
    function select(id) { if (p.value === undefined) st[1](id); if (p.onChange) p.onChange(id); }
    function onKey(e) {
      var i = items.findIndex(function (t) { return t.id === active; });
      var next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
      if (next === null) return;
      e.preventDefault();
      next = (next + items.length) % items.length;
      select(items[next].id);
      var el = document.getElementById(base + "-tab-" + items[next].id);
      if (el) el.focus();
    }
    var current = items.find(function (t) { return t.id === active; });
    return h("div", { className: cx("bb-tabs", p.className) },
      h("div", { className: "bb-tabs__list", role: "tablist", "aria-label": p.label, onKeyDown: onKey },
        items.map(function (t) {
          var on = t.id === active;
          return h("button", {
            key: t.id, type: "button", role: "tab", id: base + "-tab-" + t.id, className: "bb-tabs__tab",
            "aria-selected": on ? "true" : "false", "aria-controls": base + "-panel", tabIndex: on ? 0 : -1,
            onClick: function () { select(t.id); }
          }, t.label);
        })),
      h("div", { className: "bb-tabs__panel", role: "tabpanel", id: base + "-panel", "aria-labelledby": current ? base + "-tab-" + current.id : undefined },
        current ? current.content : null));
  }

  function compareValues(a, b) {
    if (typeof a === "number" && typeof b === "number") return a - b;
    return String(a).localeCompare(String(b), undefined, { numeric: true });
  }

  function Table(p) {
    var cols = p.columns || [], rows = p.rows || [];
    var st = R.useState(p.defaultSort || null);
    var controlled = p.sort !== undefined;
    var sort = controlled ? p.sort : st[0];
    function toggle(key) {
      var next = sort && sort.key === key ? (sort.dir === "ascending" ? { key: key, dir: "descending" } : null) : { key: key, dir: "ascending" };
      if (!controlled) st[1](next);
      if (p.onSort) p.onSort(next);
    }
    var shown = rows;
    if (!controlled && sort) {
      var col = cols.find(function (c) { return c.key === sort.key; });
      if (col) {
        var val = col.sortValue || function (r) { return r[col.key]; };
        shown = rows.slice().sort(function (a, b) { return (sort.dir === "ascending" ? 1 : -1) * compareValues(val(a), val(b)); });
      }
    }
    return h("div", { className: cx("bb-table-wrap", p.className) },
      h("table", { className: cx("bb-table", p.compact && "bb-table--compact") },
        p.caption ? h("caption", null, p.caption) : null,
        h("thead", null, h("tr", null, cols.map(function (c) {
          var on = sort && sort.key === c.key;
          return h("th", { key: c.key, scope: "col", className: c.numeric ? "bb-num" : undefined, "aria-sort": c.sortable ? (on ? sort.dir : "none") : undefined },
            c.sortable
              ? h("button", { type: "button", className: "bb-sort", onClick: function () { toggle(c.key); } }, c.label, h("span", { className: "bb-sort__icon", "aria-hidden": "true" }))
              : c.label);
        }))),
        h("tbody", null, shown.map(function (r, i) {
          return h("tr", { key: r.id || i }, cols.map(function (c) {
            var v = c.render ? c.render(r) : r[c.key];
            return h("td", { key: c.key, className: c.numeric ? "bb-num" : undefined }, v);
          }));
        }))));
  }

  function Select(p) {
    var id = useId(p.id);
    var hintId = id + "-hint", errId = id + "-err";
    var described = [p.hint && hintId, p.error && errId].filter(Boolean).join(" ") || undefined;
    var options = (p.options || []).map(function (o) {
      var opt = typeof o === "string" ? { value: o, label: o } : o;
      return h("option", { key: opt.value, value: opt.value, disabled: opt.disabled }, opt.label);
    });
    return h("div", { className: cx("bb-field", p.error && "bb-field--invalid", p.className) },
      h("label", { className: "bb-field__label", htmlFor: id }, p.label),
      h("select", Object.assign(rest(p, ["label", "hint", "error", "options", "placeholder", "id", "className", "controlClassName", "children"]),
        p.placeholder && p.value === undefined && p.defaultValue === undefined ? { defaultValue: "" } : null,
        { id: id, className: cx("bb-field__control", "bb-select", p.controlClassName), "aria-invalid": p.error ? "true" : undefined, "aria-describedby": described }),
        p.placeholder ? h("option", { value: "", disabled: true, hidden: true }, p.placeholder) : null, options, p.children),
      p.hint ? h("p", { className: "bb-field__hint", id: hintId }, p.hint) : null,
      p.error ? h("p", { className: "bb-field__error", id: errId }, h(Icon, { name: "danger" }), p.error) : null
    );
  }

  function Skeleton(p) {
    var shape = p.shape || "text";
    var style = Object.assign({}, p.style, p.width !== undefined ? { width: p.width } : null, p.height !== undefined ? { height: p.height } : null);
    if (shape === "text" && p.lines > 1) {
      return h("div", { "aria-hidden": "true", className: p.className }, Array.from({ length: p.lines }, function (_, i) {
        return h("span", { key: i, className: "bb-skeleton bb-skeleton--text", style: i === p.lines - 1 ? { width: "60%" } : undefined });
      }));
    }
    return h("span", { "aria-hidden": "true", className: cx("bb-skeleton", "bb-skeleton--" + shape, p.className), style: style });
  }

  function Dialog(p) {
    var ref = R.useRef(null);
    var id = useId(p.id);
    R.useEffect(function () {
      var d = ref.current;
      if (!d) return;
      if (p.open && !d.open) d.showModal();
      if (!p.open && d.open) d.close();
    }, [p.open]);
    return h("dialog", {
      ref: ref, id: id, className: cx("bb-dialog", p.className), "aria-labelledby": id + "-title",
      onClose: function () { if (p.onClose) p.onClose(); },
      onClick: function (e) { if (e.target === ref.current && p.onClose) p.onClose(); }
    },
      h("div", { className: "bb-dialog__head" }, h("h2", { className: "bb-dialog__title", id: id + "-title" }, p.title)),
      h("div", { className: "bb-dialog__body" }, p.children),
      p.actions ? h("div", { className: "bb-dialog__foot" }, p.actions) : null);
  }

  function Tooltip(p) {
    var id = useId(p.id);
    var st = R.useState(false), dismissed = st[0], setDismissed = st[1];
    var child = R.Children.only(p.children);
    return h("span", {
      className: cx("bb-tooltip", p.className), "data-dismissed": dismissed ? "" : undefined,
      onKeyDown: function (e) { if (e.key === "Escape") setDismissed(true); },
      onMouseEnter: function () { setDismissed(false); }, onBlur: function () { setDismissed(false); }
    }, R.cloneElement(child, { "aria-describedby": id }),
      h("span", { className: "bb-tooltip__tip", role: "tooltip", id: id }, p.text));
  }

  function Popover(p) {
    var id = useId(p.id);
    var st = R.useState(false), open = st[0], setOpen = st[1];
    var root = R.useRef(null), btn = R.useRef(null);
    R.useEffect(function () {
      if (!open) return;
      function away(e) { if (root.current && !root.current.contains(e.target)) setOpen(false); }
      function key(e) { if (e.key === "Escape") { setOpen(false); if (btn.current) btn.current.focus(); } }
      document.addEventListener("pointerdown", away);
      document.addEventListener("keydown", key);
      return function () { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
    }, [open]);
    return h("div", { ref: root, className: cx("bb-popover", p.align === "end" && "bb-popover--end", p.className) },
      h("button", { ref: btn, type: "button", className: cx("bb-btn", "bb-btn--" + (p.variant || "secondary")), "aria-expanded": open ? "true" : "false", "aria-controls": id, onClick: function () { setOpen(!open); } }, p.label),
      h("div", { className: "bb-popover__panel", id: id, role: "dialog", "aria-label": p.label, hidden: !open }, p.children));
  }

  function Pagination(p) {
    var page = p.page, last = p.pageCount, label = p.label || "Pagination";
    function go(n) { if (n >= 1 && n <= last && n !== page && p.onChange) p.onChange(n); }
    var nums = [];
    for (var n = 1; n <= last; n++) if (n === 1 || n === last || Math.abs(n - page) <= 1) nums.push(n);
    var items = [];
    nums.forEach(function (n, i) {
      if (i > 0 && n - nums[i - 1] > 1) items.push("gap" + n);
      items.push(n);
    });
    return h("nav", { className: cx("bb-pagination", p.className), "aria-label": label },
      h("button", { type: "button", className: "bb-page", disabled: page <= 1, onClick: function () { go(page - 1); } }, "Previous"),
      h("ul", { className: "bb-pagination__list" }, items.map(function (it) {
        if (typeof it === "string") return h("li", { key: it }, h("span", { className: "bb-page bb-page--gap" }, "…"));
        return h("li", { key: it }, h("button", { type: "button", className: "bb-page", "aria-label": "Page " + it, "aria-current": it === page ? "page" : undefined, onClick: function () { go(it); } }, it));
      })),
      h("button", { type: "button", className: "bb-page", disabled: page >= last, onClick: function () { go(page + 1); } }, "Next"));
  }

  function Navbar(p) {
    return h("nav", { className: cx("bb-nav", p.className), "aria-label": p.label || "Main" },
      h("a", { className: "bb-nav__brand", href: p.brandHref || "/" }, p.brand),
      h("ul", { className: "bb-nav__links" }, (p.links || []).map(function (l) {
        return h("li", { key: l.href + l.label }, h("a", { className: "bb-nav__link", href: l.href, "aria-current": l.current ? "page" : undefined }, l.label));
      })),
      p.children ? h("div", { className: "bb-nav__end" }, p.children) : null);
  }

  function Breadcrumbs(p) {
    var items = p.items || [];
    return h("nav", { className: cx("bb-crumbs", p.className), "aria-label": p.label || "Breadcrumb" },
      h("ol", null, items.map(function (it, i) {
        var last = i === items.length - 1;
        return h("li", { key: it.label }, last || !it.href ? h("a", { "aria-current": "page" }, it.label) : h("a", { href: it.href }, it.label));
      })));
  }

  function SideNav(p) {
    return h("nav", { className: cx("bb-sidenav", p.className), "aria-label": p.label || "Section" },
      (p.sections || []).map(function (sec, i) {
        return h(R.Fragment, { key: i },
          sec.heading ? h("p", { className: "bb-sidenav__heading" }, sec.heading) : null,
          sec.links.map(function (l) {
            return h("a", { key: l.label, className: "bb-sidenav__link", href: l.href, "aria-current": l.current ? "page" : undefined }, l.label, l.badge ? h(Badge, { tone: l.badgeTone }, l.badge) : null);
          }));
      }));
  }

  function Toast(p) {
    var tone = p.tone || "info";
    var dur = p.duration === undefined ? 6000 : p.duration;
    var paused = R.useRef(false);
    R.useEffect(function () {
      if (!dur || !p.onDismiss) return;
      var left = dur, last = Date.now();
      var t = setInterval(function () {
        var now = Date.now();
        if (!paused.current) left -= now - last;
        last = now;
        if (left <= 0) { clearInterval(t); p.onDismiss(); }
      }, 200);
      return function () { clearInterval(t); };
    }, [dur]);
    return h("div", {
      className: cx("bb-toast", "bb-toast--" + tone, p.className), role: tone === "danger" || tone === "warning" ? "alert" : "status",
      onMouseEnter: function () { paused.current = true; }, onMouseLeave: function () { paused.current = false; },
      onFocus: function () { paused.current = true; }, onBlur: function () { paused.current = false; }
    },
      h(Icon, { name: tone, className: "bb-toast__icon" }),
      h("div", null,
        p.title ? h("p", { className: "bb-toast__title" }, p.title) : null,
        p.children ? h("p", { className: "bb-toast__body" }, p.children) : null,
        p.action ? h("div", { className: "bb-toast__actions" }, h(Button, { size: "sm", variant: "quiet", onClick: p.action.onClick }, p.action.label)) : null),
      p.onDismiss ? h("button", { type: "button", className: "bb-toast__close", "aria-label": "Dismiss", onClick: p.onDismiss }, "×") : null);
  }

  function Toaster(p) {
    return h("div", { className: "bb-toaster", "aria-live": "polite" }, (p.toasts || []).map(function (t) {
      return h(Toast, { key: t.id, tone: t.tone, title: t.title, duration: t.duration, action: t.action, onDismiss: function () { p.onDismiss(t.id); } }, t.message);
    }));
  }

  function Stat(p) {
    var arrow = p.trend === "up" ? "\u25B2" : p.trend === "down" ? "\u25BC" : "\u25AC";
    var meter = p.meter ? h("span", { className: "bb-stat__meter", "aria-hidden": "true", style: { "--v": p.meter.value, "--ref": p.meter.ref } }) : null;
    return h("div", { className: cx("bb-stat", p.focus && "is-focus", p.className) },
      h("p", { className: "bb-stat__label" }, p.label),
      h("p", { className: "bb-stat__value" }, p.value, p.unit ? h("span", { className: "bb-stat__unit" }, p.unit) : null),
      meter,
      p.compare ? h("p", { className: "bb-stat__compare" }, p.compare) : null,
      p.delta ? h("span", { className: cx("bb-stat__delta", p.tone && "bb-stat__delta--" + p.tone) },
        h("span", { "aria-hidden": "true" }, arrow),
        h("span", { className: "bb-sr-only" }, p.trend === "up" ? "Up " : p.trend === "down" ? "Down " : "No change, "), p.delta) : null,
      p.spark ? h("span", { className: "bb-stat__spark", style: p.focus ? { color: "var(--chart-focus)" } : null }, h(Sparkline, p.spark)) : null,
      p.note ? h("p", { className: "bb-stat__note" }, p.note) : null);
  }

  function StatStrip(p) {
    return h("div", { className: cx("bb-stats", p.className), role: "group", "aria-label": p.label }, p.children);
  }

  /* ---------- Report pieces (1.2) ---------- */
  function Sparkline(p) {
    var vals = p.values || [], pts = [];
    vals.forEach(function (v, i) { if (typeof v === "number" && isFinite(v)) pts.push([i, v]); });
    if (pts.length < 2) return null;
    var W = 100, H = 24, pad = 2, band = p.band;
    var all = pts.map(function (q) { return q[1]; }).concat(band || []);
    var lo = p.min != null ? p.min : Math.min.apply(null, all), hi = p.max != null ? p.max : Math.max.apply(null, all);
    function x(i) { return pad + (i / (vals.length - 1)) * (W - pad * 2); }
    function y(v) { return hi === lo ? H / 2 : pad + (1 - (v - lo) / (hi - lo)) * (H - pad * 2); }
    var d = pts.map(function (q, k) { return (k ? "L" : "M") + x(q[0]).toFixed(1) + "," + y(q[1]).toFixed(1); }).join("");
    var last = pts[pts.length - 1];
    return h("svg", { className: cx("bb-spark", p.className), viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none", role: p.label ? "img" : undefined, "aria-label": p.label || undefined, "aria-hidden": p.label ? undefined : "true" },
      band ? h("rect", { className: "bb-spark__band", x: 0, width: W, y: y(band[1]), height: Math.max(0, y(band[0]) - y(band[1])) }) : null,
      h("path", { d: d }),
      p.dot === false ? null : h("circle", { cx: x(last[0]), cy: y(last[1]), r: 2.5 }));
  }

  function ReportHeader(p) {
    var by = (p.byline || []).filter(Boolean);
    return h("header", { className: cx("bb-head", p.className) },
      p.kicker ? h("p", { className: "bb-head__kicker" }, p.kicker) : null,
      h("h1", { className: "bb-head__title" }, p.title),
      p.dek ? h("p", { className: "bb-head__dek" }, p.dek) : null,
      by.length ? h("p", { className: "bb-byline" }, by.map(function (b, i) { return h("span", { key: i }, b); })) : null,
      p.children);
  }

  function Takeaway(p) {
    var List = p.ordered ? "ol" : "ul";
    return h("aside", { className: cx("bb-takeaway", p.className), "aria-label": p.label || "The short version" },
      h("p", { className: "bb-takeaway__label" }, p.label || "The short version"),
      h(List, null, (p.items || []).map(function (it, i) { return h("li", { key: i }, it); })));
  }

  function Caveat(p) {
    return h("div", { className: cx("bb-caveat", p.className) },
      h("p", { className: "bb-caveat__label" }, p.label || "What this doesn't show"), p.children);
  }

  function Update(p) {
    return h("p", { className: cx("bb-update", p.correction && "bb-update--correction", p.className) },
      h("b", null, (p.correction ? "Correction" : "Updated") + (p.date ? " " + p.date + "." : ".")), " ", p.children);
  }

  function Methods(p) {
    return h("details", { className: cx("bb-methods", p.className), open: p.open },
      h("summary", null, p.summary || "How we did this"), h("div", { className: "bb-methods__body" }, p.children));
  }

  function Sources(p) {
    return h("ol", { className: cx("bb-sources", p.className) }, (p.items || []).map(function (s) {
      return h("li", { key: s.id, id: s.id },
        s.href ? h("a", { href: s.href }, s.title) : s.title,
        s.meta ? h(R.Fragment, null, " ", h("span", { className: "bb-sources__meta" }, s.meta)) : null);
    }));
  }

  function Cite(p) {
    return h("sup", { className: "bb-fn" }, h("a", { href: "#" + p.source, "aria-label": "Source " + p.n }, p.n));
  }

  function Segmented(p) {
    var opts = p.options || [];
    function key(e, i) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var n = opts[(i + d + opts.length) % opts.length], v = typeof n === "string" ? n : n.value;
      if (p.onChange) p.onChange(v);
      var next = e.currentTarget.parentNode.children[(i + d + opts.length) % opts.length]; if (next) next.focus();
    }
    return h("div", { className: cx("bb-seg", p.className), role: "group", "aria-label": p.label },
      opts.map(function (o, i) {
        var v = typeof o === "string" ? o : o.value, l = typeof o === "string" ? o : o.label;
        return h("button", { key: v, type: "button", "aria-pressed": String(p.value === v), onClick: function () { if (p.onChange) p.onChange(v); }, onKeyDown: function (e) { key(e, i); } }, l);
      }));
  }

  function Bars(p) {
    var rows = p.rows || [], div = !!p.diverging, num = function (v) { return typeof v === "number" && isFinite(v); };
    var fmt = p.format || function (v) { return !num(v) ? "\u2013" : div ? (v > 0 ? "+" : v < 0 ? "\u2212" : "") + Math.abs(v) : String(v); };
    var top = p.max != null ? p.max : Math.max.apply(null, rows.map(function (r) { return r.value; }).filter(num).map(function (v) { return div ? Math.abs(v) : v; }));
    var hasFocus = p.focus != null, focus = [].concat(p.focus == null ? [] : p.focus);
    var style = p.colors ? { "--bb-bars-neg": p.colors[0], "--bb-bars-pos": p.colors[1] } : undefined;
    return h("ol", { className: cx("bb-bars", hasFocus && "bb-bars--focus", div && "bb-bars--diverging", div && p.mark === "dot" && "bb-bars--dots", p.className), style: style, "aria-label": p.label },
      div && p.ends ? h("li", { key: "ends", className: "bb-bars__ends" }, p.ends.map(function (t, i) { return h("span", { key: i }, t); })) : null,
      rows.map(function (r) {
        var on = focus.indexOf(r.label) >= 0, share = num(r.value) && top ? r.value / top : 0;
        var name = [r.label, r.sub != null ? h("span", { key: "sub", className: "bb-subline" }, r.sub) : null];
        return h("li", { key: r.label, className: cx(on && "is-focus", r.estimate && "is-est", div && Math.abs(share) > 1 && "is-over") || undefined, style: { "--v": div ? Math.max(-1, Math.min(1, share)) : Math.max(0, share) } },
          p.onPick ? h("button", { type: "button", className: "bb-bars__label", "aria-current": on ? "true" : undefined, onClick: function () { p.onPick(r); } }, name)
            : h("span", { className: "bb-bars__label" }, name),
          div && !num(r.value) ? h("span", { className: "bb-bars__na" }, p.na || "No data") : h("span", { className: "bb-bars__bar", "aria-hidden": "true" }),
          h("span", { className: "bb-bars__value" }, fmt(r.value, r)));
      }));
  }

  function Legend(p) {
    var body;
    if (p.ramp) {
      body = [
        h("div", { key: "r", className: "bb-legend__ramp", role: "img", "aria-label": p.title + ": " + p.min + " to " + p.max }, p.ramp.map(function (c, i) { return h("i", { key: i, style: { background: c } }); })),
        h("div", { key: "e", className: "bb-legend__ends", "aria-hidden": "true" }, h("span", null, p.min), h("span", null, p.max))
      ];
    } else {
      body = h("ul", { className: "bb-legend__items" }, (p.items || []).map(function (it) {
        return h("li", { key: it.label, className: "bb-legend__item" }, h("span", { className: "bb-legend__swatch", style: { background: it.color }, "aria-hidden": "true" }), it.label);
      }));
    }
    var nodata = p.noData ? h("ul", { className: "bb-legend__items" }, h("li", { className: "bb-legend__item" }, h("span", { className: "bb-legend__swatch", style: { background: "var(--chart-other)" }, "aria-hidden": "true" }), p.noData)) : null;
    return h("div", { className: cx("bb-legend", p.className) }, p.title ? h("p", { className: "bb-legend__title" }, p.title) : null, body, nodata);
  }

  window.Bluebonnet = {
    Button: Button, Field: Field, Choice: Choice, Badge: Badge, Alert: Alert, Tabs: Tabs, Table: Table,
    Select: Select, Spinner: Spinner, Skeleton: Skeleton, Dialog: Dialog, Tooltip: Tooltip, Popover: Popover, Pagination: Pagination,
    Navbar: Navbar, Breadcrumbs: Breadcrumbs, SideNav: SideNav, Toast: Toast, Toaster: Toaster, Stat: Stat, Legend: Legend,
    StatStrip: StatStrip, Sparkline: Sparkline, ReportHeader: ReportHeader, Takeaway: Takeaway, Caveat: Caveat, Update: Update,
    Methods: Methods, Sources: Sources, Cite: Cite, Segmented: Segmented, Bars: Bars
  };
})();

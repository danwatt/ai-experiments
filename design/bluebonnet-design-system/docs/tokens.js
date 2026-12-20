// Token specimens drawn from tokens.json: color swatches with copy buttons, chart series and ramps, the type
// scale, spacing and radii. Fills whichever of #swatches, #series, #ramp-seq, #ramp-div, #type, #spacing,
// #radii and #ds-version the page has.
const $ = (id) => document.getElementById(id);

// Copy a token to the clipboard; the button label confirms, a live region tells screen readers.
const status = el("p", { class: "bb-sr-only", role: "status" });
document.body.append(status);
function copy(text, btn) {
  const done = () => {
    const old = btn.textContent;
    btn.textContent = "Copied"; status.textContent = `Copied ${text}`;
    setTimeout(() => { btn.textContent = old; status.textContent = ""; }, 1300);
  };
  const fallback = () => {
    const t = Object.assign(document.createElement("textarea"), { value: text });
    t.style.cssText = "position:fixed;opacity:0";
    document.body.append(t); t.select();
    try { document.execCommand("copy"); } catch (_) { /* nothing to do */ }
    t.remove(); done();
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
}
function copyButtons(name) {
  const b = (label, getText) => {
    const btn = el("button", { type: "button", class: "sw__copy", text: label, "aria-label": `Copy ${label.toLowerCase()} for ${name}` });
    btn.addEventListener("click", () => copy(getText(), btn));
    return btn;
  };
  return el("div", { class: "sw__actions" }, [
    b("var", () => `var(--${name})`),
    b("hex", () => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim()),
  ]);
}

function el(tag, attrs, kids) {
  const n = document.createElement(tag);
  for (const k in attrs || {}) {
    if (k === "text") n.textContent = attrs[k]; else if (k === "style") n.style.cssText = attrs[k]; else n.setAttribute(k, attrs[k]);
  }
  (kids || []).forEach((c) => n.append(c));
  return n;
}
function md(s) { // `code` spans in usage notes
  const span = document.createElement("span");
  s.split(/(`[^`]+`)/).forEach((part) => span.append(/^`.*`$/.test(part) ? el("code", { text: part.slice(1, -1) }) : part));
  return span;
}

const SERIES_NAMES = ["bluebonnet", "paintbrush", "agave", "firewheel", "winecup", "live oak", "verbena", "primrose", "mesquite", "blue sky", "lantana", "horsemint", "Comal", "Mexican hat", "spiderwort", "cenizo"];

try {
  const t = await (await fetch("tokens.json")).json();
  const theme0 = t.color.themes[0].id;
  if ($("ds-version")) $("ds-version").textContent = t.version;

  const series = $("series");
  if (series) t.color.tokens.forEach((tok) => {
    const m = /^chart-(\d+|other)$/.exec(tok.name);
    if (!m) return;
    series.append(el("div", null, [
      el("div", { class: "series__chip", style: `background:var(--${tok.name})` }),
      el("b", { text: tok.name }),
      el("span", { text: m[1] === "other" ? "other" : SERIES_NAMES[+m[1] - 1] + (+m[1] > 12 ? " · area maps" : +m[1] > 8 ? " · opt-in" : "") }),
    ]));
  });
  ["seq", "div"].forEach((k) => {
    const box = $(`ramp-${k}`);
    if (box) for (let i = 1; i <= 7; i++) box.append(el("i", { style: `background:var(--chart-${k}-${i})`, title: `chart-${k}-${i}` }));
  });

  const box = $("swatches");
  if (box) {
    box.textContent = "";
    t.color.tokens.forEach((tok) => {
      if (/^(chart|map)-/.test(tok.name)) return;
      const v = tok.value, light = typeof v === "string" ? v : v[theme0], dark = typeof v === "string" ? v : (v.dark || light);
      const use = el("div", { class: "sw__use" }); use.append(md(tok.usage || ""));
      box.append(el("div", { class: "sw" }, [
        el("div", { class: "sw__chip", style: `background:var(--${tok.name})` }),
        el("div", { class: "sw__body" }, [el("div", { class: "sw__name", text: tok.name }), el("div", { class: "sw__val", text: /^\{.+\}$/.test(light) ? `→ ${light.slice(1, -1)}` : light === dark ? light : `${light} · ${dark}` }), use, copyButtons(tok.name)]),
      ]));
    });
  }

  const maps = $("map-tokens");
  if (maps) {
    maps.className = "map-tokens";
    t.color.tokens.filter((tok) => /^map-/.test(tok.name)).forEach((tok) => maps.append(el("div", { class: "map-token" }, [
      el("span", { class: "map-token__chip", style: `background:var(--${tok.name})` }),
      el("div", null, [el("code", { text: tok.name }), el("div", { class: "sw__use", text: (tok.usage || "").replace(/`/g, "") })]),
    ])));
  }

  const type = $("type");
  if (type) t.type.groups.forEach((gr) => gr.styles.forEach((s) => type.append(el("div", { class: "type-row" }, [
    el("code", { text: `${s.name} · ${s.fontSize}/${s.lineHeight}` }),
    el("div", { class: s.name, text: s.sample || s.name }),
  ]))));

  const sp = $("spacing");
  if (sp) t.spacing.tokens.forEach((s) => sp.append(el("div", { class: "scale__row" }, [
    el("code", { text: s.name }), el("span", { text: s.value }), el("div", { class: "scale__bar", style: `width:${s.value}` }),
  ])));
  const rd = $("radii");
  if (rd) t.radius.tokens.forEach((r) => rd.append(el("div", { style: `border-radius:${r.name === "radius-pill" ? "32px" : r.value}`, text: r.name })));
} catch (_) {
  const box = $("swatches") || $("series");
  if (box) box.textContent = "Couldn't load tokens.json. Open this page through a web server, not as a file.";
}

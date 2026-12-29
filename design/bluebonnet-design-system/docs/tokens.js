// Token tables and specimens for the documentation pages. Names, values and usage notes come from tokens.json; the colors
// are read from the page, so they follow the palette picked in the header. A page imports what it needs:
//
//   import { colorTable } from "./docs/tokens.js";
//   colorTable(document.getElementById("surfaces"), ["surface", "surface-raised"]);
import { alertHTML, esc, onThemeChange } from "../dist/1.2/bluebonnet-report.js";

export const tokens = await fetch(new URL("../tokens.json", import.meta.url)).then((r) => r.json());
/** Every palette, the default first. */
export const palettes = [{ id: "bluebonnet", name: "Bluebonnet",
  usage: "The default: bluebonnet blue, Indian paintbrush red, firewheel gold and winecup. Set it only to bring part of a page in another palette back to it." }, ...tokens.palettes.list];

const code = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
const THEMES = ["light", "dark"];

document.head.insertAdjacentHTML("beforeend", `<style>
.tok td { vertical-align: top; }
.tok td:first-child { width: 1%; }
.tok td:last-child { width: 1%; text-align: right; white-space: nowrap; }
.tok .bb-subline { max-width: 60ch; white-space: normal; }
.tok__chips { display: flex; width: 64px; height: 36px; border: var(--rule-hair); border-radius: var(--radius-sm); overflow: hidden; }
.tok__chips i { flex: 1; }
.tok__copy { appearance: none; padding: 0; border: 0; background: none; color: inherit; font: 500 14px/20px var(--font-mono); text-align: inherit; cursor: copy; }
.tok__copy:hover { color: var(--brand); text-decoration: underline; }
.tok__vals .tok__copy { display: block; margin-left: auto; font: 400 13px/18px var(--font-mono); color: var(--ink-muted); }
.tok__draw { display: block; width: 64px; color: var(--brand); }
.strip { display: flex; height: 36px; border-radius: var(--radius-sm); overflow: hidden; }
.strip i { flex: 1; background: var(--c); }
.strip--gap { gap: 2px; }
div > .strip:only-child { margin-bottom: var(--space-5); }
.type-list { list-style: none; max-width: none; margin: var(--space-4) 0 0; padding: 0; }
.type-list li { margin: 0; padding: var(--space-3) 0 var(--space-4); border-top: var(--rule-hair); }
.type-list__sample { display: block; overflow-wrap: anywhere; }
.type-list__meta { display: flex; flex-wrap: wrap; gap: 0 var(--space-3); margin-top: var(--space-2); font: var(--text-control); font-weight: 400; color: var(--ink-muted); }
.type-list__meta .tok__copy { color: var(--ink); font-size: 13px; }
.pair { display: inline-grid; place-items: center; width: 40px; height: 28px; border: var(--rule-hair); border-radius: var(--radius-sm); font: 600 15px/1 var(--font-ui); }
.pair + .pair { margin-left: 4px; }
</style>`);

// ---------- copying ----------
const status = document.createElement("p");
status.className = "bb-sr-only";
status.setAttribute("role", "status");
document.body.append(status);
const copyButton = (text, label = text) => `<button class="tok__copy" type="button" data-tok-copy="${esc(text)}" title="Copy ${esc(text)}">${esc(label)}</button>`;
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-tok-copy]");
  if (!b || b.dataset.busy) return;
  try { await navigator.clipboard.writeText(b.dataset.tokCopy); } catch (_) { return; }
  const old = b.textContent;
  b.dataset.busy = "1";
  b.textContent = "Copied";
  status.textContent = `Copied ${b.dataset.tokCopy}`;
  setTimeout(() => { b.textContent = old; status.textContent = ""; delete b.dataset.busy; }, 1200);
});

// ---------- the colors on the page, in each theme ----------
const probes = Object.fromEntries(THEMES.map((t) => {
  const el = document.createElement("i");
  el.hidden = true;
  el.dataset.theme = t;
  document.body.append(el);
  return [t, el];
}));
/** A token's value in one theme of the palette the page is in. */
export const valueOf = (name, theme) => getComputedStyle(probes[theme]).getPropertyValue(`--${name}`).trim().toLowerCase();
/** Draw now, and again whenever the palette or theme changes. */
const live = (draw) => { draw(); onThemeChange(draw); };

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const rgb = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
const lum = (h) => rgb(h).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
/** WCAG contrast ratio of two hex colors. */
export const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// ---------- tables ----------
const rowHTML = ({ draw, copy, name, use, values }) => `<tr><td>${draw}</td><td>${copyButton(copy, name)}<span class="bb-subline">${use}</span></td><td class="tok__vals">${values.map((v) => copyButton(v)).join("")}</td></tr>`;
const tableHTML = (heads, rows) => `<div class="bb-table-wrap"><table class="bb-table bb-table--unnumbered tok"><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;

/** Color tokens: both themes, the name (click to copy), what it's for, and the values. names: strings, in order. */
export function colorTable(el, names) {
  const byName = new Map(tokens.color.tokens.map((t) => [t.name, t]));
  live(() => {
    el.innerHTML = tableHTML(["Color", "Token", "Value"], names.map((n) => {
      const vals = THEMES.map((t) => valueOf(n, t));
      return rowHTML({
        draw: `<span class="tok__chips">${THEMES.map((t) => `<i data-theme="${t}" style="background:var(--${n})"></i>`).join("")}</span>`,
        copy: `var(--${n})`, name: n, use: code(byName.get(n)?.usage || ""), values: vals[0] === vals[1] ? [vals[0]] : vals,
      });
    }));
  });
}

const DRAW = {
  spacing: (n) => `<i class="tok__draw" style="width:var(--${n});height:12px;margin-top:4px;background:var(--brand)"></i>`,
  radius: (n) => `<i class="tok__draw" style="height:36px;border:2px solid;border-radius:var(--${n});background:var(--brand-soft)"></i>`,
  size: (n) => `<i class="tok__draw" style="height:var(--${n});border:var(--border-control);border-radius:var(--radius-md);background:var(--surface-raised)"></i>`,
  shadow: (n) => `<i class="tok__draw" style="height:36px;border-radius:var(--radius-lg);background:var(--surface-raised);box-shadow:var(--${n})"></i>`,
  rule: (n) => (/^rule/.test(n) ? `<i class="tok__draw" style="margin-top:10px;border-top:var(--${n})"></i>`
    : n === "border-control" ? `<i class="tok__draw" style="height:28px;border:var(--${n});border-radius:var(--radius-md)"></i>`
      : n === "focus-ring" ? `<i class="tok__draw" style="width:56px;height:24px;margin:4px;border:var(--border-control);border-radius:var(--radius-md);outline:var(--focus-ring);outline-offset:var(--focus-offset)"></i>` : ""),
};
/** Any other family in tokens.json: "spacing", "radius", "rule", "size", "shadow". */
export function scaleTable(el, family) {
  const val = (v) => (typeof v === "string" ? v.replace(/\{([\w-]+)\}/g, "$1") : "");
  el.innerHTML = tableHTML(["", "Token", "Value"], tokens[family].tokens.map((t) => rowHTML({
    draw: DRAW[family](t.name), copy: `var(--${t.name})`, name: t.name, use: code(t.usage || ""), values: val(t.value) ? [val(t.value)] : [],
  })));
}

/** The type styles of one group in tokens.json, each set in itself. */
export function typeList(el, group) {
  el.innerHTML = `<ul class="type-list">${tokens.type.groups.find((g) => g.name === group).styles.map((s) => `<li><span class="type-list__sample ${s.name}">${esc(s.sample || s.name)}</span>
    <span class="type-list__meta">${copyButton(`var(--${s.name})`, s.name)}<span>${parseInt(s.fontSize, 10)}/${parseInt(s.lineHeight, 10)}, weight ${s.fontWeight}</span><span>${code(s.usage || "")}</span></span></li>`).join("")}</ul>`;
}

/** A row of colors side by side: chart series or a ramp. */
export function strip(el, names, { gap = false } = {}) {
  el.innerHTML = `<div class="strip${gap ? " strip--gap" : ""}" role="img" aria-label="${esc(names[0])} to ${esc(names[names.length - 1])}">${names.map((n) => `<i style="--c:var(--${n})" title="${esc(n)}"></i>`).join("")}</div>`;
}

// ---------- contrast ----------
const PAIRS = [
  ["ink", "surface", 4.5, "Body text"], ["ink", "surface-raised", 4.5, "Text in panels and fields"],
  ["ink-muted", "surface", 4.5, "Secondary text"], ["ink-muted", "surface-raised", 4.5, "Secondary text in panels"], ["ink-muted", "surface-sunken", 4.5, "Secondary text on a sunken ground"],
  ["brand", "surface", 4.5, "Links"], ["brand", "surface-raised", 4.5, "Links in panels"], ["brand-deep", "surface", 4.5, "Links under the pointer"], ["link-visited", "surface", 4.5, "Visited links"],
  ["on-brand-fill", "brand-fill", 4.5, "Primary button"], ["on-accent-fill", "accent-fill", 4.5, "Accent button"], ["on-danger", "danger", 4.5, "Danger button"], ["on-highlight", "highlight", 4.5, "Highlight badge, selected text"],
  ["brand", "brand-soft", 4.5, "Info alert, brand badge"], ["accent", "accent-soft", 4.5, "Accent badge"], ["success", "success-soft", 4.5, "Success alert and badge"],
  ["warning", "warning-soft", 4.5, "Warning alert and badge"], ["danger", "danger-soft", 4.5, "Danger alert and badge"], ["danger", "surface-raised", 4.5, "Field error"],
  ["party-dem-text", "surface", 4.5, "Democratic numbers and names"], ["party-rep-text", "surface", 4.5, "Republican numbers and names"],
  ["map-label", "map-land", 4.5, "Map labels on land"], ["map-label", "map-water", 4.5, "Map labels on water"],
  ["line-strong", "surface-raised", 3, "Edge of a field or checkbox"], ["line-strong", "surface", 3, "Edge of a control on the page"],
  ["brand", "surface", 3, "Focus ring"], ["brand", "surface-raised", 3, "Focus ring in panels"],
];
/** Every text and edge pair with its contrast in both themes, checked against what WCAG AA asks for. */
export function contrastTable(el) {
  live(() => {
    let fails = 0;
    const cell = (fg, bg, need, t) => {
      const r = ratio(valueOf(fg, t), valueOf(bg, t)), ok = r >= need;
      fails += !ok;
      return `<td class="bb-num">${r.toFixed(1)}${ok ? "" : ' <span class="bb-badge bb-badge--sm bb-badge--danger">Fails</span>'}</td>`;
    };
    const rows = PAIRS.map(([fg, bg, need, what]) => `<tr><td style="white-space:nowrap">${THEMES.map((t) => `<span class="pair" data-theme="${t}" style="color:var(--${fg});background:var(--${bg})" aria-hidden="true">Aa</span>`).join("")}</td>
      <th scope="row">${what}<span class="bb-subline">${fg} on ${bg}</span></th><td class="bb-num">${need}</td>${THEMES.map((t) => cell(fg, bg, need, t)).join("")}</tr>`);
    const id = document.documentElement.dataset.palette, name = palettes.find((p) => p.id === (id || "bluebonnet"))?.name;
    el.innerHTML = alertHTML({ tone: fails ? "warning" : "success", title: `${name}: ${fails ? `${fails} pairs fall short` : "every pair passes in both themes"}`,
      body: "Text needs 4.5 to 1; edges and focus rings need 3 to 1. Worked out from the colors on this page." })
      + `<div class="bb-table-wrap" style="margin-top:var(--space-4)"><table class="bb-table bb-table--compact bb-table--unnumbered"><thead><tr><th scope="col">Sample</th><th scope="col">Used for</th><th scope="col" class="bb-num">Needs</th><th scope="col" class="bb-num">Light</th><th scope="col" class="bb-num">Dark</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  });
}

// ---------- palettes ----------
const range = (n, from = 1) => Array.from({ length: n }, (_, i) => i + from);
const bar = (names, cls = "") => `<span class="strip ${cls}">${names.map((n) => `<i style="--c:var(--${n})" title="${n}"></i>`).join("")}</span>`;
const pageIn = () => document.documentElement.dataset.palette || "bluebonnet";

/** Put this whole site in a palette, the way the picker in the header does. */
export function pickPalette(id) {
  const sel = document.getElementById("paletteSel");
  sel.value = id === "bluebonnet" ? "" : id;
  sel.dispatchEvent(new Event("change", { bubbles: true }));
}

/** A card per palette, in light and dark, with a button that puts the site in it. */
export function paletteCards(el) {
  const half = (p, t) => `<div class="pal__half" data-palette="${p.id}" data-theme="${t}"><span class="pal__text">${esc(p.name)} <span>${t}</span></span>
    <span class="pal__fills">${["brand-fill", "accent", "highlight", "accent-2"].map((n) => `<i style="background:var(--${n})" title="${n}"></i>`).join("")}</span>
    ${bar(range(8).map((i) => `chart-${i}`))}${bar(range(7).map((i) => `chart-seq-${i}`))}</div>`;
  el.innerHTML = palettes.map((p) => `<li class="pal" id="p-${p.id}"><div class="pal__pair" aria-hidden="true">${THEMES.map((t) => half(p, t)).join("")}</div>
    <div class="pal__head"><h3>${esc(p.name)}</h3><code>${p.id}</code><button class="bb-btn bb-btn--secondary bb-btn--sm" type="button" data-pick="${p.id}" aria-label="Show this site in ${esc(p.name)}">Try it</button></div>
    <p>${esc(p.usage)}${p.source ? ` From <a href="${new URL(`../../../${p.source.path}`, import.meta.url)}">${esc(p.source.title)}</a>.` : ""}</p></li>`).join("");
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-pick]"); if (b) pickPalette(b.dataset.pick); });
  live(() => el.querySelectorAll("[data-pick]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pick === pageIn()))));
  const at = location.hash.startsWith("#p-") && document.getElementById(location.hash.slice(1));
  if (at) at.scrollIntoView();
}

// The same checks as palettes.py: OKLab distance for full color vision, protanopia and deuteranopia (Machado 2009).
const PROTAN = [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]];
const DEUTAN = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]];
function lab(h, M) {
  let c = rgb(h);
  if (M) c = M.map((row) => Math.max(0, Math.min(1, row[0] * c[0] + row[1] * c[1] + row[2] * c[2])));
  const [r, g, b] = c;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const apart = (a, b, M) => 100 * Math.hypot(...lab(a, M).map((v, i) => v - lab(b, M)[i]));
const alike = (a, b) => apart(a, b) < 15 || Math.min(apart(a, b, PROTAN), apart(a, b, DEUTAN)) < 8;

const ROLES = ["surface", "surface-raised", "surface-sunken", "line", "line-strong", "ink", "ink-muted", "brand", "brand-deep", "brand-soft", "brand-fill", "accent", "accent-soft", "accent-fill", "highlight", "accent-2", "map-land", "map-water"];

function minimap() {
  let hexes = "";
  for (let r = 0; r < 4; r++) for (let q = 0; q < 9; q++) {
    const x = 110 + q * 26 + (r % 2) * 13, y = 18 + r * 22, k = ((q * 3 + r * 5 + ((q * r) % 4)) % 7) + 1;
    const pts = range(6, 0).map((j) => { const a = (Math.PI / 3) * j + Math.PI / 6; return `${(x + 14 * Math.cos(a)).toFixed(1)},${(y + 14 * Math.sin(a)).toFixed(1)}`; }).join(" ");
    hexes += `<polygon points="${pts}" style="fill:var(--chart-seq-${k});stroke:var(--map-boundary)"/>`;
  }
  return `<svg class="spec__map" viewBox="0 0 360 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="360" height="92" style="fill:var(--map-water)"/><path d="M0 0H360V92H60C40 70 70 50 40 30S10 10 0 12Z" style="fill:var(--map-land)"/>${hexes}<path d="M20 88 C 90 60 150 70 360 20" fill="none" style="stroke:var(--map-road)" stroke-width="3"/><circle cx="231" cy="51" r="5" style="fill:var(--chart-focus);stroke:var(--surface-raised)" stroke-width="2"/></svg>`;
}

/** The palette the page is in, in full: roles, series, ramps and real components, light and dark. */
export function paletteSpec(el) {
  live(() => {
    const p = palettes.find((x) => x.id === pageIn()) || palettes[0];
    el.innerHTML = THEMES.map((t) => {
      const s = range(8).map((i) => valueOf(`chart-${i}`, t));
      let n = 0;
      s.forEach((a, i) => s.slice(i + 1).forEach((b) => { n += alike(a, b); }));
      return `<div class="spec" data-theme="${t}"><p class="text-label">${esc(p.name)}, ${t}</p>
        <div class="spec__roles">${ROLES.map((r) => `<div><i style="background:var(--${r})"></i><b>${r}</b><code>${valueOf(r, t)}</code></div>`).join("")}</div>
        <div><p class="text-label">Series 1 to 8</p>${bar(range(8).map((i) => `chart-${i}`), "strip--gap")}<p class="spec__note">${n} of 28 pairs could be confused by some readers. ${s.slice(1).every((c, i) => !alike(s[i], c)) ? "No two neighbors can." : "Some neighbors can."}</p></div>
        <div><p class="text-label">Series 9 to 16</p>${bar(range(8, 9).map((i) => `chart-${i}`), "strip--gap")}</div>
        <div class="spec__two"><div><p class="text-label">Low to high</p>${bar(range(7).map((i) => `chart-seq-${i}`))}</div><div><p class="text-label">Around a center</p>${bar(range(7).map((i) => `chart-div-${i}`))}</div></div>
        <div class="bb-stat"><p class="bb-stat__label">Sample figure</p><p class="bb-stat__value">38.2<span class="bb-stat__unit">mi</span></p><p class="bb-stat__compare">A sentence with <a href="#the-whole-palette">a link</a> in it</p></div>
        <div class="row"><button class="bb-btn bb-btn--primary bb-btn--sm" type="button">Primary</button><button class="bb-btn bb-btn--accent bb-btn--sm" type="button">Accent</button><button class="bb-btn bb-btn--secondary bb-btn--sm" type="button">Secondary</button></div>
        <div class="row"><span class="bb-badge bb-badge--brand">Brand</span><span class="bb-badge bb-badge--accent">Accent</span><span class="bb-badge bb-badge--highlight">Highlight</span><span class="bb-badge bb-badge--success">Success</span><span class="bb-badge bb-badge--danger">Danger</span></div>
        ${minimap()}</div>`;
    }).join("");
  });
}

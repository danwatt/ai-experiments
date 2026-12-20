// Shared behavior for the Bluebonnet documentation pages. Load it as the first module on the page, before the
// page's own script: it records each .part__demo's markup before helpers fill it in, then writes that markup as
// the "Code" under the specimen.
import { esc, themeToggle, prefToggle } from "../dist/1.2/bluebonnet-report.js";

const SOURCE = new Map([...document.querySelectorAll(".part__demo:not([data-no-code])")].map((d) => [d, d.innerHTML]));
SOURCE.forEach((html, d) => {
  const lines = html.replace(/^\n+|\s+$/g, "").split("\n");
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  const clean = lines.map((l) => l.slice(indent)).join("\n");
  d.insertAdjacentHTML("afterend", `<details class="snip"><summary>Code</summary><div class="snip__code"><pre><code>${esc(clean)}</code></pre></div></details>`);
});

const themeEl = document.getElementById("themeSeg"), densityEl = document.getElementById("densitySeg");
if (themeEl) themeToggle(themeEl, { key: "bluebonnet-theme" });
if (densityEl) prefToggle(densityEl, { key: "bluebonnet-density", attr: "data-density", label: "Density",
  options: [["comfortable", "Comfortable"], ["compact", "Compact"]] });

// "On this page": one link per section heading, for pages that ask for it with <nav class="toc" data-auto>.
document.querySelectorAll("nav.toc[data-auto]").forEach((nav) => {
  const heads = [...document.querySelectorAll("section > h2[id]")];
  if (heads.length < 3) { nav.remove(); return; }
  nav.innerHTML = `<ul>${heads.map((h) => `<li><a href="#${h.id}">${esc(h.dataset.toc || h.textContent)}</a></li>`).join("")}</ul>`;
});

// Previous and next page at the bottom.
const pages = window.BB_DOC_PAGES || [];
const here = location.pathname.split("/").pop() || "index.html";
const i = pages.findIndex(([href]) => href === here);
const foot = document.querySelector("footer");
if (i >= 0 && foot) {
  const prev = pages[i - 1], next = pages[i + 1];
  foot.insertAdjacentHTML("beforebegin", `<nav class="page-next" aria-label="Previous and next page">${
    prev ? `<a href="${prev[0]}" rel="prev">← ${esc(prev[1])}</a>` : "<span></span>"}${
    next ? `<a href="${next[0]}" rel="next">${esc(next[1])} →</a>` : ""}</nav>`);
}

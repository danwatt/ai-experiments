// Shared behavior for the documentation pages: switches, code blocks and their tabs, the on-this-page list, the filter
// on a section's index.
import { themeToggle, prefToggle, tabs, toc } from "../dist/1.2/bluebonnet-report.js";
import { highlightBlocks, copyButtons } from "../dist/1.2/bluebonnet-code.js";

const $ = (id) => document.getElementById(id);
if ($("themeSeg")) themeToggle($("themeSeg"), { key: "bluebonnet-theme" });
if ($("densitySeg")) prefToggle($("densitySeg"), { key: "bluebonnet-density", attr: "data-density", label: "Density",
  options: [["comfortable", "Comfortable"], ["compact", "Compact"]] });

document.querySelectorAll("[data-doc-tabs]").forEach((el) => tabs(el));
const rail = document.querySelector(".docs-toc");
if (rail) toc(rail, { offset: 16 });

copyButtons();
import("https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.13.0/es/highlight.min.js")
  .then(({ default: hljs }) => highlightBlocks(document, { hljs }), () => highlightBlocks(document));

// Placeholder links in specimens go nowhere.
document.addEventListener("click", (e) => { if (e.target.closest('.demo__stage a[href="#"]')) e.preventDefault(); });

// Filter a section's cards by name, purpose, class or function.
const field = $("doc-filter");
if (field) {
  const cards = [...document.querySelectorAll(".doc-card")];
  const run = () => {
    const words = field.value.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    cards.forEach((c) => { const hit = words.every((w) => c.dataset.words.includes(w)); c.hidden = !hit; n += hit; });
    document.querySelectorAll(".doc-group").forEach((g) => { g.hidden = !g.querySelector(".doc-card:not([hidden])"); });
    $("doc-count").textContent = n;
  };
  field.addEventListener("input", run);
  if (field.value) run();
}

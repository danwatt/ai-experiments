/*
 * Bluebonnet 1.2 code blocks. No dependencies; bring your own highlight.js if you want it.
 *
 *   import hljs from "https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.13.0/es/highlight.min.js";
 *   import { highlightBlocks, copyButtons } from "./dist/1.2/bluebonnet-code.js";
 *   highlightBlocks(document, { hljs });
 *   copyButtons();
 *
 * Markup: <figure class="bb-code"> … <pre class="bb-code__body"><code class="language-kotlin">…</code></pre> …
 * Pair with dist/1.2/bluebonnet-code.css, which colors highlight.js scopes with the code-* tokens.
 */

const TAG = /<span[^>]*>|<\/span>|[^<]+/g;

/**
 * Split highlighted HTML into one string per line. A span that crosses a line break (a block
 * comment, a template string) is closed at the end of the line and reopened on the next, so
 * each line can be its own element.
 */
export function splitLines(html) {
  const lines = [];
  const open = [];
  let line = "";
  for (const [piece] of html.matchAll(TAG)) {
    if (piece.startsWith("<span")) { open.push(piece); line += piece; continue; }
    if (piece === "</span>") { open.pop(); line += piece; continue; }
    const parts = piece.split("\n");
    parts.forEach((text, i) => {
      if (i > 0) {
        lines.push(line + "</span>".repeat(open.length));
        line = open.join("");
      }
      line += text;
    });
  }
  lines.push(line + "</span>".repeat(open.length));
  if (lines.length > 1 && lines[lines.length - 1].replace(/<[^>]+>/g, "") === "") lines.pop();
  return lines;
}

/** Wrap each line in .bb-code__line; `hl` lists 1-based line numbers to mark .is-hl. */
export function toLines(html, { hl = [] } = {}) {
  const marked = new Set(hl);
  return splitLines(html)
    .map((l, i) => `<span class="bb-code__line${marked.has(i + 1) ? " is-hl" : ""}">${l}</span>`)
    .join("");
}

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Highlight one <code> element. Language from its language-* class, else auto-detected.
 * Lines to mark come from data-hl="3,5-7" on the code or its figure. Returns the language used.
 */
export function highlight(code, { hljs, language } = {}) {
  const source = code.dataset.source ?? code.textContent;
  code.dataset.source = source;
  const lang = language || (code.className.match(/\blanguage-([\w+#-]+)/) || [])[1];
  let html = escape(source);
  let used = lang || "";
  if (hljs) {
    const res = lang && hljs.getLanguage(lang) ? hljs.highlight(source, { language: lang, ignoreIllegals: true }) : hljs.highlightAuto(source);
    html = res.value;
    used = res.language || used;
  }
  const figure = code.closest(".bb-code");
  const spec = code.dataset.hl || figure?.dataset.hl || "";
  code.classList.add("hljs");
  code.innerHTML = toLines(html, { hl: parseRanges(spec) });
  return used;
}

/** Highlight every code block with a language-* class. Hand-tagged blocks (no language class) are left alone. */
export function highlightBlocks(root = document, opts = {}) {
  root.querySelectorAll('.bb-code pre.bb-code__body > code[class*="language-"]').forEach((code) => highlight(code, opts));
}

export function parseRanges(spec) {
  const out = [];
  for (const part of String(spec).split(",").map((s) => s.trim()).filter(Boolean)) {
    const [a, b = a] = part.split("-").map(Number);
    for (let n = a; n <= b; n++) out.push(n);
  }
  return out;
}

/* The code in a figure as plain text: what highlight() was given, or a hand-tagged block without its callout numbers, prompts and diff signs. */
function sourceText(figure) {
  const code = figure.querySelector("pre code") || figure.querySelector("pre");
  if (code.dataset.source != null) return code.dataset.source;
  const copy = code.cloneNode(true);
  copy.querySelectorAll(".bb-code__mark, .bb-code__prompt, .bb-code__sign").forEach((el) => el.remove());
  const lines = [...copy.querySelectorAll(".bb-code__line")];
  const text = lines.length ? lines.map((l) => l.textContent.replace(/\n$/, "")).join("\n") : copy.textContent;
  return text.replace(/\u200b/g, "").replace(/\n$/, "");
}

/** Copy buttons: any [data-bb-copy] button inside a .bb-code copies its source. */
export function copyButtons(root = document) {
  root.querySelectorAll(".bb-code [data-bb-copy]").forEach((button) => {
    if (button.dataset.bound) return;
    button.dataset.bound = "1";
    const label = button.querySelector("span") || button;
    const idle = label.textContent;
    let timer;
    button.hidden = false;
    button.addEventListener("click", async () => {
      const text = sourceText(button.closest(".bb-code"));
      try {
        await navigator.clipboard.writeText(text);
        label.textContent = "Copied";
        button.setAttribute("aria-pressed", "true");
      } catch {
        label.textContent = "Press Ctrl+C";
      }
      clearTimeout(timer);
      timer = setTimeout(() => { label.textContent = idle; button.removeAttribute("aria-pressed"); }, 1600);
    });
  });
}

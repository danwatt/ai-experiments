// Types for bluebonnet-code.js: code blocks (.bb-code) and copy buttons.

/** The highlight.js object, from any of its builds. */
export interface HighlightJS {
  /** Colors code in a named language and returns the HTML in `value`. */
  highlight(code: string, opts: { language: string; ignoreIllegals?: boolean }): { value: string; language?: string };
  /** Guesses the language, then colors the code. */
  highlightAuto(code: string): { value: string; language?: string };
  /** Returns something truthy if this build knows the language. */
  getLanguage(name: string): unknown;
}

/** Runs `highlight()` on every `<code class="language-…">` in a `.bb-code` under root. A block with no language class is left as you wrote it. */
export declare function highlightBlocks(root?: ParentNode, opts?: {
  /** highlight.js. Without it the code gets its lines, numbers and marks but no colors. */
  hljs?: HighlightJS;
  /** Use this language for every block, whatever its class says. */
  language?: string;
}): void;

/** Colors one `<code>` element and wraps each line in a `.bb-code__line`. Marks the lines in `data-hl` on the code or its figure. Returns the language it used, which is a guess when there is none to go by. */
export declare function highlight(code: HTMLElement, opts?: {
  /** highlight.js. Without it the code gets its lines, numbers and marks but no colors. */
  hljs?: HighlightJS;
  /** The language. When left out it comes from the element's `language-` class, then from highlight.js's guess. */
  language?: string;
}): string;

/** Shows and wires every `data-bb-copy` button in a `.bb-code` under root. A click copies the code without line numbers and says Copied for a moment. Safe to call again after adding blocks. */
export declare function copyButtons(root?: ParentNode): void;

/** Wraps each line of highlighted HTML in a `.bb-code__line`, for a highlighter of your own. */
export declare function toLines(html: string, opts?: {
  /** Line numbers to mark, counting from 1. */
  hl?: number[];
}): string;

/** Cuts highlighted HTML into one string per line. A span that runs over a line break is closed and opened again, so each line stands alone. */
export declare function splitLines(html: string): string[];

/** Turns a list of ranges into line numbers: `parseRanges("3,5-7")` gives 3, 5, 6 and 7. */
export declare function parseRanges(spec: string): number[];

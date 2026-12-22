# Writing a documentation page

Each page is `src/docs/<section>/<page>.md`. `site.json` lists every page in order; `docs.py` builds them into `docs/`. After editing:

```bash
python3 docs.py components/button
```

It rebuilds everything and prints problems for that page (a prefix such as `charts/` works too). Aim for none. Pages in `docs/` are generated: never edit them.

## Front matter

```
---
title: Button
summary: One sentence, under about 110 characters: what it is for. Shown under the title and on the index card.
nav: shorter name for the side navigation, if the title is long
keywords: other words people would search for
classes: bb-btn, bb-spinner          names of @doc blocks; draws the Classes tables
js: bluebonnet-report.js: table, dataTable; bluebonnet-marks.js: refLine      draws the Options tables
react: Button                        draws the props table from ButtonProps
needs: charts, react, three, css=https://…, script=https://…     what live examples load
related: components/field, patterns/filter-a-chart
since: 1.2.4                         only if the changelog doesn't name the class or function
track: bb-btn, table                 only if "Used in" and "Recent changes" should follow other names than classes and js
---
```

Don't write options, class lists, "used in" or changes by hand. They come from:

- **Classes**: a `/* @doc name … */` block in `src/components.css` or `src/code.css`, just above the rules. One entry per line, name first, then two or more spaces, then the description; indent continuation lines further. Every `bb-` class in the stylesheet belongs to exactly one block. Say what a class is for, not what the CSS does. List attributes and states too (`aria-pressed="true"`, `.is-focus`), and custom properties a page may set, ending with `Default 17rem.`
- **Options**: the `/** … */` comments in `dist/1.2/*.d.ts`. Every option needs one. End it with `Default X.` when there is a default. Document functions that way too.
- **Used in**: demos in `demos.js` that use the class or import the function.
- **Recent changes**: `CHANGELOG.md` entries that name the class, function or component in backticks.

## Order of a component page

1. A thumbnail (` ```html thumb `): a tiny static picture for the index card, about 220 × 110 px, plain HTML or inline SVG, no scripts, no ids.
2. The lead example, right under the front matter: the most ordinary use, with real-looking Texas data.
3. `## When to use`, `## When not to use` (name the better choice and link to it). Two to four bullets each.
4. Examples: `## Variants`, or a heading per topic. Each example shows one thing, with a sentence before it.
5. Anything else worth knowing: content rules, how it behaves on a phone.
6. `## Accessibility`. Classes and Options are inserted just before it.

Pages in Get started, Foundations, Patterns and Helpers are guides: any headings, in the order a reader needs.

## Blocks

| Fence | What it does |
| --- | --- |
| ` ```html demo ` | A live example with its code. Flags: `open` and `closed` (code shown or folded; 8 lines or fewer opens by itself), `row` and `stack` (lay out the example's elements), `flush` (no padding), `plain` (no frame, for a figure that has its own), `nocode` |
| ` ```js run ` | Straight after a demo: its script, run as a module and shown on a JavaScript tab. Add `hidden` to run it without showing it |
| ` ```css demo ` | Straight after a demo: styles it needs, shown on a CSS tab |
| ` ```css hidden ` | Styles for the page's examples, not shown |
| ` ```jsx ` | Straight after a demo: the same thing in React. Shown, not run |
| ` ```html thumb ` | The index thumbnail |
| ` ```js `, ` ```sh `, … | A code block |

Write asset paths as if the page sat beside `dist/`: `./dist/1.2/bluebonnet-report.js`, `./tokens.json`, `./maps/…`. The build points them at the right place. Code should work when pasted: no classes from `docs/site.css` in it. Ids must be unique on the page. Each `js run` block is its own module, so each imports what it uses.

Links: `[text](page:components/table#classes)` to a page, `[text](page:charts)` to a section, `[text](root:templates/article.html)` to another file. A block starting with an HTML tag passes through as written, up to the next blank line.

## Style

Plain words, short sentences, sentence case, no em dashes. Say what to do, then why if it isn't obvious. No marketing. Sample data should be real and public (or plainly labeled as made up).

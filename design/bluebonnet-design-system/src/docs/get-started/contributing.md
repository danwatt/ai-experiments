---
title: Contributing
summary: How to add a component or a palette, and how to build and check the result.
keywords: build, develop, build.py, docs.py, palettes.py, source, add a component, add a palette, tests, checks, release
related: get-started/versions, foundations/palettes, foundations/writing
---

You need Python 3 and nothing else. From the `design/bluebonnet-design-system/` folder:

```sh
python3 build.py
```

It writes the stylesheets, palettes, exports, editor themes and this site. The JavaScript modules are written by hand and aren't touched.

## Where things are

| Edit this | To change |
| --- | --- |
| `tokens.json` | Colors, type, spacing, palettes, the release number |
| `src/components.css`, `src/code.css` | The stylesheet, and the class tables on these pages |
| `dist/1.2/*.js` | The modules and React components |
| `dist/1.2/*.d.ts` | Their types, and the option tables on these pages |
| `src/docs/<section>/<page>.md` | These pages. [How to write one](root:src/docs/README.md) |
| `diagrams/bluebonnet.d2`, `diagrams/render.py` | How [diagrams](page:components/diagram) look. Then draw the examples again |
| `CHANGELOG.md` | What each release changed |

Don't edit `docs/`, `themes/` or the `.css` files in `dist/1.2/`. The next build overwrites them. The exceptions are the scripts and styles this site itself uses: `docs/nav.js`, `site.js`, `site.css` and `tokens.js`. Leave `dist/1.1/` alone.

## Add a component

Start from a page that needs it. When two pages have built the same thing, or one has built something others will want, it belongs here.

1. **Look first.** Search this site. An option on something that exists is better than a second way to do it.
2. **Write the CSS** in `src/components.css`. Name it `.bb-thing`, its parts `.bb-thing__part`, its variants `.bb-thing--variant`. Use tokens for every color, size and font, so palettes, dark and compact work.
3. **Describe the classes** in a `@doc` block just above the rules. The Classes table is made from it.
4. **Write the function**, if it needs one, in the module it belongs to. Take an element, the data and options. Return something with an `update()` if the page will redraw it.
5. **Type it** in the `.d.ts` beside the module, with a comment on every option. The Options table is made from those.
6. **Write its page** in `src/docs/`, with real or plainly made-up data, and add it to `src/docs/site.json`.
7. **Use it** in the pages that needed it, and delete their own version.
8. **Add it to `CHANGELOG.md`** under a new release, and raise `release` in `tokens.json`.

```css
/* @doc bb-thing
   .bb-thing                What it is for, in a sentence.
   .bb-thing__part          What goes in it.
   --bb-thing-w             How wide it is. Default 12rem.
*/
```

It isn't done until all of that is. Inside a version, add only: about 40 pages link this folder, and a renamed class breaks them without a word. See [Versions](page:get-started/versions).

## Add a palette

1. Add it to `palettes.list` in `tokens.json`: an id, a name, a sentence on what it's for, and its color values in light and dark. Copy an existing one to see which. Leave the status and party colors out. The one exception is `danger`, for a brand so close to it that a primary button looks like a delete button (Fiesta, and Primrose in dark). If the accent you want is too pale to read as text, set `accent` to a darker color and put the pale one in `accent-fill`, with `on-accent-fill` for the text on it. Big Sky does this. A brand works the same way, with `brand-fill`, `brand-fill-deep` for its hover and `on-brand-fill`. Barton Springs does this.
2. Fill in the rest. This works out the chart series, ramps, map lines and code colors from the ones you chose:

   ```sh
   python3 palettes.py --fill
   ```

3. Check it. This tests contrast and how far apart the chart colors are, for full and for red-green color-blind vision:

   ```sh
   python3 palettes.py
   ```

4. Fix what fails by changing your colors, then run `python3 palettes.py --refill`. It works out the rest again, for every palette.
5. Run `python3 build.py`. It appears on the [palettes page](page:foundations/palettes), in the picker in the header, and in every editor theme.

## Check your work

```sh
python3 docs.py components/button
python3 docs.py coverage
```

The first builds the site and lists problems on one page: a class that isn't described, an option with no comment, a dead link. A section such as `charts/` works too. The second lists anything in the stylesheet or modules that no page covers.

Then serve the repository and open `tests/docs.html`. It opens every page at phone and desktop width and lists script errors, sideways scrolling, repeated ids and dead links. Add `?p=components/button` for one page.

Look at the page yourself as well: at 375px and full width, in light and dark, and in a palette or two.

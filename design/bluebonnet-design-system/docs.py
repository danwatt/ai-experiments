#!/usr/bin/env python3
"""Build the documentation pages in docs/ from src/docs/.

  python3 docs.py                      build every page, then report problems
  python3 docs.py components/button    build, but report problems for these pages only (a prefix works: charts/)

Each page is one Markdown file, src/docs/<section>/<page>.md; src/docs/site.json lists them in order. The format is
described in src/docs/README.md. What a page doesn't have to write by hand comes from the source:

  Options          from the comments in dist/<version>/*.d.ts, for the functions and React components a page names
  Classes          from the @doc blocks in src/components.css and src/code.css
  Used in          from the demos in this repo that import the function or use the class (titles from demos.js)
  Recent changes   from CHANGELOG.md

build.py runs this too. No dependencies.
"""
import html
import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent
SRC = ROOT / "src" / "docs"
OUT = ROOT / "docs"
tokens = json.loads((ROOT / "tokens.json").read_text())
VERSION, RELEASE = tokens["version"], tokens.get("release", tokens["version"])
DIST = ROOT / "dist" / VERSION
site = json.loads((SRC / "site.json").read_text())

problems = []  # (page id, message)


def warn(page, msg):
    problems.append((page, msg))


def esc(s):
    return html.escape(str(s), quote=False)


def attr(s):
    return html.escape(str(s), quote=True)


def slug(s):
    s = re.sub(r"<[^>]+>|`", "", s).lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-") or "section"


def write(path, text):
    """Write atomically, and only when something changed."""
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists() and path.read_text() == text:
        return False
    tmp = path.with_name(f".{path.name}.{os.getpid()}")
    tmp.write_text(text)
    tmp.replace(path)
    return True


# ---------------------------------------------------------------- the site map

pages = {}  # id -> page dict, in site.json order
for sec in site["sections"]:
    sec["pages"] = []
    for grp in sec.get("groups", [{"pages": sec.get("list", [])}]):
        for pid in grp["pages"]:
            full = f"{sec['id']}/{pid}"
            pages[full] = {"id": full, "section": sec, "group": grp.get("title")}
            sec["pages"].append(full)


def out_path(pid):
    return ROOT / "index.html" if pid == site["home"] else OUT / f"{pid}.html"


def href(from_file, to_file):
    return os.path.relpath(to_file, from_file.parent).replace(os.sep, "/")


# ---------------------------------------------------------------- Markdown, the small part of it the pages use

INLINE_CODE = re.compile(r"(`+)(.+?)\1")


def resolve(target, page):
    """page:components/table#id and root:templates/article.html become relative links; anything else is left alone."""
    here = out_path(page["id"])
    if target.startswith("page:"):
        pid, _, frag = target[5:].partition("#")
        sec = next((s for s in site["sections"] if s["id"] == pid.rstrip("/")), None)
        if sec:
            dest = OUT / sec["id"] / "index.html"
        elif pid in pages:
            dest = out_path(pid)
        else:
            warn(page["id"], f"link to a page that isn't in site.json: {pid}")
            dest = OUT / f"{pid}.html"
        return href(here, dest) + (f"#{frag}" if frag else "")
    if target.startswith("root:"):
        path, _, frag = target[5:].partition("#")
        if not (ROOT / unquote(path)).exists():
            warn(page["id"], f"link to a missing file: {path}")
        return href(here, ROOT / path) + (f"#{frag}" if frag else "")
    return target


def inline(text, page):
    keep = []

    def stash(s):
        keep.append(s)
        return f"\x00{len(keep) - 1}\x00"

    text = INLINE_CODE.sub(lambda m: stash(f"<code{' class=whole' if re.fullmatch(r'[^ ]{1,28}', m.group(2).strip()) else ''}>{esc(m.group(2).strip())}</code>"), text)
    text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", lambda m: stash(f'<a href="{attr(resolve(m.group(2), page))}">') + m.group(1) + stash("</a>"), text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])", r"<em>\1</em>", text)
    text = re.sub(r"&(?!#?\w+;)", "&amp;", text)
    while "\x00" in text:
        text = re.sub(r"\x00(\d+)\x00", lambda m: keep[int(m.group(1))], text)
    text = text.replace("</code>/<code", "</code>/<wbr><code")  # a run of names joined by slashes can break on a phone
    return text


def table_html(rows, page):
    cells = [[c.strip() for c in re.split(r"(?<!\\)\|", r.strip().strip("|"))] for r in rows]
    head, body = cells[0], cells[2:]
    num = [c.strip().endswith(":") and not c.strip().startswith(":") for c in cells[1]]
    td = lambda c, i, tag="td", extra="": f'<{tag}{extra}{" class=" + chr(34) + "bb-num" + chr(34) if i < len(num) and num[i] else ""}>{inline(c.replace(chr(92) + "|", "|"), page)}</{tag}>'
    return ('<div class="bb-table-wrap"><table class="bb-table bb-table--unnumbered"><thead><tr>'
            + "".join(td(c, i, "th", ' scope="col"') for i, c in enumerate(head)) + "</tr></thead><tbody>"
            + "".join("<tr>" + "".join(td(c, i) for i, c in enumerate(r)) + "</tr>" for r in body) + "</tbody></table></div>")


def blocks(text):
    """Split a page body into ("h", level, text), ("fence", info, code), ("html", raw), ("md", kind, lines)."""
    lines, i, out = text.split("\n"), 0, []
    while i < len(lines):
        ln = lines[i]
        if not ln.strip():
            i += 1
            continue
        m = re.match(r"^(`{3,})(.*)$", ln)
        if m:
            fence, j = m.group(1), i + 1
            while j < len(lines) and lines[j].rstrip() != fence:
                j += 1
            out.append(("fence", m.group(2).strip(), "\n".join(lines[i + 1:j])))
            i = j + 1
            continue
        m = re.match(r"^(#{2,4}) (.+)$", ln)
        if m:
            out.append(("h", len(m.group(1)), m.group(2).strip()))
            i += 1
            continue
        if ln.lstrip().startswith("<") and not re.match(r"^\s*<(code|b|strong|em|a|kbd|i|span|abbr)\b", ln):
            j = i
            while j < len(lines) and lines[j].strip():
                j += 1
            out.append(("html", "\n".join(lines[i:j])))
            i = j
            continue
        if ln.lstrip().startswith("|"):
            j = i
            while j < len(lines) and lines[j].lstrip().startswith("|"):
                j += 1
            out.append(("md", "table", lines[i:j]))
            i = j
            continue
        m = re.match(r"^(- |\d+\. )", ln)
        if m:
            kind, items, j = ("ul" if m.group(1) == "- " else "ol"), [], i
            while j < len(lines):
                n = re.match(r"^(- |\d+\. )(.*)$", lines[j])
                if n:
                    items.append([n.group(2)])
                elif re.match(r"^\s+- ", lines[j]) and items:
                    items[-1].append(lines[j].strip())
                elif lines[j].startswith("  ") and lines[j].strip() and items:
                    items[-1][-1] += " " + lines[j].strip()
                else:
                    break
                j += 1
            out.append(("md", kind, items))
            i = j
            continue
        j = i
        while j < len(lines) and lines[j].strip() and not re.match(r"^(#{2,4} |`{3}|- |\d+\. |\|)", lines[j]):
            j += 1
        if j == i:
            j += 1
        out.append(("md", "p", " ".join(x.strip() for x in lines[i:j])))
        i = j
    return out


def md_html(b, page):
    _, kind, data = b
    if kind == "p":
        return f"<p>{inline(data, page)}</p>"
    if kind == "table":
        return table_html(data, page)
    items = []
    for it in data:
        sub = "".join(f"<li>{inline(x[2:], page)}</li>" for x in it[1:])
        items.append(f"<li>{inline(it[0], page)}{'<ul>' + sub + '</ul>' if sub else ''}</li>")
    return f"<{kind}>" + "".join(items) + f"</{kind}>"


# ---------------------------------------------------------------- TypeScript declarations, enough for option tables


class Decls:
    """Reads the .d.ts files into functions and interfaces with their comments. A small scanner, not a type checker."""

    def __init__(self):
        self.functions, self.interfaces, self.consts, self.file = {}, {}, {}, {}
        for f in sorted(DIST.glob("*.d.ts")):
            react = f.name == "bluebonnet.d.ts"
            self.parse(f.read_text(), f.name.replace(".d.ts", ".js"), react)

    @staticmethod
    def comment(raw):
        t = re.sub(r"^/\*\*?|\*/$", "", raw.strip())
        return " ".join(re.sub(r"^\s*\* ?", "", l).strip() for l in t.split("\n")).strip()

    @staticmethod
    def balance(s, i):
        """Index just past the bracket group that opens at s[i]."""
        pairs = {"{": "}", "(": ")", "[": "]", "<": ">"}
        stack, n = [pairs[s[i]]], i + 1
        while n < len(s) and stack:
            c = s[n]
            if s.startswith("/*", n):
                n = s.index("*/", n) + 2
                continue
            if c in "\"'`":
                n = s.index(c, n + 1) + 1
                continue
            if c in pairs and not (c == "<" and stack[-1] == ">" and False):
                stack.append(pairs[c])
            elif c == ">" and s[n - 1] == "=":
                pass
            elif c == stack[-1]:
                stack.pop()
            n += 1
        return n

    def parse(self, s, fname, react):
        i, doc = 0, ""
        while i < len(s):
            if s.startswith("/**", i) or s.startswith("/*", i):
                j = s.index("*/", i) + 2
                doc = self.comment(s[i:j])
                i = j
                continue
            if s.startswith("//", i):
                i = s.find("\n", i) + 1 or len(s)
                continue
            if s[i].isspace() or s[i] in ";}":
                i += 1
                continue
            m = re.compile(r"(?:export )?(?:declare )?(?:async )?function (\w+)\s*").match(s, i)
            if m:
                i = m.end()
                if s[i] == "<":
                    i = self.balance(s, i)
                j = self.balance(s, i)
                params = self.members(s[i + 1:j - 1], ",")
                k = self.statement_end(s, j)
                ret = re.sub(r"^\s*:\s*", "", s[j:k]).strip().rstrip(";")
                self.functions.setdefault((fname, m.group(1)), {"name": m.group(1), "doc": doc, "params": params, "returns": ret})
                self.file.setdefault(m.group(1), []).append(fname)
                i, doc = k, ""
                continue
            m = re.compile(r"(?:export )?(?:declare )?interface (\w+)[^{]*").match(s, i)
            if m:
                i = m.end()
                j = self.balance(s, i)
                self.interfaces[("react:" if react else "") + m.group(1)] = {"name": m.group(1), "doc": doc, "members": self.members(s[i + 1:j - 1], ";")}
                i, doc = j, ""
                continue
            m = re.compile(r"(?:export )?(?:declare )?(?:const|let) (\w+)\s*:?").match(s, i)
            k = self.statement_end(s, i)
            if m:
                body = s[m.end():k].strip().rstrip(";")
                self.consts[(fname, m.group(1))] = {"name": m.group(1), "doc": doc, "type": body}
                self.file.setdefault(m.group(1), []).append(fname)
            i, doc = k, ""

    def statement_end(self, s, i):
        while i < len(s) and s[i] != ";":
            if s.startswith("/*", i):
                i = s.index("*/", i) + 2
            elif s[i] in "\"'`":
                i = s.index(s[i], i + 1) + 1
            elif s[i] in "{([":
                i = self.balance(s, i)
                if s[i - 1] == "}" and re.match(r"\s*\n\s*(\n|export|/\*|//|$)", s[i:]):
                    return i
            else:
                i += 1
        return i + 1

    def members(self, body, sep):
        out, i, doc, start = [], 0, "", None
        seps = {sep, ",", ";"} if sep == ";" else {sep}
        flush_at = []
        cur = ""
        while i <= len(body):
            if i == len(body) or (body[i] in seps):
                self.member(cur, doc, out)
                cur, doc = "", ""
                i += 1
                continue
            if body.startswith("/*", i):
                j = body.index("*/", i) + 2
                doc = (doc + " " if doc and cur.strip() else "") + self.comment(body[i:j])
                i = j
                continue
            if body.startswith("//", i):
                i = body.find("\n", i)
                i = len(body) if i < 0 else i
                continue
            c = body[i]
            if c in "\"'`":
                j = body.index(c, i + 1) + 1
            elif c in "{([" or (c == "<" and re.search(r"\w$", cur)):
                j = self.balance(body, i)
            elif c == "\n" and cur.strip() and re.match(r"\s*(/\*\*|\w+\??\s*[:(])", body[i:]) and sep == ";" and not cur.strip().endswith(("|", ":", "&")):
                self.member(cur, doc, out)
                cur, doc = "", ""
                i += 1
                continue
            else:
                j = i + 1
            cur += body[i:j]
            i = j
        return out

    def member(self, raw, doc, out):
        raw = raw.strip()
        if not raw or raw.startswith("["):
            return
        m = re.match(r"^(readonly )?(\.\.\.)?([\w$]+)(\?)?\s*(:|\(|<)", raw)
        if not m:
            return
        method = m.group(5) in "(<"
        typ = raw[m.end() - 1:].strip() if method else raw[m.end():].strip()
        out.append({"name": m.group(3), "optional": bool(m.group(4)), "type": typ, "doc": doc, "method": method})

    def literal(self, typ):
        """Members of a type that is one object literal, else None."""
        t = typ.strip()
        if t.startswith("{") and self.balance(t, 0) >= len(t):
            return self.members(t[1:-1], ";")
        return None

    def named(self, typ, react=False):
        for name in re.findall(r"\b[A-Z]\w+\b", typ):
            key = ("react:" if react else "") + name
            if key in self.interfaces:
                yield self.interfaces[key]


decls = Decls()


def tidy_type(t):
    t = re.sub(r"/\*.*?\*/", "", t, flags=re.S)
    t = re.sub(r"\s+", " ", t).strip()
    return re.sub(r"^\(([^()]*)\)$", r"\1", t)


DEFAULT = re.compile(r"[\s;,]*\b[Dd]efaults?(?: is| to|:)? (`[^`]+`|\"[^\"]*\"|“[^”]*”|\{[^}]*\}|\[[^\]]*\]|[−-]?[\w.$%-]*[\w%])(?:\.(?=\s|$)|$)")


def option_rows(members, page, where, need_doc=True):
    rows, any_default = [], False
    for m in members:
        doc, default = m["doc"], ""
        d = DEFAULT.search(doc)
        if d:
            default = d.group(1).strip("`")
            doc = (doc[:d.start()] + " " + doc[d.end():]).strip()
            any_default = True
        if m["name"] == "children" and not doc:
            doc = "What goes inside."
        elif need_doc and not m["doc"]:
            warn(page["id"], f"{where}.{m['name']} has no comment in its .d.ts")
        rows.append((m, doc, default))
    head = '<th scope="col">Name</th><th scope="col">Type</th>' + ('<th scope="col">Default</th>' if any_default else "") + '<th scope="col">What it does</th>'
    body = ""
    for m, doc, default in rows:
        t = tidy_type(m["type"])
        req = "" if m["optional"] or m["method"] else ' <span class="bb-badge bb-badge--sm bb-badge--neutral">required</span>'
        body += (f'<tr><th scope="row"><code>{esc(m["name"])}{"()" if m["method"] else ""}</code>{req}</th><td><code class="type">{esc(t)}</code></td>'
                 + (f'<td>{"<code>" + esc(default) + "</code>" if default else ""}</td>' if any_default else "") + f"<td>{inline(esc_md(doc), page)}</td></tr>")
    return f'<div class="bb-table-wrap api"><table class="bb-table bb-table--compact bb-table--unnumbered"><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>'


def esc_md(s):
    """A .d.ts or CSS comment as inline Markdown: escape markup outside of backticks."""
    parts = re.split(r"(`[^`]+`)", s)
    return "".join(p if p.startswith("`") else esc(p) for p in parts)


def options_html(page):
    """Option tables for the functions (js:) and React components (react:) a page names."""
    out = []
    shown = set()

    def sub_tables(types, react=False):
        for typ in types:
            for itf in decls.named(typ, react):
                key = (react, itf["name"])
                if key in shown or not itf["members"]:
                    continue
                shown.add(key)
                out.append(f'<h4>{esc(itf["name"])}</h4>' + (f'<p>{inline(esc_md(itf["doc"]), page)}</p>' if itf["doc"] else "")
                           + option_rows(itf["members"], page, itf["name"], need_doc=not react or True))
                sub_tables([m["type"] for m in itf["members"] if not m["method"]], react)

    for mod, names in page["js"]:
        for name in names:
            fn, const = decls.functions.get((mod, name)), decls.consts.get((mod, name))
            if not fn and not const:
                where = decls.file.get(name)
                warn(page["id"], f"js: {name} is in {' and '.join(where)}, not {mod}" if where else f"js: {name} isn't declared in any .d.ts")
                continue
            if const:
                out.append(f'<h3 id="api-{slug(name)}" class="api__name"><code>{esc(name)}</code> <span class="api__from">{esc(mod)}</span></h3>')
                if const["doc"]:
                    out.append(f'<p>{inline(esc_md(const["doc"]), page)}</p>')
                inner = re.sub(r"^Readonly<(.*)>$", r"\1", const["type"], flags=re.S)
                mem = decls.literal(inner)
                if mem:
                    out.append(option_rows(mem, page, name))
                continue
            sig = ", ".join(p["name"] + ("?" if p["optional"] else "") for p in fn["params"])
            out.append(f'<h3 id="api-{slug(name)}" class="api__name"><code>{esc(name)}({esc(sig)})</code> <span class="api__from">{esc(mod)}</span></h3>')
            if fn["doc"]:
                out.append(f'<p>{inline(esc_md(fn["doc"]), page)}</p>')
            else:
                warn(page["id"], f"{name}() has no comment in its .d.ts")
            plain, tables, later = [], [], []
            for p in fn["params"]:
                mem = decls.literal(p["type"])
                if mem:
                    tables.append((p, mem))
                else:
                    plain.append(p)
                    later.append(p["type"])
            simple = [p for p in plain if not any(True for _ in decls.named(p["type"]))]
            if simple:
                out.append('<p class="api__args">' + " · ".join(f'<code>{esc(p["name"])}</code>: <code class="type">{esc(tidy_type(p["type"]))}</code>' for p in simple) + "</p>")
            for p, mem in tables:
                out.append((f'<h4>{esc(p["name"])}</h4>' if len(tables) > 1 or p["name"] not in ("opts", "options") else "") + option_rows(mem, page, name))
                later += [m["type"] for m in mem if not m["method"]]
            sub_tables(later)
            ret = decls.literal(fn["returns"])
            if ret:
                out.append(f"<h4>Returns</h4>" + option_rows(ret, page, f"{name}() result", need_doc=False))
            elif fn["returns"] and fn["returns"] not in ("void", "any"):
                out.append(f'<p class="api__args">Returns <code class="type">{esc(tidy_type(fn["returns"]))}</code></p>')
                sub_tables([fn["returns"]])
    for name in page["react"]:
        itf = decls.interfaces.get(f"react:{name}Props")
        if not itf:
            if name not in decls.file:
                warn(page["id"], f"react: no {name}Props in bluebonnet.d.ts")
            continue
        out.append(f'<h3 id="react-{slug(name)}" class="api__name"><code>&lt;{esc(name)}&gt;</code> <span class="api__from">React · bluebonnet.js</span></h3>')
        if itf["doc"]:
            out.append(f'<p>{inline(esc_md(itf["doc"]), page)}</p>')
        out.append(option_rows(itf["members"], page, f"{name}Props"))
        sub_tables([m["type"] for m in itf["members"]], react=True)
    return "\n".join(out)


# ---------------------------------------------------------------- @doc blocks in the stylesheets

DOC = re.compile(r"/\* @doc ([\w-]+)\n(.*?)\*/", re.S)
ENTRY = re.compile(r"^\s{0,4}((?:\.|--|\[|data-|aria-|<)\S*(?: \S+)*?)\s{2,}(\S.*)$")
css_text = {f: (ROOT / "src" / f).read_text() for f in ("components.css", "code.css")}
css_docs = {}
for f, text in css_text.items():
    for m in DOC.finditer(text):
        entries = []
        for ln in m.group(2).split("\n"):
            e = ENTRY.match(ln)
            if e:
                entries.append([e.group(1), e.group(2).strip()])
            elif ln.strip() and entries:
                entries[-1][1] += " " + ln.strip()
        css_docs[m.group(1)] = entries


def strip_docs(css):
    """The stylesheet without its @doc blocks, for dist/."""
    return re.sub(r"/\* @doc [\w-]+\n.*?\*/\n?", "", css, flags=re.S)


def class_names(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    return set(re.findall(r"\.(bb-[a-z0-9_-]*[a-z0-9])", css))


def classes_html(page):
    out = []
    for name in page["classes"]:
        entries = css_docs.get(name)
        if entries is None:
            warn(page["id"], f"classes: no @doc {name} block in src/components.css or src/code.css")
            continue
        for title, group in (("Class or attribute", [e for e in entries if not e[0].startswith("--")]), ("Custom property", [e for e in entries if e[0].startswith("--")])):
            if not group:
                continue
            any_default, rows = False, []
            for n, d in group:
                m = DEFAULT.search(d) if title == "Custom property" else None
                if m:
                    any_default = True
                    d = (d[:m.start()] + " " + d[m.end():]).strip()
                rows.append((n, d, m.group(1).strip("`") if m else ""))
            out.append(f'<div class="bb-table-wrap api"><table class="bb-table bb-table--compact bb-table--unnumbered"><thead><tr><th scope="col">{title}</th>'
                       + ('<th scope="col">Default</th>' if any_default else "") + '<th scope="col">What it does</th></tr></thead><tbody>'
                       + "".join(f'<tr><th scope="row"><code>{esc(n)}</code></th>' + (f'<td>{"<code>" + esc(v) + "</code>" if v else ""}</td>' if any_default else "") + f"<td>{inline(esc_md(d), page)}</td></tr>" for n, d, v in rows)
                       + "</tbody></table></div>")
    return "\n".join(out)


# ---------------------------------------------------------------- demos that use a component

SKIP_DIRS = {"node_modules", "raw", "data", "prompt-assets", ".git", ".cache", "__pycache__", "tests", "output"}


def demo_sources():
    """[(title, href from the repo root, text, imported function names)] for demos on this version, in demos.js order."""
    f = REPO / "demos.js"
    if not f.exists():
        return []
    entries = re.findall(r'\bt: "((?:[^"\\]|\\.)*)", href: "([^"]+)"', f.read_text())
    out = [("This site's landing page", "", [REPO / "index.html"])]
    for title, link in entries:
        if link.startswith("http") or "bluebonnet-design-system" in link:
            continue
        p = REPO / link.split("#")[0].split("?")[0]
        folder = p.parent if p.suffix == ".html" else p
        files = []
        if folder.exists() and folder != REPO:
            for base, dirs, names in os.walk(folder):
                dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
                files += [Path(base) / n for n in names if n.endswith((".html", ".js", ".css", ".py")) and n != "prompt.html"]
        elif p.exists() and p.is_file():
            files = [p]
        out.append((title, link, files))
    res, seen = [], set()
    for title, link, files in out:
        text = ""
        for p in sorted(files):
            if p.exists() and p.stat().st_size < 900_000:
                t = p.read_text(errors="ignore")
                text += t
                for rel in re.findall(r'from\s+"(\.\./[\w./-]+\.js)"', t):  # a shared module beside the demo
                    q = (p.parent / rel).resolve()
                    if q.exists() and "bluebonnet-design-system" not in str(q) and q not in files:
                        text += q.read_text(errors="ignore")
        if f"dist/{VERSION}/" not in text or link in seen:
            continue
        seen.add(link)
        names = set()
        for m in re.finditer(r"import\s*\{([^}]*)\}\s*from\s*[\"'][^\"']*bluebonnet-[\w-]+\.js", text):
            names |= {x.split(" as ")[0].strip() for x in m.group(1).split(",") if x.strip()}
        res.append((title.replace('\\"', '"'), link, set(re.findall(r"\bbb-[a-z0-9_-]*[a-z0-9]", text)), names))
    return res


demos = demo_sources()


def used_in(page):
    """Demos using one of the page's own classes (a block, not every modifier) or functions."""
    want_cls = {e[0].lstrip(".").split("__")[0].split("--")[0].split(" ")[0] for n in page["classes"] for e in css_docs.get(n, []) if e[0].startswith(".bb-")} & set(page["track"] or page["classes"])
    if page["track"]:
        want_cls = {t for t in page["track"] if t.startswith("bb-")}
    want_js = {n for _, names in page["js"] for n in names}
    if page["track"]:
        want_js |= {t for t in page["track"] if not t.startswith("bb-")}
    out = []
    for title, link, classes, names in demos:
        if want_js & names or any(c == w or c.startswith((w + "__", w + "--")) for w in want_cls for c in classes):
            out.append((title, link))
    return out


# ---------------------------------------------------------------- changelog

changelog = []  # (version, title, date, [bullets], intro)
for chunk in re.split(r"^## ", (ROOT / "CHANGELOG.md").read_text(), flags=re.M)[1:]:
    head, _, body = chunk.partition("\n")
    parts = [p.strip() for p in head.split(" · ")]
    joined = re.sub(r"\n(?=\s+\S)", " ", body)
    joined = re.sub(r"(?m)^(?!- |\s*$)(.+)\n(?=[^\s-])", r"\1 ", joined)
    bullets = [re.sub(r"\s+", " ", b).strip() for b in re.findall(r"^- (.+)$", joined, flags=re.M)]
    intro = [re.sub(r"\s+", " ", p).strip() for p in joined.split("\n") if p.strip() and not p.startswith("- ")]
    changelog.append({"version": parts[0], "title": parts[1] if len(parts) > 2 else "", "date": parts[-1] if len(parts) > 1 else "", "bullets": bullets, "intro": intro})


def vkey(v):
    return [int(x) for x in re.findall(r"\d+", v)] or [0]


def mentions(text, names):
    codes = " ".join(re.findall(r"`([^`]+)`", text))
    return any(re.search(rf"(?<![\w-]){re.escape(n)}(?![\w-]|__|--)|(?<![\w-]){re.escape(n)}(?:__|--)[\w-]+", codes) for n in names)


def history(page):
    names = set(page["track"] or page["classes"]) | {n for _, ns in page["js"] for n in ns} | {f"<{n}>" for n in page["react"]} | {n for n in page["react"]}
    if not names:
        return []
    return [(e, [b for b in e["bullets"] + e["intro"] if mentions(b, names)]) for e in changelog if any(mentions(b, names) for b in e["bullets"] + e["intro"])]


# ---------------------------------------------------------------- pages

LANG = {"js": "JavaScript", "html": "HTML", "css": "CSS", "jsx": "React", "tsx": "React", "sh": "Shell", "json": "JSON", "python": "Python", "py": "Python", "text": "Text", "d2": "D2", "ts": "TypeScript"}
IMPORT_MAP = """<script type="importmap">
{ "imports": {
  "@tanstack/charts": "https://cdn.jsdelivr.net/npm/@tanstack/charts@1.5.0/dist/index.js",
  "@tanstack/charts/export": "https://cdn.jsdelivr.net/npm/@tanstack/charts@1.5.0/dist/export.js",
  "@tanstack/charts/mark/decorative": "https://cdn.jsdelivr.net/npm/@tanstack/charts@1.5.0/dist/mark-decorative.js",
  "@tanstack/charts/scales/band": "https://cdn.jsdelivr.net/npm/@tanstack/charts@1.5.0/dist/scales/band.js",
  "@tanstack/charts/scales/linear": "https://cdn.jsdelivr.net/npm/@tanstack/charts@1.5.0/dist/scales/linear.js",
  "@tanstack/charts/scales/point": "https://cdn.jsdelivr.net/npm/@tanstack/charts@1.5.0/dist/scales/point.js",
  "@tanstack/charts/tooltip": "https://cdn.jsdelivr.net/npm/@tanstack/charts@1.5.0/dist/tooltip.js",
  "d3-array": "https://cdn.jsdelivr.net/npm/d3-array@3.2.4/+esm",
  "d3-scale": "https://cdn.jsdelivr.net/npm/d3-scale@4.0.2/+esm",
  "d3-shape": "https://cdn.jsdelivr.net/npm/d3-shape@3.2.0/+esm"%s
} }
</script>"""


def listing(v):
    return [x.strip() for x in v.split(",") if x.strip()]


def changelog_blocks():
    """<!-- auto:changelog --> in a page: every release from CHANGELOG.md, newest first, grouped by minor version."""
    out, minor = [], None
    for e in changelog:
        m = ".".join(e["version"].split(".")[:2])
        if m != minor:
            minor = m
            out.append(("h", 2, f"Version {m}"))
        title = f' · {esc(e["title"])}' if e["title"] else ""
        date = f' <span class="release__date">{esc(e["date"])}</span>' if e["date"] else ""
        out.append(("html", f'<h3 class="release" id="v{attr(e["version"])}">{esc(e["version"])}{title}{date}</h3>'))
        out += [("md", "p", p) for p in e["intro"]]
        if e["bullets"]:
            out.append(("md", "ul", [[b] for b in e["bullets"]]))
    return out


def load(page):
    f = SRC / f"{page['id']}.md"
    page["written"] = f.exists()
    text = f.read_text() if f.exists() else f"---\ntitle: {page['id'].split('/')[-1].replace('-', ' ').capitalize()}\nsummary: Not written yet.\n---\n"
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", text, re.S)
    if not m:
        sys.exit(f"{f}: no front matter")
    meta = {}
    for ln in m.group(1).split("\n"):
        if ln.startswith("  ") and meta:
            k = list(meta)[-1]
            meta[k] += " " + ln.strip()
        elif ":" in ln:
            k, _, v = ln.partition(":")
            meta[k.strip()] = v.strip()
    page.update(title=meta.get("title", page["id"]) if page["written"] or not page["id"].endswith("/index") else page["section"]["title"], summary=meta.get("summary", ""), body=m.group(2), meta=meta,
                nav=meta.get("nav") or meta.get("title", page["id"]),
                classes=listing(meta.get("classes", "")), react=listing(meta.get("react", "")), track=listing(meta.get("track", "")),
                related=listing(meta.get("related", "")), needs=listing(meta.get("needs", "")),
                kind=meta.get("kind") or page["section"].get("kind", "guide"))
    page["js"] = []
    for part in [p for p in meta.get("js", "").split(";") if p.strip()]:
        mod, _, names = part.partition(":")
        page["js"].append((mod.strip(), listing(names)))
    if not page["written"]:
        warn(page["id"], "not written yet")
    page["blocks"] = []
    for b in blocks(page["body"]):
        page["blocks"] += changelog_blocks() if b == ("html", "<!-- auto:changelog -->") else [b]
    page["thumb"] = next((b[2] for b in page["blocks"] if b[0] == "fence" and "thumb" in b[1].split()), None)


for p in pages.values():
    load(p)
extra = {str(f.relative_to(SRC))[:-3] for f in SRC.glob("*/*.md")} - set(pages) - {f"{s['id']}/index" for s in site["sections"]}
for e in sorted(extra):
    warn(e, "isn't listed in site.json")


def rebase(code, here):
    """Specimen code is written as if the page sat beside dist/; the live copy points at the real place."""
    up = href(here, ROOT)
    code = re.sub(r"(?<=[\"'(])\.\./\.\./(?=\w)", href(here, REPO) + "/", code)
    return re.sub(r"(?<=[\"'(])\./(?=(dist|templates|themes|docs|maps|diagrams|src|tokens\.json|CHANGELOG\.md))", up + "/", code)


def code_block(lang, code, tools=True, label=None, file=None):
    name = label or LANG.get(lang, lang)
    copy = '<div class="bb-code__tools"><button class="bb-code__btn" type="button" data-bb-copy hidden><span>Copy</span></button></div>' if tools else ""
    hl = {"jsx": "javascript", "js": "javascript", "sh": "bash", "tsx": "typescript", "ts": "typescript", "html": "xml", "text": "plaintext", "d2": "plaintext", "py": "python"}.get(lang, lang)
    return (f'<figure class="bb-code"><div class="bb-code__frame"><div class="bb-code__bar"><span class="bb-code__lang">{esc(name)}</span>'
            + (f'<span class="bb-code__file">{esc(file)}</span>' if file else "") + f'{copy}</div><pre class="bb-code__body" tabindex="0"><code class="language-{hl}">{esc(code)}</code></pre></div></figure>')


def render_body(page, here):
    """Body blocks to [(h2 title or None, html)], plus page CSS and the scripts to run."""
    parts, css, scripts, ids = [[None, []]], [], [], set()
    bl, i, n_demo = page["blocks"], 0, 0
    while i < len(bl):
        b = bl[i]
        if b[0] == "h":
            base = sid = slug(b[2])
            k = 2
            while sid in ids:
                sid, k = f"{base}-{k}", k + 1
            ids.add(sid)
            if b[1] == 2:
                parts.append([b[2], [], sid])
            else:
                parts[-1][1].append(f'<h{b[1]} id="{sid}">{inline(b[2], page)}<a class="anchor" href="#{sid}" aria-label="Link to this section">#</a></h{b[1]}>')
        elif b[0] == "html":
            parts[-1][1].append(re.sub(r'(?<==")((?:page|root):[^"]+)(?=")', lambda m: attr(resolve(m.group(1), page)), b[1]))
        elif b[0] == "md":
            parts[-1][1].append(md_html(b, page))
        else:
            info = b[1].split()
            lang, flags = (info[0] if info else "text"), set(info[1:])
            code = b[2]
            if "thumb" in flags:
                pass
            elif "hidden" in flags and lang == "css":
                css.append(code)
            elif "hidden" in flags and lang == "js":
                scripts.append(rebase(code, here))
            elif "demo" in flags and lang == "html":
                n_demo += 1
                tabs_ = [] if "nocode" in flags else [("html", code)]
                j = i + 1
                while j < len(bl) and bl[j][0] == "fence":
                    inf = bl[j][1].split()
                    l2, f2 = (inf[0] if inf else ""), set(inf[1:])
                    if l2 == "js" and "run" in f2:
                        scripts.append(rebase(bl[j][2], here))
                        if "hidden" not in f2:
                            tabs_.append(("js", bl[j][2]))
                    elif l2 == "css" and "demo" in f2:
                        css.append(bl[j][2])
                        if "hidden" not in f2:
                            tabs_.append(("css", bl[j][2]))
                    elif l2 in ("jsx", "tsx") and not f2 - {"demo"}:
                        tabs_.append(("jsx", bl[j][2]))
                    else:
                        break
                    j += 1
                i = j - 1
                parts[-1][1].append(demo_html(code, tabs_, flags, n_demo, here))
            elif "run" in flags and lang == "js":
                scripts.append(rebase(code, here))
                parts[-1][1].append(code_block(lang, code))
            else:
                file = next((f[5:] for f in flags if f.startswith("file=")), None)
                parts[-1][1].append(code_block(lang, code, file=file))
        i += 1
    return parts, css, scripts


def demo_html(code, tabs_, flags, n, here):
    stage = "demo__stage" + (" demo__stage--flush" if "flush" in flags else "") + (" demo__stage--plain" if "plain" in flags else "") + (" demo__stage--row" if "row" in flags else "") + (" demo__stage--stack" if "stack" in flags else "")
    out = f'<div class="demo{" demo--wide" if "wide" in flags else ""}"><div class="{stage}">\n{rebase(code, here)}\n</div>'
    if tabs_:
        longest = max(t[1].count("\n") + 1 for t in tabs_)
        is_open = " open" if ("open" in flags or longest <= 8) and "closed" not in flags else ""
        out += f'<details class="demo__code"{is_open}><summary>Code</summary>'
        if len(tabs_) == 1:
            out += code_block(*tabs_[0])
        else:
            out += f'<div class="bb-tabs"><div class="bb-tabs__list" role="tablist" aria-label="Code for this example" data-doc-tabs>'
            for k, (lang, _) in enumerate(tabs_):
                out += f'<button class="bb-tabs__tab" role="tab" type="button" id="d{n}-t{k}" data-value="{lang}" aria-controls="d{n}-p{k}" aria-selected="{"true" if k == 0 else "false"}"{"" if k == 0 else " tabindex=" + chr(34) + "-1" + chr(34)}>{LANG.get(lang, lang)}</button>'
            out += "</div>"
            for k, (lang, c) in enumerate(tabs_):
                out += f'<div class="bb-tabs__panel" role="tabpanel" id="d{n}-p{k}" aria-labelledby="d{n}-t{k}"{"" if k == 0 else " hidden"}>{code_block(lang, c)}</div>'
            out += "</div>"
        out += "</details>"
    return out + "</div>"


REQUIRED = ["When to use", "When not to use", "Accessibility"]


def render(page):
    here = out_path(page["id"])
    parts, css, scripts = render_body(page, here)
    titles = [t[0] for t in parts]
    if page["kind"] == "component" and page["written"]:
        for r in REQUIRED:
            if r not in titles:
                warn(page["id"], f'no "## {r}" section')
        if not any(b[0] == "fence" and "demo" in b[1].split() for b in page["blocks"]):
            warn(page["id"], "no live example")
        if not page["thumb"]:
            warn(page["id"], "no thumbnail (html thumb)")
    auto = []
    opts, cls = options_html(page), classes_html(page)
    if cls:
        auto.append(["Classes", [cls], "classes"])
    if opts:
        auto.append(["Options", [opts], "options"])
    where = titles.index("Accessibility") if "Accessibility" in titles else len(parts)
    parts[where:where] = auto
    if page["classes"] or page["js"] or page["react"] or page["track"]:
        used = used_in(page)
        up = href(here, REPO)
        if used:
            parts.append(["Used in", ['<ul class="used-in">' + "".join(f'<li><a href="{up}/{attr(l)}">{esc(t)}</a></li>' for t, l in used) + "</ul>"], "used-in"])
        hist = history(page)
        page["since"] = page["meta"].get("since") or (min((e["version"] for e, _ in hist), key=vkey) if hist else "")
        if not page["since"] and page["kind"] == "component" and page["written"]:
            warn(page["id"], "no version found in CHANGELOG.md; set since: in the front matter")
        if hist:
            cl = href(here, out_path("changelog/index"))
            rows = "".join(f'<tr><th scope="row"><a href="{cl}#v{attr(e["version"])}">{esc(e["version"])}</a></th><td class="nowrap">{esc(e["date"])}</td><td>{"<br>".join(inline(esc_md(b), page) for b in bs[:4])}</td></tr>' for e, bs in hist[:6])
            more = f'<p><a href="{cl}">All changes</a></p>' if len(hist) > 6 else ""
            parts.append(["Recent changes", [f'<div class="bb-table-wrap"><table class="bb-table bb-table--compact bb-table--unnumbered changes"><thead><tr><th scope="col">Version</th><th scope="col">Date</th><th scope="col">What changed</th></tr></thead><tbody>{rows}</tbody></table></div>{more}'], "recent-changes"])
    if page["related"]:
        links = []
        for r in page["related"]:
            if r not in pages:
                warn(page["id"], f"related: {r} isn't in site.json")
                continue
            links.append(f'<li><a href="{href(here, out_path(r))}">{esc(pages[r]["title"])}</a><span class="bb-subline">{inline(pages[r]["summary"], page)}</span></li>')
        parts.append(["Related", ['<ul class="related">' + "".join(links) + "</ul>"], "related"])
    body = "\n".join(parts[0][1])
    for t in parts[1:]:
        body += f'\n<section aria-labelledby="{t[2]}">\n<h2 id="{t[2]}">{inline(t[0], page)}</h2>\n' + "\n".join(t[1]) + "\n</section>"
    facts = []
    if page.get("since") and page["kind"] == "component":
        facts.append(f'Added in <b>{esc(page["since"])}</b>')
    for mod, _ in page["js"]:
        facts.append(f"<code>{esc(mod)}</code>")
    if page["react"]:
        facts.append("React: " + ", ".join(f"<code>{esc(r)}</code>" for r in page["react"]))
    if page["kind"] == "component" and not page["js"] and not page["react"] and page["classes"]:
        facts.append("HTML and CSS only")
    return shell(page, here, body, css, scripts, [t for t in parts[1:]], facts)


def shell(page, here, body, css, scripts, heads, facts=()):
    up, docs = href(here, ROOT), href(here, OUT)
    ids = list(pages)
    prev = nxt = None
    if page["id"] in pages:
        k = ids.index(page["id"])
        prev = pages[ids[k - 1]] if k else None
        nxt = pages[ids[k + 1]] if k + 1 < len(ids) else None
    sec = page["section"]
    kicker = f'<a href="{href(here, OUT / sec["id"] / "index.html")}">{esc(sec["title"])}</a>' if page["id"] != f"{sec['id']}/index" else "Bluebonnet"
    if page.get("group"):
        kicker += f" · {esc(page['group'])}"
    all_code = "\n".join(scripts)
    charts = "charts" in page["needs"] or re.search(r"bluebonnet-(marks)\.js|@tanstack/", all_code)
    needs = ""
    if charts or "three" in page["needs"]:
        three = ',\n  "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",\n  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"' if "three" in page["needs"] else ""
        needs += IMPORT_MAP % three + "\n"
    if "react" in page["needs"]:
        scripts_top = ('<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js"></script>\n'
                       '<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js"></script>\n'
                       f'<script src="{up}/dist/{VERSION}/bluebonnet.js"></script>\n')
    else:
        scripts_top = ""
    for n in page["needs"]:
        if n.startswith("css="):
            needs += f'<link rel="stylesheet" href="{attr(n[4:])}">\n'
        elif n.startswith("script="):
            src = n[7:]
            scripts_top += f'<script src="{attr(src if "//" in src else up + "/" + src)}"></script>\n'
    toc = ""
    if len(heads) > 2:
        toc = '<nav class="bb-toc docs-toc" aria-label="On this page"><p class="bb-toc__title">On this page</p><ul>' + "".join(f'<li><a href="#{t[2]}">{re.sub("<[^>]+>", "", inline(t[0], page))}</a></li>' for t in heads) + "</ul></nav>"
    title = "Bluebonnet Design System" if page["id"] == site["home"] else f"{page['title']} · Bluebonnet"
    style = "<style>\n" + "\n".join(css) + "\n</style>\n" if css else ""
    run = "".join(f'<script type="module">\n{s}\n</script>\n' for s in scripts)
    plain_summary = re.sub(r"[`*]|\[([^\]]+)\]\([^)]+\)", lambda m: m.group(1) or "", page["summary"])
    foot = f'<nav class="page-next" aria-label="Previous and next page">' + (f'<a href="{href(here, out_path(prev["id"]))}" rel="prev">← {esc(prev["nav"])}</a>' if prev else "<span></span>") + (f'<a href="{href(here, out_path(nxt["id"]))}" rel="next">{esc(nxt["nav"])} →</a>' if nxt else "") + "</nav>"
    wide = " docs-main--wide" if page["meta"].get("layout") == "wide" else ""
    head = page["meta"].get("head") != "none"
    return f"""<!doctype html>
<html lang="en">
<head>
<!-- Generated by docs.py from src/docs/{page['id']}.md. Edit that file, not this one. -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{attr(plain_summary)}">
<link rel="stylesheet" href="{up}/dist/{VERSION}/bluebonnet.css?v={RELEASE}">
<link rel="stylesheet" href="{up}/dist/{VERSION}/palettes/all.css?v={RELEASE}">
<link rel="stylesheet" href="{up}/dist/{VERSION}/bluebonnet-code.css?v={RELEASE}">
<link rel="stylesheet" href="{docs}/site.css?v={RELEASE}">
{needs}{style}</head>
<body class="docs" data-root="{up}/" data-page="{page['id']}">
<a class="skip" href="#main">Skip to content</a>
<script src="{docs}/nav-data.js?v={RELEASE}"></script>
<script src="{docs}/nav.js?v={RELEASE}"></script>
<script src="{up}/dist/{VERSION}/bluebonnet-theme.js"></script>
<div class="docs-body">
<main id="main" class="docs-main{wide}">
""" + (f"""<header class="page-head">
<p class="page-head__kicker">{kicker}</p>
<h1>{esc(page['title'])}</h1>
<p class="page-head__dek">{inline(page['summary'], page)}</p>
""" + (f'<p class="page-head__facts">{" · ".join(facts)}</p>\n' if facts else "") + "</header>\n" if head else "") + f"""{body}
{foot}
<footer class="bb-foot"><p>Bluebonnet {esc(RELEASE)}. Free to use in any project.</p></footer>
</main>
{toc}
</div>
{scripts_top}<script type="module" src="{docs}/site.js?v={RELEASE}"></script>
{run}</body>
</html>
"""


def section_index(sec):
    """A section's landing page: its own introduction, then every page as a card, grouped."""
    f = SRC / sec["id"] / "index.md"
    page = {"id": f"{sec['id']}/index", "section": sec, "group": None}
    if page["id"] in pages:
        return None  # a section that is one page
    load(page)
    here = OUT / sec["id"] / "index.html"
    parts, css, scripts = render_body(page, here)
    body = "\n".join(parts[0][1])
    total = len(sec["pages"])
    if total > 10:
        body += (f'\n<div class="doc-filter"><label class="bb-control__label" for="doc-filter">Filter by name or purpose</label><div class="bb-search"><input class="bb-field__control" id="doc-filter" type="search" autocomplete="off"></div>'
                 f'<p class="doc-filter__count" role="status"><span id="doc-count">{total}</span> pages</p></div>')
    heads = []
    for grp in sec.get("groups", [{"pages": sec.get("list", [])}]):
        cards = ""
        for pid in grp["pages"]:
            p = pages[f"{sec['id']}/{pid}"]
            words = " ".join([p["title"], p["summary"], p["meta"].get("keywords", ""), " ".join(p["classes"]), " ".join(p["react"]), " ".join(n for _, ns in p["js"] for n in ns)]).lower()
            thumb = f'<div class="doc-card__thumb" aria-hidden="true" inert>{rebase(p["thumb"], here)}</div>' if p["thumb"] else ""
            cards += (f'<li class="doc-card" data-words="{attr(re.sub("[`*]", "", words))}">{thumb}<div class="doc-card__body"><h3><a href="{href(here, out_path(p["id"]))}">{esc(p["title"])}</a></h3>'
                      f'<p>{inline(p["summary"], page)}</p></div></li>')
        gid = slug(grp.get("title") or "pages")
        if grp.get("title"):
            heads.append([grp["title"], [], gid])
            body += f'\n<section class="doc-group" aria-labelledby="{gid}"><h2 id="{gid}">{esc(grp["title"])}</h2><ul class="doc-cards">{cards}</ul></section>'
        else:
            body += f'\n<ul class="doc-cards">{cards}</ul>'
    for t in parts[1:]:
        heads.append(t)
        body += f'\n<section aria-labelledby="{t[2]}">\n<h2 id="{t[2]}">{inline(t[0], page)}</h2>\n' + "\n".join(t[1]) + "\n</section>"
    return shell(page, here, body, css, scripts, heads)


def redirects():
    """Old addresses: a small page that sends the visitor (and any #hash) to where the content went."""
    for old, rule in site.get("redirects", {}).items():
        here = ROOT / old
        page = {"id": f"redirect {old}"}
        to = lambda t: href(here, OUT / t.partition("#")[0]) + ("#" + t.partition("#")[2] if "#" in t else "")
        for t in [rule["to"], *rule.get("hash", {}).values()]:
            if not (OUT / t.partition("#")[0]).exists():
                warn(page["id"], f"points at docs/{t}, which doesn't exist")
        dest, hashes = to(rule["to"]), {k: to(v) for k, v in rule.get("hash", {}).items()}
        write(here, f"""<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Moved · Bluebonnet</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="{attr(dest)}">
<script>
  // Generated by docs.py from src/docs/site.json. This page moved when each component got its own page.
  var moved = {json.dumps(hashes)}, h = location.hash.slice(1);
  location.replace(moved[h] || {json.dumps(dest.split("#")[0])} + (h ? "#" + h : {json.dumps("#" + dest.split("#")[1] if "#" in dest else "")}));
</script>
<noscript><meta http-equiv="refresh" content="0; url={attr(dest)}"></noscript>
<p>This page moved to <a href="{attr(dest)}">{esc(dest)}</a>.</p>
</html>
""")


def coverage():
    """Every class, function and React component has a page, and examples use only classes that exist."""
    known = set().union(*(class_names(t) for t in css_text.values()))
    for p in pages.values():
        for b in p["blocks"]:
            code = b[2] if b[0] == "fence" else b[1] if b[0] == "html" else ""
            used = {c for v in re.findall(r"class(?:Name)?=[\"']([^\"'$]*)", code) for c in v.split() if re.fullmatch(r"bb-[a-z0-9_-]*[a-z0-9]", c)}
            for c in sorted(used - known):
                warn(p["id"], f"an example uses .{c}, which isn't in the stylesheet")
    documented = {re.match(r"[\w-]+", e[0].lstrip(".")).group() for d in css_docs.values() for e in d if e[0].startswith(".bb-")}
    real = set().union(*(class_names(t) for t in css_text.values()))
    for c in sorted(real - documented):
        warn("coverage", f".{c} isn't in any @doc block")
    for c in sorted(documented - real):
        warn("coverage", f".{c} is in a @doc block but not in the stylesheet")
    owned = {n for p in pages.values() for n in p["classes"]}
    for n in sorted(set(css_docs) - owned):
        warn("coverage", f"@doc {n} isn't on any page")
    exported = {}
    for f in DIST.glob("*.js"):
        for n in re.findall(r"^export (?:async )?(?:function|const) (\w+)", f.read_text(), re.M):
            exported.setdefault((f.name, n))
    named = {(mod, n) for p in pages.values() for mod, ns in p["js"] for n in ns}
    for mod, n in sorted(set(exported) - named):
        warn("coverage", f"{n}() from {mod} isn't on any page")
    react = {k[6:-5] for k in decls.interfaces if k.startswith("react:") and k.endswith("Props")}
    for n in sorted(react - {r for p in pages.values() for r in p["react"]}):
        warn("coverage", f"React {n} isn't on any page")


def build(only=()):
    n = 0
    for p in pages.values():
        n += write(out_path(p["id"]), render(p))
    for sec in site["sections"]:
        h = section_index(sec)
        if h:
            n += write(OUT / sec["id"] / "index.html", h)
    nav = []
    for sec in site["sections"]:
        single = f"{sec['id']}/index" in pages
        nav.append({"id": sec["id"], "title": sec["title"], "href": f"docs/{sec['id']}/index.html",
                    "groups": [] if single else [{"title": g.get("title"), "pages": [[f"{sec['id']}/{x}", pages[f"{sec['id']}/{x}"]["nav"]] for x in g["pages"]]} for g in sec.get("groups", [{"pages": sec.get("list", [])}])]})
    pal = [["", "Bluebonnet"]] + [[p["id"], p["name"]] for p in tokens.get("palettes", {}).get("list", [])]
    write(OUT / "nav-data.js", "// Generated by docs.py from src/docs/site.json and tokens.json.\n"
          f"window.BB_DOCS = {json.dumps({'version': VERSION, 'release': RELEASE, 'home': site['home'], 'sections': nav, 'palettes': pal}, ensure_ascii=False, indent=1)};\n")
    redirects()
    coverage()
    shown = [(a, b) for a, b in problems if not only or any(a.startswith(o) for o in only)]
    for a, b in shown:
        print(f"  {a}: {b}")
    print(f"docs: {len(pages)} pages, {n} files changed, {len(shown)} problems" + (f" in {', '.join(only)}" if only else ""))
    return len(shown)


if __name__ == "__main__":
    build(sys.argv[1:])

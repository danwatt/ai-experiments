"""GitHub-style diffs between bill versions, paragraph by paragraph with word highlights."""

from __future__ import annotations

import re
from difflib import SequenceMatcher
from html import escape
from itertools import count

TOKEN = re.compile(r"\{\+|\+\}|\[-|-\]|\w+|\s+|[^\w\s]")
MARKERS = {"{+", "+}", "[-", "-]"}
_ids = count()


def reset_ids() -> None:
    """Start fold ids over for a new page, so a page's HTML doesn't depend on what was rendered before it."""
    global _ids
    _ids = count()


def _tokens(s: str) -> list[str]:
    return TOKEN.findall(s)


def _tok_html(tok: str) -> str:
    # The bill's own markup for changes to current law, shown dimmed like source.
    return f"<span class=mk>{escape(tok)}</span>" if tok in MARKERS else escape(tok)


def _span(cls: str, toks: list[str]) -> str:
    inner = "".join(_tok_html(t) for t in toks)
    return f"<span class={cls}>{inner}</span>" if inner.strip() else inner


def word_diff(old: str, new: str) -> tuple[str, str]:
    """HTML for an old/new paragraph pair with the changed words highlighted."""
    a, b = _tokens(old), _tokens(new)
    sm = SequenceMatcher(None, a, b, autojunk=False)
    left, right = [], []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            left.append("".join(_tok_html(t) for t in a[i1:i2]))
            right.append("".join(_tok_html(t) for t in b[j1:j2]))
        else:
            if i2 > i1:
                left.append(_span("wdel", a[i1:i2]))
            if j2 > j1:
                right.append(_span("wadd", b[j1:j2]))
    return "".join(left), "".join(right)


def _similar(x: str, y: str) -> float:
    sm = SequenceMatcher(None, x.split(), y.split(), autojunk=False)
    return sm.ratio() if sm.quick_ratio() > 0.4 else 0.0


def _pair(old: list[str], new: list[str]):
    """Inside a changed block, line up paragraphs that are edits of each other."""
    j = 0
    for i, o in enumerate(old):
        best, best_k = 0.0, None
        for k in range(j, min(len(new), j + 6)):
            r = _similar(o, new[k])
            if r > best:
                best, best_k = r, k
        if best_k is not None and best >= 0.45:
            for k in range(j, best_k):
                yield None, k
            yield i, best_k
            j = best_k + 1
        else:
            yield i, None
    for k in range(j, len(new)):
        yield None, k


def diff_rows(old: list[str], new: list[str], context: int = 2) -> tuple[list[tuple], int, int]:
    """Rows of (kind, old_no, new_no, html). kind: ctx / del / add / skip."""
    rows: list[tuple] = []
    added = removed = 0
    sm = SequenceMatcher(None, old, new, autojunk=False)
    ops = sm.get_opcodes()
    for n, (op, i1, i2, j1, j2) in enumerate(ops):
        if op == "equal":
            lines = list(range(i2 - i1))
            keep_head = context if n > 0 else 0
            keep_tail = context if n < len(ops) - 1 else 0
            if len(lines) <= keep_head + keep_tail + 1:
                shown, hidden = lines, []
            else:
                shown = lines[:keep_head] + lines[len(lines) - keep_tail :]
                hidden = lines[keep_head : len(lines) - keep_tail]
            hidden_set = set(hidden)
            for k in lines:
                if k in hidden_set:
                    if k == hidden[0]:
                        rows.append(("skip", len(hidden), None, [
                            (i1 + h + 1, j1 + h + 1, "".join(_tok_html(t) for t in _tokens(old[i1 + h])))
                            for h in hidden
                        ]))
                    continue
                rows.append(("ctx", i1 + k + 1, j1 + k + 1, "".join(_tok_html(t) for t in _tokens(old[i1 + k]))))
            continue
        for i, k in _pair(old[i1:i2], new[j1:j2]):
            if i is not None and k is not None:
                l, r = word_diff(old[i1 + i], new[j1 + k])
                rows.append(("del", i1 + i + 1, None, l))
                rows.append(("add", None, j1 + k + 1, r))
                added += 1
                removed += 1
            elif i is not None:
                rows.append(("del", i1 + i + 1, None, "".join(_tok_html(t) for t in _tokens(old[i1 + i]))))
                removed += 1
            else:
                rows.append(("add", None, j1 + k + 1, "".join(_tok_html(t) for t in _tokens(new[j1 + k]))))
                added += 1
    return rows, added, removed


def _blocks(added: int, removed: int) -> str:
    total = added + removed
    if not total:
        return ""
    g = round(5 * added / total)
    return "".join(f"<i class={'ba' if n < g else 'bd'}></i>" for n in range(5))


def render_diff(old_text: str, new_text: str, old_name: str, new_name: str, open_: bool = False) -> str:
    old = [p for p in old_text.splitlines() if p.strip()]
    new = [p for p in new_text.splitlines() if p.strip()]
    rows, added, removed = diff_rows(old, new)
    out = [
        f"<details class=diff{' open' if open_ else ''}><summary class=diffhead>"
        f"<span class=stat><span class=plus>+{added}</span> <span class=minus>−{removed}</span> {_blocks(added, removed)}</span>"
        f"<b>{escape(old_name)}</b> → <b>{escape(new_name)}</b>"
        f"<span class='small bb-muted'> · paragraphs changed</span></summary><table class=difft>"
    ]
    if not rows or all(r[0] in ("ctx", "skip") for r in rows):
        out.append("<tr><td class=ctxnote colspan=4>No text changes.</td></tr>")
    for kind, a, b, body in rows:
        if kind == "skip":
            gid = f"d{next(_ids)}"
            out.append(
                f"<tr class=skip><td colspan=4><button type=button data-expand={gid}>"
                f"⋯ {a} unchanged paragraph{'s' if a != 1 else ''}</button></td></tr>"
            )
            for oa, ob, text in body:
                out.append(f"<tr class='ctx hid {gid}'><td class=ln>{oa}</td><td class=ln>{ob}</td><td class=sg></td><td class=tx>{text}</td></tr>")
            continue
        sign = {"del": "−", "add": "+", "ctx": ""}[kind]
        out.append(
            f"<tr class={kind}><td class=ln>{a or ''}</td><td class=ln>{b or ''}</td>"
            f"<td class=sg>{sign}</td><td class=tx>{body}</td></tr>"
        )
    out.append("</table></details>")
    return "".join(out)


def render_law_text(text: str) -> str:
    """Bill text with its own changes to current law shown as insertions and strikes."""
    out = []
    for para in text.splitlines():
        if not para.strip():
            continue
        h = escape(para)
        h = re.sub(r"\{\+(.*?)\+\}", r"<ins>\1</ins>", h)
        h = re.sub(r"\[-(.*?)-\]", r"<del>\1</del>", h)
        out.append(f"<p>{h}</p>")
    return "<div class=lawtext>" + "".join(out) + "</div>"


# Added is Bluebonnet's success color, removed its danger color: the -soft token for the line, a stronger mix for the
# changed words and line numbers. The + and − signs say the same thing without color.
DIFF_CSS = """
:root{--add:var(--success-soft);--add-strong:color-mix(in oklab,var(--success) 32%,var(--success-soft));
--del:var(--danger-soft);--del-strong:color-mix(in oklab,var(--danger) 32%,var(--danger-soft))}
details.diff{border:var(--rule-hair);border-radius:var(--radius-md);margin:var(--space-3) 0;background:var(--surface-raised);overflow:hidden}
summary.diffhead{padding:var(--space-2) var(--space-3);background:var(--surface-sunken);font:var(--text-data)}
details.diff[open] summary.diffhead{border-bottom:var(--rule-hair)}
.stat{float:right;margin-left:var(--space-3);font:var(--text-caption);font-weight:600}.plus{color:var(--success)}.minus{color:var(--danger)}
.stat i{display:inline-block;width:8px;height:8px;margin-left:1px;border-radius:1px}.stat .ba{background:var(--success)}.stat .bd{background:var(--danger)}
table.difft{width:100%;font:13px/20px var(--font-mono);table-layout:fixed}
.difft td{padding:1px var(--space-2);vertical-align:top}
.difft td.ln{width:46px;text-align:right;color:var(--ink-muted);background:var(--surface-sunken);user-select:none;font-size:12px}
.difft td.sg{width:26px;text-align:center;user-select:none;font-weight:600}
.difft td.tx{white-space:pre-wrap;overflow-wrap:anywhere}
.difft tr.add td{background:var(--add)}.difft tr.add td.sg{color:var(--success)}.difft tr.add td.ln,.difft .wadd{background:var(--add-strong)}
.difft tr.del td{background:var(--del)}.difft tr.del td.sg{color:var(--danger)}.difft tr.del td.ln,.difft .wdel{background:var(--del-strong)}
.difft :is(.add,.del) td.ln{color:var(--ink)}
.difft :is(.wadd,.wdel){border-radius:var(--radius-sm)}
.difft tr.skip td{background:var(--accent-soft);padding:0}
.difft tr.skip button{appearance:none;border:0;background:none;cursor:pointer;display:block;width:100%;text-align:left;padding:var(--space-1) var(--space-3);color:var(--ink-muted);font:var(--text-caption)}
.difft tr.skip button:hover{color:var(--brand)}.difft tr.skip button:focus-visible{outline-offset:-2px}
.difft tr.hid{display:none}.difft td.ctxnote{padding:var(--space-3);color:var(--ink-muted)}
@media (max-width:640px){.difft td{padding-inline:var(--space-1)}.difft td.ln{width:32px}.difft td.sg{width:18px}}
.lawtext{font:var(--text-small);background:var(--surface-raised);border:var(--rule-hair);border-radius:var(--radius-md);padding:var(--space-1) var(--space-4);max-height:620px;overflow:auto}
.lawtext p{margin:var(--space-2) 0;max-width:none}.mk{color:var(--ink-muted);font-family:var(--font-mono)}
ins{text-decoration:underline 2px var(--success);background:var(--add)}
del{color:var(--ink-muted);text-decoration-color:var(--danger);background:var(--del)}
"""

DIFF_JS = """
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-expand]'); if(!b) return;
  document.querySelectorAll('tr.'+b.dataset.expand).forEach(function(r){r.classList.remove('hid')});
  b.closest('tr').remove();
});
"""

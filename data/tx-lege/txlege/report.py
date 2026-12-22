"""Render the assembled bill record as a self-contained HTML report and a Markdown timeline."""

from __future__ import annotations

from collections import defaultdict
from html import escape

from .diff import DIFF_CSS, DIFF_JS, render_diff, render_law_text, reset_ids
from .theme import page_close, page_open, theme_switch

CHAMBER = {"H": "House", "S": "Senate", "E": "Executive"}
# Not blue or red: the House and Senate aren't parties.
CHAMBER_BADGE = {"H": "highlight", "S": "accent-2"}
CODE_LABEL = {"Y": "Yea", "N": "Nay", "PNV": "Present, not voting", "EXC": "Absent, excused", "ABS": "Absent"}
MINOR = ("statement(s) of vote", "reason for vote", "co-author authorized", "coauthor authorized",
         "additional sponsor", "cosponsor authorized", "placed on", "considered in calendars",
         "committee report distributed", "committee report sent", "comte report filed", "scheduled for",
         "committee report printed", "reported enrolled", "-reported", "received by the secretary")


def short_label(rc: dict) -> str:
    n = rc.get("amendment_number")
    r = {"2": "2nd", "3": "3rd"}.get(rc.get("reading") or "", "")
    match rc["kind"]:
        case "table":
            return f"Table Amd {n}" + (f" ({r})" if r else "")
        case "amendment":
            return f"Amd {n}" + (f" ({r})" if r else "")
        case "passage":
            return f"Pass {r} rdg" if r else "Passage"
        case "conference":
            return "Conf. report"
        case "concur":
            return "Concur"
        case "procedural":
            return f"Take up {r} rdg" if r else "Procedural"
    return "Vote"


def tally(rc: dict) -> str:
    s = f"{rc['yeas']}–{rc['nays']}"
    s += f", {rc['pnv']} PNV" if rc["pnv"] else ""
    return s + (" (voice, deemed)" if rc.get("deemed") else "")


def party_line(rc: dict) -> str:
    ps = rc.get("party_split", {})
    parts = []
    for p in ("R", "D", "I", "?"):
        if p in ps:
            parts.append(f"{p} {ps[p].get('Y', 0)}–{ps[p].get('N', 0)}")
    return " · ".join(parts)


def support_split(rc: dict, members: dict) -> dict[str, tuple[int, int]]:
    """For amendment votes: (for, against) the amendment by party, flipping tabling motions."""
    flip = rc["kind"] == "table"
    out: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    for mid, code in rc["members"].items():
        if code not in ("Y", "N"):
            continue
        supports = (code == "Y") != flip
        out[members[mid]["party"]][0 if supports else 1] += 1
    return {p: (v[0], v[1]) for p, v in out.items()}


# ---------------------------------------------------------------- markdown


def render_timeline_md(rec: dict) -> str:
    b = rec["bill"]
    rcs = {rc["id"]: rc for rc in rec["rollcalls"]}
    amds = {a["key"]: a for a in rec["amendments"]}
    lines = [
        f"# {b['session_label']} {b['label']}",
        "",
        b["fields"].get("Caption Text", ""),
        "",
        f"- Author: {b['fields'].get('Author', '')}",
        f"- Sponsor: {b['fields'].get('Sponsor', '')}",
        f"- Last action: {b['fields'].get('Last Action', '')}",
        f"- Source: {b['history_url']}",
        "",
        "## Timeline",
        "",
    ]
    day = None
    for a in rec["actions"]:
        if a["date"] != day:
            day = a["date"]
            lines += ["", f"### {day}", ""]
        text = f"- **{a['chamber']}** {a['description']}"
        if a["comment"]:
            text += f" — {a['comment']}"
        if a.get("amendment") and a["amendment"] in amds:
            am = amds[a["amendment"]]
            text += f" _(amendment by {am['author']}: {am['action']})_"
        for rc_id in [a.get("rollcall"), *a.get("extra_rollcalls", [])]:
            if rc_id and rc_id in rcs:
                rc = rcs[rc_id]
                text += f"\n  - `{rc_id}` {short_label(rc)}: **{rc['result']}** {tally(rc)} ({party_line(rc)}). {rc['yea_means']}"
        lines.append(text)

    lines += ["", "## Amendments", "", "| Reading | No. | Author | Type | Outcome | Vote | For amd (R) | For amd (D) |",
              "|---|---|---|---|---|---|---|---|"]
    for am in rec["amendments"]:
        vote, r_split, d_split = "voice", "", ""
        for rc_id in am["rollcalls"]:
            rc = rcs[rc_id]
            vote = f"{short_label(rc)} {tally(rc)}"
            sp = support_split(rc, rec["members"])
            r_split = "{}–{}".format(*sp.get("R", (0, 0)))
            d_split = "{}–{}".format(*sp.get("D", (0, 0)))
        lines.append(f"| {am['reading']} | {am['number']} | {am['author']} | {am['type']} | {am['action']} | {vote} | {r_split} | {d_split} |")
    return "\n".join(lines) + "\n"


# ---------------------------------------------------------------- html

# Only what Bluebonnet lacks; colors, type and spacing come from its tokens.
CSS = """
html{scroll-padding-top:var(--space-16)}
p{max-width:75ch}ul{max-width:none}summary{font:var(--text-data)}
.bb-table-wrap + p{margin-top:var(--space-6)}
.bb-nav{position:sticky;top:0;z-index:30}
.bb-nav__brand{white-space:nowrap}
@media (max-width:640px){.bb-nav{flex-wrap:nowrap;padding-block:var(--space-1)}.bb-nav__brand{font:var(--text-ui);font-weight:600}
.bb-nav__links{flex-wrap:nowrap;overflow-x:auto;min-width:0;scrollbar-width:none}.bb-nav__link{white-space:nowrap}}
.small{font:var(--text-caption);font-family:var(--font-ui)}
.meta{display:grid;grid-template-columns:minmax(6rem,10rem) 1fr;gap:var(--space-1) var(--space-3);max-width:none;font:var(--text-data)}
.meta dt{color:var(--ink-muted)}.meta dd{margin:0;overflow-wrap:anywhere}
@media (max-width:640px){.meta{grid-template-columns:7rem 1fr}.bb-head__dek{clear:right}}
.bb-stats{--text-figure:600 28px/32px var(--font-ui)}
.bb-table td{vertical-align:top}
.bb-table-wrap .bb-table{min-width:var(--min,0)}
.pass{color:var(--success);font-weight:600}.fail{color:var(--danger);font-weight:600}

/* party: a filled badge for the letter, colored text for a member's name */
.p-R{--party:var(--party-rep)}.p-D{--party:var(--party-dem)}
.party{--bb-swatch:var(--party,var(--ink-muted));background:var(--bb-swatch);min-width:18px;justify-content:center;font-weight:700}
.bb-table .party{margin-left:0}.split{white-space:nowrap}
.names .p-R,.names .p-D{color:var(--party)}

.timeline td{font:var(--text-data)}.timeline td:first-child{width:1%}.timeline td:last-child{white-space:nowrap}
.timeline tr.is-muted td{font:var(--text-caption)}
.vote{display:inline-block;margin-top:var(--space-1);font:var(--text-control)}
.rollcall p{margin-bottom:var(--space-2);max-width:none;font:var(--text-small)}.rollcall p.names,.rollcall ul{font:var(--text-control);font-weight:400}
.names b{display:inline-block;min-width:150px}

/* vote matrix: every cell keeps its letter; the tint says with/against, and "against" also gets a rule */
.matrix{width:auto;--with:color-mix(in oklab,var(--success) 14%,var(--success-soft));--against:color-mix(in oklab,var(--danger) 14%,var(--danger-soft))}
.bb-table-wrap--scroll{--bb-table-max-h:82vh;width:fit-content;max-width:100%}[data-matrix] + p{margin-top:var(--space-2)}
.bb-table.matrix :is(th,td){padding:2px var(--space-1);white-space:nowrap}
.bb-table.matrix :is(th,td):first-child{padding-right:var(--space-3)}
.bb-table.matrix td.v{text-align:center;min-width:28px;font-weight:600}
.matrix th.rc{height:150px}
.matrix th.rc a{writing-mode:vertical-rl;transform:rotate(180deg);font:var(--text-caption);letter-spacing:0;text-transform:none;text-decoration:none;color:var(--ink)}
.matrix th.rc a:is(:hover,:focus-visible){color:var(--brand);text-decoration:underline}
[data-color=sponsor] .matrix td.v.s-with,[data-color=party] .matrix td.v.p-with,[data-color=vote] .matrix td.v-Y{background:var(--with)}
[data-color=sponsor] .matrix td.v.s-against,[data-color=party] .matrix td.v.p-against,[data-color=vote] .matrix td.v-N{background:var(--against);box-shadow:inset 0 -2px color-mix(in oklab,var(--danger) 55%,var(--against))}
.matrix td:is(.v-PNV,.v-EXC,.v-ABS,.v-){color:var(--ink-muted);font-weight:400}

.journal p{margin:var(--space-1) 0;font:var(--text-small)}
"""

JS = """
document.querySelectorAll('[data-matrix]').forEach(function(box){
  box.querySelectorAll('[data-mode]').forEach(function(b){
    b.addEventListener('click',function(){
      box.dataset.color=b.dataset.mode;
      box.querySelectorAll('[data-mode]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});
    });
  });
});
"""


def _e(s) -> str:
    return escape(str(s) if s is not None else "")


def _party(m: dict) -> str:
    return _party_badge(m["party"])


def _party_badge(p: str) -> str:
    return f'<span class="bb-badge bb-badge--sm bb-on-swatch party p-{_e(p)}">{_e(p)}</span>'


def _member_link(m: dict) -> str:
    title = f"{m['name']} ({m['party']}-{m['district']})" if m["district"] else m["name"]
    return f'<span title="{_e(title)}">{_e(m["short"])}</span>'


def _result(rc: dict) -> str:
    return f"<span class='bb-badge bb-badge--{'success' if rc['result'] == 'passed' else 'danger'}'>{_e(rc['result'])}</span>"


def render_html(rec: dict, bluebonnet: str | None = None) -> str:
    """The report page. `bluebonnet` is a URL to link the design system from; by default its CSS is copied in."""
    reset_ids()
    b = rec["bill"]
    f = b["fields"]
    members = rec["members"]
    rcs = {rc["id"]: rc for rc in rec["rollcalls"]}
    amds = {a["key"]: a for a in rec["amendments"]}
    title = f"{b['session_label']} {b['label']}"
    out: list[str] = []
    w = out.append

    w(page_open(f"{title} history", CSS + DIFF_CSS, bluebonnet))
    w("<nav class=bb-nav aria-label=Sections><b class=bb-nav__brand>" + _e(title) + "</b><ul class=bb-nav__links>"
      + "".join(f"<li><a class=bb-nav__link href=#{i}>{label}</a></li>" for i, label in (
          ("timeline", "Timeline"), ("amendments", "Amendments"), ("votes", "Record votes"), ("matrix", "Vote matrix"),
          ("members", "Members"), ("text", "Bill text"), ("changes", "Changes"), ("journal", "Journal")))
      + "</ul></nav><main class=bb-container>")

    # ---- header
    w(f"<header class='bb-head bb-head--compact'>{theme_switch(bluebonnet)}<h1 class=bb-head__title>{_e(title)}</h1>"
      f"<p class=bb-head__dek>{_e(f.get('Caption Text', ''))}</p></header>")
    w("<dl class=meta>")
    for key in ("Author", "Coauthor", "Sponsor", "Cosponsor", "Last Action", "Companion", "Senate Committee",
                "Senate Committee Vote", "House Committee", "House Committee Vote", "Subjects"):
        if f.get(key):
            val = f[key] if len(f[key]) < 400 else f[key][:400] + " …"
            w(f"<dt>{_e(key)}</dt><dd>{_e(val)}</dd>")
    w(f"<dt>Source</dt><dd><a href='{_e(b['history_url'])}'>Texas Legislature Online</a> · House &amp; Senate journals</dd></dl>")

    by_action = defaultdict(int)
    for a in rec["amendments"]:
        by_action[a["action"]] += 1
    finals = [rc for rc in rec["rollcalls"] if rc["kind"] in ("passage", "conference")]
    def stat(value, note: str) -> None:
        w(f"<div class=bb-stat><p class=bb-stat__value>{value}</p><p class=bb-stat__note>{_e(note)}</p></div>")

    w("<div class=bb-stats>")
    stat(len(rec["actions"]), "actions")
    stat(len(rec["amendments"]), "floor amendments: "
         + ", ".join(f"{v} {k.lower()}" for k, v in sorted(by_action.items(), key=lambda kv: -kv[1])))
    stat(len(rec["rollcalls"]), "record votes")
    for rc in finals[-2:]:
        stat(tally(rc), f"{CHAMBER[rc['chamber']]} {short_label(rc)} · {party_line(rc)}")
    w("</div>")
    if rec.get("missing_journals"):
        w(f"<p class=bb-notice>{len(rec['missing_journals'])} journal(s) had no HTML version, so votes recorded only there are missing.</p>")

    # ---- timeline
    w("<h2 id=timeline>Timeline</h2><p class=bb-panel__dek>Every action from the bill history, oldest first. "
      "Record votes and amendments link to their details below.</p><div class=bb-table-wrap><table class='bb-table timeline'>")
    day = None
    for a in rec["actions"]:
        if a["date"] != day:
            day = a["date"]
            w(f"<tr class=bb-group><th scope=rowgroup colspan=3>{_e(day)}</th></tr>")
        minor = any(k in a["description"].lower() for k in MINOR)
        desc = _e(a["description"])
        if a["url"]:
            desc = f"<a href='{_e(a['url'])}' title='Journal page {_e(a['journal_page'])}'>{desc}</a>"
        extra = ""
        if a["comment"]:
            extra += f" <span class=bb-muted>— {_e(a['comment'])}</span>"
        if a.get("amendment") and a["amendment"] in amds:
            am = amds[a["amendment"]]
            extra += f" · <a href='#amd-{_e(am['key'])}'>{_e(am['label'])} by {_e(am['author'])}</a>"
        for rc_id in [a.get("rollcall"), *a.get("extra_rollcalls", [])]:
            if rc_id and rc_id in rcs:
                rc = rcs[rc_id]
                extra += (f"<br><a class=vote href='#rc-{_e(rc_id)}'>{_result(rc)} "
                          f"{_e(short_label(rc))} {_e(tally(rc))} · {_e(party_line(rc))}</a>")
        w(f"<tr{' class=is-muted' if minor else ''}><td><span class='bb-badge bb-badge--{CHAMBER_BADGE.get(a['chamber'], 'neutral')}'>{_e(a['chamber'])}</span></td>"
          f"<td>{desc}{extra}</td><td class='small bb-muted'>{_e(a['time'])}</td></tr>")
    w("</table></div>")

    # ---- amendments
    w("<h2 id=amendments>Amendments</h2><p class=bb-panel__dek>Support counts are for the amendment itself: "
      "on a motion to table, a Nay is a vote to keep the amendment alive.</p>")
    if not rec["amendments"]:
        w("<p>No floor amendments recorded.</p>")
    for reading in dict.fromkeys(a["reading"] for a in rec["amendments"]):
        group = [a for a in rec["amendments"] if a["reading"] == reading]
        ch, rd = (reading.split() + [""])[:2]
        w(f"<h3>{_e(CHAMBER.get(ch, ch))} — {_e({'2': 'second', '3': 'third'}.get(rd, rd))} reading</h3>")
        w("<div class=bb-table-wrap><table class=bb-table style='--min:52rem'><thead><tr><th>No.</th><th>Author</th><th>Outcome</th><th>Vote</th>"
          "<th>For / against the amendment</th><th>Crossed party lines</th></tr></thead><tbody>")
        for am in group:
            rc = rcs.get(am["rollcalls"][-1]) if am["rollcalls"] else None
            applied = not rc and am.get("applied_rollcall") in rcs
            if applied:
                rc = rcs[am["applied_rollcall"]]
            vote = f"<a href='#rc-{_e(rc['id'])}'>{_e(short_label(rc))} {_e(tally(rc))}</a>" if rc else "<span class=bb-muted>voice / no record vote</span>"
            if applied:
                vote = (f"<a href='#rc-{_e(rc['id'])}'>Record {rc['record']} applied</a>"
                        f"<span class=bb-subline>by rule suspension; same votes as {_e(short_label(rc))}</span>")
            split, cross = "", ""
            if rc:
                sp = support_split(rc, members)
                split = " · ".join(f"{_party_badge(p)} {a}–{b_}" for p, (a, b_) in sorted(sp.items()))
                cross = _crossovers(rc, members, rec)
            typ = "" if am["type"] == "Amendment" else f"<span class=bb-subline>{_e(am['type'])}</span>"
            body = ""
            if am["text"]:
                body = f"<details><summary class=small>text</summary>{render_law_text(am['text'])}</details>"
            w(f"<tr id='amd-{_e(am['key'])}'><td>{am['number']}</td><td>{_e(am['author'])}{typ}{body}</td>"
              f"<td>{_e(am['action'])}</td><td>{vote}</td><td class=split>{split}</td><td class=small>{cross}</td></tr>")
        w("</tbody></table></div>")

    # ---- record votes
    w("<h2 id=votes>Record votes</h2>")
    for rc in rec["rollcalls"]:
        cls = "pass" if rc["result"] == "passed" else "fail"
        w(f"<div class='bb-panel bb-panel--compact rollcall' id='rc-{_e(rc['id'])}'><h3>{_e(rc['id'])} · {_e(CHAMBER[rc['chamber']])} · {_e(rc['date'])} · "
          f"{_e(short_label(rc))} — <span class={cls}>{_e(rc['result'])}</span> {_e(tally(rc))}</h3>")
        if rc["amendment_key"] in amds:
            am = amds[rc["amendment_key"]]
            w(f"<p>On <a href='#amd-{_e(am['key'])}'>{_e(am['label'])}</a> by {_e(am['author'])} ({_e(am['action'].lower())}).</p>")
        if rc.get("applied_to"):
            w(f"<p>By rule suspension this record vote was also applied to {len(rc['applied_to'])} other amendments: "
              + ", ".join(f"<a href='#amd-{_e(k)}'>{_e(amds[k]['label'] if k in amds else k)}</a>" for k in rc["applied_to"]) + ".</p>")
        if rc["motion"]:
            w(f"<p class=bb-muted>{_e(rc['motion'])}</p>")
        w(f"<p>{_e(rc['text'])}<br><b>{_e(rc['yea_means'])}</b> · {_e(party_line(rc))}"
          f" · <a href='{_e(rc['journal_url'])}'>journal</a></p>")
        if rc.get("deemed"):
            w("<p class=bb-muted>Voice vote. Under Senate practice every member present is deemed to have voted "
              "the stated way except those the journal lists; the names below follow that rule.</p>")
        elif rc["inferred"]:
            w("<p class=bb-muted>The journal listed only the dissenters; Yeas were filled in from the day's roll call.</p>")
        by_code = defaultdict(list)
        for mid, code in rc["members"].items():
            by_code[code].append(members[mid])
        for code in ("Y", "N", "PNV", "EXC", "ABS"):
            ms = sorted(by_code.get(code, []), key=lambda m: (m["party"], m["short"]))
            if ms:
                names = ", ".join(f"<span class=p-{_e(m['party'])}>{_member_link(m)}</span>" for m in ms)
                w(f"<p class=names><b>{_e(CODE_LABEL[code])} ({len(ms)})</b> {names}</p>")
        if rc["statements"]:
            w("<p><b>Statements of vote:</b></p><ul>")
            for s in rc["statements"]:
                w(f"<li>{_e(s['member'])}: {_e(s['text'])}</li>")
            w("</ul>")
        w("</div>")

    # ---- matrix + members
    w("<h2 id=matrix>Vote matrix</h2><p class=bb-panel__dek>One row per member, one column per record vote "
      "(click a column header for the vote). Color by the member's own vote, by whether they voted with the bill's "
      "sponsor in that chamber, or by whether they voted with their party's majority.</p>")
    for chamber, data in rec["analysis"]["chambers"].items():
        _matrix(w, rec, chamber, data)

    w("<h2 id=members>Members: who stuck with whom</h2>")
    for chamber, data in rec["analysis"]["chambers"].items():
        _member_section(w, rec, chamber, data)

    # ---- text
    w("<h2 id=text>Bill text</h2><p class=bb-panel__dek>In the full text, <ins>underlined</ins> is language the bill adds "
      "to current law and <del>struck</del> is language it removes (in the .txt copies: {+added+}, [-struck-]).</p><div class=bb-table-wrap><table class=bb-table><thead><tr><th>Version</th><th>Official</th><th>Local copy</th>"
      "<th>Other documents</th></tr></thead><tbody>")
    for t in rec["texts"]:
        links = []
        if t["html_url"]:
            links.append(f"<a href='{_e(t['html_url'])}'>HTML</a>")
        if t["pdf_url"]:
            links.append(f"<a href='{_e(t['pdf_url'])}'>PDF</a>")
        local = []
        if t.get("file"):
            local.append(f"<a href='{_e(t['file'])}'>text</a>")
        if t.get("diff_file"):
            local.append(f"<a href='{_e(t['diff_file'])}'>diff vs previous</a>")
        docs = " · ".join(f"<a href='{_e(u)}'>{_e(k)}</a>" for k, u in t["docs"].items())
        w(f"<tr><td>{_e(t['version'])}</td><td>{' · '.join(links)}</td><td>{' · '.join(local)}</td><td class=small>{docs}</td></tr>")
    w("</tbody></table></div>")
    with_text = [t for t in rec["texts"] if t["text"]]
    no_text = [t["version"] for t in rec["texts"] if not t["text"]]
    if len(with_text) > 1:
        w("<h3 id=changes>How the text changed</h3><p class=bb-panel__dek>Each version compared with the one before it, "
          "paragraph by paragraph, like a code review. Changed words are highlighted; unchanged stretches are folded "
          "(click to expand). <span class=mk>{+ +}</span> and <span class=mk>[- -]</span> are the bill's own marks for "
          "language it adds to or strikes from current law.</p>")
        if no_text:
            w(f"<p class=bb-notice>No HTML text for: {_e(', '.join(no_text))} (scanned PDF only), so it's skipped below.</p>")
        first, last = with_text[0], with_text[-1]
        if len(with_text) > 2:
            w(render_diff(first["text"], last["text"], f"{first['version']} (as filed)", f"{last['version']} (final)", open_=True))
        for i, (a, b_) in enumerate(zip(with_text, with_text[1:])):
            w(render_diff(a["text"], b_["text"], a["version"], b_["version"], open_=len(with_text) == 2))
    for t in (with_text[:1] + with_text[-1:]) if len(with_text) > 1 else with_text:
        label = " (as filed)" if t is with_text[0] else " (final)"
        w(f"<details><summary>{_e(t['version'])}{label} — full text</summary>{render_law_text(t['text'])}</details>")

    # ---- journal
    w("<h2 id=journal>Journal excerpts</h2><p class=bb-panel__dek>The floor proceedings on this bill as printed in each "
      "chamber's journal, including debate motions and voice votes that have no record vote.</p>")
    for s in rec["sections"]:
        paras = s["paragraphs"]
        w(f"<details class=journal><summary>{_e(s['date'])} · {_e(CHAMBER[s['chamber']])} · {_e(s['header'])} "
          f"<span class=bb-muted>({len(paras)} paragraphs)</span></summary>")
        for p in paras[:600]:
            w(f"<p>{_e(p[:1500])}{'…' if len(p) > 1500 else ''}</p>")
        if len(paras) > 600:
            w(f"<p class=bb-muted>… {len(paras) - 600} more paragraphs in the <a href='{_e(s['journal_url'])}'>journal</a>.</p>")
        w(f"<p class=small><a href='{_e(s['journal_url'])}'>Full journal</a></p></details>")

    w("</main>" + page_close(JS + DIFF_JS, bluebonnet))
    return "\n".join(out)


def _crossovers(rc: dict, members: dict, rec: dict) -> str:
    pos = rec["analysis"]["chambers"][rc["chamber"]]["party_position"][rc["id"]]
    names = defaultdict(list)
    for mid, code in rc["members"].items():
        m = members[mid]
        p = pos.get(m["party"])
        if code in ("Y", "N") and p and code != p and m["party"] in ("R", "D"):
            names[m["party"]].append(m)
    parts = []
    for p, ms in sorted(names.items()):
        listed = ", ".join(_member_link(m) for m in sorted(ms, key=lambda m: m["short"]))
        parts.append(f"{_party_badge(p)} ({len(ms)}): {listed}")
    return "<br>".join(parts)


def _sorted_members(rec: dict, data: dict) -> list[dict]:
    members = rec["members"]
    order = {"R": 0, "D": 1}
    return sorted(
        data["members"],
        key=lambda s: (order.get(members[s["id"]]["party"], 2), -(s["sponsor_pct"] or -1), members[s["id"]]["short"]),
    )


def _matrix(w, rec: dict, chamber: str, data: dict) -> None:
    members = rec["members"]
    rcs = {rc["id"]: rc for rc in rec["rollcalls"]}
    sponsor = members.get(data["sponsor"]) if data["sponsor"] else None
    w(f"<h3>{_e(CHAMBER[chamber])}</h3>")
    if sponsor:
        w(f"<p class=bb-panel__dek>Sponsor here: {_e(sponsor['name'])}.</p>")
    w("<div data-matrix data-color=sponsor><div class='bb-tablebar bb-control__group'><span>Color by: </span>"
      "<div class=bb-seg role=group aria-label='Color by'><button type=button data-mode=sponsor aria-pressed=true>with sponsor</button>"
      "<button type=button data-mode=party aria-pressed=false>with party</button>"
      "<button type=button data-mode=vote aria-pressed=false>vote</button></div></div>"
      "<div class='bb-table-wrap bb-table-wrap--scroll' tabindex=0 role=region aria-label='" + _e(CHAMBER[chamber]) + " vote matrix'>"
      "<table class='bb-table bb-table--compact bb-table--sticky matrix'><thead><tr>"
      "<th>Member</th><th>Pty</th><th class=bb-num>Dist</th><th class=bb-num title='Share of Yea/Nay votes cast with the sponsor'>% spon</th>"
      "<th class=bb-num title='Share of Yea/Nay votes cast with own party majority'>% pty</th>")
    for rc_id in data["rollcalls"]:
        rc = rcs[rc_id]
        w(f"<th class=rc title='{_e(rc['yea_means'])}: {_e(tally(rc))}'><a href='#rc-{_e(rc_id)}'>"
          f"{_e(rc['date'][5:])} {_e(short_label(rc))}</a></th>")
    w("</tr></thead><tbody>")
    for s in _sorted_members(rec, data):
        m = members[s["id"]]
        w(f"<tr><td>{_member_link(m)}</td><td>{_party(m)}</td><td class=bb-num>{_e(m['district'])}</td>"
          f"<td class=bb-num>{_e(s['sponsor_pct'] if s['sponsor_pct'] is not None else '')}</td>"
          f"<td class=bb-num>{_e(s['party_pct'] if s['party_pct'] is not None else '')}</td>")
        for rc_id in data["rollcalls"]:
            rc = rcs[rc_id]
            code = rc["members"].get(s["id"], "")
            classes = [f"v v-{code}"]
            sp = rc["members"].get(data["sponsor"]) if data["sponsor"] else None
            if code in ("Y", "N") and sp in ("Y", "N") and s["id"] != data["sponsor"]:
                classes.append("s-with" if sp == code else "s-against")
            pp = rec["analysis"]["chambers"][chamber]["party_position"][rc_id].get(m["party"])
            if code in ("Y", "N") and pp:
                classes.append("p-with" if pp == code else "p-against")
            shown = {"Y": "Y", "N": "N", "PNV": "p", "EXC": "e", "ABS": "a"}.get(code, "·")
            tip = f"{m['short']}: {CODE_LABEL.get(code, 'not listed')} — {short_label(rc)}"
            said = next((st for st in rc["statements"] if st.get("member_id") == s["id"]), None)
            if said:
                shown += "*"
                tip += f". Statement of vote: {said['text']}"
            w(f"<td class='{' '.join(classes)}' title='{_e(tip)}'>{shown}</td>")
        w("</tr>")
    w("</tbody></table></div></div><p class='small bb-muted'>Y yea · N nay · p present, not voting · e excused · a absent · · not listed · "
      "* member filed a statement of vote (e.g. \"I intended to vote no\"); hover for the text. The journal tally is the official vote.</p>")


def _member_section(w, rec: dict, chamber: str, data: dict) -> None:
    members = rec["members"]
    rcs = {rc["id"]: rc for rc in rec["rollcalls"]}
    w(f"<h3>{_e(CHAMBER[chamber])}</h3>")
    rows = [s for s in data["members"] if s["against_party"]]
    rows.sort(key=lambda s: (-s["against_party"], members[s["id"]]["short"]))
    if rows:
        w("<p class=bb-panel__dek><b>Broke with their party's majority</b> (Yea/Nay votes only):</p><div class=bb-table-wrap>"
          "<table class=bb-table><thead><tr><th>Member</th><th>Pty</th><th>Times</th><th>On</th></tr></thead><tbody>")
        for s in rows:
            m = members[s["id"]]
            on = ", ".join(f"<a href='#rc-{_e(i)}'>{_e(short_label(rcs[i]))}</a>" for i in s["defections"])
            w(f"<tr><td>{_member_link(m)}</td><td>{_party(m)}</td><td>{s['against_party']} of {s['with_party'] + s['against_party']}</td><td class=small>{on}</td></tr>")
        w("</tbody></table></div>")
    else:
        w("<p class=bb-panel__dek>Every member voted with their party's majority on every record vote.</p>")

    # Distribution of agreement with the sponsor.
    buckets = defaultdict(lambda: defaultdict(list))
    for s in data["members"]:
        if s["sponsor_pct"] is None:
            continue
        pct = s["sponsor_pct"]
        b = "100%" if pct == 100 else "0%" if pct == 0 else "75–99%" if pct >= 75 else "25–74%" if pct >= 25 else "1–24%"
        buckets[b][members[s["id"]]["party"]].append(members[s["id"]])
    if buckets:
        w("<p class=bb-panel__dek><b>How often each member voted with the sponsor</b>:</p><div class=bb-table-wrap>"
          "<table class=bb-table><thead><tr><th>With sponsor</th><th>Members</th></tr></thead><tbody>")
        for b in ("100%", "75–99%", "25–74%", "1–24%", "0%"):
            if b not in buckets:
                continue
            cells = []
            for p, ms in sorted(buckets[b].items()):
                cells.append(f"{_party_badge(p)} ({len(ms)}): " + ", ".join(_member_link(m) for m in sorted(ms, key=lambda m: m["short"])))
            w(f"<tr><td>{b}</td><td class=small>{'<br>'.join(cells)}</td></tr>")
        w("</tbody></table></div>")

    if data["blocs"]:
        w("<p class=bb-panel__dek><b>Identical voting records</b> (same vote, or same absence, on every record vote):</p><ul class=small>")
        for bloc in data["blocs"][:8]:
            ms = [members[i] for i in bloc["members"]]
            parties = defaultdict(int)
            for m in ms:
                parties[m["party"]] += 1
            mix = ", ".join(f"{v} {k}" for k, v in sorted(parties.items()))
            w(f"<li>{len(ms)} members ({mix}): " + ", ".join(_member_link(m) for m in sorted(ms, key=lambda m: m['short'])) + "</li>")
        w("</ul>")

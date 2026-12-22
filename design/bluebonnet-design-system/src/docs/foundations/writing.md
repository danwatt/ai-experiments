---
title: Writing
summary: How the words on a page should read: headings, numbers, chart titles, caveats, errors and buttons.
keywords: voice, tone, content, copy, sentence case, numbers, units, minus sign, headlines, error messages, do and don't
related: helpers/format-numbers, patterns/write-a-report, components/caveat, components/alert
---

```css hidden
.dd { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: var(--space-4) var(--space-6); margin: var(--space-4) 0 var(--space-8); }
.dd figure { display: flex; flex-direction: column; margin: 0; border-top: 3px solid var(--success); }
.dd figure:nth-child(even) { border-top-color: var(--danger); }
.dd figure > .bb-stat { border-top: 0; padding: var(--space-3) 0 var(--space-4); }
.dd figure > div { flex: 1; display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-4) 0; }
.dd figcaption { font: var(--text-small); color: var(--ink-muted); }
.dd figcaption .bb-badge { margin-right: var(--space-2); }
.dd p { margin: 0; }
.dd .h { font: var(--text-h3); }
```

Write the way a knowledgeable neighbor would explain it: plain words, short sentences, "you" for the reader. Say "we" only when a person on the team is speaking.

## Lead with the finding

A headline or chart title says what the data shows. The line under it carries the measure and the units.

<div class="dd">
<figure><div><p class="h">Peak bloom came 10 days early</p><p class="bb-muted">Date of peak bloom, Llano County</p></div><figcaption><span class="bb-badge bb-badge--success">Do</span>State the finding, then what was measured.</figcaption></figure>
<figure><div><p class="h">Peak bloom timing analysis</p></div><figcaption><span class="bb-badge bb-badge--danger">Don't</span>Name the topic and leave the reader to find the point.</figcaption></figure>
</div>

In text too: the fact first, then where it came from. "Peak bloom is about 10 days out. Eleven reports came in this week."

## Give every number something to compare it to

A number alone is a fact. With a comparison it is a finding.

<div class="dd">
<figure><div class="bb-stat"><p class="bb-stat__label">Peak bloom</p><p class="bb-stat__value">Mar 27</p><p class="bb-stat__compare">10 days before the <b>Apr 6</b> average</p></div><figcaption><span class="bb-badge bb-badge--success">Do</span>Say what it's next to: last year, the average, the state.</figcaption></figure>
<figure><div class="bb-stat"><p class="bb-stat__label">Peak bloom</p><p class="bb-stat__value">Mar 27</p></div><figcaption><span class="bb-badge bb-badge--danger">Don't</span>Leave the reader to guess if that's early or late.</figcaption></figure>
</div>

## Numbers and units

[`fmt`](page:helpers/format-numbers) writes all of these.

| Write | Not | Why |
| --- | --- | --- |
| 38.2 mi | 38.2 miles approx. | Real units, short, after a space |
| Mar 30, 2026 | 3/30/26 | Reads the same everywhere |
| 7 | seven | Digits in data, always |
| −3.1% | -3.1% | A true minus sign lines up with the digits |
| +12 | 12 | A change always has its sign |
| +2.4 pp | +2.4% | A difference between two percentages is in points |

Put the unit in the table head once, not in every cell.

## Say what you don't know

- Put what the data can't show in a [caveat](page:components/caveat), next to the finding it limits.
- Mark [estimates and preliminary figures](page:patterns/estimates-and-gaps) where they appear, not only in the methods.
- Put corrections at the top, dated. Say what changed and whether a finding changed.

## Labels, buttons and errors

- Sentence case everywhere: headings, buttons, tabs, labels. "Save report", not "Save Report".
- A button says what it does: "Download CSV", not "Submit".
- An error says what happened and how to fix it. No apology.

<div class="dd">
<figure><div><p>The photo is larger than 20 MB. Choose a smaller file and try again.</p></div><figcaption><span class="bb-badge bb-badge--success">Do</span>What happened, then what to do.</figcaption></figure>
<figure><div><p>Oops! Something went wrong. We're so sorry about that.</p></div><figcaption><span class="bb-badge bb-badge--danger">Don't</span>Apologize without saying what to do.</figcaption></figure>
</div>

## What to leave out

- Emoji, as icons or in text.
- "Y'all", cowboy hats and lone stars. The Texas character comes from the colors and the subject.
- Marketing words. If a sentence would work on any product's page, cut it.

---
title: Caveat, update and correction
nav: Caveat and correction
summary: What the data can't show, and dated notes about what changed after you published.
keywords: limitation, disclaimer, warning, erratum, revision, changed, correction, update
classes: bb-caveat, bb-update
react: Caveat, Update
related: components/notice, components/sources, components/takeaway, patterns/estimates-and-gaps, patterns/write-a-report
---

```html thumb
<div class="bb-caveat" style="width:14rem;padding:8px 12px"><div class="bb-caveat__label">What this doesn't show</div><div style="font:var(--text-control)">People the count missed.</div></div>
```

```html demo open
<div class="bb-caveat">
  <p class="bb-caveat__label">What this doesn't show</p>
  <p>The census misses some people. The Census Bureau's own check found that the 2020 count was 1.92% too low in Texas, and the published counts are not adjusted for it.</p>
</div>
```
```jsx
<Caveat>
  <p>The census misses some people. The Census Bureau's own check found that the 2020 count was 1.92% too low in Texas, and the published counts are not adjusted for it.</p>
</Caveat>
```

## When to use

- **Caveat:** a limit of the data that could change how a reader takes a finding. Put it near the finding, or before the methods when it covers the whole report.
- **Update:** new data or new text in a piece people may have read already.
- **Correction:** something was wrong and is now fixed.

## When not to use

- For a note about what the filters hide. Use a [notice](page:components/notice).
- For how the numbers were made. Put that in the [methods](page:components/sources#methods).
- For one uncertain number. Mark it where it stands, with [`.bb-est`](page:components/notes-and-citations#estimates) or a [preliminary badge](page:components/badge#preliminary).
- For a failure on the page. Use an [alert](page:components/alert).

## Update and correction

They go between the header and the text, newest first. Start with the date. Say what changed, then whether any finding changed.

```html demo open
<p class="bb-update"><b>Updated Aug 25, 2021.</b> Added the counts for 2000. No finding changed.</p>
<p class="bb-update bb-update--correction"><b>Correction Aug 23, 2021.</b> An earlier version said Dallas County grew 14%. It grew 10%. The ranking in Table 1 is the same.</p>
```
```jsx
<Update date="Aug 25, 2021">Added the counts for 2000. No finding changed.</Update>
<Update correction date="Aug 23, 2021">An earlier version said Dallas County grew 14%. It grew 10%. The ranking in Table 1 is the same.</Update>
```

Made-up changes, to show the form.

- A correction gives the wrong figure and the right one, so a reader who used the old one can tell.
- Leave corrections up. Remove an update once the change is old news.
- React writes "Updated" or "Correction" and the date for you.

## Another heading

The label can say what kind of limit it is. Keep it a plain phrase.

```html demo
<div class="bb-caveat">
  <p class="bb-caveat__label">Read this before comparing years</p>
  <p>The 2020 census added random noise to small areas to protect privacy. For places under a few hundred people, a small change may be noise.</p>
</div>
```

## Writing it

- Say the limit plainly and say which way it pushes the numbers, if you know.
- Two or three sentences. A longer list belongs in the methods.
- Don't bury it. A limit that could reverse a finding goes beside the finding.

## Accessibility

- The dashed edge is a hint, not the message. The label says what the box is.
- An update is ordinary text at the top of the page, so it is read before the findings. It needs no role.

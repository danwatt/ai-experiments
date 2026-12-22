---
title: Share bar
summary: One bar split into its parts, for the makeup of a single whole such as the votes in a race.
keywords: stacked bar, 100% bar, part to whole, composition, vote share, proportion, election results, progress bar, pie chart
classes: bb-sharebar
related: components/stacked-bars, components/bars, components/diverging-bars, patterns/party-results
---

```html thumb
<div style="width:13rem"><div class="bb-sharebar"><span style="--v:.528;--bb-swatch:var(--party-dem)"></span><span style="--v:.016;--bb-swatch:var(--chart-context)"></span><span style="--v:.456;--bb-swatch:var(--party-rep)"></span></div><div class="bb-sharebar__labels"><span><b>52.8%</b> D</span><span>R <b>45.6%</b></span></div></div>
```

```html demo open
<div class="bb-sharebar" aria-hidden="true">
  <span style="--v: .5281; --bb-swatch: var(--party-dem)"></span>
  <span style="--v: .0154; --bb-swatch: var(--chart-context)"></span>
  <span style="--v: .4565; --bb-swatch: var(--party-rep)"></span>
</div>
<div class="bb-sharebar__labels">
  <span>Hinojosa (D) <b>52.8%</b></span>
  <span>Others <b>1.5%</b></span>
  <span>Abbott (R) <b>45.6%</b></span>
</div>
```

Texas governor, November 2026. The two parties sit at the ends, and everyone else is a sliver between them.

## When to use

- For two to about five parts of one whole: votes in a race, power by source, money by use.
- In a panel or a popup, where a chart would be too much.

## When not to use

- To compare the makeup of several things. Use [stacked bars](page:components/stacked-bars), which line up on one axis.
- For values that don't add up to a whole. Use [bars](page:components/bars).
- For who won by how much across many races. Use [diverging bars](page:components/diverging-bars).

## Any set of parts

Set each part's share in `--v` and its color in `--bb-swatch`. Shares are of the whole, from 0 to 1. With three or more parts, put a [dot](page:components/cell-marks#dots) before each name so the labels work as the key. The labels wrap when they need to. What the parts leave out, here 1.4% from other sources, shows as the empty end of the bar.

```html demo
<div class="bb-sharebar" aria-hidden="true">
  <span style="--v: .405; --bb-swatch: var(--chart-1)"></span>
  <span style="--v: .232; --bb-swatch: var(--chart-2)"></span>
  <span style="--v: .137; --bb-swatch: var(--chart-3)"></span>
  <span style="--v: .127; --bb-swatch: var(--chart-4)"></span>
  <span style="--v: .085; --bb-swatch: var(--chart-5)"></span>
</div>
<div class="bb-sharebar__labels">
  <span><i class="bb-dot bb-dot--square" style="--bb-swatch: var(--chart-1)"></i>Gas <b>40.5%</b></span>
  <span><i class="bb-dot bb-dot--square" style="--bb-swatch: var(--chart-2)"></i>Wind <b>23.2%</b></span>
  <span><i class="bb-dot bb-dot--square" style="--bb-swatch: var(--chart-3)"></i>Solar <b>13.7%</b></span>
  <span><i class="bb-dot bb-dot--square" style="--bb-swatch: var(--chart-4)"></i>Coal <b>12.7%</b></span>
  <span><i class="bb-dot bb-dot--square" style="--bb-swatch: var(--chart-5)"></i>Nuclear <b>8.5%</b></span>
</div>
```

## A second bar

`.bb-sharebar--thin` sits close under the first one, for the same parts in an earlier year or another place. Say in words which bar is which.

```html demo
<p class="bb-kv__title">Wind, solar and everything else, 2025</p>
<div class="bb-sharebar" aria-hidden="true">
  <span style="--v: .232; --bb-swatch: var(--chart-1)"></span>
  <span style="--v: .137; --bb-swatch: var(--chart-2)"></span>
</div>
<div class="bb-sharebar bb-sharebar--thin" aria-hidden="true">
  <span style="--v: .200; --bb-swatch: var(--chart-1)"></span>
  <span style="--v: .011; --bb-swatch: var(--chart-2)"></span>
</div>
<div class="bb-sharebar__labels">
  <span>Wind <b>23.2%</b>, solar <b>13.7%</b></span>
  <span>Thin bar, 2019: wind <b>20.0%</b>, solar <b>1.1%</b></span>
</div>
```

## Making it read well

- Put the two parts people compare at the two ends. Both ends are easy to judge; the middle isn't.
- Keep the same order and colors wherever the parts appear.
- Name what is left out in the labels or the text, so the empty end isn't a puzzle.
- For parties use `--party-dem` and `--party-rep`, which hold up in both themes.

## Accessibility

- The bar is a picture, so hide it with `aria-hidden="true"` and let the labels do the talking. Every share belongs in the labels.
- If there are no labels, give the bar `role="img"` and an `aria-label` with the numbers.

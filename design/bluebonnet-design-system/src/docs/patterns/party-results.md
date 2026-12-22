---
title: Party results
summary: Show votes, margins and winners by party, on bars, in tables and on maps, without leaning on color alone.
keywords: election, votes, Democrat, Republican, margin, lead, winner, turnout, race call, unopposed, uncontested, Libertarian, independent, red, blue, swing, canvass
related: components/diverging-bars, components/share-bar, components/badge, foundations/color, helpers/format-numbers, maps/choropleth, maps/points, patterns/estimates-and-gaps
---

People come to a results page with three questions: who is ahead, by how much, and is it over. Answer them in words and numbers first. The blue and the red only help the eye.

```html demo plain
<figure class="bb-chart bb-chart--unnumbered">
  <h2 class="bb-chart__title">Democrats led 8 of the 11 Texas House races in Tarrant County</h2>
  <p class="bb-chart__note">Lead as a share of all votes counted in the county, November 3, 2026. Final count. Pick a race for its votes.</p>
  <ol id="house"></ol>
  <div id="race" style="margin-top: var(--space-4)" aria-live="polite"></div>
  <p class="bb-chart__source">Source: <a href="https://www.tarrantcountytx.gov/en/elections/past-election-information/2026-archives/november-3--2026--joint-general-and-special-election-results.html">Tarrant County canvass</a>, November 17, 2026</p>
</figure>
```
```js run
import { bars, factsHTML, fmt } from "./dist/1.2/bluebonnet-report.js";

const races = [   // district, Republican, votes, Democrat, votes
  [90, null, 0, "Ramon Romero Jr.", 37556],
  [91, "David Lowe", 33047, "Yisak Worku", 29741],
  [92, "JP Woodruff", 15093, "Salman Bhojani", 30583],
  [93, "Alan Blaylock", 38215, "Ericka Lomick", 39059],
  [94, "Cheryl Bean", 33309, "Katie O'Brien Duzan", 36799],
  [95, null, 0, "Nicole Collier", 43569],
  [96, "Ellen Fleischmann", 35486, "Ebony M. Turner", 39599],
  [97, "John W. McQueeney", 39635, "Beth Llewellyn McLaughlin", 41097],
  [98, "Armin Mizani", 51885, "Cate Brennan", 34747],
  [99, "Charlie Geren", 35175, "Michelle Winder", 31313],
  [101, null, 0, "Junior Ezeonu", 46862],
].map(([district, rep, r, dem, d]) => ({
  name: `District ${district}`, rep, r, dem, d, all: r + d,
  margin: rep && dem ? (d - r) / (r + d) : null,            // null when only one party ran
})).sort((a, b) => (b.margin ?? -2) - (a.margin ?? -2));    // unopposed last

const side = {
  r: { letter: "R", fill: "var(--party-rep)", text: "var(--party-rep-text)" },
  d: { letter: "D", fill: "var(--party-dem)", text: "var(--party-dem-text)" },
};

function draw(pick) {
  bars(document.getElementById("house"), races, {
    label: "name", value: "margin", format: (v) => fmt.margin(v),
    diverging: true, colors: [side.r.fill, side.d.fill], ends: ["Republican ahead", "Even", "Democrat ahead"],
    na: "No Republican ran", ariaLabel: "Lead in each Texas House race", focus: pick?.name, onPick: (r) => draw(r === pick ? null : r),   // pick it again to clear
  });
  const detail = document.getElementById("race");
  if (!pick) { detail.innerHTML = ""; return; }
  const share = (n) => fmt.pct(n / pick.all, { digits: 1 });
  const lead = Math.abs(pick.d - pick.r), first = pick.d > pick.r ? "d" : "r";
  detail.innerHTML = pick.margin == null
    ? `<h3>${pick.name}</h3><p>${pick.dem} (D) had no Republican opponent and got ${fmt.num(pick.d)} votes.</p>`
    : `<h3>${pick.name}: <span style="color: ${side[first].text}">${fmt.margin(pick.margin)}</span></h3>
      <div class="bb-sharebar" aria-hidden="true">${["r", "d"].map((p) => `<span style="--v: ${pick[p] / pick.all}; --bb-swatch: ${side[p].fill}"></span>`).join("")}</div>
      ${factsHTML([
        { label: `${pick.rep} (R)`, value: fmt.num(pick.r), note: share(pick.r), swatch: side.r.fill },
        { label: `${pick.dem} (D)`, value: fmt.num(pick.d), note: share(pick.d), swatch: side.d.fill },
        { label: "Lead", value: `${fmt.num(lead)} votes` },
      ])}`;
}
draw(null);
```

The side, the letter and the words all say which party. In black and white the chart still works. A picked race keeps its party's color, and the rest turn gray.

## Color

| For | Use |
| --- | --- |
| Bars, dots and areas | `--party-dem`, `--party-rep` |
| Numbers and names in text | `--party-dem-text`, `--party-rep-text` |
| Text on a filled party color | `--on-party` |
| A letter in a table | [`bb-badge--dem`, `bb-badge--rep`](page:components/badge#party) |
| Everyone else together | `--chart-context` |

- Don't use `--chart-1` and `--chart-2`. They look the same as the party colors until someone changes the [palette](page:foundations/palettes).
- Keep blue and red for the parties on that page. A bar chart of turnout next to it should be gray, or a color that isn't either.
- The colors mean a party, not good and bad. Don't mix them with `--success` and `--danger`.

## Never color alone

Some readers can't tell these colors apart, and pages get printed in gray. Give each result two more signs:

- **A letter**: "D +1.1", never "+1.1" in blue. [`fmt.margin()`](page:helpers/format-numbers) writes it.
- **A side**: left and right of a center line, as in [diverging bars](page:components/diverging-bars).
- **A word** where there is room: "Democrat ahead".

## Order

Pick a side for each party and keep it in every bar, legend, table and tooltip on the page. `fmt.margin()` counts a Democratic lead as positive, so in `bars()` Republicans go left and Democrats right. To turn it around, see [party margins](page:components/diverging-bars#party-margins), and then turn the share bars and the columns too.

- **A list of candidates in one race**: most votes first.
- **Columns across many races**: always the same party order, whoever won.
- **A list of races**: ballot order to look one up, by margin to compare them. Put unopposed races last.

## Leading or won

| When | Write | Show |
| --- | --- | --- |
| Votes are still being counted | "leads", "is ahead" | How much is counted, and a [time stamp](page:components/report-header#data-stamp) |
| All counted, not canvassed | "leads in the unofficial count" | A [preliminary badge](page:components/badge#preliminary) |
| Canvassed or certified | "won" | The date of the canvass |
| Your source covers part of the district | "led in Tarrant County" | What is left out |

The last row holds even when the count is final. A county's canvass can't tell you who won a district that crosses the county line.

A partial count isn't a small copy of the final one. Early votes come in first, and different people cast them. In Tarrant County's 2026 race for governor, the Democrat led by 16.7 points in early voting and by 4.5 on Election Day, and finished 14.2 ahead. Don't draw those as a trend.

## Votes, percent and points

```html demo
<table class="bb-table">
  <caption>Texas governor, November 2026</caption>
  <thead><tr><th scope="col">Candidate</th><th scope="col">Party</th><th scope="col" class="bb-num">Votes</th><th scope="col" class="bb-num">Share</th></tr></thead>
  <tbody>
    <tr><th scope="row">Gina Hinojosa</th><td><span class="bb-badge bb-badge--sm bb-badge--dem">Democrat</span></td><td class="bb-num">5,253,023</td><td class="bb-num">52.8%</td></tr>
    <tr><th scope="row">Greg Abbott</th><td><span class="bb-badge bb-badge--sm bb-badge--rep">Republican</span></td><td class="bb-num">4,540,462</td><td class="bb-num">45.6%</td></tr>
    <tr><th scope="row">Pat Dixon</th><td><span class="bb-badge bb-badge--sm">Libertarian</span></td><td class="bb-num">148,618</td><td class="bb-num">1.5%</td></tr>
    <tr><th scope="row">Four write-ins</th><td></td><td class="bb-num">4,593</td><td class="bb-num">&lt;0.1%</td></tr>
  </tbody>
</table>
<p class="bb-chart__note">Hinojosa won by 712,561 votes, or 7.2 points.</p>
<p class="bb-chart__source">Source: <a href="https://goelect.txelections.civixapps.com/ivis-enr-ui/races">Texas Secretary of State</a>, updated December 8, 2026</p>
```

- **Give both.** Votes say how many people, percent lets you compare.
- **A gap between two percents is in points**: 7.2 points, not 7.2%.
- **Say what the percent is of.** Hinojosa got 52.8% of all votes, and 53.6% of the votes for the two main parties. Use all votes for results. Use the two-party share only to compare races with different third parties, and say so each time.
- **Work out the margin from the votes**, not from rounded percents.
- **Don't add votes across races.** One voter votes in many.

## Third parties

- Keep them in the total, even when you don't draw them. Otherwise the shares are wrong.
- When they are small, group them as "Others" in `--chart-context`, between the two in a [share bar](page:components/share-bar).
- When one of them could win, or decided the race, give that candidate a name and a color of their own, such as `--chart-3`.
- If a third candidate came first or second, D minus R isn't the winning margin. Write "Lead" and name the two.
- Name the party. "Other" isn't one.

## Unopposed races

A candidate with no opponent didn't win by 100 points. Leave the margin out, say "No Republican ran", and don't count the race in an average or a swing. Do count it in the seats. That is what `margin: null` and `na` do in the first example.

A race with only a third-party opponent isn't unopposed, but it has no margin between the parties either. Say who ran.

## On a map

Land doesn't vote. The first map shades each county by its margin. The second draws a circle for the votes the leader was ahead by. It is the same election.

```html demo
<div class="bb-seg" id="view" role="group" aria-label="What the map shows" style="margin-bottom: var(--space-3)"><button type="button" data-value="share">Margin</button><button type="button" data-value="votes">Votes ahead</button></div>
<figure class="bb-chart bb-chart--unnumbered">
<h3 class="bb-chart__title" id="gov-title">Hinojosa led in 37 of 254 counties, and won</h3>
<p class="bb-chart__note">Those 37 counties cast 69% of the votes for governor in November 2026.</p>
<div id="gov" style="max-width: 36rem; margin-top: var(--space-3)"></div>
<div id="gov-key" style="margin-top: var(--space-3)"></div>
<div class="bb-table-wrap" style="margin-top: var(--space-4)"><table id="gov-table"></table></div>
<button class="bb-btn bb-btn--quiet bb-btn--sm" type="button" id="gov-more"></button>
<p class="bb-chart__source">Source: <a href="https://goelect.txelections.civixapps.com/ivis-enr-ui/races">Texas Secretary of State</a>, updated December 8, 2026</p>
</figure>
```
```js run
import texas from "./dist/1.2/maps/texas.js";
import { basemap, continuous, markerLegend, pointLayer, rampLegend } from "./dist/1.2/bluebonnet-map.js";
import { fmt, segmented, table, tipHTML } from "./dist/1.2/bluebonnet-report.js";

// County code: votes for Hinojosa (D), Abbott (R), everyone else
const votes = {1:[3900,11283,224],3:[1061,3024,93],5:[8780,18213,447],7:[2694,7789,167],9:[542,3394,77],11:[89,767,18],13:[5804,8611,234],15:[3185,9519,195],17:[435,979,22],19:[2421,8736,185],21:[19303,17268,594],23:[177,1004,33],25:[2911,4161,104],27:[54288,54891,2192],29:[432086,225462,9394],31:[2025,5508,103],33:[15,286,9],35:[1576,6039,169],37:[8712,18608,497],39:[71098,68614,2530],41:[39579,38979,1738],43:[2021,1712,97],45:[87,505,10],47:[1214,591,23],49:[2265,10511,233],51:[1784,5911,137],53:[6764,17496,370],55:[8171,6474,234],57:[2039,4225,96],59:[821,4451,134],61:[68693,33132,991],63:[1315,2917,67],65:[331,2007,66],67:[2192,8535,162],69:[432,1098,22],71:[4878,14297,329],73:[4246,12131,281],75:[301,1340,56],77:[651,3914,94],79:[199,482,20],81:[193,1138,27],83:[428,2775,51],85:[237813,216668,7031],87:[142,807,17],89:[2213,6119,97],91:[29149,59221,1453],93:[988,4073,100],95:[183,799,20],97:[3812,13183,248],99:[6887,11591,455],101:[97,438,9],103:[270,733,11],105:[321,660,19],107:[494,975,23],109:[506,363,22],111:[233,777,18],113:[540488,232069,12946],115:[688,1850,44],117:[1408,2087,52],119:[401,1572,43],121:[200600,192154,5909],123:[1312,4900,75],125:[137,607,9],127:[1830,865,28],129:[178,1089,17],131:[2117,1174,49],133:[1046,5173,141],135:[11232,18000,455],137:[153,653,15],139:[40023,47405,1571],141:[155108,61905,3920],143:[3455,10459,300],145:[1624,3241,87],147:[2806,9988,266],149:[2765,8402,151],151:[305,1077,41],153:[445,1172,27],155:[85,318,8],157:[201825,126463,4487],159:[844,3397,56],161:[1693,5539,116],163:[1995,1796,70],165:[793,3936,96],167:[59867,72872,2221],169:[233,896,36],171:[3425,11045,212],173:[51,503,6],175:[842,2501,35],177:[2148,4449,115],179:[982,4413,124],181:[15419,37803,948],183:[14245,23443,596],185:[3006,8502,268],187:[31782,38811,1199],189:[2458,4973,146],191:[153,657,22],193:[625,2892,71],195:[254,1229,26],197:[181,778,19],199:[3614,17103,306],201:[881448,484994,20521],203:[7329,16430,406],205:[216,1302,31],207:[301,1287,43],209:[75457,43094,1876],211:[251,959,38],213:[7595,23333,494],215:[143880,58133,2041],217:[3229,9757,239],219:[1657,4704,104],221:[6522,23395,444],223:[3281,9838,232],225:[1875,5531,99],227:[1902,5048,129],229:[314,481,23],231:[11419,25582,718],233:[1037,4938,123],235:[93,540,13],237:[496,2861,82],239:[1044,3949,62],241:[2594,9388,147],243:[446,550,30],245:[39473,32811,899],247:[987,372,13],249:[5850,4774,168],251:[23771,45293,1280],253:[1015,4120,117],255:[1155,2857,46],257:[29946,31516,1045],259:[6666,19170,367],261:[65,93,1],263:[59,304,5],265:[6490,16656,406],267:[300,1643,37],269:[7,109,2],271:[412,818,22],273:[4563,3703,110],275:[236,754,19],277:[4246,11969,283],279:[840,2401,64],281:[2249,6819,162],283:[1000,887,24],285:[1335,7201,108],287:[1819,5053,87],289:[1079,5894,124],291:[8709,16503,384],293:[2111,5059,121],295:[126,784,28],297:[734,3095,56],299:[2523,9053,168],301:[9,56,3],303:[40795,62230,1964],305:[442,1648,35],307:[482,2145,52],309:[35247,47007,1417],311:[54,324,3],313:[1010,3225,70],315:[1014,2739,90],317:[290,1157,28],319:[451,1666,50],321:[3613,7161,242],323:[8651,4113,180],325:[7790,13197,312],327:[175,600,16],329:[12607,31101,785],331:[2471,6526,154],333:[327,1780,44],335:[330,1501,41],337:[1264,7305,146],339:[93288,162391,3719],341:[1330,2739,68],343:[1237,2934,59],345:[38,465,11],347:[8801,12449,356],349:[5438,10705,238],351:[862,3384,54],353:[1002,2665,86],355:[52928,46089,1479],357:[516,1795,37],359:[90,642,20],361:[6016,20105,343],363:[2528,7677,223],365:[1860,6615,124],367:[16920,58150,1387],369:[510,1434,41],371:[1388,1939,79],373:[4479,13030,257],375:[9645,15783,476],377:[1477,437,68],379:[870,4178,94],381:[14194,38323,945],383:[199,482,23],385:[279,1193,32],387:[1051,3106,84],389:[1484,1607,61],391:[857,1533,38],393:[22,428,7],395:[2136,4787,144],397:[19344,33569,822],399:[510,2630,67],401:[4800,12323,318],403:[580,3656,48],405:[846,2208,45],407:[2368,7923,168],409:[8236,11682,350],411:[361,1829,32],413:[236,673,14],415:[791,3331,73],417:[149,1109,36],419:[1832,5605,86],421:[122,568,22],423:[31091,56993,1371],425:[822,3440,73],427:[10119,3451,100],429:[452,2297,61],431:[66,365,23],433:[104,407,6],435:[262,824,16],437:[420,1257,44],439:[411965,307838,11218],441:[13529,28395,904],443:[93,253,5],445:[680,1897,56],447:[85,527,17],449:[3083,5542,152],451:[12262,23385,730],453:[416300,127543,6495],455:[1211,4483,82],457:[1171,5967,125],459:[3058,12234,257],461:[182,672,17],463:[3845,4429,165],465:[6071,5600,203],467:[3914,18024,403],469:[10242,18014,316],471:[8229,13176,330],473:[11290,12477,376],475:[680,1842,42],477:[4175,11155,242],479:[40724,17344,888],481:[4264,8959,140],483:[227,1433,38],485:[12048,21979,678],487:[867,2475,75],489:[2978,1647,56],491:[157095,118600,4378],493:[6436,15315,348],495:[365,971,12],497:[6726,23838,542],499:[3542,16042,310],501:[500,1242,41],503:[1141,5369,128],505:[2196,1134,27],507:[2264,825,37]};
const counties = Object.entries(votes).map(([code, [d, r, other]]) => {
  const id = String(48000 + Number(code)), all = d + r + other;
  return { ...texas.counties[id], id, d, r, all, ahead: d - r, margin: (d - r) / all };
});
const byId = Object.fromEntries(counties.map((c) => [c.id, c]));

const scale = continuous([-0.6, 0.6], { from: "var(--party-rep)", mid: "var(--chart-div-4)", to: "var(--party-dem)", mix: [0.15, 1] });
const radius = (n) => Math.sqrt(n) / 22;                      // the area follows the votes
const key = document.getElementById("gov-key");

const map = basemap(document.getElementById("gov"), texas, {
  labelledby: "gov-title",
  tip: (id) => tipHTML({ title: `${byId[id].name} County`, value: fmt.margin(byId[id].margin), lines: [`${fmt.num(Math.abs(byId[id].ahead))} votes ahead`, `${fmt.num(byId[id].all)} votes in all`] }),
});

function show(view) {
  const shaded = view === "share";
  map.fill((id) => (shaded ? scale.color(byId[id].margin) : null));
  pointLayer(map.under, shaded ? [] : [...counties].sort((a, b) => Math.abs(b.ahead) - Math.abs(a.ahead)), {
    id: (c) => c.id, r: (c) => radius(Math.abs(c.ahead)),
    fill: (c) => `color-mix(in srgb, var(--party-${c.ahead > 0 ? "dem" : "rep"}) 70%, transparent)`,
  });
  if (shaded) rampLegend(key, { title: "Lead, share of all votes", continuous: scale, ticks: [-0.6, -0.3, 0, 0.3, 0.6], format: (v) => fmt.margin(v, { digits: 0 }), noData: false });
  else markerLegend(key, {
    title: "Votes ahead",
    items: [{ label: "Hinojosa (D)", color: "var(--party-dem)" }, { label: "Abbott (R)", color: "var(--party-rep)" }],
    sizes: { values: [10000, 100000, 400000], r: radius, format: (v) => fmt.num(v) },
  });
}
segmented(document.getElementById("view"), { value: "share", onChange: show });
show("share");

table(document.getElementById("gov-table"), {
  caption: "Governor by county", className: "bb-table--compact", sort: { key: "all", dir: "desc" }, limit: 5, more: document.getElementById("gov-more"),
  columns: [
    { key: "name", label: "County", rowHeader: true },
    { key: "margin", label: "Lead", format: (v) => fmt.margin(v) },
    { key: "all", label: "Votes", format: (v) => fmt.num(v) },
    { key: "r", label: "Abbott (R)", format: (v) => fmt.num(v) },
    { key: "d", label: "Hinojosa (D)", format: (v) => fmt.num(v) },
  ],
}).update(counties);
```

- **Shade by margin, not by winner.** Two flat colors make a county won by one point look like one won by fifty.
- **Keep the middle gray, and the land color for places with no results.** Say which is which in the legend.
- **Use the same scale for every race and every year** the reader can switch between. Values past the end take the end color.
- **Offer circles or a count beside it** when a few places hold most of the voters.
- **Put a table under it.** It is the way in for anyone who can't tell the colors apart or can't use the map.
- **Changes since the last election** are a swing, not a result. Use the same colors only if the legend says "moved toward", and keep it off the results map.

## Common mistakes

- **"Won" on election night.** Use "leads" until the canvass.
- **An unopposed race at the top of a list of landslides.**
- **A tie or a missing result in one party's color.** `fmt.margin(0)` writes "Even" and a missing value as a dash, so color them neither way.
- **A percent with third parties left out**, and no word about it.
- **A count of counties as a measure of support.**
- **Comparing districts from before and after new lines were drawn.** The number is the same, the voters aren't.

## See one

- [Tarrant County 2026 Election](https://danwatt.github.io/ai-experiments/midterms/tarrant-2026/): every party race on the ballot, with margins, votes by method and who ran ahead of the ticket.
- [Texas governor in 3D](https://danwatt.github.io/ai-experiments/midterms/tx-governor-3d-opus-5.5-high/): the same margins with height for people, so the land stops counting.
- [Texas Legislature reports](https://danwatt.github.io/ai-experiments/data/tx-lege/demo/): record votes on a bill, member by member, with each one's party.

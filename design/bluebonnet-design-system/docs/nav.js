/* Site header for the Bluebonnet documentation pages, written while the page parses so it is there before the
   first paint. Put it first in <body>, followed by dist/1.2/bluebonnet-theme.js:

   <script src="docs/nav.js"></script>
   <script src="dist/1.2/bluebonnet-theme.js"></script>

   docs/site.js (a module) takes the theme and density switches over once it loads. */
(function () {
  var PAGES = [
    ["index.html", "Overview"],
    ["foundations.html", "Foundations"],
    ["components.html", "Components"],
    ["report.html", "Report parts"],
    ["tables.html", "Tables"],
    ["controls.html", "Controls"],
    ["charts.html", "Charts"],
    ["maps.html", "Maps"],
    ["explainers.html", "Explainers"],
    ["templates.html", "Templates"],
    ["syntax.html", "Code"],
    ["changelog.html", "Changelog"]
  ];
  var here = location.pathname.split("/").pop() || "index.html";
  // Saved density before the first paint (prefToggle keeps it in the same key).
  try { if (localStorage.getItem("bluebonnet-density") === "compact") document.documentElement.setAttribute("data-density", "compact"); } catch (e) { /* storage blocked */ }
  var links = PAGES.map(function (p) {
    return '<li><a class="bb-nav__link" href="' + p[0] + '"' + (p[0] === here ? ' aria-current="page"' : "") + ">" + p[1] + "</a></li>";
  }).join("");
  var html =
    '<div class="topbar"><a href="../../">← All experiments</a>' +
    '<div class="row"><div class="bb-seg" id="densitySeg"></div><div class="bb-seg" id="themeSeg" data-bb-theme-key="bluebonnet-theme"></div></div></div>' +
    '<nav class="bb-nav site-nav" aria-label="Bluebonnet pages"><ul class="bb-nav__links">' + links + "</ul></nav>";
  var me = document.currentScript;
  me.insertAdjacentHTML("afterend", html);
  var list = me.nextElementSibling.nextElementSibling.querySelector(".bb-nav__links"), cur = list.querySelector("[aria-current]");
  if (cur && list.scrollWidth > list.clientWidth) list.scrollLeft = cur.offsetLeft - list.offsetLeft - 16;
  window.BB_DOC_PAGES = PAGES;
})();

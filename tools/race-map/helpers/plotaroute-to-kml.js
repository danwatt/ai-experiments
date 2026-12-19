// Save plotaroute.com courses as one KML file, for race_map.py.
// plotaroute sits behind a Cloudflare check, so scripts can't download routes; a browser can.
//
// 1. Open any https://www.plotaroute.com/route/<id> page.
// 2. Edit IDS below (the route ids from the race's course-map links), paste this into the
//    browser console and press Enter. A file named routes.kml downloads.
(async () => {
  const IDS = [location.pathname.match(/\d+/)?.[0]].filter(Boolean); // e.g. [2097756, 2679690]
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  const marks = [];
  for (const id of IDS) {
    const j = await fetch(`/get_route.asp?RouteID=${id}`).then((r) => r.json());
    const pts = JSON.parse(j.RouteData);
    const coords = pts.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(" ");
    marks.push(`    <Placemark><name>${esc(j.RouteName)}</name><description>plotaroute ${id}, ${Math.round(j.Distance)} m</description>` +
      `<LineString><tessellate>1</tessellate><coordinates>${coords}</coordinates></LineString></Placemark>`);
    console.log(`${id}: ${j.RouteName}, ${pts.length} points`);
  }
  const kml = `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n  <Document>\n${marks.join("\n")}\n  </Document>\n</kml>\n`;
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([kml], { type: "application/vnd.google-earth.kml+xml" })), download: "routes.kml" });
  document.body.append(a); a.click(); a.remove();
})();

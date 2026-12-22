(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const ACRE_M2 = 4046.86;
  const ETH_BTU = 76330;       // AFDC, LHV per gallon
  const E10_BTU = 112114;      // AFDC, LHV per gallon of E10
  const BTU_KWH = 3412.14;
  const EPA_CHG = 0.88;        // charging efficiency already inside an EPA wall-plug rating
  const EV_DRIVE = 0.87;       // battery to wheels (display only)
  const ICE_DRIVE = 0.20;      // fuel to wheels (display only)
  const MODULE_KW_M2 = 0.20;   // ~20% module at 1 kW/m2 (display only: panel area)
  const FIX_RATIO = 0.855;     // fixed-tilt / tracking yield, from PVWatts at IA (0.873) and AZ (0.838)
  const ETH_2025 = { made: 16.49, exported: 2.18 }; // billion gallons

  const FIELDS = {
    fCorn: [
      ["galBu", "Ethanol per bushel", 2.90, 2.5, 3.2, 0.01, "gal", "Dry-grind mills average about 2.9 gal/bu (RFA, USDA ERS)."],
      ["eroiEth", "Ethanol energy out per fossil energy in", 2.1, 1.2, 4.5, 0.1, "×", "USDA 2015 energy balance; used only when subtracting energy inputs."],
    ],
    fSun: [
      ["densTrk", "Tracking plant density", 0.24, 0.12, 0.45, 0.01, "MWdc/acre", "LBNL 2019 median, fenced area including roads and spacing."],
      ["densFix", "Fixed-tilt plant density", 0.32, 0.15, 0.6, 0.01, "MWdc/acre", "LBNL measured 0.35, but its fixed plants made only 13% more energy per acre than tracking (447 vs 394 MWh). 0.32 matches that gap, since this model ignores row-to-row shading."],
      ["degr", "Panel degradation", 0.5, 0, 1.2, 0.05, "%/yr", "Averaged over the plant's life; modern modules lose about 0.5% a year."],
      ["life", "Plant life", 30, 15, 40, 1, "yr", ""],
      ["td", "Transmission and distribution loss", 5, 1, 12, 0.5, "%", "EIA: about 5% of electricity transmitted and distributed."],
      ["storShare", "Share time-shifted through a grid battery", 40, 0, 100, 5, "%", "Overnight home charging needs stored daytime solar."],
      ["storRte", "Grid battery round-trip efficiency", 82, 60, 95, 1, "%", "EIA: utility batteries return about 82% of what they store."],
      ["payback", "Energy payback time", 1.5, 0.3, 4, 0.1, "yr", "Energy to make panels, racking and inverters; used only when subtracting energy inputs."],
    ],
    fCar: [
      ["mpg", "Gasoline car fuel economy (on E10)", 25.5, 12, 55, 0.5, "mpg", "EPA: MY2024 new vehicles without EVs and plug-ins, real-world 25.5 mpg."],
      ["kwh100", "EV consumption at the wall", 31, 18, 55, 1, "kWh/100 mi", "EPA label basis, includes charging loss. 31 ≈ 109 MPGe."],
      ["chg", "Charging efficiency, wall to battery", 88, 70, 96, 1, "%", "EPA ratings assume about 88%. Level 1 is lower, DC fast higher."],
      ["carYear", "Miles a car drives in a year", 12000, 6000, 18000, 500, "mi", "Light-duty U.S. average is roughly 11,000–13,500 (FHWA)."],
      ["kwhSu", "Electric box trucks and buses", 1.4, 0.6, 3, 0.05, "kWh/mi", "State map only, with trucks and buses on. Rough figure: delivery trucks run near 1 kWh/mi, transit buses about 2."],
      ["kwhComb", "Electric tractor-trailers", 2.0, 1.2, 3.5, 0.05, "kWh/mi", "State map only. Rough figure: battery-electric Class 8 trucks in fleet trials have used roughly 1.7–2.3 kWh/mi loaded."],
    ],
  };
  const DEFAULTS = {};
  Object.values(FIELDS).flat().forEach((f) => (DEFAULTS[f[0]] = f[2]));
  const P = { ...DEFAULTS };

  const state = { ab: "IA", year: "avg", mount: "trk", net: false, sort: "ratio" };
  try {
    const q = new URLSearchParams(location.hash.slice(1));
    if (q.get("s") && STATES.some((s) => s.ab === q.get("s"))) state.ab = q.get("s");
  } catch (e) {}

  // ---------- formatting
  const nf = (v, d = 0) => v.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
  const sig = (v) => {
    const a = Math.abs(v);
    if (a >= 1e6) return nf(v / 1e6, a >= 1e7 ? 1 : 2) + "M";
    if (a >= 1e4) return nf(Math.round(v / 100) * 100);
    if (a >= 100) return nf(Math.round(v));
    if (a >= 10) return nf(v, 1);
    return nf(v, 2);
  };
  const mwh = (kwh) => (kwh >= 1e5 ? nf(kwh / 1000) : kwh >= 1e4 ? nf(kwh / 1000, 1) : nf(kwh / 1000, 2)) + " MWh";
  const pct = (v) => (v >= 0.1 ? nf(v * 100, 0) : v >= 0.01 ? nf(v * 100, 1) : nf(v * 100, 2)) + "%";

  // ---------- model
  function cornYield(s) {
    if (state.year === "avg") return (s.corn["2023"] + s.corn["2024"] + s.corn["2025"]) / 3;
    return s.corn[state.year];
  }
  function degrFactor() {
    const r = P.degr / 100;
    let t = 0;
    for (let i = 0; i < P.life; i++) t += Math.pow(1 - r, i);
    return t / P.life;
  }
  function model(s) {
    const bu = cornYield(s);
    const gal = bu * P.galBu;
    const ethNet = state.net ? 1 - 1 / P.eroiEth : 1;
    const ethKwh = (gal * ETH_BTU) / BTU_KWH;
    const ethNetKwh = ethKwh * ethNet;
    const btuMile = E10_BTU / P.mpg;
    const cornMiles = (gal * ETH_BTU * ethNet) / btuMile;

    const sunKwh = s.ghi * ACRE_M2;
    const dens = state.mount === "trk" ? P.densTrk : P.densFix;
    const yld = state.mount === "trk" ? s.trk : s.trk * FIX_RATIO;
    const panelM2 = (dens * 1000) / MODULE_KW_M2;
    const acKwh = dens * 1000 * yld;
    const steps = [];
    let e = acKwh;
    const step = (name, note, f) => { const before = e; e *= f; steps.push({ name, note, before, after: e }); };
    step("Panel aging", `${nf(P.degr, 2)}%/yr over ${P.life} years, lifetime average`, degrFactor());
    step("Grid transmission & distribution", `${nf(P.td, 1)}% line and transformer loss`, 1 - P.td / 100);
    step("Grid battery time-shift", `${P.storShare}% stored at ${P.storRte}% round trip`, 1 - (P.storShare / 100) * (1 - P.storRte / 100));
    if (state.net) step("Energy to build the plant", `${nf(P.payback, 1)}-yr payback over ${P.life}-yr life`, Math.max(0, 1 - P.payback / P.life));
    const wallKwh = e;
    step("Charger & battery charging", `${P.chg}% wall to battery`, P.chg / 100);
    const battKwh = e;
    step("Motor, inverter, drivetrain", "about 13% to heat, aux and braking", EV_DRIVE);
    const wheelKwh = e;
    const sunMiles = (wallKwh * (P.chg / 100 / EPA_CHG)) / (P.kwh100 / 100);
    return { bu, gal, ethKwh, ethNetKwh, cornMiles, btuMile, sunKwh, dens, yld, panelM2, acKwh, steps, wallKwh, battKwh, wheelKwh, sunMiles };
  }

  // ---------- controls
  const sel = $("#state");
  [...STATES].sort((a, b) => a.name.localeCompare(b.name)).forEach((s) => {
    const o = document.createElement("option");
    o.value = s.ab; o.textContent = s.name; sel.appendChild(o);
  });
  sel.value = state.ab;
  sel.addEventListener("change", () => { state.ab = sel.value; setHash(); render(); if (typeof evFollow === "function") evFollow(state.ab); });
  $("#year").addEventListener("change", (e) => { state.year = e.target.value; render(); });
  $("#mount").addEventListener("change", (e) => { state.mount = e.target.value; render(); renderArt(); });
  $("#net").addEventListener("change", (e) => { state.net = e.target.checked; render(); });
  function setHash() { try { history.replaceState(null, "", "#s=" + state.ab); } catch (e) {} }

  // pressed state for a group of toggle buttons
  const press = (q, on) => document.querySelectorAll(q).forEach((b) => b.setAttribute("aria-pressed", String(on(b))));
  const outputs = {};
  for (const [box, list] of Object.entries(FIELDS)) {
    const host = document.getElementById(box);
    for (const [k, label, def, min, max, stepv, unit, help] of list) {
      const d = document.createElement("div");
      d.className = "bb-field";
      d.innerHTML = `<div class="field-h"><label class="bb-field__label" for="p_${k}">${label}</label><output id="o_${k}"></output></div>
        <input type="range" class="bb-slider" id="p_${k}" min="${min}" max="${max}" step="${stepv}" value="${def}">
        ${help ? `<p class="bb-field__hint">${help}</p>` : ""}`;
      host.appendChild(d);
      const inp = d.querySelector("input");
      outputs[k] = { inp, out: d.querySelector("output"), unit, stepv };
      inp.addEventListener("input", () => { P[k] = +inp.value; render(); });
    }
  }
  function syncFields() {
    for (const [k, o] of Object.entries(outputs)) {
      o.inp.value = P[k];
      const d = o.stepv < 0.1 ? 2 : o.stepv < 1 ? 1 : 0;
      o.out.textContent = `${nf(P[k], d)} ${o.unit}`;
    }
    press("[data-ev]", (b) => +b.dataset.ev === P.kwh100);
  }
  document.querySelectorAll("[data-ev]").forEach((b) => b.addEventListener("click", () => { P.kwh100 = +b.dataset.ev; render(); }));
  $("#reset").addEventListener("click", () => { Object.assign(P, DEFAULTS); render(); });
  document.querySelectorAll("[data-sort]").forEach((b) => b.addEventListener("click", () => {
    state.sort = b.dataset.sort;
    press("[data-sort]", (x) => x === b);
    renderStates();
  }));

  // ---------- render
  const ICONS = {
    field: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 21V8"/><path d="M12 12c-3 0-5-2-5-5 3 0 5 2 5 5zM12 15c3 0 5-2 5-5-3 0-5 2-5 5zM12 9c0-3 1.5-5 0-7-1.5 2 0 4 0 7z"/><path d="M3 21h18"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M2 7h12v9H2zM14 10h4l3 3v3h-7z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>',
    mill: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3 21V11l5 3V11l5 3V5h4v16z"/><path d="M19 21V9h2v12"/><path d="M3 21h18"/></svg>',
    rail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="3" y="7" width="18" height="8" rx="4"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/><path d="M2 21h20"/></svg>',
    blend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 4h6v16H4zM14 4h6v16h-6z"/><path d="M4 16h6M14 6h6"/></svg>',
    pump: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M4 21V4h9v17M3 21h11M6 7h5v4H6z"/><path d="M13 9l3 2v6a1.5 1.5 0 003 0V8l-2-2"/></svg>',
  };

  function render() {
    syncFields();
    const s = STATES.find((x) => x.ab === state.ab);
    const m = model(s);
    const ratio = m.sunMiles / m.cornMiles;

    $("#cornMiles").textContent = sig(m.cornMiles);
    $("#sunMiles").textContent = sig(m.sunMiles);
    $("#ratio").textContent = (ratio >= 100 ? nf(ratio) : nf(ratio, 0)) + "×";
    const yrLabel = state.year === "avg" ? "2023–25 avg" : state.year;
    $("#cornSub").innerHTML = `<b>${nf(m.bu, 0)} bu</b> of corn (${s.name}, ${yrLabel}) → <b>${nf(m.gal)} gal</b> ethanol → <b>${mwh(state.net ? m.ethNetKwh : m.ethKwh)}</b>${state.net ? " net" : ""} at ${nf(P.mpg, 1)} mpg`;
    $("#sunSub").innerHTML = `<b>${nf(m.dens, 2)} MW</b> of panels × <b>${nf(m.yld)} kWh/kW</b> → <b>${mwh(m.acKwh)}</b> AC → <b>${mwh(m.wallKwh)}</b> at the plug, ${P.kwh100} kWh/100 mi`;

    // cars
    $("#carYearMi").textContent = nf(P.carYear);
    const cc = m.cornMiles / P.carYear, sc = m.sunMiles / P.carYear;
    $("#cornCars").innerHTML = `Corn: <b>${nf(cc, cc < 10 ? 2 : 0)}</b> car${cc === 1 ? "" : "s"}`;
    $("#sunCars").innerHTML = `Solar: <b>${nf(sc, 0)}</b> cars`;
    grid($("#cornGrid"), cc);
    grid($("#sunGrid"), sc);

    const perKw = FIX_RATIO, perAcre = (P.densFix * FIX_RATIO) / P.densTrk;
    $("#mountNote").innerHTML = `Tracking panels follow the sun, so each kW makes about ${nf((1 / perKw - 1) * 100)}% more than a fixed panel. But tracker rows need wide gaps to avoid shading each other when tilted at low sun, so an acre holds ${nf(P.densTrk, 2)} MW of tracking panels versus ${nf(P.densFix, 2)} MW fixed. Per acre, fixed tilt comes out <b>${nf(Math.abs(perAcre - 1) * 100)}% ${perAcre >= 1 ? "ahead" : "behind"}</b>. Most new U.S. plants still track: land is a small share of cost, and trackers make cheaper power and more of it in the late afternoon.`;
    renderCorn(s, m);
    renderSun(s, m);
    renderSankeys(s, m);
    renderStates();
    renderNational();
    renderEV();
  }

  function grid(el, n) {
    const cap = 600, whole = Math.floor(Math.min(n, cap)), frac = Math.min(n, cap) - whole;
    let h = "";
    for (let i = 0; i < whole; i++) h += "<i></i>";
    if (frac > 0.005) h += `<i class="part" style="--f:${(frac * 100).toFixed(0)}%"></i>`;
    el.innerHTML = h;
  }

  function renderCorn(s, m) {
    const lbCorn = m.bu * 56;
    const ddgsTons = (m.bu * 15.5) / 2000;
    const e10 = m.gal * 10;
    const tankCar = m.gal / 30000;
    const ethShare = (0.1 * ETH_BTU) / E10_BTU; // ethanol share of E10 energy (~7%)
    $("#cornLede").textContent =
      `An average acre of ${s.name} corn yields ${nf(m.bu)} bushels. That grain is trucked to a dry-grind mill, fermented, and the ethanol rides mostly by rail to fuel terminals, where it becomes one-tenth of the E10 sold at the pump. ` +
      `About ${nf(ethShare * 100, 0)}% of the energy in a gallon of E10 is ethanol, so the acre's fuel blends into ${nf(e10)} gallons of E10 but supplies only the ethanol share of those miles.`;
    const steps = [
      ["field", "Field", `${nf(m.bu)} bu`, `${nf(lbCorn / 2000, 1)} tons of shelled corn from one acre, ${state.year === "avg" ? "2023–25 average" : state.year} NASS yield.`],
      ["truck", "To the mill", `${nf(lbCorn / 2000 / 25, 2)} trucks`, "Semi loads of about 25 tons to the elevator or straight to a nearby ethanol plant."],
      ["mill", "Dry-grind mill", `${nf(m.gal)} gal`, `Ethanol at ${nf(P.galBu, 2)} gal/bu, plus ${nf(ddgsTons, 1)} tons of distillers grains for livestock.`],
      ["rail", "Rail to terminal", `${nf(tankCar * 100, 1)}%`, "of one 30,000-gallon tank car. Unit trains carry most U.S. ethanol to blending terminals."],
      ["blend", "Blended", `${nf(e10)} gal`, "of E10 at the terminal rack: 1 gallon ethanol per 10 gallons of gasoline blend."],
      ["pump", "Driven", `${sig(m.cornMiles)} mi`, `Ethanol's share of the miles at ${nf(P.mpg, 1)} mpg, ${nf(m.btuMile)} BTU a mile${state.net ? ", net of fossil inputs" : ""}.`],
    ];
    $("#cornFlow").innerHTML = steps.map(([ic, t, v, d]) => `<li class="bb-stat"><div class="ic">${ICONS[ic]}</div><p class="bb-stat__label">${t}</p><p class="bb-stat__value">${v}</p><p class="bb-stat__note">${d}</p></li>`).join("");

    // bushel breakdown (lb per bushel)
    const ethLb = P.galBu * 6.58;
    const parts = [
      ["Ethanol", ethLb, "var(--corn)"],
      ["Distillers grains (feed)", 15.5, "var(--corn-2)"],
      ["CO₂ from fermentation", 17.0, "var(--loss)"],
      ["Distillers corn oil", 0.8, "var(--corn-deep)"],
    ];
    const rest = Math.max(0, 56 - parts.reduce((a, p) => a + p[1], 0));
    parts.push(["Water and other losses", rest, "var(--loss-2)"]);
    stack($("#bushel"), $("#bushelLegend"), parts, (v) => `${nf(v, 1)} lb`, 56);

    const exp = ETH_2025.exported / ETH_2025.made;
    const dom = 1 - exp;
    const d = [
      ["Blended into U.S. gasoline", dom * m.gal, "var(--corn)"],
      ["Exported (Canada, EU, Asia…)", exp * m.gal, "var(--corn-2)"],
    ];
    stack($("#dist"), $("#distLegend"), d, (v, t) => `${nf(v)} gal · ${pct(v / t)}`, m.gal);
  }

  const keyRow = (c, n, v) => `<div><dt><i class="bb-dot bb-dot--square" style="--bb-swatch:${c}"></i><span>${n}</span></dt><dd>${v}</dd></div>`;
  function stack(barEl, legEl, parts, fmt, total) {
    barEl.innerHTML = parts.map(([n, v, c]) => `<span title="${n}" style="--v:${v / total};--bb-swatch:${c}"></span>`).join("");
    legEl.innerHTML = parts.map(([n, v, c]) => keyRow(c, n, fmt(v, total))).join("");
  }

  function renderSun(s, m) {
    const cover = m.panelM2 / ACRE_M2;
    $("#sunLede").textContent =
      `${s.name} gets about ${nf(s.ghi)} kWh of sunlight per square meter a year, ${mwh(m.sunKwh)} on the whole acre. ` +
      `A ${state.mount === "trk" ? "tracking" : "fixed-tilt"} plant fits ${nf(m.dens * 1000)} kW of panels, covering about ${pct(Math.min(1, cover))} of the ground; the rest is row spacing, roads and setback. ` +
      `Each kW makes ${nf(m.yld)} kWh a year${s.pvw ? " (PVWatts at this location)" : " (fit to PVWatts)"}, so the acre sends ${mwh(m.acKwh)} to the grid: ${pct(m.acKwh / m.sunKwh)} of the sunlight that lands on it.`;
    const base = m.acKwh;
    // a row is a bar as long as what arrives at the step, split into what is kept and what is lost
    const row = (cls, name, note, v, parts, val) => `<li class="${cls}"><span class="bb-bars__label">${name}<small class="bb-subline">${note}</small></span><span class="bb-bars__track">${parts ? `<span class="bb-bars__bar" style="--v:${v}">${parts}</span>` : ""}</span><span class="bb-bars__value">${val}</span></li>`;
    let h = row("first", "Electricity leaving the plant", "AC, first year", 1, `<i style="--v:1;--bb-swatch:var(--sun-soft)"></i>`, mwh(base));
    for (const st of m.steps) {
      const kept = st.before ? st.after / st.before : 0;
      h += row("", st.name, st.note, st.before / base, `<i style="--v:${kept};--bb-swatch:var(--sun)"></i><i class="lost" style="--v:${1 - kept}"></i>`, `${mwh(st.after)}<small class="bb-subline bb-neg">−${mwh(st.before - st.after)}</small>`);
    }
    h += row("result", "Miles driven", `${mwh(m.wallKwh)} at the wall ÷ ${P.kwh100} kWh per 100 mi${P.chg !== 88 ? `, scaled for ${P.chg}% charging` : ""}`, 0, "", `${sig(m.sunMiles)} mi`);
    $("#waterfall").innerHTML = h;
  }

  // ---------- card art
  const AW = 250, AH = 120, GY = 104;
  function cornArt() {
    let h = `<svg viewBox="0 0 ${AW} ${AH}">`;
    h += `<circle class="sunball" cx="214" cy="20" r="11"/>`;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; h += `<line class="ray" x1="${214 + Math.cos(a) * 15}" y1="${20 + Math.sin(a) * 15}" x2="${214 + Math.cos(a) * 20}" y2="${20 + Math.sin(a) * 20}"/>`; }
    h += `<rect class="gnd" x="0" y="${GY}" width="${AW}" height="${AH - GY}" rx="3"/>`;
    const stalk = (x, base, sc, k) => {
      const ht = 78 * sc, top = base - ht, sway = ((k * 37) % 7 - 3) * 0.6 * sc;
      let g = `<path class="stem" stroke-width="${2.2 * sc}" d="M${x} ${base} Q${x + sway} ${base - ht / 2} ${x + sway * 1.6} ${top}"/>`;
      for (let j = 0; j < 4; j++) {
        const y = base - ht * (0.22 + j * 0.17), dir = j % 2 ? -1 : 1, L = (24 - j * 3) * sc;
        g += `<path class="${j % 2 ? "leaf" : "leaf2"}" d="M${x + sway * (1 - y / base)} ${y} q${dir * L * 0.5} ${-L * 0.45} ${dir * L} ${L * 0.15} q${-dir * L * 0.55} ${-L * 0.15} ${-dir * L} ${-L * 0.15}z"/>`;
      }
      const ex = x + sway * 0.8 + 2 * sc, ey = base - ht * 0.5;
      g += `<ellipse class="ear" cx="${ex + 3 * sc}" cy="${ey}" rx="${2.6 * sc}" ry="${7 * sc}" transform="rotate(18 ${ex + 3 * sc} ${ey})"/>`;
      const tx = x + sway * 1.6;
      g += `<line class="tassel" x1="${tx}" y1="${top}" x2="${tx}" y2="${top - 8 * sc}"/><line class="tassel" x1="${tx}" y1="${top - 2 * sc}" x2="${tx - 5 * sc}" y2="${top - 7 * sc}"/><line class="tassel" x1="${tx}" y1="${top - 2 * sc}" x2="${tx + 5 * sc}" y2="${top - 7 * sc}"/>`;
      return g;
    };
    h += `<g class="back">`;
    for (let i = 0; i < 10; i++) h += stalk(12 + i * 25, GY - 2, 0.62, i + 3);
    h += `</g>`;
    for (let i = 0; i < 7; i++) h += stalk(18 + i * 36, GY + 6, 1, i);
    return h + "</svg>";
  }

  // end-on view of rows; GCR sets row pitch (fixed ~0.46, tracking ~0.35)
  let artRaf = 0;
  function solarArt(mode) {
    const tracking = mode === "trk";
    const w = 40, pitch = w / (tracking ? 0.35 : 0.46), tilt = 25 * Math.PI / 180;
    const rows = (base, sc, step, cls) => {
      const n = Math.floor((AW - 16) / (step * sc)) + 1, x0 = (AW - (n - 1) * step * sc) / 2;
      let g = "";
      for (let i = 0; i < n; i++) {
        const x = x0 + i * step * sc, hw = (w / 2) * sc, t = 5 * sc;
        if (tracking) {
          const py = base - 30 * sc;
          g += `<g class="${cls}"><line class="post" x1="${x}" y1="${base}" x2="${x}" y2="${py}" stroke-width="${2 * sc}"/>` +
            `<g class="pv" data-tx="${x}" data-ty="${py}" transform="translate(${x} ${py})"><rect class="panel" x="${-hw}" y="${-t / 2}" width="${2 * hw}" height="${t}" rx="${sc}"/>` +
            `<line class="glint" x1="${-hw + 3}" y1="${-t / 2 + 1}" x2="${hw - 3}" y2="${-t / 2 + 1}"/></g>` +
            `<circle cx="${x}" cy="${py}" r="${1.8 * sc}" class="post" fill="currentColor"/></g>`;
        } else {
          // south (left) facing: low edge left, high edge right
          const cy = base - 22 * sc, dx = hw * Math.cos(tilt), dy = hw * Math.sin(tilt);
          const lx = x - dx, ly = cy + dy, rx = x + dx, ry = cy - dy;
          g += `<g class="${cls}"><line class="post" x1="${lx + 3 * sc}" y1="${base}" x2="${lx + 3 * sc}" y2="${ly}" stroke-width="${1.8 * sc}"/>` +
            `<line class="post" x1="${rx - 3 * sc}" y1="${base}" x2="${rx - 3 * sc}" y2="${ry}" stroke-width="${1.8 * sc}"/>` +
            `<g transform="translate(${x} ${cy}) rotate(${-25})"><rect class="panel" x="${-hw}" y="${-t / 2}" width="${2 * hw}" height="${t}" rx="${sc}"/>` +
            `<line class="glint" x1="${-hw + 3}" y1="${-t / 2 + 1}" x2="${hw - 3}" y2="${-t / 2 + 1}"/></g></g>`;
        }
      }
      return g;
    };
    let h = `<svg viewBox="0 0 ${AW} ${AH}"><circle class="sunball" cx="${tracking ? 125 : 40}" cy="${tracking ? 20 : 18}" r="11"/>`;
    h += `<rect class="gnd" x="0" y="${GY}" width="${AW}" height="${AH - GY}" rx="3"/>`;
    h += rows(GY - 16, 0.55, pitch, "back");
    h += rows(GY + 6, 1, pitch, "");
    return h + "</svg>";
  }
  function renderArt() {
    $("#cornArt").innerHTML = cornArt();
    const el = $("#sunArt");
    el.innerHTML = solarArt(state.mount);
    cancelAnimationFrame(artRaf);
    const sunEl = el.querySelector(".sunball"), pvs = [...el.querySelectorAll(".pv")];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const place = (t) => {
      // t in [0,1): sun rises left (east), sets right (west)
      const a = Math.PI * (1 - t), cx = AW / 2 + Math.cos(a) * 110, cy = 92 - Math.sin(a) * 78;
      sunEl.setAttribute("cx", cx.toFixed(1)); sunEl.setAttribute("cy", cy.toFixed(1));
      sunEl.style.opacity = Math.min(1, Math.sin(a) * 3).toFixed(2);
      if (state.mount === "trk") {
        const ang = Math.max(-55, Math.min(55, (t - 0.5) * 120));
        pvs.forEach((g) => g.setAttribute("transform", `translate(${g.dataset.tx} ${g.dataset.ty}) rotate(${ang.toFixed(1)})`));
      }
    };
    if (state.mount !== "trk") return;
    if (still) { place(0.62); return; }
    const t0 = performance.now();
    const tick = (now) => { place((((now - t0) / 9000) + 0.15) % 1); artRaf = requestAnimationFrame(tick); };
    artRaf = requestAnimationFrame(tick);
  }

  // ---------- national picture
  const NAT = {
    crops: 311.541e6,       // NASS principal crops planted, 2025
    corn: 98.788e6,         // corn planted, all purposes, 2025
    cornProd: 17.0205e9,    // bu, 2025
    cornYield: 186.5,
    ethBu: 5.6e9,           // WASDE 2025/26 corn for ethanol
    ddgsShare: 15.5 / 56,   // share of each bushel's mass returned as distillers grains
    ethGal: 16.49e9,        // 2025 fuel ethanol production
    solarGWac: 150,         // ~122 GW end-2024 (31 GW = +34%) + 27.7 GW in 2025
    solarTWh: 296,          // EIA, utility-scale 2025
    roofTWh: 93,            // EIA, small-scale (rooftop) 2025
    roofYield: 1250,        // kWh per kWdc per year, typical U.S. rooftop (assumption)
  };
  P.acresMw = 6; DEFAULTS.acresMw = 6;
  const amw = $("#p_acresMw");
  amw.addEventListener("input", () => { P.acresMw = +amw.value; renderNational(); });

  function renderNational() {
    amw.value = P.acresMw;
    $("#o_acresMw").textContent = nf(P.acresMw, 1) + " acres";
    const ethShare = NAT.ethBu / NAT.cornProd;
    const ethAcres = NAT.corn * ethShare, netEth = ethAcres * (1 - NAT.ddgsShare);
    const solarAcres = NAT.solarGWac * 1000 * P.acresMw;
    // miles
    const ethMiles = (NAT.ethGal * ETH_BTU * (state.net ? 1 - 1 / P.eroiEth : 1)) / (E10_BTU / P.mpg);
    const chain = (1 - P.td / 100) * (1 - (P.storShare / 100) * (1 - P.storRte / 100)) * (state.net ? Math.max(0, 1 - P.payback / P.life) : 1);
    const solarMiles = (NAT.solarTWh * 1e9 * chain * (P.chg / 100 / EPA_CHG)) / (P.kwh100 / 100);

    // nested squares, bottom-left anchored, area to scale
    const roofKwdc = (NAT.roofTWh * 1e9) / NAT.roofYield;
    const roofAcres = roofKwdc / MODULE_KW_M2 / ACRE_M2;               // panel area on roofs
    const roofLandEq = (NAT.roofTWh / NAT.solarTWh) * solarAcres;      // land a ground plant would need
    const S = 552, pad = 4, W = S + pad * 2 + 150, H = S + pad * 2;
    const side = (a) => S * Math.sqrt(a / NAT.crops);
    const sq = [
      ["All principal crops", NAT.crops, "var(--land)", "var(--ink-muted)"],
      ["Corn", NAT.corn, "var(--corn-3)", "var(--corn)"],
      ["Corn for ethanol", ethAcres, "var(--corn-2)", "var(--corn)"],
      ["…net of feed returned", netEth, "var(--corn)", "var(--corn)"],
    ];
    let h = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Nested squares sized by acreage: principal crops ${sig(NAT.crops)} acres, corn ${sig(NAT.corn)}, corn for ethanol ${sig(ethAcres)}, solar ${sig(solarAcres)}">`;
    sq.forEach(([n, a, fill, stroke], i) => {
      const d = side(a);
      h += `<rect x="${pad}" y="${pad + S - d}" width="${d}" height="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${i === 0 ? 1 : 1.2}" ${i === 0 ? 'stroke-dasharray="4 3"' : ""} rx="2"/>`;
    });
    const labels = [[NAT.crops, "All principal crops planted", NAT.crops], [NAT.corn, "Corn", NAT.corn]];
    labels.forEach(([a, n, v]) => {
      const d = side(a);
      h += `<text x="${pad + d - 8}" y="${pad + S - d + 3}" dy="1em" text-anchor="end">${n}<tspan class="v" x="${pad + d - 8}" dy="1.1em">${nf(v / 1e6, 1)}M acres</tspan></text>`;
    });
    const dn = side(netEth);
    h += `<g class="bb-on-swatch key-only" style="--bb-swatch:var(--corn)"><text class="on" x="${pad + 10}" y="${pad + S - dn + 20}">Corn for ethanol<tspan class="v" x="${pad + 10}" dy="1.1em">${nf(ethAcres / 1e6, 1)}M acres</tspan><tspan class="v" x="${pad + 10}" dy="1.1em">${nf(netEth / 1e6, 1)}M net of feed</tspan></text></g>`;
    // solar square, placed to the right of the ethanol square
    const ds = side(solarAcres), de = side(ethAcres);
    const sx = pad + de + 26, sy = pad + S - ds;
    h += `<rect x="${sx}" y="${sy}" width="${Math.max(ds, 1)}" height="${Math.max(ds, 1)}" fill="var(--sun)" rx="1"/>`;
    h += `<line x1="${sx + ds / 2}" y1="${sy - 4}" x2="${sx + ds / 2}" y2="${sy - 40}" stroke="var(--sun)"/>`;
    h += `<text class="key-only" x="${sx + ds / 2 + 6}" y="${sy - 30}">Utility-scale solar<tspan class="v" x="${sx + ds / 2 + 6}" dy="1.1em">${nf(solarAcres / 1e6, 2)}M acres</tspan></text>`;
    // rooftop solar, outside the land: panel area, dashed
    const dr = side(roofAcres), rx = pad + S + 24, ry = pad + S - dr;
    h += `<rect x="${rx}" y="${ry}" width="${Math.max(dr, 1)}" height="${Math.max(dr, 1)}" fill="var(--sun-3)" stroke="var(--sun)" stroke-dasharray="2 2" rx="1"/>`;
    h += `<line x1="${rx + dr / 2}" y1="${ry - 4}" x2="${rx + dr / 2}" y2="${ry - 64}" stroke="var(--sun)" stroke-dasharray="2 2"/>`;
    h += `<text class="key-only" x="${rx}" y="${ry - 124}">Rooftop solar<tspan class="v" x="${rx}" dy="1.1em">${nf(roofAcres / 1e6, 2)}M acres</tspan><tspan class="v" x="${rx}" dy="1.1em">of panels,</tspan><tspan class="v" x="${rx}" dy="1.1em">on roofs</tspan></text>`;
    h += "</svg>";
    $("#natSquares").innerHTML = h;
    $("#natLegend").innerHTML = [
      ["var(--land)", "All principal crops planted, 2025", NAT.crops],
      ["var(--corn-3)", "Corn planted (grain and silage)", NAT.corn],
      ["var(--corn-2)", `Corn for ethanol, ${pct(ethShare)} of the crop`, ethAcres],
      ["var(--corn)", `Same, minus the ${pct(NAT.ddgsShare)} returned as cattle feed`, netEth],
      ["var(--sun)", `Utility-scale solar, ~${NAT.solarGWac} GWac × ${nf(P.acresMw, 1)} acres/MW`, solarAcres],
      ["var(--sun-3)", `Rooftop solar panel area (on roofs, not cropland); a ground plant making the same ${NAT.roofTWh} TWh would need ${nf(roofLandEq / 1e6, 2)}M acres`, roofAcres],
    ].map(([c, n, v]) => keyRow(c, n, `${nf(v / 1e6, v < 1e6 ? 2 : 1)}M`)).join("");

    const maxA = ethAcres, maxM = Math.max(ethMiles, solarMiles), maxD = Math.max(ethMiles / ethAcres, solarMiles / solarAcres);
    const bar = (lab, v, max, col, txt) => `<li style="--v:${Math.max(0.004, v / max)}"><span class="bb-bars__label">${lab}</span><span class="bb-bars__bar" style="background:${col}"></span><span class="bb-bars__value">${txt}</span></li>`;
    const group = (name, total, col, rows) => `<div class="nb-h"><span><i class="bb-dot" style="--bb-swatch:${col}"></i>${name}</span><b>${total}</b></div><ol class="bb-bars">${rows}</ol>`;
    $("#natBars").innerHTML =
      group("Corn ethanol", `${nf(NAT.ethGal / 1e9, 1)}B gal`, "var(--corn)",
        bar("Land", ethAcres, maxA, "var(--corn)", nf(ethAcres / 1e6, 1) + "M ac") +
        bar("Miles", ethMiles, maxM, "var(--corn)", nf(ethMiles / 1e9) + "B mi") +
        bar("Per acre", ethMiles / ethAcres, maxD, "var(--corn)", sig(ethMiles / ethAcres) + " mi")) +
      group("Utility-scale solar", `${NAT.solarTWh} TWh`, "var(--sun)",
        bar("Land", solarAcres, maxA, "var(--sun)", nf(solarAcres / 1e6, 2) + "M ac") +
        bar("Miles", solarMiles, maxM, "var(--sun)", nf(solarMiles / 1e9) + "B mi") +
        bar("Per acre", solarMiles / solarAcres, maxD, "var(--sun)", sig(solarMiles / solarAcres) + " mi")) +
      `<div class="bb-alert--plain bb-alert--paintbrush">Solar farms use <b>${pct(solarAcres / ethAcres)}</b> as much land as ethanol corn (${nf(ethAcres / solarAcres)}× less) yet their 2025 output could drive <b>${nf(solarMiles / ethMiles, 1)}×</b> as many EV miles as all U.S. ethanol drove gasoline-car miles.</div>`;
    $("#natNotes").textContent =
      `Corn acreage and production: NASS 2025. Ethanol share: 5.6 billion of 17.0 billion bushels (USDA WASDE 2025/26 projection) applied to planted acres; exported ethanol is included. ` +
      `Solar capacity is estimated (about 122 GWac at the end of 2024 plus 27.7 GW built in 2025) and its land uses the slider; rooftop solar's square is the panel area, from EIA's 93 TWh of small-scale generation at about 1,250 kWh per kW and 20%-efficient panels; it sits on existing roofs and is left out of the miles. ` +
      `Solar miles use 2025 utility-scale generation (EIA, 296 TWh) through the same grid, storage and charging losses as above; plants built late in 2025 contributed only part of a year, so per-acre solar is slightly understated. ` +
      `For scale, the contiguous U.S. covers about 1.9 billion acres.`;
  }

  // ---------- sankeys
  const GRAIN_KWH_BU = (56 * 0.845 * 0.45359 * 16.6) / 3.6; // dry matter x ~16.6 MJ/kg LHV, ~99 kWh/bu
  const C = {
    corn: "var(--corn)", co: "var(--corn-2)", cw: "var(--corn-deep)", fossil: "var(--fossil)",
    sun: "var(--sun)", stor: "var(--sun-2)", sw: "var(--sun-deep)", loss: "var(--loss)",
  };

  function cornGraph(m) {
    const G = m.bu * GRAIN_KWH_BU, E = m.ethKwh, ferm = E * 0.05;
    const D = Math.max(0, G - E - ferm);
    const F = E / P.eroiEth, Ff = F * 0.25, Fm = F * 0.70, Ft = F * 0.05;
    const W = E * ICE_DRIVE;
    return {
      cols: ["Inputs", "Dry mill", "Products", "Car", "Result"],
      nodes: [
        { id: "grain", name: "Energy in the grain", col: 0, c: C.corn },
        { id: "gas", name: "Natural gas & power", col: 0, c: C.fossil },
        { id: "farm", name: "Farm fuel, fertilizer & hauling", col: 0, c: C.fossil },
        { id: "mill", name: "Dry-grind mill", col: 1, c: C.corn },
        { id: "eth", name: "Ethanol", col: 2, c: C.corn },
        { id: "ddgs", name: "Distillers grains & oil (feed)", col: 2, c: C.co },
        { id: "heat", name: "Cooking, distilling & drying heat", col: 2, c: C.loss },
        { id: "spent", name: "Used growing & hauling", col: 2, c: C.loss },
        { id: "engine", name: "Gasoline engine (as E10)", col: 3, c: C.corn },
        { id: "wheels", name: "Energy at the wheels", col: 4, c: C.cw },
        { id: "exh", name: "Exhaust & engine heat", col: 4, c: C.loss },
      ],
      links: [
        ["grain", "mill", G, C.corn], ["gas", "mill", Fm, C.fossil],
        ["farm", "spent", Ff + Ft, C.fossil],
        ["mill", "eth", E, C.corn], ["mill", "ddgs", D, C.co], ["mill", "heat", Fm + ferm, C.loss],
        ["eth", "engine", E, C.corn], ["engine", "wheels", W, C.cw], ["engine", "exh", E - W, C.loss],
      ],
      ref: G + F,
    };
  }

  function sunGraph(m) {
    const st = Object.fromEntries(m.steps.map((x) => [x.name, x]));
    const A = m.acKwh, ag = st["Panel aging"], td = st["Grid transmission & distribution"], sb = st["Grid battery time-shift"];
    const bd = st["Energy to build the plant"], ch = st["Charger & battery charging"], dr = st["Motor, inverter, drivetrain"];
    const onGrid = td.before; // after aging (and nothing else yet)
    const delivered = td.after;
    const share = P.storShare / 100;
    const toBatt = delivered * share, direct = delivered - toBatt, battOut = toBatt * (P.storRte / 100);
    const nodes = [
      { id: "plant", name: "Plant output (year 1)", col: 0, c: C.sun },
      { id: "grid", name: "Onto the grid", col: 1, c: C.sun },
      { id: "aging", name: "Lost to panel aging", col: 1, c: C.loss },
      { id: "direct", name: "Straight to chargers", col: 2, c: C.sun },
      { id: "batt", name: "Grid battery", col: 2, c: C.stor },
      { id: "tdl", name: "Line & transformer loss", col: 2, c: C.loss },
      { id: "wall", name: "At the wall plug", col: 3, c: C.sun },
      { id: "battl", name: "Battery round-trip loss", col: 3, c: C.loss },
      { id: "ev", name: "EV battery", col: 4, c: C.sun },
      { id: "chl", name: "Charging loss", col: 4, c: C.loss },
      { id: "wheels", name: "Energy at the wheels", col: 5, c: C.sw },
      { id: "drl", name: "Motor & drivetrain loss", col: 5, c: C.loss },
    ];
    const links = [
      ["plant", "grid", onGrid, C.sun], ["plant", "aging", A - onGrid, C.loss],
      ["grid", "direct", direct, C.sun], ["grid", "tdl", onGrid - delivered, C.loss],
      ["direct", "wall", direct, C.sun], ["batt", "wall", battOut, C.stor], ["batt", "battl", toBatt - battOut, C.loss],
      ["wall", "ev", ch.after, C.sun], ["wall", "chl", ch.before - ch.after, C.loss],
      ["ev", "wheels", dr.after, C.sw], ["ev", "drl", dr.before - dr.after, C.loss],
    ];
    if (share > 0) links.splice(3, 0, ["grid", "batt", toBatt, C.stor]);
    if (bd) {
      // building energy repaid out of what reaches the wall
      nodes.push({ id: "build", name: "Repays energy to build plant", col: 4, c: C.loss });
      links.push(["wall", "build", bd.before - bd.after, C.loss]);
    }
    return { cols: ["Plant", "Grid", "Delivery", "Charger", "Car", "Result"], nodes, links: links.filter((l) => l[2] > 1e-6), ref: A };
  }

  function drawSankey(el, g) {
    if (!window.d3 || !d3.sankey) { el.innerHTML = '<p class="bb-empty">Sankey library did not load.</p>'; return; }
    const min = parseFloat(getComputedStyle(el).getPropertyValue("--bb-sankey-min")) || 640;
    const W = Math.max(min, el.clientWidth || 900), labelW = W < 760 ? 150 : 190;
    const ncol = g.cols.length;
    const H = 360, top = 22;
    const used = new Set(g.links.flatMap((l) => [l[0], l[1]]));
    const nodes = g.nodes.filter((n) => used.has(n.id)).map((n) => ({ ...n }));
    const links = g.links.map(([source, target, value, c]) => ({ source, target, value, c }));
    const sk = d3.sankey().nodeId((d) => d.id).nodeAlign((n) => n.col).nodeWidth(12).nodePadding(18)
      .nodeSort(null).linkSort(null).extent([[1, top], [W - labelW, H - 2]]);
    const { nodes: N, links: L } = sk({ nodes, links });
    const path = d3.sankeyLinkHorizontal();
    const fmt = (v) => mwh(v);
    let h = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sankey diagram of energy flows">`;
    const colX = {};
    N.forEach((n) => (colX[n.col] = n.x0));
    g.cols.forEach((c, i) => { if (colX[i] != null) h += `<text class="col-h bb-axis" x="${colX[i]}" y="11">${c}</text>`; });
    for (const l of L) {
      h += `<path class="bb-sankey__link" d="${path(l)}" stroke="${l.c}" stroke-width="${Math.max(1, l.width)}"><title>${l.source.name} → ${l.target.name}: ${fmt(l.value)} (${pct(l.value / g.ref)})</title></path>`;
    }
    for (const n of N) {
      const hgt = Math.max(1, n.y1 - n.y0);
      const v = Math.max(n.value, 0);
      const ty = Math.min(H - 16, Math.max(top + 10, (n.y0 + n.y1) / 2 - 3));
      h += `<g><rect x="${n.x0}" y="${n.y0}" width="${n.x1 - n.x0}" height="${hgt}" fill="${n.c}" rx="2"><title>${n.name}: ${fmt(v)}</title></rect>`;
      h += `<text class="bb-sankey__label" x="${n.x1 + 6}" y="${ty}">${n.name}<tspan class="bb-sankey__value" x="${n.x1 + 6}" dy="14">${fmt(v)} · ${pct(v / g.ref)}</tspan></text></g>`;
    }
    el.innerHTML = h + "</svg>";
    el.previousElementSibling.hidden = el.scrollWidth <= el.clientWidth; // the swipe hint
  }

  function renderSankeys(s, m) {
    const cg = cornGraph(m), sg = sunGraph(m);
    $("#cornSkNote").textContent =
      `Per acre per year, in MWh. The grain holds ${mwh(m.bu * GRAIN_KWH_BU)} of chemical energy (${pct((m.bu * GRAIN_KWH_BU) / m.sunKwh)} of the sunlight on the acre). ` +
      `About ${mwh(m.ethKwh / P.eroiEth)} of fossil energy goes in alongside it. Percentages are of all energy going in. Ethanol is blended 1:9 with gasoline; the gasoline is not shown.`;
    $("#sunSkNote").textContent =
      `Per acre per year, lifetime average, in MWh. The plant turns ${pct(m.acKwh / m.sunKwh)} of the acre's sunlight into AC power. Percentages are of that output. ` +
      `${P.storShare}% is time-shifted through a grid battery for overnight charging.`;
    drawSankey($("#cornSankey"), cg);
    drawSankey($("#sunSankey"), sg);
  }

  function renderStates() {
    const rows = STATES.map((s) => { const m = model(s); return { s, c: m.cornMiles, u: m.sunMiles, r: m.sunMiles / m.cornMiles }; });
    const k = state.sort;
    rows.sort((a, b) => k === "name" ? a.s.name.localeCompare(b.s.name) : k === "corn" ? b.c - a.c : k === "sun" ? b.u - a.u : b.r - a.r);
    const minV = Math.min(...rows.map((r) => r.c)), maxV = Math.max(...rows.map((r) => r.u));
    const lo = minV / 1.35, hi = maxV * 1.35;
    const ticks = [1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5, 5e5, 1e6, 2e6, 5e6, 1e7].filter((v) => v >= lo && v <= hi);
    const el = $("#states");
    const at = (v) => (Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)); // 0 to 1 along the track
    const tl = (v) => (v >= 1e6 ? v / 1e6 + "M" : v / 1e3 + "k");
    const grid = ticks.map((v) => `<i class="bb-bars__grid" style="--at:${at(v)}"></i>`).join("");
    let h = `<li class="bb-bars__axis"><span>State · miles</span><span class="bb-bars__ticks">${ticks.map((v) => `<span style="--at:${at(v)}">${tl(v)}</span>`).join("")}</span><span class="bb-bars__value">×</span></li>`;
    for (const r of rows) {
      h += `<li class="st${r.s.ab === state.ab ? " is-focus" : ""}" data-ab="${r.s.ab}" title="${r.s.name}: corn ${sig(r.c)} mi, solar ${sig(r.u)} mi">
        <button type="button" class="bb-bars__label">${r.s.name}</button>
        <span class="bb-bars__track" style="--from:${at(r.c)};--to:${at(r.u)}">${grid}<i class="bb-bars__link"></i><i class="bb-bars__to" style="--to:${at(r.c)};--bb-swatch:var(--corn)"></i><i class="bb-bars__to" style="--bb-swatch:var(--sun)"></i></span>
        <span class="bb-bars__value">${nf(r.r)}</span></li>`;
    }
    el.innerHTML = h;
    el.querySelectorAll(".st").forEach((d) => d.addEventListener("click", () => {
      state.ab = d.dataset.ab; sel.value = state.ab; setHash(); render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }));
  }

  // ---------- every car electric: state map with a draggable solar square
  const EV = window.EV_STATES || [];
  const R_EARTH = 6371008.8, M_MI = 1609.344, SQFT_ACRE = 43560, PARKING_SQFT = 162;
  const MW = 960, MH = 600;
  const evS = { ab: EV.some((e) => e.ab === state.ab) ? state.ab : "TX", fleet: "ld", pos: {}, k: 1, t: [0, 0], us: false };
  const evById = Object.fromEntries(EV.map((e) => [e.ab, e]));
  const evSel = $("#evState");
  [...EV].sort((a, b) => a.name.localeCompare(b.name)).forEach((e) => {
    const o = document.createElement("option");
    o.value = e.ab; o.textContent = e.name; evSel.appendChild(o);
  });
  evSel.value = evS.ab;
  evSel.addEventListener("change", () => evSelect(evSel.value));
  document.querySelectorAll("[data-fleet]").forEach((b) => b.addEventListener("click", () => {
    evS.fleet = b.dataset.fleet;
    press("[data-fleet]", (x) => x === b);
    renderEV();
  }));
  $("#evUS").addEventListener("click", () => { evS.us = evS.k > 1.05; if (G) evZoom(true); });
  function evButtons() { $("#evUS").textContent = evS.k > 1.05 ? "Whole country" : `Zoom to ${evById[evS.ab].name}`; }

  function evCalc(e) {
    const m = model({ ...e, corn: { 2023: 0, 2024: 0, 2025: 0 } });
    const f = EPA_CHG / (P.chg / 100); // same wall-plug scaling the car rating gets
    const ldKwh = e.ld * 1e6 * (P.kwh100 / 100) * f;
    const hvKwh = ((e.su + e.bus) * P.kwhSu + e.comb * P.kwhComb) * 1e6 * f;
    const all = evS.fleet === "all";
    const kwh = ldKwh + (all ? hvKwh : 0);
    const acres = kwh / m.wallKwh;
    const miles = (e.ld + (all ? e.su + e.bus + e.comb : 0)) * 1e6;
    return { m, kwh, acres, miles, ldKwh, hvKwh, mwdc: acres * m.dens, genKwh: acres * m.acKwh };
  }

  let G = null; // map pieces once loaded
  const NS = "http://www.w3.org/2000/svg";
  const mk = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); if (parent) parent.appendChild(el); return el; };

  async function evInit() {
    const host = $("#evMap");
    if (!window.d3 || !window.topojson || !EV.length) { host.innerHTML = '<p class="bb-empty">Map libraries did not load.</p>'; return; }
    let us;
    try { us = await (await fetch("https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json")).json(); }
    catch (e) { host.innerHTML = '<p class="bb-empty">Could not load state outlines.</p>'; return; }
    const fc = topojson.feature(us, us.objects.states);
    const want = new Set(EV.map((e) => e.fips));
    fc.features = fc.features.filter((f) => want.has(f.id));
    const proj = d3.geoAlbersUsa().fitExtent([[10, 10], [MW - 10, MH - 10]], fc);
    const path = d3.geoPath(proj);
    const byFips = new Map(fc.features.map((f) => [f.id, f]));

    host.innerHTML = "";
    const svg = mk("svg", { viewBox: `0 0 ${MW} ${MH}`, class: "ev-svg", role: "img", "aria-label": "Map of U.S. states" }, host);
    const zg = mk("g", {}, svg);
    const gStates = mk("g", { class: "ev-states bb-map__areas bb-map__areas--interactive" }, zg);
    const gSun = mk("g", { class: "ev-sun" }, zg); // sunlight overlay, between state fills and roads
    const gRoads = mk("g", { class: "ev-roads bb-map__roads" }, zg);
    // Alaska and Hawaii are insets: their roads get their own group so a zoomed view can hide them
    const inset = (l) => l[0][0] < -129;
    const gRoadsX = mk("g", { class: "ev-roads bb-map__roads" }, zg);
    // each road is drawn twice, casing then line; all the casings go first so crossings stay clean
    for (const part of ["casing", "road"]) for (const [cls, lines] of Object.entries(BASEMAP.roads)) {
      const c = `bb-map__${part}${cls === "i" ? ` bb-map__${part}--i` : ""}`;
      mk("path", { class: c, d: path({ type: "MultiLineString", coordinates: lines.filter((l) => !inset(l)) }) || "" }, gRoads);
      mk("path", { class: c, d: path({ type: "MultiLineString", coordinates: lines.filter(inset) }) || "" }, gRoadsX);
    }
    const selOutline = mk("path", { class: "ev-selline" }, zg);
    const gCities = mk("g", { class: "ev-cities" }, zg);
    const gSq = mk("g", { class: "ev-sq", tabindex: "0", role: "slider", "aria-label": "Solar farm square; arrow keys move it" }, zg);
    const halo = mk("circle", { class: "halo" }, gSq);
    const hit = mk("rect", { class: "hit" }, gSq);
    const rect = mk("rect", { class: "sq" }, gSq);
    const lab = mk("text", { class: "sqlab" }, gSq);
    const gScale = mk("g", { class: "ev-scale" }, svg);

    for (const e of EV) {
      const f = byFips.get(e.fips);
      if (!f) continue;
      e._f = f;
      e._el = mk("path", { d: path(f), "data-ab": e.ab }, gStates);
      mk("title", {}, e._el).textContent = e.name;
      e._b = path.bounds(f);
      e._c = path.centroid(f);
      e._m2 = d3.geoArea(f) * R_EARTH * R_EARTH;
      e._pxPerM = Math.sqrt(path.area(f) / e._m2);
      e._el.addEventListener("click", () => { if (!G.dragged) evSelect(e.ab); });
    }
    const cities = BASEMAP.cities.map(([name, lon, lat, pop, cap]) => { const p = proj([lon, lat]); return p && { name, x: p[0], y: p[1], pop, cap, isl: lon < -129 }; }).filter(Boolean);
    // zoom and pan: pinch, Ctrl/⌘ + scroll, drag the background, or the buttons
    const ctl = document.createElement("div");
    ctl.className = "ev-zoom";
    ctl.innerHTML = '<button type="button" class="bb-btn bb-btn--secondary bb-btn--icon bb-btn--sm" aria-label="Zoom in">+</button><button type="button" class="bb-btn bb-btn--secondary bb-btn--icon bb-btn--sm" aria-label="Zoom out">−</button>';
    host.appendChild(ctl);
    const hint = document.createElement("div");
    hint.className = "ev-wheelhint";
    hint.textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? "Use ⌘ + scroll or pinch to zoom the map" : "Use Ctrl + scroll to zoom the map";
    host.appendChild(hint);
    const zb = d3.zoom().scaleExtent([1, 1000]).translateExtent([[-MW * 0.25, -MH * 0.25], [MW * 1.25, MH * 1.25]])
      .filter((ev) => {
        if (ev.type === "wheel") { if (ev.ctrlKey || ev.metaKey) return true; evWheelHint(); return false; }
        if (ev.type === "touchstart") return ev.touches.length > 1;
        return !ev.button;
      })
      .on("zoom", evOnZoom).on("end", evOnZoomEnd);
    d3.select(svg).call(zb).on("dblclick.zoom", null);
    svg.style.touchAction = "pan-x pan-y"; // one finger scrolls the page, two pinch the map
    G = { svg, zg, zb, hint, gStates, gRoads, gRoadsX, gCities, gSq, halo, hit, rect, lab, gScale, selOutline, cities, path };
    G.proj = proj; G.gSun = gSun; evSunInit(host);
    ctl.children[0].addEventListener("click", () => evZoomBy(2));
    ctl.children[1].addEventListener("click", () => evZoomBy(0.5));
    // the square is dragged, not the map under it
    ["mousedown", "touchstart"].forEach((t) => gSq.addEventListener(t, (ev) => ev.stopPropagation()));

    // dragging
    const pt = svg.createSVGPoint();
    const toMap = (ev) => { pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(zg.getScreenCTM().inverse()); };
    let drag = null;
    gSq.addEventListener("pointerdown", (ev) => {
      const p = toMap(ev), pos = evS.pos[evS.ab];
      drag = { id: ev.pointerId, dx: pos[0] - p.x, dy: pos[1] - p.y };
      gSq.setPointerCapture(ev.pointerId); gSq.classList.add("dragging"); ev.preventDefault();
    });
    gSq.addEventListener("pointermove", (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const p = toMap(ev);
      evMove(p.x + drag.dx, p.y + drag.dy);
    });
    const end = (ev) => { if (drag && ev.pointerId === drag.id) { drag = null; gSq.classList.remove("dragging"); evCities(); G.dragged = true; setTimeout(() => (G.dragged = false), 0); } };
    gSq.addEventListener("pointerup", end);
    gSq.addEventListener("pointercancel", end);
    gSq.addEventListener("keydown", (ev) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (!d) return;
      ev.preventDefault();
      const step = Math.max(G.side / (ev.shiftKey ? 1 : 4), 2 / evS.k);
      const p = evS.pos[evS.ab];
      evMove(p[0] + d[0] * step, p[1] + d[1] * step);
    });

    evSelect(evS.ab, false);
  }

  // point-in-state test in map coordinates, on the drawn outline
  const tp = () => G.svg.createSVGPoint();
  const scrOf = () => (G.svg.getBoundingClientRect().width || MW) / MW; // screen px per viewBox unit
  function inside(e, x, y) { const p = tp(); p.x = x; p.y = y; return e._el.isPointInFill(p); }
  function fits(e, x, y, s) {
    const h = s / 2, n = 4;
    if (!inside(e, x, y)) return false;
    for (let i = 0; i <= n; i++) {
      const t = -h + (s * i) / n;
      if (!inside(e, x + t, y - h) || !inside(e, x + t, y + h) || !inside(e, x - h, y + t) || !inside(e, x + h, y + t)) return false;
    }
    return true;
  }
  function nearestFit(e, x0, y0, s) {
    if (fits(e, x0, y0, s)) return [x0, y0];
    const [[bx0, by0], [bx1, by1]] = e._b;
    const step = Math.max(s / 3, Math.max(bx1 - bx0, by1 - by0) / 80);
    const cand = [];
    for (let x = bx0 + s / 2; x <= bx1 - s / 2; x += step)
      for (let y = by0 + s / 2; y <= by1 - s / 2; y += step) cand.push([x, y, (x - x0) ** 2 + (y - y0) ** 2]);
    cand.sort((a, b) => a[2] - b[2]);
    for (const [x, y] of cand) if (fits(e, x, y, s)) return [x, y];
    return null;
  }

  function evMove(x, y) {
    const e = evById[evS.ab], s = G.side, p = evS.pos[evS.ab];
    if (fits(e, x, y, s)) evS.pos[evS.ab] = [x, y];
    else if (fits(e, x, p[1], s)) evS.pos[evS.ab] = [x, p[1]];
    else if (fits(e, p[0], y, s)) evS.pos[evS.ab] = [p[0], y];
    else return;
    evDrawSquare();
  }

  function evSelect(ab, animate = true) {
    if (!evById[ab]) return;
    evS.ab = ab; evSel.value = ab; evS.us = false;
    if (!G) { renderEV(); return; }
    for (const e of EV) if (e._el) e._el.classList.toggle("on", e.ab === ab);
    G.selOutline.setAttribute("d", evById[ab]._el.getAttribute("d"));
    renderEV();
    evZoom(animate);
  }
  // zoomed in, show only the selected side of the inset boundary (AK/HI vs. the lower 48)
  function evInsets() {
    const isl = (ab) => ab === "AK" || ab === "HI";
    const selIsl = isl(evS.ab);
    const zoomed = evS.k > 1.6;
    for (const e of EV) if (e._el) e._el.classList.toggle("off", zoomed && (selIsl ? e.ab !== evS.ab : isl(e.ab)));
    G.gRoads.style.display = zoomed && selIsl ? "none" : "";
    G.gRoadsX.style.display = zoomed && !selIsl ? "none" : "";
  }
  function evFollow(ab) { if (evById[ab] && ab !== evS.ab) evSelect(ab); }

  function evTarget() {
    if (evS.us) return { k: 1, t: [0, 0] };
    const [[x0, y0], [x1, y1]] = evById[evS.ab]._b;
    const k = Math.min(0.86 * MW / (x1 - x0), 0.86 * MH / (y1 - y0), 150);
    return { k, t: [MW / 2 - k * (x0 + x1) / 2, MH / 2 - k * (y0 + y1) / 2] };
  }
  function evZoom(animate) {
    const to = evTarget();
    const tr = d3.zoomIdentity.translate(to.t[0], to.t[1]).scale(to.k);
    const sv = d3.select(G.svg).interrupt();
    if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) sv.call(G.zb.transform, tr);
    else sv.transition().duration(1000).ease(d3.easeCubicInOut).call(G.zb.transform, tr);
  }
  function evZoomBy(f) {
    d3.select(G.svg).interrupt().transition().duration(300).call(G.zb.scaleBy, f);
  }
  function evOnZoom(ev) {
    const { k, x, y } = ev.transform;
    evS.k = k; evS.t = [x, y];
    G.zg.setAttribute("transform", `translate(${x},${y}) scale(${k})`);
    evScaleDraw(); evDrawSquare(); evCitySize();
  }
  function evOnZoomEnd() {
    evS.us = evS.k < 1.05;
    evInsets(); evButtons(); evCities(); evSunRender();
  }
  let hintT;
  function evWheelHint() {
    const h = G.hint;
    h.classList.add("show");
    clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove("show"), 1400);
  }

  // city dots and labels: largest first in view, the selected state's cities favored, no overlaps
  function evCities() {
    const g = G.gCities, k = evS.k, [tx, ty] = evS.t, sc = scrOf(), u = 1 / (k * sc), e = evById[evS.ab];
    g.textContent = "";
    G.cityNodes = [];
    const vx0 = -tx / k, vy0 = -ty / k, vx1 = (MW - tx) / k, vy1 = (MH - ty) / k;
    const zoomed = k > 1.6, selIsl = evS.ab === "AK" || evS.ab === "HI";
    const cand = G.cities
      .filter((c) => c.x > vx0 && c.x < vx1 && c.y > vy0 && c.y < vy1 && !(zoomed && c.isl !== selIsl))
      .map((c) => ({ c, w: inside(e, c.x, c.y) ? c.pop * 4 : c.pop }))
      .sort((a, b) => b.w - a.w);
    const fs = 12.5 * u, r = 2.8 * u;
    const boxes = [];
    const sqp = evS.pos[evS.ab];
    if (sqp) {
      const sh = Math.max(G.side / 2, 11 * u) + 4 * u;
      boxes.push([sqp[0] - 60 * u, sqp[1] - sh - 22 * u, sqp[0] + 60 * u, sqp[1] - sh], [sqp[0] - sh, sqp[1] - sh, sqp[0] + sh, sqp[1] + sh]);
    }
    let n = 0;
    for (const { c } of cand) {
      if (n >= (zoomed ? 16 : 14)) break;
      const w = c.name.length * fs * 0.5;
      const left = c.x + r * 2 + w > vx1 - 4 * u;
      const bx0 = left ? c.x - r * 2 - w : c.x - r, bx1 = left ? c.x + r : c.x + r * 2 + w;
      const bb = [bx0, c.y - fs * 0.7, bx1, c.y + fs * 0.5];
      if (boxes.some((b) => bb[0] < b[2] && bb[2] > b[0] && bb[1] < b[3] && bb[3] > b[1])) continue;
      boxes.push(bb); n++;
      const dot = mk("circle", { cx: c.x, cy: c.y, r: c.cap ? r * 1.25 : r, class: c.cap ? "cap" : "" }, g);
      const t = mk("text", { x: left ? c.x - r * 2 : c.x + r * 2, y: c.y + fs * 0.35, "font-size": fs, "text-anchor": left ? "end" : "start" }, g);
      t.textContent = c.name;
      G.cityNodes.push({ c, dot, t, left });
    }
  }
  // keep labels the same size on screen while zooming; positions are re-laid out when the zoom ends
  function evCitySize() {
    if (!G.cityNodes) return;
    const u = 1 / (evS.k * scrOf()), fs = 12.5 * u, r = 2.8 * u;
    for (const { c, dot, t, left } of G.cityNodes) {
      dot.setAttribute("r", c.cap ? r * 1.25 : r);
      t.setAttribute("font-size", fs);
      t.setAttribute("x", left ? c.x - r * 2 : c.x + r * 2);
      t.setAttribute("y", c.y + fs * 0.35);
    }
  }

  function evScaleDraw() {
    const g = G.gScale, e = evById[evS.ab];
    g.textContent = "";
    const perMi = e._pxPerM * M_MI * evS.k; // viewBox units per mile at this zoom
    const sc = scrOf(), want = Math.min(110 / sc, 260) / perMi;
    const p = Math.pow(10, Math.floor(Math.log10(want)));
    const mi = [1, 2, 5, 10].map((m) => m * p).filter((v) => v <= want).pop() || p;
    const w = mi * perMi, x = 12 / sc, y = MH - 12 / sc;
    mk("path", { d: `M${x},${y - 6}V${y}H${x + w}V${y - 6}` }, g);
    mk("text", { x: x + w + 6 / sc, y: y, "font-size": 12 / sc }, g).textContent = `${nf(mi)} mi${evS.us ? ` (at ${e.name}'s scale)` : ""}`;
  }

  function evDrawSquare() {
    if (!G) return;
    const e = evById[evS.ab], s = G.side, p = evS.pos[evS.ab], k = evS.k;
    if (!p) return;
    const scr = scrOf();
    const onScreen = s * k * scr;
    const hs = Math.max(s, 40 / (k * scr));
    G.rect.setAttribute("x", p[0] - s / 2); G.rect.setAttribute("y", p[1] - s / 2);
    G.rect.setAttribute("width", s); G.rect.setAttribute("height", s);
    G.hit.setAttribute("x", p[0] - hs / 2); G.hit.setAttribute("y", p[1] - hs / 2);
    G.hit.setAttribute("width", hs); G.hit.setAttribute("height", hs);
    G.halo.setAttribute("cx", p[0]); G.halo.setAttribute("cy", p[1]);
    G.halo.setAttribute("r", Math.max(s * 0.72, 11 / (k * scr)));
    G.halo.style.display = onScreen < 16 ? "" : "none";
    const fs = 13 / (k * scr);
    G.lab.setAttribute("font-size", fs);
    G.lab.setAttribute("x", p[0]);
    G.lab.setAttribute("y", p[1] - Math.max(s / 2, 11 / (k * scr)) - 6 / (k * scr));
    G.lab.textContent = `${sig(G.acres)} acres`;
    G.gSq.setAttribute("aria-valuetext", `${sig(G.acres)} acres in ${e.name}`);
    evSunNote();
  }

  function renderEV() {
    const e = evById[evS.ab];
    if (!e) return;
    const c = evCalc(e);
    const sqMi = (c.acres * ACRE_M2) / (M_MI * M_MI);
    const sideMi = Math.sqrt(sqMi);
    const share = e._m2 ? (c.acres * ACRE_M2) / e._m2 : null;
    const perVeh = (c.acres * SQFT_ACRE) / e.reg;
    const twh = c.kwh / 1e9;
    const corn = STATES.find((s) => s.ab === e.ab);
    let cornTxt = "";
    if (corn) {
      const cm = model(corn);
      cornTxt = `<div class="bb-alert--plain">The same ${sig(c.acres)} acres in ${e.name} corn ethanol would drive <b>${pct((c.acres * cm.cornMiles) / c.miles)}</b> of those miles in gasoline cars.</div>`;
    }
    const all = evS.fleet === "all";
    const extrap = e.src === "extrap" ? ` Solar yield here is extrapolated below the irradiance range the model was calibrated on, so treat it as approximate.` : "";
    $("#evSide").innerHTML = `
      <h3>${e.name}</h3>
      <div class="big">${sqMi >= 100 ? nf(sqMi) : nf(sqMi, 1)}<span class="bb-stat__unit"> sq mi</span></div>
      <div class="unit">of solar farm, a square <b>${nf(sideMi, sideMi < 10 ? 1 : 0)} miles</b> on a side</div>
      ${share != null ? `<div class="bb-sharebar bb-sharebar--thin"><span style="--v:${Math.max(0.006, Math.min(1, share))};--bb-swatch:var(--sun)"></span></div><div class="bb-sharebar__labels"><b>${share >= 1e-4 ? pct(share) : nf(share * 100, 3) + "%"}</b> <span>of ${e.name}'s area</span></div>` : ""}
      <dl class="bb-kv bb-kv--ruled">
        <div><dt>Miles driven, 2024</dt><dd>${nf(e.vmt / 1e3, 1)}B</dd></div>
        <div><dt>${all ? "All vehicles counted" : "Cars, SUVs, pickups"}</dt><dd>${nf(c.miles / 1e9, 1)}B mi${all ? "" : ` (${pct(e.ld / e.vmt)})`}</dd></div>
        <div><dt>Electricity at the plug</dt><dd>${nf(twh, twh < 10 ? 2 : 1)} TWh</dd></div>
        <div><dt>Solar panels needed</dt><dd>${nf(c.mwdc / 1000, c.mwdc < 1e4 ? 2 : 1)} GWdc</dd></div>
        <div><dt>Land</dt><dd>${sig(c.acres)} acres</dd></div>
        <div><dt>Registered vehicles</dt><dd>${sig(e.reg)}</dd></div>
        <div><dt>Land per vehicle</dt><dd>${nf(perVeh)} sq ft</dd></div>
      </dl>
      <div class="bb-alert--plain bb-alert--paintbrush">About <b>${nf(perVeh / PARKING_SQFT, 1)} parking spaces</b> of panels per registered vehicle${all ? ", trucks included" : ""}.</div>
      ${cornTxt}`;
    $("#evNotes").textContent =
      `Miles are every vehicle-mile on public roads in the state (FHWA VM-2), so they include visitors and through traffic and miss residents' out-of-state driving. ` +
      `Vehicle mix is FHWA VM-4, by road type. Cars and light trucks use the EV rating in the assumptions (${P.kwh100} kWh/100 mi); trucks and buses use ${nf(P.kwhSu, 2)} and ${nf(P.kwhComb, 2)} kWh/mi. ` +
      `Land uses ${state.mount === "trk" ? "single-axis tracking" : "fixed tilt"} at ${nf(c.m.dens, 2)} MWdc per acre and ${nf(c.m.yld)} kWh per kW in ${e.name}, through the same grid, storage and charging losses as above. ` +
      `The square's size is true to scale on the map; state area is measured from the outline.${extrap}`;
    if (!G || !e._el) return;
    G.acres = c.acres;
    G.side = Math.sqrt(c.acres * ACRE_M2) * e._pxPerM;
    const prev = evS.pos[evS.ab];
    const start = prev || (inside(e, e._c[0], e._c[1]) ? e._c : [(e._b[0][0] + e._b[1][0]) / 2, (e._b[0][1] + e._b[1][1]) / 2]);
    evS.pos[evS.ab] = nearestFit(e, start[0], start[1], G.side) || start;
    evDrawSquare();
    evScaleDraw();
  }

  // ---------- sunlight overlay: NSRDB long-term average GHI on a 0.04° (~4 km) grid, via EU JRC PVGIS
  const SUN = window.SUN_GRID;
  const sunS = { on: false, ready: false, grids: {}, url: null, job: 0 };
  const W2KWH = 24 / 1000; // average W/m2 (day and night) -> kWh/m2/day
  // the map's own color scale, the same in both themes: cloudy gray-blue to desert red
  const SUN_STOPS = [[2.5, "#a9b9cd"], [3.3, "#dcdccb"], [4.0, "#f2d47c"], [4.7, "#f3ad44"], [5.3, "#e57c2e"], [5.9, "#c84d22"], [6.5, "#9c3119"]];
  const SUN_LUT = (() => {
    if (!SUN || !window.d3) return null;
    const sc = d3.scaleLinear().domain(SUN_STOPS.map((s) => s[0])).range(SUN_STOPS.map((s) => s[1])).clamp(true);
    return Array.from({ length: 256 }, (_, v) => { const c = d3.rgb(sc((v + SUN.offset) * W2KWH)); return [c.r, c.g, c.b]; });
  })();

  // W/m2 at a point, bilinear between grid cell centers (nearest cell at coast and nodata edges)
  function sunAt(lon, lat) {
    for (const r of SUN.regions) {
      const g = sunS.grids[r.name];
      if (!g) continue;
      const fx = (lon - r.west) / r.cell - 0.5, fy = (r.north - lat) / r.cell - 0.5;
      if (fx < -0.5 || fy < -0.5 || fx > r.cols - 0.5 || fy > r.rows - 0.5) continue;
      const x0 = Math.max(0, Math.floor(fx)), y0 = Math.max(0, Math.floor(fy));
      const x1 = Math.min(r.cols - 1, x0 + 1), y1 = Math.min(r.rows - 1, y0 + 1);
      const a = g[y0 * r.cols + x0], b = g[y0 * r.cols + x1], c = g[y1 * r.cols + x0], d = g[y1 * r.cols + x1];
      if (a && b && c && d) {
        const tx = Math.min(1, Math.max(0, fx - x0)), ty = Math.min(1, Math.max(0, fy - y0));
        return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty + SUN.offset;
      }
      const v = g[Math.min(r.rows - 1, Math.max(0, Math.round(fy))) * r.cols + Math.min(r.cols - 1, Math.max(0, Math.round(fx)))];
      return v ? v + SUN.offset : null;
    }
    return null;
  }

  function evSunInit(host) {
    if (!SUN || !SUN_LUT) return;
    const defs = mk("defs", {}, G.svg);
    const clip = mk("clipPath", { id: "evSunClip" }, defs);
    mk("path", { d: EV.filter((e) => e._el).map((e) => e._el.getAttribute("d")).join("") }, clip);
    G.sunImg = mk("image", { "clip-path": "url(#evSunClip)", preserveAspectRatio: "none", class: "ev-sunimg" }, G.gSun);
    G.sunImg.style.display = "none";

    const box = document.createElement("div");
    box.className = "ev-sunbox";
    const ticks = [3, 4, 5, 6];
    const lo = SUN_STOPS[0][0], hi = SUN_STOPS[SUN_STOPS.length - 1][0];
    box.innerHTML = `<label class="bb-choice"><input type="checkbox" id="evSunOn"><span class="bb-choice__text"> Sunlight</span></label>
      <div class="ev-sunleg" hidden>
        <div class="bar" style="background:linear-gradient(90deg,${SUN_STOPS.map(([v, c]) => `${c} ${((v - lo) / (hi - lo)) * 100}%`).join(",")})"></div>
        <div class="tk">${ticks.map((t) => `<span style="left:${((t - lo) / (hi - lo)) * 100}%">${t}</span>`).join("")}</div>
        <div>kWh/m² per day, NSRDB 2005–15</div>
      </div>`;
    host.after(box);
    const cb = box.querySelector("input"), leg = box.querySelector(".ev-sunleg");
    cb.addEventListener("change", () => { sunS.on = cb.checked; leg.hidden = !cb.checked; G.svg.classList.toggle("sun-on", cb.checked); evSunRender(); });

    // readout under the pointer
    const tip = $("#tip");
    G.svg.addEventListener("pointermove", (ev) => {
      if (!sunS.on || !sunS.ready || ev.buttons || !(ev.target.dataset && ev.target.dataset.ab)) { tip.hidden = true; return; }
      const p = G.svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
      const m = p.matrixTransform(G.zg.getScreenCTM().inverse());
      const ll = G.proj.invert([m.x, m.y]);
      const w = ll && sunAt(ll[0], ll[1]);
      if (w == null) { tip.hidden = true; return; }
      tip.innerHTML = `<p class="bb-tip__title">${nf(w * W2KWH, 2)} kWh/m²/day · ${nf(w * 8.766)} kWh/m²/yr</p><p class="bb-tip__row">${evById[ev.target.dataset.ab].name}</p>`;
      tip.hidden = false;
      tip.style.left = Math.min(innerWidth - 270, ev.clientX + 14) + "px";
      tip.style.top = ev.clientY + 14 + "px";
    });
    G.svg.addEventListener("pointerleave", () => (tip.hidden = true));

    Promise.all(SUN.regions.map((r) => new Promise((ok, bad) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement("canvas"); c.width = r.cols; c.height = r.rows;
        const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, r.cols, r.rows).data, g = new Uint8Array(r.cols * r.rows);
        for (let i = 0; i < g.length; i++) g[i] = d[i * 4];
        sunS.grids[r.name] = g; ok();
      };
      im.onerror = bad;
      im.src = r.src;
    }))).then(() => { sunS.ready = true; evSunRender(); evSunNote(); }, () => { box.querySelector("label").textContent = "Sunlight data did not load"; });
  }

  // paint the visible part of the map into a canvas at screen resolution; redone after each zoom or pan
  function evSunRender() {
    if (!G || !G.sunImg) return;
    $("#tip").hidden = true;
    if (!sunS.on || !sunS.ready) { G.sunImg.style.display = "none"; return; }
    const job = ++sunS.job;
    const rc = G.svg.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.max(1, Math.round(rc.width * dpr)), H = Math.max(1, Math.round(rc.height * dpr));
    const k = evS.k, [tx, ty] = evS.t;
    const x0 = -tx / k, y0 = -ty / k, vw = MW / k, vh = MH / k;
    const zoomed = k > 1.6, selIsl = evS.ab === "AK" || evS.ab === "HI";
    // invert the projection on a coarse lattice and interpolate lon/lat between (the projection is smooth)
    const S = 4, LW = Math.ceil(W / S) + 1, LH = Math.ceil(H / S) + 1;
    const lon = new Float32Array(LW * LH), lat = new Float32Array(LW * LH), ok = new Uint8Array(LW * LH);
    for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
      const ll = G.proj.invert([x0 + ((i * S) / W) * vw, y0 + ((j * S) / H) * vh]);
      const o = j * LW + i;
      if (ll && isFinite(ll[0])) { lon[o] = ll[0]; lat[o] = ll[1]; ok[o] = 1; }
    }
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d"), img = ctx.createImageData(W, H), px = img.data;
    for (let y = 0; y < H; y++) {
      const j = Math.floor(y / S), fy = (y - j * S) / S;
      for (let x = 0; x < W; x++) {
        const i = Math.floor(x / S), fx = (x - i * S) / S, o = j * LW + i;
        if (!(ok[o] && ok[o + 1] && ok[o + LW] && ok[o + LW + 1])) continue;
        const ln = (lon[o] * (1 - fx) + lon[o + 1] * fx) * (1 - fy) + (lon[o + LW] * (1 - fx) + lon[o + LW + 1] * fx) * fy;
        const lt = (lat[o] * (1 - fx) + lat[o + 1] * fx) * (1 - fy) + (lat[o + LW] * (1 - fx) + lat[o + LW + 1] * fx) * fy;
        if (zoomed && (ln < -129) !== selIsl) continue;
        const w = sunAt(ln, lt);
        if (w == null) continue;
        const c = SUN_LUT[Math.max(0, Math.min(255, Math.round(w - SUN.offset)))], p = (y * W + x) * 4;
        px[p] = c[0]; px[p + 1] = c[1]; px[p + 2] = c[2]; px[p + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    cv.toBlob((blob) => {
      if (job !== sunS.job || !blob) return;
      if (sunS.url) URL.revokeObjectURL(sunS.url);
      sunS.url = URL.createObjectURL(blob);
      const im = G.sunImg;
      im.setAttribute("href", sunS.url);
      im.setAttribute("x", x0); im.setAttribute("y", y0); im.setAttribute("width", vw); im.setAttribute("height", vh);
      im.style.display = "";
    });
  }

  // average sunlight under the square, sampled 7 x 7 across it
  function evSunNote() {
    const side = $("#evSide");
    if (!side || !G || !sunS.ready) return;
    const p = evS.pos[evS.ab], h = (G.side || 0) / 2;
    if (!p) return;
    let t = 0, n = 0;
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
      const ll = G.proj.invert([p[0] - h + (i / 6) * 2 * h, p[1] - h + (j / 6) * 2 * h]);
      const w = ll && sunAt(ll[0], ll[1]);
      if (w != null) { t += w; n++; }
    }
    let el = side.querySelector(".ev-sunnote");
    if (!el) { el = document.createElement("div"); el.className = "ev-sunnote bb-alert--plain bb-alert--neutral"; side.appendChild(el); }
    const html = n ? `Sunlight under the square: <b>${nf((t / n) * W2KWH, 2)} kWh/m²</b> a day (${nf((t / n) * 8.766)} a year), NSRDB 2005–15 average. Drag it to compare places; the acreage uses one solar yield for the whole state.`
      : "No NSRDB sunlight data here: the grid stops at 60°N.";
    if (el.innerHTML !== html) el.innerHTML = html;
  }

  evInit();

  renderArt();
  let rz;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { render(); if (G) evCities(); }, 150); });
  render();
})();

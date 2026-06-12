const svg = document.getElementById("map");
const main = document.querySelector("main");
const panelShell = document.getElementById("panel");
const panel = document.getElementById("world-card");
const searchInput = document.getElementById("search");
const toggleRoute = document.getElementById("toggle-route");
const toggleUwp = document.getElementById("toggle-uwp");
const resetBtn = document.getElementById("reset-view");

const NS = "http://www.w3.org/2000/svg";
const SQRT3 = Math.sqrt(3);
const HEX_R = 36;
const HEX_W = SQRT3 * HEX_R;
const HEX_H = 2 * HEX_R;
const SECTOR_W = 32;
const SECTOR_H = 40;

const UWP_STARPORTS = {
  A: "Excellent: refined fuel, annual maintenance, shipyard, major repairs",
  B: "Good: refined fuel, annual maintenance, shipyard",
  C: "Routine: unrefined fuel, basic repairs",
  D: "Poor: unrefined fuel only",
  E: "Frontier: no fuel or repairs",
  X: "No starport"
};

const UWP_ATMOSPHERES = {
  "0": "None",
  "1": "Trace",
  "2": "Very thin, tainted",
  "3": "Very thin",
  "4": "Thin, tainted",
  "5": "Thin",
  "6": "Standard",
  "7": "Standard, tainted",
  "8": "Dense",
  "9": "Dense, tainted",
  A: "Exotic",
  B: "Corrosive",
  C: "Insidious",
  D: "Dense, high-pressure",
  E: "Thin, low-pressure",
  F: "Unusual"
};

const UWP_GOVERNMENTS = {
  "0": "None",
  "1": "Company/corporation",
  "2": "Participating democracy",
  "3": "Self-perpetuating oligarchy",
  "4": "Representative democracy",
  "5": "Feudal technocracy",
  "6": "Captive government/colony",
  "7": "Balkanisation",
  "8": "Civil service bureaucracy",
  "9": "Impersonal bureaucracy",
  A: "Charismatic dictator",
  B: "Non-charismatic leader",
  C: "Charismatic oligarchy",
  D: "Religious dictatorship",
  E: "Religious autocracy",
  F: "Totalitarian oligarchy"
};

const REMARK_KEYS = {
  Ag: "Agricultural",
  An: "Ancient site",
  As: "Asteroid belt",
  Ba: "Barren",
  Cp: "Subsector capital",
  Cs: "Sector capital",
  Cx: "Capital",
  Da: "Dangerous",
  De: "Desert",
  Di: "Dieback world",
  Fl: "Fluid oceans",
  Fo: "Forbidden",
  Fr: "Frozen",
  Ga: "Garden world",
  Hi: "High population",
  Ht: "High technology",
  Ic: "Ice-capped",
  In: "Industrial",
  Lo: "Low population",
  Lt: "Low technology",
  Na: "Non-agricultural",
  Ni: "Non-industrial",
  Po: "Poor",
  Pz: "Puzzle world",
  Re: "Reserve",
  Ri: "Rich",
  Rs: "Research station",
  Sa: "Satellite",
  Va: "Vacuum world",
  Wa: "Water world"
};

function hexValue(ch) {
  if (!ch) return NaN;
  const value = parseInt(String(ch).toUpperCase(), 36);
  return Number.isFinite(value) ? value : NaN;
}

function codeDescription(code, table, fallback = "") {
  const key = String(code || "").toUpperCase();
  return table[key] || fallback || "Unlisted/special code";
}

function formatUwpGravity(code) {
  const n = hexValue(code);
  if (!Number.isFinite(n)) return "unknown gravity";
  if (n === 0) return "negligible/microgravity";
  if (n <= 10) return `about ${(n / 8).toFixed(2).replace(/\.00$/, "")} G`;
  return "special gravity";
}

function formatUwpSize(code) {
  const n = hexValue(code);
  if (!Number.isFinite(n)) return "Unknown";
  if (n === 0) return "Asteroid/no main world body; negligible/microgravity";
  if (n <= 10) return `About ${n * 1600} km diameter; ${formatUwpGravity(code)} assuming Earth-like density`;
  return "Very large/special size code";
}

function formatUwpHydro(code) {
  const n = hexValue(code);
  if (!Number.isFinite(n)) return "Unknown";
  if (n === 0) return "0% surface water";
  if (n <= 10) return `${n * 10}% surface water`;
  return "Special hydrographics code";
}

function formatUwpPopulation(code) {
  const n = hexValue(code);
  if (!Number.isFinite(n)) return "Unknown";
  if (n === 0) return "No permanent population";
  if (n <= 12) return `Population exponent ${n}: roughly 10^${n} inhabitants`;
  return "Very high/special population code";
}

function formatUwpLaw(code) {
  const n = hexValue(code);
  if (!Number.isFinite(n)) return "Unknown";
  if (n === 0) return "No prohibitions";
  if (n <= 4) return `Low law level ${n}`;
  if (n <= 8) return `Medium/high law level ${n}`;
  return `Extreme law level ${n}`;
}

function formatUwpTech(code) {
  const n = hexValue(code);
  if (!Number.isFinite(n)) return "Unknown";
  return `Tech level ${String(code).toUpperCase()} (${n})`;
}

function decodeUwp(uwp) {
  const value = String(uwp || "").trim().toUpperCase();
  const match = value.match(/^([A-EX])([0-9A-F])([0-9A-F])([0-9A-F])([0-9A-F])([0-9A-F])([0-9A-F])-([0-9A-Z])$/);
  if (!match) return "<p>UWP format not recognised.</p>";
  const [, starport, size, atmosphere, hydro, population, government, law, tech] = match;
  const rows = [
    ["Starport", starport, codeDescription(starport, UWP_STARPORTS)],
    ["Size", size, formatUwpSize(size)],
    ["Atmosphere", atmosphere, codeDescription(atmosphere, UWP_ATMOSPHERES)],
    ["Hydrographics", hydro, formatUwpHydro(hydro)],
    ["Population", population, formatUwpPopulation(population)],
    ["Government", government, codeDescription(government, UWP_GOVERNMENTS)],
    ["Law level", law, formatUwpLaw(law)],
    ["Tech level", tech, formatUwpTech(tech)],
  ];
  return `<table class="decode-table">${rows.map(([field, code, meaning]) => `
    <tr><th>${escapeHtml(field)}</th><td><code>${escapeHtml(code)}</code></td><td>${escapeHtml(meaning)}</td></tr>
  `).join("")}</table>`;
}

function decodeRemarks(remarks) {
  const value = String(remarks || "").trim();
  if (!value) return "<p>No remarks listed.</p>";
  const tokens = value.split(/\s+/).filter(Boolean);
  const rows = tokens.map(token => {
    let meaning = REMARK_KEYS[token];
    if (!meaning && /^\(.*\)$/.test(token)) meaning = "Sophont population marker";
    if (!meaning && /^\[.*\]$/.test(token)) meaning = "Extinct/native sophont marker";
    if (!meaning && /^O:/.test(token)) meaning = "Owned by another world";
    if (!meaning && /^C:/.test(token)) meaning = "Colony of another world";
    if (!meaning && /^\{.*\}$/.test(token)) meaning = "Economic extension";
    if (!meaning && /^\(.*\)$/.test(token)) meaning = "Cultural extension";
    if (!meaning) meaning = "Unlisted/special TravellerMap remark";
    return `<tr><td><code>${escapeHtml(token)}</code></td><td>${escapeHtml(meaning)}</td></tr>`;
  }).join("");
  return `<table class="decode-table"><tr><th>Code</th><th>Meaning</th></tr>${rows}</table>`;
}


function closeInlineHelp(except = null) {
  for (const help of document.querySelectorAll(".inline-help[open]")) {
    if (help !== except) help.removeAttribute("open");
  }
}

function setupInlineHelpClose() {
  document.addEventListener("click", ev => {
    const help = ev.target.closest?.(".inline-help");
    if (help) {
      closeInlineHelp(help);
      return;
    }
    closeInlineHelp();
  });

  document.addEventListener("keydown", ev => {
    if (ev.key === "Escape") closeInlineHelp();
  });
}

function inlineHelp(title, html) {
  return `
    <details class="inline-help">
      <summary aria-label="Show ${escapeHtml(title)} key">?</summary>
      <div class="help-popover">
        <h3>${escapeHtml(title)}</h3>
        ${html}
      </div>
    </details>
  `;
}

let atlas = null;
let view = { x: 0, y: 0, scale: 1 };
let rootGroup, routeGroup, uwpGroup, worldsGroup;
let isPanning = false;
let startPan = null;

function el(name, attrs = {}, parent = null) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

function worldXY(world) {
  const hx = parseInt(world.hex.slice(0, 2), 10);
  const hy = parseInt(world.hex.slice(2), 10);
  const sx = Number.isFinite(world.sector_x) ? world.sector_x : 0;
  const sy = Number.isFinite(world.sector_y) ? world.sector_y : 0;
  const gx = sx * SECTOR_W + hx;
  const gy = sy * SECTOR_H + hy;
  const x = (gx - 1) * HEX_R * 1.5;
  const y = (gy - 1) * HEX_W + (gx % 2 === 0 ? HEX_W * 0.5 : 0);
  return { x, y };
}

function hexPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 180 * (60 * i);
    pts.push(`${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`);
  }
  return pts.join(" ");
}

function applyView() {
  rootGroup.setAttribute("transform", `translate(${view.x} ${view.y}) scale(${view.scale})`);
}

function clientPointToMap(clientX, clientY) {
  const point = new DOMPoint(clientX, clientY);
  return point.matrixTransform(rootGroup.getScreenCTM().inverse());
}

function svgViewportCenter() {
  const rect = svg.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function render() {
  svg.innerHTML = "";
  rootGroup = el("g", {}, svg);
  const hexGroup = el("g", {}, rootGroup);
  routeGroup = el("g", {}, rootGroup);
  worldsGroup = el("g", {}, rootGroup);
  uwpGroup = el("g", {}, rootGroup);

  const worlds = atlas.worlds;
  const coords = worlds.map(worldXY);
  const maxX = Math.max(...coords.map(c => c.x)) + HEX_R * 2;
  const maxY = Math.max(...coords.map(c => c.y)) + HEX_R * 2;
  const minX = Math.min(...coords.map(c => c.x)) - HEX_R * 2;
  const minY = Math.min(...coords.map(c => c.y)) - HEX_R * 2;

  svg.setAttribute("viewBox", `${minX} ${minY} ${maxX - minX} ${maxY - minY}`);

  if (atlas.map.show_hexes) {
    const seen = new Set();
    for (const w of worlds) {
      const hx = parseInt(w.hex.slice(0, 2), 10);
      const hy = parseInt(w.hex.slice(2), 10);
      const sx = Number.isFinite(w.sector_x) ? w.sector_x : 0;
      const sy = Number.isFinite(w.sector_y) ? w.sector_y : 0;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const key = `${sx * SECTOR_W + hx + dx}:${sy * SECTOR_H + hy + dy}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const fake = {
            sector_x: sx,
            sector_y: sy,
            hex: String(hx + dx).padStart(2, "0") + String(hy + dy).padStart(2, "0"),
          };
          const { x, y } = worldXY(fake);
          el("polygon", { class: "hex", points: hexPoints(x, y, HEX_R) }, hexGroup);
        }
      }
    }
  }

  drawRoute();

  for (const w of worlds) {
    const { x, y } = worldXY(w);
    const status = w.status || "";
    const noteClass = w.has_note ? "has-note" : "no-note";
    const dot = el("circle", {
      class: `world-dot ${status} ${noteClass}`,
      cx: x,
      cy: y,
      r: w.has_note ? 8 : 6,
      tabindex: 0,
    }, worldsGroup);
    dot.setAttribute("aria-label", `${w.name} ${w.uwp || ""}`.trim());
    dot.addEventListener("click", () => showWorld(w));
    dot.addEventListener("keydown", ev => { if (ev.key === "Enter") showWorld(w); });

    if (atlas.map.show_names) {
      el("text", { class: "world-label", x, y: y - 12 }, worldsGroup).textContent = w.name;
    }
    if (atlas.map.show_uwp) {
      el("text", { class: "world-uwp", x, y: y + 20 }, uwpGroup).textContent = w.uwp || "";
    }
  }

  applyView();
}

function drawRoute() {
  const route = atlas.campaign?.route || [];
  if (!route.length) return;
  const byName = new Map(atlas.worlds.map(w => [w.name.toLowerCase(), w]));
  const pts = [];
  for (const name of route) {
    const w = byName.get(name.toLowerCase());
    if (w) {
      const { x, y } = worldXY(w);
      pts.push(`${x},${y}`);
    }
  }
  if (pts.length >= 2) {
    el("polyline", { class: "route-line", points: pts.join(" ") }, routeGroup);
  }
}

function showWorld(w) {
  const tags = (w.tags || []).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join(" ");

  main.classList.remove("panel-closed");
  panelShell.hidden = false;
  panel.innerHTML = `
    <h2>${escapeHtml(w.name)}</h2>
    <div class="meta">
      <div><strong>Sector:</strong> ${escapeHtml(w.sector || "")}</div>
      <div><strong>Hex:</strong> ${escapeHtml(w.hex || "")}</div>
      <div class="meta-line"><strong>UWP:</strong> ${escapeHtml(w.uwp || "")} ${inlineHelp("UWP key", decodeUwp(w.uwp))}</div>
      <div class="meta-line"><strong>Remarks:</strong> ${escapeHtml(w.remarks || "")} ${inlineHelp("Remarks key", decodeRemarks(w.remarks))}</div>
      <div><strong>Zone:</strong> ${escapeHtml(w.zone || "")}</div>
      <div><strong>Allegiance:</strong> ${escapeHtml(w.allegiance || "")}</div>
      ${w.note_file ? `<div><strong>Notes:</strong> ${escapeHtml(w.note_file)}</div>` : ""}
      <div>${tags}</div>
    </div>
    <div class="note">${w.note_html || ""}</div>
  `;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function filterWorlds(q) {
  q = q.trim().toLowerCase();
  for (const node of worldsGroup.querySelectorAll(".world-dot")) node.classList.remove("hidden");
  if (!q) return;
  const dots = [...worldsGroup.querySelectorAll(".world-dot")];
  atlas.worlds.forEach((w, i) => {
    const hay = [
      w.name, w.hex, w.uwp, w.remarks, w.sector, w.status,
      ...(w.tags || [])
    ].join(" ").toLowerCase();
    if (!hay.includes(q)) dots[i].classList.add("hidden");
  });
}

function setupPanZoom() {
  svg.addEventListener("wheel", ev => {
    ev.preventDefault();
    const factor = ev.deltaY < 0 ? 1.12 : 0.89;
    const center = svgViewportCenter();
    const before = clientPointToMap(center.x, center.y);
    view.scale = Math.max(0.35, Math.min(5, view.scale * factor));
    applyView();
    const after = clientPointToMap(center.x, center.y);
    view.x += view.scale * (after.x - before.x);
    view.y += view.scale * (after.y - before.y);
    applyView();
  }, { passive: false });

  svg.addEventListener("pointerdown", ev => {
    if (ev.target.classList.contains("world-dot")) return;

    isPanning = true;
    startPan = { x: ev.clientX, y: ev.clientY, vx: view.x, vy: view.y };
    svg.setPointerCapture(ev.pointerId);
  });

  svg.addEventListener("pointermove", ev => {
    if (!isPanning) return;
    view.x = startPan.vx + (ev.clientX - startPan.x);
    view.y = startPan.vy + (ev.clientY - startPan.y);
    applyView();
  });

  svg.addEventListener("pointerup", () => { isPanning = false; });
}

searchInput.addEventListener("input", e => filterWorlds(e.target.value));
toggleRoute.addEventListener("change", e => routeGroup.classList.toggle("hidden", !e.target.checked));
toggleUwp.addEventListener("change", e => uwpGroup.classList.toggle("hidden", !e.target.checked));
resetBtn.addEventListener("click", () => { view = { x: 0, y: 0, scale: 1 }; applyView(); });
document.getElementById("close-panel").addEventListener("click", () => {
  main.classList.add("panel-closed");
  panelShell.hidden = true;
});

fetch("assets/data/atlas.json")
  .then(r => r.json())
  .then(data => {
    atlas = data;
    document.title = atlas.title;
    document.getElementById("site-title").textContent = atlas.title;
    render();
    setupPanZoom();
    setupInlineHelpClose();
  });

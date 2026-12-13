// Builds src/lib/geo/subdivisions.json: the states, provinces and regions of
// India, Brazil, Mexico, Canada, Australia, China, Germany, France, Italy and
// Spain, for the subdivision quizzes. France, Italy and Spain come as smaller
// units (départements, provinces) and are merged into their regions here.
//
// Source: Natural Earth's ne_10m_admin_1_states_provinces.geojson
// (https://github.com/nvkelso/natural-earth-vector, public domain).
//
//   node scripts/build-subdivisions.mjs path/to/ne_10m_admin_1_states_provinces.geojson
//
// Output: TopoJSON with one object per country (IND, BRA, ...), each a
// collection of units whose only property is the English name.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { topology } from "topojson-server";
import { mergeArcs, quantize } from "topojson-client";
import { presimplify, quantile, simplify } from "topojson-simplify";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const input = process.argv[2];
if (!input) {
  console.error("Usage: node scripts/build-subdivisions.mjs <admin-1 geojson>");
  process.exit(1);
}

/** Which Natural Earth countries go into each quiz. Hong Kong and Macau join China. */
const COUNTRIES = {
  IND: ["IND"],
  BRA: ["BRA"],
  MEX: ["MEX"],
  CAN: ["CAN"],
  AUS: ["AUS"],
  CHN: ["CHN", "HKG", "MAC"],
  DEU: ["DEU"],
  FRA: ["FRA"],
  ITA: ["ITA"],
  ESP: ["ESP"],
};

/** Countries whose quiz units are Natural Earth's "region" field, not its units. */
const BY_REGION = new Set(["FRA", "ITA", "ESP"]);

/**
 * France's overseas regions are thousands of kilometres from the mainland, so
 * each is scaled and moved into a box in the Atlantic west of Brittany, like
 * an inset on a printed map. Boxes are [west, south, east, north] in degrees.
 */
const INSETS = {
  "Guyane française": [-11.6, 49.45, -7.4, 50.6],
  Guadeloupe: [-11.6, 48.12, -7.4, 49.27],
  Martinique: [-11.6, 46.79, -7.4, 47.94],
  Réunion: [-11.6, 45.46, -7.4, 46.61],
  Mayotte: [-11.6, 44.13, -7.4, 45.28],
};

/** Every [lon, lat] position in a geometry. */
function positions(geometry) {
  const out = [];
  const walk = (c) => (typeof c[0] === "number" ? out.push(c) : c.forEach(walk));
  walk(geometry.coordinates);
  return out;
}

/**
 * The France map is centred near here. Away from that centre, lines of
 * longitude lean on screen, so a box drawn along them looks tilted; each box
 * and its contents are turned by the opposite amount to sit square.
 */
const MAP_CENTRE = [1.5, 46.5];
const rad = Math.PI / 180;

/** Tilt for a box centred at this longitude, in radians. */
const tiltAt = (lon) => (MAP_CENTRE[0] - lon) * Math.sin(MAP_CENTRE[1] * rad) * rad;

/** From local flat units (east, north, in degrees of latitude) around a box centre to [lon, lat]. */
function fromLocal(bx, by, u, v) {
  const t = tiltAt(bx);
  const ru = u * Math.cos(t) - v * Math.sin(t);
  const rv = u * Math.sin(t) + v * Math.cos(t);
  return [bx + ru / Math.cos(by * rad), by + rv];
}

/** Scale, move and square up a set of geometries into an inset box, keeping their shape. */
function intoBox(geometries, [west, south, east, north]) {
  const pts = geometries.flatMap(positions);
  const lons = pts.map((p) => p[0]);
  const lats = pts.map((p) => p[1]);
  const cx = (Math.min(...lons) + Math.max(...lons)) / 2;
  const cy = (Math.min(...lats) + Math.max(...lats)) / 2;
  // Work in local flat units (degrees of latitude) so shapes are not stretched.
  const w = (Math.max(...lons) - Math.min(...lons)) * Math.cos(cy * rad);
  const h = Math.max(...lats) - Math.min(...lats);
  const bx = (west + east) / 2;
  const by = (south + north) / 2;
  const bw = (east - west) * Math.cos(by * rad);
  const bh = north - south;
  const scale = 0.8 * Math.min(bw / w, bh / h);
  const move = (c) =>
    typeof c[0] === "number"
      ? fromLocal(bx, by, (c[0] - cx) * Math.cos(cy * rad) * scale, (c[1] - cy) * scale)
      : c.map(move);
  return geometries.map((g) => ({ ...g, coordinates: move(g.coordinates) }));
}

/** A box's outline, turned like its contents, as a closed ring of [lon, lat]. */
function boxRing([west, south, east, north]) {
  const bx = (west + east) / 2;
  const by = (south + north) / 2;
  const hw = ((east - west) * Math.cos(by * rad)) / 2;
  const hh = (north - south) / 2;
  const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh], [-hw, -hh]];
  const ring = [];
  for (let i = 0; i < 4; i++) {
    const [u0, v0] = corners[i];
    const [u1, v1] = corners[i + 1];
    for (let k = 0; k < 10; k++) ring.push(fromLocal(bx, by, u0 + ((u1 - u0) * k) / 10, v0 + ((v1 - v0) * k) / 10));
  }
  ring.push(ring[0]);
  return ring.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]);
}

/** Pieces left out: tiny outlying territories and disputed islands. */
const DROP = new Set([
  "Jervis Bay Territory",
  "Lord Howe Island",
  "Macquarie Island",
  "Paracel Islands",
]);

/** Natural Earth name -> the name players will see. */
const RENAME = {
  MEX: { "Distrito Federal": "Mexico City", "México": "State of Mexico" },
  BRA: { "Distrito Federal": "Federal District" },
  CHN: { "Inner Mongol": "Inner Mongolia", Xizang: "Tibet" },
  IND: { "Andaman and Nicobar": "Andaman and Nicobar Islands" },
  DEU: {
    Bayern: "Bavaria",
    Hessen: "Hesse",
    Niedersachsen: "Lower Saxony",
    "Nordrhein-Westfalen": "North Rhine-Westphalia",
    "Rheinland-Pfalz": "Rhineland-Palatinate",
    Sachsen: "Saxony",
    "Sachsen-Anhalt": "Saxony-Anhalt",
    Thüringen: "Thuringia",
  },
  FRA: {
    "Guyane française": "French Guiana",
    "Provence-Alpes-Côte-d'Azur": "Provence-Alpes-Côte d'Azur",
    Occitanie: "Occitania",
    "Bourgogne-Franche-Comté": "Bourgogne-Franche-Comté",
    Bretagne: "Brittany",
    Normandie: "Normandy",
    Corse: "Corsica",
  },
  ITA: {
    "Valle d'Aosta": "Aosta Valley",
    Piemonte: "Piedmont",
    Lombardia: "Lombardy",
    "Trentino-Alto Adige": "Trentino-South Tyrol",
    Toscana: "Tuscany",
    Sardegna: "Sardinia",
  },
  ESP: {
    "Foral de Navarra": "Navarre",
    "País Vasco": "Basque Country",
    Aragón: "Aragon",
    Cataluña: "Catalonia",
    Andalucía: "Andalusia",
    "Castilla y León": "Castile and León",
    Valenciana: "Valencian Community",
    "Canary Is.": "Canary Islands",
    "Islas Baleares": "Balearic Islands",
    "Castilla-La Mancha": "Castile-La Mancha",
  },
};

const data = JSON.parse(readFileSync(input, "utf8"));
const objects = {};
for (const [code, sources] of Object.entries(COUNTRIES)) {
  const features = [];
  for (const f of data.features) {
    const p = f.properties;
    if (!sources.includes(p.adm0_a3) || !p.name || DROP.has(p.name)) continue;
    if (BY_REGION.has(code) && !p.region) continue;
    // Hong Kong's 18 districts become one unit; French, Italian and Spanish
    // départements and provinces join their regions.
    const raw = p.adm0_a3 === "HKG" ? "Hong Kong" : BY_REGION.has(code) ? p.region : p.name;
    const name = RENAME[code]?.[raw] ?? raw;
    features.push({ type: "Feature", properties: { name, raw }, geometry: f.geometry });
  }
  // Move France's overseas regions into their inset boxes.
  if (code === "FRA") {
    for (const [raw, box] of Object.entries(INSETS)) {
      const parts = features.filter((f) => f.properties.raw === raw);
      const moved = intoBox(parts.map((f) => f.geometry), box);
      parts.forEach((f, i) => (f.geometry = moved[i]));
    }
  }
  for (const f of features) delete f.properties.raw;
  objects[code] = { type: "FeatureCollection", features };
}

let topo = topology(objects, 1e6);
topo = presimplify(topo);
// Keep the most important 6% of points: plenty for a country-sized map.
topo = simplify(topo, quantile(topo, 0.94));
topo = quantize(topo, 1e5);

// Merge units that share a name (Hong Kong's districts) into one geometry.
for (const code of Object.keys(objects)) {
  const geometries = topo.objects[code].geometries;
  const byName = new Map();
  for (const g of geometries) {
    const list = byName.get(g.properties.name) ?? [];
    list.push(g);
    byName.set(g.properties.name, list);
  }
  const merged = [];
  for (const [name, list] of byName) {
    if (list.length === 1) {
      merged.push(list[0]);
      continue;
    }
    // Dissolve the shared borders inside the unit, keeping only its outline.
    merged.push({ ...mergeArcs(topo, list), properties: { name } });
  }
  topo.objects[code].geometries = merged;
  const names = merged.map((g) => g.properties.name).sort();
  console.log(code, names.length, names.join(", "));
}

// The inset frames, as closed rings of [lon, lat].
topo.insets = { FRA: Object.values(INSETS).map(boxRing) };

const out = resolve(root, "src/lib/geo/subdivisions.json");
writeFileSync(out, JSON.stringify(topo));
console.log(`Wrote ${out} (${(JSON.stringify(topo).length / 1024).toFixed(0)} KB)`);

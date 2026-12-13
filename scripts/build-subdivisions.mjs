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

/** Overseas regions of France, thousands of kilometres from the mainland: left out. */
const DROP_REGIONS = new Set(["Guyane française", "Martinique", "Guadeloupe", "Réunion", "Mayotte"]);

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
    if (BY_REGION.has(code) && (!p.region || DROP_REGIONS.has(p.region))) continue;
    // Hong Kong's 18 districts become one unit; French, Italian and Spanish
    // départements and provinces join their regions.
    const raw = p.adm0_a3 === "HKG" ? "Hong Kong" : BY_REGION.has(code) ? p.region : p.name;
    const name = RENAME[code]?.[raw] ?? raw;
    features.push({ type: "Feature", properties: { name }, geometry: f.geometry });
  }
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

const out = resolve(root, "src/lib/geo/subdivisions.json");
writeFileSync(out, JSON.stringify(topo));
console.log(`Wrote ${out} (${(JSON.stringify(topo).length / 1024).toFixed(0)} KB)`);

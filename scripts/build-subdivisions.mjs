// Builds src/lib/geo/subdivisions.json: the states and provinces of India,
// Brazil, Mexico, Canada, Australia and China, for the subdivision quizzes.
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
import { quantize } from "topojson-client";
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
};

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
};

const data = JSON.parse(readFileSync(input, "utf8"));
const objects = {};
for (const [code, sources] of Object.entries(COUNTRIES)) {
  const features = [];
  for (const f of data.features) {
    const p = f.properties;
    if (!sources.includes(p.adm0_a3) || !p.name || DROP.has(p.name)) continue;
    // Hong Kong's 18 districts become one unit.
    const name = p.adm0_a3 === "HKG" ? "Hong Kong" : RENAME[code]?.[p.name] ?? p.name;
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
    // Keep the arcs: rebuild as one MultiPolygon of every part's polygons.
    const polygons = list.flatMap((g) => (g.type === "Polygon" ? [g.arcs] : g.type === "MultiPolygon" ? g.arcs : []));
    merged.push({ type: "MultiPolygon", arcs: polygons, properties: { name } });
  }
  topo.objects[code].geometries = merged;
  const names = merged.map((g) => g.properties.name).sort();
  console.log(code, names.length, names.join(", "));
}

const out = resolve(root, "src/lib/geo/subdivisions.json");
writeFileSync(out, JSON.stringify(topo));
console.log(`Wrote ${out} (${(JSON.stringify(topo).length / 1024).toFixed(0)} KB)`);

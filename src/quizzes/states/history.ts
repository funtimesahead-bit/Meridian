import { unitsOn } from "@/learn/europe-history/borders";
import type { Feature, MultiPolygon, Polygon } from "geojson";

/* Europe in 1800 and 1900, from the Europe Through Time map data. Pieces that
   share a name are joined, a few dependencies are folded into the state that
   ruled them, and places outside Europe are left out. */

type Shape = Feature<Polygon | MultiPolygon>;
export type HistoryBoard = { list: { name: string; shape: Shape }[]; context: Shape[] };

/** Not Europe, or not a real state of the time: left off the map. */
const OUTSIDE = new Set([
  "Afghanistan",
  "Persia",
  "Morocco",
  "Guanches",
  "Beylik of Tunis",
  "Cyrenaica",
  "Regency of Algiers",
  "Tripolitania",
  "Algeria",
  "Egypt",
  "French West Africa",
  "India",
  "Khiva",
  "Oman",
  "Spanish West Africa",
  "Tunisia",
  "United Arab Emirates",
]);

/** Map name -> quiz name: folds pieces into the state they belonged to. */
const JOIN: Record<number, Record<string, string>> = {
  1800: {
    Cuxhaven: "Hamburg",
    Finnmark: "Denmark-Norway",
    Venetia: "Habsburg Monarchy",
    "Belgium (annexed by France)": "French Republic",
    "Swabian states (Holy Roman Empire)": "Swabian imperial states",
    Thuringia: "Thuringian states",
  },
  1900: {
    Sweden: "Sweden-Norway",
  },
};

/** The states asked in "Europe in 1800 (easy)": the bigger ones. */
export const EUROPE_1800_MAIN = new Set([
  "French Republic",
  "Spain",
  "Portugal",
  "Kingdom of Great Britain",
  "Kingdom of Ireland",
  "Denmark-Norway",
  "Sweden",
  "Russian Empire",
  "Prussia",
  "Habsburg Monarchy",
  "Ottoman Empire",
  "Papal States",
  "Kingdoms of Naples and Sicily",
  "Kingdom of Sardinia",
  "Tuscany",
  "Batavian Republic",
  "Helvetic Republic",
  "Cisalpine Republic",
  "Bavaria",
  "Saxony",
  "Württemberg",
  "Baden",
  "Electorate of Hanover",
]);

/** Dependencies of 1900 shown on the map but not asked. */
const NOT_ASKED_1900 = new Set(["Iceland", "Malta"]);

function join(shapes: Shape[]): Shape {
  const polygons = shapes.flatMap((s) =>
    s.geometry.type === "Polygon" ? [s.geometry.coordinates] : s.geometry.coordinates,
  );
  return {
    type: "Feature",
    properties: {},
    geometry: polygons.length === 1 ? { type: "Polygon", coordinates: polygons[0] } : { type: "MultiPolygon", coordinates: polygons },
  };
}

/** Europe in a year: the states to ask, and the rest of the map drawn but not asked. */
export function europeIn(year: 1800 | 1900, which: "main" | "all"): HistoryBoard {
  const date = year * 10000 + 101;
  const byName = new Map<string, Shape[]>();
  for (const unit of unitsOn(date)) {
    const raw = unit.properties.n;
    if (OUTSIDE.has(raw)) continue;
    const name = JOIN[year]?.[raw] ?? raw;
    byName.set(name, [...(byName.get(name) ?? []), unit as Shape]);
  }
  const list: { name: string; shape: Shape }[] = [];
  const context: Shape[] = [];
  for (const [name, shapes] of byName) {
    const shape = join(shapes);
    const asked =
      year === 1900 ? !NOT_ASKED_1900.has(name) : which === "all" || EUROPE_1800_MAIN.has(name);
    if (asked) list.push({ name, shape });
    else context.push(shape);
  }
  list.sort((a, b) => a.name.localeCompare(b.name));
  return { list, context };
}

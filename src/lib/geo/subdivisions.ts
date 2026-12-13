import { geoArea } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";
import data from "./subdivisions.json";

/* States, provinces and regions of India, Brazil, Mexico, Canada, Australia,
   China, Germany, France, Italy and Spain, from Natural Earth (public domain).
   Built by scripts/build-subdivisions.mjs. */

export type SubdivisionCountry = "IND" | "BRA" | "MEX" | "CAN" | "AUS" | "CHN" | "DEU" | "FRA" | "ITA" | "ESP";

export type Area = Feature<Polygon | MultiPolygon, { name: string }>;

const topo = data as unknown as Topology;
const cache = new Map<SubdivisionCountry, Area[]>();

/** Natural Earth winds outer rings the other way from d3: flip any ring set that covers most of the globe. */
function rewindPolygon(rings: Position[][]): Position[][] {
  return geoArea({ type: "Polygon", coordinates: rings }) > 2 * Math.PI
    ? rings.map((ring) => [...ring].reverse())
    : rings;
}

function rewind(area: Area): Area {
  const g = area.geometry;
  const geometry: Polygon | MultiPolygon =
    g.type === "Polygon"
      ? { type: "Polygon", coordinates: rewindPolygon(g.coordinates) }
      : { type: "MultiPolygon", coordinates: g.coordinates.map(rewindPolygon) };
  return { ...area, geometry };
}

export function subdivisions(code: SubdivisionCountry): Area[] {
  const cached = cache.get(code);
  if (cached) return cached;
  const collection = feature(
    topo,
    topo.objects[code] as GeometryCollection<{ name: string }>,
  ) as FeatureCollection<Polygon | MultiPolygon, { name: string }>;
  const areas = collection.features.map(rewind);
  cache.set(code, areas);
  return areas;
}

import { geoCircle } from "d3-geo";
import type { Feature, MultiPolygon, Polygon } from "geojson";
import { WORLD_COUNTRIES } from "@/lib/geo/countries";
import { COUNTRY_SHAPES } from "@/lib/geo/world";

/* Every country of the world as one quiz board: its outline from the map
   file, or a small circle for island states too small to have one. */

type Shape = Feature<Polygon | MultiPolygon>;

export function worldBoard(): { list: { name: string; shape: Shape }[]; aliases: Record<string, string[]> } {
  const list: { name: string; shape: Shape }[] = [];
  const aliases: Record<string, string[]> = {};
  for (const country of WORLD_COUNTRIES) {
    const polygons = country.shapes.flatMap((name) => {
      const g = COUNTRY_SHAPES.get(name)?.geometry;
      if (!g) return [];
      return g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    });
    let geometry: Polygon | MultiPolygon | null =
      polygons.length === 1
        ? { type: "Polygon", coordinates: polygons[0] }
        : polygons.length
          ? { type: "MultiPolygon", coordinates: polygons }
          : null;
    if (!geometry && country.point) {
      geometry = geoCircle().center(country.point).radius(0.25)() as Polygon;
    }
    if (!geometry) continue;
    list.push({ name: country.name, shape: { type: "Feature", properties: {}, geometry } });
    if (country.aliases.length) aliases[country.name] = country.aliases;
  }
  list.sort((a, b) => a.name.localeCompare(b.name));
  return { list, aliases };
}

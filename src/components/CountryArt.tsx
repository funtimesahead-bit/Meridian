import { geoAzimuthalEqualArea, geoCentroid, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";
import countries110 from "world-atlas/countries-110m.json";

/* Card pictures for the state and province quizzes: one country lit up among
   its neighbours, drawn at build time. Server-only; only the SVG is sent. */

const topo = countries110 as unknown as Topology;
const ALL = feature(topo, topo.objects.countries as GeometryCollection<{ name: string }>) as FeatureCollection<
  Geometry,
  { name: string }
>;

const W = 320;
const H = 160;

export function CountryArt({ name }: { name: string }) {
  const country = ALL.features.find((f) => f.properties.name === name) as Feature<Geometry> | undefined;
  if (!country) return null;
  const [lon, lat] = geoCentroid(country);
  const projection = geoAzimuthalEqualArea()
    .rotate([-lon, -lat])
    .clipAngle(60)
    .fitExtent(
      [
        [20, 14],
        [W - 20, H - 14],
      ],
      country,
    );
  const path = geoPath(projection).digits(1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <path d={path(ALL) ?? ""} fill="#1f2b39" />
      <path d={path(country) ?? ""} fill="#3b5068" stroke="#f6b73c" strokeWidth={1} strokeLinejoin="round" />
    </svg>
  );
}

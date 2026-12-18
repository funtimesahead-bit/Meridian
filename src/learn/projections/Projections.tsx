"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  geoAzimuthalEquidistant,
  geoCircle,
  geoEqualEarth,
  geoEquirectangular,
  geoGraticule10,
  geoMercator,
  geoNaturalEarth1,
  geoOrthographic,
  geoPath,
  type GeoProjection,
} from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";
import countries110 from "world-atlas/countries-110m.json";
import styles from "./Projections.module.css";

/* Map Projections: the same world, flattened six ways. Every red circle is
   the same size on the real globe, so how much each one is stretched or
   squashed shows what the projection does to shapes and sizes. */

const W = 960;
const H = 520;

const topo = countries110 as unknown as Topology;
const COUNTRIES = feature(topo, topo.objects.countries as GeometryCollection<{ name: string }>) as FeatureCollection<
  Geometry,
  { name: string }
>;
const HIGHLIGHT = new Set(["Greenland", "Australia"]);
const HIGHLIGHTED = COUNTRIES.features.filter((f) => HIGHLIGHT.has(f.properties.name));

/** Circles of the same real size, every 30° of latitude and longitude. */
const CIRCLES: Feature[] = [];
for (let lat = -60; lat <= 60; lat += 30) {
  for (let lon = -150; lon <= 180; lon += 30) {
    CIRCLES.push({ type: "Feature", properties: {}, geometry: geoCircle().center([lon, lat]).radius(5)() });
  }
}

type Choice = {
  id: string;
  name: string;
  make: (rotate: number) => GeoProjection;
  /** Whether the outline is the whole sphere (all but Mercator, which runs to infinity). */
  sphere: boolean;
  text: string;
  keeps: string;
  bends: string;
};

const PROJECTIONS: Choice[] = [
  {
    id: "mercator",
    name: "Mercator",
    make: (r) => geoMercator().rotate([r, 0]).fitExtent([[0, 6], [W, H - 6]], { type: "MultiPoint", coordinates: [[-180, -62], [180, 84]] }),
    sphere: false,
    text: "Made in 1569 for sailors: a straight line on it is a constant compass bearing. It is still the projection of most web maps.",
    keeps: "Angles and the shapes of small areas",
    bends: "Size, badly: Greenland looks as big as Africa, which is 14 times larger. The poles can't be shown at all.",
  },
  {
    id: "equirectangular",
    name: "Equirectangular",
    make: (r) => geoEquirectangular().rotate([r, 0]).fitExtent([[10, 10], [W - 10, H - 10]], { type: "Sphere" }),
    sphere: true,
    text: "The simplest map: longitude and latitude become x and y. Common for data and computer graphics.",
    keeps: "Distances along every meridian",
    bends: "Shapes and sizes away from the Equator: high latitudes are stretched sideways.",
  },
  {
    id: "equal-earth",
    name: "Equal Earth",
    make: (r) => geoEqualEarth().rotate([r, 0]).fitExtent([[10, 10], [W - 10, H - 10]], { type: "Sphere" }),
    sphere: true,
    text: "Designed in 2018 as an equal-area world map that still looks natural.",
    keeps: "Area: every country is its true size relative to the others",
    bends: "Shapes near the edges, which lean and squash.",
  },
  {
    id: "natural-earth",
    name: "Natural Earth",
    make: (r) => geoNaturalEarth1().rotate([r, 0]).fitExtent([[10, 10], [W - 10, H - 10]], { type: "Sphere" }),
    sphere: true,
    text: "A compromise drawn to look right rather than follow one rule. This site's world maps use it.",
    keeps: "A balance: nothing exact, nothing badly off",
    bends: "A little of everything, by small amounts.",
  },
  {
    id: "globe",
    name: "Globe (orthographic)",
    make: (r) => geoOrthographic().rotate([r, -20]).fitExtent([[10, 10], [W - 10, H - 10]], { type: "Sphere" }),
    sphere: true,
    text: "The Earth as seen from far out in space. Only half of it is visible at once; drag the slider to turn it.",
    keeps: "The look of the real globe at the centre",
    bends: "Everything near the edge, which is squashed flat, and the far side, which is hidden.",
  },
  {
    id: "polar",
    name: "Polar (azimuthal equidistant)",
    make: (r) => geoAzimuthalEquidistant().rotate([r, -90]).fitExtent([[10, 10], [W - 10, H - 10]], { type: "Sphere" }),
    sphere: true,
    text: "Centred on the North Pole. The UN's emblem uses this projection.",
    keeps: "Distances and directions from the centre (here, the North Pole)",
    bends: "Everything far from the centre; the South Pole becomes a ring around the whole map.",
  },
];

export default function Projections() {
  const [id, setId] = useState("mercator");
  const [rotate, setRotate] = useState(0);
  const choice = PROJECTIONS.find((p) => p.id === id)!;

  const drawn = useMemo(() => {
    const path = geoPath(choice.make(rotate)).digits(1);
    return {
      sphere: choice.sphere ? (path({ type: "Sphere" }) ?? "") : "",
      graticule: path(geoGraticule10()) ?? "",
      land: path(COUNTRIES) ?? "",
      highlight: path({ type: "FeatureCollection", features: HIGHLIGHTED }) ?? "",
      circles: path({ type: "FeatureCollection", features: CIRCLES }) ?? "",
    };
  }, [choice, rotate]);

  return (
    <div className={styles.page}>
      <Link href="/learn" className={styles.back}>
        ← Learn
      </Link>
      <div>
        <h1 className={styles.title}>Map Projections</h1>
        <p className={styles.lede}>
          A globe can&apos;t be flattened without stretching it, so every flat map trades something
          away. Here is the same world six ways. Every red circle is the same size on the real
          Earth; watch how each map changes them. Greenland and Australia are lit up for scale.
        </p>
      </div>

      <div className={styles.tabs} role="tablist" aria-label="Projection">
        {PROJECTIONS.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={p.id === id} onClick={() => setId(p.id)}>
            {p.name}
          </button>
        ))}
      </div>

      <div className={styles.frame}>
        <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={`World map on the ${choice.name} projection`}>
          {drawn.sphere ? <path d={drawn.sphere} className={styles.sea} /> : <rect width={W} height={H} className={styles.sea} />}
          <path d={drawn.graticule} className={styles.graticule} />
          <path d={drawn.land} className={styles.land} />
          <path d={drawn.highlight} className={styles.highlight} />
          <path d={drawn.circles} className={styles.circle} />
        </svg>
      </div>

      <label className={styles.slider}>
        <span>Turn the world</span>
        <input type="range" min={-180} max={180} value={rotate} onChange={(e) => setRotate(Number(e.target.value))} aria-label="Turn the world" />
      </label>

      <div className={styles.explain}>
        <h2>{choice.name}</h2>
        <p>{choice.text}</p>
        <dl>
          <div>
            <dt>Keeps true</dt>
            <dd>{choice.keeps}</dd>
          </div>
          <div>
            <dt>Distorts</dt>
            <dd>{choice.bends}</dd>
          </div>
        </dl>
      </div>

      <p className={styles.note}>
        Greenland is about 2.2 million km² and Australia about 7.7 million km², three and a half
        times bigger. Compare how big they look on each map, or try any pair in True Size.
      </p>
    </div>
  );
}

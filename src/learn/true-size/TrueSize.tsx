"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoDistance, geoPath, type GeoProjection } from "d3-geo";
import type { Feature, MultiPolygon, Polygon, Position } from "geojson";
import { WORLD_COUNTRIES } from "@/lib/geo/countries";
import { COUNTRY_SHAPES } from "@/lib/geo/world";
import styles from "./TrueSize.module.css";

/* True Size: two countries drawn at the same scale, each on an equal-area
   projection centred on itself, so their sizes compare fairly. Flat world
   maps (Mercator above all) make places far from the Equator look far bigger
   than they are. */

const EARTH_KM = 6371;
const PANEL = 420;
/** Every country with an outline, plus territories that have their own (Greenland, Western Sahara...). */
const BY_NAME = new Map<string, string[]>(WORLD_COUNTRIES.filter((c) => c.shapes.length).map((c) => [c.name, c.shapes]));
for (const name of COUNTRY_SHAPES.keys()) {
  if (!BY_NAME.has(name) && !name.includes(".")) BY_NAME.set(name, [name]);
}
const CHOICES = [...BY_NAME.keys()].sort();

/** The main body of a place: its biggest piece and anything within 2,000 km of it. */
function body(shapes: string[]): Feature<MultiPolygon> | null {
  const polygons: Position[][][] = shapes.flatMap((name) => {
    const g = COUNTRY_SHAPES.get(name)?.geometry;
    if (!g) return [];
    return g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  });
  if (!polygons.length) return null;
  const areas = polygons.map((p) => geoArea({ type: "Polygon", coordinates: p } as Polygon));
  const main = polygons[areas.indexOf(Math.max(...areas))];
  const centre = geoCentroid({ type: "Polygon", coordinates: main } as Polygon);
  const kept = polygons.filter(
    (p) => geoDistance(geoCentroid({ type: "Polygon", coordinates: p } as Polygon), centre) * EARTH_KM < 2000,
  );
  return { type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: kept } };
}

const km2 = (f: Feature) => geoArea(f) * EARTH_KM * EARTH_KM;
const fmt = (n: number) => Math.round(n).toLocaleString("en");

/** An equal-area projection centred on a shape, at a given scale, with the shape centred in the panel. */
function centred(f: Feature, scale: number): GeoProjection {
  const [lon, lat] = geoCentroid(f);
  return geoAzimuthalEqualArea().rotate([-lon, -lat]).scale(scale).translate([PANEL / 2, PANEL / 2]);
}

/** The largest scale at which a shape fits the panel. */
function fitScale(f: Feature): number {
  const p = centred(f, 1000);
  const [[x0, y0], [x1, y1]] = geoPath(p).bounds(f);
  return 1000 * Math.min((PANEL * 0.86) / Math.max(1, x1 - x0), (PANEL * 0.86) / Math.max(1, y1 - y0));
}

export default function TrueSize() {
  const [a, setA] = useState("Greenland");
  const [b, setB] = useState("Australia");
  const [overlay, setOverlay] = useState(false);

  const shapes = useMemo(() => {
    const fa = BY_NAME.has(a) ? body(BY_NAME.get(a)!) : null;
    const fb = BY_NAME.has(b) ? body(BY_NAME.get(b)!) : null;
    if (!fa || !fb) return null;
    // One scale for both, so the bigger one fits and the smaller is true to it.
    const scale = Math.min(fitScale(fa), fitScale(fb));
    const pa = geoPath(centred(fa, scale)).digits(1);
    const pb = geoPath(centred(fb, scale)).digits(1);
    return { da: pa(fa) ?? "", db: pb(fb) ?? "", areaA: km2(fa), areaB: km2(fb) };
  }, [a, b]);

  const ratio = shapes ? Math.max(shapes.areaA, shapes.areaB) / Math.min(shapes.areaA, shapes.areaB) : 1;
  const bigger = shapes && shapes.areaA >= shapes.areaB ? a : b;
  const smaller = bigger === a ? b : a;

  const picker = (value: string, set: (v: string) => void, label: string, tone: string) => (
    <label className={styles.picker}>
      <span className={`${styles.swatch} ${tone}`} aria-hidden="true" />
      <input
        list="true-size-countries"
        defaultValue={value}
        key={value}
        onChange={(e) => BY_NAME.has(e.target.value) && set(e.target.value)}
        onBlur={(e) => {
          if (!BY_NAME.has(e.target.value)) e.target.value = value;
        }}
        aria-label={label}
        placeholder="Type a country"
      />
    </label>
  );

  return (
    <div className={styles.page}>
      <Link href="/learn" className={styles.back}>
        ← Learn
      </Link>
      <div>
        <h1 className={styles.title}>True Size</h1>
        <p className={styles.lede}>
          Compare any two countries at their real relative size. Each is drawn on an equal-area map
          centred on itself, so neither is stretched the way a flat world map stretches places far
          from the Equator.
        </p>
      </div>

      <div className={styles.controls}>
        {picker(a, setA, "First country", styles.toneA)}
        <span className={styles.vs}>vs</span>
        {picker(b, setB, "Second country", styles.toneB)}
        <label className={styles.toggle}>
          <input type="checkbox" checked={overlay} onChange={(e) => setOverlay(e.target.checked)} />
          Overlay them
        </label>
        <datalist id="true-size-countries">
          {CHOICES.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </div>

      {shapes && (
        <>
          <div className={overlay ? styles.single : styles.pair}>
            {overlay ? (
              <svg viewBox={`0 0 ${PANEL} ${PANEL}`} className={styles.panel} role="img" aria-label={`${a} and ${b} overlaid at the same scale`}>
                <path d={shapes.da} className={styles.shapeA} />
                <path d={shapes.db} className={styles.shapeB} />
              </svg>
            ) : (
              <>
                <figure className={styles.figure}>
                  <svg viewBox={`0 0 ${PANEL} ${PANEL}`} className={styles.panel} role="img" aria-label={`${a} at true scale`}>
                    <path d={shapes.da} className={styles.shapeA} />
                  </svg>
                  <figcaption>
                    <strong>{a}</strong> · about {fmt(shapes.areaA)} km²
                  </figcaption>
                </figure>
                <figure className={styles.figure}>
                  <svg viewBox={`0 0 ${PANEL} ${PANEL}`} className={styles.panel} role="img" aria-label={`${b} at true scale`}>
                    <path d={shapes.db} className={styles.shapeB} />
                  </svg>
                  <figcaption>
                    <strong>{b}</strong> · about {fmt(shapes.areaB)} km²
                  </figcaption>
                </figure>
              </>
            )}
          </div>
          <p className={styles.verdict}>
            {a === b ? (
              "Pick two different countries."
            ) : (
              <>
                <strong>{bigger}</strong> is about <strong className="mono">{ratio < 10 ? ratio.toFixed(1) : Math.round(ratio)}×</strong> the
                size of <strong>{smaller}</strong>.
              </>
            )}
          </p>
        </>
      )}

      <div className={styles.presets}>
        <span>Try:</span>
        {[
          ["Greenland", "Australia"],
          ["Russia", "Brazil"],
          ["United Kingdom", "Madagascar"],
          ["Canada", "China"],
          ["DR Congo", "United States"],
        ].map(([x, y]) => (
          <button key={`${x}-${y}`} type="button" onClick={() => { setA(x); setB(y); }}>
            {x} vs {y}
          </button>
        ))}
      </div>

      <p className={styles.note}>
        Areas are worked out from the site&apos;s simplified outlines, so they are close to, but not
        exactly, official figures. Far-off territories (French Guiana for France, Hawaii for the US)
        are left out of the drawing and the area.
      </p>
    </div>
  );
}

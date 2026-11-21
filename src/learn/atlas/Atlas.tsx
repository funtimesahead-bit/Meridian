"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { geoArea, geoContains, type GeoPermissibleObjects } from "d3-geo";
import type { Polygon } from "geojson";
import MapCanvas, { type MapCountry, type MapFocus, type MapMarker } from "@/components/map/MapCanvas";
import { labelPoint } from "@/games/border-run/graph";
import { neighboursOf } from "@/games/neighbours/borders";
import { countryName, formatPopulation, loadCities, type RingCity } from "@/games/rings/data";
import { WORLD_COUNTRIES, type WorldCountry } from "@/lib/geo/countries";
import { CAPITALS, CONTINENTS, COUNTRY_INFO, codeOf } from "@/lib/geo/countryInfo";
import { COUNTRY_SHAPES, distanceKm } from "@/lib/geo/world";
import { COUNTRY_CAPITALS } from "@/quizzes/capitals/list";
import codes from "@/quizzes/flags/codes.json";
import styles from "./Atlas.module.css";

/* Atlas: click any country on the map for its fact file: flag, capital,
   continent, neighbours and biggest cities. */

const CODES = codes as Record<string, string>;
const BY_NAME = new Map(WORLD_COUNTRIES.map((c) => [c.name, c]));
const BY_SHAPE = new Map(WORLD_COUNTRIES.flatMap((c) => c.shapes.map((s) => [s, c] as const)));
const CAPITAL_OF = new Map(CAPITALS.map((c) => [c.country.name, c]));

/** Every capital a country has, from the capitals quiz list ("Bolivia = Sucre ; La Paz"). */
const ALL_CAPITALS = new Map(
  COUNTRY_CAPITALS.split("\n")
    .map((l) => l.trim())
    .filter((l) => l.includes("="))
    .map((l) => {
      const [country, rest] = l.split("=").map((s) => s.trim());
      return [country, rest.split(";").map((c) => c.split("|")[0].trim())] as const;
    }),
);

function mainland(country: WorldCountry): GeoPermissibleObjects | undefined {
  let best: Polygon | null = null;
  let bestArea = -1;
  for (const name of country.shapes) {
    const shape = COUNTRY_SHAPES.get(name);
    if (!shape) continue;
    const polys = shape.geometry.type === "Polygon" ? [shape.geometry.coordinates] : shape.geometry.coordinates;
    for (const coordinates of polys) {
      const polygon: Polygon = { type: "Polygon", coordinates };
      const area = geoArea(polygon);
      if (area > bestArea) {
        bestArea = area;
        best = polygon;
      }
    }
  }
  return best ?? undefined;
}

function countryAt(lon: number, lat: number): WorldCountry | null {
  for (const [shapeName, country] of BY_SHAPE) {
    const shape = COUNTRY_SHAPES.get(shapeName);
    if (shape && geoContains(shape, [lon, lat])) return country;
  }
  // Small countries with no shape of their own: the nearest marked point.
  let best: WorldCountry | null = null;
  let bestKm = 160;
  for (const country of WORLD_COUNTRIES) {
    if (!country.point) continue;
    const km = distanceKm(lon, lat, country.point[0], country.point[1]);
    if (km < bestKm) {
      bestKm = km;
      best = country;
    }
  }
  return best;
}

const ALL_SHAPES: MapCountry[] = WORLD_COUNTRIES.flatMap((c) => c.shapes.map((name) => ({ name })));

export default function Atlas() {
  const [selected, setSelected] = useState<WorldCountry | null>(null);
  const [search, setSearch] = useState("");
  const [cities, setCities] = useState<RingCity[]>([]);

  useEffect(() => {
    loadCities()
      .then((data) => setCities(data.cities))
      .catch(() => setCities([]));
  }, []);

  // Open on a country from the link (?country=Peru), if any.
  useEffect(() => {
    const name = new URLSearchParams(window.location.search).get("country");
    if (name && BY_NAME.has(name)) setSelected(BY_NAME.get(name)!);
  }, []);

  const select = (country: WorldCountry | null) => {
    setSelected(country);
    if (country) {
      const url = new URL(window.location.href);
      url.searchParams.set("country", country.name);
      window.history.replaceState(null, "", url);
    }
  };

  const facts = useMemo(() => {
    if (!selected) return null;
    const code = codeOf(selected);
    const info = code ? COUNTRY_INFO[code] : undefined;
    const continent = CONTINENTS.find((c) => c.code === info?.continent)?.name;
    const capitals = ALL_CAPITALS.get(selected.name) ?? (CAPITAL_OF.get(selected.name) ? [CAPITAL_OF.get(selected.name)!.capital] : []);
    const neighbours = neighboursOf(selected.name).filter((n) => BY_NAME.has(n));
    const biggest = code ? cities.filter((c) => c.countryCode === code).slice(0, 5) : [];
    return { code, continent, capitals, neighbours, biggest };
  }, [selected, cities]);

  const neighbourSet = useMemo(() => new Set(facts?.neighbours ?? []), [facts]);

  const mapCountries: MapCountry[] = useMemo(
    () =>
      ALL_SHAPES.map(({ name }) => {
        const country = BY_SHAPE.get(name);
        const tone =
          country && selected && country === selected
            ? ("accent" as const)
            : country && neighbourSet.has(country.name)
              ? ("good" as const)
              : ("plain" as const);
        return { name, tone };
      }),
    [selected, neighbourSet],
  );

  const markers: MapMarker[] = useMemo(() => {
    const list: MapMarker[] = WORLD_COUNTRIES.filter((c) => !c.shapes.length && c.point).map((c) => ({
      id: c.name,
      lon: c.point![0],
      lat: c.point![1],
      size: 3.5,
      shape: "slot" as const,
      tone: c === selected ? ("accent" as const) : ("dim" as const),
      label: c.name,
      labelOnHover: true,
    }));
    if (selected) {
      const capital = CAPITAL_OF.get(selected.name);
      if (capital) list.push({ id: "capital", lon: capital.lon, lat: capital.lat, size: 4, tone: "plain", label: `★ ${capital.capital}` });
      else {
        const p = selected.point ?? labelPoint(selected);
        if (p) list.push({ id: "here", lon: p[0], lat: p[1], size: 5, tone: "accent", pulse: true });
      }
    }
    return list;
  }, [selected]);

  const focus: MapFocus = useMemo(() => {
    if (!selected) return { key: "world" };
    const geo = mainland(selected);
    if (geo) return { key: selected.name, geo, pad: 2.6, maxZoom: 9 };
    const p = selected.point;
    return p
      ? { key: selected.name, geo: { type: "Point", coordinates: p }, pad: 1, maxZoom: 8 }
      : { key: "world" };
  }, [selected]);

  const findTyped = (text: string) => {
    const key = text.trim().toLowerCase();
    if (!key) return;
    const match =
      WORLD_COUNTRIES.find((c) => c.name.toLowerCase() === key || c.aliases.some((a) => a.toLowerCase() === key)) ??
      WORLD_COUNTRIES.find((c) => c.name.toLowerCase().startsWith(key));
    if (match) {
      select(match);
      setSearch("");
    }
  };

  return (
    <div className={styles.page}>
      <Link href="/learn" className={styles.back}>
        ← Learn
      </Link>
      <div className={styles.headRow}>
        <div>
          <h1 className={styles.title}>Atlas</h1>
          <p className={styles.lede}>Click any country for its fact file, or search for one.</p>
        </div>
        <form
          className={styles.search}
          onSubmit={(e) => {
            e.preventDefault();
            findTyped(search);
          }}
        >
          <input
            list="atlas-countries"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (BY_NAME.has(e.target.value)) {
                select(BY_NAME.get(e.target.value)!);
                setSearch("");
              }
            }}
            placeholder="Find a country"
            aria-label="Find a country"
          />
          <datalist id="atlas-countries">
            {WORLD_COUNTRIES.map((c) => (
              <option key={c.name} value={c.name} />
            ))}
          </datalist>
        </form>
      </div>

      <div className={styles.layout}>
        <div onMouseDown={(event) => event.preventDefault()} className={styles.map}>
          <MapCanvas
            scene="world"
            borders
            tall
            countries={mapCountries}
            markers={markers}
            focus={focus}
            onPick={(lon, lat) => select(countryAt(lon, lat))}
            ariaLabel="World map. Click a country to see its facts."
          />
        </div>

        <aside className={styles.card} aria-live="polite">
          {selected && facts ? (
            <>
              <div className={styles.cardHead}>
                {CODES[selected.name] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/flags/world/${CODES[selected.name]}.svg`} alt={`Flag of ${selected.name}`} className={styles.flag} />
                )}
                <div>
                  <h2 className={styles.name}>{selected.name}</h2>
                  {selected.aliases.length > 0 && (
                    <p className={styles.aka}>Also called {selected.aliases.slice(0, 3).join(", ")}</p>
                  )}
                </div>
              </div>
              <dl className={styles.facts}>
                <div>
                  <dt>Continent</dt>
                  <dd>{facts.continent ?? "–"}</dd>
                </div>
                <div>
                  <dt>{facts.capitals.length > 1 ? "Capitals" : "Capital"}</dt>
                  <dd>{facts.capitals.join(", ") || "–"}</dd>
                </div>
              </dl>
              <div className={styles.block}>
                <h3>
                  Land neighbours <span className="mono">{facts.neighbours.length}</span>
                </h3>
                {facts.neighbours.length ? (
                  <div className={styles.chips}>
                    {facts.neighbours.map((n) => (
                      <button key={n} type="button" onClick={() => select(BY_NAME.get(n)!)}>
                        {n}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className={styles.muted}>None: it has no land borders.</p>
                )}
              </div>
              {facts.biggest.length > 0 && (
                <div className={styles.block}>
                  <h3>Biggest cities</h3>
                  <ol className={styles.cities}>
                    {facts.biggest.map((c) => (
                      <li key={c.id}>
                        <span>{c.name}</span>
                        <span className="mono">{formatPopulation(c.population)}</span>
                      </li>
                    ))}
                  </ol>
                  <p className={styles.muted}>City populations from GeoNames ({countryName(facts.code ?? "")}).</p>
                </div>
              )}
            </>
          ) : (
            <div className={styles.empty}>
              <p className={styles.name}>Pick a country</p>
              <p className={styles.muted}>
                Its flag, capital, continent, land neighbours and biggest cities appear here. Neighbours
                light up green on the map; click one to hop across the border.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

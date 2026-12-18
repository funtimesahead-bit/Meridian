"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { geoArea, geoCentroid, geoContains } from "d3-geo";
import type { Feature, MultiPolygon, Polygon } from "geojson";
import MapCanvas, { type MapMarker, type MapShape, type Tone } from "@/components/map/MapCanvas";
import { Hud, gameStyles as ui } from "@/components/game/GameUi";
import { editDistance, normalize } from "@/games/name-the-city/match";
import { distanceKm, getFittedScene, type Scene, type SceneId } from "@/lib/geo/world";
import { formatTime, saveResult, useBests, type Result } from "@/lib/scores";
import { useStopwatch } from "@/lib/useStopwatch";
import countryStyles from "@/quizzes/countries/CountryQuiz.module.css";
import flagStyles from "@/quizzes/flags/FlagQuiz.module.css";
import findStyles from "@/quizzes/find/FindQuiz.module.css";
import { US_STATES, findStateQuiz, type Region, type StateMode, type StateQuiz as Quiz } from "./data";

/* State and province quizzes for any country: type them all ("name"), or
   click each one as it is named ("find"). */

type Phase = "ready" | "playing" | "done";

const TRIES = 3;
const CREDIT = [1, 2 / 3, 1 / 3];
const REVEAL_MS = 1800;
/** A click this close to a unit (on water or just over a border) still counts as it. */
const NEAR_KM = 25;
/** Units smaller than this (in steradians, about 1,600 km²) get a ring so they can be seen and clicked. */
const SMALL_AREA = 4e-5;
/** A click this close to a small unit's ring counts as that unit. */
const RING_KM = 40;

type Shape = Feature<Polygon | MultiPolygon>;
type Unit = { name: string; shape: Shape; label: [number, number]; small: boolean };
type Board = {
  units: Map<string, Unit>;
  names: string[];
  keys: { name: string; keys: string[] }[];
  scene: Scene | SceneId;
  /** Frames around regions shown as insets (France's overseas regions). */
  frames: MapShape[];
  /** Places drawn on the map but not asked (Europe 1800's small states in the easy version). */
  context: MapShape[];
};

/** The middle of a unit's biggest piece, for labels and markers. */
function labelOf(shape: Shape): [number, number] {
  const g = shape.geometry;
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  let best: Polygon | null = null;
  let bestArea = -1;
  for (const coordinates of polys) {
    const polygon: Polygon = { type: "Polygon", coordinates };
    const area = geoArea(polygon);
    if (area > bestArea) {
      bestArea = area;
      best = polygon;
    }
  }
  return geoCentroid(best ?? shape) as [number, number];
}

const boards = new Map<string, Board>();

/**
 * Every unit of a region, its typed names, and the map to draw them on. Each
 * region's map data is only loaded when its quiz is opened.
 */
async function loadBoard(region: Region): Promise<Board> {
  const cached = boards.get(region.code);
  if (cached) return cached;
  let list: { name: string; shape: Shape }[];
  let context: Shape[] = [];
  let aliases = region.aliases;
  let frames: MapShape[] = [];
  let scene: Scene | SceneId;
  if (region.code === "USA") {
    const { unitsOn } = await import("@/learn/us-history/boundaries");
    const states = unitsOn(20250101).filter((u) => u.properties.t === "s");
    const byName = new Map(states.map((u) => [u.properties.n, u]));
    list = US_STATES.flatMap((name) => (byName.get(name) ? [{ name, shape: byName.get(name)! as Shape }] : []));
    scene = "usa";
  } else if (region.code === "EU1900" || region.code === "EU1800E" || region.code === "EU1800H") {
    const { europeIn } = await import("./history");
    const board =
      region.code === "EU1900" ? europeIn(1900, "all") : europeIn(1800, region.code === "EU1800E" ? "main" : "all");
    list = board.list;
    context = board.context;
    scene = "europe";
  } else if (region.code === "WORLD") {
    const { worldBoard } = await import("./world");
    const board = worldBoard();
    list = board.list;
    aliases = board.aliases;
    scene = "world";
  } else {
    const { insetBoxes, subdivisions } = await import("@/lib/geo/subdivisions");
    list = subdivisions(region.code)
      .map((a) => ({ name: a.properties.name, shape: a as Shape }))
      .sort((a, b) => a.name.localeCompare(b.name));
    frames = insetBoxes(region.code).map((ring, i) => ({
      id: `inset-${i}`,
      style: "outline" as const,
      geo: { type: "LineString", coordinates: ring },
    }));
    scene = getFittedScene(`subdivisions-${region.code}`, { type: "FeatureCollection", features: list.map((u) => u.shape) });
  }
  const units = new Map(
    list.map(({ name, shape }) => [name, { name, shape, label: labelOf(shape), small: geoArea(shape) < SMALL_AREA }]),
  );
  const names = [...units.keys()];
  const board: Board = {
    units,
    names,
    keys: names.map((name) => ({ name, keys: [name, ...(aliases[name] ?? [])].map(normalize) })),
    frames,
    context: context.map((shape, i) => ({ id: `context-${i}`, geo: shape, style: "region" as const, tone: "dim" as const })),
    scene,
  };
  boards.set(region.code, board);
  return board;
}

/** Rough distance from a point to a unit's outline, from its vertices. */
function nearKm(shape: Shape, lon: number, lat: number): number {
  const g = shape.geometry;
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  let best = Infinity;
  for (const poly of polys) for (const ring of poly) for (const [x, y] of ring) best = Math.min(best, distanceKm(lon, lat, x, y));
  return best;
}

function unitAt(board: Board, lon: number, lat: number): string | null {
  for (const unit of board.units.values()) if (geoContains(unit.shape, [lon, lat])) return unit.name;
  let best: string | null = null;
  let bestKm = Infinity;
  for (const unit of board.units.values()) {
    const ring = unit.small ? distanceKm(lon, lat, unit.label[0], unit.label[1]) : Infinity;
    const km = Math.min(ring <= RING_KM ? ring : Infinity, nearKm(unit.shape, lon, lat));
    if (km < bestKm && (km <= NEAR_KM || ring <= RING_KM)) {
      bestKm = km;
      best = unit.name;
    }
  }
  return best;
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function allowedTypos(length: number): number {
  if (length <= 5) return 0;
  if (length <= 8) return 1;
  return 2;
}

const pct = (value: number) => `${Math.round(value * 100)}%`;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type Outcome = { credit: number; wrong: number };

export default function StateQuiz({ slug }: { slug: string }) {
  const quiz = findStateQuiz(slug)!;
  const [board, setBoard] = useState<Board | null>(() => boards.get(quiz.region.code) ?? null);
  useEffect(() => {
    let cancelled = false;
    loadBoard(quiz.region).then((b) => !cancelled && setBoard(b));
    return () => {
      cancelled = true;
    };
  }, [quiz.region]);
  if (!board) {
    return (
      <div className="page loading" role="status">
        <span className="loading__spinner" aria-hidden="true" />
        Loading the map…
      </div>
    );
  }
  return <Game quiz={quiz} board={board} />;
}

function Game({ quiz, board }: { quiz: Quiz & { mode: StateMode }; board: Board }) {
  const region = quiz.region;
  const { units, names: NAMES, keys: KEYS } = board;
  // Opens in the mode its address asks for; the start screen can switch it.
  const [mode, setMode] = useState<StateMode>(quiz.mode);
  const finding = mode === "find";
  // Each mode keeps its own best score, under the address it has always had.
  const gameKey = `quiz-${finding ? quiz.findSlug : quiz.slug}`;
  const total = NAMES.length;

  const [phase, setPhase] = useState<Phase>("ready");
  /** Name mode: states typed so far. */
  const [found, setFound] = useState<Set<string>>(() => new Set());
  const [guess, setGuess] = useState("");
  const [lastFound, setLastFound] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  /** Find mode: the order states are asked in, and how each went. */
  const [queue, setQueue] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [outcomes, setOutcomes] = useState<Map<string, Outcome>>(() => new Map());
  const [flash, setFlash] = useState<string | null>(null);
  const [giving, setGiving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ result: Result; isBest: boolean; previousBest?: Result } | null>(null);

  const clock = useStopwatch();
  const best = useBests(gameKey).all;
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useEffect(() => {
    if (phase === "playing" && !finding) inputRef.current?.focus({ preventScroll: true });
  }, [phase, finding]);

  /** Change between typing and pinning, back on the start screen. */
  const switchMode = (next: StateMode) => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    clock.stop();
    setMode(next);
    setFound(new Set());
    setOutcomes(new Map());
    setGuess("");
    setLastFound(null);
    setFlash(null);
    setGiving(false);
    setNotice(null);
    setSummary(null);
    setPhase("ready");
  };

  const start = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setFound(new Set());
    setGuess("");
    setLastFound(null);
    setQueue(shuffle(NAMES));
    setStep(0);
    setWrong(0);
    setOutcomes(new Map());
    setFlash(null);
    setGiving(false);
    setNotice(null);
    setSummary(null);
    clock.begin();
    setPhase("playing");
  };

  const save = (score: number, max: number) => {
    const result: Result = { score, max, timeMs: clock.stop(), date: new Date().toISOString() };
    setSummary({ result, ...saveResult(gameKey, "all", result) });
    setNotice(null);
    setPhase("done");
  };

  /* ---- Name mode ---- */

  const accept = (name: string) => {
    const next = new Set(found).add(name);
    setFound(next);
    setLastFound(name);
    setGuess("");
    setNotice(null);
    if (next.size === total) save(next.size, total);
  };

  const openMatch = (key: string) => KEYS.find((k) => !found.has(k.name) && k.keys.includes(key))?.name;

  const onType = (text: string) => {
    setGuess(text);
    if (notice) setNotice(null);
    const key = normalize(text);
    if (!key) return;
    const match = openMatch(key);
    if (!match) return;
    // Typing "North" or "New" could be heading for several states: only fill a
    // state in early when no longer name still open starts with what was typed.
    const startsAnother = KEYS.some(
      (k) => k.name !== match && !found.has(k.name) && k.keys.some((x) => x.length > key.length && x.startsWith(key)),
    );
    if (!startsAnother) accept(match);
  };

  const submitName = (event: React.FormEvent) => {
    event.preventDefault();
    if (phase !== "playing") return;
    const key = normalize(guess);
    if (!key) return;
    const exact = openMatch(key);
    if (exact) return accept(exact);
    const already = KEYS.find((k) => k.keys.includes(key));
    if (already) {
      setNotice(`${already.name} is already on the map.`);
      setShaking(true);
      setGuess("");
      return;
    }
    let bestName: string | null = null;
    let bestDistance = Infinity;
    for (const k of KEYS) {
      if (found.has(k.name)) continue;
      for (const x of k.keys) {
        const budget = allowedTypos(x.length);
        if (budget === 0 || Math.abs(x.length - key.length) > budget) continue;
        const d = editDistance(key, x);
        if (d <= budget && d < bestDistance) {
          bestDistance = d;
          bestName = k.name;
        }
      }
    }
    if (bestName) accept(bestName);
    else {
      setNotice(`“${guess.trim()}” isn't one of the ${region.many}.`);
      setShaking(true);
    }
  };

  /* ---- Find mode ---- */

  const target = queue[step];
  const answered = outcomes.size;
  const credit = [...outcomes.values()].reduce((sum, o) => sum + o.credit, 0);
  const accuracy = answered ? credit / answered : 1;

  const settle = (name: string, outcome: Outcome) => {
    const next = new Map(outcomes).set(name, outcome);
    setOutcomes(next);
    setWrong(0);
    setGiving(false);
    if (step + 1 >= queue.length) {
      const sum = [...next.values()].reduce((s, o) => s + o.credit, 0);
      save(Math.round((sum / next.size) * 100), 100);
    } else setStep(step + 1);
  };

  const pick = (lon: number, lat: number) => {
    if (phase !== "playing" || giving || !target) return;
    const clicked = unitAt(board, lon, lat);
    const nearTarget = !clicked || clicked === target ? false : nearKm(units.get(target)!.shape, lon, lat) < 12;
    if (clicked === target || nearTarget) {
      setNotice(null);
      settle(target, { credit: CREDIT[wrong], wrong });
      return;
    }
    if (!clicked) {
      setNotice(`That’s not a ${region.one}. Clicks off the map don’t count as a try.`);
      return;
    }
    if (outcomes.has(clicked)) {
      setNotice(`That’s ${clicked}, already done. It doesn’t count as a try.`);
      return;
    }
    const misses = wrong + 1;
    setWrong(misses);
    setFlash(clicked);
    later(() => setFlash((f) => (f === clicked ? null : f)), 700);
    if (misses >= TRIES) {
      setGiving(true);
      setNotice(`That’s ${clicked}. Here is ${target}.`);
      later(() => {
        setNotice(null);
        settle(target, { credit: 0, wrong: misses });
      }, REVEAL_MS);
    } else {
      const left = TRIES - misses;
      setNotice(`That’s ${clicked}. ${left} ${left === 1 ? "try" : "tries"} left.`);
    }
  };

  /* ---- Map ---- */

  const done = phase === "done";

  const toneOf = (name: string): Tone => {
    if (finding) {
      if (flash === name) return "bad";
      if (giving && name === target) return "accent";
      const o = outcomes.get(name);
      if (!o) return done ? "bad" : "plain";
      return o.credit === 1 ? "good" : o.credit > 0 ? "accent" : "bad";
    }
    return found.has(name) ? "good" : done ? "bad" : "plain";
  };

  const shapes: MapShape[] = [
    ...NAMES.map((name) => ({
      id: name,
      geo: units.get(name)!.shape,
      style: "region" as const,
      tone: toneOf(name),
    })),
    ...board.frames,
  ];
  // Places on the map that are not asked go underneath.
  shapes.unshift(...board.context);

  const markers: MapMarker[] = useMemo(() => {
    const list: MapMarker[] = [];
    const labelled = finding
      ? done
        ? NAMES
        : [...outcomes.keys()]
      : done
        ? NAMES
        : [...found];
    const shown = new Set(labelled);
    // Small units get a ring, so they can be seen and clicked.
    for (const unit of units.values()) {
      if (!unit.small || shown.has(unit.name)) continue;
      const [lon, lat] = unit.label;
      list.push({ id: `ring-${unit.name}`, lon, lat, size: 5, shape: "slot", tone: "dim" });
    }
    for (const name of labelled) {
      const unit = units.get(name)!;
      const [lon, lat] = unit.label;
      list.push({
        id: name,
        lon,
        lat,
        size: unit.small ? 5 : 1.5,
        tone: unit.small ? toneOf(name) : "plain",
        label: name,
        labelOnHover: !done,
      });
    }
    if (finding && giving && target) {
      const [lon, lat] = units.get(target)!.label;
      list.push({ id: "answer", lon, lat, size: 6, tone: "accent", pulse: true, label: target });
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finding, done, outcomes, found, giving, target, units, flash]);

  const missedFind = [...outcomes.entries()].filter(([, o]) => o.credit === 0).map(([n]) => n);
  const missedName = NAMES.filter((n) => !found.has(n));

  return (
    <div className={countryStyles.quiz}>
      <Link href="/quizzes" className={ui.back}>
        ← Quizzes
      </Link>
      <div className={countryStyles.head}>
        <h1 className={countryStyles.title}>{quiz.title}</h1>
        <Hud
          stats={
            finding
              ? [
                  { label: capital(region.one.split(" ")[0]), value: `${Math.min(answered + (phase === "playing" ? 1 : 0), total)}/${total}` },
                  { label: "Accuracy", value: answered ? pct(accuracy) : "–" },
                  { label: "Time", value: formatTime(clock.elapsed) },
                  ...(best ? [{ label: "Best", value: `${best.score}% · ${formatTime(best.timeMs)}` }] : []),
                ]
              : [
                  { label: "Found", value: `${found.size}/${total}` },
                  { label: "Time", value: formatTime(clock.elapsed) },
                  ...(best ? [{ label: "Best", value: `${best.score}/${best.max} · ${formatTime(best.timeMs)}` }] : []),
                ]
          }
          onQuit={
            phase === "playing" ? (finding ? () => setPhase("ready") : () => save(found.size, total)) : start
          }
          quitLabel={phase === "playing" ? (finding ? "Quit" : "Give up") : phase === "done" ? "Play again" : "Start"}
        />
      </div>

      {finding && phase === "playing" && target && (
        <div className={flagStyles.ask} aria-live="polite">
          <p className={flagStyles.askLine}>
            Click <strong key={target}>{target}</strong>
          </p>
          <p className={flagStyles.askSub}>
            <span className={flagStyles.pips} aria-label={`${TRIES - wrong} tries left`}>
              {Array.from({ length: TRIES }, (_, i) => (
                <span key={i} className={i < TRIES - wrong ? flagStyles.pipOn : flagStyles.pipOff} />
              ))}
            </span>
            {notice && <span className={flagStyles.notice}>{notice}</span>}
          </p>
        </div>
      )}

      {done && summary && (
        <div className={ui.reveal} aria-live="polite">
          {(() => {
            const good = finding ? summary.result.score >= 80 : summary.result.score === total;
            const missed = finding ? missedFind : missedName;
            return (
              <div className={`${ui.revealText} ${good ? ui.good : ui.bad}`}>
                <span className={ui.revealMark} aria-hidden="true">
                  {good ? "✓" : "✕"}
                </span>
                <div>
                  <div className={ui.revealCity}>
                    <strong>
                      {finding
                        ? `${summary.result.score}% accuracy`
                        : summary.result.score === total
                          ? `All ${total}`
                          : `${summary.result.score} of ${total}`}
                    </strong>
                    <span className={ui.revealCountry}>
                      in {formatTime(summary.result.timeMs)}
                      {missed.length > 0 && missed.length <= 12 && ` · missed ${missed.join(", ")}`}
                      {missed.length > 12 && ` · missed ${missed.length}`}
                    </span>
                  </div>
                  <div className={ui.revealPoints}>
                    {summary.previousBest
                      ? summary.isBest
                        ? "New personal best"
                        : `Your best is ${finding ? `${summary.previousBest.score}%` : `${summary.previousBest.score}/${total}`} in ${formatTime(summary.previousBest.timeMs)}`
                      : "First run saved as your best"}
                  </div>
                </div>
              </div>
            );
          })()}
          <div className={countryStyles.doneActions}>
            <button type="button" className={ui.ghostButton} onClick={() => switchMode(finding ? "name" : "find")}>
              {finding ? "Try typing them" : "Try pinning them"}
            </button>
            <button type="button" className={ui.primaryButton} onClick={start}>
              Play again
            </button>
          </div>
        </div>
      )}

      <div className={countryStyles.mapWrap} onMouseDown={(event) => event.preventDefault()}>
        <MapCanvas
          scene={board.scene}
          tall={region.code !== "USA"}
          shapes={shapes}
          markers={markers}
          onPick={finding && phase === "playing" ? pick : undefined}
          ariaLabel={finding ? `Map of the ${region.many}. Click the one that is named.` : `Blank map of the ${region.many}`}
        />
        {phase === "ready" && (
          <div className={countryStyles.cover}>
            <p>
              {finding ? (
                <>
                  Each {region.one} is named in turn; click it on the map. All{" "}
                  <strong>{total}</strong> come up once, with {TRIES} tries each: the first counts in
                  full, each miss for less, and after the third the answer is shown. Small ones are
                  ringed, and you can zoom in.
                </>
              ) : (
                <>
                  Name all <strong>{total}</strong> {region.many}. Type them in any order; each
                  fills in on the map. The stopwatch starts when you do, and there is no time limit.
                </>
              )}
            </p>
            <div className={countryStyles.variants} role="radiogroup" aria-label="How to play">
              <button type="button" role="radio" aria-checked={!finding} className={ui.segment} onClick={() => switchMode("name")}>
                Type them
              </button>
              <button type="button" role="radio" aria-checked={finding} className={ui.segment} onClick={() => switchMode("find")}>
                Pin them
              </button>
            </div>
            <button type="button" className={ui.startButton} onClick={start}>
              Start
            </button>
          </div>
        )}
      </div>

      {finding ? (
        <div className={findStyles.legend} aria-hidden="true">
          <span>
            <i className={findStyles.full} /> First try
          </span>
          <span>
            <i className={findStyles.part} /> Second or third try
          </span>
          <span>
            <i className={findStyles.miss} /> Missed
          </span>
        </div>
      ) : (
        !done && (
          <form onSubmit={submitName}>
            <div className={ui.inputRow}>
              <input
                ref={inputRef}
                className={`${ui.input} ${shaking ? ui.shake : ""}`}
                onAnimationEnd={() => setShaking(false)}
                value={guess}
                onChange={(e) => onType(e.target.value)}
                placeholder={phase === "playing" ? `Type a ${region.one}` : "Press Start to begin"}
                aria-label={`Type a ${region.one}`}
                disabled={phase !== "playing"}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="words"
                spellCheck={false}
              />
            </div>
            <div className={ui.status} aria-live="polite">
              {notice ? (
                <span className={ui.notice}>{notice}</span>
              ) : lastFound ? (
                <span>
                  Got <strong>{lastFound}</strong>. {total - found.size} to go.
                </span>
              ) : (
                <span>Each one fills in as soon as you type it. Small typos count after Enter.</span>
              )}
            </div>
          </form>
        )
      )}
    </div>
  );
}

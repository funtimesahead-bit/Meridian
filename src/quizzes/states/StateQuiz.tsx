"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { geoCentroid, geoContains, geoArea } from "d3-geo";
import type { Polygon } from "geojson";
import MapCanvas, { type MapMarker, type MapShape, type Tone } from "@/components/map/MapCanvas";
import { Hud, gameStyles as ui } from "@/components/game/GameUi";
import { editDistance, normalize } from "@/games/name-the-city/match";
import { unitsOn, type Unit } from "@/learn/us-history/boundaries";
import { distanceKm } from "@/lib/geo/world";
import { formatTime, saveResult, useBests, type Result } from "@/lib/scores";
import { useStopwatch } from "@/lib/useStopwatch";
import countryStyles from "@/quizzes/countries/CountryQuiz.module.css";
import flagStyles from "@/quizzes/flags/FlagQuiz.module.css";
import findStyles from "@/quizzes/find/FindQuiz.module.css";
import { STATE_ALIASES, US_STATES, findStateQuiz } from "./data";

/* The two US state quizzes: type all 50 ("name"), or click the state that is
   named ("find"). Both draw the states from today's boundaries. */

type Phase = "ready" | "playing" | "done";

const TRIES = 3;
const CREDIT = [1, 2 / 3, 1 / 3];
const REVEAL_MS = 1800;
/** A click this close to a state (on water or just over a border) still counts as it. */
const NEAR_KM = 25;

/** Today's 50 states, by name. */
const STATES: Map<string, Unit> = (() => {
  const units = unitsOn(20250101).filter((u) => u.properties.t === "s");
  const byName = new Map(units.map((u) => [u.properties.n, u]));
  return new Map(US_STATES.flatMap((name) => (byName.get(name) ? [[name, byName.get(name)!] as const] : [])));
})();

/** The middle of a state's biggest piece, for labels and the answer marker. */
function labelOf(unit: Unit): [number, number] {
  const polys = unit.geometry.type === "Polygon" ? [unit.geometry.coordinates] : unit.geometry.coordinates;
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
  return geoCentroid(best ?? unit) as [number, number];
}

/** Rough distance from a point to a state's outline, from its vertices. */
function nearKm(unit: Unit, lon: number, lat: number): number {
  const polys = unit.geometry.type === "Polygon" ? [unit.geometry.coordinates] : unit.geometry.coordinates;
  let best = Infinity;
  for (const poly of polys) for (const ring of poly) for (const [x, y] of ring) best = Math.min(best, distanceKm(lon, lat, x, y));
  return best;
}

function stateAt(lon: number, lat: number, exclude?: string): string | null {
  for (const [name, unit] of STATES) if (geoContains(unit, [lon, lat])) return name;
  let best: string | null = null;
  let bestKm = NEAR_KM;
  for (const [name, unit] of STATES) {
    if (name === exclude) continue;
    const km = nearKm(unit, lon, lat);
    if (km < bestKm) {
      bestKm = km;
      best = name;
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

const NAMES = [...STATES.keys()];
const KEYS = NAMES.map((name) => ({ name, keys: [name, ...(STATE_ALIASES[name] ?? [])].map(normalize) }));

type Outcome = { credit: number; wrong: number };

export default function StateQuiz({ slug }: { slug: string }) {
  const quiz = findStateQuiz(slug)!;
  const finding = quiz.mode === "find";
  const gameKey = `quiz-${quiz.slug}`;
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
      setNotice(`“${guess.trim()}” isn't a US state.`);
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
    const clicked = stateAt(lon, lat);
    const nearTarget = !clicked || clicked === target ? false : nearKm(STATES.get(target)!, lon, lat) < 12;
    if (clicked === target || nearTarget) {
      setNotice(null);
      settle(target, { credit: CREDIT[wrong], wrong });
      return;
    }
    if (!clicked) {
      setNotice("That’s not a state. Clicks off the map don’t count as a try.");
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

  const shapes: MapShape[] = NAMES.map((name) => ({
    id: name,
    geo: STATES.get(name)!,
    style: "region",
    tone: toneOf(name),
  }));

  const markers: MapMarker[] = useMemo(() => {
    const list: MapMarker[] = [];
    const labelled = finding
      ? done
        ? NAMES
        : [...outcomes.keys()]
      : done
        ? NAMES
        : [...found];
    for (const name of labelled) {
      const [lon, lat] = labelOf(STATES.get(name)!);
      list.push({ id: name, lon, lat, size: 1.5, tone: "plain", label: name, labelOnHover: !done });
    }
    if (finding && giving && target) {
      const [lon, lat] = labelOf(STATES.get(target)!);
      list.push({ id: "answer", lon, lat, size: 6, tone: "accent", pulse: true, label: target });
    }
    return list;
  }, [finding, done, outcomes, found, giving, target]);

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
                  { label: "State", value: `${Math.min(answered + (phase === "playing" ? 1 : 0), total)}/${total}` },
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
                          ? "All 50 states"
                          : `${summary.result.score} of 50 states`}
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
                        : `Your best is ${finding ? `${summary.previousBest.score}%` : `${summary.previousBest.score}/50`} in ${formatTime(summary.previousBest.timeMs)}`
                      : "First run saved as your best"}
                  </div>
                </div>
              </div>
            );
          })()}
          <button type="button" className={ui.primaryButton} onClick={start}>
            Play again
          </button>
        </div>
      )}

      <div className={countryStyles.mapWrap} onMouseDown={(event) => event.preventDefault()}>
        <MapCanvas
          scene="usa"
          shapes={shapes}
          markers={markers}
          onPick={finding && phase === "playing" ? pick : undefined}
          ariaLabel={finding ? "Map of the US states. Click the named state." : "Blank map of the US states"}
        />
        {phase === "ready" && (
          <div className={countryStyles.cover}>
            <p>
              {finding ? (
                <>
                  A state is named; click it on the map. All <strong>50</strong> come up once each,
                  with {TRIES} tries per state: the first counts in full, each miss for less, and
                  after the third the answer is shown.
                </>
              ) : (
                <>
                  Name all <strong>50</strong> US states. Type them in any order; each fills in on
                  the map. The stopwatch starts when you do, and there is no time limit.
                </>
              )}
            </p>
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
                placeholder={phase === "playing" ? "Type a state" : "Press Start to begin"}
                aria-label="Type a state"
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
                <span>States fill in as soon as you type them. Small typos count after Enter.</span>
              )}
            </div>
          </form>
        )
      )}
    </div>
  );
}

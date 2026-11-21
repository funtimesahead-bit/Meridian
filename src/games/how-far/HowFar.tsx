"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MapCanvas, { type MapFocus, type MapMarker, type MapShape } from "@/components/map/MapCanvas";
import {
  ChoiceCards,
  Hud,
  ProgressBar,
  ResultsScreen,
  SetupScreen,
  gameStyles as ui,
  type Choice,
  type RoundRow,
} from "@/components/game/GameUi";
import { CITY_POOLS, type City } from "@/games/name-the-city/cities";
import { distanceKm } from "@/lib/geo/world";
import { formatTime, saveResult, useBests, type Result } from "@/lib/scores";
import { useStopwatch } from "@/lib/useStopwatch";
import styles from "./HowFar.module.css";

/* How Far? Two cities, one slider: guess the distance between them as the
   crow flies. The closer the guess, the more it scores. */

const GAME_KEY = "how-far";
const ROUNDS = 10;
const MAX_KM = 20_000;

type Difficulty = "easy" | "hard";

const DIFFICULTIES: Choice<Difficulty>[] = [
  { id: "easy", label: "Easy", meta: "famous cities", description: "The world's best-known cities." },
  { id: "hard", label: "Hard", meta: "any city", description: "Smaller capitals and far-flung places too." },
];

/** Points for a guess: full marks within 5%, nothing at 100% out. */
function pointsFor(guess: number, actual: number): number {
  const error = Math.abs(guess - actual) / actual;
  if (error <= 0.05) return 100;
  return Math.max(0, Math.round(100 * (1 - (error - 0.05) / 0.95)));
}

type Round = { a: City; b: City; km: number; guess?: number; points?: number };

function pickRounds(difficulty: Difficulty): Round[] {
  const pool =
    difficulty === "easy" ? CITY_POOLS.easy : [...CITY_POOLS.easy, ...CITY_POOLS.medium, ...CITY_POOLS.hard];
  const rounds: Round[] = [];
  const used = new Set<string>();
  for (let tries = 0; rounds.length < ROUNDS && tries < 5000; tries++) {
    const a = pool[Math.floor(Math.random() * pool.length)];
    const b = pool[Math.floor(Math.random() * pool.length)];
    if (a === b || used.has(a.id) || used.has(b.id)) continue;
    const km = distanceKm(a.lon, a.lat, b.lon, b.lat);
    if (km < 300) continue;
    used.add(a.id);
    used.add(b.id);
    rounds.push({ a, b, km });
  }
  return rounds;
}

/** The slider moves on a square-root scale, so short distances get room too. */
const toSlider = (km: number) => Math.round(Math.sqrt(km / MAX_KM) * 1000);
const fromSlider = (v: number) => Math.round(((v / 1000) ** 2 * MAX_KM) / 10) * 10;

type Phase = "setup" | "playing" | "done";

export default function HowFar() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [rounds, setRounds] = useState<Round[]>([]);
  const [index, setIndex] = useState(0);
  const [slider, setSlider] = useState(toSlider(5000));
  const [summary, setSummary] = useState<{ result: Result; isBest: boolean; previousBest?: Result } | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const clock = useStopwatch();
  const bests = useBests(GAME_KEY);

  const round = rounds[index];
  const answered = round?.guess !== undefined;
  const guess = fromSlider(slider);
  const total = rounds.reduce((s, r) => s + (r.points ?? 0), 0);

  const start = () => {
    setRounds(pickRounds(difficulty));
    setIndex(0);
    setSlider(toSlider(5000));
    setSummary(null);
    clock.begin();
    setPhase("playing");
  };

  const lockIn = useCallback(() => {
    if (!round || answered) return;
    const points = pointsFor(guess, round.km);
    setRounds((all) => all.map((r, i) => (i === index ? { ...r, guess, points } : r)));
  }, [round, answered, guess, index]);

  useEffect(() => {
    if (answered) nextRef.current?.focus({ preventScroll: true });
  }, [answered]);

  const next = () => {
    if (index + 1 < rounds.length) {
      setIndex(index + 1);
      setSlider(toSlider(5000));
      return;
    }
    const result: Result = { score: total, max: ROUNDS * 100, timeMs: clock.stop(), date: new Date().toISOString() };
    setSummary({ result, ...saveResult(GAME_KEY, difficulty, result) });
    setPhase("done");
  };

  const markers: MapMarker[] = useMemo(
    () =>
      round
        ? [round.a, round.b].map((c) => ({ id: c.id, lon: c.lon, lat: c.lat, tone: "accent" as const, size: 5, label: c.name }))
        : [],
    [round],
  );

  const shapes: MapShape[] = useMemo(
    () =>
      round && answered
        ? [{ id: "line", style: "line", geo: { type: "LineString", coordinates: [[round.a.lon, round.a.lat], [round.b.lon, round.b.lat]] } }]
        : [],
    [round, answered],
  );

  const focus: MapFocus | undefined = useMemo(
    () =>
      round
        ? {
            key: `${round.a.id}-${round.b.id}`,
            geo: { type: "MultiPoint", coordinates: [[round.a.lon, round.a.lat], [round.b.lon, round.b.lat]] },
            pad: 1.8,
            maxZoom: 5,
          }
        : undefined,
    [round],
  );

  if (phase === "setup") {
    return (
      <SetupScreen
        title="How Far?"
        lede="Two cities, one slider. Guess the distance between them as the crow flies. Within 5% is full marks; the further out, the less it scores."
        best={bests[difficulty]}
        onStart={start}
        rules={[
          `${ROUNDS} pairs a game, up to 100 points each`,
          "Distances are great-circle distances, the shortest path over the globe",
          "Both cities are marked on the map; the line between them appears after you guess",
        ]}
      >
        <ChoiceCards title="Difficulty" options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
      </SetupScreen>
    );
  }

  if (phase === "done" && summary) {
    const rows: RoundRow[] = rounds.map((r, i) => ({
      id: String(i),
      ok: (r.points ?? 0) >= 70,
      title: `${r.a.name} → ${r.b.name}`,
      subtitle: `${Math.round(r.km).toLocaleString("en")} km`,
      note: `You said ${r.guess?.toLocaleString("en")} km`,
      points: `+${r.points}`,
    }));
    return (
      <div className={ui.game}>
        <ResultsScreen
          kicker={`How Far? · ${DIFFICULTIES.find((d) => d.id === difficulty)?.label}`}
          result={summary.result}
          isBest={summary.isBest}
          previousBest={summary.previousBest}
          stats={[
            { label: "Average error", value: `${Math.round((rounds.reduce((s, r) => s + Math.abs((r.guess ?? 0) - r.km) / r.km, 0) / rounds.length) * 100)}%` },
            { label: "Time", value: formatTime(summary.result.timeMs) },
          ]}
          rounds={rows}
          onAgain={start}
          onSettings={() => setPhase("setup")}
        />
      </div>
    );
  }

  if (!round) return null;
  const off = answered ? Math.round(((round.guess! - round.km) / round.km) * 100) : 0;

  return (
    <div className={ui.game}>
      <Hud
        badge={DIFFICULTIES.find((d) => d.id === difficulty)?.label}
        stats={[
          { label: "Pair", value: `${index + 1}/${rounds.length}` },
          { label: "Score", value: total },
          { label: "Time", value: formatTime(clock.elapsed) },
        ]}
        onQuit={() => {
          clock.stop();
          setPhase("setup");
        }}
      />
      <ProgressBar
        steps={rounds.map((r, i) =>
          r.points !== undefined ? (r.points >= 70 ? "good" : "bad") : i === index ? "now" : "todo",
        )}
      />

      <p className={styles.question}>
        How far is it from <strong>{round.a.name}</strong>
        <span className={styles.country}> ({round.a.country})</span> to <strong>{round.b.name}</strong>
        <span className={styles.country}> ({round.b.country})</span>?
      </p>

      <div className={styles.slider}>
        <span className={`mono ${styles.value}`}>
          {(answered ? round.guess! : guess).toLocaleString("en")} km
        </span>
        <input
          type="range"
          min={0}
          max={1000}
          value={answered ? toSlider(round.guess!) : slider}
          onChange={(e) => setSlider(Number(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") lockIn();
          }}
          disabled={answered}
          aria-label="Your guess in kilometres"
          autoFocus
        />
        <div className={styles.scale} aria-hidden="true">
          {[0, 500, 2000, 5000, 10000, 20000].map((km) => (
            <span key={km} style={{ left: `${toSlider(km) / 10}%` }}>
              {km >= 1000 ? `${km / 1000}k` : km}
            </span>
          ))}
        </div>
        {answered && (
          <span className={styles.actual} style={{ left: `${toSlider(round.km) / 10}%` }}>
            ▲ {Math.round(round.km).toLocaleString("en")} km
          </span>
        )}
      </div>

      {answered ? (
        <div className={ui.reveal} aria-live="polite">
          <div className={`${ui.revealText} ${(round.points ?? 0) >= 70 ? ui.good : ui.bad}`}>
            <span className={ui.revealMark} aria-hidden="true">
              {(round.points ?? 0) >= 70 ? "✓" : "✕"}
            </span>
            <div>
              <div className={ui.revealCity}>
                <strong>{Math.round(round.km).toLocaleString("en")} km</strong>
                <span className={ui.revealCountry}>
                  {off === 0 ? "spot on" : `${Math.abs(off)}% ${off > 0 ? "too far" : "too short"}`}
                </span>
              </div>
              <div className={ui.revealPoints}>+{round.points} points</div>
            </div>
          </div>
          <button ref={nextRef} type="button" className={ui.primaryButton} onClick={next}>
            {index + 1 < rounds.length ? "Next pair" : "See results"}
          </button>
        </div>
      ) : (
        <button type="button" className={ui.startButton} onClick={lockIn}>
          Lock in {guess.toLocaleString("en")} km
        </button>
      )}

      <div onMouseDown={(event) => event.preventDefault()}>
        <MapCanvas scene="world" markers={markers} shapes={shapes} focus={focus} ariaLabel={`Map showing ${round.a.name} and ${round.b.name}`} />
      </div>
    </div>
  );
}

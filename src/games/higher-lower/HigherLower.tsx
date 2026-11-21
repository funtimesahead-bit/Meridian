"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChoiceCards, Hud, SetupScreen, gameStyles as ui, type Choice } from "@/components/game/GameUi";
import { normalize } from "@/games/name-the-city/match";
import { countryName, formatPopulation, loadCities, type RingCity } from "@/games/rings/data";
import { formatTime, saveResult, useBests, type Result } from "@/lib/scores";
import { useStopwatch } from "@/lib/useStopwatch";
import styles from "./HigherLower.module.css";

/* Higher or Lower: one city's population is shown, the next is hidden. Is it
   bigger or smaller? Keep going until you get one wrong. */

const GAME_KEY = "higher-or-lower";

type Difficulty = "easy" | "hard";

const DIFFICULTIES: Choice<Difficulty>[] = [
  {
    id: "easy",
    label: "Easy",
    meta: "3M+ people",
    description: "Big, famous cities, and the two are never too close in size.",
  },
  {
    id: "hard",
    label: "Hard",
    meta: "1M+ people",
    description: "Any city of a million or more, often within a few hundred thousand of each other.",
  },
];

/** City-data entries that are really districts of a bigger city. */
const NOT_CITIES = new Set(
  ["Brooklyn", "Queens", "Manhattan", "The Bronx", "Staten Island", "Iztapalapa", "Gustavo Adolfo Madero", "Soweto", "Sadr City", "Budta", "Malingao"].map(normalize),
);

function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/** The next city: different from the last few, and a fair gap in size. */
function nextCity(pool: RingCity[], current: RingCity, recent: Set<number>, difficulty: Difficulty): RingCity {
  for (let attempt = 0; attempt < 400; attempt++) {
    const city = pick(pool);
    if (city === current || recent.has(city.id)) continue;
    const ratio = Math.max(city.population, current.population) / Math.min(city.population, current.population);
    if (difficulty === "easy" ? ratio < 1.25 : ratio < 1.04 || ratio > 2.2) continue;
    return city;
  }
  return pick(pool.filter((c) => c !== current));
}

type Phase = "loading" | "setup" | "playing" | "reveal" | "over";

export default function HigherLower() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [cities, setCities] = useState<RingCity[]>([]);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [current, setCurrent] = useState<RingCity | null>(null);
  const [challenger, setChallenger] = useState<RingCity | null>(null);
  const [streak, setStreak] = useState(0);
  const [lastRight, setLastRight] = useState(true);
  const [shown, setShown] = useState(0);
  const [summary, setSummary] = useState<{ result: Result; isBest: boolean; previousBest?: Result } | null>(null);
  const recent = useRef(new Set<number>());
  const nextRef = useRef<HTMLButtonElement>(null);

  const clock = useStopwatch();
  const bests = useBests(GAME_KEY);

  useEffect(() => {
    loadCities()
      .then((data) => {
        setCities(data.cities.filter((c) => c.population >= 1_000_000 && !NOT_CITIES.has(normalize(c.name))));
        setPhase("setup");
      })
      .catch(() => setPhase("setup"));
  }, []);

  const pool = useCallback(
    () => cities.filter((c) => c.population >= (difficulty === "easy" ? 3_000_000 : 1_000_000)),
    [cities, difficulty],
  );

  const start = () => {
    const list = pool();
    if (list.length < 10) return;
    const first = pick(list);
    recent.current = new Set([first.id]);
    setCurrent(first);
    setChallenger(nextCity(list, first, recent.current, difficulty));
    setStreak(0);
    setSummary(null);
    clock.begin();
    setPhase("playing");
  };

  const choose = useCallback(
    (higher: boolean) => {
      if (phase !== "playing" || !current || !challenger) return;
      const right = higher ? challenger.population >= current.population : challenger.population <= current.population;
      setLastRight(right);
      setShown(0);
      setPhase("reveal");
      if (right) setStreak((s) => s + 1);
    },
    [phase, current, challenger],
  );

  // Count the hidden population up when it is revealed.
  useEffect(() => {
    if (phase !== "reveal" || !challenger) return;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 700);
      setShown(Math.round(challenger.population * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(step);
      else nextRef.current?.focus({ preventScroll: true });
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [phase, challenger]);

  const next = useCallback(() => {
    if (phase !== "reveal" || !challenger || !current) return;
    if (!lastRight) {
      const result: Result = { score: streak, max: 0, timeMs: clock.stop(), date: new Date().toISOString() };
      setSummary({ result, ...saveResult(GAME_KEY, difficulty, result) });
      setPhase("over");
      return;
    }
    recent.current.add(challenger.id);
    if (recent.current.size > 40) recent.current = new Set([...recent.current].slice(-30));
    setCurrent(challenger);
    setChallenger(nextCity(pool(), challenger, recent.current, difficulty));
    setPhase("playing");
  }, [phase, challenger, current, lastRight, streak, clock, difficulty, pool]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (phase === "playing" && (event.key === "ArrowUp" || event.key === "h")) choose(true);
      else if (phase === "playing" && (event.key === "ArrowDown" || event.key === "l")) choose(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, choose]);

  if (phase === "loading") {
    return (
      <div className="page loading" role="status">
        <span className="loading__spinner" aria-hidden="true" />
        Loading cities…
      </div>
    );
  }

  if (phase === "setup") {
    const best = bests[difficulty];
    return (
      <SetupScreen
        title="Higher or Lower"
        lede="One city's population is shown. Is the next city bigger or smaller? Keep going until you get one wrong."
        onStart={start}
        startNote={best ? <>Your best here: <strong className="mono">{best.score}</strong> in a row</> : "No streak saved for this setup yet."}
        rules={[
          "Populations are for the city itself, from GeoNames, not the wider metro area",
          "One wrong answer ends the run; your score is your streak",
          "Keyboard: ↑ for higher, ↓ for lower, Enter to carry on",
        ]}
      >
        <ChoiceCards title="Difficulty" options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
      </SetupScreen>
    );
  }

  if (!current || !challenger) return null;
  const revealed = phase === "reveal" || phase === "over";
  const best = bests[difficulty];

  return (
    <div className={ui.game}>
      <Hud
        badge={DIFFICULTIES.find((d) => d.id === difficulty)?.label}
        stats={[
          { label: "Streak", value: streak },
          { label: "Best", value: best ? best.score : "–" },
          { label: "Time", value: formatTime(clock.elapsed) },
        ]}
        onQuit={() => {
          clock.stop();
          setPhase("setup");
        }}
        quitLabel={phase === "over" ? "Settings" : "Quit"}
      />

      <div className={styles.duel}>
        <div className={styles.card}>
          <span className={styles.country}>{countryName(current.countryCode)}</span>
          <span className={styles.name}>{current.name}</span>
          <span className={`mono ${styles.pop}`}>{current.population.toLocaleString("en")}</span>
          <span className={styles.caption}>people</span>
        </div>
        <span className={styles.vs}>vs</span>
        <div className={`${styles.card} ${revealed ? (lastRight ? styles.right : styles.wrong) : ""}`}>
          <span className={styles.country}>{countryName(challenger.countryCode)}</span>
          <span className={styles.name}>{challenger.name}</span>
          {revealed ? (
            <>
              <span className={`mono ${styles.pop}`}>{shown.toLocaleString("en")}</span>
              <span className={styles.caption}>
                {challenger.population >= current.population ? "bigger" : "smaller"} by{" "}
                {formatPopulation(Math.abs(challenger.population - current.population))}
              </span>
            </>
          ) : (
            <div className={styles.buttons}>
              <button type="button" className={ui.primaryButton} onClick={() => choose(true)}>
                ▲ Higher
              </button>
              <button type="button" className={ui.ghostButton} onClick={() => choose(false)}>
                ▼ Lower
              </button>
            </div>
          )}
        </div>
      </div>

      {phase === "reveal" && (
        <div className={ui.reveal} aria-live="polite">
          <div className={`${ui.revealText} ${lastRight ? ui.good : ui.bad}`}>
            <span className={ui.revealMark} aria-hidden="true">
              {lastRight ? "✓" : "✕"}
            </span>
            <div className={ui.revealCity}>
              <strong>{lastRight ? `Right · ${streak} in a row` : "Wrong"}</strong>
            </div>
          </div>
          <button ref={nextRef} type="button" className={ui.primaryButton} onClick={next}>
            {lastRight ? "Next city" : "See result"}
          </button>
        </div>
      )}

      {phase === "over" && summary && (
        <div className={styles.over} aria-live="polite">
          <p className={styles.overKicker}>Run over</p>
          <p className={styles.overScore}>
            <span className="mono">{summary.result.score}</span> in a row
          </p>
          <p className={styles.caption}>
            {summary.isBest
              ? summary.previousBest
                ? `New best (was ${summary.previousBest.score})`
                : "First streak saved"
              : summary.previousBest
                ? `Your best is ${summary.previousBest.score}`
                : ""}
          </p>
          <button type="button" className={ui.startButton} onClick={start} autoFocus>
            Play again
          </button>
        </div>
      )}
    </div>
  );
}

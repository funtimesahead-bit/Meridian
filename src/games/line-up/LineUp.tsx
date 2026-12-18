"use client";

import { useEffect, useRef, useState } from "react";
import { Hud, ProgressBar, ResultsScreen, SetupScreen, gameStyles as ui, type RoundRow } from "@/components/game/GameUi";
import { normalize } from "@/games/name-the-city/match";
import { countryName, formatPopulation, loadCities, type RingCity } from "@/games/rings/data";
import { formatTime, saveResult, useBests, type Result } from "@/lib/scores";
import { useStopwatch } from "@/lib/useStopwatch";
import styles from "./LineUp.module.css";

/* Line Up: five cities; put them in order of population, biggest first.
   A point for every city in the right place. */

const GAME_KEY = "line-up";
const ROUNDS = 8;
const PER_ROUND = 5;

/** City-data entries that are really districts of a bigger city. */
const NOT_CITIES = new Set(
  ["Brooklyn", "Queens", "Manhattan", "The Bronx", "Staten Island", "Iztapalapa", "Gustavo Adolfo Madero", "Soweto", "Sadr City", "Budta", "Malingao"].map(normalize),
);

type Round = { cities: RingCity[]; order: number[]; checked: boolean };

/** Five cities of clearly different sizes (each at least 10% apart). */
function pickFive(pool: RingCity[], used: Set<number>): RingCity[] {
  for (let attempt = 0; attempt < 500; attempt++) {
    const picked: RingCity[] = [];
    for (let tries = 0; tries < 200 && picked.length < PER_ROUND; tries++) {
      const c = pool[Math.floor(Math.random() * pool.length)];
      if (used.has(c.id) || picked.includes(c)) continue;
      if (picked.some((p) => Math.max(p.population, c.population) / Math.min(p.population, c.population) < 1.1)) continue;
      picked.push(c);
    }
    if (picked.length === PER_ROUND) {
      picked.forEach((c) => used.add(c.id));
      return picked;
    }
  }
  return pool.slice(0, PER_ROUND);
}

const pointsOf = (r: Round) => {
  const truth = [...r.cities].sort((a, b) => b.population - a.population);
  return r.order.filter((i, place) => r.cities[i] === truth[place]).length;
};

type Phase = "loading" | "setup" | "playing" | "done";

export default function LineUp() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [pool, setPool] = useState<RingCity[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [index, setIndex] = useState(0);
  const [summary, setSummary] = useState<{ result: Result; isBest: boolean; previousBest?: Result } | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const clock = useStopwatch();
  const bests = useBests(GAME_KEY);

  useEffect(() => {
    loadCities()
      .then((data) => {
        setPool(data.cities.filter((c) => c.population >= 1_000_000 && !NOT_CITIES.has(normalize(c.name))));
        setPhase("setup");
      })
      .catch(() => setPhase("setup"));
  }, []);

  const round = rounds[index];
  const total = rounds.reduce((s, r) => s + (r.checked ? pointsOf(r) : 0), 0);

  useEffect(() => {
    if (round?.checked) nextRef.current?.focus({ preventScroll: true });
  }, [round?.checked]);

  const start = () => {
    const used = new Set<number>();
    setRounds(Array.from({ length: ROUNDS }, () => ({ cities: pickFive(pool, used), order: [], checked: false })));
    setIndex(0);
    setSummary(null);
    clock.begin();
    setPhase("playing");
  };

  const update = (next: Round) => setRounds((all) => all.map((r, i) => (i === index ? next : r)));

  /** Click a city to give it the next place; click a placed city to take it (and those after it) back. */
  const tap = (i: number) => {
    if (!round || round.checked) return;
    const at = round.order.indexOf(i);
    if (at >= 0) update({ ...round, order: round.order.slice(0, at) });
    else update({ ...round, order: [...round.order, i] });
  };

  const check = () => {
    if (!round || round.order.length < PER_ROUND) return;
    update({ ...round, checked: true });
  };

  const next = () => {
    if (index + 1 < rounds.length) {
      setIndex(index + 1);
      return;
    }
    const result: Result = { score: total, max: ROUNDS * PER_ROUND, timeMs: clock.stop(), date: new Date().toISOString() };
    setSummary({ result, ...saveResult(GAME_KEY, "all", result) });
    setPhase("done");
  };

  if (phase === "loading") {
    return (
      <div className="page loading" role="status">
        <span className="loading__spinner" aria-hidden="true" />
        Loading cities…
      </div>
    );
  }

  if (phase === "setup") {
    return (
      <SetupScreen
        title="Line Up"
        lede="Five cities. Put them in order of population, biggest first, by clicking them in that order. A point for every city in its right place."
        best={bests.all}
        onStart={start}
        rules={[
          `${ROUNDS} rounds of ${PER_ROUND} cities, so ${ROUNDS * PER_ROUND} points in all`,
          "Every city has at least a million people; no two are within 10% of each other",
          "Click a placed city again to take it back",
          "Populations are for the city itself, from GeoNames, not the wider metro area",
        ]}
      >
        <p className={ui.lede}>Ready when you are.</p>
      </SetupScreen>
    );
  }

  if (phase === "done" && summary) {
    const rows: RoundRow[] = rounds.map((r, i) => {
      const truth = [...r.cities].sort((a, b) => b.population - a.population);
      return {
        id: String(i),
        ok: pointsOf(r) === PER_ROUND,
        title: truth.map((c) => c.name).join(" › "),
        subtitle: `Round ${i + 1}`,
        points: `${pointsOf(r)}/${PER_ROUND}`,
      };
    });
    return (
      <div className={ui.game}>
        <ResultsScreen
          kicker="Line Up"
          result={summary.result}
          isBest={summary.isBest}
          previousBest={summary.previousBest}
          stats={[
            { label: "Points", value: `${summary.result.score}/${summary.result.max}` },
            { label: "Time", value: formatTime(summary.result.timeMs) },
          ]}
          rounds={rows}
          onAgain={start}
          onSettings={() => setPhase("setup")}
          settingsLabel="Back"
        />
      </div>
    );
  }

  if (!round) return null;
  const truth = [...round.cities].sort((a, b) => b.population - a.population);

  return (
    <div className={ui.game}>
      <Hud
        stats={[
          { label: "Round", value: `${index + 1}/${rounds.length}` },
          { label: "Points", value: total },
          { label: "Time", value: formatTime(clock.elapsed) },
        ]}
        onQuit={() => {
          clock.stop();
          setPhase("setup");
        }}
      />
      <ProgressBar
        steps={rounds.map((r, i) =>
          r.checked ? (pointsOf(r) === PER_ROUND ? "good" : "bad") : i === index ? "now" : "todo",
        )}
      />
      <p className={styles.question}>
        {round.checked ? "The real order" : "Click the cities from biggest to smallest"}
      </p>

      <div className={styles.list}>
        {round.checked
          ? truth.map((c, place) => {
              const yours = round.order[place] !== undefined ? round.cities[round.order[place]] : null;
              const ok = yours === c;
              return (
                <div key={c.id} className={`${styles.row} ${ok ? styles.ok : styles.no}`}>
                  <span className={styles.place}>{place + 1}</span>
                  <span className={styles.city}>
                    {c.name}
                    <span className={styles.country}>{countryName(c.countryCode)}</span>
                  </span>
                  <span className={`mono ${styles.pop}`}>{formatPopulation(c.population)}</span>
                  <span className={styles.yours}>{ok ? "✓" : yours ? `you: ${yours.name}` : ""}</span>
                </div>
              );
            })
          : round.cities.map((c, i) => {
              const at = round.order.indexOf(i);
              return (
                <button key={c.id} type="button" className={`${styles.row} ${styles.pick} ${at >= 0 ? styles.placed : ""}`} onClick={() => tap(i)}>
                  <span className={styles.place}>{at >= 0 ? at + 1 : ""}</span>
                  <span className={styles.city}>
                    {c.name}
                    <span className={styles.country}>{countryName(c.countryCode)}</span>
                  </span>
                </button>
              );
            })}
      </div>

      {round.checked ? (
        <div className={ui.reveal} aria-live="polite">
          <div className={`${ui.revealText} ${pointsOf(round) === PER_ROUND ? ui.good : ui.bad}`}>
            <span className={ui.revealMark} aria-hidden="true">
              {pointsOf(round) === PER_ROUND ? "✓" : "✕"}
            </span>
            <div className={ui.revealCity}>
              <strong>
                {pointsOf(round)} of {PER_ROUND} in the right place
              </strong>
            </div>
          </div>
          <button ref={nextRef} type="button" className={ui.primaryButton} onClick={next}>
            {index + 1 < rounds.length ? "Next round" : "See results"}
          </button>
        </div>
      ) : (
        <button type="button" className={ui.startButton} onClick={check} disabled={round.order.length < PER_ROUND}>
          {round.order.length < PER_ROUND ? `${PER_ROUND - round.order.length} left to place` : "Check my order"}
        </button>
      )}
    </div>
  );
}

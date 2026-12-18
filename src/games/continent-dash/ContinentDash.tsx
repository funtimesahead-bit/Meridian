"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Hud, SetupScreen, gameStyles as ui } from "@/components/game/GameUi";
import { WORLD_COUNTRIES, type WorldCountry } from "@/lib/geo/countries";
import { CONTINENTS, codeOf, continentsOf, type ContinentCode } from "@/lib/geo/countryInfo";
import { saveResult, useBests, type Result } from "@/lib/scores";
import codes from "@/quizzes/flags/codes.json";
import styles from "./ContinentDash.module.css";

/* Continent Dash: countries flash up one after another; hit the continent
   each one is in before the minute runs out. A wrong answer costs time. */

const GAME_KEY = "continent-dash";
const SECONDS = 60;
const PENALTY_MS = 3000;
const CODES = codes as Record<string, string>;

type Card = { country: WorldCountry; continents: ContinentCode[] };

const DECK: Card[] = WORLD_COUNTRIES.flatMap((country) => {
  const code = codeOf(country);
  if (!code) return [];
  const continents = continentsOf(code, 0, 0).filter((c) => c !== "AN");
  return continents.length ? [{ country, continents }] : [];
});

function draw(previous?: Card): Card {
  for (let i = 0; i < 10; i++) {
    const card = DECK[Math.floor(Math.random() * DECK.length)];
    if (card !== previous) return card;
  }
  return DECK[0];
}

type Phase = "setup" | "playing" | "done";
type Flash = { kind: "right" | "wrong"; answer?: string; id: number };

export default function ContinentDash() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [card, setCard] = useState<Card>(() => DECK[0]);
  const [right, setRight] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [endsAt, setEndsAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [flash, setFlash] = useState<Flash | null>(null);
  const [missed, setMissed] = useState<{ name: string; answer: string }[]>([]);
  const [summary, setSummary] = useState<{ result: Result; isBest: boolean; previousBest?: Result } | null>(null);
  const bests = useBests(GAME_KEY);
  const doneRef = useRef(false);

  const remaining = Math.max(0, endsAt - now);

  const start = () => {
    doneRef.current = false;
    setCard(draw());
    setRight(0);
    setWrong(0);
    setMissed([]);
    setFlash(null);
    setSummary(null);
    const t = Date.now();
    setNow(t);
    setEndsAt(t + SECONDS * 1000);
    setPhase("playing");
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [phase]);

  // Time up.
  useEffect(() => {
    if (phase !== "playing" || remaining > 0 || doneRef.current) return;
    doneRef.current = true;
    const result: Result = { score: right, max: right + wrong, timeMs: SECONDS * 1000, date: new Date().toISOString() };
    setSummary({ result, ...saveResult(GAME_KEY, "all", result) });
    setPhase("done");
  }, [phase, remaining, right, wrong]);

  const answer = useCallback(
    (continent: ContinentCode) => {
      if (phase !== "playing") return;
      if (card.continents.includes(continent)) {
        setRight((n) => n + 1);
        setFlash({ kind: "right", id: Date.now() });
      } else {
        const names = card.continents.map((c) => CONTINENTS.find((x) => x.code === c)?.name).join(" or ");
        setWrong((n) => n + 1);
        setMissed((m) => [...m, { name: card.country.name, answer: names }]);
        setFlash({ kind: "wrong", answer: `${card.country.name} is in ${names}`, id: Date.now() });
        setEndsAt((e) => e - PENALTY_MS);
      }
      setCard((c) => draw(c));
    },
    [phase, card],
  );

  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= CONTINENTS.length) answer(CONTINENTS[n - 1].code);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, answer]);

  if (phase === "setup") {
    const best = bests.all;
    return (
      <SetupScreen
        title="Continent Dash"
        lede="Countries flash up one after another. Hit the continent each one is in, as fast as you can, before the minute runs out."
        onStart={start}
        startNote={best ? <>Your best: <strong className="mono">{best.score}</strong> right in a minute</> : "No score saved yet."}
        rules={[
          `${SECONDS} seconds; every right answer scores a point`,
          `A wrong answer costs ${PENALTY_MS / 1000} seconds`,
          "Countries in two continents (Russia, Turkey, Egypt...) accept either",
          "Keyboard: 1 to 6 for the continents, in the order shown",
        ]}
      >
        <p className={ui.lede}>Ready when you are.</p>
      </SetupScreen>
    );
  }

  if (phase === "done" && summary) {
    return (
      <div className={ui.game}>
        <div className={styles.over}>
          <p className={styles.overKicker}>Time</p>
          <p className={styles.overScore}>
            <span className="mono">{summary.result.score}</span> right
          </p>
          <p className={styles.sub}>
            {wrong} wrong ·{" "}
            {summary.isBest
              ? summary.previousBest
                ? `new best (was ${summary.previousBest.score})`
                : "first score saved"
              : summary.previousBest
                ? `your best is ${summary.previousBest.score}`
                : ""}
          </p>
          {missed.length > 0 && (
            <ul className={styles.missed}>
              {missed.map((m, i) => (
                <li key={i}>
                  <strong>{m.name}</strong> is in {m.answer}
                </li>
              ))}
            </ul>
          )}
          <div className={styles.actions}>
            <button type="button" className={ui.ghostButton} onClick={() => setPhase("setup")}>
              Back
            </button>
            <button type="button" className={ui.startButton} onClick={start} autoFocus>
              Play again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={ui.game}>
      <Hud
        stats={[
          { label: "Right", value: right },
          { label: "Wrong", value: wrong },
          { label: "Time", value: `${Math.ceil(remaining / 1000)}s` },
        ]}
        onQuit={() => setPhase("setup")}
      />
      <div className={styles.timer} aria-hidden="true">
        <span style={{ width: `${(remaining / (SECONDS * 1000)) * 100}%` }} className={remaining < 10000 ? styles.low : ""} />
      </div>
      <div key={card.country.name} className={styles.stage}>
        {CODES[card.country.name] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/flags/world/${CODES[card.country.name]}.svg`} alt="" className={styles.flag} draggable={false} />
        )}
        <p className={styles.country}>{card.country.name}</p>
      </div>
      <p className={styles.feedback} aria-live="polite">
        {flash?.answer ? <span className={styles.bad}>{flash.answer}</span> : " "}
      </p>
      <div className={styles.buttons}>
        {CONTINENTS.map((c, i) => (
          <button key={c.code} type="button" className={styles.continent} onClick={() => answer(c.code)}>
            <span className={styles.num}>{i + 1}</span>
            {c.name}
          </button>
        ))}
      </div>
    </div>
  );
}

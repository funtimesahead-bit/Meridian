"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Hud, ProgressBar, gameStyles as ui } from "@/components/game/GameUi";
import { SIZE, silhouette } from "@/dailies/outline/shape";
import outlineStyles from "@/dailies/outline/Outline.module.css";
import { editDistance, normalize } from "@/games/name-the-city/match";
import { WORLD_COUNTRIES, type WorldCountry } from "@/lib/geo/countries";
import { formatTime, saveResult, useBests, type Result } from "@/lib/scores";
import { useStopwatch } from "@/lib/useStopwatch";
import { CAPITAL_QUIZZES } from "@/quizzes/capitals/data";
import { COUNTRY_QUIZZES } from "@/quizzes/countries/data";
import flagStyles from "@/quizzes/flags/FlagQuiz.module.css";
import nameStyles from "@/quizzes/name-flag/NameFlagQuiz.module.css";
import { AREAS, WORLD_ROUND, findOneByOneQuiz, type Area } from "./data";
import styles from "./OneByOne.module.css";

/* One thing at a time: a capital or an outline. Type the country it belongs
   to; exact names go straight through, small typos count after Enter, and
   Skip shows the answer for no credit. */

type Phase = "ready" | "playing" | "done";
type Outcome = "right" | "skipped";
type Item = { country: WorldCountry; capital?: string };

const COUNTRY_BY_NAME = new Map(WORLD_COUNTRIES.map((c) => [c.name, c]));
const CONTINENT_OF = new Map(COUNTRY_QUIZZES.flatMap((q) => q.countries.map((c) => [c.name, q.region] as const)));
const CAPITAL_OF = new Map(
  CAPITAL_QUIZZES.find((q) => q.slug === "capitals-of-the-world")!.entries.map((e) => [e.place, e.capital]),
);

function allowedTypos(length: number): number {
  if (length <= 5) return 0;
  if (length <= 8) return 1;
  return 2;
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const keysOf = (c: WorldCountry) => [c.name, ...c.aliases].map(normalize);

function matches(country: WorldCountry, text: string): boolean {
  const key = normalize(text);
  if (!key) return false;
  const keys = keysOf(country);
  if (keys.includes(key)) return true;
  return keys.some((k) => {
    const budget = allowedTypos(k.length);
    return budget > 0 && Math.abs(k.length - key.length) <= budget && editDistance(key, k) <= budget;
  });
}

export default function OneByOne({ slug }: { slug: string }) {
  const quiz = findOneByOneQuiz(slug)!;
  const isCapital = quiz.kind === "capital";
  const [area, setArea] = useState<Area>("World");
  const gameKey = `quiz-${quiz.slug}`;
  const bests = useBests(gameKey);

  /** Every country that can be asked in an area. */
  const pool = useMemo(() => {
    const items: Item[] = [];
    for (const [name, continent] of CONTINENT_OF) {
      if (area !== "World" && continent !== area) continue;
      const country = COUNTRY_BY_NAME.get(name);
      if (!country) continue;
      if (isCapital) {
        const capital = CAPITAL_OF.get(name);
        if (capital) items.push({ country, capital });
      } else if (country.shapes.length) {
        items.push({ country });
      }
    }
    return items;
  }, [area, isCapital]);

  const [phase, setPhase] = useState<Phase>("ready");
  const [order, setOrder] = useState<Item[]>([]);
  const [step, setStep] = useState(0);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [guess, setGuess] = useState("");
  const [shaking, setShaking] = useState(false);
  const [showing, setShowing] = useState<Outcome | null>(null);
  const [summary, setSummary] = useState<{ result: Result; isBest: boolean; previousBest?: Result } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number | null>(null);
  const clock = useStopwatch();

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (phase === "playing" && !showing) inputRef.current?.focus({ preventScroll: true });
  }, [phase, showing, step]);

  const item = order[step];
  const shape = useMemo(() => (item && !isCapital ? silhouette(item.country) : null), [item, isCapital]);
  const right = outcomes.filter((o) => o === "right").length;
  const total = order.length;

  const start = () => {
    const set = shuffle(pool);
    setOrder(area === "World" ? set.slice(0, WORLD_ROUND) : set);
    setStep(0);
    setOutcomes([]);
    setGuess("");
    setShowing(null);
    setSummary(null);
    clock.begin();
    setPhase("playing");
  };

  const advance = (outcome: Outcome) => {
    const all = [...outcomes, outcome];
    setOutcomes(all);
    setShowing(outcome);
    setGuess("");
    timer.current = window.setTimeout(
      () => {
        setShowing(null);
        if (step + 1 >= order.length) {
          const score = all.filter((o) => o === "right").length;
          const result: Result = { score, max: order.length, timeMs: clock.stop(), date: new Date().toISOString() };
          setSummary({ result, ...saveResult(gameKey, area, result) });
          setPhase("done");
        } else setStep(step + 1);
      },
      outcome === "right" ? 450 : 1300,
    );
  };

  const onType = (text: string) => {
    setGuess(text);
    if (item && !showing && keysOf(item.country).includes(normalize(text))) advance("right");
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (phase !== "playing" || !item || showing || !guess.trim()) return;
    if (matches(item.country, guess)) advance("right");
    else setShaking(true);
  };

  const missed = order.filter((_, i) => outcomes[i] === "skipped").map((it) => it.country.name);
  const best = bests[area];

  return (
    <div className={flagStyles.quiz}>
      <Link href="/quizzes" className={ui.back}>
        ← Quizzes
      </Link>
      <div className={flagStyles.head}>
        <h1 className={flagStyles.title}>{quiz.title}</h1>
        <Hud
          stats={[
            { label: isCapital ? "Capital" : "Outline", value: total ? `${Math.min(step + 1, total)}/${total}` : "–" },
            { label: "Right", value: right },
            { label: "Time", value: formatTime(clock.elapsed) },
            ...(best ? [{ label: "Best", value: `${best.score}/${best.max} · ${formatTime(best.timeMs)}` }] : []),
          ]}
          onQuit={phase === "playing" ? () => setPhase("ready") : start}
          quitLabel={phase === "playing" ? "Quit" : phase === "done" ? "Play again" : "Start"}
        />
      </div>

      {phase === "ready" && (
        <div className={flagStyles.setup}>
          <p>
            {isCapital
              ? "A capital city is shown. Type the country it's the capital of."
              : "A country's outline is shown on its own, with no map around it. Type which country it is."}{" "}
            Exact names go straight through; small typos count after Enter. Skip if you&apos;re stuck,
            but it scores nothing. World games ask {WORLD_ROUND} at random; a continent asks all of
            its countries.
          </p>
          <div className={styles.areas} role="radiogroup" aria-label="Where">
            {AREAS.map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={area === a}
                className={ui.segment}
                onClick={() => setArea(a)}
              >
                {a}
              </button>
            ))}
          </div>
          <button type="button" className={ui.startButton} onClick={start} autoFocus>
            Start
          </button>
        </div>
      )}

      {phase === "playing" && item && (
        <>
          <ProgressBar
            steps={order.map((_, i) =>
              i < outcomes.length ? (outcomes[i] === "right" ? "good" : "bad") : i === step ? "now" : "todo",
            )}
          />
          <div className={`${nameStyles.stage} ${showing === "right" ? nameStyles.right : showing === "skipped" ? nameStyles.skipped : ""}`}>
            {isCapital ? (
              <p key={item.capital} className={styles.capital}>
                {item.capital}
              </p>
            ) : (
              shape && (
                <svg key={item.country.name} viewBox={`0 0 ${SIZE} ${SIZE}`} className={styles.outline} role="img" aria-label="A country's outline">
                  {shape.zone && <path d={shape.zone} className={outlineStyles.zone} />}
                  {shape.land && <path d={shape.land} className={outlineStyles.land} />}
                  {shape.islands.map(([x, y], i) => (
                    <circle key={i} cx={x} cy={y} r={3.2} className={outlineStyles.island} />
                  ))}
                </svg>
              )
            )}
            <p className={nameStyles.answer} aria-live="polite">
              {showing ? item.country.name : " "}
            </p>
          </div>
          <form onSubmit={submit}>
            <div className={ui.inputRow}>
              <input
                ref={inputRef}
                className={`${ui.input} ${shaking ? ui.shake : ""}`}
                onAnimationEnd={() => setShaking(false)}
                value={guess}
                onChange={(e) => onType(e.target.value)}
                placeholder="Type a country"
                aria-label="Which country?"
                disabled={Boolean(showing)}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="words"
                spellCheck={false}
              />
              <button type="button" className={ui.ghostButton} onClick={() => !showing && advance("skipped")} disabled={Boolean(showing)}>
                Skip
              </button>
            </div>
          </form>
        </>
      )}

      {phase === "done" && summary && (
        <div className={ui.reveal} aria-live="polite">
          <div className={`${ui.revealText} ${summary.result.score >= total * 0.8 ? ui.good : ui.bad}`}>
            <span className={ui.revealMark} aria-hidden="true">
              {summary.result.score >= total * 0.8 ? "✓" : "✕"}
            </span>
            <div>
              <div className={ui.revealCity}>
                <strong>
                  {summary.result.score} of {total}
                </strong>
                <span className={ui.revealCountry}>
                  {area} in {formatTime(summary.result.timeMs)}
                  {missed.length > 0 && missed.length <= 8 && ` · skipped ${missed.join(", ")}`}
                  {missed.length > 8 && ` · skipped ${missed.length}`}
                </span>
              </div>
              <div className={ui.revealPoints}>
                {summary.previousBest
                  ? summary.isBest
                    ? `New best (was ${summary.previousBest.score}/${summary.previousBest.max})`
                    : `Your best is ${summary.previousBest.score}/${summary.previousBest.max}`
                  : "First run saved as your best"}
              </div>
            </div>
          </div>
          <div className={styles.doneActions}>
            <button type="button" className={ui.ghostButton} onClick={() => setPhase("ready")}>
              Change area
            </button>
            <button type="button" className={ui.primaryButton} onClick={start}>
              Play again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

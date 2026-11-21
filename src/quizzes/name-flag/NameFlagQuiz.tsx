"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Hud, ProgressBar, gameStyles as ui } from "@/components/game/GameUi";
import { editDistance, normalize } from "@/games/name-the-city/match";
import { WORLD_COUNTRIES } from "@/lib/geo/countries";
import { formatTime, saveResult, useBests, type Result } from "@/lib/scores";
import { useStopwatch } from "@/lib/useStopwatch";
import type { Flag } from "@/quizzes/flags/data";
import flagStyles from "@/quizzes/flags/FlagQuiz.module.css";
import { findNameFlagQuiz } from "./data";
import styles from "./NameFlagQuiz.module.css";

/* Name the Flag: one flag at a time; type whose it is. Skipping shows the
   answer and scores nothing. */

type Phase = "ready" | "playing" | "done";

const ALIASES = new Map(WORLD_COUNTRIES.map((c) => [c.name, c.aliases]));
const SHOW_MS = 1100;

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

function matches(flag: Flag, text: string): boolean {
  const key = normalize(text);
  if (!key) return false;
  const keys = [flag.name, ...(ALIASES.get(flag.name) ?? [])].map(normalize);
  if (keys.includes(key)) return true;
  return keys.some((k) => {
    const budget = allowedTypos(k.length);
    return budget > 0 && Math.abs(k.length - key.length) <= budget && editDistance(key, k) <= budget;
  });
}

type Outcome = "right" | "skipped";

export default function NameFlagQuiz({ slug }: { slug: string }) {
  const quiz = findNameFlagQuiz(slug)!;
  const gameKey = `quiz-${quiz.slug}`;
  const total = quiz.flags.length;

  const [phase, setPhase] = useState<Phase>("ready");
  const [order, setOrder] = useState<Flag[]>([]);
  const [step, setStep] = useState(0);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [guess, setGuess] = useState("");
  const [shaking, setShaking] = useState(false);
  const [showing, setShowing] = useState<Outcome | null>(null);
  const [summary, setSummary] = useState<{ result: Result; isBest: boolean; previousBest?: Result } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number | null>(null);
  const clock = useStopwatch();
  const best = useBests(gameKey).all;

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (phase === "playing" && !showing) inputRef.current?.focus({ preventScroll: true });
  }, [phase, showing, step]);

  const flag = order[step];
  const right = outcomes.filter((o) => o === "right").length;

  const start = () => {
    setOrder(shuffle(quiz.flags));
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
          const result: Result = { score, max: total, timeMs: clock.stop(), date: new Date().toISOString() };
          setSummary({ result, ...saveResult(gameKey, "all", result) });
          setPhase("done");
        } else setStep(step + 1);
      },
      outcome === "right" ? 450 : SHOW_MS,
    );
  };

  const onType = (text: string) => {
    setGuess(text);
    // Exact names go straight through; typos wait for Enter.
    if (flag && !showing && [flag.name, ...(ALIASES.get(flag.name) ?? [])].map(normalize).includes(normalize(text))) {
      advance("right");
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (phase !== "playing" || !flag || showing || !guess.trim()) return;
    if (matches(flag, guess)) advance("right");
    else setShaking(true);
  };

  const missed = useMemo(
    () => order.filter((_, i) => outcomes[i] === "skipped").map((f) => f.name),
    [order, outcomes],
  );

  return (
    <div className={flagStyles.quiz}>
      <Link href="/quizzes" className={ui.back}>
        ← Quizzes
      </Link>
      <div className={flagStyles.head}>
        <h1 className={flagStyles.title}>{quiz.title}</h1>
        <Hud
          stats={[
            { label: "Flag", value: `${Math.min(step + 1, total)}/${total}` },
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
            All <strong>{total}</strong> flags of {quiz.region}, one at a time. Type whose flag it
            is; exact names go straight through and small typos count after Enter. Stuck? Skip
            to see the answer, but it scores nothing.
          </p>
          <button type="button" className={ui.startButton} onClick={start} autoFocus>
            Start
          </button>
        </div>
      )}

      {phase === "playing" && flag && (
        <>
          <ProgressBar
            steps={order.map((_, i) =>
              i < outcomes.length ? (outcomes[i] === "right" ? "good" : "bad") : i === step ? "now" : "todo",
            )}
          />
          <div className={`${styles.stage} ${showing === "right" ? styles.right : showing === "skipped" ? styles.skipped : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={flag.src} src={flag.src} alt="Whose flag is this?" className={styles.flag} draggable={false} />
            <p className={styles.answer} aria-live="polite">
              {showing ? flag.name : " "}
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
                placeholder={quiz.region === "the US" ? "Type a state" : "Type a country"}
                aria-label="Whose flag is this?"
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
                  {summary.result.score} of {total} flags
                </strong>
                <span className={ui.revealCountry}>
                  in {formatTime(summary.result.timeMs)}
                  {missed.length > 0 && missed.length <= 10 && ` · skipped ${missed.join(", ")}`}
                  {missed.length > 10 && ` · skipped ${missed.length}`}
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
          <button type="button" className={ui.primaryButton} onClick={start}>
            Play again
          </button>
        </div>
      )}
    </div>
  );
}

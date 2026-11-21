"use client";

import { useEffect, useRef, useState } from "react";
import { ChoiceCards, ChoiceSegments, Hud, SetupScreen, gameStyles as ui, type Choice } from "@/components/game/GameUi";
import { WORLD_COUNTRIES } from "@/lib/geo/countries";
import { CAPITALS } from "@/lib/geo/countryInfo";
import { formatTime, saveResult, useBests, type Result } from "@/lib/scores";
import { useStopwatch } from "@/lib/useStopwatch";
import codes from "@/quizzes/flags/codes.json";
import styles from "./Pairs.module.css";

/* Pairs: a memory game. Every card is face down; turn two at a time and
   match each flag to its country, or each country to its capital. */

const GAME_KEY = "pairs";
const PAIRS = 8;
/** How long a wrong pair stays face up. */
const PEEK_MS = 900;

type Mode = "flags" | "capitals";
type Difficulty = "famous" | "any";

const MODES: Choice<Mode>[] = [
  { id: "flags", label: "Flags", description: "Match each flag to the country it belongs to." },
  { id: "capitals", label: "Capitals", description: "Match each country to its capital city." },
];

const DIFFICULTIES: Choice<Difficulty>[] = [
  { id: "famous", label: "Famous countries" },
  { id: "any", label: "Any country" },
];

const CODES = codes as Record<string, string>;
const FAME = new Map(WORLD_COUNTRIES.map((c) => [c.name, c.fame]));

type Card = { id: number; pair: number; kind: "flag" | "name" | "capital"; text: string; src?: string };

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function deal(mode: Mode, difficulty: Difficulty): Card[] {
  const famous = (name: string) => difficulty === "any" || FAME.get(name) === "famous";
  if (mode === "flags") {
    const countries = shuffle(WORLD_COUNTRIES.filter((c) => CODES[c.name] && famous(c.name))).slice(0, PAIRS);
    return shuffle(
      countries.flatMap((c, pair) => [
        { id: pair * 2, pair, kind: "flag" as const, text: c.name, src: `/flags/world/${CODES[c.name]}.svg` },
        { id: pair * 2 + 1, pair, kind: "name" as const, text: c.name },
      ]),
    );
  }
  const capitals = shuffle(CAPITALS.filter((c) => famous(c.country.name))).slice(0, PAIRS);
  return shuffle(
    capitals.flatMap((c, pair) => [
      { id: pair * 2, pair, kind: "name" as const, text: c.country.name },
      { id: pair * 2 + 1, pair, kind: "capital" as const, text: c.capital },
    ]),
  );
}

type Phase = "setup" | "playing" | "done";

export default function Pairs() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [mode, setMode] = useState<Mode>("flags");
  const [difficulty, setDifficulty] = useState<Difficulty>("famous");
  const [cards, setCards] = useState<Card[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(() => new Set());
  const [turns, setTurns] = useState(0);
  const [summary, setSummary] = useState<{ result: Result; isBest: boolean; previousBest?: Result } | null>(null);
  const timer = useRef<number | null>(null);
  /** The cards face up this turn, kept in a ref so two quick clicks both count. */
  const openRef = useRef<number[]>([]);
  const turnsRef = useRef(0);
  const matchedRef = useRef<Set<number>>(new Set());
  const clock = useStopwatch();
  const bests = useBests(GAME_KEY);
  const setupKey = `${mode}-${difficulty}`;

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const start = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setCards(deal(mode, difficulty));
    openRef.current = [];
    turnsRef.current = 0;
    matchedRef.current = new Set();
    setOpen([]);
    setMatched(new Set());
    setTurns(0);
    setSummary(null);
    clock.begin();
    setPhase("playing");
  };

  const flip = (card: Card) => {
    const current = openRef.current;
    if (phase !== "playing" || matchedRef.current.has(card.pair) || current.includes(card.id) || current.length >= 2) return;
    const now = [...current, card.id];
    openRef.current = now;
    setOpen(now);
    if (now.length < 2) return;
    const [a, b] = now.map((id) => cards.find((c) => c.id === id)!);
    const turnCount = turnsRef.current + 1;
    turnsRef.current = turnCount;
    setTurns(turnCount);
    if (a.pair === b.pair) {
      const done = new Set(matchedRef.current).add(a.pair);
      matchedRef.current = done;
      setMatched(done);
      openRef.current = [];
      setOpen([]);
      if (done.size === PAIRS) {
        const result: Result = {
          score: Math.round((PAIRS / turnCount) * 100),
          max: 100,
          timeMs: clock.stop(),
          date: new Date().toISOString(),
        };
        setSummary({ result, ...saveResult(GAME_KEY, setupKey, result) });
        setPhase("done");
      }
    } else {
      timer.current = window.setTimeout(() => {
        openRef.current = [];
        setOpen([]);
      }, PEEK_MS);
    }
  };

  if (phase === "setup") {
    const best = bests[setupKey];
    return (
      <SetupScreen
        title="Pairs"
        lede="Every card starts face down. Turn over two at a time to find the matching pairs. Remember where everything is: the fewer turns you take, the better."
        onStart={start}
        startNote={best ? <>Your best here: <strong className="mono">{best.score}%</strong> in <span className="mono">{formatTime(best.timeMs)}</span></> : "No saved score for this setup yet."}
        rules={[
          `${PAIRS} pairs, ${PAIRS * 2} cards`,
          "A wrong pair turns back over after a moment",
          `Your score is your accuracy: ${PAIRS} pairs in ${PAIRS} turns is 100%`,
        ]}
      >
        <ChoiceCards title="Match" options={MODES} value={mode} onChange={setMode} />
        <ChoiceSegments title="Countries" options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
      </SetupScreen>
    );
  }

  return (
    <div className={ui.game}>
      <Hud
        badge={MODES.find((m) => m.id === mode)?.label}
        stats={[
          { label: "Pairs", value: `${matched.size}/${PAIRS}` },
          { label: "Turns", value: turns },
          { label: "Time", value: formatTime(clock.elapsed) },
        ]}
        onQuit={() => {
          clock.stop();
          setPhase("setup");
        }}
        quitLabel={phase === "done" ? "Settings" : "Quit"}
      />

      {phase === "done" && summary && (
        <div className={ui.reveal} aria-live="polite">
          <div className={`${ui.revealText} ${ui.good}`}>
            <span className={ui.revealMark} aria-hidden="true">
              ✓
            </span>
            <div>
              <div className={ui.revealCity}>
                <strong>All {PAIRS} pairs in {turns} turns</strong>
                <span className={ui.revealCountry}>
                  {summary.result.score}% accuracy · {formatTime(summary.result.timeMs)}
                </span>
              </div>
              <div className={ui.revealPoints}>
                {summary.isBest
                  ? summary.previousBest
                    ? `New best (was ${summary.previousBest.score}%)`
                    : "First score saved"
                  : summary.previousBest
                    ? `Your best is ${summary.previousBest.score}%`
                    : ""}
              </div>
            </div>
          </div>
          <button type="button" className={ui.primaryButton} onClick={start} autoFocus>
            Play again
          </button>
        </div>
      )}

      <div className={styles.grid}>
        {cards.map((card) => {
          const faceUp = open.includes(card.id) || matched.has(card.pair);
          const wrong = open.length === 2 && open.includes(card.id) && !matched.has(card.pair);
          return (
            <button
              key={card.id}
              type="button"
              className={`${styles.card} ${faceUp ? styles.up : ""} ${matched.has(card.pair) ? styles.matched : ""} ${wrong ? styles.wrong : ""}`}
              onClick={() => flip(card)}
              aria-label={faceUp ? (card.kind === "flag" ? `Flag of ${card.text}` : card.text) : "Face-down card"}
            >
              <span className={styles.inner}>
                <span className={styles.back} aria-hidden="true" />
                <span className={styles.front}>
                  {card.kind === "flag" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={card.src} alt="" draggable={false} />
                  ) : (
                    <span className={card.kind === "capital" ? styles.capital : styles.name}>{card.text}</span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

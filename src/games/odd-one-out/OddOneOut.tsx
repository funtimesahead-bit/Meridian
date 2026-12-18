"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Hud, ProgressBar, ResultsScreen, SetupScreen, gameStyles as ui, type RoundRow } from "@/components/game/GameUi";
import { allPrompts, type Prompt } from "@/dailies/expedition/prompts";
import { WORLD_COUNTRIES, type WorldCountry } from "@/lib/geo/countries";
import { COUNTRY_INFO, codeOf } from "@/lib/geo/countryInfo";
import { formatTime, saveResult, useBests, type Result } from "@/lib/scores";
import { useStopwatch } from "@/lib/useStopwatch";
import codes from "@/quizzes/flags/codes.json";
import styles from "./OddOneOut.module.css";

/* Odd One Out: four countries, three of which share something (a sea, a
   language, a neighbour, a first letter...). Pick the one that doesn't. */

const GAME_KEY = "odd-one-out";
const ROUNDS = 10;
const CODES = codes as Record<string, string>;
const FAME_WEIGHT = { famous: 5, known: 2, obscure: 1 } as const;

type Round = { prompt: Prompt; members: WorldCountry[]; odd: WorldCountry; cards: WorldCountry[]; picked?: string };

const continentOf = (c: WorldCountry) => {
  const code = codeOf(c);
  return code ? COUNTRY_INFO[code]?.continent : undefined;
};

/** A random item, more likely the more famous it is. */
function weighted(list: WorldCountry[]): WorldCountry {
  const total = list.reduce((s, c) => s + FAME_WEIGHT[c.fame], 0);
  let r = Math.random() * total;
  for (const c of list) {
    r -= FAME_WEIGHT[c.fame];
    if (r <= 0) return c;
  }
  return list[list.length - 1];
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** "A country on the Black Sea" -> "a country on the Black Sea", for use mid-sentence. */
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Country-only categories, each with its member countries. */
function categories(): { prompt: Prompt; members: WorldCountry[] }[] {
  return allPrompts(null).flatMap((prompt) => {
    if (!prompt.answers.every((a) => a.country)) return [];
    const members = prompt.answers.map((a) => a.country!).filter(Boolean);
    return members.length >= 4 ? [{ prompt, members }] : [];
  });
}

function makeRounds(): Round[] {
  const cats = shuffle(categories());
  const rounds: Round[] = [];
  const usedPrompts = new Set<string>();
  for (const cat of cats) {
    if (rounds.length >= ROUNDS) break;
    if (usedPrompts.has(cat.prompt.group ?? cat.prompt.id)) continue;
    const members: WorldCountry[] = [];
    while (members.length < 3) {
      const c = weighted(cat.members.filter((m) => !members.includes(m)));
      members.push(c);
    }
    // The odd one: not in the category, ideally from the same continent so it is not a giveaway.
    const memberSet = new Set(cat.members.map((m) => m.name));
    const continents = members.map(continentOf);
    const outsiders = WORLD_COUNTRIES.filter((c) => !memberSet.has(c.name));
    const near = outsiders.filter((c) => continents.includes(continentOf(c)));
    const odd = weighted(near.length >= 3 ? near : outsiders);
    usedPrompts.add(cat.prompt.group ?? cat.prompt.id);
    rounds.push({ prompt: cat.prompt, members, odd, cards: shuffle([...members, odd]) });
  }
  return rounds;
}

type Phase = "setup" | "playing" | "done";

export default function OddOneOut() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [rounds, setRounds] = useState<Round[]>([]);
  const [index, setIndex] = useState(0);
  const [summary, setSummary] = useState<{ result: Result; isBest: boolean; previousBest?: Result } | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const clock = useStopwatch();
  const bests = useBests(GAME_KEY);
  const round = rounds[index];
  const answered = Boolean(round?.picked);
  const score = rounds.filter((r) => r.picked && r.picked === r.odd.name).length;

  useEffect(() => {
    if (answered) nextRef.current?.focus({ preventScroll: true });
  }, [answered]);

  const start = () => {
    setRounds(makeRounds());
    setIndex(0);
    setSummary(null);
    clock.begin();
    setPhase("playing");
  };

  const pick = (name: string) => {
    if (!round || answered) return;
    setRounds((all) => all.map((r, i) => (i === index ? { ...r, picked: name } : r)));
  };

  const next = () => {
    if (index + 1 < rounds.length) {
      setIndex(index + 1);
      return;
    }
    const result: Result = { score, max: rounds.length, timeMs: clock.stop(), date: new Date().toISOString() };
    setSummary({ result, ...saveResult(GAME_KEY, "all", result) });
    setPhase("done");
  };

  // Number keys pick a card.
  useEffect(() => {
    if (phase !== "playing" || !round || answered) return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= 4) pick(round.cards[n - 1].name);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, round, answered]);

  const rows: RoundRow[] = useMemo(
    () =>
      rounds.map((r, i) => ({
        id: String(i),
        ok: r.picked === r.odd.name,
        title: r.odd.name,
        subtitle: `not ${lowerFirst(r.prompt.text)}`,
        note: r.members.map((m) => m.name).join(", "),
        points: r.picked === r.odd.name ? "✓" : "✕",
      })),
    [rounds],
  );

  if (phase === "setup") {
    return (
      <SetupScreen
        title="Odd One Out"
        lede="Four countries. Three of them share something: a coastline, a language, a neighbour, a currency, a first letter. Pick the one that doesn't belong."
        best={bests.all}
        onStart={start}
        rules={[
          `${ROUNDS} rounds, one point for each odd one out you spot`,
          "After each pick you see what the other three have in common",
          "Keyboard: 1 to 4 picks a card, Enter moves on",
        ]}
      >
        <p className={ui.lede}>Ready when you are.</p>
      </SetupScreen>
    );
  }

  if (phase === "done" && summary) {
    return (
      <div className={ui.game}>
        <ResultsScreen
          kicker="Odd One Out"
          result={summary.result}
          isBest={summary.isBest}
          previousBest={summary.previousBest}
          stats={[
            { label: "Right", value: `${summary.result.score}/${summary.result.max}` },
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

  return (
    <div className={ui.game}>
      <Hud
        stats={[
          { label: "Round", value: `${index + 1}/${rounds.length}` },
          { label: "Right", value: score },
          { label: "Time", value: formatTime(clock.elapsed) },
        ]}
        onQuit={() => {
          clock.stop();
          setPhase("setup");
        }}
      />
      <ProgressBar
        steps={rounds.map((r, i) =>
          r.picked ? (r.picked === r.odd.name ? "good" : "bad") : i === index ? "now" : "todo",
        )}
      />
      <p className={styles.question}>Which one doesn&apos;t belong?</p>
      <div className={styles.cards}>
        {round.cards.map((c, i) => {
          const isOdd = c.name === round.odd.name;
          const tone = answered ? (isOdd ? styles.odd : c.name === round.picked ? styles.wrong : styles.member) : "";
          return (
            <button key={c.name} type="button" className={`${styles.card} ${tone}`} onClick={() => pick(c.name)} disabled={answered}>
              {CODES[c.name] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/flags/world/${CODES[c.name]}.svg`} alt="" className={styles.flag} draggable={false} />
              )}
              <span className={styles.name}>{c.name}</span>
              {!answered && <span className={styles.key}>{i + 1}</span>}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className={ui.reveal} aria-live="polite">
          <div className={`${ui.revealText} ${round.picked === round.odd.name ? ui.good : ui.bad}`}>
            <span className={ui.revealMark} aria-hidden="true">
              {round.picked === round.odd.name ? "✓" : "✕"}
            </span>
            <div>
              <div className={ui.revealCity}>
                <strong>{round.odd.name} is the odd one out.</strong>
              </div>
              <div className={styles.because}>
                The other three are each {lowerFirst(round.prompt.text)}.
              </div>
            </div>
          </div>
          <button ref={nextRef} type="button" className={ui.primaryButton} onClick={next}>
            {index + 1 < rounds.length ? "Next round" : "See results"}
          </button>
        </div>
      )}
    </div>
  );
}

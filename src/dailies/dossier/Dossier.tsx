"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { gameStyles as ui } from "@/components/game/GameUi";
import { COUNTRY_NAMES, findCountry } from "@/dailies/outline/schedule";
import outline from "@/dailies/outline/Outline.module.css";
import { today } from "@/lib/day";
import { caseForDay, dossierNumber } from "./clues";
import styles from "./Dossier.module.css";

/* Dossier: a mystery country, one clue at a time. Each wrong guess (or skip)
   opens the next clue; the fewer clues you need, the more it scores. */

const POINTS = [100, 85, 70, 55, 40, 25, 10];
const STORE_KEY = "meridian.dossier.v1";

/** A guess, or null for a clue skipped without guessing. */
type DayResult = { guesses: (string | null)[]; solved: boolean; done: boolean };
type Store = { days: Record<string, DayResult> };

function readStore(): Store {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as Partial<Store>;
      if (data.days && typeof data.days === "object") return { days: data.days };
    }
  } catch {
    // Start fresh.
  }
  return { days: {} };
}

function writeStore(store: Store) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Works without saving.
  }
}

function previousDay(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function untilMidnight(): string {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const minutes = Math.max(0, Math.round((next.getTime() - now.getTime()) / 60000));
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export default function Dossier() {
  const [day] = useState(today);
  const theCase = useMemo(() => caseForDay(day), [day]);
  const answer = theCase.capital.country.name;
  const max = theCase.clues.length;
  const number = dossierNumber(day);

  const [store, setStore] = useState<Store>({ days: {} });
  const [guess, setGuess] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setStore(readStore());
  }, []);

  const result: DayResult = store.days[day] ?? { guesses: [], solved: false, done: false };
  const used = result.guesses.length;
  const shown = result.done ? max : Math.min(max, used + 1);
  const score = result.solved ? POINTS[used - 1] : 0;

  useEffect(() => {
    if (!result.done) inputRef.current?.focus({ preventScroll: true });
  }, [result.done, used]);

  const save = (next: DayResult) => {
    const updated = { days: { ...store.days, [day]: next } };
    setStore(updated);
    writeStore(updated);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (result.done || !guess.trim()) return;
    const guessed = findCountry(guess);
    if (!guessed) {
      setNotice(`“${guess.trim()}” isn't a country we know. That didn't count.`);
      setShaking(true);
      return;
    }
    if (result.guesses.includes(guessed.name)) {
      setNotice(`You already guessed ${guessed.name}.`);
      setShaking(true);
      setGuess("");
      return;
    }
    const guesses = [...result.guesses, guessed.name];
    const solved = guessed.name === answer;
    save({ guesses, solved, done: solved || guesses.length >= max });
    setGuess("");
    setNotice(solved ? null : `Not ${guessed.name}.`);
    if (!solved) setShaking(true);
  };

  const skip = () => {
    if (result.done) return;
    const guesses = [...result.guesses, null];
    save({ guesses, solved: false, done: guesses.length >= max });
    setNotice(null);
  };

  // Streak and record.
  const all = Object.values(store.days).filter((r) => r.done);
  let streak = 0;
  let cursor = store.days[day]?.done ? day : previousDay(day);
  while (store.days[cursor]?.solved) {
    streak++;
    cursor = previousDay(cursor);
  }
  const squares = [
    ...result.guesses.map((g) => (g === answer ? "🟩" : g === null ? "⬜" : "🟥")),
    ...Array(max - used).fill("⬛"),
  ].join("");
  const shareText = `Meridian Dossier #${number} · ${result.solved ? `${used}/${max}` : `X/${max}`}\n${squares}\n${typeof window !== "undefined" ? window.location.origin : ""}/dailies/dossier`;

  return (
    <div className={outline.page}>
      <Link href="/dailies" className={ui.back}>
        ← Dailies
      </Link>
      <div>
        <h1 className={outline.title}>
          Dossier <span className="mono">#{number}</span>
        </h1>
        <p className={outline.lede}>
          Which country is this file about? Each wrong guess opens the next clue. Solve it in as
          few as you can.
        </p>
      </div>

      <div className={outline.layout}>
        <ol className={styles.file} aria-label="Clues">
          {theCase.clues.map((clue, i) => {
            const open = i < shown;
            return (
              <li key={i} className={`${styles.clue} ${open ? styles.open : ""}`}>
                <span className={styles.no}>{i + 1}</span>
                <div>
                  <span className={styles.label}>{open ? clue.label : "Classified"}</span>
                  {open ? (
                    clue.flag ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className={styles.flag} src={clue.flag} alt="The country's flag" />
                    ) : (
                      <p className={styles.text}>{clue.text}</p>
                    )
                  ) : (
                    <span className={styles.redacted} aria-hidden="true" />
                  )}
                </div>
                {open && <span className={`mono ${styles.worth}`}>{POINTS[i]}</span>}
              </li>
            );
          })}
        </ol>

        <div className={outline.panel}>
          {!result.done ? (
            <form onSubmit={submit} className={outline.form}>
              <div className={ui.inputRow}>
                <input
                  ref={inputRef}
                  list="dossier-countries"
                  className={`${ui.input} ${shaking ? ui.shake : ""}`}
                  onAnimationEnd={() => setShaking(false)}
                  value={guess}
                  onChange={(e) => {
                    setGuess(e.target.value);
                    if (notice) setNotice(null);
                  }}
                  placeholder="Type a country"
                  aria-label="Your guess"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                />
                <button type="submit" className={ui.primaryButton} disabled={!guess.trim()}>
                  Guess
                </button>
              </div>
              <datalist id="dossier-countries">
                {COUNTRY_NAMES.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
              <p className={outline.status} aria-live="polite">
                {notice ?? `Worth ${POINTS[used]} now · ${max - used} guesses left`}
              </p>
              {used < max - 1 && (
                <button type="button" className={ui.ghostButton} onClick={skip}>
                  No idea, show the next clue
                </button>
              )}
            </form>
          ) : (
            <div className={outline.result} aria-live="polite">
              <p className={outline.verdict}>
                {result.solved ? (
                  <>
                    Solved with <strong>{used}</strong> {used === 1 ? "clue" : "clues"}:{" "}
                  </>
                ) : (
                  <>Case closed. It was </>
                )}
                <strong className={outline.answer}>{answer}</strong>
              </p>
              <p className={outline.points}>
                <span className="mono">{score}</span> / 100 points
              </p>
              <p className={outline.squares}>{squares}</p>
              <div className={outline.actions}>
                <button
                  type="button"
                  className={ui.primaryButton}
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(shareText)
                      .then(() => setCopied(true))
                      .catch(() => setCopied(false))
                  }
                >
                  {copied ? "Copied" : "Copy result"}
                </button>
                <span className={outline.next}>Next file in {untilMidnight()}</span>
              </div>
            </div>
          )}

          {result.guesses.some((g) => g) && (
            <ul className={styles.tried} aria-label="Your guesses">
              {result.guesses.map((g, i) =>
                g ? (
                  <li key={i} className={g === answer ? styles.hit : styles.miss}>
                    {g}
                  </li>
                ) : null,
              )}
            </ul>
          )}

          <dl className={outline.stats}>
            <div>
              <dt>Played</dt>
              <dd className="mono">{all.length}</dd>
            </div>
            <div>
              <dt>Solved</dt>
              <dd className="mono">
                {all.length ? Math.round((all.filter((r) => r.solved).length / all.length) * 100) : 0}%
              </dd>
            </div>
            <div>
              <dt>Streak</dt>
              <dd className="mono">{streak}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { gameStyles as ui } from "@/components/game/GameUi";
import { loadCities } from "@/games/rings/data";
import { playerId } from "@/lib/player";
import { STOPS, expeditionNumber, promptsForDay, today, type Answer, type Prompt } from "./prompts";
import {
  LIVE_THRESHOLD,
  MAX_POINTS,
  MISSED_SQUARE,
  TIERS,
  matchAnswer,
  metres,
  ratings,
  type StopCounts,
  type Tier,
} from "./scoring";
import { MILESTONES, Mountain, SUMMIT, prefersReducedMotion, type Flag } from "./Mountain";
import { primeSound, setSoundOn, sounds, useSoundOn } from "./sound";
import styles from "./Expedition.module.css";

export const SECONDS_PER_STOP = 25;
const STOP_MS = SECONDS_PER_STOP * 1000;

type StopResult = {
  /** Which prompt this answered, to catch a run saved against an older prompt bank. */
  promptId: string;
  answerId: string | null;
  name: string | null;
  share: number;
  /** Share of players who gave a more common answer (0 to 1). */
  rarity: number;
  points: number;
  tier: Tier | null;
};

type Saved = {
  stops: StopResult[];
  /** When the stop in progress began, so a reload cannot reset the clock. */
  startedAt: number | null;
  sent: boolean;
};

/** Quick Fire answer counts for each of today's prompts, in stop order. */
type Stats = { live: boolean; counts: StopCounts[]; players: number[] };

type Phase = "loading" | "error" | "intro" | "playing" | "reveal" | "done";

// v2: scoring became relative to the other answers, so older saves are not comparable.
const saveKey = (day: string) => `meridian.expedition.v2.${day}`;

function readSaved(day: string): Saved {
  try {
    const raw = window.localStorage.getItem(saveKey(day));
    if (raw) {
      const data = JSON.parse(raw) as Partial<Saved>;
      return {
        stops: Array.isArray(data.stops) ? data.stops.slice(0, STOPS) : [],
        startedAt: typeof data.startedAt === "number" ? data.startedAt : null,
        sent: Boolean(data.sent),
      };
    }
  } catch {
    // Fall through to a fresh run.
  }
  return { stops: [], startedAt: null, sent: false };
}

function writeSaved(day: string, saved: Saved) {
  try {
    window.localStorage.setItem(saveKey(day), JSON.stringify(saved));
  } catch {
    // The run still works; it just will not survive a reload.
  }
}

function percent(share: number): string {
  const p = share * 100;
  if (p < 0.1) return "<0.1%";
  return p < 10 ? `${(Math.floor(p * 10) / 10).toFixed(1)}%` : `${Math.round(p)}%`;
}

const fmt = (n: number) => Math.round(n).toLocaleString("en");

function untilMidnight(): string {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const minutes = Math.max(0, Math.round((next.getTime() - now.getTime()) / 60000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** The highest milestone at or below an altitude. */
function reachedMilestone(alt: number) {
  return [...MILESTONES].reverse().find((m) => alt >= m.alt) ?? MILESTONES[0];
}

const totalOf = (stops: StopResult[]) => stops.reduce((sum, s) => sum + s.points, 0);

export default function Expedition() {
  const [day] = useState(today);
  const [phase, setPhase] = useState<Phase>("loading");
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [stats, setStats] = useState<Stats>({ live: false, counts: [], players: [] });
  const [saved, setSaved] = useState<Saved>({ stops: [], startedAt: null, sent: false });
  const [now, setNow] = useState(() => Date.now());
  const [guess, setGuess] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const [copied, setCopied] = useState(false);
  /** Whether this stop's climb has finished, so its details can show. */
  const [landed, setLanded] = useState(false);
  /** How many stops the results replay has climbed so far. */
  const [replay, setReplay] = useState(STOPS);
  const soundOn = useSoundOn();
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const mountainRef = useRef<HTMLDivElement>(null);

  const number = expeditionNumber(day);
  const index = saved.stops.length;
  const prompt = prompts[Math.min(index, STOPS - 1)];
  const total = totalOf(saved.stops);

  const update = useCallback(
    (next: Saved) => {
      setSaved(next);
      writeSaved(day, next);
    },
    [day],
  );

  /* ---- Load today's prompts and answer counts ---- */

  useEffect(() => {
    let cancelled = false;
    loadCities()
      .then(async (cities) => {
        const todays = promptsForDay(day, cities);
        const loaded = await fetch(`/api/expedition?prompts=${todays.map((p) => p.id).join(",")}`)
          .then((r) => (r.ok ? (r.json() as Promise<Stats>) : null))
          .catch(() => null);
        if (cancelled) return;
        setPrompts(todays);
        if (loaded?.live) setStats(loaded);
        let restored = readSaved(day);
        if (restored.stops.some((s, i) => s.promptId !== todays[i]?.id)) {
          restored = { stops: [], startedAt: null, sent: false };
          writeSaved(day, restored);
        }
        setSaved(restored);
        if (restored.stops.length >= STOPS) {
          // Coming back to a finished day: replay the climb from base camp.
          setReplay(prefersReducedMotion() ? STOPS : 0);
          setPhase("done");
        } else if (restored.startedAt !== null) setPhase("playing");
        else if (restored.stops.length > 0) setPhase("reveal");
        else setPhase("intro");
      })
      .catch(() => !cancelled && setPhase("error"));
    return () => {
      cancelled = true;
    };
  }, [day]);

  /* ---- The clock ---- */

  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [phase]);

  const remaining =
    phase === "playing" && saved.startedAt !== null
      ? Math.max(0, STOP_MS - (now - saved.startedAt))
      : STOP_MS;

  const record = useCallback(
    (answer: Answer | null) => {
      if (!prompt) return;
      let result: StopResult = {
        promptId: prompt.id,
        answerId: null,
        name: null,
        share: 0,
        rarity: 0,
        points: 0,
        tier: null,
      };
      if (answer) {
        const rating = ratings(prompt, stats.counts[index]).get(answer.id);
        if (rating) {
          result = {
            promptId: prompt.id,
            answerId: answer.id,
            name: answer.name,
            share: rating.share,
            rarity: rating.rarity,
            points: rating.points,
            tier: rating.tier,
          };
        }
      }
      update({ ...saved, stops: [...saved.stops, result], startedAt: null });
      setLanded(false);
      setGuess("");
      setNotice(null);
      setPhase("reveal");
    },
    [index, prompt, saved, stats.counts, update],
  );

  // Out of time: the stop scores nothing.
  useEffect(() => {
    if (phase === "playing" && remaining <= 0) record(null);
  }, [phase, remaining, record]);

  useEffect(() => {
    if (phase === "intro") startRef.current?.focus({ preventScroll: true });
    if (phase === "playing") inputRef.current?.focus({ preventScroll: true });
  }, [phase, index]);

  useEffect(() => {
    if (phase === "reveal" && landed) nextRef.current?.focus({ preventScroll: true });
  }, [phase, landed]);

  // Keep the mountain in view while a climb plays.
  useEffect(() => {
    if (phase !== "reveal" && phase !== "done") return;
    const top = mountainRef.current?.getBoundingClientRect().top;
    if (top !== undefined && top < 64) {
      window.scrollBy({ top: top - 76, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  }, [phase, index]);

  const beginStop = () => {
    primeSound();
    const started = Date.now();
    setNow(started);
    update({ ...saved, startedAt: started });
    setPhase("playing");
  };

  const next = () => {
    if (index >= STOPS) {
      setReplay(STOPS);
      setPhase("done");
    } else beginStop();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (phase !== "playing" || !prompt || !guess.trim()) return;
    primeSound();
    const answer = matchAnswer(prompt, guess);
    if (!answer) {
      setNotice(`“${guess.trim()}” isn't on our list for this one. Try another.`);
      setShaking(true);
      return;
    }
    record(answer);
  };

  /* ---- Send the finished run, once ---- */

  useEffect(() => {
    if (phase !== "done" || saved.sent || saved.stops.length < STOPS) return;
    fetch("/api/expedition", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ day, player: playerId(), answers: saved.stops.map((s) => s.answerId) }),
    })
      .then((r) => {
        if (r.ok) update({ ...saved, sent: true });
      })
      .catch(() => {
        // Not sent; it is tried again next time the page opens.
      });
  }, [phase, saved, day, update]);

  /* ---- What the mountain shows ---- */

  const replaying = phase === "done" && replay < STOPS;
  const climbedStops = phase === "done" ? saved.stops.slice(0, replay) : saved.stops;
  const altitude = metres(totalOf(climbedStops));
  const flags: Flag[] = useMemo(() => {
    let sum = 0;
    return climbedStops.map((s, i) => {
      sum += s.points;
      return { alt: metres(sum), tier: s.tier, label: String(i + 1) };
    });
  }, [climbedStops]);
  const climbTier = climbedStops[climbedStops.length - 1]?.tier ?? null;

  const onArrive = useCallback(() => {
    if (phase === "reveal") {
      const last = saved.stops[saved.stops.length - 1];
      if (last && !last.tier) sounds.timeout();
      setLanded(true);
    } else if (phase === "done" && replay < STOPS) {
      const s = saved.stops[replay];
      sounds.pop(s?.tier ?? null, replay);
      setReplay(replay + 1);
      if (replay + 1 >= STOPS) window.setTimeout(() => sounds.finale(), 300);
    }
  }, [phase, saved.stops, replay]);

  /* ---- Screens ---- */

  const header = (
    <div className={styles.head}>
      <Link href="/dailies" className={ui.back}>
        ← Dailies
      </Link>
      <div className={styles.titleRow}>
        <h1 className={styles.title}>
          Expedition <span className="mono">#{number}</span>
        </h1>
        <button
          type="button"
          className={styles.mute}
          onClick={() => setSoundOn(!soundOn)}
          aria-pressed={!soundOn}
          aria-label={soundOn ? "Mute sound" : "Turn sound on"}
          title={soundOn ? "Mute sound" : "Turn sound on"}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
            {soundOn ? (
              <path
                d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            ) : (
              <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>
    </div>
  );

  if (phase === "loading" || phase === "error" || !prompt) {
    return (
      <div className={styles.page}>
        {header}
        <p className={styles.muted}>
          {phase === "loading"
            ? "Packing for today’s expedition…"
            : "Today’s expedition could not be loaded. Check your connection and reload the page."}
        </p>
      </div>
    );
  }

  const estimatedAt = (stop: number) => !stats.live || (stats.players[stop] ?? 0) < LIVE_THRESHOLD;
  const estimatedStops = saved.stops.filter((_, i) => estimatedAt(i)).length;

  /* ---- The panel under the mountain ---- */

  let panel: React.ReactNode = null;

  if (phase === "intro") {
    panel = (
      <div className={styles.card}>
        <p className={styles.kicker}>Today’s climb</p>
        <h2 className={styles.prompt}>Eight questions, one mountain.</h2>
        <p className={styles.lede}>
          Each stop asks for something with lots of right answers. Name any of them, but the fewer
          explorers who would say the same, the higher it carries you. A perfect day reaches the
          summit at <span className="mono">{fmt(SUMMIT)} m</span>.
        </p>
        <ul className={ui.rules}>
          <li>
            <span className="mono">{SECONDS_PER_STOP}</span> seconds per stop; run out and you stay
            where you are
          </li>
          <li>Answers we don’t recognise aren’t counted against you, so keep trying</li>
          <li>The most common answer still climbs a little; a deep cut climbs up to 1,106 m</li>
          <li>One expedition a day, the same for everyone</li>
        </ul>
        <button ref={startRef} type="button" className={ui.startButton} onClick={beginStop}>
          Set off
        </button>
      </div>
    );
  } else if (phase === "done") {
    const squareList = saved.stops.map((s) => (s.tier ? TIERS[s.tier].square : MISSED_SQUARE));
    const finalAlt = metres(total);
    const camp = reachedMilestone(finalAlt);
    const shareText = `Meridian Expedition #${number} · ⛰️ ${fmt(finalAlt)} m (${camp.name})\n${squareList.join("")}\n${typeof window !== "undefined" ? window.location.origin : ""}/dailies/expedition`;
    panel = (
      <>
        <div className={styles.summary} onClick={() => replaying && setReplay(STOPS)} title={replaying ? "Click to skip" : undefined}>
          <div>
            <p className={styles.kicker}>{replaying ? "Replaying your climb" : "Expedition complete"}</p>
            <p className={styles.total}>
              <span className={`mono ${replaying ? "" : styles.totalDone}`}>{fmt(finalAlt)} m</span>
              <span className={styles.totalMax}>
                {" "}
                · {camp.alt >= SUMMIT ? "summit!" : `reached ${camp.name.toLowerCase()}`}
              </span>
            </p>
            <p className={styles.muted}>
              <span className="mono">{total}</span> / {STOPS * MAX_POINTS} points
            </p>
            <p className={styles.squares} aria-label="Rarity of each answer">
              {squareList.map((sq, i) => (
                <span key={i} className={i < replay ? styles.squareIn : styles.squareWait}>
                  {sq}
                </span>
              ))}
            </p>
          </div>
          <div className={styles.summaryActions}>
            <button
              type="button"
              className={ui.primaryButton}
              onClick={(e) => {
                e.stopPropagation();
                navigator.clipboard
                  ?.writeText(shareText)
                  .then(() => setCopied(true))
                  .catch(() => setCopied(false));
              }}
            >
              {copied ? "Copied" : "Copy result"}
            </button>
            <p className={styles.muted}>Next expedition in {untilMidnight()}</p>
          </div>
        </div>

        <ol className={styles.stopList}>
          {saved.stops.map((s, i) => (
            <li key={i} className={i < replay ? styles.rowIn : styles.rowWait}>
              <span className={styles.stopNumber}>{i + 1}</span>
              <span className={styles.stopPrompt}>
                {prompts[i]?.text}
                <strong>{s.name ?? "Out of time"}</strong>
              </span>
              <span className={`${styles.tier} ${s.tier ? styles[s.tier] : styles.missed}`}>
                {s.tier ? TIERS[s.tier].label : "Missed"}
              </span>
              <span className={`mono ${styles.stopPoints}`}>+{fmt(metres(s.points))} m</span>
            </li>
          ))}
        </ol>
        <p className={styles.muted}>
          Rarity is relative: an answer is rated by how many explorers named something more
          popular, so the favourite is always Common however many answers there are. Popularity
          comes from what people type in <Link href="/quizzes/quick-fire">Quick Fire</Link>, where
          nobody is trying to be rare.
          {estimatedStops > 0 &&
            ` ${estimatedStops === STOPS ? "All" : estimatedStops} of today’s stops still use our estimates, until ${LIVE_THRESHOLD} people have answered them there.`}
        </p>
      </>
    );
  } else {
    const last = phase === "reveal" ? saved.stops[index - 1] : null;
    const shown = phase === "reveal" ? prompts[index - 1] : prompt;
    const shownRatings = shown ? ratings(shown, stats.counts[phase === "reveal" ? index - 1 : index]) : null;
    const top = shown
      ? [...shown.answers]
          .sort((a, b) => (shownRatings!.get(b.id)?.share ?? 0) - (shownRatings!.get(a.id)?.share ?? 0))
          .slice(0, 3)
      : [];
    const stopNo = phase === "reveal" ? index : index + 1;

    panel = (
      <div className={styles.card}>
        <div className={styles.stops} aria-label={`Stop ${stopNo} of ${STOPS}`}>
          {Array.from({ length: STOPS }, (_, i) => {
            const s = saved.stops[i];
            const cls = s && (i < index - 1 || landed || phase !== "reveal")
              ? s.tier
                ? styles[s.tier]
                : styles.missed
              : i === index - (phase === "reveal" ? 1 : 0)
                ? styles.current
                : "";
            return <span key={i} className={`${styles.stopDot} ${cls}`} />;
          })}
          <span className={styles.kicker}>
            Stop {stopNo} of {STOPS}
          </span>
        </div>
        <h2 className={styles.prompt} key={shown?.id}>
          {shown?.text}
        </h2>

        {phase === "playing" ? (
          <>
            <div className={styles.timer} aria-hidden="true">
              <span
                className={`${styles.timerFill} ${remaining < 6000 ? styles.timerLow : ""}`}
                style={{ width: `${(remaining / STOP_MS) * 100}%` }}
              />
            </div>
            <form onSubmit={submit} className={ui.inputRow}>
              <input
                ref={inputRef}
                className={`${ui.input} ${shaking ? ui.shake : ""}`}
                onAnimationEnd={() => setShaking(false)}
                value={guess}
                onChange={(e) => {
                  setGuess(e.target.value);
                  if (notice) setNotice(null);
                }}
                placeholder="Your answer"
                aria-label="Your answer"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="words"
                spellCheck={false}
                enterKeyHint="go"
              />
              <button type="submit" className={ui.primaryButton} disabled={!guess.trim()}>
                Submit
              </button>
            </form>
            <p className={styles.status} aria-live="polite">
              <span className="mono">{Math.ceil(remaining / 1000)}s</span>
              {notice && <span className={styles.notice}>{notice}</span>}
            </p>
          </>
        ) : (
          last && (
            <div className={styles.reveal} aria-live="polite">
              <div className={`${styles.verdict} ${last.tier ? styles[last.tier] : styles.missed}`}>
                <span
                  className={`${styles.tier} ${styles.stamp} ${last.tier ? styles[last.tier] : styles.missed} ${landed ? styles.stamped : ""}`}
                >
                  {last.tier ? TIERS[last.tier].label : "Out of time"}
                  {landed && last.tier && last.tier !== "common" && <span className={styles.burst} />}
                </span>
                <p className={styles.revealAnswer}>
                  {last.name ? <strong>{last.name}</strong> : <strong>No answer in time</strong>}
                  {last.name && (
                    <span>
                      {estimatedAt(index - 1) ? "About " : ""}
                      {percent(last.share)} say this
                      {last.tier !== "common" &&
                        ` · ${Math.min(99, Math.round(last.rarity * 100))}% name something more popular`}
                    </span>
                  )}
                </p>
                <p className={`mono ${styles.revealPoints} ${landed ? styles.pointsLanded : ""}`}>
                  +{fmt(metres(last.points))} m
                  <small> · {last.points} pts</small>
                </p>
              </div>
              <div className={`${styles.topAnswers} ${landed ? styles.after : styles.before}`}>
                <p>Most common · {shown?.answers.length} answers on our list</p>
                <ol>
                  {top.map((a) => (
                    <li key={a.id}>
                      <span>{a.name}</span>
                      <span className="mono">{percent(shownRatings!.get(a.id)?.share ?? 0)}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <button ref={nextRef} type="button" className={ui.primaryButton} onClick={next} disabled={!landed}>
                {index >= STOPS ? "See your climb" : "Next stop"}
                <kbd>↵</kbd>
              </button>
            </div>
          )
        )}
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {header}
      <div ref={mountainRef}>
      <Mountain
        target={altitude}
        arriveKey={phase === "done" ? 100 + replay : climbedStops.length}
        flags={flags}
        tier={climbTier}
        overview={phase === "done" && !replaying}
        speed={replaying ? 2.6 : 1}
        onArrive={onArrive}
      />
      </div>
      {panel}
    </div>
  );
}

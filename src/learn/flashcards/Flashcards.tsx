"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { gameStyles as ui } from "@/components/game/GameUi";
import { CAPITAL_QUIZZES } from "@/quizzes/capitals/data";
import { FLAG_QUIZZES } from "@/quizzes/flags/data";
import styles from "./Flashcards.module.css";

/* Flashcards: flip a card, say whether you knew it. Cards you knew leave the
   pile; the rest come back later until every one is learned. */

type Card = { id: string; front: string; image?: string; back: string; hint?: string };
type Deck = { id: string; group: "Capitals" | "Flags"; title: string; cards: Card[] };

const DECKS: Deck[] = [
  ...CAPITAL_QUIZZES.map((q) => ({
    id: q.slug,
    group: "Capitals" as const,
    title: q.region === "the US" ? "US state capitals" : q.region === "the world" ? "Every capital" : q.region,
    cards: q.entries.map((e) => ({
      id: e.place,
      front: e.place,
      back: e.capital,
      hint: e.capitals.length > 1 ? `Also: ${e.capitals.slice(1).map((c) => c[0]).join(", ")}` : undefined,
    })),
  })),
  ...FLAG_QUIZZES.map((q) => ({
    id: q.slug,
    group: "Flags" as const,
    title: q.region === "the US" ? "US state flags" : q.region,
    cards: q.flags.map((f) => ({ id: f.name, front: "", image: f.src, back: f.name })),
  })),
];

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function Flashcards() {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [pile, setPile] = useState<Card[]>([]);
  const [learned, setLearned] = useState(0);
  const [again, setAgain] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reverse, setReverse] = useState(false);

  const open = (d: Deck) => {
    setDeck(d);
    setPile(shuffle(d.cards));
    setLearned(0);
    setAgain(0);
    setFlipped(false);
    window.scrollTo({ top: 0 });
  };

  const card = pile[0];

  const answer = useCallback(
    (knew: boolean) => {
      if (!card || !flipped) return;
      setFlipped(false);
      if (knew) {
        setLearned((n) => n + 1);
        setPile((p) => p.slice(1));
      } else {
        setAgain((n) => n + 1);
        // Back in a few cards' time, not straight away.
        setPile((p) => {
          const rest = p.slice(1);
          const at = Math.min(rest.length, 3 + Math.floor(Math.random() * 3));
          return [...rest.slice(0, at), card, ...rest.slice(at)];
        });
      }
    },
    [card, flipped],
  );

  useEffect(() => {
    if (!deck) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!flipped) setFlipped(true);
      } else if (flipped && (e.key === "1" || e.key === "ArrowLeft")) answer(false);
      else if (flipped && (e.key === "2" || e.key === "ArrowRight")) answer(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deck, flipped, answer]);

  const groups = useMemo(() => ["Capitals", "Flags"] as const, []);

  if (!deck) {
    return (
      <div className={styles.page}>
        <Link href="/learn" className={styles.back}>
          ← Learn
        </Link>
        <div>
          <h1 className={styles.title}>Flashcards</h1>
          <p className={styles.lede}>
            Pick a deck. Flip each card, then say whether you knew it. Cards you knew leave the pile;
            the rest come back a few cards later until you know them all.
          </p>
        </div>
        {groups.map((g) => (
          <section key={g} className={styles.group}>
            <h2>{g}</h2>
            <div className={styles.decks}>
              {DECKS.filter((d) => d.group === g).map((d) => (
                <button key={d.id} type="button" className={styles.deck} onClick={() => open(d)}>
                  <span className={styles.deckTitle}>{d.title}</span>
                  <span className={`mono ${styles.deckCount}`}>{d.cards.length} cards</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  const total = deck.cards.length;
  const isFlag = deck.group === "Flags";
  // "Reverse" asks the other way round: capital -> country, or name -> flag.
  const showImageFront = isFlag && !reverse;

  return (
    <div className={styles.page}>
      <button type="button" className={styles.back} onClick={() => setDeck(null)}>
        ← All decks
      </button>
      <div className={styles.headRow}>
        <h1 className={styles.title}>
          {deck.group}: {deck.title}
        </h1>
        <label className={styles.toggle}>
          <input type="checkbox" checked={reverse} onChange={(e) => setReverse(e.target.checked)} />
          Reverse the cards
        </label>
      </div>

      <div className={styles.progress} aria-label={`${learned} of ${total} learned`}>
        <span style={{ width: `${(learned / total) * 100}%` }} />
      </div>
      <p className={styles.meta}>
        <span className="mono">{learned}</span> of {total} learned · <span className="mono">{pile.length}</span> left in the pile
        {again > 0 && <> · {again} {again === 1 ? "retry" : "retries"}</>}
      </p>

      {card ? (
        <>
          <button
            // A fresh card for every turn, so the next answer never shows mid-flip.
            key={`${card.id}-${learned + again}`}
            type="button"
            className={`${styles.card} ${flipped ? styles.flipped : ""}`}
            onClick={() => setFlipped((f) => !f)}
            aria-label={flipped ? "Card answer" : "Card question. Press to flip."}
          >
            <span className={styles.inner}>
              <span className={styles.face}>
                {showImageFront ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={card.image} alt="Whose flag is this?" draggable={false} />
                ) : (
                  <span className={styles.big}>{reverse ? card.back : card.front}</span>
                )}
                <span className={styles.ask}>
                  {isFlag ? (reverse ? "What does its flag look like?" : "Whose flag is this?") : reverse ? "Capital of which country?" : "What is its capital?"}
                </span>
              </span>
              <span className={`${styles.face} ${styles.backFace}`}>
                {isFlag && reverse ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={card.image} alt={`Flag of ${card.back}`} draggable={false} />
                ) : (
                  <span className={styles.big}>{reverse ? card.front : card.back}</span>
                )}
                {card.hint && !reverse && <span className={styles.ask}>{card.hint}</span>}
              </span>
            </span>
          </button>
          {flipped ? (
            <div className={styles.answers}>
              <button type="button" className={ui.ghostButton} onClick={() => answer(false)}>
                Still learning <kbd>1</kbd>
              </button>
              <button type="button" className={ui.primaryButton} onClick={() => answer(true)}>
                Knew it <kbd>2</kbd>
              </button>
            </div>
          ) : (
            <p className={styles.hint}>Click the card or press Space to flip it.</p>
          )}
        </>
      ) : (
        <div className={styles.doneBox}>
          <p className={styles.big}>Deck learned 🎉</p>
          <p className={styles.meta}>
            All {total} cards, with {again} {again === 1 ? "retry" : "retries"} along the way.
          </p>
          <div className={styles.answers}>
            <button type="button" className={ui.ghostButton} onClick={() => setDeck(null)}>
              Choose another deck
            </button>
            <button type="button" className={ui.primaryButton} onClick={() => open(deck)}>
              Go again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { CardArt } from "@/components/CardArt";
import { today } from "@/lib/day";

/* The Dossier card for the Dailies tab and the home page. Kept free of the
   game's own modules so those pages stay light. */

const FIRST_DAY = "2026-11-21";

function read(): string {
  const day = today();
  const number =
    Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${FIRST_DAY}T00:00:00Z`)) / 86_400_000) + 1;
  try {
    const raw = window.localStorage.getItem("meridian.dossier.v1");
    const result = raw ? JSON.parse(raw).days?.[day] : null;
    if (result?.done) {
      return result.solved
        ? `#${number} · solved with ${result.guesses.length} clues`
        : `#${number} · not solved`;
    }
    if (result?.guesses?.length) return `#${number} · ${7 - result.guesses.length} guesses left`;
  } catch {
    // Show the plain label.
  }
  return `#${number} · not played yet`;
}

const subscribe = () => () => {};

export function DossierCard({ titleTag = "h2" }: { titleTag?: "h2" | "h3" }) {
  const label = useSyncExternalStore(subscribe, read, () => "Today's file");
  const Title = titleTag;
  return (
    <Link href="/dailies/dossier" className="game-card">
      <div className="game-card__art">
        <CardArt kind="dossier" />
      </div>
      <div className="game-card__body">
        <Title className="game-card__title">Dossier</Title>
        <p className="game-card__blurb">
          A mystery country, one clue at a time, from vague to giveaway. Crack the case in as few clues as you can.
        </p>
        <div className="tag-row">
          <span className="tag">Daily</span>
          <span className="tag">Countries</span>
          <span className="tag">Clues</span>
        </div>
        <div className="game-card__foot">
          <span className="card-best">{label}</span>
          <span className="play-pill">Play</span>
        </div>
      </div>
    </Link>
  );
}

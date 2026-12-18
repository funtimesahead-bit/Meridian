"use client";

import dynamic from "next/dynamic";
import homeStyles from "@/app/home.module.css";

/* Map-based games carry a large country outline file, so they are loaded in
   the browser only when their page is opened. */

function Loading() {
  return (
    <div className="page loading" role="status">
      <span className="loading__spinner" aria-hidden="true" />
      Loading…
    </div>
  );
}

export const LazyHeroGlobe = dynamic(() => import("@/components/home/HeroGlobe"), {
  ssr: false,
  loading: () => <div className={homeStyles.globePlaceholder} />,
});

export const LazyPinDrop = dynamic(() => import("@/games/pin-drop/PinDrop"), {
  ssr: false,
  loading: Loading,
});

export const LazyRingGame = dynamic(() => import("@/games/rings/RingGame"), {
  ssr: false,
  loading: Loading,
});

export const LazyBorderRun = dynamic(() => import("@/games/border-run/BorderRun"), {
  ssr: false,
  loading: Loading,
});

export const LazyExpedition = dynamic(() => import("@/dailies/expedition/Expedition"), {
  ssr: false,
  loading: Loading,
});

export const LazyQuickFire = dynamic(() => import("@/quizzes/quickfire/QuickFire"), {
  ssr: false,
  loading: Loading,
});

export const LazyCityRankQuiz = dynamic(() => import("@/quizzes/cities/CityRankQuiz"), {
  ssr: false,
  loading: Loading,
});

export const LazyUsHistory = dynamic(() => import("@/learn/us-history/UsHistory"), {
  ssr: false,
  loading: Loading,
});

export const LazyOutline = dynamic(() => import("@/dailies/outline/Outline"), {
  ssr: false,
  loading: Loading,
});

export const LazyCitySprint = dynamic(() => import("@/games/city-sprint/CitySprint"), {
  ssr: false,
  loading: Loading,
});

export const LazyCountryQuiz = dynamic(
  () => import("@/quizzes/countries/CountryQuiz"),
  { ssr: false, loading: Loading },
);

export const LazyFlagQuiz = dynamic(() => import("@/quizzes/flags/FlagQuiz"), {
  ssr: false,
  loading: Loading,
});

export const LazyCapitalQuiz = dynamic(() => import("@/quizzes/capitals/CapitalQuiz"), {
  ssr: false,
  loading: Loading,
});

export const LazyEuropeHistory = dynamic(() => import("@/learn/europe-history/EuropeHistory"), {
  ssr: false,
  loading: Loading,
});

export const LazyStateQuiz = dynamic(() => import("@/quizzes/states/StateQuiz"), {
  ssr: false,
  loading: Loading,
});

export const LazyFindQuiz = dynamic(() => import("@/quizzes/find/FindQuiz"), {
  ssr: false,
  loading: Loading,
});

export const LazyNeighbours = dynamic(() => import("@/games/neighbours/Neighbours"), {
  ssr: false,
  loading: Loading,
});

export const LazyDueNorth = dynamic(() => import("@/games/due-north/DueNorth"), {
  ssr: false,
  loading: Loading,
});

export const LazyUnfurl = dynamic(() => import("@/dailies/unfurl/Unfurl"), {
  ssr: false,
  loading: Loading,
});

export const LazyDayNight = dynamic(() => import("@/learn/day-night/DayNight"), {
  ssr: false,
  loading: Loading,
});

export const LazyHigherLower = dynamic(() => import("@/games/higher-lower/HigherLower"), {
  ssr: false,
  loading: Loading,
});

export const LazyHowFar = dynamic(() => import("@/games/how-far/HowFar"), {
  ssr: false,
  loading: Loading,
});

export const LazyPairs = dynamic(() => import("@/games/pairs/Pairs"), {
  ssr: false,
  loading: Loading,
});

export const LazyDossier = dynamic(() => import("@/dailies/dossier/Dossier"), {
  ssr: false,
  loading: Loading,
});

export const LazyNameFlagQuiz = dynamic(() => import("@/quizzes/name-flag/NameFlagQuiz"), {
  ssr: false,
  loading: Loading,
});

export const LazyFlashcards = dynamic(() => import("@/learn/flashcards/Flashcards"), {
  ssr: false,
  loading: Loading,
});

export const LazyAtlas = dynamic(() => import("@/learn/atlas/Atlas"), {
  ssr: false,
  loading: Loading,
});

export const LazyOneByOne = dynamic(() => import("@/quizzes/one-by-one/OneByOne"), {
  ssr: false,
  loading: Loading,
});

export const LazyOddOneOut = dynamic(() => import("@/games/odd-one-out/OddOneOut"), {
  ssr: false,
  loading: Loading,
});

export const LazyContinentDash = dynamic(() => import("@/games/continent-dash/ContinentDash"), {
  ssr: false,
  loading: Loading,
});

export const LazyLineUp = dynamic(() => import("@/games/line-up/LineUp"), {
  ssr: false,
  loading: Loading,
});

export const LazyTrueSize = dynamic(() => import("@/learn/true-size/TrueSize"), {
  ssr: false,
  loading: Loading,
});

export const LazyProjections = dynamic(() => import("@/learn/projections/Projections"), {
  ssr: false,
  loading: Loading,
});

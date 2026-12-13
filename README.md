# Meridian

Free geography games, quizzes, daily puzzles and interactive maps. Live at
[meridiangeo.vercel.app](https://meridiangeo.vercel.app).

Built with Next.js (App Router), React and TypeScript. Maps are drawn with
d3-geo from Natural Earth outlines. Best scores and daily results are saved in
the player's browser; there are no accounts.

## Running it

```
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run typecheck
```

Quick Fire answer counts (which set the Expedition's rarities) are stored in
Redis. Set `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or the `UPSTASH_REDIS_*`
equivalents) to enable it; without them the site runs on built-in estimates.

## Layout

```
src/
  app/          pages and routes (Home, Games, Quizzes, Dailies, Learn, API)
  components/   shared UI: map canvas, cards, header and footer
  games/        one folder per game
  quizzes/      one folder per quiz type, with its data
  dailies/      Outline, Expedition, Unfurl, Dossier
  learn/        Atlas, Flashcards, US and Europe history, Day and Night
  lib/          geography helpers, scores, site constants, version history
public/
  data/         city list (GeoNames)
  flags/        country and US state flags
scripts/        one-off builders for the data files (see each file's header)
```

New games go in `src/lib/games.ts`; each release gets an entry in
`src/lib/updates.ts`, which feeds the update tracker on the home page.

## Data and licences

- Country outlines: Natural Earth (public domain) via world-atlas
- States and provinces outside the US: Natural Earth admin-1 (public domain)
- Cities and country facts: GeoNames (CC BY 4.0)
- US historical boundaries: Newberry Library (CC BY-NC-SA 4.0)
- Europe historical borders: historical-basemaps (GPL-3.0) and CShapes 2.0 (GPL)
- Flags: flag-icons (MIT) and Wikimedia Commons (public domain)

The data scripts in `scripts/` rebuild these files from the original downloads;
the generated files are committed, so the scripts are only needed to refresh
the data.

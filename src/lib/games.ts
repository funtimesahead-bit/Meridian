/** Registry of games shown on the Games tab. Add new games here. */
export type GameInfo = {
  slug: string;
  title: string;
  blurb: string;
  tags: string[];
  /** Which picture the card shows. */
  art: "dot" | "pin" | "capital" | "rings" | "ring" | "route" | "sprint" | "neighbours" | "north" | "higher" | "distance" | "pairs";
  /** Where the game's best scores are saved (see src/lib/scores.ts). */
  scoreKey?: string;
};

export const GAMES: GameInfo[] = [
  {
    slug: "name-the-city",
    title: "Name the City",
    blurb:
      "A dot lights up on a blank world map. No borders, no labels. Type the city it marks.",
    tags: ["Cities", "World", "Typing"],
    art: "dot",
  },
  {
    slug: "pin-drop",
    title: "Pin Drop: Countries",
    blurb:
      "You get a country and a borderless map. Drop a pin on it: inside is full marks, and near misses still score.",
    tags: ["Countries", "World", "Clicking"],
    art: "pin",
    scoreKey: "pin-drop",
  },
  {
    slug: "pin-drop-capitals",
    title: "Pin Drop: Capitals",
    blurb:
      "A capital is named; find it on a blank, borderless map. Within 50 km is full marks, and near misses still score.",
    tags: ["Capitals", "World", "Clicking"],
    art: "capital",
    scoreKey: "pin-drop-capitals",
  },
  {
    slug: "ring-of-five",
    title: "Ring of Five",
    blurb:
      "A ring is drawn around a city. Name five cities inside it, then five more in each wider band.",
    tags: ["Cities", "World", "Typing"],
    art: "rings",
    scoreKey: "ring-five",
  },
  {
    slug: "biggest-in-the-ring",
    title: "Biggest in the Ring",
    blurb:
      "Same rings, one answer: name the most populous city in each band. Three strikes per ring.",
    tags: ["Cities", "Population", "Typing"],
    art: "ring",
    scoreKey: "ring-biggest",
  },
  {
    slug: "border-run",
    title: "Border Run",
    blurb:
      "Two countries, joined by land. Name the countries in between to build the shortest route across the borders.",
    tags: ["Countries", "Borders", "Typing"],
    art: "route",
    scoreKey: "border-run",
  },
  {
    slug: "city-sprint",
    title: "City Sprint",
    blurb:
      "Pick a continent and race the clock: name as many of its cities as you can in one or two minutes.",
    tags: ["Cities", "Continents", "Timed"],
    art: "sprint",
    scoreKey: "city-sprint",
  },
  {
    slug: "neighbours",
    title: "Neighbours",
    blurb:
      "A country lights up on a map with every border drawn but no names. Name every country it touches by land.",
    tags: ["Countries", "Borders", "Typing"],
    art: "neighbours",
    scoreKey: "neighbours",
  },
  {
    slug: "due-north",
    title: "Due North",
    blurb:
      "Two cities, one question: which is further north, further south, or closer to the Equator? Harder than it sounds.",
    tags: ["Cities", "Latitude", "Clicking"],
    art: "north",
    scoreKey: "due-north",
  },
  {
    slug: "higher-or-lower",
    title: "Higher or Lower",
    blurb:
      "One city's population is shown. Is the next one bigger or smaller? See how long a streak you can keep.",
    tags: ["Cities", "Population", "Streak"],
    art: "higher",
    scoreKey: "higher-or-lower",
  },
  {
    slug: "how-far",
    title: "How Far?",
    blurb:
      "Two cities, one slider. Guess the distance between them as the crow flies; the closer you are, the more it scores.",
    tags: ["Cities", "Distance", "Estimating"],
    art: "distance",
    scoreKey: "how-far",
  },
  {
    slug: "pairs",
    title: "Pairs",
    blurb:
      "A memory game: turn over two cards at a time and match each flag to its country, or each country to its capital.",
    tags: ["Flags", "Capitals", "Memory"],
    art: "pairs",
    scoreKey: "pairs",
  },
];

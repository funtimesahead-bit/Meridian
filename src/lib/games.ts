/** Registry of games shown on the Games tab. Add new games here. */
export type GameInfo = {
  slug: string;
  title: string;
  blurb: string;
  tags: string[];
  /** Which picture the card shows. */
  art: "dot" | "pin" | "capital" | "rings" | "ring" | "route" | "sprint" | "neighbours" | "north" | "higher" | "distance" | "pairs" | "oddone" | "dash" | "lineup";
  /** Where the game's best scores are saved (see src/lib/scores.ts). */
  scoreKey?: string;
};

export const GAMES: GameInfo[] = [
  {
    slug: "name-the-city",
    title: "Name the City",
    blurb:
      "A dot appears on a blank world map. Type the city it marks.",
    tags: ["Cities", "World", "Typing"],
    art: "dot",
  },
  {
    slug: "pin-drop",
    title: "Pin Drop: Countries",
    blurb:
      "Click where a named country is on a map with no borders. The closer your pin, the more it scores.",
    tags: ["Countries", "World", "Clicking"],
    art: "pin",
    scoreKey: "pin-drop",
  },
  {
    slug: "pin-drop-capitals",
    title: "Pin Drop: Capitals",
    blurb:
      "Click where a named capital is on a map with no borders. The closer your pin, the more it scores.",
    tags: ["Capitals", "World", "Clicking"],
    art: "capital",
    scoreKey: "pin-drop-capitals",
  },
  {
    slug: "ring-of-five",
    title: "Ring of Five",
    blurb:
      "Name five cities inside a ring drawn around a city, then five in each wider ring.",
    tags: ["Cities", "World", "Typing"],
    art: "rings",
    scoreKey: "ring-five",
  },
  {
    slug: "biggest-in-the-ring",
    title: "Biggest in the Ring",
    blurb:
      "Name the most populous city inside each ring drawn around a city. Three strikes per ring.",
    tags: ["Cities", "Population", "Typing"],
    art: "ring",
    scoreKey: "ring-biggest",
  },
  {
    slug: "border-run",
    title: "Border Run",
    blurb:
      "Name the countries that connect two countries by land, using as few as you can.",
    tags: ["Countries", "Borders", "Typing"],
    art: "route",
    scoreKey: "border-run",
  },
  {
    slug: "city-sprint",
    title: "City Sprint",
    blurb:
      "Name as many cities on a continent as you can in one or two minutes.",
    tags: ["Cities", "Continents", "Timed"],
    art: "sprint",
    scoreKey: "city-sprint",
  },
  {
    slug: "neighbours",
    title: "Neighbours",
    blurb:
      "Name every country that shares a land border with the one shown.",
    tags: ["Countries", "Borders", "Typing"],
    art: "neighbours",
    scoreKey: "neighbours",
  },
  {
    slug: "due-north",
    title: "Due North",
    blurb:
      "Pick which of two cities is further north, further south or closer to the Equator.",
    tags: ["Cities", "Latitude", "Clicking"],
    art: "north",
    scoreKey: "due-north",
  },
  {
    slug: "higher-or-lower",
    title: "Higher or Lower",
    blurb:
      "Guess whether the next city has more or fewer people. One wrong answer ends your streak.",
    tags: ["Cities", "Population", "Streak"],
    art: "higher",
    scoreKey: "higher-or-lower",
  },
  {
    slug: "how-far",
    title: "How Far?",
    blurb:
      "Guess the distance between two cities. The closer your guess, the more it scores.",
    tags: ["Cities", "Distance", "Estimating"],
    art: "distance",
    scoreKey: "how-far",
  },
  {
    slug: "pairs",
    title: "Pairs",
    blurb:
      "Turn over cards two at a time to match flags to countries, or countries to capitals.",
    tags: ["Flags", "Capitals", "Memory"],
    art: "pairs",
    scoreKey: "pairs",
  },
  {
    slug: "odd-one-out",
    title: "Odd One Out",
    blurb: "Four countries, three of which share something. Pick the one that doesn't belong.",
    tags: ["Countries", "Logic", "Clicking"],
    art: "oddone",
    scoreKey: "odd-one-out",
  },
  {
    slug: "continent-dash",
    title: "Continent Dash",
    blurb: "Countries flash up one after another. Pick each one's continent before the minute runs out.",
    tags: ["Countries", "Continents", "Timed"],
    art: "dash",
    scoreKey: "continent-dash",
  },
  {
    slug: "line-up",
    title: "Line Up",
    blurb: "Put five cities in order of population, biggest first.",
    tags: ["Cities", "Population", "Ordering"],
    art: "lineup",
    scoreKey: "line-up",
  },
];

/* Quizzes that show one thing at a time and ask whose it is:
   a capital city ("Whose Capital?") or a country's outline ("Name the Outline"). */

export type OneByOneKind = "capital" | "outline";

export type OneByOneQuiz = {
  slug: string;
  title: string;
  blurb: string;
  kind: OneByOneKind;
};

export const ONE_BY_ONE_QUIZZES: OneByOneQuiz[] = [
  {
    slug: "whose-capital",
    title: "Whose Capital?",
    blurb: "A capital city is shown; type the country it is the capital of.",
    kind: "capital",
  },
  {
    slug: "name-the-outline",
    title: "Name the Outline",
    blurb: "A country's outline is shown on its own; type which country it is.",
    kind: "outline",
  },
];

/** Areas to play: the world (a random set) or one continent (all of it). */
export const AREAS = ["World", "Europe", "Asia", "Africa", "North America", "South America", "Oceania"] as const;
export type Area = (typeof AREAS)[number];

/** How many questions a World game asks. */
export const WORLD_ROUND = 25;

export function findOneByOneQuiz(slug: string): OneByOneQuiz | undefined {
  return ONE_BY_ONE_QUIZZES.find((q) => q.slug === slug);
}

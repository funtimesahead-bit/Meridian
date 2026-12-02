import { US_STATES } from "@/quizzes/flags/data";

/* US state quizzes: type every state, or click the one that is named.
   State outlines come from the US history map's current boundaries. */

export type StateQuiz = {
  slug: string;
  title: string;
  blurb: string;
  mode: "name" | "find";
};

export const STATE_QUIZZES: StateQuiz[] = [
  {
    slug: "us-states",
    title: "US States",
    blurb: "Name all 50 US states on a blank map.",
    mode: "name",
  },
  {
    slug: "find-us-states",
    title: "Find the State",
    blurb: "Click each named US state on the map.",
    mode: "find",
  },
];

/** Other names people type for a state. */
export const STATE_ALIASES: Record<string, string[]> = {
  Washington: ["Washington State"],
  "New York": ["New York State"],
  "Rhode Island": ["Rhode Island and Providence Plantations"],
  Massachusetts: ["Massachussetts"],
};

export { US_STATES };

export function findStateQuiz(slug: string): StateQuiz | undefined {
  return STATE_QUIZZES.find((quiz) => quiz.slug === slug);
}

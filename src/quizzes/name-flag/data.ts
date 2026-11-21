import { FLAG_QUIZZES, type Flag } from "@/quizzes/flags/data";

/* "Name the flag" quizzes: one flag at a time, type whose it is. The reverse
   of the click-the-flag quizzes, with the same flags. */

export type NameFlagQuiz = {
  slug: string;
  title: string;
  blurb: string;
  region: string;
  flags: Flag[];
};

export const NAME_FLAG_QUIZZES: NameFlagQuiz[] = FLAG_QUIZZES.map((quiz) => ({
  slug: quiz.slug.replace(/^flags-of-/, "name-the-flag-"),
  title: `Name the Flag: ${quiz.region === "the US" ? "US States" : quiz.region}`,
  blurb:
    quiz.region === "the US"
      ? "All 50 state flags, one at a time. Type the state each belongs to."
      : `All ${quiz.flags.length} flags of ${quiz.region}, one at a time. Type whose flag it is.`,
  region: quiz.region,
  flags: quiz.flags,
}));

export function findNameFlagQuiz(slug: string): NameFlagQuiz | undefined {
  return NAME_FLAG_QUIZZES.find((quiz) => quiz.slug === slug);
}

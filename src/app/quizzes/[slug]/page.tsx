import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LazyCapitalQuiz, LazyCityRankQuiz, LazyCountryQuiz, LazyFindQuiz, LazyFlagQuiz, LazyNameFlagQuiz, LazyOneByOne, LazyStateQuiz } from "@/components/lazy";
import { CAPITAL_QUIZZES, findCapitalQuiz } from "@/quizzes/capitals/data";
import { CITY_QUIZZES, COUNTRY_RANK_QUIZZES, findCityQuiz } from "@/quizzes/cities/data";
import { NAME_FLAG_QUIZZES, findNameFlagQuiz } from "@/quizzes/name-flag/data";
import { ONE_BY_ONE_QUIZZES, findOneByOneQuiz } from "@/quizzes/one-by-one/data";
import { COUNTRY_QUIZZES, findQuiz } from "@/quizzes/countries/data";
import { FLAG_QUIZZES, findFlagQuiz } from "@/quizzes/flags/data";
import { FIND_QUIZZES, findFindQuiz } from "@/quizzes/find/data";
import { STATE_QUIZZES, findStateQuiz } from "@/quizzes/states/data";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return [...COUNTRY_QUIZZES, ...CITY_QUIZZES, ...FLAG_QUIZZES, ...CAPITAL_QUIZZES, ...FIND_QUIZZES, ...STATE_QUIZZES, ...COUNTRY_RANK_QUIZZES, ...NAME_FLAG_QUIZZES, ...ONE_BY_ONE_QUIZZES]
    .map((quiz) => ({ slug: quiz.slug }))
    // The click versions of the state quizzes keep their own addresses.
    .concat(STATE_QUIZZES.map((quiz) => ({ slug: quiz.findSlug })));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const quiz = findQuiz(slug) ?? findCityQuiz(slug) ?? findFlagQuiz(slug) ?? findCapitalQuiz(slug) ?? findFindQuiz(slug) ?? findStateQuiz(slug) ?? findNameFlagQuiz(slug) ?? findOneByOneQuiz(slug);
  return quiz ? { title: quiz.title, description: quiz.blurb } : {};
}

export default async function QuizPage({ params }: Props) {
  const { slug } = await params;
  if (findQuiz(slug)) {
    return (
      <main>
        <LazyCountryQuiz slug={slug} />
      </main>
    );
  }
  if (findCityQuiz(slug)) {
    return (
      <main>
        <LazyCityRankQuiz slug={slug} />
      </main>
    );
  }
  if (findFlagQuiz(slug)) {
    return (
      <main>
        <LazyFlagQuiz slug={slug} />
      </main>
    );
  }
  if (findCapitalQuiz(slug)) {
    return (
      <main>
        <LazyCapitalQuiz slug={slug} />
      </main>
    );
  }
  if (findOneByOneQuiz(slug)) {
    return (
      <main>
        <LazyOneByOne slug={slug} />
      </main>
    );
  }
  if (findNameFlagQuiz(slug)) {
    return (
      <main>
        <LazyNameFlagQuiz slug={slug} />
      </main>
    );
  }
  if (findStateQuiz(slug)) {
    return (
      <main>
        <LazyStateQuiz slug={slug} />
      </main>
    );
  }
  if (findFindQuiz(slug)) {
    return (
      <main>
        <LazyFindQuiz slug={slug} />
      </main>
    );
  }
  notFound();
}

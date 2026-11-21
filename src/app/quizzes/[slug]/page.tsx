import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LazyCapitalQuiz, LazyCityRankQuiz, LazyCountryQuiz, LazyFindQuiz, LazyFlagQuiz, LazyStateQuiz } from "@/components/lazy";
import { CAPITAL_QUIZZES, findCapitalQuiz } from "@/quizzes/capitals/data";
import { CITY_QUIZZES, findCityQuiz } from "@/quizzes/cities/data";
import { COUNTRY_QUIZZES, findQuiz } from "@/quizzes/countries/data";
import { FLAG_QUIZZES, findFlagQuiz } from "@/quizzes/flags/data";
import { FIND_QUIZZES, findFindQuiz } from "@/quizzes/find/data";
import { STATE_QUIZZES, findStateQuiz } from "@/quizzes/states/data";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return [...COUNTRY_QUIZZES, ...CITY_QUIZZES, ...FLAG_QUIZZES, ...CAPITAL_QUIZZES, ...FIND_QUIZZES, ...STATE_QUIZZES].map((quiz) => ({ slug: quiz.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const quiz = findQuiz(slug) ?? findCityQuiz(slug) ?? findFlagQuiz(slug) ?? findCapitalQuiz(slug) ?? findFindQuiz(slug) ?? findStateQuiz(slug);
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

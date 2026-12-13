import type { Metadata } from "next";
import Link from "next/link";
import { CardArt } from "@/components/CardArt";
import { FlagArt } from "@/components/FlagArt";
import { ContinentArt } from "@/components/ContinentArt";
import { GameBest } from "@/components/GameBest";
import { CITY_QUIZZES } from "@/quizzes/cities/data";
import { COUNTRY_QUIZZES } from "@/quizzes/countries/data";
import { FLAG_QUIZZES, findFlagQuiz } from "@/quizzes/flags/data";
import { CAPITAL_QUIZZES, findCapitalQuiz } from "@/quizzes/capitals/data";
import { FIND_QUIZZES } from "@/quizzes/find/data";
import { STATE_QUIZZES } from "@/quizzes/states/data";
import { CountryArt } from "@/components/CountryArt";
import { subdivisions, type SubdivisionCountry } from "@/lib/geo/subdivisions";
import { NAME_FLAG_QUIZZES } from "@/quizzes/name-flag/data";
import { COUNTRY_RANK_QUIZZES } from "@/quizzes/cities/data";

const STATE_CAPITALS = findCapitalQuiz("capitals-of-us-states")!;

/** Each country's name in the map file, for its card picture. */
const ART_NAME: Record<string, string> = {
  CAN: "Canada",
  MEX: "Mexico",
  BRA: "Brazil",
  IND: "India",
  CHN: "China",
  AUS: "Australia",
};

const unitCount = (code: "USA" | SubdivisionCountry) => (code === "USA" ? 50 : subdivisions(code).length);
const STATE_FLAGS = findFlagQuiz("flags-of-us-states")!;

export const metadata: Metadata = { title: "Quizzes" };

export default function QuizzesPage() {
  return (
    <main className="page">
      <div className="page-head">
        <p className="page-head__eyebrow">
          {COUNTRY_QUIZZES.length + CITY_QUIZZES.length + FLAG_QUIZZES.length + CAPITAL_QUIZZES.length + FIND_QUIZZES.length + STATE_QUIZZES.length + NAME_FLAG_QUIZZES.length + COUNTRY_RANK_QUIZZES.length + 1} quizzes
        </p>
        <h1>Quizzes</h1>
        <p>
          Fixed sets to work through against the stopwatch. No countdown, just your time, and
          your best is saved.
        </p>
      </div>

      <nav className="jump-nav" aria-label="Quiz sections">
        <a href="#countries">Countries</a>
        <a href="#states">States and Provinces</a>
        <a href="#find">Find the Country</a>
        <a href="#capitals">Capitals</a>
        <a href="#flags">Flags</a>
        <a href="#name-the-flag">Name the Flag</a>
        <a href="#biggest-countries">Biggest Countries</a>
        <a href="#cities">Cities</a>
      </nav>

      <div className="card-grid">
        <Link href="/quizzes/quick-fire" className="game-card">
          <div className="game-card__art">
            <CardArt kind="quickfire" />
          </div>
          <div className="game-card__body">
            <h2 className="game-card__title">Quick Fire</h2>
            <p className="game-card__blurb">
              Ten questions with many right answers, 15 seconds each. Type the first answer that
              comes to mind.
            </p>
            <div className="tag-row">
              <span className="tag">Mixed</span>
              <span className="tag">15 s each</span>
              <span className="tag">Replayable</span>
            </div>
            <div className="game-card__foot">
              <GameBest scoreKey="quickfire" showSetup={false} />
              <span className="play-pill">Start</span>
            </div>
          </div>
        </Link>
      </div>

      <h2 className="section-title" id="countries">Countries</h2>
      <p className="section-note">Type every country onto a blank map.</p>
      <div className="card-grid">
        {COUNTRY_QUIZZES.map((quiz) => (
          <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="game-card">
            <div className="game-card__art">
              <ContinentArt scene={quiz.scene} borders />
            </div>
            <div className="game-card__body">
              <h2 className="game-card__title">{quiz.title}</h2>
              <div className="tag-row">
                <span className="tag">{quiz.region}</span>
                <span className="tag">{quiz.countries.length} answers</span>
                {quiz.extra && <span className="tag">+ territories option</span>}
              </div>
              <div className="game-card__foot">
                <GameBest scoreKey={`quiz-${quiz.slug}`} showSetup={false} />
                <span className="play-pill">Start</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="section-title" id="states">States and Provinces</h2>
      <p className="section-note">Type every state or province onto a blank map, or click each one as it is named.</p>
      <div className="card-grid">
        {STATE_QUIZZES.filter((q) => q.region.code === "USA").map((quiz) => (
          <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="game-card">
            <div className="game-card__art">
              {quiz.region.code === "USA" ? <ContinentArt scene="usa" /> : <CountryArt name={ART_NAME[quiz.region.code]} />}
            </div>
            <div className="game-card__body">
              <h2 className="game-card__title">{quiz.title}</h2>
              <div className="tag-row">
                <span className="tag">{unitCount(quiz.region.code)} answers</span>
                <span className="tag">{quiz.mode === "find" ? "Clicking" : "Typing"}</span>
              </div>
              <div className="game-card__foot">
                <GameBest scoreKey={`quiz-${quiz.slug}`} showSetup={false} percent={quiz.mode === "find"} />
                <span className="play-pill">Start</span>
              </div>
            </div>
          </Link>
        ))}
        <Link href={`/quizzes/${STATE_CAPITALS.slug}`} className="game-card">
          <div className="game-card__art">
            <ContinentArt scene="usa" dots={STATE_CAPITALS.entries.map((e) => [e.lon, e.lat] as [number, number])} />
          </div>
          <div className="game-card__body">
            <h2 className="game-card__title">{STATE_CAPITALS.title}</h2>
            <div className="tag-row">
              <span className="tag">50 capitals</span>
              <span className="tag">Typing</span>
            </div>
            <div className="game-card__foot">
              <GameBest scoreKey={`quiz-${STATE_CAPITALS.slug}`} />
              <span className="play-pill">Start</span>
            </div>
          </div>
        </Link>
        <Link href={`/quizzes/${STATE_FLAGS.slug}`} className="game-card">
          <div className="game-card__art">
            <FlagArt srcs={STATE_FLAGS.flags.filter((_, i) => i % 8 === 0).map((f) => f.src)} />
          </div>
          <div className="game-card__body">
            <h2 className="game-card__title">{STATE_FLAGS.title}</h2>
            <div className="tag-row">
              <span className="tag">50 flags</span>
              <span className="tag">3 tries each</span>
            </div>
            <div className="game-card__foot">
              <GameBest scoreKey={`quiz-${STATE_FLAGS.slug}`} showSetup={false} percent />
              <span className="play-pill">Start</span>
            </div>
          </div>
        </Link>
        {STATE_QUIZZES.filter((q) => q.region.code !== "USA").map((quiz) => (
          <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="game-card">
            <div className="game-card__art">
              {quiz.region.code === "USA" ? <ContinentArt scene="usa" /> : <CountryArt name={ART_NAME[quiz.region.code]} />}
            </div>
            <div className="game-card__body">
              <h2 className="game-card__title">{quiz.title}</h2>
              <div className="tag-row">
                <span className="tag">{unitCount(quiz.region.code)} answers</span>
                <span className="tag">{quiz.mode === "find" ? "Clicking" : "Typing"}</span>
              </div>
              <div className="game-card__foot">
                <GameBest scoreKey={`quiz-${quiz.slug}`} showSetup={false} percent={quiz.mode === "find"} />
                <span className="play-pill">Start</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="section-title" id="find">Find the Country</h2>
      <p className="section-note">Click each country as it is named. Three tries each, scored on accuracy.</p>
      <div className="card-grid">
        {FIND_QUIZZES.map((quiz) => (
          <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="game-card">
            <div className="game-card__art">
              <ContinentArt scene={quiz.scene} borders />
            </div>
            <div className="game-card__body">
              <h2 className="game-card__title">{quiz.title}</h2>
              <div className="tag-row">
                <span className="tag">{quiz.countries.length} countries</span>
                <span className="tag">Clicking</span>
                <span className="tag">3 tries each</span>
              </div>
              <div className="game-card__foot">
                <GameBest scoreKey={`quiz-${quiz.slug}`} showSetup={false} percent />
                <span className="play-pill">Start</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="section-title" id="capitals">Capitals</h2>
      <p className="section-note">Type every capital, in any order.</p>
      <div className="card-grid">
        {CAPITAL_QUIZZES.map((quiz) => (
          <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="game-card">
            <div className="game-card__art">
              <ContinentArt
                scene={quiz.scene}
                borders={quiz.scene !== "world" && quiz.scene !== "usa"}
                dots={quiz.entries.map((e) => [e.lon, e.lat] as [number, number])}
              />
            </div>
            <div className="game-card__body">
              <h2 className="game-card__title">{quiz.title}</h2>
              <div className="tag-row">
                <span className="tag">{quiz.entries.length} capitals</span>
                <span className="tag">Map optional</span>
              </div>
              <div className="game-card__foot">
                <GameBest scoreKey={`quiz-${quiz.slug}`} />
                <span className="play-pill">Start</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="section-title" id="flags">Flags</h2>
      <p className="section-note">Click the flag that is named. Three tries each, scored on accuracy.</p>
      <div className="card-grid">
        {FLAG_QUIZZES.map((quiz) => (
          <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="game-card">
            <div className="game-card__art">
              <FlagArt srcs={quiz.flags.filter((_, i) => i % Math.max(1, Math.floor(quiz.flags.length / 6)) === 0).map((f) => f.src)} />
            </div>
            <div className="game-card__body">
              <h2 className="game-card__title">{quiz.title}</h2>
              <div className="tag-row">
                <span className="tag">{quiz.flags.length} flags</span>
                <span className="tag">3 tries each</span>
                {quiz.extra && <span className="tag">+ territories option</span>}
              </div>
              <div className="game-card__foot">
                <GameBest scoreKey={`quiz-${quiz.slug}`} showSetup={false} percent />
                <span className="play-pill">Start</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="section-title" id="name-the-flag">Name the Flag</h2>
      <p className="section-note">Type whose flag is shown, one at a time.</p>
      <div className="card-grid">
        {NAME_FLAG_QUIZZES.map((quiz) => (
          <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="game-card">
            <div className="game-card__art">
              <FlagArt srcs={quiz.flags.filter((_, i) => i % Math.max(1, Math.floor(quiz.flags.length / 6)) === 3 % Math.max(1, Math.floor(quiz.flags.length / 6))).map((f) => f.src)} />
            </div>
            <div className="game-card__body">
              <h2 className="game-card__title">{quiz.title}</h2>
              <div className="tag-row">
                <span className="tag">{quiz.flags.length} flags</span>
                <span className="tag">Typing</span>
              </div>
              <div className="game-card__foot">
                <GameBest scoreKey={`quiz-${quiz.slug}`} showSetup={false} />
                <span className="play-pill">Start</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="section-title" id="biggest-countries">Biggest Countries</h2>
      <p className="section-note">The top 20 by area and by population.</p>
      <div className="card-grid">
        {COUNTRY_RANK_QUIZZES.map((quiz) => (
          <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="game-card">
            <div className="game-card__art">
              <ContinentArt scene="world" dots={quiz.cities.map((c) => [c.lon, c.lat] as [number, number])} />
            </div>
            <div className="game-card__body">
              <h2 className="game-card__title">{quiz.title}</h2>
              <div className="tag-row">
                <span className="tag">Top 20</span>
                <span className="tag">{quiz.unit === "area" ? "Area" : "Population"}</span>
              </div>
              <div className="game-card__foot">
                <GameBest scoreKey={`cities-${quiz.slug}`} />
                <span className="play-pill">Start</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="section-title" id="cities">Cities</h2>
      <p className="section-note">Name the biggest cities, with their populations as clues.</p>
      <div className="card-grid">
        {CITY_QUIZZES.map((quiz) => (
          <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="game-card">
            <div className="game-card__art">
              <ContinentArt
                scene={quiz.scene}
                dots={quiz.cities.map((c) => [c.lon, c.lat] as [number, number])}
              />
            </div>
            <div className="game-card__body">
              <h2 className="game-card__title">{quiz.title}</h2>
              <div className="tag-row">
                <span className="tag">{quiz.region}</span>
                <span className="tag">Top {quiz.cities.length}</span>
                <span className="tag">Map optional</span>
              </div>
              <div className="game-card__foot">
                <GameBest scoreKey={`cities-${quiz.slug}`} />
                <span className="play-pill">Start</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}

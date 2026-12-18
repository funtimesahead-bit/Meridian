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
import { europeIn } from "@/quizzes/states/history";
import { worldBoard } from "@/quizzes/states/world";
import { NAME_FLAG_QUIZZES } from "@/quizzes/name-flag/data";
import { ONE_BY_ONE_QUIZZES } from "@/quizzes/one-by-one/data";

const WHOSE_CAPITAL = ONE_BY_ONE_QUIZZES[0];
const NAME_THE_OUTLINE = ONE_BY_ONE_QUIZZES[1];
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
  DEU: "Germany",
  FRA: "France",
  ITA: "Italy",
  ESP: "Spain",
};

const SUBDIVISION_CODES = new Set(["USA", "IND", "BRA", "MEX", "CAN", "AUS", "CHN", "DEU", "FRA", "ITA", "ESP"]);
const STATE_CARDS = STATE_QUIZZES.filter((q) => SUBDIVISION_CODES.has(q.region.code));
const HISTORY_CARDS = STATE_QUIZZES.filter((q) => q.region.code.startsWith("EU"));
const WORLD_CARD = STATE_QUIZZES.find((q) => q.region.code === "WORLD")!;

function unitCount(code: (typeof STATE_QUIZZES)[number]["region"]["code"]): number {
  if (code === "USA") return 50;
  if (code === "WORLD") return worldBoard().list.length;
  if (code === "EU1900") return europeIn(1900, "all").list.length;
  if (code === "EU1800E") return europeIn(1800, "main").list.length;
  if (code === "EU1800H") return europeIn(1800, "all").list.length;
  return subdivisions(code as SubdivisionCountry).length;
}
const STATE_FLAGS = findFlagQuiz("flags-of-us-states")!;

export const metadata: Metadata = { title: "Quizzes" };

export default function QuizzesPage() {
  return (
    <main className="page">
      <div className="page-head">
        <p className="page-head__eyebrow">
          {COUNTRY_QUIZZES.length + CITY_QUIZZES.length + FLAG_QUIZZES.length + CAPITAL_QUIZZES.length + FIND_QUIZZES.length + STATE_QUIZZES.length + NAME_FLAG_QUIZZES.length + COUNTRY_RANK_QUIZZES.length + ONE_BY_ONE_QUIZZES.length + 1} quizzes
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
        <a href="#history">Europe in History</a>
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
        <Link href={`/quizzes/${WORLD_CARD.slug}`} className="game-card">
          <div className="game-card__art">
            <ContinentArt scene="world" borders />
          </div>
          <div className="game-card__body">
            <h2 className="game-card__title">{WORLD_CARD.title}</h2>
            <div className="tag-row">
              <span className="tag">{unitCount("WORLD")} answers</span>
              <span className="tag">Type or pin</span>
            </div>
            <div className="game-card__foot">
              <GameBest scoreKey={`quiz-${WORLD_CARD.slug}`} showSetup={false} />
              <span className="play-pill">Start</span>
            </div>
          </div>
        </Link>
        <Link href={`/quizzes/${NAME_THE_OUTLINE.slug}`} className="game-card">
          <div className="game-card__art">
            <CardArt kind="outline" />
          </div>
          <div className="game-card__body">
            <h2 className="game-card__title">{NAME_THE_OUTLINE.title}</h2>
            <div className="tag-row">
              <span className="tag">World or continent</span>
              <span className="tag">Typing</span>
            </div>
            <div className="game-card__foot">
              <GameBest scoreKey={`quiz-${NAME_THE_OUTLINE.slug}`} showSetup={false} />
              <span className="play-pill">Start</span>
            </div>
          </div>
        </Link>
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
      <p className="section-note">Type every state, province or region onto a blank map, or click each one as it is named. You choose which when you start.</p>
      <div className="card-grid">
        {STATE_CARDS.map((quiz) => (
          <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="game-card">
            <div className="game-card__art">
              {quiz.region.code === "USA" ? <ContinentArt scene="usa" /> : <CountryArt name={ART_NAME[quiz.region.code]} />}
            </div>
            <div className="game-card__body">
              <h2 className="game-card__title">{quiz.title}</h2>
              <div className="tag-row">
                <span className="tag">{unitCount(quiz.region.code)} answers</span>
                <span className="tag">Type or pin</span>
              </div>
              <div className="game-card__foot">
                <GameBest scoreKey={`quiz-${quiz.slug}`} showSetup={false} />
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
      </div>

      <h2 className="section-title" id="history">Europe in History</h2>
      <p className="section-note">Europe&apos;s states as they were. Type them or pin them, like the others.</p>
      <div className="card-grid">
        {HISTORY_CARDS.map((quiz) => (
          <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="game-card">
            <div className="game-card__art">
              <ContinentArt scene="europe" borders />
            </div>
            <div className="game-card__body">
              <h2 className="game-card__title">{quiz.title}</h2>
              <div className="tag-row">
                <span className="tag">{unitCount(quiz.region.code)} answers</span>
                <span className="tag">Type or pin</span>
              </div>
              <div className="game-card__foot">
                <GameBest scoreKey={`quiz-${quiz.slug}`} showSetup={false} />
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
        <Link href={`/quizzes/${WHOSE_CAPITAL.slug}`} className="game-card">
          <div className="game-card__art">
            <CardArt kind="capital" />
          </div>
          <div className="game-card__body">
            <h2 className="game-card__title">{WHOSE_CAPITAL.title}</h2>
            <div className="tag-row">
              <span className="tag">Capital to country</span>
              <span className="tag">Typing</span>
            </div>
            <div className="game-card__foot">
              <GameBest scoreKey={`quiz-${WHOSE_CAPITAL.slug}`} showSetup={false} />
              <span className="play-pill">Start</span>
            </div>
          </div>
        </Link>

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

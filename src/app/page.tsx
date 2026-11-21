import Link from "next/link";
import { CardArt } from "@/components/CardArt";
import { ContinentArt } from "@/components/ContinentArt";
import { ExpeditionCard } from "@/components/ExpeditionCard";
import { LazyHeroGlobe } from "@/components/lazy";
import { OutlineCard } from "@/components/OutlineCard";
import { UnfurlCard } from "@/components/UnfurlCard";
import { DossierCard } from "@/components/DossierCard";
import { YourProgress } from "@/components/home/YourProgress";
import { BROAD_PROMPTS } from "@/dailies/expedition/broad";
import { OPEN_PROMPTS } from "@/dailies/expedition/open";
import { EXPEDITION_OPEN } from "@/dailies/expedition/config";
import { CITY_POOLS } from "@/games/name-the-city/cities";
import { GAMES } from "@/lib/games";
import { CITY_QUIZZES } from "@/quizzes/cities/data";
import { COUNTRY_QUIZZES } from "@/quizzes/countries/data";
import { FLAG_QUIZZES } from "@/quizzes/flags/data";
import { CAPITAL_QUIZZES } from "@/quizzes/capitals/data";
import { FIND_QUIZZES } from "@/quizzes/find/data";
import { STATE_QUIZZES } from "@/quizzes/states/data";
import { NAME_FLAG_QUIZZES } from "@/quizzes/name-flag/data";
import { COUNTRY_RANK_QUIZZES } from "@/quizzes/cities/data";
import { UPDATES, VERSION } from "@/lib/updates";
import styles from "./home.module.css";

/* The landing page. Everything here is worked out at build time. */

const quizCount = COUNTRY_QUIZZES.length + CITY_QUIZZES.length + FLAG_QUIZZES.length + CAPITAL_QUIZZES.length + FIND_QUIZZES.length + STATE_QUIZZES.length + NAME_FLAG_QUIZZES.length + COUNTRY_RANK_QUIZZES.length + 1;
const answerCount =
  COUNTRY_QUIZZES.reduce((n, q) => n + q.countries.length + (q.extra?.places.length ?? 0), 0) +
  CITY_QUIZZES.reduce((n, q) => n + q.cities.length, 0) +
  [...BROAD_PROMPTS, ...OPEN_PROMPTS].reduce((n, p) => n + p.answers.length, 0) +
  Object.values(CITY_POOLS).reduce((n, pool) => n + pool.length, 0);
const roundedAnswers = Math.floor(answerCount / 100) * 100;

/** Continents in display order, with each one's country and city quiz. */
const CONTINENTS = ["Europe", "Asia", "Africa", "North America", "South America", "Oceania"].map(
  (region) => ({
    region,
    countries: COUNTRY_QUIZZES.find((q) => q.region === region),
    cities: CITY_QUIZZES.find((q) => q.region === region),
    flags: FLAG_QUIZZES.find((q) => q.region === region),
    capitals: CAPITAL_QUIZZES.find((q) => q.region === region),
    find: FIND_QUIZZES.find((q) => q.region === region),
  }),
);

export default function Home() {
  return (
    <main className={styles.home}>
      {/* ---------------- Hero ---------------- */}
      <section className={styles.hero}>
        <div className={styles.heroGlow} aria-hidden="true" />
        <div className={styles.heroInner}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              Free geography games, no sign-up
            </p>
            <h1 className={styles.headline}>
              Know the world <span className={styles.accent}>by heart.</span>
            </h1>
            <p className={styles.lede}>
              Name cities from a single dot on a blank map, connect countries border by border,
              race the clock through every continent, and watch the map of America redraw
              itself across 250 years.
            </p>
            <div className={styles.ctas}>
              <Link
                href={EXPEDITION_OPEN ? "/dailies/expedition" : "/quizzes/quick-fire"}
                className={styles.primary}
              >
                {EXPEDITION_OPEN ? "Play today's Expedition" : "Play Quick Fire"}
                <span aria-hidden="true">→</span>
              </Link>
              <Link href="/games" className={styles.secondary}>
                Browse games
              </Link>
            </div>
            <dl className={styles.facts}>
              <div>
                <dt>Games</dt>
                <dd className="mono">{GAMES.length}</dd>
              </div>
              <div>
                <dt>Quizzes</dt>
                <dd className="mono">{quizCount}</dd>
              </div>
              <div>
                <dt>Answers known</dt>
                <dd className="mono">{roundedAnswers.toLocaleString("en")}+</dd>
              </div>
            </dl>
          </div>
          <div className={styles.globeWrap}>
            <LazyHeroGlobe />
          </div>
        </div>
      </section>

      {/* ---------------- Today ---------------- */}
      <section className={styles.section}>
        <header className={styles.sectionHead}>
          <div>
            <p className={styles.kicker}>Start here</p>
            <h2>Play today</h2>
          </div>
        </header>
        <div className={styles.todayGrid}>
          <OutlineCard titleTag="h3" />
          <ExpeditionCard />
          <UnfurlCard titleTag="h3" />
          <DossierCard titleTag="h3" />
          <Link href="/quizzes/quick-fire" className="game-card">
            <div className="game-card__art">
              <CardArt kind="quickfire" />
            </div>
            <div className="game-card__body">
              <h3 className="game-card__title">Quick Fire</h3>
              <p className="game-card__blurb">
                Ten fast questions with lots of right answers. A new set every time.
              </p>
              <div className="game-card__foot">
                <span className="card-best">15 seconds a question</span>
                <span className="play-pill">Play</span>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ---------------- Games ---------------- */}
      <section className={styles.section}>
        <header className={styles.sectionHead}>
          <div>
            <p className={styles.kicker}>Replayable</p>
            <h2>Games</h2>
          </div>
          <Link href="/games" className={styles.more}>
            All games →
          </Link>
        </header>
        <div className={styles.gameStrip}>
          {GAMES.map((game) => (
            <Link key={game.slug} href={`/games/${game.slug}`} className={styles.gameTile}>
              <div className={styles.gameTileArt}>
                <CardArt kind={game.art} />
              </div>
              <div className={styles.gameTileText}>
                <h3>{game.title}</h3>
                <p>{game.blurb}</p>
              </div>
            </Link>
          ))}
          <Link href="/games" className={`${styles.gameTile} ${styles.allTile}`}>
            <span>All games</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      {/* ---------------- Quizzes ---------------- */}
      <section className={styles.section}>
        <header className={styles.sectionHead}>
          <div>
            <p className={styles.kicker}>Against the stopwatch</p>
            <h2>Quizzes by continent</h2>
          </div>
          <Link href="/quizzes" className={styles.more}>
            All quizzes →
          </Link>
        </header>
        <div className={styles.continents}>
          {CONTINENTS.map(({ region, countries, cities, flags, capitals, find }) => (
            <div key={region} className={styles.continent}>
              {countries && (
                <div className={styles.continentArt}>
                  <ContinentArt scene={countries.scene} borders />
                </div>
              )}
              <h3>{region}</h3>
              <div className={styles.continentLinks}>
                {countries && (
                  <Link href={`/quizzes/${countries.slug}`}>
                    <span>Countries</span>
                    <span className="mono">{countries.countries.length}</span>
                  </Link>
                )}
                {find && (
                  <Link href={`/quizzes/${find.slug}`}>
                    <span>Find on the map</span>
                    <span className="mono">{find.countries.length}</span>
                  </Link>
                )}
                {cities && (
                  <Link href={`/quizzes/${cities.slug}`}>
                    <span>Biggest cities</span>
                    <span className="mono">{cities.cities.length}</span>
                  </Link>
                )}
                {capitals && (
                  <Link href={`/quizzes/${capitals.slug}`}>
                    <span>Capitals</span>
                    <span className="mono">{capitals.entries.length}</span>
                  </Link>
                )}
                {flags && (
                  <Link href={`/quizzes/${flags.slug}`}>
                    <span>Flags</span>
                    <span className="mono">{flags.flags.length}</span>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- Learn ---------------- */}
      <section className={styles.section}>
        <Link href="/learn/us-history" className={styles.learn}>
          <div className={styles.learnText}>
            <p className={styles.kicker}>Learn</p>
            <h2>The United States, year by year</h2>
            <p>
              Slide from 1776 to today and watch states form, territories split, a civil war
              tear the map in two, and an empire of islands come and go. Every change is
              explained.
            </p>
            <span className={styles.primary}>
              Open the map <span aria-hidden="true">→</span>
            </span>
          </div>
          <div className={styles.learnArt} aria-hidden="true">
            <CardArt kind="history" />
          </div>
        </Link>
        <Link href="/learn/europe-history" className={`${styles.learn} ${styles.learnNext}`}>
          <div className={styles.learnText}>
            <p className={styles.kicker}>Learn</p>
            <h2>Europe through time</h2>
            <p>
              From 1492 to today: Habsburgs and Ottomans, Napoleon and the Congress of Vienna,
              two world wars and the end of the Soviet Union, with every change explained.
            </p>
            <span className={styles.primary}>
              Open the map <span aria-hidden="true">→</span>
            </span>
          </div>
          <div className={styles.learnArt} aria-hidden="true">
            <ContinentArt scene="europe" borders />
          </div>
        </Link>
        <Link href="/learn/day-night" className={`${styles.learn} ${styles.learnNext}`}>
          <div className={styles.learnText}>
            <p className={styles.kicker}>Learn</p>
            <h2>Day and night</h2>
            <p>
              Where is it day right now? Slide through the hours and the seasons to see the line
              between day and night sweep around the world, and why the seasons happen.
            </p>
            <span className={styles.primary}>
              Open the map <span aria-hidden="true">→</span>
            </span>
          </div>
          <div className={styles.learnArt} aria-hidden="true">
            <CardArt kind="daynight" />
          </div>
        </Link>
        <Link href="/learn/atlas" className={`${styles.learn} ${styles.learnNext}`}>
          <div className={styles.learnText}>
            <p className={styles.kicker}>New in Learn</p>
            <h2>The Atlas</h2>
            <p>
              Click any country for its flag, capital, neighbours and biggest cities, then hop
              across a border to the next. Or drill capitals and flags with the new flashcards.
            </p>
            <span className={styles.primary}>
              Open the atlas <span aria-hidden="true">→</span>
            </span>
          </div>
          <div className={styles.learnArt} aria-hidden="true">
            <CardArt kind="atlas" />
          </div>
        </Link>
      </section>

      <section className={styles.section}>
        <YourProgress />
      </section>

      {/* ---------------- Updates ---------------- */}
      <section className={styles.section} id="updates">
        <header className={styles.sectionHead}>
          <div>
            <p className={styles.kicker}>Update tracker</p>
            <h2>What’s new</h2>
          </div>
          <span className={`mono ${styles.version}`}>v{VERSION}</span>
        </header>
        <div className={styles.updates}>
          {UPDATES.map((update, i) => (
            <details key={update.version} className={styles.update} open={i === 0}>
              <summary>
                <span className={`mono ${styles.updateVersion}`}>Meridian {update.version}</span>
                <span className={styles.updateTitle}>{update.title}</span>
                <time className={styles.updateDate} dateTime={update.date}>
                  {new Date(`${update.date}T12:00:00Z`).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                </time>
              </summary>
              <ul>
                {update.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}

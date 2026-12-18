import Link from "next/link";
import { CardArt } from "@/components/CardArt";
import { ContinentArt } from "@/components/ContinentArt";

/* The Learn pages, listed once for the Learn tab and the home page. */

type LearnItem = {
  href: string;
  title: string;
  blurb: string;
  tags: string[];
  art: "history" | "europe" | "daynight" | "atlas" | "flashcards" | "truesize" | "projections";
};

export const LEARN: LearnItem[] = [
  {
    href: "/learn/true-size",
    title: "True Size",
    blurb: "Compare any two countries at their real relative size, side by side or overlaid.",
    tags: ["Interactive", "Area"],
    art: "truesize",
  },
  {
    href: "/learn/map-projections",
    title: "Map Projections",
    blurb: "The same world drawn six ways, and what each flat map stretches or squashes.",
    tags: ["Interactive map", "How maps work"],
    art: "projections",
  },
  {
    href: "/learn/atlas",
    title: "Atlas",
    blurb: "Click any country to see its flag, capital, neighbours and biggest cities.",
    tags: ["Interactive map", "Every country"],
    art: "atlas",
  },
  {
    href: "/learn/flashcards",
    title: "Flashcards",
    blurb: "Flip-cards for every capital and flag, by continent and for the US states.",
    tags: ["Capitals", "Flags"],
    art: "flashcards",
  },
  {
    href: "/learn/us-history",
    title: "The United States, Year by Year",
    blurb: "The map of the United States from 1776 to today, with every change explained.",
    tags: ["Interactive map", "History"],
    art: "history",
  },
  {
    href: "/learn/europe-history",
    title: "Europe Through Time",
    blurb: "Europe's borders from 1492 to today, with the events that changed them.",
    tags: ["Interactive map", "History"],
    art: "europe",
  },
  {
    href: "/learn/day-night",
    title: "Day and Night",
    blurb: "See where it is day and night for any date and time, and why there are seasons.",
    tags: ["Interactive map", "Earth and Sun"],
    art: "daynight",
  },
];

export function LearnCards({ titleTag = "h2" }: { titleTag?: "h2" | "h3" }) {
  const Title = titleTag;
  return (
    <div className="card-grid">
      {LEARN.map((item) => (
        <Link key={item.href} href={item.href} className="game-card">
          <div className="game-card__art">
            {item.art === "europe" ? <ContinentArt scene="europe" borders /> : <CardArt kind={item.art} />}
          </div>
          <div className="game-card__body">
            <Title className="game-card__title">{item.title}</Title>
            <p className="game-card__blurb">{item.blurb}</p>
            <div className="tag-row">
              {item.tags.map((tag) => (
                <span key={tag} className="tag">
                  {tag}
                </span>
              ))}
            </div>
            <div className="game-card__foot">
              <span className="card-best">No score, just exploring</span>
              <span className="play-pill">Open</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

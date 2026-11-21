import { neighboursOf } from "@/games/neighbours/borders";
import { CAPITALS, CONTINENTS, type Capital } from "@/lib/geo/countryInfo";
import codes from "@/quizzes/flags/codes.json";

/* Dossier: one mystery country a day, revealed clue by clue, from vague to
   giveaway. Every clue is worked out from the site's own data. */

export const FIRST_DAY = "2026-11-21";
const MIN_GAP = 21;
const CODES = codes as Record<string, string>;

export type Clue = { label: string; text: string; flag?: string };
export type Case = { capital: Capital; clues: Clue[] };

const POOL = CAPITALS.filter((c) => CODES[c.country.name]).sort((a, b) =>
  a.country.name.localeCompare(b.country.name),
);

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cycles = new Map<number, number[]>();

function cycleOrder(cycle: number): number[] {
  const cached = cycles.get(cycle);
  if (cached) return cached;
  const random = seeded(hash(`meridian-dossier-cycle-${cycle}`));
  const order = POOL.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (cycle > 0) {
    const recent = new Set(cycleOrder(cycle - 1).slice(-MIN_GAP));
    for (let i = 0; i < MIN_GAP; i++) {
      if (!recent.has(order[i])) continue;
      for (let k = MIN_GAP; k < order.length; k++) {
        if (!recent.has(order[k])) {
          [order[i], order[k]] = [order[k], order[i]];
          break;
        }
      }
    }
  }
  cycles.set(cycle, order);
  return order;
}

export function dossierNumber(day: string): number {
  return Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${FIRST_DAY}T00:00:00Z`)) / 86_400_000) + 1;
}

const letters = (name: string) => name.replace(/[^\p{L}]/gu, "").length;

export function caseForDay(day: string): Case {
  const index = Math.max(0, dossierNumber(day) - 1);
  const cycle = Math.floor(index / POOL.length);
  const capital = POOL[cycleOrder(cycle)[index % POOL.length]];
  const name = capital.country.name;
  const random = seeded(hash(`meridian-dossier-${day}`));
  const continent = CONTINENTS.find((c) => c.code === capital.continent)?.name ?? "the world";
  const neighbours = neighboursOf(name).filter((n) => n !== "Western Sahara");
  const lat = capital.lat;

  const clues: Clue[] = [
    { label: "Region", text: `It's a country in ${continent}.` },
    {
      label: "Borders",
      text: neighbours.length
        ? `It shares a land border with ${neighbours.length} ${neighbours.length === 1 ? "country" : "countries"}.`
        : "It has no land borders with any other country.",
    },
    {
      label: "Position",
      text: `Its capital lies about ${Math.abs(Math.round(lat))}° ${lat >= 0 ? "north" : "south"} of the Equator.`,
    },
    {
      label: "Name",
      text: `Its name starts with “${name[0]}” and has ${letters(name)} letters.`,
    },
    neighbours.length
      ? {
          label: "Neighbour",
          text: `One of its neighbours is ${neighbours[Math.floor(random() * neighbours.length)]}.`,
        }
      : { label: "Capital", text: `Its capital's name starts with “${capital.capital[0]}”.` },
    { label: "Capital", text: `Its capital is ${capital.capital}.` },
    { label: "Flag", text: "Here is its flag.", flag: `/flags/world/${CODES[name]}.svg` },
  ];
  return { capital, clues };
}

import type { SubdivisionCountry } from "@/lib/geo/subdivisions";
import { US_STATES } from "@/quizzes/flags/data";

/* State and province quizzes: type every one onto a blank map ("name"), or
   click each one as it is named ("find"). One pair per country. */

export type Region = {
  /** "USA" uses the US history map's state boundaries; the rest Natural Earth. */
  code: "USA" | SubdivisionCountry;
  country: string;
  /** What one unit is called, for prompts ("Type a state"). */
  one: string;
  /** What they are called together, for the intro ("states and union territories"). */
  many: string;
  /** Other names people type, by unit name. */
  aliases: Record<string, string[]>;
};

export type StateQuiz = {
  slug: string;
  title: string;
  blurb: string;
  mode: "name" | "find";
  region: Region;
};

export const REGIONS: Region[] = [
  {
    code: "USA",
    country: "the United States",
    one: "state",
    many: "US states",
    aliases: {
      Washington: ["Washington State"],
      "New York": ["New York State"],
      "Rhode Island": ["Rhode Island and Providence Plantations"],
      Massachusetts: ["Massachussetts"],
    },
  },
  {
    code: "CAN",
    country: "Canada",
    one: "province or territory",
    many: "provinces and territories of Canada",
    aliases: {
      "Québec": ["Quebec"],
      "Newfoundland and Labrador": ["Newfoundland", "Labrador"],
      "Northwest Territories": ["NWT"],
      "Prince Edward Island": ["PEI"],
      "British Columbia": ["BC"],
      Yukon: ["Yukon Territory"],
    },
  },
  {
    code: "MEX",
    country: "Mexico",
    one: "state",
    many: "states of Mexico",
    aliases: {
      "Mexico City": ["Ciudad de Mexico", "CDMX", "Distrito Federal", "DF"],
      "State of Mexico": ["Mexico State", "Estado de Mexico", "Edomex", "Mexico"],
      Coahuila: ["Coahuila de Zaragoza"],
      "Michoacán": ["Michoacan de Ocampo"],
      Veracruz: ["Veracruz de Ignacio de la Llave"],
    },
  },
  {
    code: "BRA",
    country: "Brazil",
    one: "state",
    many: "states of Brazil",
    aliases: {
      "Federal District": ["Distrito Federal", "Brasilia", "DF"],
    },
  },
  {
    code: "IND",
    country: "India",
    one: "state or union territory",
    many: "states and union territories of India",
    aliases: {
      "Andaman and Nicobar Islands": ["Andaman and Nicobar", "Andaman", "Andamans"],
      "Dadra and Nagar Haveli and Daman and Diu": ["Dadra and Nagar Haveli", "Daman and Diu", "DNHDD"],
      Delhi: ["New Delhi", "NCT of Delhi", "National Capital Territory"],
      Puducherry: ["Pondicherry"],
      Odisha: ["Orissa"],
      Uttarakhand: ["Uttaranchal"],
      "Jammu and Kashmir": ["Jammu & Kashmir", "J&K", "Kashmir"],
      "Tamil Nadu": ["Tamilnadu"],
    },
  },
  {
    code: "CHN",
    country: "China",
    one: "province or region",
    many: "provinces, regions and municipalities of China",
    aliases: {
      "Inner Mongolia": ["Nei Mongol", "Nei Menggu", "Inner Mongol"],
      Tibet: ["Xizang"],
      Guangxi: ["Guangxi Zhuang"],
      Ningxia: ["Ningxia Hui"],
      Xinjiang: ["Xinjiang Uyghur", "Xinjiang Uygur"],
      Macau: ["Macao"],
      Shaanxi: ["Shensi"],
      Shanxi: ["Shansi"],
    },
  },
  {
    code: "AUS",
    country: "Australia",
    one: "state or territory",
    many: "states and territories of Australia",
    aliases: {
      "New South Wales": ["NSW"],
      "Western Australia": ["WA"],
      "South Australia": ["SA"],
      "Northern Territory": ["NT"],
      "Australian Capital Territory": ["ACT", "Canberra"],
      Queensland: ["QLD"],
      Victoria: ["VIC"],
      Tasmania: ["TAS"],
    },
  },
];

/** Slug word and card title for each country's pair of quizzes. */
const NAMING: Record<Region["code"], { slug: string; name: string; find: string; findSlug: string }> = {
  USA: { slug: "us-states", name: "US States", find: "Find the State", findSlug: "find-us-states" },
  CAN: { slug: "provinces-of-canada", name: "Provinces of Canada", find: "Find the Province: Canada", findSlug: "find-provinces-of-canada" },
  MEX: { slug: "states-of-mexico", name: "States of Mexico", find: "Find the State: Mexico", findSlug: "find-states-of-mexico" },
  BRA: { slug: "states-of-brazil", name: "States of Brazil", find: "Find the State: Brazil", findSlug: "find-states-of-brazil" },
  IND: { slug: "states-of-india", name: "States of India", find: "Find the State: India", findSlug: "find-states-of-india" },
  CHN: { slug: "provinces-of-china", name: "Provinces of China", find: "Find the Province: China", findSlug: "find-provinces-of-china" },
  AUS: { slug: "states-of-australia", name: "States of Australia", find: "Find the State: Australia", findSlug: "find-states-of-australia" },
};

export const STATE_QUIZZES: StateQuiz[] = REGIONS.flatMap((region) => {
  const n = NAMING[region.code];
  return [
    {
      slug: n.slug,
      title: n.name,
      blurb: `Name all the ${region.many} on a blank map.`,
      mode: "name" as const,
      region,
    },
    {
      slug: n.findSlug,
      title: n.find,
      blurb: `Click each named ${region.one} of ${region.country} on the map.`,
      mode: "find" as const,
      region,
    },
  ];
});

export { US_STATES };

export function findStateQuiz(slug: string): StateQuiz | undefined {
  return STATE_QUIZZES.find((quiz) => quiz.slug === slug);
}

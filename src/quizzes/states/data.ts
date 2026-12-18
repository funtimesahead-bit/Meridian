import type { SubdivisionCountry } from "@/lib/geo/subdivisions";
import { US_STATES } from "@/quizzes/flags/data";

/* State, province and region quizzes, one per country. Each can be played
   two ways, chosen on the quiz page: type every one onto a blank map
   ("name"), or click each one as it is named ("find"). */

export type Region = {
  /**
   * "USA" uses the US history map's state boundaries; EU1900 and EU1800 the
   * Europe Through Time map (E easy, H hard); WORLD every country; the rest
   * Natural Earth.
   */
  code: "USA" | SubdivisionCountry | "EU1900" | "EU1800E" | "EU1800H" | "WORLD";
  country: string;
  /** What one unit is called, for prompts ("Type a state"). */
  one: string;
  /** What they are called together, for the intro ("states and union territories"). */
  many: string;
  /** Other names people type, by unit name. */
  aliases: Record<string, string[]>;
};

export type StateMode = "name" | "find";

export type StateQuiz = {
  slug: string;
  /** The older address of the click version; it opens the same quiz in that mode. */
  findSlug: string;
  title: string;
  blurb: string;
  region: Region;
};

const EUROPE_1800_ALIASES: Record<string, string[]> = {
  "French Republic": ["France", "French First Republic"],
  "Kingdom of Great Britain": ["Great Britain", "Britain", "England", "United Kingdom", "UK"],
  "Kingdom of Ireland": ["Ireland"],
  "Denmark-Norway": ["Denmark", "Norway", "Denmark Norway"],
  "Russian Empire": ["Russia"],
  Prussia: ["Kingdom of Prussia"],
  "Habsburg Monarchy": ["Austria", "Habsburg Empire", "Austrian Empire", "Habsburgs", "Habsburg"],
  "Ottoman Empire": ["Ottomans", "Turkey", "Ottoman"],
  "Papal States": ["Papacy", "Papal", "Pope"],
  "Kingdoms of Naples and Sicily": ["Naples", "Sicily", "Two Sicilies", "Kingdom of Naples", "Naples and Sicily"],
  "Kingdom of Sardinia": ["Sardinia", "Piedmont", "Savoy", "Piedmont-Sardinia"],
  Tuscany: ["Grand Duchy of Tuscany"],
  "Batavian Republic": ["Netherlands", "Holland", "Dutch Republic", "Batavia"],
  "Helvetic Republic": ["Switzerland", "Helvetia"],
  "Cisalpine Republic": ["Cisalpine", "Milan", "Lombardy"],
  "Electorate of Hanover": ["Hanover", "Hannover"],
  Württemberg: ["Wurttemberg", "Wuerttemberg"],
  "Mecklenburg-Schwerin": ["Schwerin"],
  "Mecklenburg-Strelitz": ["Strelitz"],
  "Swabian imperial states": ["Swabian states", "Swabia"],
  "Thuringian states": ["Thuringia"],
  "Lippe-Detmold": ["Lippe"],
  Lübeck: ["Lubeck"],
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
  {
    code: "DEU",
    country: "Germany",
    one: "state",
    many: "states of Germany",
    aliases: {
      Bavaria: ["Bayern"],
      Hesse: ["Hessen"],
      "Lower Saxony": ["Niedersachsen"],
      "North Rhine-Westphalia": ["Nordrhein-Westfalen", "NRW"],
      "Rhineland-Palatinate": ["Rheinland-Pfalz"],
      Saxony: ["Sachsen"],
      "Saxony-Anhalt": ["Sachsen-Anhalt"],
      Thuringia: ["Thüringen", "Thuringen"],
      "Mecklenburg-Vorpommern": ["Mecklenburg-Western Pomerania", "Mecklenburg"],
      "Baden-Württemberg": ["Baden-Wurttemberg", "Baden Wuerttemberg"],
    },
  },
  {
    code: "FRA",
    country: "France",
    one: "region",
    many: "regions of France",
    aliases: {
      "Provence-Alpes-Côte d'Azur": ["PACA", "Provence", "Provence-Alpes-Cote d'Azur"],
      Occitania: ["Occitanie"],
      "Bourgogne-Franche-Comté": ["Burgundy-Franche-Comté", "Burgundy-Franche-Comte"],
      Brittany: ["Bretagne"],
      Normandy: ["Normandie"],
      Corsica: ["Corse"],
      "Centre-Val de Loire": ["Centre"],
      "Île-de-France": ["Ile de France", "Paris region"],
      "Auvergne-Rhône-Alpes": ["Auvergne-Rhone-Alpes"],
      "French Guiana": ["Guyane", "Guyane francaise", "Guiana"],
      "Réunion": ["Reunion", "La Reunion"],
    },
  },
  {
    code: "ITA",
    country: "Italy",
    one: "region",
    many: "regions of Italy",
    aliases: {
      "Aosta Valley": ["Valle d'Aosta", "Aosta"],
      Piedmont: ["Piemonte"],
      Lombardy: ["Lombardia"],
      "Trentino-South Tyrol": ["Trentino-Alto Adige", "Trentino", "South Tyrol"],
      Tuscany: ["Toscana"],
      Sardinia: ["Sardegna"],
      Sicily: ["Sicilia"],
      Apulia: ["Puglia"],
      Marche: ["Marches"],
      "Friuli-Venezia Giulia": ["Friuli"],
    },
  },
  {
    code: "ESP",
    country: "Spain",
    one: "region",
    many: "autonomous communities and cities of Spain",
    aliases: {
      Navarre: ["Navarra"],
      "Basque Country": ["Pais Vasco", "Euskadi"],
      Aragon: ["Aragón"],
      Catalonia: ["Cataluña", "Catalunya", "Cataluna"],
      Andalusia: ["Andalucía", "Andalucia"],
      "Castile and León": ["Castilla y León", "Castilla y Leon", "Castile and Leon"],
      "Valencian Community": ["Valencia", "Comunidad Valenciana", "Valencian Country"],
      "Canary Islands": ["Canarias", "Canaries"],
      "Balearic Islands": ["Baleares", "Islas Baleares", "Balearics"],
      "Castile-La Mancha": ["Castilla-La Mancha", "La Mancha"],
      Madrid: ["Community of Madrid", "Comunidad de Madrid"],
      Murcia: ["Region of Murcia"],
    },
  },
  {
    code: "EU1900",
    country: "Europe in 1900",
    one: "state",
    many: "states of Europe in 1900",
    aliases: {
      "German Empire": ["Germany", "Deutsches Reich"],
      "Austria-Hungary": ["Austria", "Hungary", "Austro-Hungarian Empire", "Austria Hungary"],
      "Russian Empire": ["Russia"],
      "United Kingdom": ["UK", "Britain", "Great Britain", "England"],
      "Ottoman Empire": ["Ottomans", "Turkey", "Ottoman"],
      "Principality of Bulgaria": ["Bulgaria"],
      "Bosnia and Herzegovina": ["Bosnia"],
      "Sweden-Norway": ["Sweden", "Norway", "Sweden Norway"],
      Netherlands: ["Holland"],
      Italy: ["Kingdom of Italy"],
      Greece: ["Kingdom of Greece"],
    },
  },
  {
    code: "EU1800E",
    country: "Europe in 1800",
    one: "state",
    many: "main states of Europe in 1800",
    aliases: EUROPE_1800_ALIASES,
  },
  {
    code: "EU1800H",
    country: "Europe in 1800",
    one: "state",
    many: "states of Europe in 1800",
    aliases: EUROPE_1800_ALIASES,
  },
  {
    code: "WORLD",
    country: "the world",
    one: "country",
    many: "countries of the world",
    // Filled in from the country list when the quiz loads.
    aliases: {},
  },
];

/** Address, title and older click-version address for each country's quiz. */
const NAMING: Record<Region["code"], { slug: string; title: string; findSlug: string }> = {
  USA: { slug: "us-states", title: "US States", findSlug: "find-us-states" },
  CAN: { slug: "provinces-of-canada", title: "Provinces of Canada", findSlug: "find-provinces-of-canada" },
  MEX: { slug: "states-of-mexico", title: "States of Mexico", findSlug: "find-states-of-mexico" },
  BRA: { slug: "states-of-brazil", title: "States of Brazil", findSlug: "find-states-of-brazil" },
  IND: { slug: "states-of-india", title: "States of India", findSlug: "find-states-of-india" },
  CHN: { slug: "provinces-of-china", title: "Provinces of China", findSlug: "find-provinces-of-china" },
  AUS: { slug: "states-of-australia", title: "States of Australia", findSlug: "find-states-of-australia" },
  DEU: { slug: "states-of-germany", title: "States of Germany", findSlug: "find-states-of-germany" },
  FRA: { slug: "regions-of-france", title: "Regions of France", findSlug: "find-regions-of-france" },
  ITA: { slug: "regions-of-italy", title: "Regions of Italy", findSlug: "find-regions-of-italy" },
  ESP: { slug: "regions-of-spain", title: "Regions of Spain", findSlug: "find-regions-of-spain" },
  EU1900: { slug: "europe-1900", title: "Europe in 1900", findSlug: "find-europe-1900" },
  EU1800E: { slug: "europe-1800", title: "Europe in 1800 (Easy)", findSlug: "find-europe-1800" },
  EU1800H: { slug: "europe-1800-hard", title: "Europe in 1800 (Hard)", findSlug: "find-europe-1800-hard" },
  WORLD: { slug: "countries-of-the-world", title: "Countries of the World", findSlug: "find-countries-of-the-world" },
};

export const STATE_QUIZZES: StateQuiz[] = REGIONS.map((region) => ({
  ...NAMING[region.code],
  blurb: `Name or find all the ${region.many} on a blank map.`,
  region,
}));

export { US_STATES };

/** A quiz by either of its addresses, with the mode that address opens in. */
export function findStateQuiz(slug: string): (StateQuiz & { mode: StateMode }) | undefined {
  const quiz = STATE_QUIZZES.find((q) => q.slug === slug || q.findSlug === slug);
  return quiz && { ...quiz, mode: quiz.findSlug === slug ? "find" : "name" };
}

/* Meridian's version history, shown at the bottom of the home page.
   Newest first. Versions are BIG.SMALL.FIX: a big update bumps the first
   number, a small update the second, and bug fixes the last two digits. */

export type Update = {
  version: string;
  /** ISO date of the release. */
  date: string;
  title: string;
  notes: string[];
};

export const UPDATES: Update[] = [
  {
    version: "4.0.00",
    date: "2026-12-17",
    title: "Ten new quizzes, games and maps",
    notes: [
      "New map quizzes of Europe in 1900 and Europe in 1800, with Easy (the main states) and Hard (every state on the map, small German and Italian ones included). Type them or pin them.",
      "New quiz, Countries of the World: all 197 on one map, typed or pinned.",
      "New quiz, Whose Capital?: a capital is shown; type its country. Play the world or one continent.",
      "New quiz, Name the Outline: a country's outline on its own; type which it is.",
      "New game, Odd One Out: four countries, three share something. Spot the one that doesn't.",
      "New game, Continent Dash: hit the continent of each country that flashes up, against the clock.",
      "New game, Line Up: put five cities in order of population.",
      "New in Learn, True Size: compare any two countries at their real relative size, side by side or overlaid.",
      "New in Learn, Map Projections: the same world six ways, and what each flat map stretches or squashes.",
    ],
  },
  {
    version: "3.4.00",
    date: "2026-12-13",
    title: "France's overseas regions",
    notes: [
      "Regions of France now includes the five overseas regions: French Guiana, Guadeloupe, Martinique, Réunion and Mayotte, for 18 in all.",
      "They appear in boxes beside the mainland, as on a printed map, so the map stays zoomed in on France.",
    ],
  },
  {
    version: "3.3.00",
    date: "2026-12-13",
    title: "Germany, France, Italy and Spain",
    notes: [
      "New quizzes for the 16 states of Germany, the 13 regions of mainland France, the 20 regions of Italy, and Spain's 17 autonomous communities plus Ceuta and Melilla.",
      "Each country now has one quiz card. Choose to type them or pin them on the quiz's start screen, and switch after a game.",
      "English and local names both count, such as Bavaria or Bayern, Catalonia or Cataluña.",
      "Old links to the click versions still work and open straight into pinning; your best scores are kept.",
    ],
  },
  {
    version: "3.2.00",
    date: "2026-12-13",
    title: "States and provinces of six more countries",
    notes: [
      "New quizzes for the states and provinces of India, Brazil, Mexico, Canada, Australia and China.",
      "Each country has two: type every one onto a blank map, or click each one as it's named (three tries each, scored on accuracy).",
      "India includes its union territories; China its autonomous regions, municipalities, Hong Kong and Macau.",
      "Very small ones, like Delhi, Macau and Mexico City, are ringed so you can find and click them.",
      "The US States section on the Quizzes page is now States and Provinces, with all seven countries together.",
    ],
  },
  {
    version: "3.1.01",
    date: "2026-12-05",
    title: "Housekeeping",
    notes: [
      "Behind-the-scenes cleanup: leftover styles removed and the project tidied. Nothing changes in play.",
    ],
  },
  {
    version: "3.1.00",
    date: "2026-12-01",
    title: "Tidier site, harder Border Run and Neighbours",
    notes: [
      "Border Run and Neighbours no longer show a world map. The countries in play float on their own, and each country you name appears in its real place, green if it's right and red if not.",
      "Biggest Countries quizzes no longer have a map option, since marked countries gave the list away. Their typing hint now says countries, not cities.",
      "The back links on games, quizzes and Learn pages (and your browser's Back button) now return you to where you were on the list, not the top.",
      "Quiz cards drop their descriptions; game and daily descriptions are rewritten to say plainly how each one works.",
      "The Quizzes page has a bar of links to each section, and clearer section headings.",
      "Home shows the four dailies in one row and the Learn pages as a grid.",
    ],
  },
  {
    version: "3.0.00",
    date: "2026-11-21",
    title: "Eight new ways to play and learn",
    notes: [
      "New daily, Dossier: a mystery country revealed clue by clue, from its continent and borders down to its capital and flag. The fewer clues you need, the more it scores.",
      "New game, Higher or Lower: is the next city bigger or smaller? See how long a streak you can build.",
      "New game, How Far?: guess the distance between two cities on a slider. Within 5% is full marks.",
      "New game, Pairs: a memory game matching flags to countries, or countries to capitals.",
      "New quizzes, Name the Flag: one flag at a time, type whose it is. One for every continent and the US states.",
      "New quizzes, Biggest Countries: name the 20 largest countries by area and the 20 most populous.",
      "New in Learn, Atlas: click any country for its flag, capital, continent, neighbours and biggest cities, and hop across its borders.",
      "New in Learn, Flashcards: flip-card decks for every capital and flag, by continent and for the US states.",
    ],
  },
  {
    version: "2.2.01",
    date: "2026-11-21",
    title: "US section links",
    notes: [
      "The US States section on the Quizzes page now also links the state capitals and state flags quizzes, so everything about the 50 states is in one place.",
    ],
  },
  {
    version: "2.2.00",
    date: "2026-11-21",
    title: "US state quizzes",
    notes: [
      "New US States quiz: type all 50 states onto a blank map, filling in as you go.",
      "New Find the State quiz: a state is named and you click it, with three tries each, scored on accuracy.",
      "Fixed: the ring games could say a city was in an earlier ring when it wasn't. When two cities share a name (Lagos in Nigeria and in Portugal), the game now assumes you mean the bigger one, not the nearer one.",
    ],
  },
  {
    version: "2.1.00",
    date: "2026-11-21",
    title: "Expedition, rebuilt",
    notes: [
      "Expedition is now one long climb: every answer walks your climber up a mountain towards the 8,848 m summit, with the camera following, flags planted at each stop and the sky turning from sunset to starlight as you go higher.",
      "Pass the tree line, the clouds, the snow line, high camp and the death zone; a perfect day reaches the summit.",
      "Fairer rarity: an answer is now rated against the other answers, by how many people named something more popular. The favourite (Mount Fuji for volcanoes) is always Common, however many answers a question has.",
      "46 new broad questions in the spirit of the game, like a famous bridge, something you'd find in a desert, a way to travel, a food named after a place, or any capital city.",
      "Narrow questions such as cities of a million in one country, neighbours of a country and first letters are gone from Expedition. They stay in Quick Fire.",
      "Coming back to a finished day replays your climb from base camp, and your shared result now shows how high you got.",
    ],
  },
  {
    version: "2.0.00",
    date: "2026-11-20",
    title: "Five new ways to play",
    notes: [
      "New daily, Unfurl: today's flag is hidden under tiles, and every wrong guess lifts four more. Six guesses, with a continent hint after three.",
      "New game, Neighbours: a country lights up on a map with all the borders drawn but no names. Name every country it touches by land.",
      "New game, Due North: pick which of two cities is further north, further south, or closer to the Equator. The map then shows both lines of latitude.",
      "New quizzes, Find the Country: a country is named and you click it on the map. One for every continent, three tries each, scored on accuracy.",
      "New in Learn, Day and Night: see where it is day and night for any date and time, play through a day or a whole year, and click anywhere for its daylight hours.",
      "Find on the map links added to each continent on the home page.",
    ],
  },
  {
    version: "1.2.00",
    date: "2026-11-20",
    title: "Europe Through Time",
    notes: [
      "New in Learn: an interactive map of Europe's borders from 1492 to today.",
      "Key-year maps from 1492 to 1880, then a map for every year from 1886, including both world wars, occupations and the breakup of the Soviet Union and Yugoslavia.",
      "Each key year has a short explainer, and more than 100 dated events say what changed and why.",
      "Hover or tap any country to see what it was and who ruled it. Zoom and pan to see small states, and use the arrow keys or Play to move through time.",
      "Links can open on a year, for example /learn/europe-history?year=1815.",
    ],
  },
  {
    version: "1.1.00",
    date: "2026-11-19",
    title: "Capitals quizzes",
    notes: [
      "New Capitals section with eight quizzes: the whole world, every continent, and the 50 US state capitals.",
      "Type capitals in any order and each one fills in next to its country, with an optional map where every capital is marked.",
      "Countries with more than one capital, such as South Africa and Bolivia, accept any of them. Older spellings like Kiev count too.",
      "The US capitals map shows state borders, Alaska and Hawaii included.",
      "Capitals links added to each continent on the home page.",
    ],
  },
  {
    version: "1.0.00",
    date: "2026-11-19",
    title: "Expedition launches, plus flag quizzes",
    notes: [
      "Expedition is open: a new daily with eight stops, where rarer right answers score more. Today is Expedition #1.",
      "Each answer now climbs an altitude gauge from Common to Legendary, with points counting up and a badge stamped where it lands.",
      "The results screen replays your route stop by stop as your total ticks up.",
      "Sound effects for Expedition, with a mute button that remembers your choice.",
      "Rarity estimates retuned using the first Quick Fire answers. Thanks to everyone who played.",
      "New flag quizzes for every continent and the 50 US states: click the named flag, three tries each, scored on accuracy.",
      "This update tracker.",
    ],
  },
];

export const VERSION = UPDATES[0].version;

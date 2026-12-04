// Everything that a person decided, in one place. The scripts find the games, their Steam
// pages and their scores on their own; these are the cases that they get wrong. The keys
// are RAWG's slugs, and each entry was checked by hand.

// --- one entry per game (one-per-game.mjs) ----------------------------------

// Entries that RAWG doesn't link to the games they belong to
export const LEAVE_OUT = new Set([
  "half-life-2-update", // a fan-made update of the game from 2004, listed with that game's critic score
  "the-nioh-collection", // "Nioh" and "Nioh 2"
  "bioshock-the-collection", // "BioShock Remastered" and "BioShock 2 Remastered"
  "dont-starve-mega-pack", // a bundle
  "pillars-of-eternity-ii-deadfire-the-forgotten-sanc", // an add-on
]);

// Linked to another game, but a game of its own
export const OWN_GAME = new Set([
  "marvels-spider-man-miles-morales", // linked to "Marvel's Spider-Man"
]);

// The entry that stays, even if another one is better known
export const MAIN_ENTRY = new Set([
  "persona-5-royal", // the version that is sold today, so "Persona 5" goes
]);

// --- Steam pages (enrich-steam.mjs) -----------------------------------------

// `null` means: not on Steam, whatever the search says.
export const PAGES = {
  // another name on Steam
  "marvels-spider-man": 1817070, // "… Remastered", and the search prefers Miles Morales
  "dead-space-5": 1693980, // the game from 2008 has the same name
  "final-fantasy-vii-remake": 1462040, // RAWG calls the remake "Final Fantasy VII", like the game from 1997
  "uncharted-4-a-thiefs-end": 1659420, // sold in a collection
  "dragon-quest-xi": 1295510, // "… XI S"
  "tetris-effect": 1003590, // "… Connected"
  moss: 846470, // "Moss VR"
  "tales-from-the-borderlands": 330830,
  "nier-replicant-v122474487139": 1113560, // "ver." instead of "v"
  "metal-gear-solid-delta-snake-eater": 2417610, // "Δ"
  "the-bookwalker": 1432100,
  "dying-light-2": 534380,
  "dying-light-the-following-enhanced-edition": 239140, // Steam has one page for all of Dying Light
  "resident-evil-9-requiem": 3764200, // without the 9
  "resident-evil-hd-remaster": 304240,
  "kingdom-hearts-iii": 2552450,
  "microsoft-flight-simulator": 1250410,
  "needy-girl-overdose": 1451940, // "NEEDY STREAMER OVERLOAD"
  "n-nplusplus": 230270,
  "dirt-rally": 310560,
  "hitman-3": 1659040, // "HITMAN World of Assassination"
  "postal-4-no-regerts": 707030, // RAWG corrects the spelling to "Regrets"
  "pinball-fx3": 442120, // "Pinball FX Classic"
  "mega-man-legacy-collection-2": 363440, // RAWG adds the Japanese name
  "chicken-police": 1084640,
  "overwatch-2": 2357570, // the page is called "Overwatch" today …
  overwatch: null, // … but the game from 2016 was never on Steam

  // no longer sold, so the search skips them, but their reviews are still there
  hitman: 236870,
  "hitman-2": 863550,
  "yakuza-0": 638970,
  "forza-horizon-4": 1293830,
  "rocket-league": 252950,
  "the-outer-worlds": 578650,
  "borderlands-game-of-the-year-enhanced": 729040,
  "project-cars": 234630,
  "project-cars-2": 378860,
  "f1-2016": 391040,
  "f1-2017": 515220,
  "f1-2018": 737800,
  "f1-2020": 1080110,
  "football-manager-2019": 872790,
  "football-manager-2020": 1100600,
  "football-manager-2021": 1263850,
  "pro-evolution-soccer-2018": 592580,
  "fifa-23-2": 1811260,
  "nba-2k16": 370240,
  "nba-2k17": 385760,
  "wwe-2k22": 1255630,
  "knockout-city": 1301210,
  "babylons-fall": 889750,
  "orcs-must-die-unchained": 427270,
  "the-elder-scrolls-legends": 364470,
  duelyst: 291410,
  wildstar: 376570,
};

// --- short texts (enrich-steam.mjs) -----------------------------------------

// Games without a Steam page, where RAWG has no text or an old one ("is an upcoming game")
export const TEXTS = {
  "13-sentinels-aegis-rim":
    "Thirteen teenagers in Japan are pulled into a war with giant machines. You follow their stories in almost any order, with tactical battles in between.",
  "astro-bot":
    "A 3D platformer by Team Asobi, made for the controller of the PlayStation 5. Astro's ship is broken and the crew is lost in space, so you jump from planet to planet to find the bots.",
  "efootball-pes-2020": "Konami's football game for the season 2019/20.",
  "final-fantasy-xiv-heavensward":
    "The first expansion of the online game Final Fantasy XIV, about the city of Ishgard and its long war with the dragons.",
  "final-fantasy-xiv-stormblood":
    "The second expansion of the online game Final Fantasy XIV. Two countries, Ala Mhigo and Doma, fight to be free of the Garlean Empire.",
  "grand-theft-aito-vi":
    "The first new Grand Theft Auto since 2013. Jason and Lucia are a couple on the wrong side of the law, in Vice City and the rest of Leonida.",
  "honkai-star-rail":
    "A free role-playing game with turn-based battles, from the makers of Genshin Impact. You travel from world to world on the Astral Express.",
  "shovel-knight-plague-of-shadows":
    "The story of Shovel Knight from the other side. You play Plague Knight, an alchemist who throws bombs.",
  "starraft-ii-legacy-of-the-void": // RAWG's spelling
    "The last part of the StarCraft II trilogy. Its campaign belongs to the Protoss and their leader Artanis.",
  "world-of-warcraft-legion":
    "The sixth expansion of World of Warcraft. It brings the Demon Hunter, the Broken Isles and a war against the Burning Legion.",
};

// --- critic scores (enrich-steam.mjs) ---------------------------------------

// Games that are not on Steam, where RAWG has no critic score either. There the critics
// count most, so a missing score does the most harm: Grand Theft Auto VI would be a C.
// Read on metacritic.com (PlayStation 5) on 4 December 2026.
export const CRITICS = {
  "grand-theft-aito-vi": 99, // RAWG's spelling
  "astro-bot": 94,
  "alan-wake-2": 89,
  "ghost-of-yotei": 86,
};

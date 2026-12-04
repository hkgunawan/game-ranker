// Are two titles the same game? Pure functions, so they can be tested without RAWG and Steam.
//
// The names have to be the same, apart from the words of a re-release ("Definitive Edition",
// "Remastered"). Sharing most of the words is not enough: under that rule "Control" got the
// reviews of "CONTROL Resonant", "Dreams" those of "Shape of Dreams", and every add-on those
// of its main game. No Steam data is better than wrong Steam data.

// "Baldur's Gate III" and "Baldur's Gate 3" are the same name
const ROMAN = { ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10" };
const SMALL_WORDS = new Set(["the", "a", "of", "and"]);

const words = (title) =>
  title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // accents: ABZÛ → ABZU
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ") // "DOOM (2016)"
    .replace(/&/g, " and ")
    .replace(/['’‘`´™®©]/g, "")
    .replace(/[^\p{L}\p{N}+]+/gu, " ") // the plus stays: "N++"
    .split(" ")
    .filter((word) => word && !SMALL_WORDS.has(word))
    .map((word) => ROMAN[word] ?? word);

// Equal for the same name: "HELLDIVERS 2" and "Helldivers II", "Centralfiction" and "Central Fiction"
export const titleKey = (title) => words(title).join("");

// What may stand behind a title without making it another game. Only one free word before
// "edition": "Sunset Edition" is an edition, but "Hitman GO: Definitive Edition" is not an
// edition of "Hitman".
const EDITION = /^(game year|digital \p{L}+|\p{L}+) (edition|cut)$|^(definitive|complete|enhanced|ultimate|deluxe|goty)$/u;
const REMASTER = /^((hd|remake) )?(remaster|remastered|remake|intergrade|hd)$/;

export const SAME_NAME = 4;
export const SAME_WORDS = 3; // "Senua's Saga: Hellblade II" and "Hellblade II: Senua's Saga"
export const OTHER_EDITION = 2;
export const REMASTERED = 1;
export const OTHER_GAME = 0;

export function compareTitles(a, b) {
  const [x, y] = [words(a), words(b)].sort((p, q) => p.length - q.length);
  if (!x.length) return OTHER_GAME;
  if (x.join("") === y.join("")) return SAME_NAME;
  if ([...x].sort().join(" ") === [...y].sort().join(" ")) return SAME_WORDS;
  if (!x.every((word, i) => word === y[i])) return OTHER_GAME;
  const rest = y.slice(x.length).join(" ");
  if (EDITION.test(rest)) return OTHER_EDITION;
  return REMASTER.test(rest) ? REMASTERED : OTHER_GAME;
}

// The best page among Steam's search results, or null when none of them is this game.
export function pickPage(title, results) {
  let best = null;
  for (const { appid, name } of results) {
    const score = compareTitles(title, name);
    if (score > (best?.score ?? OTHER_GAME)) best = { appid: Number(appid), name, score };
  }
  return best;
}

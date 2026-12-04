// One entry per game. RAWG lists add-ons, editions and remasters as games of their own, so
// The Witcher 3 was in the list four times. It also knows which game such an entry belongs
// to ("parents"), and that is nearly always right. Pure, so it can be tested without RAWG.

import { LEAVE_OUT, MAIN_ENTRY, OWN_GAME } from "./by-hand.mjs";
import { titleKey } from "./titles.mjs";

const PLATFORMS = ["PC", "PlayStation"];

// Returns the games that stay (without `parents`), and what went where.
export function onePerGame(games) {
  const bySlug = new Map(games.filter((g) => !LEAVE_OUT.has(g.rawgSlug)).map((g) => [g.rawgSlug, { ...g }]));
  const howKnown = (slug) => (MAIN_ENTRY.has(slug) ? Infinity : (bySlug.get(slug).rawgRatingsCount ?? 0));

  // Of two linked entries the better known one is the main entry. The direction of a link
  // doesn't matter: RAWG calls the add-on "Separate Ways" the parent of Resident Evil 4.
  const partOf = new Map(); // slug → a better known entry of the same game
  const mainOf = (slug) => (partOf.has(slug) ? mainOf(partOf.get(slug)) : slug);
  const join = (a, b) => {
    const [x, y] = [mainOf(a), mainOf(b)];
    if (x === y) return;
    const [main, part] = howKnown(x) >= howKnown(y) ? [x, y] : [y, x];
    partOf.set(part, main);
  };

  // the same game listed twice: "HELLDIVERS 2" and "Helldivers II"
  const byTitle = new Map();
  for (const g of bySlug.values()) {
    const key = `${titleKey(g.title)} ${g.year}`;
    if (byTitle.has(key)) join(g.rawgSlug, byTitle.get(key));
    else byTitle.set(key, g.rawgSlug);
  }

  const collections = new Map(); // slug → the games in it
  for (const g of bySlug.values()) {
    if (OWN_GAME.has(g.rawgSlug)) continue;
    const linked = (g.parents ?? []).filter((slug) => slug !== g.rawgSlug && bySlug.has(slug));
    // a collection goes, but its games stay apart: Uncharted 4 and The Lost Legacy
    if (linked.length > 1) collections.set(g.rawgSlug, linked);
    else if (linked.length === 1) join(g.rawgSlug, linked[0]);
  }

  // A game is on every platform that one of its entries is on: The Last of Us Part II came
  // to PC as "Remastered", Uncharted 4 as a part of a collection.
  const platforms = new Map([...bySlug].map(([slug, g]) => [slug, new Set(g.platforms)]));
  const removed = [];
  for (const [slug, g] of bySlug) {
    const mains = collections.get(slug) ?? (partOf.has(slug) ? [slug] : []);
    for (const main of new Set(mains.map(mainOf))) {
      for (const p of g.platforms) platforms.get(main).add(p);
      removed.push({ title: g.title, into: bySlug.get(main).title });
    }
  }

  const kept = [...bySlug.values()].filter((g) => !partOf.has(g.rawgSlug) && !collections.has(g.rawgSlug));
  for (const g of kept) {
    g.platforms = PLATFORMS.filter((p) => platforms.get(g.rawgSlug).has(p));
    delete g.parents;
  }
  return { games: kept, removed };
}

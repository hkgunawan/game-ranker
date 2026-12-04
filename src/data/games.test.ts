import { describe, expect, it } from "vitest";
import games from "./games.json";
import { rank, type Game } from "../lib/rank";

// Guards the generated dataset itself. The refresh workflow runs this before it
// commits, so a pipeline that "succeeds" while producing hollow data (Steam
// coverage once fell from ~700 games to 0 with every run green) cannot ship.
describe("games.json", () => {
  it("is a healthy-sized list", () => {
    expect(Array.isArray(games)).toBe(true);
    expect(games.length).toBeGreaterThanOrEqual(500);
  });

  it("gives every game a title, year and platform", () => {
    for (const g of games) {
      expect(g.title, JSON.stringify(g).slice(0, 80)).toBeTruthy();
      expect(g.year).toBeGreaterThanOrEqual(2015);
      expect(g.platforms.length).toBeGreaterThan(0);
    }
  });

  it("has Steam player sentiment for most games", () => {
    const withSteam = games.filter((g) => g.steamPositive != null && g.steamReviews);
    expect(withSteam.length / games.length).toBeGreaterThanOrEqual(0.6);
  });

  it("has a critic score for most games", () => {
    const withCritics = games.filter((g) => g.metacritic != null);
    expect(withCritics.length / games.length).toBeGreaterThanOrEqual(0.75);
  });

  it("lists every game once", () => {
    const slugs = games.map((g) => g.rawgSlug);
    const pages = games.map((g) => g.steamAppId).filter((id) => id != null);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(pages).size).toBe(pages.length); // two games with one Steam page are the same game
  });

  // A missing critic score was once an advantage, and 22 of the first 25 games had none.
  it("starts with games that the critics know, too", () => {
    const top = rank(games as Game[]).slice(0, 25);
    expect(top.filter((g) => g.critics == null).length).toBeLessThanOrEqual(3);
  });

  // In December 2026 there were 103 games with a heading, an offer, code or nothing as their text.
  it("says in clean words what a game is about", () => {
    const code = games.filter((g) => /<[a-z/]|##|https?:|&#?\w+;|\*|\s\s|[\r\n]/i.test(g.note));
    expect(code.map((g) => `${g.title}: ${g.note}`)).toEqual([]);
    const without = games.filter((g) => !g.note);
    expect(without.length, without.map((g) => g.title).join(", ")).toBeLessThanOrEqual(games.length * 0.02);
    expect(rank(games as Game[]).slice(0, 25).filter((g) => !g.note)).toEqual([]);
  });

  it("keeps Steam percentages in range", () => {
    for (const g of games) {
      if (g.steamPositive == null) continue;
      expect(g.steamPositive).toBeGreaterThanOrEqual(0);
      expect(g.steamPositive).toBeLessThanOrEqual(100);
    }
  });
});

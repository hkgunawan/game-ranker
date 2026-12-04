import { describe, expect, it } from "vitest";
import { onePerGame } from "../../scripts/lib/one-per-game.mjs";

// `votes` is RAWG's number of ratings, which says how well known an entry is
const entry = (rawgSlug: string, votes: number, parents: string[] = [], over = {}) => ({
  title: rawgSlug,
  year: 2020,
  platforms: ["PC", "PlayStation"],
  rawgRatingsCount: votes,
  rawgSlug,
  parents,
  ...over,
});
const left = (games: ReturnType<typeof entry>[]) => onePerGame(games).games.map((g) => g.rawgSlug);

describe("onePerGame", () => {
  it("puts add-ons and editions into their main game", () => {
    const games = [
      entry("witcher-3-complete-edition", 803, ["witcher-3"]),
      entry("witcher-3", 7301),
      entry("blood-and-wine", 628, ["witcher-3"]),
      entry("hades", 2133),
    ];
    expect(left(games)).toEqual(["witcher-3", "hades"]);
    expect(onePerGame(games).removed).toContainEqual({ title: "blood-and-wine", into: "witcher-3" });
  });

  it("follows a link over another entry", () => {
    const games = [
      entry("frozen-wilds", 498, ["horizon-remastered"]),
      entry("horizon-remastered", 51, ["horizon"]),
      entry("horizon", 3791),
    ];
    expect(left(games)).toEqual(["horizon"]);
  });

  it("keeps the better known entry when RAWG's link goes the wrong way", () => {
    expect(left([entry("resident-evil-4", 657, ["separate-ways"]), entry("separate-ways", 117)])).toEqual([
      "resident-evil-4",
    ]);
  });

  it("finds the same game under two spellings, but only in the same year", () => {
    const games = [
      entry("helldivers-ii", 112, [], { title: "Helldivers II", year: 2024 }),
      entry("helldivers-2", 132, [], { title: "HELLDIVERS 2", year: 2024 }),
      entry("until-dawn", 1500, [], { title: "Until Dawn", year: 2015 }),
      entry("until-dawn-remake", 40, [], { title: "Until Dawn (Remake)", year: 2024 }),
    ];
    expect(left(games)).toEqual(["helldivers-2", "until-dawn", "until-dawn-remake"]);
  });

  it("takes a collection out, but not the games in it", () => {
    const games = [
      entry("uncharted-4", 3783, [], { platforms: ["PlayStation"] }),
      entry("the-lost-legacy", 1282, [], { platforms: ["PlayStation"] }),
      entry("legacy-of-thieves", 528, ["the-lost-legacy", "uncharted-4"]),
    ];
    const { games: kept } = onePerGame(games);
    expect(kept.map((g) => g.rawgSlug)).toEqual(["uncharted-4", "the-lost-legacy"]);
    // the collection is how both came to PC
    for (const g of kept) expect(g.platforms).toEqual(["PC", "PlayStation"]);
  });

  it("keeps an edition whose main game is not in the list", () => {
    expect(left([entry("divinity-enhanced-edition", 1030, ["divinity-original-sin"])])).toEqual([
      "divinity-enhanced-edition",
    ]);
  });

  it("knows the cases that RAWG's links don't get right", () => {
    const games = [
      entry("marvels-spider-man", 3757),
      entry("marvels-spider-man-miles-morales", 970, ["marvels-spider-man"]),
      entry("persona-5", 1453),
      entry("persona-5-royal", 545, ["persona-5"]),
      entry("half-life-2-update", 127),
    ];
    expect(left(games)).toEqual(["marvels-spider-man", "marvels-spider-man-miles-morales", "persona-5-royal"]);
  });

  it("leaves RAWG's links out of the data", () => {
    expect(onePerGame([entry("hades", 2133, ["something-else"])]).games[0]).not.toHaveProperty("parents");
  });
});

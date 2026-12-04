import { describe, expect, it } from "vitest";
import {
  compareTitles,
  pickPage,
  SAME_NAME,
  SAME_WORDS,
  OTHER_EDITION,
  REMASTERED,
  OTHER_GAME,
} from "../../scripts/lib/titles.mjs";

// RAWG title, Steam name. All of them are real pairs from the data.
const pairs: [string, number, [string, string][]][] = [
  [
    "the same name",
    SAME_NAME,
    [
      ["Baldur's Gate III", "Baldur's Gate 3"],
      ["DOOM (2016)", "DOOM"],
      ["ABZU", "ABZÛ"],
      ["Blade and Sorcery", "Blade & Sorcery"],
      ["BlazBlue: Central Fiction", "BlazBlue Centralfiction"],
      ["Guilty Gear -Strive", "GUILTY GEAR -STRIVE-"],
      ["N++ (NPLUSPLUS)", "N++"],
    ],
  ],
  ["the same words in another order", SAME_WORDS, [["Senua's Saga: Hellblade II", "Hellblade II: Senua’s Saga"]]],
  [
    "another edition",
    OTHER_EDITION,
    [
      ["Divinity: Original Sin 2 - Definitive Edition", "Divinity: Original Sin 2"],
      ["Nioh 2", "Nioh 2 – The Complete Edition"],
      ["Death Stranding", "DEATH STRANDING DIRECTOR'S CUT"],
      ["Sea of Stars", "Sea of Stars: Sunset Edition"],
      ["Mortal Kombat 11 Ultimate", "Mortal Kombat 11"],
      ["Control", "Control Ultimate Edition"],
    ],
  ],
  [
    "a remaster",
    REMASTERED,
    [
      ["The Last of Us Part II", "The Last of Us™ Part II Remastered"],
      ["Horizon Zero Dawn", "Horizon Zero Dawn™ Remastered"],
    ],
  ],
  [
    "another game",
    OTHER_GAME,
    [
      // a word more on either side
      ["Control", "CONTROL Resonant"],
      ["Dreams", "Shape of Dreams"],
      ["Devotion", "Dark Devotion"],
      ["Hitman", "Hitman: Absolution"],
      ["Ratchet & Clank", "Ratchet & Clank: Rift Apart"],
      ["Orcs Must Die! Unchained", "Orcs Must Die!"],
      ["Microsoft Flight Simulator 2020", "Microsoft Flight Simulator 2024"],
      // an add-on and its main game
      ["Cuphead: The Delicious Last Course", "Cuphead"],
      ["Elden Ring: Shadow of the Erdtree", "ELDEN RING"],
      // an edition, but of another game
      ["Nioh", "Nioh 2 – The Complete Edition"],
      ["Hitman", "Hitman GO: Definitive Edition"],
      ["Dreams", "Dreams of Desire: Definitive Edition"],
      ["Marvel's Spider-Man", "Marvel's Spider-Man 2"],
    ],
  ],
];

describe("compareTitles", () => {
  for (const [what, expected, list] of pairs) {
    it.each(list)(`${what}: %s / %s`, (rawg, steam) => {
      expect(compareTitles(rawg, steam)).toBe(expected);
      expect(compareTitles(steam, rawg)).toBe(expected);
    });
  }
});

describe("pickPage", () => {
  const page = (appid: number, name: string) => ({ appid, name });

  it("prefers the same name, then an edition, then a remaster", () => {
    const results = [
      page(1, "Horizon Zero Dawn™ Remastered"),
      page(2, "Horizon Zero Dawn™ Complete Edition"),
      page(3, "Horizon Zero Dawn"),
    ];
    expect(pickPage("Horizon Zero Dawn", results)?.appid).toBe(3);
    expect(pickPage("Horizon Zero Dawn", results.slice(0, 2))?.appid).toBe(2);
    expect(pickPage("Horizon Zero Dawn", results.slice(0, 1))?.appid).toBe(1);
  });

  it("takes no page rather than a wrong one", () => {
    expect(pickPage("Bloodborne", [page(1, "Bloodborne Kart"), page(2, "Bloodbath")])).toBeNull();
    expect(pickPage("Bloodborne", [])).toBeNull();
  });
});

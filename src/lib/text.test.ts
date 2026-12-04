import { describe, expect, it } from "vitest";
import { fromRawg, fromSteam } from "../../scripts/lib/text.mjs";

// All of these are real texts of December 2026, some of them shortened. 103 of 789 games had a
// heading, an offer, code or nothing at all as their text, because it was always the first line.
describe("the text from RAWG", () => {
  it("starts after headings and offers", () => {
    expect(
      fromRawg("###The Legacy\nOverwatch is a multiplayer first-person shooter from the company that gave players the saga of Azeroth, Starcraft and the Diablo universe.")
    ).toMatch(/^Overwatch is a multiplayer/);
    expect(
      fromRawg("Get FIFA 17 Standard Edition now!\r\nPowered by Frostbite, FIFA 17 transforms the way you play, compete, and emotionally connect with the game.")
    ).toMatch(/^Powered by Frostbite/);
    expect(fromRawg("Special Offer\nAbout the GameThey say football is a game of opinions.")).toBe(
      "They say football is a game of opinions."
    );
  });

  it("leaves out notices, with everything that belongs to them", () => {
    const form = `Patch 1.0.1 is now live. We've spruced things up a bit in Dr. Eli's laboratory. If you have any support issues, you can contact us.
----------------------------------
Charm Games brings you FORM, a surreal adventure that unfolds within the confines of the human mind.`;
    expect(fromRawg(form)).toBe(
      "Charm Games brings you FORM, a surreal adventure that unfolds within the confines of the human mind."
    );
  });

  it("puts a sentence together that goes over two lines", () => {
    expect(
      fromRawg("Isaac has discovered a labyrinth beneath his own house, filled with\nmonsters, power-ups and unimaginable treasure.")
    ).toBe("Isaac has discovered a labyrinth beneath his own house, filled with monsters, power-ups and unimaginable treasure.");
  });

  it("stops where the lists and the small print begin", () => {
    const bot = `Take control of ASTRO the captain BOT and go on an epic VR rescue mission to save your fellow Bots who are dispersed all over space.
DUALSHOCK®4
Software subject to license (us.playstation.com/softwarelicense).`;
    expect(fromRawg(bot)).toMatch(/all over space\.$/);
    expect(fromRawg("Years ago, a mysterious ship came.\n• a list\nFRAMED 2 is a noir puzzle game.")).toBe(
      "Years ago, a mysterious ship came. FRAMED 2 is a noir puzzle game."
    );
  });

  it("is empty if there is none", () => {
    expect(fromRawg("")).toBe("");
    expect(fromRawg(undefined)).toBe("");
    expect(fromRawg("Pre-order now to receive exclusive myClub content for PES 2020*:\n• 1000 myClub coins")).toBe("");
  });
});

describe("the text from Steam", () => {
  it("is kept as a whole, without slogans and awards", () => {
    expect(
      fromSteam("Survival is just the beginning.\r\n\r\nLeon S. Kennedy, one of the survivors, tracks the president's kidnapped daughter\r\nto a secluded European village.")
    ).toBe(
      "Survival is just the beginning. Leon S. Kennedy, one of the survivors, tracks the president's kidnapped daughter to a secluded European village."
    );
    expect(
      fromSteam("BREAK THE CYCLE \r\n\r\nFight to survive as this award-winning third-person shooter brings Selene’s story to PC.")
    ).toMatch(/^Fight to survive/);
    expect(
      fromSteam("Best Action Game of 2019 - IGN\r\n\r\nCarve your own clever path to vengeance in the award winning adventure from developer FromSoftware.")
    ).toMatch(/^Carve your own/);
  });

  it("knows where a sentence ends", () => {
    const division = "Join The Division in this open world tactical shooter. Build your ultimate agent to save Washington, D.C.";
    expect(fromSteam(division)).toBe(division);
    expect(fromSteam("A conspiracy is welling deep within an ancient castle.The keep’s master is leading its denizens.")).toBe(
      "A conspiracy is welling deep within an ancient castle. The keep’s master is leading its denizens."
    );
  });

  it("is cut after a whole sentence when it is too long", () => {
    const one = `${"word ".repeat(40).trim()}.`;
    expect(fromSteam(`${one} ${one}`)).toBe(one);
    expect(fromSteam(`${"word ".repeat(100).trim()}.`)).toMatch(/^(word )+word…$/);
  });

  it("is taken as it is when it has no sentences", () => {
    expect(fromSteam("Climb into deep mines and uncover secret passages - \r\nEnjoy your vacation!")).toBe(
      "Climb into deep mines and uncover secret passages - Enjoy your vacation!"
    );
  });

  it("has no code and no trademark signs", () => {
    expect(fromSteam("<b>Ratchet &amp; Clank</b>™ is back on the PlayStation®4, with cross-play features**.")).toBe(
      "Ratchet & Clank is back on the PlayStation 4, with cross-play features."
    );
  });
});

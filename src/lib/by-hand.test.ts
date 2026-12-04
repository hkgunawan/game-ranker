import { describe, expect, it } from "vitest";
import { CRITICS, PAGES, TEXTS } from "../../scripts/lib/by-hand.mjs";

describe("decided by hand", () => {
  it("gives a Steam page to one game only", () => {
    // two games with one page count as one game, so a typo here would remove a game
    const pages = Object.values(PAGES).filter((appid) => appid !== null);
    expect(new Set(pages).size).toBe(pages.length);
  });

  it("has whole sentences in the texts, and none for a game with a Steam page", () => {
    for (const [slug, text] of Object.entries(TEXTS)) {
      expect(text, slug).toMatch(/^[A-Z].{30,348}\.$/);
      expect(PAGES, slug).not.toHaveProperty(slug);
    }
  });

  it("holds plausible numbers", () => {
    for (const appid of Object.values(PAGES)) expect(appid === null || Number.isInteger(appid)).toBe(true);
    for (const score of Object.values(CRITICS)) expect(score > 0 && score <= 100).toBe(true);
  });
});

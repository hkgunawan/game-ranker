import { describe, expect, it } from "vitest";
import { bestStaticParams, resolveBest, topGames } from "./best";
import { LIST_YEAR } from "./rank";

describe("best-of pages", () => {
  it("has no empty page, whatever the clock says", () => {
    for (const { slug } of bestStaticParams()) expect(topGames(resolveBest(slug)!, 10).length, slug).toBeGreaterThanOrEqual(5);
  });

  it("has a page for both years the home page links to", () => {
    const slugs = bestStaticParams().map((p) => p.slug);
    expect(slugs).toContain(String(LIST_YEAR));
    expect(slugs).toContain(String(LIST_YEAR - 1));
  });
});

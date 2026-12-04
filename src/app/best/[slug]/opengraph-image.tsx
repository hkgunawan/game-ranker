import { bestStaticParams, resolveBest, topGames } from "@/lib/best";
import { shareCard } from "@/lib/share-card";

// One card for each /best/[slug] page, built for the same slugs as the pages.
export const alt = "game-ranker — best-of list";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return bestStaticParams();
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const v = resolveBest(slug);
  return shareCard(v ? v.heading : "game-ranker", v ? topGames(v, 5) : []);
}

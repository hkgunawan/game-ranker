import { RANKED } from "@/lib/best";
import { shareCard } from "@/lib/share-card";

export const alt = "The best PC and PlayStation games since 2015, ranked by critics and players";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return shareCard("Best PC and PlayStation games", RANKED.slice(0, 5));
}

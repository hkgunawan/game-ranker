// The ranking algorithm.
//
// Games are discovered automatically from RAWG (no curated docs). Each game
// carries up to three signals, all normalized to /100:
//
//   critics  — Metacritic aggregate (the professional-review side), or the average
//              of all games where there is none
//   players  — Steam % positive if the game is on Steam (large-sample player
//              sentiment), otherwise the RAWG community rating, moved to the
//              Steam scale (see rawgToPercent)
//
// The composite blends critics and players, and the balance is a live knob:
//
//   composite = critics·(1 − w′) + players·w′
//
//   w  — the player weight (0 = critics only, 1 = players only). Set in the UI.
//        It DEFAULTS player-heavy on purpose: pro scores can drift from how
//        people who actually play the game feel, so players carry more weight.
//   w′ — w scaled by sample-size confidence: a verdict from a million Steam
//        reviews counts fully, a thin one counts less. A game with no player
//        data keeps the critics' score.
//
// A missing critic score counts as an average one. It used to count as nothing, so
// the game was ranked on its players alone, and that was an advantage: Steam players
// give 95% more easily than critics do. The first ten games of the list had no critic
// score, and Elden Ring was 92nd.
//
// Why player-leaning: large-sample player sentiment is harder to skew than a
// handful of professional reviews, so it's the more trustworthy default.

import gamesData from "../data/games.json";

export interface Game {
  title: string;
  year: number;
  developer: string;
  genre: string; // canonical bucket (used by table + filter)
  genreDetail: string; // original RAWG genres (shown in the per-game detail)
  platforms: ("PC" | "PlayStation")[];
  metacritic: number | null; // critic aggregate, 0–100
  rawgRating: number | null; // RAWG community rating, 0–5
  rawgRatingsCount: number | null; // sample size behind the RAWG rating
  indie: boolean;
  modes: string[];
  note: string; // short blurb
  rawgSlug: string;
  steamAppId: number | null;
  steamPositive: number | null; // % of Steam reviews that are positive, 0–100
  steamReviews: number | null; // Steam review count (sample size)
}

export type PlayerSource = "steam" | "rawg";

export interface Ranked extends Game {
  composite: number; // final blended score, /100
  critics: number | null; // Metacritic score, null if there is none
  criticsUsed: number; // what the composite is made of: that score, or the average
  players: number | null; // player signal used (Steam %, or RAWG on the Steam scale)
  playerSource: PlayerSource | null;
  playerSample: number; // reviews/ratings behind the player signal
  confidence: number; // 0–1, from player sample size
  effWeight: number; // player weight actually applied after confidence scaling
  tier: Tier;
  provisional: boolean;
}

export type Tier = "S" | "A" | "A−" | "B" | "C";

// From the data, never from the clock: the site is built once a week, so in a new year
// a browser's own clock would link to a page that isn't there yet.
const YEARS = (gamesData as { year: number }[]).map((g) => g.year);
export const CURRENT_YEAR = Math.max(...YEARS);
const ENOUGH = 10; // games, for a list of its own
/** The newest year with enough games for a "best of" page. */
export const LIST_YEAR = Math.max(...YEARS.filter((year) => YEARS.filter((y) => y === year).length >= ENOUGH));
const PROVISIONAL_FROM = CURRENT_YEAR - 1; // reviews of this and last year's games can still change
const SAMPLE_FULL = 20_000; // player-sample size at which the verdict is fully trusted
export const DEFAULT_USER_WEIGHT = 0.7; // player-leaning by default (critics drift)

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

// RAWG's 0–5 community rating and Steam's % positive live on different scales —
// a naive ×20 systematically *underrates* non-Steam games (RAWG ratings cluster
// ~3.5–4.7, never near 100). This maps a RAWG rating onto the Steam-% scale using
// a linear fit over the games that carry BOTH signals (steam% ≈ 50.9 + 9.38·rating,
// from 331 pairs), so a great PlayStation exclusive isn't penalised for not being
// on Steam.
export function rawgToPercent(rating: number): number {
  return Math.min(100, Math.max(0, 50.9 + 9.38 * rating));
}

// The player-side signal: prefer Steam (huge samples, explicit % positive),
// fall back to RAWG's community rating (mapped onto the Steam scale). null if
// neither exists.
function playerSignal(g: Game): { score: number; source: PlayerSource; sample: number } | null {
  if (g.steamPositive != null && g.steamReviews) {
    return { score: g.steamPositive, source: "steam", sample: g.steamReviews };
  }
  // a rating of 0 means "too few votes" at RAWG, not a bad game
  if (g.rawgRating && g.rawgRatingsCount) {
    return { score: rawgToPercent(g.rawgRating), source: "rawg", sample: g.rawgRatingsCount };
  }
  return null;
}

// What a missing critic score counts as: the average of all games that have one.
export function averageCritics(games: Game[]): number {
  const crit = games.map((g) => g.metacritic).filter((s): s is number => s != null);
  if (!crit.length) return 80;
  return crit.reduce((a, b) => a + b, 0) / crit.length;
}

export function isProvisional(g: Game): boolean {
  return g.year >= PROVISIONAL_FROM;
}

// How much to trust the player score, from its sample size (0–1).
export function confidenceOf(sample: number): number {
  if (!sample) return 0;
  return Math.min(1, Math.log10(sample) / Math.log10(SAMPLE_FULL));
}

// Cutoffs calibrated against the live distribution so the tiers stay meaningful under the
// player-heavy default: S is the best 8%, S and A together are the best 30%.
export function tierOf(score: number): Tier {
  if (score >= 93) return "S";
  if (score >= 90) return "A";
  if (score >= 87) return "A−";
  if (score >= 84) return "B";
  return "C";
}

// userWeight: 0 = critics only, 1 = players only.
// Always rank the whole list and filter afterwards: the average comes from these games.
export function rank(games: Game[], userWeight: number = DEFAULT_USER_WEIGHT): Ranked[] {
  const w = clamp(userWeight, 0, 1);
  const average = averageCritics(games);
  return games
    .map((g) => {
      const crit = g.metacritic ?? average;
      const ps = playerSignal(g);
      const conf = ps ? confidenceOf(ps.sample) : 0;
      const effW = w * conf;

      let composite = round1(ps ? crit * (1 - effW) + ps.score * effW : crit);
      if (g.metacritic == null && !ps) composite = 0; // no signal at all — should be filtered out upstream

      return {
        ...g,
        composite,
        critics: g.metacritic,
        criticsUsed: round1(crit),
        players: ps ? round1(ps.score) : null,
        playerSource: ps?.source ?? null,
        playerSample: ps?.sample ?? 0,
        confidence: round2(conf),
        effWeight: round2(effW),
        tier: tierOf(composite),
        provisional: isProvisional(g),
      };
    })
    .sort((a, b) => b.composite - a.composite || (b.critics ?? 0) - (a.critics ?? 0) || a.title.localeCompare(b.title));
}

// --- filtering --------------------------------------------------------------

export const MODES = ["Single-player", "Co-op", "PvP", "Live-service"] as const;
export type Mode = (typeof MODES)[number];

// indie filter is tri-state: include everything / only indies / hide indies
export type IndieFilter = "all" | "only" | "exclude";

export interface Filters {
  yearMin: number;
  yearMax: number;
  platforms: { PC: boolean; PlayStation: boolean };
  modes: Record<Mode, boolean>;
  genre: string; // "" = all
  search: string;
  indie: IndieFilter;
}

export function applyFilters(games: Game[], f: Filters): Game[] {
  const q = f.search.trim().toLowerCase();
  return games.filter((g) => {
    if (g.year < f.yearMin || g.year > f.yearMax) return false;
    if (!g.platforms.some((p) => f.platforms[p])) return false;
    if (!g.modes.some((m) => f.modes[m as Mode])) return false;
    if (f.genre && g.genre !== f.genre) return false;
    if (f.indie === "only" && !g.indie) return false;
    if (f.indie === "exclude" && g.indie) return false;
    if (q && !`${g.title} ${g.developer} ${g.genre} ${g.genreDetail}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function genres(games: Game[]): string[] {
  return [...new Set(games.map((g) => g.genre))].filter((g) => g && g !== "—").sort();
}

export const TIER_LABEL: Record<Tier, string> = {
  S: "S · Generational",
  A: "A · Essential",
  "A−": "A− · Standout",
  B: "B · Recommended",
  C: "C · Notable",
};

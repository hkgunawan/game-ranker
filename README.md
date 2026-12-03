# Game Ranker

[![CI](https://github.com/hkgunawan/game-ranker/actions/workflows/ci.yml/badge.svg)](https://github.com/hkgunawan/game-ranker/actions/workflows/ci.yml)

**Live: [games.hendragunawan.com](https://games.hendragunawan.com)**

A leaderboard of about 800 PC and PlayStation games, from 2015 to today. It blends critics (Metacritic) with players (Steam reviews), and you choose how much each side counts. Filter by year, platform, genre and mode, and click a game to see how its score is made.

I designed it and built it with Claude Code. The site is static: it makes no API calls when you open it. A weekly job rebuilds the data, and that job checks its own result.

![The leaderboard with the critics and players slider and the filters](docs/game-ranker.png)

## How the data is made

Every week a GitHub Actions job ([`refresh.yml`](.github/workflows/refresh.yml)) rebuilds [`games.json`](src/data/games.json) and commits it. The commit starts a new deployment.

1. **Find the games** ([`fetch-rawg.mjs`](scripts/fetch-rawg.mjs)) with the [RAWG](https://rawg.io) API, in three passes: high Metacritic scores, popular games with good ratings, and recent games, because RAWG often has no Metacritic score for those.
2. **Add the players** ([`enrich-steam.mjs`](scripts/enrich-steam.mjs)): find each title on Steam, then read how many reviews it has and how many are positive. The matching understands accents, Roman numerals and sequels, so "Spider-Man" is not "Spider-Man 2". A weak match is rejected, because no Steam data is better than wrong Steam data.
3. **Test the result.** The tests check the data file itself, not only the code.

## When green runs hid empty data

From September to November 2026, Steam first limited and then retired the endpoint that step 2 used. The script counted every error as "this game is not on Steam". The number of games with Steam data fell from 697 to 298 and then to 0, while six weekly runs in a row were green.

What changed on 16 November:

- The job uses Steam's Web API, with 50 games in one call: about 16 calls for the reviews instead of about 800.
- A redirect, or an answer that is not JSON, is an error.
- If fewer than 60% of the games get Steam data, the job stops and writes nothing. The site keeps the last good data, and an alert issue opens. It closes when a run works again.
- A test checks the same thing in the data file before every commit.

The lesson: check the data, not only the exit code.

## The ranking

The whole model is a set of pure, unit-tested functions in [`rank.ts`](src/lib/rank.ts):

```
score = critics × (1 − w′) + players × w′
```

- **critics** is the Metacritic score.
- **players** is the share of positive Steam reviews. For a game that is not on Steam it is the RAWG rating, moved to the Steam scale with a line fitted on 331 games that have both (`50.9 + 9.38 × rating`). Just multiplying by 20 would put PlayStation exclusives too low.
- **w** is the weight of the players. You set it with the slider, and it starts at 0.7.
- **w′** is that weight after a look at the number of reviews: 20,000 or more count fully, fewer count less.
- If a game has only one of the two sides, that side is the score.

Filters change which games you see, never their scores.

## Known limits

- RAWG has no Metacritic score for games from 2025 on, and almost none for 2024. Those games are ranked by players alone, so small games that their players love sit high on the list.
- New games arrive slowly, because RAWG sorts by how many people ever added a game, and that favours older ones. [A rebuild on Steam data alone](docs/superpowers/specs/2026-08-16-steam-native-rebuild-design.md) is designed, but not built.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Vitest · GitHub Actions · Vercel

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm test
```

To rebuild the data: `RAWG_API_KEY=... npm run refresh` (free key: [rawg.io/apidocs](https://rawg.io/apidocs)). Steam needs no key.

Not affiliated with Valve, RAWG, Metacritic or any publisher.

# Game Ranker

[![CI](https://github.com/hkgunawan/game-ranker/actions/workflows/ci.yml/badge.svg)](https://github.com/hkgunawan/game-ranker/actions/workflows/ci.yml)

**Live: [games.hendragunawan.com](https://games.hendragunawan.com)**

A leaderboard of about 800 PC and PlayStation games, from 2015 to today. It blends critics (Metacritic) with players (Steam reviews), and you choose how much each side counts. Filter by year, platform, genre and mode, and click a game to see how its score is made.

I designed it and built it with Claude Code. The site is static: it makes no API calls when you open it. A weekly job rebuilds the data, and that job checks its own result.

![The leaderboard with the critics and players slider and the filters](docs/game-ranker.png)

## How the data is made

Every week a GitHub Actions job ([`refresh.yml`](.github/workflows/refresh.yml)) rebuilds [`games.json`](src/data/games.json) and commits it. The commit starts a new deployment.

1. **Find the games** ([`fetch-rawg.mjs`](scripts/fetch-rawg.mjs)) with the [RAWG](https://rawg.io) API, in three passes: high Metacritic scores, popular games with good ratings, and recent games, because RAWG often has no Metacritic score for those.
2. **Keep one entry per game** ([`one-per-game.mjs`](scripts/lib/one-per-game.mjs)). RAWG lists add-ons, editions and remasters as games of their own, so The Witcher 3 was in the list four times. RAWG also knows which game they belong to, and the better known entry stays.
3. **Add Steam** ([`enrich-steam.mjs`](scripts/enrich-steam.mjs)): find each game's page, then read how many reviews it has and how many are positive. Steam also shows the critic score of many games where RAWG has none, and it has a short text about each game. RAWG's text is used for the others, without its headings and offers ([`text.mjs`](scripts/lib/text.mjs)).
4. **Test the result.** The tests check the data file itself, not only the code.

In step 3 the names have to be the same, apart from the spelling, Roman numerals and words like "Definitive Edition" ([`titles.mjs`](scripts/lib/titles.mjs)), because no Steam data is better than wrong Steam data. An older rule accepted a page when half of the words were the same, and "Control" had the reviews of "CONTROL Resonant".

Everything that is decided by hand, like a page that has another name on Steam, is in one file: [`by-hand.mjs`](scripts/lib/by-hand.mjs).

## When green runs hid empty data

From September to November 2026, Steam first limited and then retired the endpoint that step 3 used. The script counted every error as "this game is not on Steam". The number of games with Steam data fell from 697 to 298 and then to 0, while six weekly runs in a row were green.

What changed on 16 November:

- The job uses Steam's Web API, with 50 games in one call: about 16 calls for the reviews instead of about 800.
- A redirect, or an answer that is not JSON, is an error.
- If fewer than 60% of the games get Steam data, the job stops and writes nothing. The site keeps the last good data, and an alert issue opens. It closes when a run works again.
- A test checks the same thing in the data file before every commit.

The lesson: check the data, not only the exit code.

## When a missing number was an advantage

Until December 2026, a game without a critic score was ranked on its players alone. That sounds fair, but it was an advantage: 21% of the games on Steam have 95% positive reviews or more, while only 5 of 672 critic scores reach 95. So none of the first ten games had a critic score, and Elden Ring was 92nd.

What changed:

- The job asks Steam for the critic scores that RAWG doesn't have. Of the games since 2023, 12% had one before and 52% have one now.
- A score that is still missing counts as the average one, and the opened row says so: "none, counts as 83.1".
- A test looks at the first 25 games of every new data file. At most 3 of them may be without a critic score.
- The job also stops when Steam leaves more than 5% of its questions without an answer.

## The ranking

The whole model is a set of pure, unit-tested functions in [`rank.ts`](src/lib/rank.ts):

```
score = critics × (1 − w′) + players × w′
```

- **critics** is the Metacritic score. If there is none, the average of all games counts.
- **players** is the share of positive Steam reviews. For a game that is not on Steam it is the RAWG rating, moved to the Steam scale with a line fitted on 331 games that have both (`50.9 + 9.38 × rating`). Just multiplying by 20 would put PlayStation exclusives too low.
- **w** is the weight of the players. You set it with the slider, and it starts at 0.7.
- **w′** is that weight after a look at the number of reviews: 20,000 or more count fully, fewer count less.
- A game without player data keeps the critics' score.

Filters change which games you see, never their scores.

## Known limits

- About half of the games since 2023 still have no critic score, because Steam doesn't show one for every game. They count as average, so a great new game without a score stands lower than it should. Four big games that are not on Steam, like Grand Theft Auto VI, have theirs by hand.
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

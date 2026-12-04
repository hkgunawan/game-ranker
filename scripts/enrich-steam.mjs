// Adds Steam's data to src/data/games.json. No key is needed.
//
//   steamAppId, steamPositive, steamReviews   the game's page and what its players say
//   developer                                 RAWG often names the publisher instead
//   note                                      Steam's short text, and a few by hand
//   metacritic                                only where RAWG has no critic score, which is
//                                             nearly every game since 2023
//
// A game without a Steam page, like most PlayStation exclusives, keeps RAWG's own rating.
//
// Run:  node scripts/enrich-steam.mjs   (after `npm run data`)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CRITICS, PAGES, TEXTS } from "./lib/by-hand.mjs";
import { fromSteam } from "./lib/text.mjs";
import { pickPage, SAME_NAME } from "./lib/titles.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = join(ROOT, "src/data/games.json");
const UA = { "User-Agent": "Mozilla/5.0 (game-ranker data build)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- asking Steam -----------------------------------------------------------

// `redirect: "manual"` is deliberate. Steam retires endpoints by 302-ing them to
// the store home page; following that redirect yields a 200 full of HTML, which
// used to surface as a cryptic JSON parse error on every single title.
async function getJsonOnce(url, isAnswer) {
  const res = await fetch(url, { headers: UA, redirect: "manual", signal: AbortSignal.timeout(30_000) });
  if (res.status >= 300 && res.status < 400) {
    throw new Error(`HTTP ${res.status} redirect — endpoint moved or retired`);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("json")) throw new Error(`expected JSON, got ${type || "no content-type"}`);
  const data = await res.json();
  if (!isAnswer(data)) throw new Error("empty answer"); // a plain `null` means "too many requests"
  return data;
}

// One busy moment shouldn't cost a game its score for a week, so ask again after a while.
// The waiting time has a limit for the whole run: a dead endpoint must not take hours.
const WAITS = [2_000, 15_000, 65_000];
let patience = 10 * 60_000;

async function getJson(url, isAnswer) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await getJsonOnce(url, isAnswer);
    } catch (err) {
      const wait = WAITS[attempt];
      if (!wait || wait > patience) throw err;
      patience -= wait;
      await sleep(wait);
    }
  }
}

// Punctuation confuses the search: "Guilty Gear -Strive" finds everything but Strive.
const searchWords = (title) =>
  title
    .replace(/\([^)]*\)/g, " ")
    .replace(/['’‘`´™®©]/g, "")
    .replace(/[^\p{L}\p{N}+&.]+/gu, " ")
    .trim();

async function findPage(game) {
  const appid = PAGES[game.rawgSlug];
  if (appid === null) return null;
  if (appid) return { appid, name: "checked by hand", score: SAME_NAME };
  let best = null;
  // some long titles are only found by the part before the colon
  for (const query of new Set([searchWords(game.title), searchWords(game.title.split(":")[0])])) {
    if (!query) continue;
    const results = await getJson(
      `https://steamcommunity.com/actions/SearchApps/${encodeURIComponent(query)}`,
      Array.isArray
    );
    await sleep(120);
    const page = pickPage(game.title, results);
    if (page && page.score > (best?.score ?? 0)) best = page;
    if (best?.score === SAME_NAME) break;
  }
  return best;
}

// Reviews and developers come from Steam's official Web API (keyless), many apps per
// call. The old per-app store endpoint (/appreviews/<id>?json=1) was retired in
// Oct 2026 — it now 302s to the store home page — which silently emptied Steam
// data for the whole dataset. Batching also cuts ~800 requests down to ~16.
const BATCH = 50;
const ADULT_ONLY = 3; // Steam's mark for "adult only sexual content"
const companyName = (name) => name.replace(/&amp;/g, "&").replace(/,? (inc|llc|ltd|co\., ltd|gmbh|a\/s|ab)\.?$/i, "");

async function pageData(appids) {
  const out = new Map();
  for (let i = 0; i < appids.length; i += BATCH) {
    const input = {
      ids: appids.slice(i, i + BATCH).map((appid) => ({ appid })),
      context: { language: "english", country_code: "US" },
      data_request: { include_reviews: true, include_basic_info: true },
    };
    const d = await getJson(
      `https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=${encodeURIComponent(JSON.stringify(input))}`,
      (data) => data?.response
    );
    for (const item of d.response.store_items ?? []) {
      const r = item.reviews?.summary_filtered;
      if (item.success !== 1 || !r?.review_count) continue;
      const developer = item.basic_info?.developers?.[0]?.name;
      out.set(Number(item.appid), {
        positive: r.percent_positive,
        reviews: r.review_count,
        developer: developer ? companyName(developer) : null,
        text: fromSteam(item.basic_info?.short_description),
        adult: (item.content_descriptorids ?? []).includes(ADULT_ONLY),
      });
    }
    await sleep(500);
  }
  return out;
}

// Steam shows the Metacritic score of many games. "No score" is an answer, silence is not.
async function criticScore(appid) {
  const d = await getJson(
    `https://store.steampowered.com/api/appdetails?appids=${appid}&cc=us&filters=metacritic`,
    (data) => data?.[appid]
  );
  return d[appid].data?.metacritic?.score ?? null;
}

// --- run --------------------------------------------------------------------

let games = JSON.parse(readFileSync(FILE, "utf8"));
const report = [];

// Fail loudly instead of committing a hollowed-out dataset. When Steam changed something in
// 2026, the workflow happily committed 0/798 for weeks while reporting success. A non-zero
// exit stops the commit step, so the site keeps the last good data and the workflow raises
// its alert issue.
function stop(reason) {
  console.log(report.join("\n"));
  console.error(`\n${reason}\nNot writing the dataset. Check the lines with ✗: a Steam endpoint has probably changed.`);
  process.exit(1);
}
const MAX_SILENT = 0.05; // share of questions that may stay without an answer
const tooSilent = (silent, asked) => silent > Math.max(2, asked * MAX_SILENT);

// 1. Which page is the game's?
const pages = new Map(); // appid → { game, name }
const leftOut = new Set();
const leaveOut = (game, reason) => {
  leftOut.add(game);
  report.push(`  − ${game.title} — left out: ${reason}`);
};
let silent = 0;
for (const game of games) {
  Object.assign(game, { steamAppId: null, steamPositive: null, steamReviews: null });
  let page;
  try {
    page = await findPage(game);
  } catch (e) {
    silent++;
    report.push(`  ✗ ${game.title} — ${e.message}`);
    if (tooSilent(silent, games.length)) stop(`Steam's search gave no answer for ${silent} games.`);
    continue;
  }
  if (!page) {
    report.push(`  · ${game.title} — not on Steam`);
    continue;
  }
  // Names have to be the same, so two games with one page are one game under two names
  // ("Tetris Effect" and "Tetris Effect: Connected"). The better known one stays.
  const other = pages.get(page.appid)?.game;
  const loser = other && (other.rawgRatingsCount ?? 0) >= (game.rawgRatingsCount ?? 0) ? game : other;
  if (loser) leaveOut(loser, `same page as ${(loser === game ? other : game).title}`);
  if (loser !== game) pages.set(page.appid, { game, name: page.name });
}

// 2. What do the players say, who made it, and what is it about?
let data = new Map();
try {
  data = await pageData([...pages.keys()]);
} catch (e) {
  stop(`Steam gave no reviews (${e.message}).`);
}
let matched = 0;
for (const [appid, { game, name }] of pages) {
  const d = data.get(appid);
  if (!d) {
    report.push(`  · ${game.title} — no reviews [${name}]`);
    continue;
  }
  matched++;
  Object.assign(game, { steamAppId: appid, steamPositive: d.positive, steamReviews: d.reviews });
  if (d.developer) game.developer = d.developer;
  if (d.text) game.note = d.text;
  if (d.adult) leaveOut(game, "adult only on Steam");
  report.push(`  ✓ ${game.title} → ${name} [${appid}] ${d.positive}% (${d.reviews.toLocaleString("en-US")})`);
}
for (const game of games) game.note = TEXTS[game.rawgSlug] ?? game.note;
const MIN_MATCH_RATE = 0.6; // healthy runs match more than 80%
if (matched / games.length < MIN_MATCH_RATE) stop(`Only ${matched} of ${games.length} games have Steam data.`);

// 3. What do the critics say, where RAWG doesn't know it? Steam allows about 200 of these
//    questions in 5 minutes.
for (const game of games) game.metacritic ??= CRITICS[game.rawgSlug] ?? null;
const unknown = games.filter((g) => g.metacritic == null && g.steamAppId && !leftOut.has(g));
let filled = 0;
silent = 0;
for (const game of unknown) {
  try {
    game.metacritic = await criticScore(game.steamAppId);
    if (game.metacritic != null) filled++;
  } catch (e) {
    silent++;
    report.push(`  ✗ ${game.title} — no answer about the critics: ${e.message}`);
    if (tooSilent(silent, unknown.length)) stop(`Steam gave no critic scores for ${silent} games.`);
  }
  await sleep(1_600);
}

// 4. A PC game without a Steam page and without critics has only a few votes on RAWG. The
//    entries like that were fan projects and adult games.
for (const game of games) {
  const unknownToAll = !game.steamAppId && game.metacritic == null && !game.platforms.includes("PlayStation");
  if (unknownToAll && !leftOut.has(game)) leaveOut(game, "not on Steam, no critics");
}
games = games.filter((g) => !leftOut.has(g));

console.log(report.join("\n"));
console.log(`\ngames:         ${games.length} (${leftOut.size} left out)`);
console.log(`on Steam:      ${matched}`);
console.log(`critic scores: ${games.filter((g) => g.metacritic != null).length} (${filled} of them from Steam)`);

writeFileSync(FILE, JSON.stringify(games, null, 2) + "\n");

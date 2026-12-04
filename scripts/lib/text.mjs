// The short text of a game, from the texts that Steam and RAWG have.
//
// Around the real text there are headings ("###The Legacy"), slogans ("BREAK THE CYCLE"), awards,
// offers and lists. So this keeps whole sentences and leaves out everything that isn't one.

const MAX = 350;
const ENOUGH = 120;

const SIGNS = { amp: "&", quot: '"', apos: "'", "#39": "'", nbsp: " ", lt: "<", gt: ">" };

// About the shop, not about the game. Narrow on purpose: in some games you do "buy" and "sell".
const OFFER = /pre-?order|special offer|edition now|\bpurchase|games on demand|remote play|subscription|terms of service|https?:|www\./i;
const NOTICE = /\binstaller\b|\bpatch \d/i;

const oneLine = (text) => text.replace(/\s+/g, " ").trim();

const clean = (text) =>
  (text ?? "")
    .replace(/<\/?(p|br|li|ul|h\d)\b[^>]*>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&(\w+|#39);/g, (all, name) => SIGNS[name] ?? all)
    .replace(/[®™©](?=[\p{L}\p{N}])/gu, " ") // "PlayStation®4"
    .replace(/[®™©*\r]/g, "")
    .replace(/([a-z][.!?])(?=[A-Z][a-z])/g, "$1 ") // "an ancient castle.The keep's master"
    .replace(/([^.!?:…\s])[ \t]*\n(?=[a-z])/g, "$1 "); // a line that ends in the middle of a sentence

const paragraphs = (text) =>
  text
    .split("\n")
    .map((p) => oneLine(p).replace(/^about (the|this) game\s*/i, ""))
    .filter((p) => p && !/^[#•·–-]/.test(p)) // headings and lists
    .filter((p) => !/^["“][^"“”]+["”]$/.test(p)); // what a magazine wrote

// It ends with . ! ? or …, but not in the middle of "Leon S. Kennedy" or "Dr. Eli".
const END = /(?:[!?…]|\.(?=["”’')]*$)|(?<!\b(?:[A-Z]|Dr|Mr|Mrs|Ms|St|vs))\.)+["”’')]*(?=\s|$)/;
const SENTENCE = new RegExp(`.+?${END.source}`, "g");
const sentences = (p) =>
  (p.match(SENTENCE) ?? []).map((s) => s.trim()).filter((s) => !OFFER.test(s) && !NOTICE.test(s));

function join(parts, enough) {
  let text = "";
  for (const p of parts) {
    for (const s of sentences(p)) {
      if (text && text.length + 1 + s.length > MAX) return text;
      text = text ? `${text} ${s}` : s;
    }
    if (text.length >= enough) break;
  }
  return text.length > MAX ? `${text.slice(0, text.lastIndexOf(" ", MAX - 1)).replace(/[,;:–-]+$/, "")}…` : text;
}

/** Steam writes a short text for every page. It is meant to be read as a whole. */
export function fromSteam(raw) {
  const text = clean(raw);
  const all = join(paragraphs(text), MAX);
  return all.length < 40 ? oneLine(text) : all; // some consist of catchwords only
}

/** RAWG has a long one, where lists and legal lines follow. So the beginning is enough. */
export const fromRawg = (raw) =>
  join(
    paragraphs(clean(raw)).filter((p) => !NOTICE.test(p)),
    ENOUGH
  );

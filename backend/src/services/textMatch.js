// Simple word matching shared by both helpers: finding catalog items and help articles for a question.
const STOP = new Set(
  ("a an the is are am was be i me my mine you your we our it its of to for in on at by and or not no " +
    "how what whats which who why when where could do does did will would should may might much many " +
    "any some this that these those there here with about please tell know want need get give got " +
    "points point earn earns earned worth worths value item items thing things one ones more tell explain show").split(" "),
);

// Other words people use for the same thing.
const SYNONYMS = {
  aluminium: "aluminum", alu: "aluminum", soda: "soda", fizzy: "soda", cola: "soda", coke: "soda", pepsi: "soda",
  drink: "can", cans: "can", tins: "tin", steel: "tin", food: "tin",
  cardboard: "paper", carton: "paper", box: "paper", newspaper: "paper", magazine: "paper",
  bags: "bag", bottles: "bottle", containers: "container", tupperware: "container",
  reusable: "reusable", flask: "metal", thermos: "metal",
  login: "sign", signin: "sign", log: "sign", password: "sign", locked: "sign",
  photo: "scan", picture: "scan", camera: "camera", webcam: "camera",
  prize: "reward", prizes: "reward", coupon: "reward", voucher: "reward", redeem: "redeem",
  ticket: "ticket", tickets: "ticket", message: "ticket", support: "ticket",
};

/** "1.5 L", "500ml", "2 litres" → one token like sz1_5l or sz500ml. */
export const normalizeSizes = (s) =>
  s.replace(/(\d+(?:[.,]\d+)?)\s*(ml|millilit(?:er|re)s?|l|lit(?:er|re)s?)\b/gi, (_, n, u) => ` sz${n.replace(/[.,]/, "_")}${/^m/i.test(u) ? "ml" : "l"} `);

/** Crude stemming so recycle / recycled / recycling / recyclable, or expire / expired, match each other. */
const stem = (w) => (w.length > 5 && !/\d/.test(w) ? w.replace(/(?:able|ing|ed|es|e)$/, "") : w);

/** The meaningful words of a text: lower case, stop-words removed, synonyms, plurals and endings folded. */
export function words(text) {
  // "can I / can you" is a question, not a drink can.
  const s = String(text ?? "").toLowerCase().replace(/\bcan (i|you|we|my|it)\b/g, " ");
  return normalizeSizes(s)
    .split(/[^\p{L}\p{N}_]+/u)
    .filter((w) => w && !STOP.has(w))
    .map((w) => SYNONYMS[w] ?? (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w))
    .map(stem);
}

/** How many of the query's words appear in the target. */
export const overlap = (queryWords, targetWords) => {
  const target = new Set(targetWords);
  return queryWords.filter((w) => target.has(w)).length;
};

/**
 * Help articles ranked for a question: title words count most, then the summary, then the body.
 * Returns only articles that share real words with the question.
 */
export function rankArticles(question, articles, { limit = 3, minScore = 3 } = {}) {
  const docs = articles.map((a) => ({ a, title: words(a.question), summary: words(a.answer), body: words(a.body ?? "") }));
  // Words in the titles or summaries of more than 40% of the articles don't tell them apart, so they don't count.
  const common = (w) => docs.filter((d) => d.title.includes(w) || d.summary.includes(w)).length > 0.4 * docs.length;
  const q = [...new Set(words(question))].filter((w) => !common(w));
  if (!q.length) return [];
  return docs
    .map((d) => ({
      article: d.a,
      // The last part (0 to 1) breaks ties: the article whose title is mostly the question's words wins.
      score: 3 * overlap(q, d.title) + 2 * overlap(q, d.summary) + Math.min(overlap(q, d.body), 3) + overlap(q, d.title) / Math.max(d.title.length, 1),
    }))
    .filter((r) => r.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

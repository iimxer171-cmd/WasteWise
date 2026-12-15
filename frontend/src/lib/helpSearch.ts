// Instant search over the Help Center articles in the browser (the list is small, so no server round trip).
import type { HelpArticleSummary } from "./api";

const STOP = new Set(
  "a an the is are am was be i me my you your we it its of to for in on at by and or not no how what which who why when where can could do does did will would should this that with about please".split(" "),
);

const stem = (w: string) => (w.length > 5 ? w.replace(/(?:able|ing|ed|es|e|s)$/, "") : w.length > 3 ? w.replace(/s$/, "") : w);

export function terms(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);
}

/** Articles matching the text, best first. Title words count most; a word's start also matches ("cam" → camera). */
export function searchArticles(text: string, articles: HelpArticleSummary[], limit = 6): HelpArticleSummary[] {
  const q = terms(text);
  if (!q.length) return [];
  const hit = (words: string[], t: string) => words.some((w) => w === t || (t.length >= 3 && w.startsWith(t)));
  const scored = articles
    .map((a) => {
      const title = terms(a.title);
      const summary = terms(a.summary);
      const score = q.reduce((s, t) => s + (hit(title, t) ? 3 : 0) + (hit(summary, t) ? 1 : 0), 0);
      return { a, score };
    })
    .filter((r) => r.score > 0)
    .sort((x, y) => y.score - x.score);
  // Drop weak matches (one shared common word) when there are much better ones.
  const best = scored[0]?.score ?? 0;
  return scored
    .filter((r) => r.score >= best / 2)
    .slice(0, limit)
    .map((r) => r.a);
}

/** Opens the chat bubble and asks it a question (ChatWidget listens for this). */
export function askHelper(text?: string) {
  window.dispatchEvent(new CustomEvent("ww:ask", { detail: { text } }));
}

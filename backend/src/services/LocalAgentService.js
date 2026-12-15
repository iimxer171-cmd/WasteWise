// Offline helper (default): answers basic questions with no internet and no AI model download.
// It works like the Gemini helper's tool loop, but a fixed set of rules picks the tool instead of a model:
//   1. understand the question (intent rules + keyword matching)
//   2. look the facts up with the same read-only AgentTools
//   3. answer only from what it found, or say it can't help
import { normalizeSizes, words, overlap } from "./textMatch.js";

const list = (arr) => (arr.length <= 1 ? arr.join("") : `${arr.slice(0, -1).join(", ")} and ${arr.at(-1)}`);

export class LocalAgentService {
  constructor({ agentTools }) {
    this.tools = agentTools;
  }

  /** messages: [{ role, text }], user: signed-in user or null → reply text */
  async ask(messages, user = null) {
    return (await this.answer(messages, user)).reply;
  }

  /** Like ask, plus the help articles the reply came from: { reply, sources: [{ slug, title }] }. */
  async answer(messages, user = null) {
    const out = this.#reply(messages, user);
    return typeof out === "string" ? { reply: out, sources: [] } : out;
  }

  #reply(messages, user) {
    const q = String(messages.at(-1)?.text ?? "").trim().slice(0, 1000);
    const t = q.toLowerCase();
    if (!t) return "Ask me about recyclable items, their points, or rewards.";

    if (/^(hi|hello|hey|salam|salaam|good (morning|afternoon|evening))\b/.test(t) && t.split(/\s+/).length <= 4) {
      return "Hi! Ask me what you can recycle, how many points an item earns, or which rewards you can get.";
    }
    if (/\b(thanks|thank you|thx|shukran)\b/.test(t)) return "You're welcome! Happy recycling.";

    if (/\b(give|add|send|transfer|change|set)\b.*\bpoints?\b/.test(t) || /\b(redeem|scan) (it |this )?for me\b/.test(t)) {
      return "I can't change points or redeem rewards. Scan items on the Scan page, and redeem on the Rewards page.";
    }

    if (/\b(what'?s|what is|tell me) my rank\b|\bwhere am i on the leaderboard\b/.test(t)) return this.#myRank(user);
    if (/\bhow many points (do|have) i\b|\bmy (points|balance|score|wallet)\b|\bpoints (do )?i have\b/.test(t)) return this.#myPoints(user);

    if (/\b(rewards?|redeem|afford|coupons?|vouchers?|prizes?|what can i (get|buy))\b/.test(t)) {
      const amount = Number(normalizeSizes(t).match(/\b(\d{1,6})\b/)?.[1]);
      const useMine = /\b(my points|i have|afford)\b/.test(t) && !amount;
      if (amount || useMine) return this.#rewardsFor(useMine ? null : amount, user);
      if (!/\bhow\b/.test(t)) return this.#allRewards();
    }

    if (/\b(most|highest|best|max(imum)?|top)\b/.test(t) && /\b(points?|worth|earns?|valuable)\b/.test(t)) {
      const top = this.tools.listAllItems()[0];
      return `The ${top.label} earns the most: ${top.points} points. Metal items are worth about twice as much as plastic.`;
    }
    if (/\b(least|lowest|fewest|min(imum)?)\b/.test(t) && /\b(points?|worth|earns?)\b/.test(t)) {
      const low = this.tools.listAllItems().at(-1);
      return `The ${low.label} earns the fewest: ${low.points} points.`;
    }
    if (/\bwhat (can|do) (i|you) recycle\b|\bwhich items\b|\b(list|all) (the )?items\b|\bwhat (items|things)\b|\bwhat do you accept\b/.test(t)) {
      return this.#allItems();
    }

    return this.#bestMatch(q, t);
  }

  /**
   * For support tickets: the help article that clearly matches the message, or null.
   * Stricter than chat (a ticket is long, so a word or two in common isn't enough).
   */
  helpArticleFor(text) {
    const qWords = words(text);
    if (!qWords.length) return null;
    const scored = this.tools
      .allHelpArticles()
      .map((a) => ({ ...a, score: 2 * overlap(qWords, words(a.question)) + overlap(qWords, words(a.answer)) }))
      .sort((a, b) => b.score - a.score);
    const best = scored[0];
    return best && best.score >= 4 && best.score >= 2 * (scored[1]?.score ?? 0) - 1 ? best : null;
  }

  /** Compares the question with every item and help article, and answers from the closer one. */
  #bestMatch(q, t) {
    const qWords = words(q);
    if (!qWords.length) return LocalAgentService.#fallback();

    const items = this.tools.listAllItems().map((i) => ({ ...i, score: overlap(qWords, words(`${i.label} ${i.material}`)) }));
    const itemScore = Math.max(0, ...items.map((i) => i.score));

    const articles = this.tools.allHelpArticles().map((a) => ({ ...a, score: 2 * overlap(qWords, words(a.question)) + overlap(qWords, words(a.answer)) }));
    const help = articles.sort((a, b) => b.score - a.score)[0];
    const helpScore = help?.score ?? 0;

    const asksPoints = /\b(points?|worth|earns?|how much)\b/.test(t);
    if (itemScore > 0 && (asksPoints || 2 * itemScore >= helpScore)) {
      const best = items.filter((i) => i.score === itemScore);
      if (best.length === 1) return `${/^[aeiou]/i.test(best[0].label) ? "An" : "A"} ${best[0].label} earns ${best[0].points} points.`;
      const shown = best.slice(0, 4).map((i) => `${i.label}: ${i.points}`);
      return `Here's what matches: ${list(shown)} points.${best.length > 4 ? " Ask about a size to narrow it down." : ""}`;
    }
    if (helpScore >= 2) return { reply: help.answer, sources: help.slug ? [{ slug: help.slug, title: help.question }] : [] };
    return LocalAgentService.#fallback();
  }

  #myPoints(user) {
    const me = this.tools.myPoints(user);
    if (!me) return "Sign in to see your points.";
    return `You have ${me.points} points and have recycled ${me.itemsRecycled} item${me.itemsRecycled === 1 ? "" : "s"}.`;
  }

  #myRank(user) {
    const rank = this.tools.myRank(user);
    if (!rank) return "Sign in to see your place on the leaderboard.";
    return `You're #${rank.rank} of ${rank.of} on the leaderboard with ${rank.points} points.`;
  }

  #rewardsFor(amount, user) {
    if (amount == null) {
      const me = this.tools.myPoints(user);
      if (!me) return "Sign in so I can check your points, or ask \"What can I get for 100 points?\"";
      amount = me.points;
    }
    const ok = this.tools.listRewards().filter((r) => r.cost <= amount);
    if (!ok.length) {
      const cheapest = this.tools.listRewards()[0];
      return `${amount} points isn't enough yet. The cheapest reward is ${cheapest.name} for ${cheapest.cost} points.`;
    }
    return `With ${amount} points you can get: ${list(ok.map((r) => `${r.name} (${r.cost})`))}. You can redeem a reward again whenever you have enough points.`;
  }

  #allRewards() {
    const r = this.tools.listRewards();
    return `Rewards: ${list(r.map((x) => `${x.name} from ${x.partner} (${x.cost} points)`))}.`;
  }

  #allItems() {
    const groups = {};
    for (const i of this.tools.listAllItems()) (groups[i.material] ??= []).push(`${i.label} (${i.points})`);
    return `You can recycle: ${Object.entries(groups).map(([m, arr]) => `${m}: ${arr.join(", ")}`).join("; ")}.`;
  }

  static #fallback() {
    return "I can only help with WasteWise: what you can recycle, how many points items earn, rewards, and scanning. Try \"How many points is a glass bottle?\"";
  }
}

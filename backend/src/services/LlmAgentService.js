// Offline AI helper: a language model (Qwen3-VL 8B; text-only Qwen3 8B as a backup) running on this computer through llama.cpp's llama-server.
// No internet. The model writes the answer, but every fact comes from the database:
//   1. read the live facts with AgentTools: items, rewards, the list of help articles, the full text of the
//      articles that best match the question, and the signed-in user's points and rank
//   2. send them to the model with strict instructions to answer only from them, and to name the article it used
//   3. if the model isn't running or fails, the rule-based LocalAgentService answers instead
// So the helper always works, it answers from the Help Center, and it can never invent points or change anything.
import { LocalAgentService } from "./LocalAgentService.js";
import { words } from "./textMatch.js";

const INSTRUCTIONS = `You are WasteWise Helper, the assistant on the WasteWise recycling-rewards website (Cairo, Egypt).
Users scan recyclable items with the camera, earn points, climb the leaderboard and redeem rewards.

Rules:
- Use ONLY the FACTS below for points, items, rewards, ranks, rules and how the site works. Never invent numbers, items, rewards, features or policies.
- The HELP ARTICLES are the official answers. Prefer them, and keep to what they say.
- If the facts don't answer the question, say you don't know and suggest sending a message from the Contact page.
- You cannot scan, redeem, or change points. If asked to, say that is done on the Scan or Rewards page.
- You ONLY help with WasteWise and recycling. For any other topic (general knowledge, maths, coding, news, homework, jokes…), even an easy one,
  do not answer it: reply that you can only help with WasteWise and recycling, and suggest a question you can answer.
- Reply in the user's language (English or Arabic). 1-4 short sentences, plain text, no headings or tables.
- If your answer is based on a help article, add one last line exactly like this: SOURCE: <article-id>
  (use the id in square brackets from the article list; at most two ids, separated by commas). Otherwise add no SOURCE line.`;

const MAX_HISTORY = 8;
const RETRY_AFTER_MS = 30_000; // after a failure, use the rule-based helper for a while instead of waiting again
// The model usually puts "SOURCE: id" on its own line, but sometimes at the end of the last sentence.
const SOURCE_LINE = /\(?\bSOURCES?\s*[:：]\s*([^\n]*?)\)?\s*$/i;

export class LlmAgentService {
  /** url: llama-server address, e.g. http://127.0.0.1:8081. fallback: the rule-based helper. */
  constructor({ agentTools, url, fallback, timeoutMs = 60_000, fetchImpl = fetch, warmUp = false }) {
    this.tools = agentTools;
    this.url = url.replace(/\/+$/, "");
    this.fallback = fallback ?? new LocalAgentService({ agentTools });
    this.timeoutMs = timeoutMs;
    this.fetch = fetchImpl;
    this.downUntil = 0;
    if (warmUp) this.#warmUpWhenReady();
  }

  /** messages: [{ role: "user" | "assistant", text }], user: signed-in user or null → reply text */
  async ask(messages, user = null) {
    return (await this.answer(messages, user)).reply;
  }

  /** Like ask, plus the help articles the answer came from: { reply, sources: [{ slug, title }] }. */
  async answer(messages, user = null) {
    if (Date.now() >= this.downUntil) {
      try {
        const out = await this.#complete(messages, user);
        if (out.reply) return out;
      } catch (err) {
        this.downUntil = Date.now() + RETRY_AFTER_MS;
        if (err.name !== "TimeoutError" && err.cause?.code !== "ECONNREFUSED") console.warn("AI helper model failed:", err.message);
      }
    }
    if (this.fallback.answer) return this.fallback.answer(messages, user);
    return { reply: await this.fallback.ask(messages, user), sources: [] };
  }

  /** Is llama-server up with its model loaded? */
  async isReady() {
    try {
      const res = await this.fetch(`${this.url}/health`, { signal: AbortSignal.timeout(1500) });
      return res.ok;
    } catch {
      return false;
    }
  }

  /**
   * The facts the model must answer from, read fresh from the database for every question.
   * The part that's the same for everyone comes first, so llama-server can reuse it from its cache.
   */
  facts(user, question = "", matches = question ? this.tools.relevantArticles(question, 3) : []) {
    const t = this.tools;
    const lines = ["FACTS", "", "Recyclable items (points each):"];
    for (const i of t.listAllItems()) lines.push(`- ${i.label} (${i.material}): ${i.points} points`);
    lines.push("Items not on this list (food waste, wrappers, styrofoam, electronics…) are not accepted and earn no points.");
    lines.push("Metal items earn about twice as much as plastic ones of a similar size.");
    const rewards = t.listRewards();
    lines.push("", "Rewards (cost in points; a reward can be redeemed again whenever the user has enough points):");
    for (const r of rewards) lines.push(`- ${r.name} from ${r.partner}: ${r.cost} points`);

    lines.push("", "HELP ARTICLES (id in square brackets: title — summary):");
    for (const a of t.allHelpArticles()) lines.push(`- [${a.slug}] ${a.question} — ${a.answer}`);

    if (matches.length) {
      lines.push("", "FULL TEXT OF THE ARTICLES THAT MATCH THIS QUESTION:");
      for (const a of matches) lines.push(`[${a.slug}] ${a.question}\n${a.body}`, "");
    }

    lines.push("", "The person asking:");
    const me = t.myPoints(user);
    if (!me) {
      lines.push("Not signed in, so their points and rank are unknown. If they ask, tell them to sign in.");
    } else {
      const rank = t.myRank(user);
      lines.push(`Signed in as ${user.name ?? "a user"}. Points: ${me.points}. Items recycled: ${me.itemsRecycled}.`);
      if (rank) lines.push(`Leaderboard place: #${rank.rank} of ${rank.of}.`);
      // Worked out here, not by the model: small models slip on arithmetic.
      const affordable = rewards.filter((r) => r.cost <= me.points);
      const next = rewards.find((r) => r.cost > me.points);
      lines.push(
        affordable.length
          ? `Rewards they can afford now (${affordable.length}): ${affordable.map((r) => `${r.name} (${r.cost})`).join(", ")}.`
          : "They can't afford any reward yet.",
      );
      if (next) lines.push(`Next reward: ${next.name} (${next.cost}), ${next.cost - me.points} more points needed.`);
    }
    return lines.join("\n");
  }

  /**
   * Once the model is up, ask it one question so it has already read the facts (everything except the
   * matching articles and the user's own numbers stays cached). Without this, the first visitor waits for
   * that reading: about 1 s on a graphics card, 30+ s on the processor alone.
   */
  async #warmUpWhenReady() {
    for (let i = 0; i < 150; i++) {
      if (await this.isReady()) {
        try {
          await this.#complete([{ role: "user", text: "Hi" }], null, 180_000);
        } catch {
          // Not fatal: the first question is just slower.
        }
        return;
      }
      await new Promise((r) => setTimeout(r, 2000).unref());
    }
  }

  async #complete(messages, user, timeoutMs = this.timeoutMs) {
    const history = messages
      .slice(-MAX_HISTORY)
      .filter((m) => typeof m?.text === "string" && m.text.trim())
      .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.text.slice(0, 1000) }));
    const question = [...history].reverse().find((m) => m.role === "user")?.content ?? "";
    const matches = question ? this.tools.relevantArticles(question, 3) : [];

    const res = await this.fetch(`${this.url}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        messages: [{ role: "system", content: `${INSTRUCTIONS}\n\n${this.facts(user, question, matches)}` }, ...history],
        temperature: 0.3,
        top_p: 0.8,
        max_tokens: 350,
        cache_prompt: true,
        chat_template_kwargs: { enable_thinking: false }, // Qwen3: answer directly, no hidden reasoning
      }),
    });
    if (!res.ok) throw new Error(`llama-server answered ${res.status}`);
    const data = await res.json();
    let text = String(data.choices?.[0]?.message?.content ?? "")
      .replace(/<think>[\s\S]*?<\/think>/g, "")
      .replace(/\*\*/g, "")
      .trim();

    // "SOURCE: how-to-scan" → a link under the answer. The model sometimes names a loosely related article, so
    // only articles the search also found for this question count; otherwise the best match is linked instead.
    let sources = [];
    const m = text.match(SOURCE_LINE);
    if (m) {
      text = text.slice(0, m.index).trim();
      const cited = m[1].split(/[,\s]+/).map((s) => s.replace(/[\[\]<>.`'"]/g, "").trim().toLowerCase());
      sources = matches.filter((a) => cited.includes(a.slug));
      if (!sources.length) {
        // Not among the search results: keep the model's choice if its title shares a word with the question,
        // otherwise link the best search result.
        const q = new Set(words(question));
        const fits = this.tools.allHelpArticles().filter((a) => cited.includes(a.slug) && words(a.question).some((w) => q.has(w)));
        sources = fits.length ? fits : matches.slice(0, 1);
      }
      sources = sources.map((a) => ({ slug: a.slug, title: a.question }));
    }
    // A slug the model copied into the text itself reads badly: drop "[slug]" leftovers.
    text = text.replace(/\s*\[[a-z0-9]+(?:-[a-z0-9]+)+\]/g, "").trim();
    return { reply: text, sources: sources.slice(0, 2) };
  }
}

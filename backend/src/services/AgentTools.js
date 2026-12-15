// The read-only lookups the WasteWise Helper can use. Shared by the offline helper and the Gemini helper.
// None of them can change data, so the helper can never add points or redeem anything.
import { rankArticles } from "./textMatch.js";
export class AgentTools {
  constructor({ catalogModel, rewardModel, userModel, scanModel, helpArticleModel }) {
    this.catalogModel = catalogModel;
    this.rewardModel = rewardModel;
    this.userModel = userModel;
    this.scanModel = scanModel;
    this.helpArticleModel = helpArticleModel;
  }

  /** Items matching words in query, best first. */
  searchItems(query, limit = 5) {
    return this.catalogModel.search(query, limit);
  }

  /** Every item, highest points first. */
  listAllItems() {
    return this.catalogModel.findAll().map((c) => ({ label: c.label, material: c.material, size: c.size, points: c.points }));
  }

  /** Every reward, cheapest first. */
  listRewards() {
    return this.rewardModel.findAll().map((r) => ({ id: r.id, name: r.name, partner: r.partner, cost: r.cost })).sort((a, b) => a.cost - b.cost);
  }

  /** The signed-in user's balance, or null for a guest. */
  myPoints(user) {
    if (!user) return null;
    return { points: this.userModel.findById(user.id)?.points ?? 0, itemsRecycled: this.scanModel.countByUser(user.id) };
  }

  /** The signed-in user's place on the leaderboard, or null for a guest. */
  myRank(user) {
    if (!user) return null;
    const board = this.userModel.leaderboard(user.id);
    const me = board.find((r) => r.isMe);
    return me ? { rank: me.rank, of: board.length, points: me.points } : null;
  }

  /** Help articles matching words in query, best first. */
  searchHelp(query, limit = 2) {
    return this.helpArticleModel.search(query, limit);
  }

  allHelpArticles() {
    return this.helpArticleModel.findAll();
  }

  /** The help articles (full text) that best match a question, best first. */
  relevantArticles(question, limit = 3) {
    return rankArticles(question, this.helpArticleModel.findAll(), { limit }).map((r) => r.article);
  }
}

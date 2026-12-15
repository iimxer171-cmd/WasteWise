import { Database } from "../config/database.js";
import { keywordSearch } from "./keywordSearch.js";

// Help Center topics, in the order the Contact page shows them.
export const HELP_CATEGORIES = [
  { key: "getting-started", title: "Getting started", description: "What WasteWise is and how to begin" },
  { key: "scanning", title: "Scanning items", description: "Taking photos, picking items, camera problems" },
  { key: "points-rewards", title: "Points & rewards", description: "Points per item, rewards, rank, achievements" },
  { key: "account", title: "Your account", description: "Signing in and keeping your account safe" },
  { key: "recycling", title: "Recycling tips", description: "Preparing items and what can't be recycled" },
  { key: "support", title: "Tickets & support", description: "Messages to the team and the AI helper" },
];
const ORDER = `CASE category ${HELP_CATEGORIES.map((c, i) => `WHEN '${c.key}' THEN ${i}`).join(" ")} ELSE 99 END, position, id`;

/** Help Center articles; the AI helpers answer from them too (table: help_articles). */
export class HelpArticleModel {
  constructor(db = Database.getInstance()) {
    this.db = db;
  }

  /** Every article with its full text, in Help Center order. question = title, answer = summary. */
  findAll() {
    return this.db.prepare(`SELECT slug, category, question, answer, body FROM help_articles ORDER BY ${ORDER}`).all();
  }

  /** Titles and summaries only (for lists). */
  list() {
    return this.db.prepare(`SELECT slug, category, question AS title, answer AS summary FROM help_articles ORDER BY ${ORDER}`).all();
  }

  findBySlug(slug) {
    return this.db.prepare("SELECT slug, category, question AS title, answer AS summary, body FROM help_articles WHERE slug = ?").get(String(slug));
  }

  /** Other articles in the same topic. */
  related(slug, category, limit = 4) {
    return this.db
      .prepare("SELECT slug, category, question AS title, answer AS summary FROM help_articles WHERE category = ? AND slug <> ? ORDER BY position, id LIMIT ?")
      .all(category, slug, limit);
  }

  search(query, limit = 2) {
    return keywordSearch(this.db, {
      table: "help_articles",
      columns: ["question", "answer", "body"],
      select: "slug, question, answer",
      query,
      limit,
    });
  }
}

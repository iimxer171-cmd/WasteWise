import { Database } from "../config/database.js";

/** Rewards in the store (table: rewards) and the ones a user redeemed (table: redemptions). */
export class RewardModel {
  constructor(db = Database.getInstance()) {
    this.db = db;
  }

  findAll() {
    return this.db.prepare("SELECT id, name, partner, cost, icon FROM rewards ORDER BY rowid").all();
  }

  findById(id) {
    return this.db.prepare("SELECT id, name, partner, cost, icon FROM rewards WHERE id = ?").get(id);
  }

  /** Ids of the rewards this user has redeemed, once per redemption (a reward redeemed twice appears twice). */
  redeemedIds(userId) {
    return this.db.prepare("SELECT reward_id FROM redemptions WHERE user_id = ?").all(userId).map((r) => r.reward_id);
  }

  /** Everything this user redeemed, newest first, with each reward's name, partner and icon (My rewards page). */
  listForUser(userId) {
    return this.db
      .prepare(
        `SELECT r.id, r.reward_id AS rewardId, w.name, w.partner, w.icon, r.code, r.ticket_id AS ticketId, r.cost, r.created_at AS redeemedAt
           FROM redemptions r JOIN rewards w ON w.id = r.reward_id
          WHERE r.user_id = ? ORDER BY r.created_at DESC, r.id DESC`,
      )
      .all(userId);
  }

  recordRedemption({ userId, rewardId, code, ticketId, cost }) {
    this.db
      .prepare("INSERT INTO redemptions (user_id, reward_id, code, ticket_id, cost, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .run(userId, rewardId, code, ticketId, cost, Date.now());
  }
}

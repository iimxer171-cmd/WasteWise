import { Database } from "../config/database.js";

/** Signed-in browsers (table: sessions). Stores only a hash of each token. */
export class SessionModel {
  constructor(db = Database.getInstance()) {
    this.db = db;
  }

  create(tokenHash, userId, expiresAt) {
    this.db.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").run(tokenHash, userId, Date.now(), expiresAt);
  }

  /** The user id for a live session, or undefined. */
  findUserId(tokenHash) {
    return this.db.prepare("SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?").get(tokenHash, Date.now())?.user_id;
  }

  delete(tokenHash) {
    this.db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
  }

  deleteExpired() {
    this.db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
  }
}

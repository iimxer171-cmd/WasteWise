import { Database } from "../config/database.js";

/** Accounts and their points balance (table: users). */
export class UserModel {
  constructor(db = Database.getInstance()) {
    this.db = db;
  }

  findById(id) {
    return this.db.prepare("SELECT id, name, email, city, points, role, created_at FROM users WHERE id = ?").get(id);
  }

  /** Includes password_hash: only for signing in. */
  findByEmailWithPassword(email) {
    return this.db.prepare("SELECT id, name, email, password_hash FROM users WHERE email = ?").get(email);
  }

  emailExists(email) {
    return !!this.db.prepare("SELECT 1 FROM users WHERE email = ?").get(email);
  }

  /** @returns the new user's id */
  create({ name, email, passwordHash, city }) {
    const r = this.db
      .prepare("INSERT INTO users (name, email, password_hash, city, points) VALUES (?, ?, ?, ?, 0)")
      .run(name, email, passwordHash, city);
    return Number(r.lastInsertRowid);
  }

  addPoints(id, amount) {
    this.db.prepare("UPDATE users SET points = points + ? WHERE id = ?").run(amount, id);
  }

  deductPoints(id, amount) {
    this.db.prepare("UPDATE users SET points = points - ? WHERE id = ?").run(amount, id);
  }

  /** Everyone ranked by points, highest first (support staff aren't ranked). isMe marks the signed-in user, if any. */
  leaderboard(currentUserId = null) {
    return this.db
      .prepare("SELECT id, name, city, points FROM users WHERE role = 'user' ORDER BY points DESC, id ASC")
      .all()
      .map((r, i) => ({ rank: i + 1, name: r.name, city: r.city, points: r.points, isMe: r.id === currentUserId }));
  }

  /** Public shape of a user. */
  static toDto(u) {
    return u && { id: u.id, name: u.name, email: u.email, city: u.city, role: u.role ?? "user" };
  }
}

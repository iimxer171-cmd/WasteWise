import { Database } from "../config/database.js";

/** Support tickets (table: contact_messages) and their conversation (table: ticket_replies). */
export class TicketModel {
  constructor(db = Database.getInstance()) {
    this.db = db;
  }

  /** @returns the new ticket's row id */
  create({ ticketId, userId, name, email, subject, message }) {
    const now = Date.now();
    const r = this.db
      .prepare(
        "INSERT INTO contact_messages (ticket_id, user_id, name, email, subject, message, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?)",
      )
      .run(ticketId, userId ?? null, name, email, subject || null, message, now, now);
    return Number(r.lastInsertRowid);
  }

  findByTicketId(ticketId) {
    return this.db.prepare("SELECT * FROM contact_messages WHERE ticket_id = ?").get(ticketId);
  }

  /** A user's tickets: sent while signed in, or sent as a guest with the same email. Newest activity first. */
  listForUser(userId, email) {
    return this.db
      .prepare(
        `SELECT t.*,
           (SELECT COUNT(*) FROM ticket_replies r WHERE r.ticket_ref = t.id AND r.seen_by_user = 0 AND r.author_type != 'user') AS unread,
           (SELECT COUNT(*) FROM ticket_replies r WHERE r.ticket_ref = t.id) AS replies
         FROM contact_messages t
         WHERE t.user_id = ? OR (t.user_id IS NULL AND t.email = ? COLLATE NOCASE)
         ORDER BY COALESCE(t.updated_at, t.created_at) DESC`,
      )
      .all(userId, email ?? "");
  }

  /** All tickets for the support inbox, optionally by status. Waiting-for-staff first, then newest. */
  listAll(status = null) {
    const where = status ? "WHERE t.status = ?" : "";
    return this.db
      .prepare(
        `SELECT t.*, (SELECT COUNT(*) FROM ticket_replies r WHERE r.ticket_ref = t.id) AS replies
         FROM contact_messages t ${where}
         ORDER BY CASE t.status WHEN 'open' THEN 0 WHEN 'answered' THEN 1 ELSE 2 END, COALESCE(t.updated_at, t.created_at) DESC`,
      )
      .all(...(status ? [status] : []));
  }

  countByStatus() {
    const rows = this.db.prepare("SELECT status, COUNT(*) AS n FROM contact_messages GROUP BY status").all();
    return Object.fromEntries(rows.map((r) => [r.status, r.n]));
  }

  replies(ticketRef) {
    return this.db.prepare("SELECT * FROM ticket_replies WHERE ticket_ref = ? ORDER BY created_at, id").all(ticketRef);
  }

  addReply({ ticketRef, authorType, authorName, body }) {
    const now = Date.now();
    this.db
      .prepare("INSERT INTO ticket_replies (ticket_ref, author_type, author_name, body, seen_by_user, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .run(ticketRef, authorType, authorName, body, authorType === "user" ? 1 : 0, now);
    this.db.prepare("UPDATE contact_messages SET updated_at = ? WHERE id = ?").run(now, ticketRef);
  }

  setStatus(ticketRef, status) {
    this.db.prepare("UPDATE contact_messages SET status = ?, updated_at = ? WHERE id = ?").run(status, Date.now(), ticketRef);
  }

  markSeenByUser(ticketRef) {
    this.db.prepare("UPDATE ticket_replies SET seen_by_user = 1 WHERE ticket_ref = ? AND seen_by_user = 0").run(ticketRef);
  }

  /** How many replies from support (or the helper) the user hasn't opened yet, across all their tickets. */
  unreadForUser(userId, email) {
    return this.db
      .prepare(
        `SELECT COUNT(*) AS n FROM ticket_replies r JOIN contact_messages t ON t.id = r.ticket_ref
         WHERE r.seen_by_user = 0 AND r.author_type != 'user'
           AND (t.user_id = ? OR (t.user_id IS NULL AND t.email = ? COLLATE NOCASE))`,
      )
      .get(userId, email ?? "").n;
  }
}

// Support tickets: created from the Contact page, answered inside the website (no email: it runs offline).
//
// - Every new ticket gets an instant reply from the WasteWise Helper: the matching help article if there is one,
//   otherwise an acknowledgement saying the team will answer here.
// - Staff (role 'staff') see every ticket in the Support inbox and reply; the sender sees replies under
//   "My tickets" with an unread badge. The sender can reply back, and either side can close the ticket.
import { randomInt } from "node:crypto";
import { AppError } from "../errors/AppError.js";

const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BOT_NAME = "WasteWise Helper";

export class SupportService {
  constructor({ ticketModel, agentService }) {
    this.ticketModel = ticketModel;
    this.agentService = agentService;
  }

  /** @returns the new ticket (public shape) */
  create(user, body) {
    const name = clean(body?.name, 100) || user?.name || "";
    const email = clean(body?.email, 255) || user?.email || "";
    const subject = clean(body?.subject, 150);
    const message = clean(body?.message, 2000);
    if (!name || !message || !EMAIL.test(email)) {
      throw new AppError("Please enter your name, a valid email and a message.", 400);
    }

    const ticketId = `WW-TKT-${randomInt(100000, 1000000)}`;
    const ref = this.ticketModel.create({ ticketId, userId: user?.id ?? null, name, email, subject, message });

    const article = this.agentService?.helpArticleFor?.(`${subject} ${message}`);
    const firstName = name.split(/\s+/)[0];
    const reply = article
      ? `Hi ${firstName}, this may answer your question right away:\n\n${article.answer}\n\nFull article: "${article.question}" /help/${article.slug}\n\nIf it doesn't, our support team will reply here.`
      : `Hi ${firstName}, thanks for your message. Ticket ${ticketId} is with our support team, and their reply will appear here. You'll see a notification on the site when it does.`;
    this.ticketModel.addReply({ ticketRef: ref, authorType: "bot", authorName: BOT_NAME, body: reply });

    console.info(`[support] new ticket ${ticketId} from ${email}`);
    return this.#view(this.ticketModel.findByTicketId(ticketId), user);
  }

  listMine(user) {
    return this.ticketModel.listForUser(user.id, user.email).map((t) => ({ ...SupportService.#summary(t), unread: t.unread }));
  }

  /** Support inbox (staff only). */
  inbox(status) {
    const valid = ["open", "answered", "closed"].includes(status) ? status : null;
    return { tickets: this.ticketModel.listAll(valid).map(SupportService.#summary), counts: this.ticketModel.countByStatus() };
  }

  /** One ticket with its conversation. Opening it as the sender marks support's replies as read. */
  get(user, ticketId) {
    const t = this.#authorised(user, ticketId);
    if (!SupportService.#isStaff(user)) this.ticketModel.markSeenByUser(t.id);
    return this.#view(t, user);
  }

  reply(user, ticketId, body) {
    const t = this.#authorised(user, ticketId);
    const text = clean(body, 2000);
    if (!text) throw new AppError("Write a reply first.", 400);
    if (t.status === "closed") throw new AppError("This ticket is closed. Send a new message from the Contact page.", 409);

    const staff = SupportService.#isStaff(user);
    this.ticketModel.addReply({ ticketRef: t.id, authorType: staff ? "staff" : "user", authorName: user.name, body: text });
    this.ticketModel.setStatus(t.id, staff ? "answered" : "open"); // staff answered → waiting on sender, and back
    return this.get(user, ticketId);
  }

  close(user, ticketId) {
    const t = this.#authorised(user, ticketId);
    this.ticketModel.setStatus(t.id, "closed");
    return this.get(user, ticketId);
  }

  unreadCount(user) {
    return user && !SupportService.#isStaff(user) ? this.ticketModel.unreadForUser(user.id, user.email) : 0;
  }

  /** The ticket, if this user may see it (its sender, matched by account or email, or staff). */
  #authorised(user, ticketId) {
    const t = typeof ticketId === "string" ? this.ticketModel.findByTicketId(ticketId) : null;
    const mine = t && user && (t.user_id === user.id || (t.user_id == null && t.email.toLowerCase() === String(user.email).toLowerCase()));
    if (!t || !(mine || SupportService.#isStaff(user))) throw new AppError("Ticket not found.", 404);
    return t;
  }

  #view(t, user) {
    return {
      ...SupportService.#summary(t),
      message: t.message,
      canReply: t.status !== "closed",
      viewerIsStaff: SupportService.#isStaff(user),
      replies: this.ticketModel.replies(t.id).map((r) => ({
        id: r.id,
        authorType: r.author_type,
        authorName: r.author_name,
        body: r.body,
        createdAt: r.created_at,
      })),
    };
  }

  static #summary(t) {
    return {
      ticketId: t.ticket_id,
      name: t.name,
      email: t.email,
      subject: t.subject || "(no subject)",
      status: t.status,
      createdAt: t.created_at,
      updatedAt: t.updated_at ?? t.created_at,
      replies: t.replies,
    };
  }

  static #isStaff(user) {
    return user?.role === "staff";
  }
}

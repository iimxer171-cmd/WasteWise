/**
 * Contact & support module:
 *   POST /api/contact                    send a message (creates a ticket; guests too)
 *   GET  /api/tickets                    my tickets                    (signed in)
 *   GET  /api/tickets/unread             unread replies count           (signed in)
 *   GET  /api/tickets/:ticketId          one ticket with its replies    (its sender or staff)
 *   POST /api/tickets/:ticketId/replies  reply                          (its sender or staff)
 *   POST /api/tickets/:ticketId/close    close                          (its sender or staff)
 *   GET  /api/support/tickets?status=    the support inbox              (staff)
 */
export class SupportController {
  constructor({ supportService }) {
    this.supportService = supportService;
  }

  send = (req, res) => {
    const ticket = this.supportService.create(req.user, req.body);
    res.status(201).json({ ticket, to: ticket.email, ticketId: ticket.ticketId, subject: ticket.subject, sentAt: new Date(ticket.createdAt).toISOString() });
  };

  mine = (req, res) => res.json(this.supportService.listMine(req.user));

  unread = (req, res) => res.json({ unread: this.supportService.unreadCount(req.user) });

  get = (req, res) => res.json(this.supportService.get(req.user, req.params.ticketId));

  reply = (req, res) => res.json(this.supportService.reply(req.user, req.params.ticketId, req.body?.body));

  close = (req, res) => res.json(this.supportService.close(req.user, req.params.ticketId));

  inbox = (req, res) => res.json(this.supportService.inbox(req.query.status));
}

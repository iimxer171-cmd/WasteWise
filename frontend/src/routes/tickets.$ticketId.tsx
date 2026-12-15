import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RequireAuth } from "@/components/RequireAuth";
import { Message, StatusBadge, when } from "@/components/Tickets";
import { api, type Ticket } from "@/lib/api";
import { refreshUnread, useAppState } from "@/lib/store";
import { toast } from "sonner";

export const Route = createFileRoute("/tickets/$ticketId")({
  head: () => ({ meta: [{ title: "Ticket — WasteWise" }] }),
  component: () => (
    <RequireAuth what="see this ticket">
      <TicketPage />
    </RequireAuth>
  ),
});

function TicketPage() {
  const { ticketId } = Route.useParams();
  const { user } = useAppState();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .ticket(ticketId)
      .then((t) => {
        setTicket(t);
        void refreshUnread(); // opening it marks replies as read
      })
      .catch((e: Error) => setError(e.message));
  }, [ticketId]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    setBusy(true);
    try {
      setTicket(await api.replyToTicket(ticketId, draft));
      setDraft("");
      toast.success(ticket?.viewerIsStaff ? "Reply sent to the customer." : "Reply sent to support.");
    } catch (err) {
      toast.error("Not sent", { description: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function close() {
    try {
      setTicket(await api.closeTicket(ticketId));
      toast.success("Ticket closed.");
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  const back = ticket?.viewerIsStaff ? { to: "/support" as const, label: "Support inbox" } : { to: "/tickets" as const, label: "My tickets" };

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <Link to={back.to} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="w-4 h-4" /> {back.label}
      </Link>
      {error && <p className="text-destructive">{error}</p>}
      {!ticket && !error && <p className="text-muted-foreground">Loading…</p>}
      {ticket && (
        <>
          <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
            <div className="min-w-0">
              <h1 className="text-3xl font-bold break-words">{ticket.subject}</h1>
              <p className="text-sm text-muted-foreground mt-1">
                {ticket.ticketId} · from {ticket.name} &lt;{ticket.email}&gt; · {when(ticket.createdAt)}
              </p>
            </div>
            <StatusBadge status={ticket.status} />
          </div>

          <div className="space-y-4">
            <Message
              id={0}
              authorType="user"
              authorName={ticket.name}
              body={ticket.message}
              createdAt={ticket.createdAt}
              mine={!ticket.viewerIsStaff}
            />
            {ticket.replies.map((r) => (
              <Message key={r.id} {...r} mine={ticket.viewerIsStaff ? r.authorType === "staff" && r.authorName === user?.name : r.authorType === "user"} />
            ))}
          </div>

          {ticket.canReply ? (
            <form onSubmit={send} className="mt-8 glass-strong rounded-2xl p-4 space-y-3">
              <Textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={3}
                maxLength={2000}
                placeholder={ticket.viewerIsStaff ? "Write your answer to the customer…" : "Write a reply to support…"}
                className="bg-input/50 border-primary/20"
              />
              <div className="flex gap-3 justify-end flex-wrap">
                <Button type="button" variant="ghost" onClick={() => void close()}>
                  Close ticket
                </Button>
                <Button type="submit" disabled={busy || !draft.trim()} className="bg-gradient-eco text-primary-foreground shadow-neon">
                  <Send className="w-4 h-4 mr-2" />
                  {busy ? "Sending…" : "Send reply"}
                </Button>
              </div>
            </form>
          ) : (
            <p className="mt-8 text-sm text-muted-foreground text-center">
              This ticket is closed. <Link to="/contact" className="text-primary hover:underline">Send a new message</Link> if you need more help.
            </p>
          )}
        </>
      )}
    </div>
  );
}

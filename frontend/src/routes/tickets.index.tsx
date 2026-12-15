import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Inbox, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RequireAuth } from "@/components/RequireAuth";
import { TicketRow } from "@/components/Tickets";
import { api, type TicketSummary } from "@/lib/api";
import { refreshUnread } from "@/lib/store";

export const Route = createFileRoute("/tickets/")({
  head: () => ({ meta: [{ title: "My tickets — WasteWise" }] }),
  component: () => (
    <RequireAuth what="see your support tickets">
      <MyTickets />
    </RequireAuth>
  ),
});

function MyTickets() {
  const [tickets, setTickets] = useState<TicketSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.myTickets().then(setTickets).catch((e: Error) => setError(e.message));
    void refreshUnread();
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="mb-8 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-primary mb-2">Support</div>
          <h1 className="text-4xl font-bold">My tickets</h1>
          <p className="text-muted-foreground mt-2">Replies from the support team appear here.</p>
        </div>
        <Button asChild className="bg-gradient-eco text-primary-foreground shadow-neon">
          <Link to="/contact"><Mail className="w-4 h-4 mr-2" />New message</Link>
        </Button>
      </div>

      {error && <p className="text-destructive">{error}</p>}
      {!tickets && !error && <p className="text-muted-foreground">Loading…</p>}
      {tickets?.length === 0 && (
        <div className="glass rounded-2xl p-10 text-center">
          <Inbox className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <p className="font-semibold">No tickets yet</p>
          <p className="text-sm text-muted-foreground">Send a message from the Contact page and the reply will show up here.</p>
        </div>
      )}
      <div className="space-y-3">
        {tickets?.map((t) => <TicketRow key={t.ticketId} t={t} />)}
      </div>
    </div>
  );
}

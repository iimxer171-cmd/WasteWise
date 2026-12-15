import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Headset } from "lucide-react";
import { RequireAuth } from "@/components/RequireAuth";
import { TicketRow } from "@/components/Tickets";
import { api, type TicketStatus, type TicketSummary } from "@/lib/api";
import { useAppState } from "@/lib/store";

export const Route = createFileRoute("/support")({
  head: () => ({ meta: [{ title: "Support inbox — WasteWise" }] }),
  component: () => (
    <RequireAuth what="open the support inbox">
      <SupportInbox />
    </RequireAuth>
  ),
});

const FILTERS: { value: TicketStatus | undefined; label: string }[] = [
  { value: "open", label: "Waiting for us" },
  { value: "answered", label: "Answered" },
  { value: "closed", label: "Closed" },
  { value: undefined, label: "All" },
];

function SupportInbox() {
  const { user } = useAppState();
  const [filter, setFilter] = useState<TicketStatus | undefined>("open");
  const [data, setData] = useState<{ tickets: TicketSummary[]; counts: Partial<Record<TicketStatus, number>> } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== "staff") return;
    api.supportInbox(filter).then(setData).catch((e: Error) => setError(e.message));
  }, [filter, user?.role]);

  if (user?.role !== "staff") {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <Headset className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
        <h1 className="text-2xl font-bold mb-2">Support staff only</h1>
        <p className="text-muted-foreground">Sign in with the support account to answer tickets.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <div className="mb-6">
        <div className="text-xs font-mono uppercase tracking-widest text-primary mb-2">Support team</div>
        <h1 className="text-4xl font-bold">Support inbox</h1>
        <p className="text-muted-foreground mt-2">Messages from the Contact page. Open one to reply; the sender sees your answer under "My tickets".</p>
      </div>

      <div className="flex gap-2 flex-wrap mb-6" role="tablist">
        {FILTERS.map((f) => {
          const n = f.value ? data?.counts[f.value] : undefined;
          return (
            <button
              key={f.label}
              role="tab"
              aria-selected={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={`rounded-full px-4 py-2 text-sm font-medium border ${filter === f.value ? "bg-primary/15 text-primary border-primary/40" : "border-border text-muted-foreground hover:text-foreground"}`}
            >
              {f.label}
              {n ? ` (${n})` : ""}
            </button>
          );
        })}
      </div>

      {error && <p className="text-destructive">{error}</p>}
      {!data && !error && <p className="text-muted-foreground">Loading…</p>}
      {data?.tickets.length === 0 && <p className="glass rounded-2xl p-8 text-center text-muted-foreground">Nothing here.</p>}
      <div className="space-y-3">
        {data?.tickets.map((t) => <TicketRow key={t.ticketId} t={t} showSender />)}
      </div>
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { Bot, Headset, User as UserIcon } from "lucide-react";
import type { TicketReply, TicketStatus, TicketSummary } from "@/lib/api";

const STATUS: Record<TicketStatus, { label: string; className: string }> = {
  open: { label: "Waiting for support", className: "bg-accent/15 text-accent border-accent/30" },
  answered: { label: "Answered", className: "bg-primary/15 text-primary border-primary/30" },
  closed: { label: "Closed", className: "bg-muted text-muted-foreground border-border" },
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  const s = STATUS[status];
  return <span className={`inline-block shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${s.className}`}>{s.label}</span>;
}

export function when(ms: number) {
  const d = new Date(ms);
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString([], { day: "numeric", month: "short" });
}

/** One row in a ticket list. */
export function TicketRow({ t, showSender }: { t: TicketSummary; showSender?: boolean }) {
  return (
    <Link
      to="/tickets/$ticketId"
      params={{ ticketId: t.ticketId }}
      className="flex items-center gap-4 rounded-xl border border-border bg-secondary/30 px-4 py-3 hover:border-primary/40 hover:bg-primary/5"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-semibold truncate">{t.subject}</span>
          {!!t.unread && <span className="rounded-full bg-primary px-2 text-xs font-bold text-primary-foreground">{t.unread} new</span>}
        </div>
        <div className="text-xs text-muted-foreground truncate">
          {t.ticketId}
          {showSender ? ` · ${t.name} <${t.email}>` : ""} · updated {when(t.updatedAt)}
        </div>
      </div>
      <StatusBadge status={t.status} />
    </Link>
  );
}

/** Turns "/help/some-article" in a message into a link to that Help Center article. */
export function WithHelpLinks({ text }: { text: string }) {
  const parts = text.split(/(\/help\/[a-z0-9-]+)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^\/help\/[a-z0-9-]+$/.test(p) ? (
          <Link key={i} to="/help/$slug" params={{ slug: p.slice(6) }} className="text-primary font-semibold hover:underline">
            Read the article →
          </Link>
        ) : (
          p
        ),
      )}
    </>
  );
}

/** One message in a ticket's conversation. */
export function Message({ authorType, authorName, body, createdAt, mine }: TicketReply & { mine: boolean }) {
  const Icon = authorType === "bot" ? Bot : authorType === "staff" ? Headset : UserIcon;
  return (
    <div className={`flex gap-3 ${mine ? "flex-row-reverse text-right" : ""}`}>
      <div className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${authorType === "user" ? "bg-secondary" : "bg-gradient-eco text-primary-foreground"}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${mine ? "bg-primary/15 border border-primary/25" : "glass"}`}>
        <div className="mb-1 text-xs text-muted-foreground">
          <b className="text-foreground">{authorName}</b>
          {authorType === "bot" ? " · automatic answer" : authorType === "staff" ? " · support team" : ""} · {when(createdAt)}
        </div>
        <p className="whitespace-pre-line text-left text-sm" dir="auto">
          <WithHelpLinks text={body} />
        </p>
      </div>
    </div>
  );
}

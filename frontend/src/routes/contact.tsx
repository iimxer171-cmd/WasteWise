import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Mail, MapPin, Github, Search, Sparkles, ArrowRight, ScanLine, Gift, User, Recycle, LifeBuoy, Rocket, MessageSquare, FileText, ChevronRight,
} from "lucide-react";
import { useAppState, refreshUnread } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api, type ContactReceipt, type HelpArticleSummary, type HelpCategory, type ChatSource } from "@/lib/api";
import { searchArticles, askHelper } from "@/lib/helpSearch";
import { WithHelpLinks } from "@/components/Tickets";
import { toast } from "sonner";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Help Center & Contact — WasteWise" },
      { name: "description", content: "Answers to common questions, the AI helper, and a form to contact the WasteWise team." },
    ],
  }),
  component: Contact,
});


const TOPIC_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "getting-started": Rocket,
  scanning: ScanLine,
  "points-rewards": Gift,
  account: User,
  recycling: Recycle,
  support: LifeBuoy,
};

// Shown first, like a help center's "top articles".
const TOP_ARTICLES = ["how-to-scan", "why-pick-item", "redeem-reward", "points-per-item", "cant-sign-in", "support-tickets"];


type AiAnswer = { question: string; reply?: string; sources?: ChatSource[]; error?: string };

function Contact() {
  const { user } = useAppState();
  const location = useLocation();
  const [help, setHelp] = useState<{ categories: HelpCategory[]; articles: HelpArticleSummary[] } | null>(null);
  const [helpError, setHelpError] = useState("");
  const [tab, setTab] = useState("all");

  useEffect(() => {
    api.help().then(setHelp).catch((e: Error) => setHelpError(e.message));
  }, []);

  // /contact#ticket (from an article's "Contact us") scrolls to the form once the page has its content.
  useEffect(() => {
    if (location.hash === "ticket" && help) document.getElementById("ticket")?.scrollIntoView({ behavior: "smooth" });
  }, [location.hash, help]);

  const articles = help?.articles ?? [];
  const top = TOP_ARTICLES.map((s) => articles.find((a) => a.slug === s)).filter((a): a is HelpArticleSummary => !!a);
  const firstName = user?.name.split(" ")[0];

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      {/* ── Search ─────────────────────────────────────────────────────────── */}
      <section className="text-center pt-4 pb-10">
        <div className="text-xs font-mono uppercase tracking-widest text-primary mb-3">Help Center</div>
        <h1 className="text-4xl md:text-5xl font-bold">
          Hi{firstName ? ` ${firstName}` : ""}, how can we <span className="font-accent text-gradient pr-1">help?</span>
        </h1>
        <HelpSearch articles={articles} />
      </section>

      {/* ── Topics ─────────────────────────────────────────────────────────── */}
      <section>
        <div className="flex gap-6 overflow-x-auto border-b border-border mb-8 scrollbar-none" role="tablist">
          {[{ key: "all", title: "All topics" }, ...(help?.categories ?? [])].map((c) => (
            <button
              key={c.key}
              role="tab"
              aria-selected={tab === c.key}
              onClick={() => setTab(c.key)}
              className={`pb-3 -mb-px whitespace-nowrap text-sm font-semibold border-b-2 transition-colors ${
                tab === c.key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.title}
            </button>
          ))}
        </div>

        {helpError && <p className="text-destructive text-sm">Couldn't load the help articles: {helpError}</p>}
        {!help && !helpError && <p className="text-muted-foreground text-sm">Loading articles…</p>}

        {help && tab === "all" && (
          <>
            <h2 className="text-2xl font-bold mb-4">Top articles</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
              {top.map((a, i) => (
                <div key={a.slug} className="stagger" style={{ "--i": i } as React.CSSProperties}>
                  <ArticleCard article={a} />
                </div>
              ))}
            </div>

            <h2 className="text-2xl font-bold mb-4">Browse by topic</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {help.categories.map((c, ci) => {
                const Icon = TOPIC_ICONS[c.key] ?? FileText;
                const inTopic = articles.filter((a) => a.category === c.key);
                return (
                  <div key={c.key} className="group glass card-lift stagger rounded-2xl p-6 flex flex-col" style={{ "--i": ci + 3 } as React.CSSProperties}>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-xl bg-gradient-eco flex items-center justify-center shadow-neon shrink-0 transition-transform duration-[375ms] group-hover:rotate-6 group-hover:scale-110">
                        <Icon className="w-5 h-5 text-primary-foreground" />
                      </div>
                      <div>
                        <h3 className="font-bold leading-tight">{c.title}</h3>
                        <div className="text-xs text-muted-foreground">{inTopic.length} articles</div>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{c.description}</p>
                    <ul className="space-y-1.5 text-sm mb-4">
                      {inTopic.slice(0, 3).map((a) => (
                        <li key={a.slug}>
                          <Link to="/help/$slug" params={{ slug: a.slug }} className="hover:text-primary hover:underline">
                            {a.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <button onClick={() => setTab(c.key)} className="mt-auto text-sm font-semibold text-primary inline-flex items-center gap-1 hover:underline w-fit">
                      See all {inTopic.length} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {help && tab !== "all" && (
          <>
            <p className="text-muted-foreground mb-5">{help.categories.find((c) => c.key === tab)?.description}</p>
            <div className="grid sm:grid-cols-2 gap-4">
              {articles
                .filter((a) => a.category === tab)
                .map((a) => (
                  <ArticleCard key={a.slug} article={a} />
                ))}
            </div>
          </>
        )}
      </section>

      {/* ── Still need help? → ticket ──────────────────────────────────────── */}
      <section id="ticket" className="mt-16 scroll-mt-24">
        <h2 className="text-3xl font-bold">Still need help?</h2>
        <p className="text-muted-foreground mt-1 mb-6">Ask the AI helper, or send a message to the WasteWise team.</p>
        <div className="grid lg:grid-cols-5 gap-8">
          <TicketForm articles={articles} />
          <div className="lg:col-span-2 space-y-4">
            <button onClick={() => askHelper()} className="glass rounded-2xl p-5 w-full text-left flex items-start gap-4 hover:border-primary/50 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-gradient-eco flex items-center justify-center shadow-neon shrink-0">
                <Sparkles className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <div className="font-bold">Chat with the AI helper</div>
                <div className="text-sm text-muted-foreground">Answers in seconds, in English or Arabic, from these articles and your account. Works offline.</div>
              </div>
            </button>
            <Link to={user ? "/tickets" : "/login"} search={user ? undefined : { redirect: "/tickets" }} className="glass rounded-2xl p-5 flex items-start gap-4 hover:border-primary/50 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="font-bold">My tickets</div>
                <div className="text-sm text-muted-foreground">
                  {user ? "See replies from the team and continue a conversation." : "Sign in to see the team's replies to your messages."}
                </div>
              </div>
            </Link>
            <div className="glass rounded-2xl p-5 space-y-4">
              <Info icon={Mail} label="Email" value="support@wastewise.app" />
              <Info icon={MapPin} label="Based in" value="Cairo, Egypt" />
              <Info icon={Github} label="Open source" value="github.com/wastewise" />
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}

/** The big search box: matching articles appear as you type; Enter (or the AI row) asks the AI helper. */
function HelpSearch({ articles }: { articles: HelpArticleSummary[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [ai, setAi] = useState<AiAnswer | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const results = useMemo(() => searchArticles(query, articles, 5), [query, articles]);

  // Close the suggestions when clicking anywhere else.
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  async function askAi() {
    const question = query.trim();
    const stillLoading = ai !== null && ai.reply === undefined && !ai.error;
    if (!question || stillLoading) return;
    setOpen(false);
    setAi({ question });
    try {
      const r = await api.chat([{ role: "user", text: question }]);
      setAi({ question, reply: r.reply, sources: r.sources });
    } catch (e) {
      setAi({ question, error: (e as Error).message });
    }
  }

  return (
    <div className="max-w-2xl mx-auto mt-8 text-left">
      <div ref={boxRef} className="relative">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askAi();
          }}
          className="glass-strong rounded-full flex items-center gap-3 pl-6 pr-2 py-2 border border-primary/20 focus-within:border-primary/60 shadow-glow"
        >
          <Search className="w-5 h-5 text-muted-foreground shrink-0" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            maxLength={300}
            placeholder="Search how-tos and more, or ask a question"
            aria-label="Search the Help Center"
            className="flex-1 bg-transparent outline-none text-base py-2 min-w-0"
            dir="auto"
          />
          <button type="submit" disabled={!query.trim()} aria-label="Ask the AI helper" className="w-11 h-11 rounded-full bg-gradient-eco text-primary-foreground flex items-center justify-center shadow-neon disabled:opacity-50 shrink-0">
            <Sparkles className="w-5 h-5" />
          </button>
        </form>

        {open && query.trim() && (
          <div className="absolute z-20 left-0 right-0 mt-2 glass-strong rounded-2xl border border-border shadow-glow overflow-hidden">
            <button onClick={() => void askAi()} className="w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-primary/10 border-b border-border">
              <Sparkles className="w-4 h-4 text-primary shrink-0" />
              <span className="text-sm">
                Ask the AI helper: <span className="font-semibold" dir="auto">“{query.trim()}”</span>
              </span>
            </button>
            {results.length ? (
              results.map((a) => (
                <Link key={a.slug} to="/help/$slug" params={{ slug: a.slug }} className="flex items-start gap-3 px-5 py-3 hover:bg-primary/10">
                  <FileText className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                  <span>
                    <span className="block text-sm font-semibold">{a.title}</span>
                    <span className="block text-xs text-muted-foreground line-clamp-1">{a.summary}</span>
                  </span>
                </Link>
              ))
            ) : (
              <div className="px-5 py-3 text-sm text-muted-foreground">No articles match. Press Enter to ask the AI helper.</div>
            )}
          </div>
        )}
      </div>

      {ai && (
        <div className="glass rounded-2xl p-6 mt-6 border border-primary/30">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="font-bold text-gradient">WasteWise AI</span>
            <span className="text-xs text-muted-foreground">· answers from the Help Center, on this computer</span>
          </div>
          <p className="text-sm text-muted-foreground mb-2" dir="auto">{ai.question}</p>
          {ai.error ? (
            <p className="text-destructive text-sm">{ai.error}</p>
          ) : ai.reply === undefined ? (
            <p className="text-muted-foreground animate-pulse">Checking the articles…</p>
          ) : (
            <>
              <p className="whitespace-pre-line leading-relaxed" dir="auto">{ai.reply}</p>
              {!!ai.sources?.length && (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-muted-foreground">From the article:</span>
                  {ai.sources.map((s) => (
                    <Link key={s.slug} to="/help/$slug" params={{ slug: s.slug }} className="inline-flex items-center gap-1 rounded-full bg-primary/15 text-primary px-3 py-1 font-semibold hover:bg-primary/25">
                      <FileText className="w-3.5 h-3.5" /> {s.title}
                    </Link>
                  ))}
                </div>
              )}
              <div className="mt-4 text-xs text-muted-foreground">
                AI answers can be wrong.{" "}
                <a href="#ticket" className="text-primary hover:underline">Still need help? Send us a message</a>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

const EMPTY = { name: "", email: "", subject: "", message: "" };

/** The contact form: every message becomes a support ticket. Suggests articles while you type. */
function TicketForm({ articles }: { articles: HelpArticleSummary[] }) {
  const { user } = useAppState();
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<ContactReceipt | null>(null);

  // Signed in: fill in name and email for them (they can still change them).
  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email }));
  }, [user]);

  const typed = `${form.subject} ${form.message}`.trim();
  const suggestions = useMemo(() => (typed.length >= 8 ? searchArticles(typed, articles, 3) : []), [typed, articles]);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (sending) return;
        setSending(true);
        try {
          const r = await api.contact(form);
          setReceipt(r);
          toast.success("Message sent!", { description: `Ticket ${r.ticketId}. The reply will appear on the site.` });
          setForm({ ...EMPTY, name: user?.name ?? "", email: user?.email ?? "" });
          void refreshUnread();
        } catch (err) {
          toast.error("Message not sent", { description: (err as Error).message });
        } finally {
          setSending(false);
        }
      }}
      className="lg:col-span-3 glass-strong rounded-3xl p-8 space-y-4"
    >
      <h3 className="text-2xl font-bold">Send a message</h3>
      <p className="text-sm text-muted-foreground -mt-2">You'll get a ticket number and an instant answer; the team replies here on the site.</p>
      <div className="grid sm:grid-cols-2 gap-4">
        <Input required placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={100} className="bg-input/50 border-primary/20" />
        <Input required type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} maxLength={255} className="bg-input/50 border-primary/20" />
      </div>
      <Input placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} maxLength={150} className="bg-input/50 border-primary/20" dir="auto" />
      <Textarea required placeholder="How can we help?" rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} maxLength={2000} className="bg-input/50 border-primary/20" dir="auto" />

      {suggestions.length > 0 && !receipt && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="text-xs font-mono uppercase tracking-widest text-primary mb-2">These articles might answer it</div>
          <ul className="space-y-1.5">
            {suggestions.map((a) => (
              <li key={a.slug}>
                <Link to="/help/$slug" params={{ slug: a.slug }} className="text-sm font-semibold hover:text-primary inline-flex items-center gap-1">
                  {a.title} <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Button type="submit" disabled={sending} className="w-full bg-gradient-eco text-primary-foreground shadow-neon">
        {sending ? "Sending…" : "Send message"}
      </Button>

      {receipt && (
        <div className="mt-3 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm">
          <div className="font-bold text-primary mb-1">
            ✓ Message received — ticket <span className="font-mono">{receipt.ticketId}</span>
          </div>
          {receipt.ticket.replies[0] && (
            <p className="text-muted-foreground whitespace-pre-line mt-2">
              <WithHelpLinks text={receipt.ticket.replies[0].body} />
            </p>
          )}
          <div className="mt-3">
            {user ? (
              <Link to="/tickets/$ticketId" params={{ ticketId: receipt.ticketId }} className="text-primary font-semibold hover:underline">
                Open the ticket →
              </Link>
            ) : (
              <span className="text-muted-foreground">
                To see the team's reply,{" "}
                <Link to="/register" search={{ redirect: "/tickets" }} className="text-primary hover:underline">create an account</Link> or{" "}
                <Link to="/login" search={{ redirect: "/tickets" }} className="text-primary hover:underline">sign in</Link> with{" "}
                <span className="font-mono text-foreground">{receipt.to}</span>.
              </span>
            )}
          </div>
        </div>
      )}
    </form>
  );
}

function ArticleCard({ article }: { article: HelpArticleSummary }) {
  return (
    <Link to="/help/$slug" params={{ slug: article.slug }} className="glass card-lift rounded-2xl p-5 block group">
      <div className="font-bold group-hover:text-primary">{article.title}</div>
      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{article.summary}</p>
    </Link>
  );
}

function Info({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <div>
        <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
        <div className="font-semibold">{value}</div>
      </div>
    </div>
  );
}

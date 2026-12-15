import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { FileText, MessageCircle, Send, X } from "lucide-react";
import { api, type ChatSource } from "@/lib/api";

type Msg = { role: "user" | "assistant"; text: string; sources?: ChatSource[] };

const HELLO: Msg = { role: "assistant", text: "Hi! Ask me anything about WasteWise: scanning, points, rewards, your account or recycling. English or Arabic." };

const CLOSE_MS = 275; // must match the .chat-out animation in styles.css

export function ChatWidget() {
  // "closing" keeps the window on screen while its closing animation plays.
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const open = phase === "open";
  const closeTimer = useRef<number | undefined>(undefined);
  const setOpen = (want: boolean | ((was: boolean) => boolean)) => {
    setPhase((p) => {
      const isOpen = p === "open";
      const next = typeof want === "function" ? want(isOpen) : want;
      window.clearTimeout(closeTimer.current);
      if (next) return "open";
      if (p === "closed") return "closed";
      closeTimer.current = window.setTimeout(() => setPhase("closed"), CLOSE_MS);
      return "closing";
    });
  };
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);
  const [msgs, setMsgs] = useState<Msg[]>([HELLO]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const msgsRef = useRef(msgs);
  msgsRef.current = msgs;
  const busyRef = useRef(false);

  // Braces matter: newer browsers return a Promise from scrollIntoView, and React would treat it as a cleanup function.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, open]);

  async function ask(text: string) {
    if (!text || busyRef.current) return;
    const next: Msg[] = [...msgsRef.current, { role: "user", text }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    busyRef.current = true;
    try {
      // Skip the greeting; send only role and text.
      const r = await api.chat(next.slice(1).map(({ role, text }) => ({ role, text })));
      setMsgs([...next, { role: "assistant", text: r.reply, sources: r.sources }]);
    } catch (e) {
      setMsgs([...next, { role: "assistant", text: (e as Error).message || "The helper is unavailable." }]);
    } finally {
      setBusy(false);
      busyRef.current = false;
    }
  }

  // Other pages can open the chat, optionally with a question: askHelper() in lib/helpSearch.ts.
  useEffect(() => {
    const onAsk = (e: Event) => {
      setOpen(true);
      const text = (e as CustomEvent<{ text?: string }>).detail?.text?.trim();
      if (text) void ask(text);
    };
    window.addEventListener("ww:ask", onAsk);
    return () => window.removeEventListener("ww:ask", onAsk);
  }, []);

  return (
    // Phones: above the bottom tab bar; the open chat takes the width of the screen.
    <div className="fixed z-50 right-3 md:right-5 bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-5">
      {phase !== "closed" && (
        <div
          className={`glass-strong bg-background/95 backdrop-blur-xl border border-border rounded-2xl w-[calc(100vw-24px)] sm:w-[380px] h-[min(500px,calc(100dvh-12rem))] mb-3 flex flex-col shadow-glow origin-bottom-right ${
            phase === "closing" ? "chat-out" : "chat-in"
          }`}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div>
              <div className="font-bold text-gradient leading-tight">WasteWise Helper</div>
              <div className="text-[11px] text-muted-foreground">AI on this computer · answers from the Help Center</div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-sm">
            {msgs.map((m, i) => (
              <div key={i} className={`max-w-[88%] msg-in ${m.role === "user" ? "ml-auto msg-in-right" : ""}`}>
                <div dir="auto" className={`rounded-xl px-3 py-2 whitespace-pre-line ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                  {m.text}
                </div>
                {!!m.sources?.length && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.sources.map((s) => (
                      <Link
                        key={s.slug}
                        to="/help/$slug"
                        params={{ slug: s.slug }}
                        className="inline-flex items-center gap-1 rounded-full bg-primary/15 text-primary px-2.5 py-1 text-xs font-semibold hover:bg-primary/25"
                      >
                        <FileText className="w-3 h-3" /> {s.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="bg-secondary rounded-xl px-3 py-2 w-fit text-muted-foreground flex items-center gap-2 msg-in">
                <span className="typing-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                Checking the articles…
              </div>
            )}
            <div ref={endRef} />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(input.trim());
            }}
            className="flex gap-2 p-3 border-t border-border"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
              placeholder="Ask a question…"
              dir="auto"
              className="flex-1 rounded-lg bg-input/50 border border-primary/20 px-3 py-2 text-base md:text-sm outline-none focus:ring-1 focus:ring-ring"
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Send" className="rounded-lg bg-gradient-eco text-primary-foreground px-3 disabled:opacity-50">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close chat" : "Open chat"}
        aria-expanded={open}
        className="chat-fab relative ml-auto w-12 h-12 md:w-14 md:h-14 rounded-full bg-gradient-eco text-primary-foreground shadow-neon flex items-center justify-center transition-transform duration-[250ms] hover:scale-110 active:scale-95"
      >
        {!open && <span className="chat-ping" aria-hidden="true" />}
        <MessageCircle className={`w-6 h-6 absolute transition-all duration-[375ms] ${open ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"}`} />
        <X className={`w-6 h-6 absolute transition-all duration-[375ms] ${open ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"}`} />
      </button>
    </div>
  );
}

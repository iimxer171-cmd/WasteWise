import { Link, Outlet, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Leaf, Camera, LayoutDashboard, Trophy, Gift, Info, Mail, Sparkles, AlertTriangle, LogIn, LogOut, MessageSquare, Headset, Menu, X, Smartphone, ChevronDown } from "lucide-react";
import { useAppState, refreshState, refreshUnread, actions } from "@/lib/store";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { ChatWidget } from "@/components/ChatWidget";

const nav = [
  { to: "/", label: "Home", icon: Leaf },
  { to: "/scan", label: "Scan", icon: Camera },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { to: "/rewards", label: "Rewards", icon: Gift },
  { to: "/about", label: "About", icon: Info },
  { to: "/contact", label: "Contact", icon: Mail },
] as const;

// Phones: a bottom tab bar like a phone app. The other pages are under "More".
const tabs = [
  { to: "/", label: "Home", icon: Leaf },
  { to: "/rewards", label: "Rewards", icon: Gift },
  { to: "/scan", label: "Scan", icon: Camera },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
] as const;
const more = [
  { to: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { to: "/about", label: "About", icon: Info },
  { to: "/contact", label: "Help & Contact", icon: Mail },
  { to: "/phone", label: "Open on a phone", icon: Smartphone },
] as const;

function initials(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase();
}

export function Layout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const state = useAppState();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);

  // Close the "More" sheet when the page changes.
  useEffect(() => setMoreOpen(false), [path]);

  // Check for new support replies when the account changes, on every page change, and once a minute.
  useEffect(() => {
    if (!state.user) return;
    void refreshUnread();
    const timer = window.setInterval(() => void refreshUnread(), 60_000);
    return () => window.clearInterval(timer);
  }, [state.user?.id, path]);

  async function signOut() {
    await actions.logout();
    toast.success("Signed out.");
    router.history.push("/");
  }

  return (
    <div className="min-h-screen flex flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="sticky top-0 z-50 glass-strong border-b border-border pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="relative">
              <div className="w-9 h-9 rounded-xl bg-gradient-eco flex items-center justify-center shadow-neon">
                <Leaf className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="absolute inset-0 rounded-xl bg-gradient-eco blur-md opacity-50 group-hover:opacity-80 transition" />
            </div>
            <div>
              <div className="font-display font-extrabold text-xl leading-none tracking-tight text-gradient">WasteWise</div>
              <div className="text-[10px] text-muted-foreground tracking-widest uppercase">Recycle · Earn</div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-0.5 rounded-full glass px-1.5 py-1">
            {nav.map((n) => {
              const active = path === n.to || (n.to === "/contact" && path.startsWith("/help")) || (n.to === "/rewards" && path === "/my-rewards");
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-all ${
                    active ? "bg-gradient-eco text-primary-foreground shadow-neon" : "text-muted-foreground hover:text-foreground hover:bg-primary/10"
                  }`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {state.user ? (
              <>
                <div className={`${state.user.role === "staff" ? "hidden" : "flex"} items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full glass`} title="Your points">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span key={state.points} className="font-mono font-bold text-sm inline-block pop">{state.points}</span>
                  <span className="hidden sm:inline text-xs text-muted-foreground">pts</span>
                </div>
                <AccountMenu user={state.user} unread={state.unread} onSignOut={() => void signOut()} />
              </>
            ) : (
              state.loaded && (
                <Link to="/login" search={{ redirect: path === "/login" || path === "/register" ? undefined : path }} className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-eco text-primary-foreground shadow-neon flex items-center gap-2">
                  <LogIn className="w-4 h-4" />
                  Sign in
                </Link>
              )
            )}
          </div>
        </div>

        {/* tablets: a row of links under the header (phones use the bottom tab bar) */}
        <nav className="hidden md:flex lg:hidden overflow-x-auto gap-1 px-4 pb-2 scrollbar-none">
          {nav.map((n) => {
            const active = path === n.to;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold ${
                  active ? "bg-primary/15 text-primary" : "text-muted-foreground"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        {state.error && (
          <div className="bg-destructive/15 border-t border-destructive/30 text-sm px-4 py-2 flex items-center justify-center gap-3">
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
            <span>{state.error}</span>
            <button onClick={() => void refreshState()} className="underline text-primary">
              Retry
            </button>
          </div>
        )}
      </header>

      <div className="aurora" aria-hidden="true" />
      <main key={path} className="flex-1 page-enter">
        <Outlet />
      </main>

      <footer className="border-t border-border mt-20">
        <div className="max-w-7xl mx-auto px-6 py-10 grid md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-eco flex items-center justify-center">
                <Leaf className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-gradient">WasteWise</span>
            </div>
            <p className="text-sm text-muted-foreground">Turn waste into rewards while helping the environment.</p>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-sm">Platform</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/scan" className="hover:text-primary">Scan Waste</Link></li>
              <li><Link to="/rewards" className="hover:text-primary">Rewards Store</Link></li>
              <li><Link to="/leaderboard" className="hover:text-primary">Leaderboard</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-sm">Project</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/about" className="hover:text-primary">About</Link></li>
              <li><Link to="/contact" className="hover:text-primary">Help &amp; Contact</Link></li>
              <li><Link to="/phone" className="hover:text-primary">Open on a phone</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
          © 2026 WasteWise · Snap. Recycle. Earn.
        </div>
      </footer>
      {/* phones: bottom tab bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-[52] bg-background/95 backdrop-blur-xl border-t border-border pb-[env(safe-area-inset-bottom)]"
        aria-label="Main"
      >
        <div className="grid grid-cols-5 h-16">
          {tabs.map((t) => {
            const active = path === t.to || (t.to === "/rewards" && path === "/my-rewards");
            if (t.to === "/scan") {
              return (
                <Link key={t.to} to={t.to} aria-label="Scan" className="flex flex-col items-center justify-start">
                  <span className={`-mt-5 w-14 h-14 rounded-full bg-gradient-eco text-primary-foreground flex items-center justify-center shadow-neon ring-4 ring-background ${active ? "scale-105" : ""}`}>
                    <Camera className="w-6 h-6" />
                  </span>
                  <span className={`text-[10px] mt-0.5 font-semibold ${active ? "text-primary" : "text-muted-foreground"}`}>Scan</span>
                </Link>
              );
            }
            return (
              <Link key={t.to} to={t.to} className={`flex flex-col items-center justify-center gap-1 ${active ? "text-primary" : "text-muted-foreground"}`}>
                <t.icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold">{t.label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            className={`flex flex-col items-center justify-center gap-1 ${moreOpen || more.some((m) => m.to === path) ? "text-primary" : "text-muted-foreground"}`}
          >
            {moreOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            <span className="text-[10px] font-semibold">More</span>
          </button>
        </div>
      </nav>

      {/* phones: the "More" sheet */}
      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-[51]" onClick={() => setMoreOpen(false)}>
          <div className="absolute inset-0 bg-background/70 backdrop-blur-sm" />
          <div
            className="absolute inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] glass-strong rounded-2xl border border-border p-2 shadow-glow"
            onClick={(e) => e.stopPropagation()}
          >
            {more.map((m) => (
              <Link key={m.to} to={m.to} className={`flex items-center gap-3 px-4 py-3 rounded-xl ${path === m.to ? "bg-primary/15 text-primary" : "hover:bg-secondary"}`}>
                <m.icon className="w-5 h-5" />
                <span className="font-semibold">{m.label}</span>
              </Link>
            ))}
            {state.user && (
              <>
                {state.user.role !== "staff" && (
                  <Link to="/my-rewards" className={`flex items-center gap-3 px-4 py-3 rounded-xl ${path === "/my-rewards" ? "bg-primary/15 text-primary" : "hover:bg-secondary"}`}>
                    <Gift className="w-5 h-5" />
                    <span className="font-semibold">My rewards</span>
                  </Link>
                )}
                <Link to={state.user.role === "staff" ? "/support" : "/tickets"} className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-secondary">
                  {state.user.role === "staff" ? <Headset className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
                  <span className="font-semibold">{state.user.role === "staff" ? "Support inbox" : "My tickets"}</span>
                  {state.unread > 0 && <span className="ml-auto rounded-full bg-primary text-primary-foreground text-xs font-bold px-2">{state.unread}</span>}
                </Link>
                <div className="border-t border-border my-1" />
                <div className="px-4 py-2 text-xs text-muted-foreground truncate">Signed in as {state.user.name}</div>
                <button onClick={() => void signOut()} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-secondary text-left">
                  <LogOut className="w-5 h-5" />
                  <span className="font-semibold">Sign out</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <ChatWidget />
      <Toaster theme="dark" position="top-right" />
    </div>
  );
}

/** The avatar button and its menu: account details, tickets (with the unread count), phone access and sign out. */
function AccountMenu({ user, unread, onSignOut }: { user: { name: string; email: string; role: string }; unread: number; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const staff = user.role === "staff";
  const item = "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-primary/10 transition";
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={unread ? `Account menu, ${unread} new support repl${unread === 1 ? "y" : "ies"}` : "Account menu"}
        className="flex items-center gap-1 rounded-full pl-0.5 pr-1.5 py-0.5 hover:bg-primary/10 transition"
      >
        <span className="relative w-9 h-9 rounded-full bg-gradient-eco flex items-center justify-center text-sm font-bold text-primary-foreground">
          {initials(user.name)}
          {unread > 0 && <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-primary ring-2 ring-background animate-pulse" />}
        </span>
        <ChevronDown className={`hidden md:block w-4 h-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-64 glass-strong bg-background/95 rounded-2xl border border-border p-1.5 shadow-glow page-enter z-50">
          <div className="px-3 py-2.5 border-b border-border mb-1">
            <div className="font-semibold text-sm truncate">{user.name}</div>
            <div className="text-xs text-muted-foreground truncate">{user.email}</div>
          </div>
          {staff ? (
            <Link to="/support" className={item}>
              <Headset className="w-4 h-4 text-primary" /> Support inbox
            </Link>
          ) : (
            <>
            <Link to="/my-rewards" className={item}>
              <Gift className="w-4 h-4 text-primary" /> My rewards
            </Link>
            <Link to="/tickets" className={item}>
              <MessageSquare className="w-4 h-4 text-primary" /> My tickets
              {unread > 0 && <span className="ml-auto rounded-full bg-primary text-primary-foreground text-xs font-bold px-2">{unread}</span>}
            </Link>
            </>
          )}
          <Link to="/phone" className={item}>
            <Smartphone className="w-4 h-4 text-primary" /> Open on a phone
          </Link>
          <button onClick={onSignOut} className={`${item} w-full text-left`}>
            <LogOut className="w-4 h-4 text-primary" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
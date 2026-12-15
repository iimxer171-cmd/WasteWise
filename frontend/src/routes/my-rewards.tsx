import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Gift, Copy, Check, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RequireAuth } from "@/components/RequireAuth";
import { rewardIcon } from "@/components/rewardIcons";
import { api, type Redemption } from "@/lib/api";
import { useAppState } from "@/lib/store";

export const Route = createFileRoute("/my-rewards")({
  head: () => ({ meta: [{ title: "My rewards — WasteWise" }] }),
  component: () => (
    <RequireAuth what="see your rewards">
      <MyRewards />
    </RequireAuth>
  ),
});

const when = (ms: number) => new Date(ms).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

function MyRewards() {
  const { points } = useAppState();
  const [items, setItems] = useState<Redemption[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.myRewards().then(setItems).catch((e: Error) => setError(e.message));
  }, [points]); // reload after a redemption changes the balance

  const spent = items?.reduce((a, r) => a + r.cost, 0) ?? 0;

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="mb-8 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-primary mb-2">Spend your impact</div>
          <h1 className="text-4xl font-bold">My rewards</h1>
          <p className="text-muted-foreground mt-2">Everything you redeemed, with the code to show the partner.</p>
        </div>
        <Button asChild className="bg-gradient-eco text-primary-foreground shadow-neon">
          <Link to="/rewards">
            <ShoppingBag className="w-4 h-4 mr-2" />
            Rewards store
          </Link>
        </Button>
      </div>

      {items && items.length > 0 && (
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="glass rounded-2xl p-4 stagger">
            <div className="text-2xl font-bold text-gradient">{items.length}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Rewards redeemed</div>
          </div>
          <div className="glass rounded-2xl p-4 stagger" style={{ "--i": 1 } as React.CSSProperties}>
            <div className="text-2xl font-bold text-gradient">{spent.toLocaleString()} pts</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Points spent</div>
          </div>
        </div>
      )}

      {error && <p className="text-destructive">{error}</p>}
      {!items && !error && <p className="text-muted-foreground">Loading…</p>}
      {items?.length === 0 && (
        <div className="glass rounded-2xl p-10 text-center">
          <Gift className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <p className="font-semibold">No rewards yet</p>
          <p className="text-sm text-muted-foreground">
            Redeem a reward in the{" "}
            <Link to="/rewards" className="text-primary hover:underline">
              Rewards store
            </Link>{" "}
            and its code will be kept here.
          </p>
        </div>
      )}

      <div className="space-y-3">
        {items?.map((r, i) => (
          <RedemptionRow key={r.id} r={r} i={i + 2} />
        ))}
      </div>
    </div>
  );
}

function RedemptionRow({ r, i }: { r: Redemption; i: number }) {
  const Icon = rewardIcon(r.icon);
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(r.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Copying needs a secure page (localhost or https); the code is on screen either way.
    }
  }
  return (
    <div className="glass card-lift stagger rounded-2xl p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-3" style={{ "--i": Math.min(i, 12) } as React.CSSProperties}>
      <div className="w-12 h-12 rounded-xl bg-gradient-eco flex items-center justify-center shadow-neon shrink-0">
        <Icon className="w-6 h-6 text-primary-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-bold truncate">{r.name}</div>
        <div className="text-xs text-muted-foreground sm:truncate">
          {r.partner} · {when(r.redeemedAt)} · {r.cost} pts
          <span className="hidden sm:inline"> · {r.ticketId}</span>
        </div>
      </div>
      <button
        onClick={() => void copy()}
        title="Copy the code"
        className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 font-mono font-bold text-primary hover:bg-primary/20 transition"
      >
        {r.code}
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4 opacity-70" />}
      </button>
    </div>
  );
}

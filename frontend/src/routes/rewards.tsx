import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { rewardIcon } from "@/components/rewardIcons";
import { Button } from "@/components/ui/button";
import { useAppState, actions } from "@/lib/store";
import { api, type Reward } from "@/lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/rewards")({
  head: () => ({
    meta: [
      { title: "Rewards Store — WasteWise" },
      { name: "description", content: "Redeem your points for coupons, discounts, and partner offers." },
    ],
  }),
  component: Rewards,
});

const COLORS = ["from-primary/30", "from-accent/30", "from-primary/20", "from-accent/20"];

function Rewards() {
  const state = useAppState();
  const [rewards, setRewards] = useState<Reward[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    api.rewards().then(setRewards).catch((e: Error) => setLoadError(e.message));
  }, []);

  async function redeem(r: Reward) {
    if (pending) return; // stops a double-click from redeeming twice
    setPending(r.id);
    try {
      const receipt = await actions.redeem(r.id);
      toast.success(`${r.name} redeemed!`, {
        description: `Your code is ${receipt.code}. It's kept in My rewards.`,
        duration: 8000,
        action: { label: "View", onClick: () => void router.navigate({ to: "/my-rewards" }) },
      });
    } catch (e) {
      toast.error("Couldn't redeem", { description: (e as Error).message });
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-primary mb-2">Spend your impact</div>
          <h1 className="text-4xl md:text-5xl font-bold">Rewards Store</h1>
          {state.user && (
            <div className="mt-4 inline-flex rounded-full glass p-1 text-sm font-semibold">
              <span className="px-4 py-1.5 rounded-full bg-gradient-eco text-primary-foreground">Store</span>
              <Link to="/my-rewards" className="px-4 py-1.5 rounded-full text-muted-foreground hover:text-foreground transition">
                My rewards{state.redeemed.length ? ` (${state.redeemed.length})` : ""}
              </Link>
            </div>
          )}
        </div>
        {state.user && (
          <div className="glass rounded-xl px-5 py-3">
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Available</div>
            <div key={state.points} className="text-3xl font-bold text-gradient pop">{state.points} pts</div>
          </div>
        )}
      </div>

      {loadError && <p className="text-destructive mb-6">{loadError}</p>}
      {!rewards && !loadError && <p className="text-muted-foreground">Loading rewards…</p>}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {rewards?.map((r, i) => {
          const Icon = rewardIcon(r.icon);
          // A reward can be redeemed again and again, as long as there are enough points each time.
          const timesRedeemed = state.redeemed.filter((id) => id === r.id).length;
          const affordable = state.loaded && state.points >= r.cost;
          return (
            <div key={r.id} className={`group glass card-lift stagger rounded-2xl p-6 bg-gradient-to-br ${COLORS[i % COLORS.length]} to-transparent flex flex-col`} style={{ "--i": i } as React.CSSProperties}>
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-eco flex items-center justify-center shadow-neon transition-transform duration-[375ms] group-hover:rotate-6 group-hover:scale-110">
                  <Icon className="w-6 h-6 text-primary-foreground" />
                </div>
                {timesRedeemed > 0 && (
                  <span className="text-[11px] font-mono uppercase tracking-wider rounded-full px-2.5 py-1 bg-primary/15 text-primary border border-primary/25">
                    Redeemed{timesRedeemed > 1 ? ` ×${timesRedeemed}` : ""}
                  </span>
                )}
              </div>
              <h3 className="text-xl font-bold">{r.name}</h3>
              <p className="text-sm text-muted-foreground mb-4">{r.partner}</p>
              <div className="mt-auto flex items-center justify-between">
                <div className="text-2xl font-bold text-gradient">
                  {r.cost}
                  <span className="text-xs text-muted-foreground ml-1">pts</span>
                </div>
                {state.user ? (
                  affordable ? (
                    <Button size="sm" disabled={pending !== null} onClick={() => void redeem(r)} className="bg-gradient-eco text-primary-foreground shadow-neon">
                      {pending === r.id ? "Redeeming…" : timesRedeemed > 0 ? "Redeem again" : "Redeem"}
                    </Button>
                  ) : (
                    <span className="text-xs font-medium text-muted-foreground rounded-lg border border-border px-3 py-2" title="Scan more items to earn points">
                      {state.loaded ? `Need ${r.cost - state.points} more` : "…"}
                    </span>
                  )
                ) : (
                  <Button asChild size="sm" variant="outline" className="glass border-primary/30">
                    <Link to="/login" search={{ redirect: "/rewards" }}>Sign in to redeem</Link>
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-12 glass-strong rounded-3xl p-8 text-center">
        <h3 className="text-2xl font-bold mb-2">Want to become a partner?</h3>
        <p className="text-muted-foreground mb-4">Offer rewards to thousands of eco-conscious users.</p>
        <Button asChild variant="outline" className="glass border-primary/30">
          <Link to="/contact">Get in touch →</Link>
        </Button>
      </div>
    </div>
  );
}

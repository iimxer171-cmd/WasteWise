import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Sparkles, Recycle, Trophy, TrendingUp, Award, Zap, Droplets, Trash2 } from "lucide-react";
import { useAppState, type ScanRecord } from "@/lib/store";
import { api } from "@/lib/api";
import { RequireAuth } from "@/components/RequireAuth";
import { CountUp } from "@/components/CountUp";
import { impactOf, ledHours, showerMinutes, bottlesOfWeight, LED_WATTS } from "@/lib/impact";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — WasteWise" },
      { name: "description", content: "Track your recycling stats, points history, and environmental impact." },
    ],
  }),
  component: () => (
    <RequireAuth what="see your dashboard">
      <Dashboard />
    </RequireAuth>
  ),
});

type Badge = {
  id: string;
  name: string;
  desc: string;
  icon: string;
  needScans?: number;
  needPoints?: number;
  needMetal?: number;
  needBottles?: number;
};

const BADGES: Badge[] = [
  { id: "first", name: "First Snap", desc: "Scan your first item", icon: "🌱", needScans: 1 },
  { id: "ten", name: "Eco Starter", desc: "10 successful scans", icon: "♻️", needScans: 10 },
  { id: "twentyfive", name: "Recycler", desc: "25 successful scans", icon: "🌿", needScans: 25 },
  { id: "fifty", name: "Eco Veteran", desc: "50 successful scans", icon: "🪴", needScans: 50 },
  { id: "hundred", name: "Planet Saver", desc: "100 points earned", icon: "🌍", needPoints: 100 },
  { id: "metalist", name: "Metal Master", desc: "Recycle 5 metal items", icon: "🥫", needMetal: 5 },
  { id: "bottle", name: "Bottle Hunter", desc: "Recycle 10 plastic bottles", icon: "🍶", needBottles: 10 },
  { id: "fivehundred", name: "Green Champion", desc: "500 points earned", icon: "🏆", needPoints: 500 },
];

function Dashboard() {
  const state = useAppState();
  const [rank, setRank] = useState<number | null>(null);

  useEffect(() => {
    api
      .leaderboard()
      .then((rows) => setRank(rows.find((r) => r.isMe)?.rank ?? null))
      .catch(() => setRank(null));
  }, [state.points]);

  const totalScans = state.history.length;
  // "Points earned" badges count points ever earned, so redeeming rewards doesn't take badges away.
  const pointsEarned = state.history.reduce((a, h) => a + h.points, 0);
  const { energyKwh, waterL, landfillKg } = impactOf(state.history);

  const itemsByType = state.history.reduce(
    (acc, h) => {
      acc[h.itemName] = (acc[h.itemName] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );
  const maxType = Math.max(1, ...Object.values(itemsByType));

  const metalCount = state.history.filter((h) => h.material === "metal").length;
  const bottleCount = state.history.filter((h) => h.material === "plastic" && /bottle/i.test(h.itemName)).length;

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-10">
        <div className="text-xs font-mono uppercase tracking-widest text-primary mb-2">Your impact</div>
        <h1 className="text-4xl md:text-5xl font-bold">Dashboard</h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-10">
        <StatCard i={0} icon={Sparkles} label="Total Points" value={state.loaded ? <CountUp to={state.points} /> : "—"} accent />
        <StatCard i={1} icon={Recycle} label="Items Recycled" value={<CountUp to={totalScans} />} />
        <StatCard i={2} icon={Zap} label="Energy Saved" value={<CountUp to={energyKwh} decimals={2} suffix=" kWh" />} />
        <StatCard i={3} icon={TrendingUp} label="Rank" value={rank ? <CountUp to={rank} prefix="#" ms={750} /> : "—"} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* History */}
        <div className="lg:col-span-2 glass rounded-2xl p-5 sm:p-6 min-w-0">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold">Recycling History</h2>
            <span className="text-xs text-muted-foreground font-mono">{state.history.length} entries</span>
          </div>
          {state.loaded && state.history.length === 0 && (
            <p className="text-sm text-muted-foreground py-8 text-center">No scans yet. Head to the Scanner!</p>
          )}
          <ul className="divide-y divide-border max-h-[480px] overflow-y-auto pr-1">
            {state.history.map((h, idx) => (
              <li key={h.id} className="py-3 flex items-center justify-between gap-3 stagger" style={{ "--i": Math.min(idx, 10) } as React.CSSProperties}>
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      h.material === "metal" ? "bg-accent/20" : "bg-primary/15"
                    }`}
                  >
                    <Recycle className={`w-5 h-5 ${h.material === "metal" ? "text-accent" : "text-primary"}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{h.itemName}</div>
                    <div className="text-xs text-muted-foreground">
                      {h.lengthCm ? `${h.lengthCm}cm` : h.size}
                      {h.volumeMl ? ` · ${h.volumeMl}ml` : ""} · {(h.confidence * 100).toFixed(0)}% ·{" "}
                      {new Date(h.timestamp).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="text-primary font-bold font-mono shrink-0">+{h.points}</div>
              </li>
            ))}
          </ul>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Award className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-bold">Achievements</h2>
            </div>
            <ul className="space-y-3">
              {BADGES.map((b, idx) => {
                const unlocked =
                  (b.needScans !== undefined && totalScans >= b.needScans) ||
                  (b.needPoints !== undefined && pointsEarned >= b.needPoints) ||
                  (b.needMetal !== undefined && metalCount >= b.needMetal) ||
                  (b.needBottles !== undefined && bottleCount >= b.needBottles);
                return (
                  <li
                    key={b.id}
                    className={`flex items-center gap-3 p-2 rounded-lg stagger ${unlocked ? "bg-primary/10 shimmer" : "opacity-40"}`}
                    style={{ "--i": idx } as React.CSSProperties}
                  >
                    <div className="text-2xl">{b.icon}</div>
                    <div className="flex-1">
                      <div className="font-semibold text-sm">{b.name}</div>
                      <div className="text-xs text-muted-foreground">{b.desc}</div>
                    </div>
                    {unlocked && <Trophy className="w-4 h-4 text-primary" />}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-4">By Type</h2>
            {Object.keys(itemsByType).length === 0 && <p className="text-sm text-muted-foreground">No data yet.</p>}
            <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {Object.entries(itemsByType)
                .sort((a, b) => b[1] - a[1])
                .map(([name, count], idx) => (
                  <li key={name}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="truncate pr-2">{name}</span>
                      <span className="text-muted-foreground font-mono shrink-0">{count}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-eco bar-grow rounded-full" style={{ width: `${(count / maxType) * 100}%`, "--i": idx } as React.CSSProperties} />
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Impact */}
      <div className="mt-10 glass-strong rounded-3xl p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-accent mb-2">Real-world savings</div>
          <h3 className="text-2xl font-bold">What you actually saved</h3>
          <p className="text-xs text-muted-foreground mt-2">
            Recycling instead of making new material: each item's typical weight × published savings per kilogram.
          </p>
          <Link to="/help/$slug" params={{ slug: "impact-numbers" }} className="inline-block text-xs text-primary hover:underline mt-2">
            How we calculate this →
          </Link>
        </div>
        <ImpactRow icon={Zap} label="Energy saved" value={<CountUp to={energyKwh} decimals={2} suffix=" kWh" ms={1500} />} equiv={`≈ ${ledHours(energyKwh).toLocaleString()} hours of a ${LED_WATTS} W LED bulb`} />
        <ImpactRow
          icon={Droplets}
          label="Water saved"
          value={<CountUp to={waterL} decimals={1} suffix=" L" ms={1500} />}
          equiv={waterL === 0 ? "from recycled paper and cardboard" : `≈ ${Math.max(1, showerMinutes(waterL))} min of showering (paper only)`}
        />
        <ImpactRow icon={Trash2} label="Kept out of landfill" value={<CountUp to={landfillKg} decimals={2} suffix=" kg" ms={1500} />} equiv={`as heavy as ${bottlesOfWeight(landfillKg)} empty plastic bottles`} />
      </div>
    </div>
  );
}

type IconT = React.ComponentType<{ className?: string }>;

function StatCard({ icon: Icon, label, value, accent, i = 0 }: { icon: IconT; label: string; value: React.ReactNode; accent?: boolean; i?: number }) {
  return (
    <div className={`glass card-lift stagger rounded-2xl p-4 sm:p-5 min-w-0 ${accent ? "shadow-neon" : ""}`} style={{ "--i": i } as React.CSSProperties}>
      <div className="flex items-center justify-between mb-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${accent ? "bg-gradient-eco" : "bg-primary/15"}`}>
          <Icon className={`w-5 h-5 ${accent ? "text-primary-foreground" : "text-primary"}`} />
        </div>
      </div>
      <div className="text-2xl sm:text-3xl font-bold text-gradient truncate">{value}</div>
      <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
}

function ImpactRow({ icon: Icon, label, value, equiv }: { icon: IconT; label: string; value: React.ReactNode; equiv: string }) {
  return (
    <div className="glass card-lift rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-primary" />
        <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
      </div>
      <div className="text-2xl font-bold text-gradient">{value}</div>
      <div className="text-[11px] text-muted-foreground mt-1 italic">{equiv}</div>
    </div>
  );
}

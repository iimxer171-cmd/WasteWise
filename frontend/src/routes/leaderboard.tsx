import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Trophy, Crown, Medal } from "lucide-react";
import { api, type LeaderRow } from "@/lib/api";
import { useAppState } from "@/lib/store";
import { CountUp } from "@/components/CountUp";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [
      { title: "Leaderboard — WasteWise" },
      { name: "description", content: "See the top recyclers and climb the ranks of the WasteWise community." },
    ],
  }),
  component: Leaderboard,
});

function initials(name: string) {
  const parts = name.replace(/^(Dr|TA|Prof)\.?\s+/i, "").split(" "); // titles don't count as initials
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

function Leaderboard() {
  const { points, user } = useAppState();
  const [rows, setRows] = useState<LeaderRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Re-fetch when your points or account change so your rank is always current.
  useEffect(() => {
    api.leaderboard().then(setRows).catch((e: Error) => setError(e.message));
  }, [points, user?.id]);

  if (error) return <div className="max-w-5xl mx-auto px-6 py-12 text-destructive">{error}</div>;
  if (!rows) return <div className="max-w-5xl mx-auto px-6 py-12 text-muted-foreground">Loading leaderboard…</div>;

  const podium = [rows[1], rows[0], rows[2]].filter(Boolean);

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="mb-10">
        <div className="text-xs font-mono uppercase tracking-widest text-primary mb-2">Top recyclers · Cairo</div>
        <h1 className="text-4xl md:text-5xl font-bold">Leaderboard</h1>
      </div>

      {/* Podium */}
      <div className="grid grid-cols-3 gap-3 mb-10 items-end">
        {podium.map((p) => {
          const height = p.rank === 1 ? "h-44" : p.rank === 2 ? "h-32" : "h-24";
          const order = 3 - p.rank; // #3 rises first, #1 last
          return (
            <div key={p.rank} className="text-center stagger" style={{ "--i": order * 2 } as React.CSSProperties}>
              <div
                className={`relative mx-auto w-16 h-16 rounded-full bg-gradient-eco flex items-center justify-center font-bold text-lg text-primary-foreground shadow-glow mb-3 ${p.rank === 1 ? "animate-pulse-glow" : ""}`}
              >
                {initials(p.name)}
                {p.rank === 1 && <Crown className="absolute -top-6 w-6 h-6 text-primary animate-float" />}
              </div>
              <div className="font-semibold text-sm leading-tight">{p.name}</div>
              <div className="text-xs text-muted-foreground mb-2">{p.city}</div>
              <div className={`${height} glass-strong rounded-t-xl flex flex-col items-center justify-end pb-3 rise`} style={{ "--i": order } as React.CSSProperties}>
                <div className="text-3xl font-bold text-gradient">#{p.rank}</div>
                <div className="text-xs font-mono text-muted-foreground">
                  <CountUp to={p.points} ms={1375} /> pts
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full ranking */}
      <div className="glass rounded-2xl p-2">
        <ul>
          {rows.map((p, idx) => (
            <li
              key={p.rank}
              className={`flex items-center justify-between p-4 rounded-xl stagger transition-transform duration-[250ms] hover:translate-x-1 ${p.isMe ? "bg-primary/15 ring-1 ring-primary/30" : "hover:bg-secondary/50"}`}
              style={{ "--i": Math.min(idx, 12) + 4 } as React.CSSProperties}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-8 text-center font-mono font-bold text-muted-foreground">
                  {p.rank <= 3 ? <Medal className="w-5 h-5 mx-auto text-primary" /> : `#${p.rank}`}
                </div>
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center font-bold text-sm">
                  {initials(p.name)}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold truncate">
                    {p.name} {p.isMe && <span className="text-xs text-primary">(you)</span>}
                  </div>
                  <div className="text-xs text-muted-foreground">{p.city}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Trophy className="w-4 h-4 text-primary" />
                <span className="font-mono font-bold">{p.points}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

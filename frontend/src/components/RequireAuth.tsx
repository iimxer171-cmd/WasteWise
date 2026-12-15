import { Link, useRouterState } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/lib/store";

/** Shows its children only to a signed-in user; otherwise asks them to sign in and come back. */
export function RequireAuth({ children, what }: { children: React.ReactNode; what: string }) {
  const { user, loaded } = useAppState();
  const path = useRouterState({ select: (s) => s.location.pathname });

  if (!loaded) return <div className="max-w-xl mx-auto px-6 py-24 text-center text-muted-foreground">Loading…</div>;
  if (user) return <>{children}</>;

  return (
    <div className="max-w-md mx-auto px-6 py-24 text-center">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-eco flex items-center justify-center shadow-glow mb-5">
        <Lock className="w-8 h-8 text-primary-foreground" />
      </div>
      <h1 className="text-3xl font-bold mb-2">Sign in to {what}</h1>
      <p className="text-muted-foreground mb-6">Your points, scans and rewards are saved to your account.</p>
      <div className="flex gap-3 justify-center flex-wrap">
        <Button asChild className="bg-gradient-eco text-primary-foreground shadow-neon">
          <Link to="/login" search={{ redirect: path }}>Sign in</Link>
        </Button>
        <Button asChild variant="outline" className="glass border-primary/30">
          <Link to="/register" search={{ redirect: path }}>Create an account</Link>
        </Button>
      </div>
    </div>
  );
}

/** Keeps only safe in-site paths for "go back after signing in". */
export function validateRedirect(search: Record<string, unknown>): { redirect?: string } {
  const r = search.redirect;
  return typeof r === "string" && r.startsWith("/") && !r.startsWith("//") ? { redirect: r } : {};
}

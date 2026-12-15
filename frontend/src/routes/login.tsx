import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthCard, Field } from "@/components/AuthCard";
import { validateRedirect } from "@/components/RequireAuth";
import { actions } from "@/lib/store";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  validateSearch: validateRedirect,
  head: () => ({ meta: [{ title: "Sign in — WasteWise" }] }),
  component: Login,
});

function Login() {
  const { redirect } = Route.useSearch();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const user = await actions.login(email, password);
      toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
      router.history.push(redirect ?? "/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Sign in" subtitle="Scan items, collect points and redeem rewards.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email">
          <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-input/50 border-primary/20" />
        </Field>
        <Field label="Password">
          <Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-input/50 border-primary/20" />
        </Field>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full bg-gradient-eco text-primary-foreground shadow-neon">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="text-sm text-muted-foreground mt-6 text-center">
        New to WasteWise?{" "}
        <Link to="/register" search={{ redirect }} className="text-primary hover:underline">Create an account</Link>
      </p>
    </AuthCard>
  );
}

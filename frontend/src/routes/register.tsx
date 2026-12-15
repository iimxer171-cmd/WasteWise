import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthCard, Field } from "@/components/AuthCard";
import { validateRedirect } from "@/components/RequireAuth";
import { actions } from "@/lib/store";
import { toast } from "sonner";

export const Route = createFileRoute("/register")({
  validateSearch: validateRedirect,
  head: () => ({ meta: [{ title: "Create an account — WasteWise" }] }),
  component: Register,
});

function Register() {
  const { redirect } = Route.useSearch();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", city: "Cairo, Egypt" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (form.password !== form.confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const user = await actions.register({ name: form.name, email: form.email, password: form.password, city: form.city });
      toast.success(`Welcome to WasteWise, ${user.name.split(" ")[0]}!`, { description: "Scan your first item to earn points." });
      router.history.push(redirect ?? "/scan");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const input = "bg-input/50 border-primary/20";
  return (
    <AuthCard title="Create an account" subtitle="Your points, scans and rewards are saved to it.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name">
          <Input required minLength={2} maxLength={50} autoComplete="name" value={form.name} onChange={set("name")} className={input} />
        </Field>
        <Field label="Email">
          <Input type="email" required maxLength={255} autoComplete="email" value={form.email} onChange={set("email")} className={input} />
        </Field>
        <Field label="City" hint="Shown next to your name on the leaderboard.">
          <Input maxLength={60} autoComplete="address-level2" value={form.city} onChange={set("city")} className={input} />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <Input type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={form.password} onChange={set("password")} className={input} />
        </Field>
        <Field label="Repeat password">
          <Input type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={form.confirm} onChange={set("confirm")} className={input} />
        </Field>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full bg-gradient-eco text-primary-foreground shadow-neon">
          {busy ? "Creating account…" : "Create account"}
        </Button>
      </form>
      <p className="text-sm text-muted-foreground mt-6 text-center">
        Already have an account?{" "}
        <Link to="/login" search={{ redirect }} className="text-primary hover:underline">Sign in</Link>
      </p>
    </AuthCard>
  );
}

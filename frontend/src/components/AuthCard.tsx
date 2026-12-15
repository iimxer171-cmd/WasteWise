import { Leaf } from "lucide-react";

/** The shared frame of the sign-in and sign-up pages. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-40" />
      <div className="relative max-w-md mx-auto px-6 py-16">
        <div className="glass-strong rounded-3xl p-8 shadow-glow">
          <div className="w-12 h-12 rounded-xl bg-gradient-eco flex items-center justify-center shadow-neon mb-5">
            <Leaf className="w-6 h-6 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold mb-1">{title}</h1>
          <p className="text-muted-foreground mb-6">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

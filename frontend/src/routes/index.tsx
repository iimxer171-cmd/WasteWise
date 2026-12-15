import { createFileRoute, Link } from "@tanstack/react-router";
import { Camera, Sparkles, Recycle, Trophy, Gift, Brain, Zap, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/Reveal";
// To use the original Lovable photos, put them in src/assets and change these two imports to the .jpg files.
import heroImg from "@/assets/hero-scan.svg";
import bottlesImg from "@/assets/bottles-collection.svg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WasteWise — Snap. Recycle. Earn." },
      { name: "description", content: "AI-powered recycling platform. Scan waste, earn rewards, save the planet." },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-40" />
        <div className="absolute inset-0" style={{ background: "var(--gradient-radial)" }} />
        <div className="max-w-7xl mx-auto px-6 pt-20 pb-28 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 glass rounded-full mb-6">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse-glow" />
                <span className="text-xs font-mono uppercase tracking-widest text-primary">AI · Live Detection</span>
              </div>
              <h1 className="text-6xl md:text-7xl lg:text-8xl font-bold leading-[0.95] mb-6">
                <span className="inline-block stagger" style={{ "--i": 1 } as React.CSSProperties}>Snap.</span>
                <br />
                <span className="inline-block stagger" style={{ "--i": 3 } as React.CSSProperties}>Recycle.</span>
                <br />
                <span className="inline-block stagger text-gradient font-accent pr-2" style={{ "--i": 5 } as React.CSSProperties}>Earn.</span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-md mb-8">
                WasteWise turns every bottle, can, and piece of paper into reward points using computer-vision AI.
                Recycle smarter, and get rewarded for it.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg" className="bg-gradient-eco text-primary-foreground hover:opacity-90 shadow-glow font-semibold">
                  <Link to="/scan">
                    <Camera className="w-4 h-4 mr-2" />
                    Start Scanning
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="glass border-primary/30 hover:bg-primary/10">
                  <Link to="/about">How it works</Link>
                </Button>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 max-w-md">
                {[
                  { v: "95%", l: "AI test accuracy" },
                  { v: "12", l: "Recyclable items" },
                  { v: "100%", l: "Offline" },
                ].map((s) => (
                  <div key={s.l} className="glass card-lift rounded-xl p-3">
                    <div className="text-2xl font-bold text-gradient">{s.v}</div>
                    <div className="text-[11px] text-muted-foreground uppercase tracking-wider">{s.l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hero visual */}
            <div className="relative animate-float">
              <div className="absolute -inset-8 bg-gradient-eco opacity-30 blur-3xl rounded-full" />
              <div className="relative glass-strong rounded-3xl p-3 shadow-glow overflow-hidden">
                <div className="relative rounded-2xl overflow-hidden aspect-[4/3]">
                  <img src={heroImg} alt="AI scanning a plastic bottle for recycling rewards" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="scanline" />
                    {["top-4 left-4", "top-4 right-4 rotate-90", "bottom-4 left-4 -rotate-90", "bottom-4 right-4 rotate-180"].map((p) => (
                      <div key={p} className={`absolute ${p} w-8 h-8 border-l-2 border-t-2 border-primary shadow-neon`} />
                    ))}
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 glass-strong rounded-xl p-3 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-muted-foreground font-mono">DETECTED</div>
                      <div className="font-semibold">Plastic Bottle · Large</div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-primary">+10</div>
                      <div className="text-[10px] text-muted-foreground uppercase">points</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ITEM STRIP */}
      <div className="border-y border-border bg-primary/[0.04] py-4 overflow-hidden mask-fade-x" aria-hidden="true">
        <div className="marquee gap-10 pr-10">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center gap-10 shrink-0">
              {["330 ml water bottle", "Aluminium can", "Glass bottle", "2 L soda bottle", "Tin can", "Cardboard", "Plastic bag", "Reusable metal bottle", "Food container", "1.5 L water bottle"].map((t) => (
                <span key={t} className="flex items-center gap-3 text-sm text-muted-foreground whitespace-nowrap">
                  <Recycle className="w-4 h-4 text-primary" />
                  <span className="font-display font-semibold tracking-tight">{t}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <div className="text-xs font-mono uppercase tracking-widest text-primary mb-3">The Loop</div>
          <h2 className="text-4xl md:text-5xl font-bold">
            Three steps to a <span className="font-accent text-gradient">greener</span> planet
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: Camera, title: "Snap", desc: "Open the scanner and point your camera at any recyclable item.", n: "01" },
            { icon: Brain, title: "AI Detects", desc: "Our trained model recognises the material, a vision AI double-checks when it is unsure, and you confirm the exact item.", n: "02" },
            { icon: Sparkles, title: "Earn", desc: "Points land instantly in your wallet. Redeem for coupons, perks & impact.", n: "03" },
          ].map((s, i) => (
            <Reveal key={s.title} delay={i * 120}>
            <div className="glass card-lift rounded-2xl p-6 h-full">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-eco flex items-center justify-center shadow-neon">
                  <s.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <span className="font-mono text-3xl text-muted-foreground/40">{s.n}</span>
              </div>
              <h3 className="text-xl font-bold mb-2">{s.title}</h3>
              <p className="text-sm text-muted-foreground">{s.desc}</p>
            </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* WHAT WE RECYCLE */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="grid lg:grid-cols-[1fr_1.1fr] gap-10 items-center">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-primary mb-3">What we detect</div>
            <h2 className="text-4xl md:text-5xl font-bold mb-5">
              Every bottle. Every can. <span className="font-accent text-gradient">Every size.</span>
            </h2>
            <p className="text-muted-foreground mb-6">
              WasteWise recognises everyday recyclables, from a 330ml water bottle to a 2L soda bottle, aluminum cans,
              tin cans, plastic bags, glass and reusable metal bottles. The AI recognises the material, you confirm the
              exact item and size, and each item earns its own points.
            </p>
            <div className="flex flex-wrap gap-2">
              {["330ml", "500ml", "1.5L", "2L", "Aluminum", "Tin", "Steel", "Glass", "Plastic bag"].map((t) => (
                <span key={t} className="px-3 py-1 rounded-full glass text-xs font-mono text-primary border border-primary/20">
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className="relative animate-float">
            <div className="absolute -inset-6 bg-gradient-eco opacity-20 blur-3xl rounded-full" />
            <div className="relative glass-strong rounded-3xl p-3 shadow-glow overflow-hidden">
              <img
                src={bottlesImg}
                alt="Recyclable water bottles, aluminum cans and metal bottles detected by WasteWise AI"
                className="w-full h-auto rounded-2xl"
                loading="lazy"
                width={1024}
                height={1024}
              />
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-accent mb-3">For students & cities</div>
            <h2 className="text-4xl md:text-5xl font-bold mb-5">
              Gamified recycling that <span className="font-accent text-gradient">actually works.</span>
            </h2>
            <p className="text-muted-foreground mb-6">
              Unlock badges, climb the leaderboard, and watch your environmental impact grow. WasteWise makes
              sustainability feel like a game, because it should be fun to do good.
            </p>
            <ul className="space-y-3">
              {[
                { i: Trophy, t: "Compete with your city on the leaderboard" },
                { i: Gift, t: "Redeem partner coupons and eco-perks" },
                { i: Zap, t: "Instant AI feedback on every scan" },
                { i: Recycle, t: "Track energy, water & landfill savings over time" },
              ].map((f) => (
                <li key={f.t} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
                    <f.i className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm pt-1">{f.t}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { v: "+15", l: "Reusable metal bottle", c: "from-accent/40", tag: "METAL" },
              { v: "+12", l: "Aluminum can 500ml", c: "from-accent/30", tag: "METAL" },
              { v: "+11", l: "Plastic soda 2L", c: "from-primary/30", tag: "PLASTIC" },
              { v: "+10", l: "Water bottle 1.5L", c: "from-primary/25", tag: "PLASTIC" },
              { v: "+8", l: "Aluminum can 330ml", c: "from-accent/25", tag: "METAL" },
              { v: "+5", l: "Water bottle 500ml", c: "from-primary/20", tag: "PLASTIC" },
            ].map((card, i) => (
              <Reveal key={card.l} delay={(i % 2) * 100 + Math.floor(i / 2) * 80}>
              <div className={`glass card-lift rounded-2xl p-5 bg-gradient-to-br ${card.c} to-transparent`}>
                <div className="text-[10px] font-mono text-muted-foreground tracking-widest mb-1">{card.tag}</div>
                <div className="text-4xl font-bold text-gradient mb-1">{card.v}</div>
                <div className="text-xs text-muted-foreground">{card.l}</div>
              </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <div className="relative glass-strong rounded-3xl p-12 text-center overflow-hidden">
          <div className="absolute inset-0 bg-gradient-eco opacity-10" />
          <div className="absolute inset-0 grid-bg opacity-30" />
          <div className="relative">
            <Leaf className="w-12 h-12 mx-auto text-primary mb-4 animate-float" />
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Ready to recycle <span className="font-accent text-gradient">smarter?</span>
            </h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">Turn everyday waste into points and rewards — on this computer, no internet needed.</p>
            <Button asChild size="lg" className="bg-gradient-eco text-primary-foreground shadow-glow font-semibold">
              <Link to="/scan">
                <Camera className="w-4 h-4 mr-2" />
                Try the Scanner
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { Brain, Camera, Cpu, Database, Recycle, Sparkles, Building2, GraduationCap, Store, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — WasteWise" },
      { name: "description", content: "How WasteWise uses AI image recognition to power a smart recycling reward system." },
    ],
  }),
  component: About,
});

function About() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-12 space-y-20">
      <section>
        <div className="text-xs font-mono uppercase tracking-widest text-primary mb-2">About the project</div>
        <h1 className="text-5xl md:text-6xl font-bold mb-6">A smarter loop for waste.</h1>
        <p className="text-xl text-muted-foreground max-w-3xl">
          WasteWise is an AI-powered recycling platform that turns everyday waste into rewards. Built for students, cities,
          and eco-conscious citizens, it makes sustainability tangible, fun, and measurable.
        </p>
      </section>

      {/* AI tech: describes what the code really does */}
      <section>
        <div className="text-xs font-mono uppercase tracking-widest text-accent mb-3">How the AI works</div>
        <h2 className="text-3xl md:text-4xl font-bold mb-8">Computer vision, trained on waste.</h2>
        <div className="grid md:grid-cols-2 gap-5">
          {[
            { icon: Camera, title: "Image capture", desc: "The browser opens the device camera (getUserMedia) or accepts an uploaded photo, then shrinks it to a JPEG before sending it to our server." },
            { icon: Brain, title: "Our trained vision model", desc: "A MobileNetV2 network that we fine-tuned on 2,899 photos of waste (the TrashNet dataset plus real drink-can and bottle photos, including brands popular in Egypt) recognises cardboard, glass, metal, paper, plastic and trash with 86.4% accuracy (85.5% on real-world photos). It runs on the server computer itself, with no internet, in about 0.2 seconds." },
            { icon: Sparkles, title: "A second opinion from a vision AI", desc: "When our model is less than 99% sure, Qwen3-VL, a vision-language model on the same computer, looks at the photo too. It reads labels and brands, so it knows a Fury or Pepsi bottle is plastic even when it looks like glass. Together they get 94.6% of unseen test photos right (our model alone: 87%)." },
            { icon: Cpu, title: "Confirm the exact item", desc: "The AI recognises materials, not sizes. So it only suggests: you tap the exact item, such as a 500 ml plastic bottle. Every confirmed photo becomes new training data, so retraining makes it better." },
            { icon: Database, title: "Reward logic", desc: "The server looks up the points for that item, saves the scan to your account in the SQLite database and updates your wallet. The same photo can't earn twice." },
          ].map((c) => (
            <div key={c.title} className="glass rounded-2xl p-6">
              <div className="w-10 h-10 rounded-lg bg-gradient-eco flex items-center justify-center mb-3 shadow-neon">
                <c.icon className="w-5 h-5 text-primary-foreground" />
              </div>
              <h3 className="font-bold text-lg mb-1">{c.title}</h3>
              <p className="text-sm text-muted-foreground">{c.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 glass-strong rounded-2xl p-6 font-mono text-sm overflow-x-auto">
          <div className="text-muted-foreground mb-2"># reward pipeline</div>
          <div>
            <span className="text-primary">photo</span> → <span className="text-accent">POST /api/scan</span> → <span className="text-accent">wastewise_classifier (local)</span> → {"{ material, probability }"}
          </div>
          <div>
            <span className="text-primary">material</span> → <span className="text-accent">possible catalog items</span> → sure: award · unsure: user picks
          </div>
          <div>
            <span className="text-primary">itemKey</span> → <span className="text-accent">catalog table</span> → +N points
          </div>
          <div>
            <span className="text-primary">scan</span> → <span className="text-accent">SQLite (scans, users)</span> → wallet, dashboard, leaderboard
          </div>
        </div>
      </section>

      {/* Business model */}
      <section>
        <div className="text-xs font-mono uppercase tracking-widest text-primary mb-3">Business model</div>
        <h2 className="text-3xl md:text-4xl font-bold mb-8">Value, revenue, partners.</h2>
        <div className="grid md:grid-cols-3 gap-5">
          <Card icon={Recycle} title="Value Proposition" body="Turn waste into rewards while helping the environment. Recycling becomes effortless, rewarding, and social." />
          <Card icon={TrendingUp} title="Revenue Streams" body={"• Commission from recycling companies\n• Sponsored placements from eco-brands\n• Partner reward fees"} />
          <Card icon={Building2} title="Partners" body={"• Recycling companies\n• Universities & student bodies\n• Local cafés, stores & city councils"} />
        </div>
      </section>

      {/* Audience */}
      <section>
        <div className="text-xs font-mono uppercase tracking-widest text-accent mb-3">Built for</div>
        <div className="grid md:grid-cols-3 gap-5">
          <Card icon={GraduationCap} title="Students" body="Earn rewards on campus, compete with classmates, contribute to sustainability goals." />
          <Card icon={Building2} title="City Residents" body="Make every walk through the city a chance to recycle and earn." />
          <Card icon={Store} title="Local Businesses" body="Partner with WasteWise to attract eco-conscious customers and offer redeemable perks." />
        </div>
      </section>
    </div>
  );
}

function Card({ icon: Icon, title, body }: { icon: React.ComponentType<{ className?: string }>; title: string; body: string }) {
  return (
    <div className="glass rounded-2xl p-6">
      <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center mb-3">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <h3 className="font-bold text-lg mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground whitespace-pre-line">{body}</p>
    </div>
  );
}

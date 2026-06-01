import { Link } from "wouter";
import { ArrowRight, Clock, Shield, Package, Zap, CheckCircle, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const steps = [
  {
    step: "01",
    title: "Place Your Order",
    desc: "Select your device, choose the repair, pick your parts tier and shipping speed. Get instant pricing — no surprises.",
  },
  {
    step: "02",
    title: "Ship Your Device",
    desc: "Pack it securely and ship using your preferred carrier. We're not liable until it arrives, so pack it well.",
  },
  {
    step: "03",
    title: "Track Every Step",
    desc: "From the moment we receive it, follow your repair through every stage on your personal tracking dashboard.",
  },
];

const reasons = [
  {
    icon: Clock,
    title: "24–48 Hour Turnaround",
    desc: "From the moment we receive your device. This is our core commitment — not a goal.",
  },
  {
    icon: Shield,
    title: "Transparent Pricing",
    desc: "See the full breakdown before you pay. Part cost, labor, and return shipping — all upfront.",
  },
  {
    icon: Package,
    title: "Curated Device Support",
    desc: "We focus on iPhones and select Samsung models only. That means consistent parts, faster repairs, better outcomes.",
  },
  {
    icon: Zap,
    title: "Minimal Interaction",
    desc: "Choose text or phone support. We respect your time — you'll hear from us only when it matters.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b border-border bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <span className="font-bold text-lg tracking-tight">SwiftFix</span>
          <div className="flex items-center gap-4">
            <Link href="/track/lookup">
              <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                Track Order
              </span>
            </Link>
            <Link href="/admin">
              <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                Admin
              </span>
            </Link>
            <Link href="/order/new">
              <Button size="sm" data-testid="button-start-repair">
                Start Repair <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-24">
        <div className="max-w-3xl">
          <Badge variant="secondary" className="mb-6 text-xs font-medium tracking-wide uppercase">
            Mail-in Repair Service
          </Badge>
          <h1 className="text-5xl font-extrabold tracking-tight text-foreground leading-tight mb-6">
            Professional device repair.{" "}
            <span className="text-primary">No shop visits. No waiting rooms.</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-10 leading-relaxed max-w-2xl">
            Ship your iPhone or Samsung device and get it back repaired within 24–48 hours. Fixed pricing,
            real-time tracking, and minimal conversation.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/order/new">
              <Button size="lg" className="px-8" data-testid="button-hero-cta">
                Get a Repair Quote <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/track/lookup">
              <Button size="lg" variant="outline" data-testid="button-track-order">
                Track Your Order
              </Button>
            </Link>
          </div>
          <div className="mt-8 flex items-center gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4 text-green-500" /> Upfront pricing</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4 text-green-500" /> 24–48 hr turnaround</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4 text-green-500" /> Real-time tracking</span>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-border bg-secondary/30">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <div className="mb-12">
            <h2 className="text-3xl font-bold tracking-tight mb-3">How it works</h2>
            <p className="text-muted-foreground">Three steps from broken to repaired and back in your hands.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((s) => (
              <div key={s.step} className="relative" data-testid={`card-step-${s.step}`}>
                <div className="text-6xl font-black text-primary/10 mb-4 leading-none">{s.step}</div>
                <h3 className="text-lg font-semibold mb-2">{s.title}</h3>
                <p className="text-muted-foreground leading-relaxed text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="mb-12">
          <h2 className="text-3xl font-bold tracking-tight mb-3">Why SwiftFix</h2>
          <p className="text-muted-foreground">Built for people who hate the in-person repair shop experience.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          {reasons.map((r) => (
            <div
              key={r.title}
              className="border border-border rounded-lg p-6 hover:border-primary/40 transition-colors"
              data-testid={`card-reason-${r.title.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <r.icon className="h-5 w-5 text-primary mb-4" />
              <h3 className="font-semibold mb-2">{r.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{r.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Devices we support */}
      <section className="border-t border-border bg-secondary/30">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <div className="mb-10">
            <h2 className="text-3xl font-bold tracking-tight mb-3">Supported devices</h2>
            <p className="text-muted-foreground">We focus on what we do best — iPhones and Samsung Galaxy devices.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="border border-border rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-lg font-bold">Apple iPhone</span>
                <Badge variant="secondary">Full lineup</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Every iPhone from the original through iPhone 17 Pro Max and iPhone Air — including all SE generations.
              </p>
            </div>
            <div className="border border-border rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-lg font-bold">Samsung Galaxy</span>
                <Badge variant="secondary">S, Note, A series</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Galaxy S7 through S25 Ultra, Note 8 through Note 20 Ultra, and Galaxy A series from A02 through A73.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <h2 className="text-3xl font-bold tracking-tight mb-4">Ready to get your device fixed?</h2>
        <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
          Takes 3 minutes to order. Your device ships back repaired in 24–48 hours.
        </p>
        <Link href="/order/new">
          <Button size="lg" className="px-10" data-testid="button-bottom-cta">
            Start Your Repair <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="max-w-6xl mx-auto px-6 py-8 flex items-center justify-between text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">SwiftFix</span>
          <div className="flex items-center gap-6">
            <Link href="/order/new"><span className="hover:text-foreground transition-colors cursor-pointer">Start Repair</span></Link>
            <Link href="/track/lookup"><span className="hover:text-foreground transition-colors cursor-pointer">Track Order</span></Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

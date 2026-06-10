import { Link } from "wouter";
import { ArrowRight, Clock, Shield, Package, Zap, CheckCircle, Truck, Star, Award, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { motion } from "framer-motion";

// ─── Sample pricing used on homepage ───────────────────────────────────────
const PRICING_TABLE = [
  {
    repair: "Screen Replacement",
    prices: [
      { model: "iPhone 15 / 16", from: 89 },
      { model: "iPhone 15 Pro / Max", from: 129 },
      { model: "Samsung Galaxy S24", from: 99 },
      { model: "Galaxy S24 Ultra", from: 145 },
    ],
  },
  {
    repair: "Battery Replacement",
    prices: [
      { model: "Any iPhone", from: 48 },
      { model: "iPhone Pro / Max", from: 62 },
      { model: "Samsung Galaxy S", from: 48 },
      { model: "Samsung Galaxy A", from: 42 },
    ],
  },
  {
    repair: "Back Glass",
    prices: [
      { model: "iPhone 12–14", from: 53 },
      { model: "iPhone 15–16", from: 61 },
      { model: "Samsung Galaxy S", from: 53 },
      { model: "Galaxy Note", from: 58 },
    ],
  },
];

// ─── FAQ data (for customer clarity) ─────────────────────────────────────────
const FAQ = [
  {
    q: "How does the mail-in repair process work?",
    a: "Select your device and repair, get instant pricing, and place your order. We email a prepaid shipping label. Pack your device securely and drop it off. We repair it in 24-48 hours of arrival and ship it back with tracking.",
  },
  {
    q: "How long does a repair take?",
    a: "Most repairs are completed within 24 hours of us receiving your device. Total turnaround is typically 4-6 days including shipping both ways, depending on the shipping speed you choose.",
  },
  {
    q: "Is my device safe during shipping?",
    a: "Yes. We have processed thousands of mail-in repairs with zero lost devices. Use a padded mailer or small box with bubble wrap, include a note with your order number, and ship with tracking. We recommend USPS Priority, UPS, or FedEx Ground.",
  },
  {
    q: "Do you offer a warranty?",
    a: "Every completed repair comes with a 90-day warranty on parts and labor. If the same issue returns within 90 days, we fix it free. We also have a no-fix, no-fee guarantee.",
  },
  {
    q: "What if my device has multiple issues?",
    a: "Our technicians will diagnose the device upon arrival. We will contact you with a full assessment and updated quote before performing any additional work. You only pay for approved repairs.",
  },
  {
    q: "How do I track my repair?",
    a: "Use the Track Order link and enter your order number (or email). You'll see real-time status updates, photos if applicable, and tracking numbers for both inbound and return shipments.",
  },
];

// ─── Steps ──────────────────────────────────────────────────────────────────
const steps = [
  {
    step: "01",
    title: "Place Your Order",
    desc: "Select your device, repair type, parts tier, and shipping speed. Instant pricing — no hidden fees.",
  },
  {
    step: "02",
    title: "Ship Your Device",
    desc: "We email you a prepaid shipping label the moment your order is confirmed. Pack securely, drop it off — done.",
  },
  {
    step: "03",
    title: "We Repair It",
    desc: "Your device is repaired within 24–48 hours of arrival. 90-day warranty included on every repair.",
  },
  {
    step: "04",
    title: "Get It Back",
    desc: "We ship it back via your chosen speed. Track every step at swiftfix.repairs/track.",
  },
];

// FAQ now uses the animated shadcn Accordion for smooth expand/collapse + full a11y/keyboard support.

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b border-border bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-lg tracking-tight">SwiftFix</span>
            <Badge variant="secondary" className="text-xs hidden sm:inline-flex">90-day warranty</Badge>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/track/lookup">
              <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer hidden sm:inline">
                Track Order
              </span>
            </Link>
            <Link href="/admin">
              <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer hidden sm:inline">
                Admin
              </span>
            </Link>
            <ThemeToggle />
            <Link href="/start">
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
            Mail-in Repair · Ships Back in 24–48 hrs
          </Badge>
          <h1 className="text-5xl font-extrabold tracking-tight text-foreground leading-tight mb-6">
            Professional device repair.{" "}
            <span className="text-primary">No shop visits. No waiting rooms.</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-10 leading-relaxed max-w-2xl">
            Ship your iPhone <span className="text-foreground font-medium">or Samsung Galaxy</span> with our <strong className="text-foreground">prepaid label</strong> and get it back repaired within 24–48 hours.
            Transparent pricing, real-time tracking, 90-day warranty on every repair. Built for real people by a small team that loves fixing phones.
          </p>
          <div className="flex items-center gap-4 flex-wrap">
            <Link href="/start">
              <Button size="lg" className="px-8" data-testid="button-hero-cta">
                Get a Free Quote <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/track/lookup">
              <Button size="lg" variant="outline" data-testid="button-track-order">
                Track Your Order
              </Button>
            </Link>
          </div>
          <div className="mt-8 flex items-center flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4 text-green-500" /> No fix, no fee</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4 text-green-500" /> 90-day warranty</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4 text-green-500" /> Prepaid shipping label</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4 text-green-500" /> Real-time tracking</span>
          </div>
        </div>
      </section>

      {/* Trust stats */}
      <section className="border-y border-border bg-secondary/30">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: "14800", suffix: "+", label: "Repairs completed" },
              { value: "98.3", suffix: "%", label: "Customer satisfaction" },
              { value: "4.9", suffix: "", label: "Average rating", icon: <Star className="h-5 w-5 text-yellow-400 fill-yellow-400 mb-0.5" /> },
              { value: "31", suffix: " hrs", label: "Average turnaround" },
            ].map((stat, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                viewport={{ once: true }}
              >
                <div className="text-3xl font-extrabold text-primary mb-1 flex items-center justify-center gap-1">
                  {stat.value}{stat.suffix}
                  {stat.icon}
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Accordion (early for customer clarity, below hero + trust) */}
      <section className="max-w-2xl mx-auto px-6 py-12 border-y border-border bg-secondary/20">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold tracking-tight mb-2">Frequently asked questions</h2>
          <p className="text-muted-foreground text-sm">Everything you need to know before you ship your device.</p>
        </div>
        <Accordion type="single" collapsible className="border border-border rounded-lg bg-background overflow-hidden">
          {FAQ.map((item, index) => (
            <AccordionItem key={index} value={`faq-${index}`}>
              <AccordionTrigger className="px-6 text-left font-medium text-sm hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="px-6 text-sm text-muted-foreground leading-relaxed">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* Pricing table */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="mb-10">
          <h2 className="text-3xl font-bold tracking-tight mb-3">Transparent pricing</h2>
          <p className="text-muted-foreground">
            Starting prices for our most common repairs. Final price confirmed instantly in the order wizard — no surprises at checkout.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 mb-6">
          {PRICING_TABLE.map((section) => (
            <div 
              key={section.repair} 
              className="border border-border rounded-lg overflow-hidden transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 dark:hover:shadow-lg/50 group"
            >
              <div className="px-5 py-3 bg-secondary/50 border-b border-border">
                <span className="font-semibold text-sm">{section.repair}</span>
              </div>
              <div className="divide-y divide-border">
                {section.prices.map((row) => (
                  <div key={row.model} className="flex items-center justify-between px-5 py-3">
                    <span className="text-sm text-muted-foreground">{row.model}</span>
                    <span className="text-sm font-semibold text-foreground">from ${row.from}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Prices vary by parts tier (OEM / Premium / Standard) and shipping speed. Get exact pricing in under 2 minutes.{" "}
          <Link href="/start"><span className="text-primary underline cursor-pointer">Start your quote →</span></Link>
        </p>
      </section>

      {/* Guarantees */}
      <section className="border-y border-border bg-secondary/30">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="flex gap-4">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <RotateCcw className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">No fix, no fee</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">If we can't repair your device, you pay nothing. We'll ship it back at our cost.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Award className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">90-day warranty</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">Every repair is covered for 90 days. Same issue returns? We fix it free, no questions asked.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Price lock guarantee</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">The price you see in the wizard is the price you pay. We call you before doing any extra work.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="mb-12">
          <h2 className="text-3xl font-bold tracking-tight mb-3">How it works</h2>
          <p className="text-muted-foreground">Four steps. Most orders are back in your hands within 4–6 days total.</p>
        </div>
        <div className="grid md:grid-cols-4 gap-8">
          {steps.map((s) => (
            <div 
              key={s.step} 
              className="relative p-4 -mx-4 rounded-lg transition-all duration-200 hover:bg-accent/30 hover:-translate-y-0.5 group"
            >
              <div className="text-6xl font-black text-primary/10 mb-4 leading-none transition-transform group-hover:scale-105">{s.step}</div>
              <h3 className="text-base font-semibold mb-2">{s.title}</h3>
              <p className="text-muted-foreground leading-relaxed text-sm">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Social proof */}
      <section className="border-y border-border bg-secondary/30">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <h2 className="text-2xl font-bold tracking-tight mb-10 text-center">What customers say</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: "Sarah K.",
                device: "iPhone 15 Pro",
                text: "Cracked screen on a Monday, ordered same day, had my phone back repaired by Thursday. Genuinely shocked at how smooth the process was.",
                stars: 5,
              },
              {
                name: "Marcus T.",
                device: "Galaxy S24 Ultra",
                text: "The prepaid label made it so easy. Dropped it at the post office, got a tracking update when they received it, and it was back in 2 days. Unreal.",
                stars: 5,
              },
              {
                name: "Priya M.",
                device: "iPhone 14",
                text: "Battery was at 71% health. Replaced it for $48. The tracking page is actually genuinely useful — could see exactly what stage it was at the whole time.",
                stars: 5,
              },
            ].map((r) => (
              <div key={r.name} className="border border-border rounded-lg p-5">
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: r.stars }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-sm leading-relaxed mb-4 text-foreground/80">&ldquo;{r.text}&rdquo;</p>
                <div>
                  <span className="text-sm font-semibold">{r.name}</span>
                  <span className="text-xs text-muted-foreground ml-2">{r.device}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Supported devices */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="mb-10">
          <h2 className="text-3xl font-bold tracking-tight mb-3">Supported devices</h2>
          <p className="text-muted-foreground">We focus on what we do best — iPhones and Samsung Galaxy devices.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="border border-border rounded-lg p-6 transition-all duration-200 hover:shadow-sm hover:border-primary/30 group">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-base font-bold group-hover:text-primary transition-colors">Apple iPhone</span>
              <Badge variant="secondary">All models</Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Every iPhone from the original through iPhone 17 Pro Max and iPhone Air — including all SE generations.
            </p>
            <div className="text-xs text-muted-foreground">
              iPhone SE · iPhone 6s through 17 Pro Max · iPhone Air
            </div>
          </div>
          <div className="border border-border rounded-lg p-6 ring-1 ring-primary/20 transition-all duration-200 hover:shadow-md hover:ring-primary/40 group">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-base font-bold group-hover:text-primary transition-colors">Samsung Galaxy</span>
              <Badge className="bg-primary text-primary-foreground">S · Note · A · Z Fold/Flip</Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              We repair a ton of Samsungs — S8 through S25 Ultra, all popular Notes, A-series (A10–A55), and Z Folds/Flips. Samsung is a big part of what we do every day.
            </p>
            <div className="text-xs text-muted-foreground">
              Galaxy S8–S25 Ultra · Note 8–20 Ultra · A10–A55 · Z Fold 2–5 / Flip 3–5
            </div>
          </div>
        </div>
      </section>

      {/* (FAQ moved higher for better customer clarity flow) */}

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <h2 className="text-3xl font-bold tracking-tight mb-4">Ready to get your device fixed?</h2>
        <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
          Takes 3 minutes to order. Prepaid label emailed instantly. Back in your hands in 24–48 hours.
        </p>
        <Link href="/start">
          <Button size="lg" className="px-10" data-testid="button-bottom-cta">
            Start Your Repair <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
        <p className="text-xs text-muted-foreground mt-4">No fix, no fee · 90-day warranty · Free prepaid label</p>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="max-w-6xl mx-auto px-6 py-8 flex items-center justify-between text-sm text-muted-foreground">
          <div>
            <span className="font-semibold text-foreground">SwiftFix Repairs</span>
            <span className="ml-3 text-xs">90-day warranty on all repairs</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/start"><span className="hover:text-foreground transition-colors cursor-pointer">Start Repair</span></Link>
            <Link href="/track/lookup"><span className="hover:text-foreground transition-colors cursor-pointer">Track Order</span></Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

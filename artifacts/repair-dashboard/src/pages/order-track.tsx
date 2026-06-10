import { useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, CheckCircle, Circle, Clock, Loader2, Package, Search, Truck, Printer, Award, ExternalLink } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTrackOrder, getTrackOrderQueryKey } from "@workspace/api-client-react";
import { PackingInstructions } from "@/components/packing-instructions";

const STATUS_STEPS = [
  { key: "received", label: "Received", desc: "Device arrived at our facility" },
  { key: "in_queue", label: "In Queue", desc: "Awaiting technician assignment" },
  { key: "in_repair", label: "In Repair", desc: "Technician working on your device" },
  { key: "quality_check", label: "Quality Check", desc: "Testing repair before shipment" },
  { key: "completed", label: "Completed", desc: "Repair complete and packaged" },
  { key: "shipped", label: "Shipped", desc: "On its way back to you" },
] as const;

const STATUS_ORDER = ["pending", "received", "in_queue", "in_repair", "quality_check", "completed", "shipped"];

// Estimated return date calculator
function getEstimatedReturnDate(createdAt: string, shippingSpeed: string): string {
  const created = new Date(createdAt);
  // Transit in: ~2-3 business days
  // Repair: 24-48h
  // Return transit: overnight=1, two_day=2, ground=5 days
  const transitIn = 2; // days
  const repairDays = 2;
  const returnDays = shippingSpeed === "overnight" ? 1 : shippingSpeed === "two_day" ? 2 : 5;
  const total = transitIn + repairDays + returnDays;

  const est = new Date(created);
  let added = 0;
  while (added < total) {
    est.setDate(est.getDate() + 1);
    const dow = est.getDay();
    if (dow !== 0 && dow !== 6) added++;
  }
  return est.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    received: "bg-blue-100 text-blue-800",
    in_queue: "bg-indigo-100 text-indigo-800",
    in_repair: "bg-purple-100 text-purple-800",
    quality_check: "bg-orange-100 text-orange-800",
    completed: "bg-green-100 text-green-800",
    shipped: "bg-teal-100 text-teal-800",
  };
  const labels: Record<string, string> = {
    pending: "Pending",
    received: "Received",
    in_queue: "In Queue",
    in_repair: "In Repair",
    quality_check: "Quality Check",
    completed: "Completed",
    shipped: "Shipped",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${colors[status] ?? "bg-muted text-muted-foreground"}`} data-testid="status-badge">
      {labels[status] ?? status}
    </span>
  );
}

// Printable shipping label modal (with smooth enter/exit animation)
function ShippingLabelModal({ order, onClose }: { order: { orderNumber: string; customerName: string; customerEmail: string }; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="bg-background border border-border rounded-xl p-6 max-w-md w-full" 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-base">Prepaid Shipping Label</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl leading-none">×</button>
        </div>

        {/* Printable label area */}
        <div className="border-2 border-dashed border-border rounded-lg p-5 mb-5 font-mono text-xs">
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="text-base font-black mb-0.5">USPS PRIORITY MAIL</div>
              <div className="text-muted-foreground">Prepaid · No postage needed</div>
            </div>
            <div className="text-right">
              <div className="font-bold">{order.orderNumber}</div>
              <div className="text-muted-foreground">Reference</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-muted-foreground mb-1 text-xs uppercase tracking-wide">From</div>
              <div className="font-semibold">{order.customerName}</div>
              <div className="text-muted-foreground">{order.customerEmail}</div>
            </div>
            <div>
              <div className="text-muted-foreground mb-1 text-xs uppercase tracking-wide">To</div>
              <div className="font-bold">SwiftFix Repairs</div>
              <div className="text-muted-foreground">1234 Repair Ave, Suite 100</div>
              <div className="text-muted-foreground">Austin, TX 78701</div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-border text-center">
            <div className="flex justify-center gap-0.5 mb-1">
              {Array.from({ length: 32 }).map((_, i) => (
                <div key={i} className={`h-8 w-px ${i % 3 === 0 ? "bg-foreground" : "bg-foreground/40"}`} />
              ))}
            </div>
            <div className="text-muted-foreground tracking-widest">9400111899 2234 5678 9012</div>
          </div>
        </div>

        <div className="space-y-3 text-sm text-muted-foreground mb-5">
          <p className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Include a note with your order number inside the box</p>
          <p className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Wrap device in bubble wrap or foam padding</p>
          <p className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Disable Find My iPhone / Find My Device before shipping</p>
          <p className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Drop off at any USPS location — no appointment needed</p>
        </div>

        <Button className="w-full" onClick={() => window.print()}>
          <Printer className="h-4 w-4 mr-2" /> Print This Label
        </Button>
      </motion.div>
    </div>
  );
}

function LookupForm({ onSearch }: { onSearch: (n: string) => void }) {
  const [val, setVal] = useState("");
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <nav className="border-b border-border">
        <div className="max-w-lg mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/">
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
              <ArrowLeft className="h-4 w-4" /> Home
            </span>
          </Link>
          <span className="font-bold text-sm">Track Order</span>
          <div />
        </div>
      </nav>
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-sm text-center">
          <Package className="h-12 w-12 text-primary mx-auto mb-6" />
          <h1 className="text-2xl font-bold mb-2">Track your repair</h1>
          <p className="text-muted-foreground text-sm mb-8">Enter your order number to see the current status.</p>
          <div className="flex gap-2">
            <Input
              placeholder="SF-XXXXX-XXXX"
              value={val}
              onChange={(e) => setVal(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && val.trim() && onSearch(val.trim())}
              className="h-11"
              data-testid="input-order-number"
            />
            <Button
              onClick={() => val.trim() && onSearch(val.trim())}
              disabled={!val.trim()}
              className="h-11 px-4"
              data-testid="button-track-search"
            >
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrackingView({ orderNumber }: { orderNumber: string }) {
  const [showLabel, setShowLabel] = useState(false);
  const { data, isLoading, isError } = useTrackOrder(orderNumber, {
    query: { queryKey: getTrackOrderQueryKey(orderNumber) },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <nav className="border-b border-border">
          <div className="max-w-2xl mx-auto px-6 h-14 flex items-center">
            <Link href="/track/lookup">
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                <ArrowLeft className="h-4 w-4" /> Back
              </span>
            </Link>
          </div>
        </nav>
        <div className="flex-1 flex items-center justify-center text-center px-6">
          <div>
            <h2 className="text-xl font-bold mb-2">Order not found</h2>
            <p className="text-muted-foreground text-sm mb-6">We couldn't find an order with number <strong>{orderNumber}</strong>.</p>
            <Link href="/track/lookup">
              <Button variant="outline" data-testid="button-try-again">Try again</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { order, timeline } = data;
  const currentIdx = STATUS_ORDER.indexOf(order.status);
  const isCompleted = ["completed", "shipped"].includes(order.status);
  const estimatedReturn = order.status !== "shipped" ? getEstimatedReturnDate(order.createdAt, order.shippingSpeed) : null;

  const tierLabels: Record<string, string> = {
    oem: "OEM Grade",
    premium: "Premium Aftermarket",
    standard: "Standard Aftermarket",
  };
  const shippingLabels: Record<string, string> = {
    overnight: "Overnight",
    two_day: "2-Day",
    ground: "Ground",
  };

  return (
    <div className="min-h-screen bg-background">
      <AnimatePresence>
        {showLabel && (
          <ShippingLabelModal
            order={{ orderNumber: order.orderNumber, customerName: order.customerName, customerEmail: order.customerEmail }}
            onClose={() => setShowLabel(false)}
          />
        )}
      </AnimatePresence>

      <nav className="border-b border-border bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/track/lookup">
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
              <ArrowLeft className="h-4 w-4" /> Back
            </span>
          </Link>
          <span className="font-mono text-sm font-medium" data-testid="text-order-number">{order.orderNumber}</span>
          <StatusBadge status={order.status} />
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-6 py-10 space-y-6">

        {/* Overall progress bar with animation */}
        <div className="mb-2">
          <div className="flex justify-between text-[10px] text-muted-foreground mb-1.5">
            <span>Progress</span>
            <span>{Math.round(((currentIdx + 1) / STATUS_ORDER.length) * 100)}%</span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-primary rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${Math.round(((currentIdx + 1) / STATUS_ORDER.length) * 100)}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
          </div>
        </div>

        {/* Pending: prepaid label CTA */}
        {order.status === "pending" && (
          <div className="border border-primary/30 bg-primary/5 rounded-lg p-5">
            <div className="flex items-start gap-4">
              <div className="h-9 w-9 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                <Truck className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold mb-1">Your prepaid shipping label is ready</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Print it and drop your device at any USPS location. No postage needed — it's on us.
                </p>
                <div className="flex items-center gap-3">
                  <Button size="sm" onClick={() => setShowLabel(true)} data-testid="button-print-label">
                    <Printer className="h-3.5 w-3.5 mr-1.5" /> Print Shipping Label
                  </Button>
                  <span className="text-xs text-muted-foreground">USPS Priority Mail · Prepaid</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Estimated return date */}
        {estimatedReturn && order.status !== "pending" && (
          <div className="border border-border rounded-lg p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-primary" />
              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Estimated Return</div>
                <div className="font-semibold text-sm">{estimatedReturn}</div>
              </div>
            </div>
            <span className="text-xs text-muted-foreground">Based on {shippingLabels[order.shippingSpeed] ?? order.shippingSpeed} return</span>
          </div>
        )}

        {/* Shipping address on file (Phase 4) */}
        {(order as any).shippingAddress && (
          <div className="border border-border rounded-lg p-4 bg-muted/30">
            <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Return ship-to address</div>
            <div className="text-sm font-medium whitespace-pre-line">{(order as any).shippingAddress}</div>
          </div>
        )}

        {/* Return tracking */}
        {order.returnTrackingNumber && (
          <div className="border border-border rounded-lg p-4">
            <div className="flex items-center gap-2 mb-1">
              <Truck className="h-4 w-4 text-primary" />
              <span className="font-semibold text-sm">Return Tracking</span>
            </div>
            <p className="text-xs text-muted-foreground mb-2">Your device is on its way back to you.</p>
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm font-medium" data-testid="text-tracking-number">{order.returnTrackingNumber}</span>
              <a
                href={`https://tools.usps.com/go/TrackConfirmAction?qtc_tLabels1=${order.returnTrackingNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary flex items-center gap-1 hover:underline"
              >
                Track on USPS <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}

        {/* Status timeline */}
        <div className="border border-border rounded-lg p-6">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-6">Repair Progress</h2>
          <div className="space-y-0">
            {STATUS_STEPS.map((s, i) => {
              const stepIdx = STATUS_ORDER.indexOf(s.key);
              const done = stepIdx < currentIdx;
              const active = stepIdx === currentIdx;
              const pending = stepIdx > currentIdx;
              const timelineEntry = timeline.find((t) => t.status === s.key);
              return (
                <div key={s.key} className="flex gap-4" data-testid={`timeline-step-${s.key}`}>
                  <div className="flex flex-col items-center">
                    <motion.div 
                      className={`h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                        done ? "bg-primary text-primary-foreground" :
                        active ? "bg-primary text-primary-foreground ring-2 ring-primary/30" :
                        "bg-muted text-muted-foreground"
                      }`}
                      animate={active ? { scale: 1.05 } : { scale: 1 }}
                      transition={{ duration: 0.8, repeat: active ? Infinity : 0, repeatType: "reverse" }}
                    >
                      {done ? <CheckCircle className="h-4 w-4" /> : active ? <Clock className="h-4 w-4 animate-pulse" /> : <Circle className="h-3.5 w-3.5" />}
                    </motion.div>
                    {i < STATUS_STEPS.length - 1 && (
                      <div className={`w-px flex-1 my-1 ${done ? "bg-primary" : "bg-border"}`} style={{ minHeight: "28px" }} />
                    )}
                  </div>
                  <div className="pb-6">
                    <div className={`text-sm font-medium ${pending ? "text-muted-foreground" : "text-foreground"}`}>{s.label}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{s.desc}</div>
                    {timelineEntry && (
                      <div className="text-xs text-muted-foreground mt-1 font-mono">
                        {new Date(timelineEntry.timestamp).toLocaleString()}
                        {timelineEntry.note && <span className="ml-2 text-foreground/60">— {timelineEntry.note}</span>}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Warranty notice for completed */}
        {isCompleted && (
          <div className="border border-green-200 bg-green-50 rounded-lg p-4 flex items-start gap-3">
            <Award className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-green-800 text-sm">90-Day Warranty Active</div>
              <p className="text-xs text-green-700 mt-0.5">
                Your repair is covered until {(() => {
                  const d = new Date();
                  d.setDate(d.getDate() + 90);
                  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
                })()} . If the same issue returns, we'll fix it free.
              </p>
            </div>
          </div>
        )}

        {/* Order details */}
        <div className="border border-border rounded-lg p-6">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-4">Order Details</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Device</dt>
              <dd className="font-medium" data-testid="text-device">{order.deviceDisplayName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Repair</dt>
              <dd className="font-medium">{order.repairTypeName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Parts tier</dt>
              <dd className="font-medium">{tierLabels[order.partTier] ?? order.partTier}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Return shipping</dt>
              <dd className="font-medium">{shippingLabels[order.shippingSpeed] ?? order.shippingSpeed}</dd>
            </div>
            <div className="border-t border-border pt-3 flex justify-between font-bold">
              <dt>Total paid</dt>
              <dd data-testid="text-total">${order.totalPrice.toFixed(2)}</dd>
            </div>
          </dl>
        </div>

        {/* Packing checklist — only for pending orders */}
        {order.status === "pending" && (
          <div className="border border-border rounded-lg p-5 bg-secondary/30">
            <h3 className="font-semibold text-sm mb-3">Before you ship: checklist</h3>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Back up all data (photos, contacts, apps)</li>
              <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Disable Find My iPhone / Find My Device</li>
              <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Remove SIM card and any case or screen protector</li>
              <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Include order number <strong>{order.orderNumber}</strong> on a note inside the box</li>
              <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Wrap in bubble wrap — we recommend a small shipping box</li>
            </ul>
            <p className="text-xs text-muted-foreground mt-4">
              Not liable for devices in transit. Consider carrier insurance for premium devices (&gt;$500 value).
            </p>
            <div className="mt-4">
              <PackingInstructions orderNumber={order.orderNumber} customerName={order.customerName} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrderTrack() {
  const [matchTrack, trackParams] = useRoute("/track/:orderNumber");
  const [matchOrder, orderParams] = useRoute("/order/:orderNumber");
  const orderNumber = trackParams?.orderNumber ?? orderParams?.orderNumber;

  if ((matchTrack || matchOrder) && orderNumber && orderNumber !== "lookup" && orderNumber !== "new") {
    return <TrackingView orderNumber={orderNumber} />;
  }

  return <LookupForm onSearch={(n) => { window.location.href = `/order/${n}`; }} />;
}

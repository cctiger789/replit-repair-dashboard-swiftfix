import { useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, CheckCircle, Circle, Clock, Loader2, Package, Search, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useTrackOrder, getTrackOrderQueryKey } from "@workspace/api-client-react";

const STATUS_STEPS = [
  { key: "received", label: "Received", desc: "Device arrived at our facility" },
  { key: "in_queue", label: "In Queue", desc: "Awaiting technician assignment" },
  { key: "in_repair", label: "In Repair", desc: "Technician working on your device" },
  { key: "quality_check", label: "Quality Check", desc: "Testing repair before shipment" },
  { key: "completed", label: "Completed", desc: "Repair complete and packaged" },
  { key: "shipped", label: "Shipped", desc: "On its way back to you" },
] as const;

const STATUS_ORDER = ["pending", "received", "in_queue", "in_repair", "quality_check", "completed", "shipped"];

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
      <nav className="border-b border-border bg-background/95 backdrop-blur sticky top-0 z-50">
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

      <div className="max-w-2xl mx-auto px-6 py-10 space-y-8">
        {/* Status timeline */}
        <div className="border border-border rounded-lg p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-6">Repair Progress</h2>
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
                    <div className={`h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                      done ? "bg-primary text-primary-foreground" :
                      active ? "bg-primary text-primary-foreground ring-2 ring-primary/30" :
                      "bg-muted text-muted-foreground"
                    }`}>
                      {done ? <CheckCircle className="h-4 w-4" /> : active ? <Clock className="h-4 w-4 animate-pulse" /> : <Circle className="h-3.5 w-3.5" />}
                    </div>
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

        {/* Return tracking */}
        {order.returnTrackingNumber && (
          <div className="border border-primary/30 bg-primary/5 rounded-lg p-5">
            <div className="flex items-center gap-2 mb-1">
              <Truck className="h-4 w-4 text-primary" />
              <span className="font-semibold text-sm">Return Tracking</span>
            </div>
            <p className="text-sm text-muted-foreground">Your device is on its way back.</p>
            <p className="font-mono text-sm mt-2 font-medium" data-testid="text-tracking-number">{order.returnTrackingNumber}</p>
          </div>
        )}

        {/* Order details */}
        <div className="border border-border rounded-lg p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Order Details</h2>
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

        {/* Packing info if pending */}
        {order.status === "pending" && (
          <div className="border border-border rounded-lg p-6 bg-secondary/30">
            <h2 className="font-semibold mb-3">Next: Ship your device</h2>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Remove all personal data and disable Find My</li>
              <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Wrap device in bubble wrap, place in a padded box</li>
              <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Include your order number ({order.orderNumber}) on a note inside</li>
              <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Ship via USPS, UPS, or FedEx — we recommend using a tracked service</li>
            </ul>
            <p className="text-xs text-muted-foreground mt-4">
              We are not liable for devices in transit. Insurance is recommended for premium devices.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrderTrack() {
  const [matchLookup] = useRoute("/track/lookup");
  const [matchOrder, params] = useRoute("/track/:orderNumber");

  if (matchOrder && params?.orderNumber && params.orderNumber !== "lookup") {
    return <TrackingView orderNumber={params.orderNumber} />;
  }

  return <LookupForm onSearch={(n) => window.location.href = `/track/${n}`} />;
}

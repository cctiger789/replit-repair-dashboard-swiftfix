import { useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, Loader2, CheckCircle, Truck, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetOrder,
  useUpdateOrderStatus,
  useUpdateOrderTracking,
  getGetOrderQueryKey,
  getGetOrderStatsQueryKey,
  getGetRecentActivityQueryKey,
  getListOrdersQueryKey,
} from "@workspace/api-client-react";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  received: "Received",
  in_queue: "In Queue",
  in_repair: "In Repair",
  quality_check: "Quality Check",
  completed: "Completed",
  shipped: "Shipped",
};

const STATUS_ORDER = ["pending", "received", "in_queue", "in_repair", "quality_check", "completed", "shipped"];

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  received: "bg-blue-100 text-blue-800",
  in_queue: "bg-indigo-100 text-indigo-800",
  in_repair: "bg-purple-100 text-purple-800",
  quality_check: "bg-orange-100 text-orange-800",
  completed: "bg-green-100 text-green-800",
  shipped: "bg-teal-100 text-teal-800",
};

const TIER_LABELS: Record<string, string> = {
  oem: "OEM Grade",
  premium: "Premium Aftermarket",
  standard: "Standard Aftermarket",
};

const SHIPPING_LABELS: Record<string, string> = {
  overnight: "Overnight",
  two_day: "2-Day",
  ground: "Ground",
};

export default function AdminOrderDetail() {
  const [, params] = useRoute("/admin/orders/:id");
  const orderId = params?.id ? parseInt(params.id, 10) : 0;

  const queryClient = useQueryClient();
  const [newStatus, setNewStatus] = useState<string>("");
  const [statusNote, setStatusNote] = useState("");
  const [trackingInput, setTrackingInput] = useState("");

  const { data, isLoading, isError } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) },
  });

  const updateStatus = useUpdateOrderStatus();
  const updateTracking = useUpdateOrderTracking();

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getGetOrderQueryKey(orderId) });
    queryClient.invalidateQueries({ queryKey: getGetOrderStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRecentActivityQueryKey({ limit: 15 }) });
    queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey({ limit: 50 }) });
  };

  const handleStatusUpdate = () => {
    if (!newStatus) return;
    updateStatus.mutate(
      { id: orderId, data: { status: newStatus as any, note: statusNote || undefined } },
      { onSuccess: () => { setNewStatus(""); setStatusNote(""); invalidateAll(); } }
    );
  };

  const handleTrackingUpdate = () => {
    if (!trackingInput.trim()) return;
    updateTracking.mutate(
      { id: orderId, data: { returnTrackingNumber: trackingInput.trim() } },
      { onSuccess: () => { setTrackingInput(""); invalidateAll(); } }
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-center px-6">
        <div>
          <h2 className="text-xl font-bold mb-2">Order not found</h2>
          <Link href="/admin"><Button variant="outline">Back to dashboard</Button></Link>
        </div>
      </div>
    );
  }

  const { order, timeline } = data;
  const nextStatuses = STATUS_ORDER.filter((s) => s !== order.status);

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/admin">
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
              <ArrowLeft className="h-4 w-4" /> Dashboard
            </span>
          </Link>
          <span className="font-mono text-sm font-medium" data-testid="text-order-number">{order.orderNumber}</span>
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLORS[order.status] ?? ""}`} data-testid="status-badge">
            {STATUS_LABELS[order.status] ?? order.status}
          </span>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: details + controls */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order info */}
            <div className="border border-border rounded-lg p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Order Info</h2>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted-foreground mb-0.5">Customer</dt>
                  <dd className="font-medium" data-testid="text-customer">{order.customerName}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground mb-0.5">Email</dt>
                  <dd className="font-medium">{order.customerEmail}</dd>
                </div>
                {order.customerPhone && (
                  <div>
                    <dt className="text-muted-foreground mb-0.5">Phone</dt>
                    <dd className="font-medium">{order.customerPhone}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-muted-foreground mb-0.5">Contact pref.</dt>
                  <dd className="font-medium capitalize">{order.contactPreference}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground mb-0.5">Device</dt>
                  <dd className="font-medium" data-testid="text-device">{order.deviceDisplayName}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground mb-0.5">Repair</dt>
                  <dd className="font-medium">{order.repairTypeName}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground mb-0.5">Parts tier</dt>
                  <dd className="font-medium">{TIER_LABELS[order.partTier] ?? order.partTier}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground mb-0.5">Return shipping</dt>
                  <dd className="font-medium">{SHIPPING_LABELS[order.shippingSpeed] ?? order.shippingSpeed}</dd>
                </div>
                {order.issueDescription && (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground mb-0.5">Issue description</dt>
                    <dd className="font-medium">{order.issueDescription}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-muted-foreground mb-0.5">Ordered</dt>
                  <dd className="font-medium">{new Date(order.createdAt).toLocaleString()}</dd>
                </div>
              </dl>

              {/* Phase 4 shipping address visible for small team ops */}
              {(order as any).shippingAddress && (
                <div className="mt-4 pt-4 border-t text-xs">
                  <div className="uppercase tracking-wide text-muted-foreground mb-1 flex items-center gap-1"><MapPin className="h-3 w-3" /> Return-to address</div>
                  <div className="font-medium text-foreground/90 whitespace-pre-wrap leading-snug bg-muted/30 p-2 rounded">{(order as any).shippingAddress}</div>
                </div>
              )}
            </div>

            {/* Pricing */}
            <div className="border border-border rounded-lg p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Pricing</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Parts</dt>
                  <dd>${(order.partCost ?? 0).toFixed(2)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Labor</dt>
                  <dd>${(order.laborCost ?? 0).toFixed(2)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Return shipping</dt>
                  <dd>${(order.shippingCost ?? 0).toFixed(2)}</dd>
                </div>
                <div className="border-t border-border pt-2 flex justify-between font-bold">
                  <dt>Total</dt>
                  <dd data-testid="text-total">${order.totalPrice.toFixed(2)}</dd>
                </div>
              </dl>
            </div>

            {/* Status update */}
            <div className="border border-border rounded-lg p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Update Status</h2>
              <div className="space-y-4">
                <div>
                  <Label className="text-sm mb-2 block">New status</Label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger data-testid="select-new-status">
                      <SelectValue placeholder="Choose status..." />
                    </SelectTrigger>
                    <SelectContent>
                      {nextStatuses.map((s) => (
                        <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm mb-2 block">Note (optional)</Label>
                  <Input
                    placeholder="e.g. Screen replaced, testing display..."
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    data-testid="input-status-note"
                  />
                </div>
                <Button
                  onClick={handleStatusUpdate}
                  disabled={!newStatus || updateStatus.isPending}
                  data-testid="button-update-status"
                >
                  {updateStatus.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                  Update Status
                </Button>
              </div>
            </div>

            {/* Tracking number */}
            <div className="border border-border rounded-lg p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                <Truck className="inline h-4 w-4 mr-1" /> Return Tracking Number
              </h2>
              <p className="text-xs text-muted-foreground mb-4">
                Setting a tracking number will automatically mark the order as Shipped.
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="Carrier tracking number"
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  data-testid="input-tracking"
                />
                <Button
                  onClick={handleTrackingUpdate}
                  disabled={!trackingInput.trim() || updateTracking.isPending}
                  data-testid="button-add-tracking"
                >
                  {updateTracking.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
                </Button>
              </div>
              {order.returnTrackingNumber && (
                <p className="text-xs text-muted-foreground mt-2">
                  Current: <span className="font-mono font-medium">{order.returnTrackingNumber}</span>
                </p>
              )}
            </div>
          </div>

          {/* Right: timeline */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Timeline</h3>
            <div className="border border-border rounded-lg p-5">
              {timeline.length === 0 ? (
                <p className="text-sm text-muted-foreground">No events yet.</p>
              ) : (
                <div className="space-y-4">
                  {[...timeline].reverse().map((t) => (
                    <div key={t.id} className="flex gap-3" data-testid={`timeline-event-${t.id}`}>
                      <div className="flex-shrink-0 mt-0.5">
                        <div className={`h-5 w-5 rounded-full flex items-center justify-center ${STATUS_COLORS[t.status]?.split(" ")[0] ?? "bg-muted"}`}>
                          <CheckCircle className="h-3 w-3 text-white" />
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold">{STATUS_LABELS[t.status] ?? t.status}</div>
                        {t.note && <div className="text-xs text-muted-foreground mt-0.5">{t.note}</div>}
                        <div className="text-xs text-muted-foreground/60 mt-0.5 font-mono">
                          {new Date(t.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

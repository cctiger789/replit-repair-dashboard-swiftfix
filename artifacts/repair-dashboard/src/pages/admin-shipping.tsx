import { useState } from "react";
import { Link } from "wouter";
import { Loader2, Truck, Search } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useListOrders, useUpdateOrderTracking, useUpdateOrderStatus } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

// Phase 4: polished small-shop shipping view (search, address preview, quick ship + complete)
export default function AdminShipping() {
  const queryClient = useQueryClient();
  const { data: orders = [], isLoading } = useListOrders({ limit: 100 });
  const updateTracking = useUpdateOrderTracking();
  const updateStatus = useUpdateOrderStatus();
  const [tracking, setTracking] = useState<Record<number, string>>({});
  const [q, setQ] = useState("");

  const filtered = orders.filter((o: any) =>
    !q ||
    o.orderNumber?.toLowerCase().includes(q.toLowerCase()) ||
    o.customerName?.toLowerCase().includes(q.toLowerCase()) ||
    o.customerEmail?.toLowerCase().includes(q.toLowerCase()) ||
    o.deviceDisplayName?.toLowerCase().includes(q.toLowerCase())
  );

  async function handleShip(orderId: number, markShipped = true) {
    const num = tracking[orderId]?.trim();
    if (!num) return;
    await updateTracking.mutateAsync({ id: orderId, data: { returnTrackingNumber: num } });
    if (markShipped) {
      await updateStatus.mutateAsync({ id: orderId, data: { status: "shipped" } });
    }
    setTracking((prev) => { const n = { ...prev }; delete n[orderId]; return n; });
    queryClient.invalidateQueries();
  }

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-2xl font-bold">Shipping</h1>
          <p className="text-muted-foreground">Ready to ship or add tracking. For our small team.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search orders..."
              className="pl-9 h-9 w-64"
              data-testid="shipping-search"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <div className="border rounded-lg p-8 text-center text-muted-foreground">No matching orders.</div>
      ) : (
        <div className="space-y-3">
          {filtered.slice(0, 60).map((order: any) => (
            <div key={order.id} className="border rounded-lg p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="flex-1 min-w-[220px]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium">{order.orderNumber}</span>
                    <Badge variant="secondary" className="text-[10px]">{order.status}</Badge>
                  </div>
                  <div className="text-sm text-muted-foreground">{order.customerName} · {order.customerEmail}</div>
                  <div className="text-sm">{order.deviceDisplayName} · {order.repairTypeName}</div>
                  {order.shippingAddress && (
                    <div className="text-xs text-muted-foreground mt-1 truncate max-w-[420px]" title={order.shippingAddress}>
                      📍 {order.shippingAddress}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Input
                    placeholder="Add tracking #"
                    className="h-9 w-44"
                    value={tracking[order.id] ?? (order.returnTrackingNumber || "")}
                    onChange={(e) => setTracking((prev) => ({ ...prev, [order.id]: e.target.value }))}
                  />
                  <Button size="sm" onClick={() => handleShip(order.id)} disabled={updateTracking.isPending || ! (tracking[order.id] || order.returnTrackingNumber)}>
                    <Truck className="h-3.5 w-3.5 mr-1.5" /> Ship + Track
                  </Button>
                  <Link href={`/admin/orders/${order.id}`}>
                    <Button variant="outline" size="sm">Details</Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
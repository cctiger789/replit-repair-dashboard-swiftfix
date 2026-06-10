import { useState } from "react";
import { Link } from "wouter";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface OrderRow {
  id: number;
  orderNumber: string;
  deviceDisplayName: string;
  repairTypeName: string;
  status: string;
  totalPrice: number;
  createdAt: string;
}

export default function OrderHistory() {
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function lookup() {
    if (!email) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/history?email=${encodeURIComponent(email)}`);
      const json = await res.json();
      setOrders(json.data ?? []);
      setSearched(true);
      localStorage.setItem("swiftfix_customer_email", email);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-2">Order History</h1>
        <p className="text-muted-foreground text-sm mb-6">Look up past repairs and reorder with one click.</p>

        <div className="flex gap-2 mb-8">
          <Input type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button onClick={lookup} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Look up"}
          </Button>
        </div>

        {searched && orders.length === 0 && (
          <p className="text-muted-foreground text-sm">No orders found for this email.</p>
        )}

        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="border rounded-lg p-4 flex items-center justify-between gap-4">
              <div>
                <div className="font-mono text-sm">{o.orderNumber}</div>
                <div className="font-medium">{o.deviceDisplayName} — {o.repairTypeName}</div>
                <div className="text-xs text-muted-foreground capitalize">{o.status.replace(/_/g, " ")} · ${o.totalPrice.toFixed(2)}</div>
              </div>
              <div className="flex gap-2">
                <Link href={`/order/${o.orderNumber}`}><Button variant="outline" size="sm">Track</Button></Link>
                <Link href="/start"><Button size="sm"><RotateCcw className="h-3 w-3 mr-1" /> Reorder</Button></Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
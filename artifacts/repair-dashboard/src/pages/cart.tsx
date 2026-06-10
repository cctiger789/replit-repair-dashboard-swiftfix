import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCartStore } from "@/stores/cart-store";

export default function CartPage() {
  const { items, removeItem, promoCode, setPromoCode, clear, total } = useCartStore();
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState(localStorage.getItem("swiftfix_customer_email") ?? "");
  const [name, setName] = useState("");

  async function checkout() {
    if (items.length === 0 || !email || !name) return;
    setLoading(true);
    try {
      const res = await fetch("/api/orders/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          contactPreference: "text",
          promoCode: promoCode || undefined,
          items: items.map((i) => ({
            deviceId: i.deviceId,
            repairTypeId: i.repairTypeId,
            partTier: i.partTier,
            shippingSpeed: i.shippingSpeed,
            issueDescription: i.issueDescription,
          })),
        }),
      });
      const json = await res.json();
      if (res.ok && json.data?.[0]) {
        clear();
        setLocation(`/order/${json.data[0].orderNumber}`);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-6">Repair Cart ({items.length})</h1>

        {items.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">Your cart is empty.</p>
            <Link href="/start"><Button>Start a repair</Button></Link>
          </div>
        ) : (
          <>
            <div className="space-y-3 mb-6">
              {items.map((item, i) => (
                <div key={i} className="border rounded-lg p-4 flex justify-between">
                  <div>
                    <div className="font-medium">{item.deviceDisplayName}</div>
                    <div className="text-sm text-muted-foreground">{item.repairTypeName} · {item.partTier}</div>
                    <div className="text-sm font-semibold">${item.estimatedTotal.toFixed(2)}</div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => removeItem(i)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
            </div>

            <div className="border rounded-lg p-4 space-y-3 mb-6">
              <Input placeholder="Promo code" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} />
              <Input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
              <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>${total().toFixed(2)}</span>
              </div>
            </div>

            <Button className="w-full" onClick={checkout} disabled={loading}>
              {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Processing…</> : `Checkout ${items.length} repair${items.length > 1 ? "s" : ""}`}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
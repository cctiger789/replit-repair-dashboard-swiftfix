import { useEffect, useState } from "react";
import { Loader2, CreditCard, RotateCcw } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAdminToken } from "@/lib/auth";

interface Payment {
  id: number;
  orderId: number | null;
  amount: number;
  status: string;
  refundAmount: number;
  stripePaymentIntentId: string | null;
  createdAt: string;
}

export default function AdminPayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const headers = { Authorization: `Bearer ${getAdminToken()}` };

  function load() {
    fetch("/api/payments", { headers })
      .then((r) => r.json())
      .then((j) => setPayments(j.data ?? []))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  async function refund(id: number, amount: number) {
    await fetch(`/api/payments/${id}/refund`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Math.min(amount, 50), reason: "Customer request" }),
    });
    load();
  }

  return (
    <AdminLayout>
      <div className="flex items-center gap-2 mb-6">
        <CreditCard className="h-5 w-5" />
        <h1 className="text-2xl font-bold">Payments & Refunds</h1>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="text-left p-3">ID</th>
                <th className="text-left p-3">Order</th>
                <th className="text-right p-3">Amount</th>
                <th className="text-left p-3">Status</th>
                <th className="text-right p-3">Refunded</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="p-3 font-mono text-xs">{p.id}</td>
                  <td className="p-3">{p.orderId ?? "—"}</td>
                  <td className="p-3 text-right">${p.amount.toFixed(2)}</td>
                  <td className="p-3"><Badge variant="outline">{p.status}</Badge></td>
                  <td className="p-3 text-right">${p.refundAmount.toFixed(2)}</td>
                  <td className="p-3 text-right">
                    {p.status === "succeeded" && p.refundAmount < p.amount && (
                      <Button size="sm" variant="outline" onClick={() => refund(p.id, p.amount - p.refundAmount)}>
                        <RotateCcw className="h-3 w-3 mr-1" /> Refund
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {payments.length === 0 && <p className="p-6 text-sm text-muted-foreground text-center">No payments yet.</p>}
        </div>
      )}
    </AdminLayout>
  );
}
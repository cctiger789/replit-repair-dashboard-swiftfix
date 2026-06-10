import { useState } from "react";
import { Loader2 } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useListOrders } from "@workspace/api-client-react";
import { getAdminToken } from "@/lib/auth";

export default function AdminBulk() {
  const { data: orders = [] } = useListOrders({ limit: 100 });
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [status, setStatus] = useState("received");
  const [loading, setLoading] = useState(false);

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function applyBulk() {
    if (selected.size === 0) return;
    setLoading(true);
    try {
      await fetch("/api/orders/bulk/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getAdminToken()}` },
        body: JSON.stringify({ orderIds: [...selected], status }),
      });
      setSelected(new Set());
    } finally {
      setLoading(false);
    }
  }

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">Bulk Status Update</h1>
      <div className="flex gap-3 mb-6">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            {["received", "in_queue", "in_repair", "quality_check", "completed", "shipped"].map((s) => (
              <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={applyBulk} disabled={loading || selected.size === 0}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : `Update ${selected.size} orders`}
        </Button>
      </div>
      <div className="space-y-2">
        {orders.map((o) => (
          <label key={o.id} className="flex items-center gap-3 border rounded-lg p-3 cursor-pointer hover:bg-muted/50">
            <input type="checkbox" checked={selected.has(o.id)} onChange={() => toggle(o.id)} />
            <span className="font-mono text-sm">{o.orderNumber}</span>
            <span className="text-sm">{o.deviceDisplayName}</span>
            <span className="text-xs text-muted-foreground ml-auto capitalize">{o.status}</span>
          </label>
        ))}
      </div>
    </AdminLayout>
  );
}
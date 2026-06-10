import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { Badge } from "@/components/ui/badge";
import { getAdminToken } from "@/lib/auth";

interface Ticket {
  id: number;
  customerEmail: string;
  subject: string;
  body: string;
  status: string;
  priority: string;
  orderId: number | null;
}

export default function AdminSupport() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/support/tickets", { headers: { Authorization: `Bearer ${getAdminToken()}` } })
      .then((r) => r.json())
      .then((json) => setTickets(json.data ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">Support Tickets</h1>
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : tickets.length === 0 ? (
        <p className="text-muted-foreground">No tickets yet.</p>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium">{t.subject}</span>
                <Badge variant="outline">{t.status}</Badge>
                {t.priority === "high" && <Badge variant="destructive">High</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">{t.body}</p>
              <p className="text-xs text-muted-foreground mt-2">{t.customerEmail}{t.orderId ? ` · Order #${t.orderId}` : ""}</p>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
import { useEffect, useState } from "react";
import { Loader2, ScrollText } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { Badge } from "@/components/ui/badge";
import { getAdminToken } from "@/lib/auth";

interface AuditEvent {
  id: number;
  entityType: string;
  entityId: number;
  action: string;
  actor: string;
  actorRole: string;
  metadata: string | null;
  createdAt: string;
}

export default function AdminAudit() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/audit/events?limit=100", { headers: { Authorization: `Bearer ${getAdminToken()}` } })
      .then((r) => r.json())
      .then((j) => setEvents(j.data ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayout>
      <div className="flex items-center gap-2 mb-6">
        <ScrollText className="h-5 w-5" />
        <h1 className="text-2xl font-bold">Audit Trail</h1>
      </div>
      <p className="text-muted-foreground text-sm mb-6">Immutable event log for orders, refunds, QC, and system actions.</p>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="text-left p-3">Time</th>
                <th className="text-left p-3">Entity</th>
                <th className="text-left p-3">Action</th>
                <th className="text-left p-3">Actor</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id} className="border-t">
                  <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">{new Date(e.createdAt).toLocaleString()}</td>
                  <td className="p-3">
                    <Badge variant="outline" className="mr-1">{e.entityType}</Badge>
                    #{e.entityId}
                  </td>
                  <td className="p-3 font-mono text-xs">{e.action}</td>
                  <td className="p-3 text-muted-foreground">{e.actor ?? "system"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
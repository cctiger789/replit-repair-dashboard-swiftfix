import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, CheckCircle } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { ScoreCard } from "@/components/score-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getAdminToken } from "@/lib/auth";

interface SLAFlag {
  id: number;
  orderId: number;
  flagType: string;
  severity: string;
  message: string;
  resolved: number;
  createdAt: string;
}

interface SLOData {
  requests: number;
  errorRate: number;
  latencyP50Ms: number;
  latencyP99Ms: number;
  errorBudgetPercent: number;
  status: string;
}

export default function AdminSLA() {
  const [flags, setFlags] = useState<SLAFlag[]>([]);
  const [slo, setSlo] = useState<SLOData | null>(null);
  const [loading, setLoading] = useState(true);
  const headers = { Authorization: `Bearer ${getAdminToken()}` };

  function load() {
    setLoading(true);
    Promise.all([
      fetch("/api/sla/flags", { headers }).then((r) => r.json()),
      fetch("/api/observability/slo", { headers }).then((r) => r.json()),
    ]).then(([flagsJson, sloJson]) => {
      setFlags(flagsJson.data ?? []);
      setSlo(sloJson.data);
    }).finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  async function scan() {
    await fetch("/api/sla/scan", { method: "POST", headers });
    load();
  }

  async function resolve(id: number) {
    await fetch(`/api/sla/flags/${id}/resolve`, { method: "PATCH", headers });
    load();
  }

  return (
    <AdminLayout>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold">SLA Monitor</h1>
          <p className="text-muted-foreground text-sm">Delay flags, breach alerts, and SLO health</p>
        </div>
        <Button onClick={scan}>Run SLA Scan</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : (
        <>
          {slo && (
            <div className="grid grid-cols-4 gap-4 mb-8">
              <ScoreCard label="SLO Status" value={slo.status} variant={slo.status === "healthy" ? "success" : "warning"} />
              <ScoreCard label="Error Rate" value={`${slo.errorRate}%`} sublabel={`Budget: ${slo.errorBudgetPercent}%`} />
              <ScoreCard label="P50 Latency" value={`${slo.latencyP50Ms}ms`} />
              <ScoreCard label="P99 Latency" value={`${slo.latencyP99Ms}ms`} />
            </div>
          )}

          <h2 className="font-semibold mb-3">Active Flags ({flags.length})</h2>
          <div className="space-y-2">
            {flags.map((f) => (
              <div key={f.id} className="border rounded-lg p-4 flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    {f.severity === "critical" ? <AlertTriangle className="h-4 w-4 text-red-500" /> : <AlertTriangle className="h-4 w-4 text-orange-500" />}
                    <span className="font-medium">Order #{f.orderId}</span>
                    <Badge variant={f.severity === "critical" ? "destructive" : "outline"}>{f.flagType}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{f.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">{new Date(f.createdAt).toLocaleString()}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => resolve(f.id)}>
                  <CheckCircle className="h-3 w-3 mr-1" /> Resolve
                </Button>
              </div>
            ))}
            {flags.length === 0 && <p className="text-sm text-muted-foreground">No active SLA flags.</p>}
          </div>
        </>
      )}
    </AdminLayout>
  );
}
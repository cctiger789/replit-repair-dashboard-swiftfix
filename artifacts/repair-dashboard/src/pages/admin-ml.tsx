import { useEffect, useState } from "react";
import { Loader2, Brain } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { Badge } from "@/components/ui/badge";
import { getAdminToken } from "@/lib/auth";

interface MLModel { id: number; name: string; version: string; modelType: string; accuracy: number | null; active: number }
interface Prediction { id: number; modelName: string; confidence: number | null; source: string; inputPreview: string; createdAt: string }

export default function AdminML() {
  const [models, setModels] = useState<MLModel[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const headers = { Authorization: `Bearer ${getAdminToken()}` };

  useEffect(() => {
    Promise.all([
      fetch("/api/ml/models", { headers }).then((r) => r.json()),
      fetch("/api/ml/predictions?limit=30", { headers }).then((r) => r.json()),
    ]).then(([m, p]) => {
      setModels(m.data ?? []);
      setPredictions(p.data ?? []);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayout>
      <div className="flex items-center gap-2 mb-6">
        <Brain className="h-5 w-5" />
        <h1 className="text-2xl font-bold">ML Models & Predictions</h1>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : (
        <>
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            {models.map((m) => (
              <div key={m.id} className="border rounded-lg p-4">
                <div className="font-medium">{m.name}</div>
                <div className="text-xs text-muted-foreground">{m.version} · {m.modelType}</div>
                <div className="mt-2 flex gap-2">
                  {m.accuracy && <Badge variant="outline">{(m.accuracy * 100).toFixed(0)}% acc</Badge>}
                  <Badge>{m.active ? "Active" : "Inactive"}</Badge>
                </div>
              </div>
            ))}
          </div>

          <h2 className="font-semibold mb-3">Recent Predictions</h2>
          <div className="space-y-2">
            {predictions.map((p) => (
              <div key={p.id} className="border rounded-lg p-3 text-sm">
                <div className="flex justify-between">
                  <span className="font-medium">{p.modelName}</span>
                  <Badge variant="outline">{p.source}</Badge>
                </div>
                <div className="text-muted-foreground text-xs mt-1 truncate">{p.inputPreview}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {p.confidence != null && `${(p.confidence * 100).toFixed(0)}% conf · `}
                  {new Date(p.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </AdminLayout>
  );
}
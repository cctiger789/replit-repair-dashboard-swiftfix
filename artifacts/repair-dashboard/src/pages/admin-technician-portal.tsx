import { useEffect, useState } from "react";
import { Loader2, Target, Wrench } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { ScoreCard } from "@/components/score-card";
import { Badge } from "@/components/ui/badge";
import { getAdminToken } from "@/lib/auth";

interface TechLeader {
  id: number;
  name: string;
  specialty: string;
  completedCount: number;
  activeCount: number;
  dailyTarget: number;
  progress: number;
}

interface QueueOrder {
  id: number;
  orderNumber: string;
  deviceDisplayName: string;
  repairTypeName: string;
  status: string;
}

export default function AdminTechnicianPortal() {
  const [leaderboard, setLeaderboard] = useState<TechLeader[]>([]);
  const [selectedTech, setSelectedTech] = useState<number | null>(null);
  const [queue, setQueue] = useState<QueueOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const headers = { Authorization: `Bearer ${getAdminToken()}` };
    fetch("/api/technicians/leaderboard", { headers })
      .then((r) => r.json())
      .then((j) => {
        setLeaderboard(j.data ?? []);
        if (j.data?.[0]) setSelectedTech(j.data[0].id);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedTech) return;
    fetch(`/api/technicians/queue/${selectedTech}`, { headers: { Authorization: `Bearer ${getAdminToken()}` } })
      .then((r) => r.json())
      .then((j) => setQueue(j.data ?? []));
  }, [selectedTech]);

  const topTech = leaderboard[0];

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-2">Technician Portal</h1>
      <p className="text-muted-foreground text-sm mb-6">Personalized queues, targets, and leaderboards</p>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4 mb-8">
            <ScoreCard label="Top Performer" value={topTech?.name ?? "—"} sublabel={`${topTech?.completedCount ?? 0} completed`} variant="success" />
            <ScoreCard label="Active Repairs" value={leaderboard.reduce((s, t) => s + t.activeCount, 0)} />
            <ScoreCard label="Daily Target" value="8/order" sublabel="Per technician" />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h2 className="font-semibold mb-3 flex items-center gap-2"><Target className="h-4 w-4" /> Leaderboard</h2>
              <div className="space-y-2">
                {leaderboard.map((tech, i) => (
                  <button
                    key={tech.id}
                    type="button"
                    onClick={() => setSelectedTech(tech.id)}
                    className={`w-full border rounded-lg p-3 text-left text-sm transition-colors ${selectedTech === tech.id ? "border-primary bg-primary/5" : "hover:bg-muted"}`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-medium">#{i + 1} {tech.name}</span>
                      <Badge variant="outline">{tech.progress}%</Badge>
                    </div>
                    <div className="text-muted-foreground text-xs mt-1">{tech.specialty} · {tech.completedCount} done · {tech.activeCount} active</div>
                    <div className="h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${tech.progress}%` }} />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-semibold mb-3 flex items-center gap-2"><Wrench className="h-4 w-4" /> Repair Queue</h2>
              {queue.length === 0 ? (
                <p className="text-sm text-muted-foreground">No active repairs in queue.</p>
              ) : (
                <div className="space-y-2">
                  {queue.map((o) => (
                    <div key={o.id} className="border rounded-lg p-3 text-sm">
                      <div className="font-mono text-xs text-muted-foreground">{o.orderNumber}</div>
                      <div className="font-medium">{o.deviceDisplayName}</div>
                      <div className="text-muted-foreground">{o.repairTypeName}</div>
                      <Badge className="mt-1 capitalize">{o.status.replace(/_/g, " ")}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
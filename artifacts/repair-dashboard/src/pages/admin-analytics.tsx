import { Loader2 } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { useGetOrderStats, useListOrders } from "@workspace/api-client-react";

export default function AdminAnalytics() {
  const { data: stats, isLoading } = useGetOrderStats();
  const { data: orders = [] } = useListOrders({ limit: 200 });

  const marginByRepair: Record<string, { revenue: number; labor: number; count: number }> = {};
  for (const order of orders) {
    const key = order.repairTypeName;
    if (!marginByRepair[key]) marginByRepair[key] = { revenue: 0, labor: 0, count: 0 };
    marginByRepair[key].revenue += order.totalPrice;
    marginByRepair[key].labor += order.laborCost ?? 0;
    marginByRepair[key].count += 1;
  }

  const volumeByDay: Record<string, number> = {};
  for (const order of orders) {
    const day = order.createdAt.slice(0, 10);
    volumeByDay[day] = (volumeByDay[day] ?? 0) + 1;
  }
  const recentDays = Object.entries(volumeByDay).sort(([a], [b]) => b.localeCompare(a)).slice(0, 7);

  // Phase 9 light analytics: brand breakdown (Samsung emphasis for our shop)
  let samsungCount = 0;
  let otherCount = 0;
  for (const o of orders) {
    const dn = (o.deviceDisplayName || "").toLowerCase();
    if (dn.includes("galaxy") || dn.includes("note") || dn.includes("z fold") || dn.includes("z flip")) samsungCount++;
    else otherCount++;
  }
  const totalDevices = samsungCount + otherCount;
  const samsungPct = totalDevices ? Math.round((samsungCount / totalDevices) * 100) : 0;

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin" /></div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">Analytics</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="border rounded-lg p-4">
          <div className="text-sm text-muted-foreground">Total Orders</div>
          <div className="text-3xl font-bold">{stats?.total ?? 0}</div>
        </div>
        <div className="border rounded-lg p-4">
          <div className="text-sm text-muted-foreground">Revenue</div>
          <div className="text-3xl font-bold">${(stats?.totalRevenue ?? 0).toLocaleString()}</div>
        </div>
        <div className="border rounded-lg p-4">
          <div className="text-sm text-muted-foreground">Avg Turnaround</div>
          <div className="text-3xl font-bold">{stats?.avgTurnaroundHours ?? "—"}h</div>
        </div>
      </div>

      {/* Phase 9 light analytics — Samsung focus for our small shop */}
      <div className="border rounded-lg p-4 mb-6">
        <div className="text-sm text-muted-foreground mb-1">Device Brand Mix (recent orders)</div>
        <div className="flex items-center gap-4 text-sm">
          <div><span className="font-bold text-2xl">{samsungCount}</span> <span className="text-muted-foreground">Samsung Galaxy</span> <span className="text-xs">({samsungPct}%)</span></div>
          <div className="text-muted-foreground">·</div>
          <div><span className="font-bold text-2xl">{otherCount}</span> <span className="text-muted-foreground">iPhone / Pixel / other</span></div>
        </div>
        <div className="text-xs text-muted-foreground mt-1">Samsung is a huge part of our daily work.</div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border rounded-lg p-4">
          <h2 className="font-semibold mb-4">Order Volume (last 7 days)</h2>
          <div className="space-y-2">
            {recentDays.map(([day, count]) => (
              <div key={day} className="flex items-center gap-3">
                <span className="text-sm w-24 text-muted-foreground">{day}</span>
                <div className="flex-1 bg-muted rounded-full h-4 overflow-hidden">
                  <div
                    className="bg-primary h-full rounded-full"
                    style={{ width: `${Math.min(100, (count / Math.max(...recentDays.map(([, c]) => c), 1)) * 100)}%` }}
                  />
                </div>
                <span className="text-sm font-medium w-6">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border rounded-lg p-4">
          <h2 className="font-semibold mb-4">Margin per Repair Type</h2>
          <div className="space-y-3">
            {Object.entries(marginByRepair).map(([name, data]) => {
              const margin = data.revenue - data.labor;
              return (
                <div key={name} className="flex justify-between items-center text-sm">
                  <div>
                    <div className="font-medium">{name}</div>
                    <div className="text-muted-foreground">{data.count} orders</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">${margin.toFixed(0)} margin</div>
                    <div className="text-muted-foreground">${data.revenue.toFixed(0)} revenue</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
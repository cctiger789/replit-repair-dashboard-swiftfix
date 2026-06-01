import { useState } from "react";
import { Link } from "wouter";
import { Loader2, Activity, Package, Clock, DollarSign, ArrowRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  useGetOrderStats,
  useGetRecentActivity,
  useListOrders,
  getGetOrderStatsQueryKey,
  getGetRecentActivityQueryKey,
  getListOrdersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  received: "Received",
  in_queue: "In Queue",
  in_repair: "In Repair",
  quality_check: "Quality Check",
  completed: "Completed",
  shipped: "Shipped",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  received: "bg-blue-100 text-blue-800",
  in_queue: "bg-indigo-100 text-indigo-800",
  in_repair: "bg-purple-100 text-purple-800",
  quality_check: "bg-orange-100 text-orange-800",
  completed: "bg-green-100 text-green-800",
  shipped: "bg-teal-100 text-teal-800",
};

function StatCard({ label, value, sub, icon: Icon, "data-testid": testId }: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  "data-testid"?: string;
}) {
  return (
    <div className="border border-border rounded-lg p-5" data-testid={testId}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="text-2xl font-bold">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[status] ?? "bg-muted text-muted-foreground"}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

export default function AdminDashboard() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const queryClient = useQueryClient();

  const { data: stats, isLoading: statsLoading } = useGetOrderStats({
    query: { queryKey: getGetOrderStatsQueryKey() },
  });

  const { data: activity = [], isLoading: activityLoading } = useGetRecentActivity(
    { limit: 15 },
    { query: { queryKey: getGetRecentActivityQueryKey({ limit: 15 }) } }
  );

  const ordersParams = statusFilter !== "all" ? { status: statusFilter as any, limit: 50 } : { limit: 50 };
  const { data: orders = [], isLoading: ordersLoading } = useListOrders(
    ordersParams,
    { query: { queryKey: getListOrdersQueryKey(ordersParams) } }
  );

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: getGetOrderStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRecentActivityQueryKey({ limit: 15 }) });
    queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey(ordersParams) });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar layout */}
      <div className="flex h-screen overflow-hidden">
        {/* Sidebar */}
        <div className="w-56 bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col flex-shrink-0">
          <div className="px-5 py-4 border-b border-sidebar-border">
            <span className="font-bold text-sidebar-foreground">SwiftFix</span>
            <div className="text-xs text-sidebar-foreground/50 mt-0.5">Admin Panel</div>
          </div>
          <nav className="flex-1 px-3 py-4 space-y-1">
            <Link href="/admin">
              <span className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium bg-sidebar-accent text-sidebar-accent-foreground cursor-pointer">
                <Activity className="h-4 w-4" /> Dashboard
              </span>
            </Link>
            <Link href="/order/new">
              <span className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors cursor-pointer">
                <Package className="h-4 w-4" /> New Order
              </span>
            </Link>
            <Link href="/">
              <span className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors cursor-pointer">
                <ArrowRight className="h-4 w-4" /> Public Site
              </span>
            </Link>
          </nav>
        </div>

        {/* Main content */}
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-xl font-bold">Dashboard</h1>
                <p className="text-sm text-muted-foreground mt-0.5">Repair pipeline overview</p>
              </div>
              <Button variant="outline" size="sm" onClick={refreshAll} data-testid="button-refresh">
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Refresh
              </Button>
            </div>

            {/* Stats */}
            {statsLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground mb-8"><Loader2 className="h-4 w-4 animate-spin" /> Loading stats...</div>
            ) : stats ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <StatCard label="Total Orders" value={stats.total} icon={Package} data-testid="stat-total" />
                <StatCard label="Active Repairs" value={stats.activeRepairs} sub="In facility now" icon={Activity} data-testid="stat-active" />
                <StatCard label="Completed Today" value={stats.completedToday ?? 0} icon={Clock} data-testid="stat-today" />
                <StatCard
                  label="Total Revenue"
                  value={`$${stats.totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
                  sub={stats.avgTurnaroundHours ? `Avg ${stats.avgTurnaroundHours}h turnaround` : undefined}
                  icon={DollarSign}
                  data-testid="stat-revenue"
                />
              </div>
            ) : null}

            {/* Status breakdown */}
            {stats && (
              <div className="border border-border rounded-lg p-5 mb-8">
                <h3 className="text-sm font-semibold mb-4">Pipeline Breakdown</h3>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(stats.byStatus).map(([s, count]) => (
                    <div key={s} className="flex items-center gap-2 border border-border rounded-md px-3 py-1.5" data-testid={`pipeline-${s}`}>
                      <span className={`h-2 w-2 rounded-full ${STATUS_COLORS[s]?.split(" ")[0] ?? "bg-muted"}`} />
                      <span className="text-xs font-medium">{STATUS_LABELS[s] ?? s}</span>
                      <span className="text-xs text-muted-foreground font-mono">{count as number | undefined ?? 0}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid lg:grid-cols-3 gap-8">
              {/* Orders list */}
              <div className="lg:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold">Orders</h3>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-8 w-40 text-xs" data-testid="select-status-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All statuses</SelectItem>
                      {Object.entries(STATUS_LABELS).map(([v, l]) => (
                        <SelectItem key={v} value={v}>{l}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="border border-border rounded-lg overflow-hidden">
                  {ordersLoading ? (
                    <div className="flex items-center justify-center gap-2 text-muted-foreground py-12">
                      <Loader2 className="h-4 w-4 animate-spin" /> Loading orders...
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="text-center py-12 text-sm text-muted-foreground">No orders found.</div>
                  ) : (
                    <div className="divide-y divide-border">
                      {orders.map((o) => (
                        <Link key={o.id} href={`/admin/orders/${o.id}`}>
                          <div className="flex items-center gap-4 px-4 py-3 hover:bg-accent/50 transition-colors cursor-pointer" data-testid={`row-order-${o.id}`}>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs text-muted-foreground">{o.orderNumber}</span>
                                <StatusBadge status={o.status} />
                              </div>
                              <div className="text-sm font-medium mt-0.5 truncate">{o.customerName}</div>
                              <div className="text-xs text-muted-foreground">{o.deviceDisplayName} · {o.repairTypeName}</div>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <div className="text-sm font-semibold">${o.totalPrice.toFixed(2)}</div>
                              <div className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleDateString()}</div>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Activity feed */}
              <div>
                <h3 className="text-sm font-semibold mb-4">Recent Activity</h3>
                <div className="border border-border rounded-lg overflow-hidden">
                  {activityLoading ? (
                    <div className="flex items-center justify-center gap-2 text-muted-foreground py-8">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                  ) : activity.length === 0 ? (
                    <div className="text-center py-8 text-xs text-muted-foreground">No activity yet.</div>
                  ) : (
                    <div className="divide-y divide-border">
                      {activity.map((a) => (
                        <Link key={a.id} href={`/admin/orders/${a.orderId}`}>
                          <div className="px-4 py-3 hover:bg-accent/50 transition-colors cursor-pointer" data-testid={`activity-${a.id}`}>
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-mono text-xs text-muted-foreground">{a.orderNumber}</span>
                              <StatusBadge status={a.status} />
                            </div>
                            <div className="text-xs font-medium truncate">{a.deviceDisplayName}</div>
                            <div className="text-xs text-muted-foreground">{a.customerName}</div>
                            <div className="text-xs text-muted-foreground/60 mt-1">
                              {new Date(a.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

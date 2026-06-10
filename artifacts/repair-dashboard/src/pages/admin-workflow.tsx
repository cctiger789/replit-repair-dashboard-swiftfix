import { Link } from "wouter";
import { Loader2 } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { Button } from "@/components/ui/button";
import { useListOrders, useUpdateOrderStatus } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

type WorkflowProps = {
  title: string;
  description: string;
  filterStatus: string;
  actionStatus: string;
  actionLabel: string;
};

export default function AdminWorkflow({
  title,
  description,
  filterStatus,
  actionStatus,
  actionLabel,
}: WorkflowProps) {
  const queryClient = useQueryClient();
  const { data: orders = [], isLoading } = useListOrders({ status: filterStatus as any, limit: 50 });
  const updateStatus = useUpdateOrderStatus();

  async function handleAction(orderId: number) {
    await updateStatus.mutateAsync({
      id: orderId,
      data: { status: actionStatus as any, note: `${actionLabel} via workflow` },
    });
    queryClient.invalidateQueries();
  }

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-2">{title}</h1>
      <p className="text-muted-foreground mb-6">{description}</p>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : orders.length === 0 ? (
        <div className="border rounded-lg p-8 text-center text-muted-foreground">No orders in this queue.</div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order.id} className="border rounded-lg p-4 flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">{order.orderNumber}</div>
                <div className="text-sm text-muted-foreground">
                  {order.customerName} · {order.deviceDisplayName} · {order.repairTypeName}
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`/admin/orders/${order.id}`}>
                  <Button variant="outline" size="sm">Details</Button>
                </Link>
                <Button size="sm" onClick={() => handleAction(order.id)} disabled={updateStatus.isPending}>
                  {actionLabel}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
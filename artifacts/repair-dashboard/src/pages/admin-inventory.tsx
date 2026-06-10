import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, Download } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ForecastChart } from "@/components/forecast-chart";
import { getAdminToken } from "@/lib/auth";

interface InventoryItem {
  id: number;
  sku: string;
  name: string;
  quantityOnHand: number;
  reorderThreshold: number;
  unitCost: number;
}

export default function AdminInventory() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [lowStock, setLowStock] = useState<InventoryItem[]>([]);
  const [forecast, setForecast] = useState<Array<{ sku: string; name: string; currentStock: number; projectedDemand: number; recommendedReorderQty: number; urgency: "ok" | "low" | "critical" }>>([]);
  const [loading, setLoading] = useState(true);
  const headers = { Authorization: `Bearer ${getAdminToken()}` };

  useEffect(() => {
    Promise.all([
      fetch("/api/inventory", { headers }).then((r) => r.json()),
      fetch("/api/inventory/forecast", { headers }).then((r) => r.json()),
    ]).then(([invJson, forecastJson]) => {
      setItems(invJson.data ?? []);
      setLowStock(invJson.meta?.lowStock ?? []);
      setForecast(forecastJson.data ?? []);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-2">Parts Inventory</h1>
      <p className="text-muted-foreground text-sm mb-6">
        {lowStock.length > 0 && (
          <span className="flex items-center gap-1 text-orange-600"><AlertTriangle className="h-4 w-4" /> {lowStock.length} items below reorder threshold</span>
        )}
      </p>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : (
        <>
        {forecast.length > 0 && (
          <div className="border rounded-lg p-4 mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold">Predictive Restocking</h2>
              <a href="/api/inventory/reorder?format=csv" download="reorder.csv">
                <Button size="sm" variant="outline"><Download className="h-3 w-3 mr-1" /> Export CSV</Button>
              </a>
            </div>
            <ForecastChart items={forecast} />
          </div>
        )}
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted"><tr><th className="text-left p-3">SKU</th><th className="text-left p-3">Name</th><th className="text-right p-3">Qty</th><th className="text-right p-3">Threshold</th><th className="text-right p-3">Cost</th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t">
                  <td className="p-3 font-mono">{item.sku}</td>
                  <td className="p-3">{item.name}</td>
                  <td className="p-3 text-right">
                    {item.quantityOnHand}
                    {item.quantityOnHand <= item.reorderThreshold && <Badge variant="destructive" className="ml-2">Low</Badge>}
                  </td>
                  <td className="p-3 text-right">{item.reorderThreshold}</td>
                  <td className="p-3 text-right">${item.unitCost.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </AdminLayout>
  );
}
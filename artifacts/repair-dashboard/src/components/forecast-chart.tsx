interface ForecastItem {
  sku: string;
  name: string;
  currentStock: number;
  projectedDemand: number;
  recommendedReorderQty: number;
  urgency: "ok" | "low" | "critical";
}

const URGENCY_COLORS = {
  ok: "bg-green-500",
  low: "bg-orange-500",
  critical: "bg-red-500",
};

export function ForecastChart({ items }: { items: ForecastItem[] }) {
  const max = Math.max(...items.map((i) => Math.max(i.currentStock, i.projectedDemand)), 1);

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.sku} className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="font-medium truncate">{item.name}</span>
            <span className="text-muted-foreground text-xs">{item.sku}</span>
          </div>
          <div className="flex gap-1 h-4">
            <div
              className="bg-primary/70 rounded-sm"
              style={{ width: `${(item.currentStock / max) * 100}%` }}
              title={`Stock: ${item.currentStock}`}
            />
            <div
              className={`${URGENCY_COLORS[item.urgency]} rounded-sm opacity-80`}
              style={{ width: `${(item.projectedDemand / max) * 100}%` }}
              title={`Demand: ${item.projectedDemand}`}
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Stock {item.currentStock} · Demand {item.projectedDemand}</span>
            {item.recommendedReorderQty > 0 && (
              <span className="text-orange-600">Reorder {item.recommendedReorderQty}</span>
            )}
          </div>
        </div>
      ))}
      <div className="flex gap-4 text-xs text-muted-foreground pt-2">
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-primary/70 rounded-sm inline-block" /> Current stock</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-orange-500 rounded-sm inline-block" /> Projected demand</span>
      </div>
    </div>
  );
}
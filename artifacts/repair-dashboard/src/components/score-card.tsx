import { cn } from "@/lib/utils";

interface ScoreCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  variant?: "default" | "success" | "warning" | "danger";
  className?: string;
}

const VARIANTS = {
  default: "border-border",
  success: "border-green-500/40 bg-green-500/5",
  warning: "border-orange-500/40 bg-orange-500/5",
  danger: "border-red-500/40 bg-red-500/5",
};

export function ScoreCard({ label, value, sublabel, variant = "default", className }: ScoreCardProps) {
  return (
    <div className={cn("border rounded-lg p-4", VARIANTS[variant], className)}>
      <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
      {sublabel && <div className="text-xs text-muted-foreground mt-1">{sublabel}</div>}
    </div>
  );
}
import { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  trend,
  trendNegativan,
  accent,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  trend?: string;
  trendNegativan?: boolean;
  accent?: "primary" | "success" | "warning" | "destructive";
}) {
  const accentMap = {
    primary: "bg-primary/15 text-primary ring-1 ring-primary/25",
    success: "bg-success/15 text-success ring-1 ring-success/20",
    warning: "bg-gold/15 text-gold ring-1 ring-gold/30",
    destructive: "bg-destructive/10 text-destructive ring-1 ring-destructive/20",
  } as const;
  return (
    <Card className="group relative flex items-start justify-between overflow-hidden p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-soft">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="space-y-1.5">
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
        <p className="text-3xl font-semibold tracking-tight">{value}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        {trend && <p className={cn("text-xs font-medium", trendNegativan ? "text-destructive" : "text-success")}>{trend}</p>}
      </div>
      <div className={cn("flex h-11 w-11 items-center justify-center rounded-lg", accentMap[accent || "primary"])}>
        <Icon className="h-5 w-5" />
      </div>
    </Card>
  );
}

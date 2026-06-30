import { Badge } from "@/components/ui/badge";
import type { BudgetUsageStatus } from "@/lib/budgets/calculations";

export const statusConfig: Record<
  BudgetUsageStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  on_track: { label: "No ritmo", variant: "secondary" },
  warning: { label: "Atenção", variant: "outline" },
  completed: { label: "Completo", variant: "default" },
  exceeded: { label: "Excedido", variant: "destructive" },
};

export function BudgetStatusBadge({ status }: { status: BudgetUsageStatus }) {
  const config = statusConfig[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

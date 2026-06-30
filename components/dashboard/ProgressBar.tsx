import type { BudgetUsageStatus } from "@/lib/budgets/calculations";

const indicatorMap: Record<BudgetUsageStatus, string> = {
  exceeded: "bg-destructive",
  warning: "bg-foreground",
  on_track: "bg-primary",
  completed: "bg-primary",
};

export function ProgressBar({ value, status }: { value: number; status: BudgetUsageStatus }) {
  const clamped = Math.max(0, Math.min(100, value));
  const indicatorClass = indicatorMap[status];

  return (
    <div
      className="h-2 w-full rounded-full bg-muted"
      aria-label={`Progresso ${Math.round(clamped)}%`}
      role="img"
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${indicatorClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

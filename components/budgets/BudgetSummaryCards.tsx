import { AlertTriangle, Banknote, PiggyBank, TrendingDown, WalletCards } from "lucide-react";
import type { BudgetPlanResult } from "@/lib/budgets/types";
import {
  calculateRemaining,
  calculateTotalPlannedIncome,
  calculateTotalPlannedSavings,
  calculateUnallocated,
} from "@/lib/budgets/calculations";
import { formatCurrency } from "@/components/dashboard/formatters";

type BudgetSummaryCardsProps = {
  plan: BudgetPlanResult;
};

export function BudgetSummaryCards({ plan }: BudgetSummaryCardsProps) {
  const plannedIncome = calculateTotalPlannedIncome(plan.incomeSources);
  const plannedSpending = plan.categories.reduce((total, item) => total + (item.budget?.plannedAmount ?? 0), 0);
  const plannedSavings = calculateTotalPlannedSavings(plan.savingsContributions);
  const distributedTotal = plannedSpending + plannedSavings;
  const totalSpent = plan.categories.reduce((total, item) => total + item.spentAmount, 0);
  const remainingToSpend = calculateRemaining(plannedSpending, totalSpent);
  const unallocated = calculateUnallocated(plannedIncome, plannedSpending, plannedSavings);
  const adjustmentsNeeded = plan.categories.reduce((total, item) => {
    const remaining = (item.budget?.plannedAmount ?? 0) - item.spentAmount;
    return remaining < 0 ? total + Math.abs(remaining) : total;
  }, 0);

  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Resumo do orçamento mensal">
      <SummaryCard icon={Banknote} label="Renda planejada" value={plannedIncome} />
      <SummaryCard icon={WalletCards} label="Total distribuído" value={distributedTotal} />
      <SummaryCard icon={PiggyBank} label={unallocated < 0 ? "Distribuído a mais" : "A distribuir"} tone={unallocated < 0 ? "negative" : unallocated === 0 ? "positive" : "default"} value={unallocated} />
      <SummaryCard icon={TrendingDown} label="Gasto real" tone="negative" value={totalSpent} />
      <SummaryCard label="Resta pra gastar" tone={remainingToSpend < 0 ? "negative" : "default"} value={remainingToSpend} />
      <SummaryCard icon={AlertTriangle} label="Ajustes necessários" tone={adjustmentsNeeded > 0 ? "negative" : "positive"} value={adjustmentsNeeded} />
    </section>
  );
}

function SummaryCard({
  label,
  value,
  tone = "default",
  icon: Icon = WalletCards,
}: {
  label: string;
  value: number;
  tone?: "default" | "positive" | "negative";
  icon?: typeof WalletCards;
}) {
  const valueClass = tone === "positive" ? "text-primary" : tone === "negative" ? "text-destructive" : "text-foreground";

  return (
    <div className="rounded-lg border bg-muted/30 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
      </div>
      <p className={`mt-2 text-xl font-semibold tabular-nums ${valueClass}`}>{formatCurrency(value)}</p>
    </div>
  );
}

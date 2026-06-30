import { useState } from "react";
import { useFinancialContext } from "@/components/financial-context-provider";
import type { BudgetPlanResult } from "@/lib/budgets/types";

type BudgetImpactData = {
  expense: number;
  income: number;
  net: number;
  itemCount: number;
  bySource: Record<string, unknown[]>;
  label: string;
};

export function useBudgetPlan(initialPlan: BudgetPlanResult) {
  const { context } = useFinancialContext();
  const [budgetPlan, setBudgetPlan] = useState<BudgetPlanResult>(initialPlan);
  const [budgetImpact, setBudgetImpact] = useState<BudgetImpactData | null>(null);

  const refreshBudgetPlan = async (year: number, month: number) => {
    const response = await fetch(
      `/api/budgets?context=${context}&year=${year}&month=${month}`,
    );
    const data = (await response.json()) as BudgetPlanResult & {
      budgetImpactSummary?: BudgetImpactData;
    };

    setBudgetPlan(data);
    if (data.budgetImpactSummary) setBudgetImpact(data.budgetImpactSummary);
  };

  return { budgetPlan, budgetImpact, refreshBudgetPlan };
}

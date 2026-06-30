import { useMemo } from "react";
import { buildPlannedVsActualSeries, type PlannedVsActualPoint } from "@/lib/finance/dashboard-charts";
import type { Account, CreditCardBill, FinanceContext, Transaction } from "@/types/finance";
import type { BudgetPlanResult } from "@/lib/budgets/types";

export type { PlannedVsActualPoint };

type UsePlannedVsActualInput = {
  transactions: Transaction[];
  creditCardBills: CreditCardBill[];
  accounts: Account[];
  budgetPlan: BudgetPlanResult;
  context: FinanceContext;
  anchorDate: Date;
  pastMonths: number;
  futureMonths: number;
};

export function usePlannedVsActual({
  transactions,
  creditCardBills,
  accounts,
  budgetPlan,
  context,
  anchorDate,
  pastMonths,
  futureMonths,
}: UsePlannedVsActualInput): PlannedVsActualPoint[] {
  return useMemo(
    () =>
      buildPlannedVsActualSeries({
        transactions,
        creditCardBills,
        accounts,
        budgetPlan,
        context,
        anchorDate,
        pastMonths,
        futureMonths,
      }),
    [transactions, creditCardBills, accounts, budgetPlan, context, anchorDate, pastMonths, futureMonths],
  );
}

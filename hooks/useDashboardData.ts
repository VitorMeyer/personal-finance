import { useMemo } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { toDate, isInMonth } from "@/lib/shared/date-utils";
import { sumTransactions, sumAccountBalances } from "@/lib/shared/transaction-utils";
import {
  buildCategoryBudgetRow,
  calculateRemaining,
  calculateTotalPlannedSavings,
  calculateTotalPlannedSpending,
  calculateUnallocated,
} from "@/lib/budgets/calculations";
import { buildBudgetPieData, buildCategoryRemainingData } from "@/lib/finance/dashboard-charts";
import type { Account, FinanceContext, Transaction } from "@/types/finance";
import type { BudgetPlanResult } from "@/lib/budgets/types";

type UseDashboardDataInput = {
  accounts: Account[];
  budgetPlan: BudgetPlanResult;
  transactions: Transaction[];
  context: FinanceContext;
  selectedYear: number;
  selectedMonth: number;
};

export function useDashboardData({
  accounts,
  budgetPlan,
  transactions,
  context,
  selectedYear,
  selectedMonth,
}: UseDashboardDataInput) {
  const isMobile = useIsMobile();

  return useMemo(() => {
    const contextTransactions = transactions.filter(
      (transaction) => transaction.context === context,
    );
    const contextAccounts = accounts.filter((account) => account.context === context);
    const monthTransactions = contextTransactions.filter((transaction) =>
      isInMonth(transaction, selectedYear, selectedMonth),
    );
    const incomes = monthTransactions
      .filter((transaction) => transaction.type === "income")
      .sort((left, right) => toDate(right.date).getTime() - toDate(left.date).getTime());

    const totalIncome = sumTransactions(monthTransactions, "income");
    const totalSpent = sumTransactions(monthTransactions, "expense");
    const investments = sumAccountBalances(contextAccounts, "investment");
    const debts =
      sumAccountBalances(contextAccounts, "loan") +
      sumAccountBalances(contextAccounts, "credit_card");
    const plannedSpending = calculateTotalPlannedSpending(budgetPlan.categoryBudgets);
    const plannedSavings = calculateTotalPlannedSavings(budgetPlan.savingsContributions);
    const totalBudgeted =
      budgetPlan.header?.totalBudgetAmount ?? plannedSpending + plannedSavings;
    const unallocated = calculateUnallocated(totalBudgeted, plannedSpending, plannedSavings);

    const budgetsByCategory = budgetPlan.categories.map((item) =>
      buildCategoryBudgetRow(item.category, item.budget ?? undefined, item.spentAmount),
    );

    return {
      currentBalance: sumAccountBalances(contextAccounts),
      hasBudget:
        Boolean(budgetPlan.header) || budgetPlan.categoryBudgets.length > 0,
      plannedSavings,
      plannedSpending,
      totalBudgeted,
      remainingToSpend: calculateRemaining(plannedSpending, totalSpent),
      totalSpent,
      unallocated,
      summary: { income: totalIncome, expenses: totalSpent, investments, debts },
      incomes,
      budgetsByCategory,
      budgetPieData: buildBudgetPieData(budgetPlan),
      categoryRemainingData: buildCategoryRemainingData(budgetsByCategory),
      pastMonths: isMobile ? 2 : 6,
      futureMonths: isMobile ? 2 : 6,
    };
  }, [accounts, budgetPlan, context, isMobile, selectedMonth, selectedYear, transactions]);
}

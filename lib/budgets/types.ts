import type { Category, MonthlyBudget, SavingsGoal, SavingsGoalContribution } from "@/types/finance";

export type BudgetPlanCategory = {
  category: Category;
  budget: MonthlyBudget | null;
  spentAmount: number;
};

export type BudgetPlanIncomeSource = {
  category: Category;
  budget: MonthlyBudget | null;
  receivedAmount: number;
};

export type BudgetPlanResult = {
  header: MonthlyBudget | null;
  categoryBudgets: MonthlyBudget[];
  incomeSources: BudgetPlanIncomeSource[];
  categories: BudgetPlanCategory[];
  savingsContributions: SavingsGoalContribution[];
  savingsGoals: SavingsGoal[];
};

export type CopyMonthResult = {
  copied: number;
  skipped: number;
};

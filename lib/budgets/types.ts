import type { Category, MonthlyBudget, Recurrence, SavingsGoal, SavingsGoalContribution } from "@/types/finance";

export type BudgetIncomeRecurrence = Recurrence & {
  frequency: "monthly";
};

export type ProjectedIncomeBudget = MonthlyBudget & {
  isRecurringProjection: true;
  sourceBudgetId: string;
};

export type BudgetIncomeBudget = MonthlyBudget | ProjectedIncomeBudget;

export type BudgetPlanCategory = {
  category: Category;
  budget: MonthlyBudget | null;
  spentAmount: number;
};

export type BudgetPlanIncomeSource = {
  category: Category;
  budget: BudgetIncomeBudget | null;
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

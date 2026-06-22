import type { Category, MonthlyBudget, SavingsGoalContribution, Transaction } from "@/types/finance";

export type BudgetUsageStatus = "on_track" | "warning" | "completed" | "exceeded";

export type CategoryBudgetRow = {
  id: string;
  icon: string;
  name: string;
  plannedAmount: number;
  spentAmount: number;
  remainingAmount: number;
  progress: number;
  status: BudgetUsageStatus;
};

export type IncomeBudgetRow = {
  id: string;
  icon: string;
  name: string;
  plannedAmount: number;
  receivedAmount: number;
  remainingAmount: number;
  progress: number;
  status: "pending" | "partial" | "received";
};

type CategoryBudgetSource = Pick<MonthlyBudget, "categoryId" | "plannedAmount">;
type SavingsContributionSource = Pick<SavingsGoalContribution, "plannedAmount">;
type TransactionSource = Pick<Transaction, "amount" | "type">;

export const calculateTotalPlannedSpending = (budgets: readonly CategoryBudgetSource[]) =>
  budgets
    .filter((budget) => Boolean(budget.categoryId))
    .reduce((total, budget) => total + budget.plannedAmount, 0);

export const calculateTotalPlannedSavings = (contributions: readonly SavingsContributionSource[]) =>
  contributions.reduce((total, contribution) => total + contribution.plannedAmount, 0);

export const calculateTotalPlannedIncome = (incomeSources: readonly { budget: Pick<MonthlyBudget, "plannedAmount"> | null }[]) =>
  incomeSources.reduce((total, source) => total + (source.budget?.plannedAmount ?? 0), 0);

export const calculateTotalReceivedIncome = (incomeSources: readonly { receivedAmount: number }[]) =>
  incomeSources.reduce((total, source) => total + source.receivedAmount, 0);

export const calculateTotalSpent = (transactions: readonly TransactionSource[]) =>
  transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);

export const calculateRemaining = (plannedAmount: number, spentAmount: number) => plannedAmount - spentAmount;

export const calculateProgress = (plannedAmount: number, spentAmount: number) => {
  if (plannedAmount <= 0) return 0;

  return Math.min(100, Math.max(0, (spentAmount / plannedAmount) * 100));
};

export const calculateUnallocated = (
  totalBudgetAmount: number,
  plannedSpendingAmount: number,
  plannedSavingsAmount: number,
) => totalBudgetAmount - plannedSpendingAmount - plannedSavingsAmount;

export const getBudgetStatus = (plannedAmount: number, spentAmount: number): BudgetUsageStatus => {
  if (plannedAmount <= 0) return spentAmount > 0 ? "exceeded" : "on_track";
  if (spentAmount > plannedAmount) return "exceeded";
  if (spentAmount === plannedAmount) return "completed";

  return spentAmount / plannedAmount >= 0.8 ? "warning" : "on_track";
};

export const buildCategoryBudgetRow = (
  category: Pick<Category, "id" | "name" | "icon">,
  budget: Pick<MonthlyBudget, "plannedAmount"> | undefined,
  spentAmount: number,
): CategoryBudgetRow => {
  const plannedAmount = budget?.plannedAmount ?? 0;

  return {
    id: category.id,
    icon: category.icon ?? "•",
    name: category.name,
    plannedAmount,
    spentAmount,
    remainingAmount: calculateRemaining(plannedAmount, spentAmount),
    progress: calculateProgress(plannedAmount, spentAmount),
    status: getBudgetStatus(plannedAmount, spentAmount),
  };
};

export const buildIncomeBudgetRow = (
  category: Pick<Category, "id" | "name" | "icon">,
  budget: Pick<MonthlyBudget, "plannedAmount"> | undefined,
  receivedAmount: number,
): IncomeBudgetRow => {
  const plannedAmount = budget?.plannedAmount ?? 0;
  const remainingAmount = calculateRemaining(plannedAmount, receivedAmount);
  const progress = calculateProgress(plannedAmount, receivedAmount);

  return {
    id: category.id,
    icon: category.icon ?? "•",
    name: category.name,
    plannedAmount,
    receivedAmount,
    remainingAmount,
    progress,
    status: receivedAmount <= 0 ? "pending" : remainingAmount > 0 ? "partial" : "received",
  };
};

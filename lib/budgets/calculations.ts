import type { Category, MonthlyBudget, SavingsGoalContribution, Transaction } from "@/types/finance";
import type { ProjectedIncomeBudget } from "./types.ts";

export type BudgetUsageStatus = "on_track" | "warning" | "completed" | "exceeded";

export type CategoryBudgetRow = {
  id: string;
  icon: string;
  name: string;
  plannedAmount: number;
  spentAmount: number;
  committedAmount: number;
  projectedAmount: number;
  remainingAmount: number;
  realisticRemainingAmount: number;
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
type RecurringIncomeBudgetSource = Pick<MonthlyBudget, "id" | "context" | "categoryId" | "plannedAmount" | "totalBudgetAmount" | "year" | "month" | "recurrence" | "createdAt" | "updatedAt">;
type SavingsContributionSource = Pick<SavingsGoalContribution, "plannedAmount">;
type TransactionSource = Pick<Transaction, "amount" | "type">;

const getMonthIndex = (year: number, month: number) => year * 12 + month - 1;

const getIsoMonthIndex = (value: string) => {
  const [year, month] = value.split("-").map(Number);
  if (!year || !month) return null;

  return getMonthIndex(year, month);
};

const isBudgetInMonth = (budget: Pick<MonthlyBudget, "year" | "month">, year: number, month: number) =>
  budget.year === year && budget.month === month;

const isRecurringBudgetActiveForMonth = (
  budget: RecurringIncomeBudgetSource,
  targetYear: number,
  targetMonth: number,
) => {
  if (!budget.categoryId || !budget.recurrence || budget.recurrence.frequency !== "monthly") return false;

  const interval = budget.recurrence.interval ?? 1;
  const targetIndex = getMonthIndex(targetYear, targetMonth);
  const originIndex = getMonthIndex(budget.year, budget.month);
  const recurrenceStartIndex = getIsoMonthIndex(budget.recurrence.startsAt) ?? originIndex;
  const startIndex = Math.max(originIndex, recurrenceStartIndex);
  const recurrenceEndIndex = budget.recurrence.endsAt ? getIsoMonthIndex(budget.recurrence.endsAt) : null;

  if (targetIndex < startIndex) return false;
  if (recurrenceEndIndex !== null && targetIndex > recurrenceEndIndex) return false;

  return (targetIndex - startIndex) % interval === 0;
};

const toProjectedIncomeBudget = (
  budget: RecurringIncomeBudgetSource,
  targetYear: number,
  targetMonth: number,
): ProjectedIncomeBudget => ({
  ...budget,
  year: targetYear,
  month: targetMonth,
  isRecurringProjection: true,
  sourceBudgetId: budget.id,
});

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

export const getProjectedIncomeBudgetForMonth = (
  budgets: readonly RecurringIncomeBudgetSource[],
  categoryId: string,
  targetYear: number,
  targetMonth: number,
) => {
  const explicitBudget = budgets.find((budget) =>
    budget.categoryId === categoryId && isBudgetInMonth(budget, targetYear, targetMonth)
  );

  if (explicitBudget) return explicitBudget;

  const activeSource = budgets
    .filter((budget) => budget.categoryId === categoryId)
    .filter((budget) => isRecurringBudgetActiveForMonth(budget, targetYear, targetMonth))
    .sort((left, right) => getMonthIndex(right.year, right.month) - getMonthIndex(left.year, left.month))[0];

  return activeSource ? toProjectedIncomeBudget(activeSource, targetYear, targetMonth) : null;
};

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
  committedAmount = 0,
  projectedAmount = 0,
  realisticRemainingAmount?: number,
): CategoryBudgetRow => {
  const plannedAmount = budget?.plannedAmount ?? 0;
  const remainingAmount = calculateRemaining(plannedAmount, spentAmount);

  return {
    id: category.id,
    icon: category.icon ?? "•",
    name: category.name,
    plannedAmount,
    spentAmount,
    committedAmount,
    projectedAmount,
    remainingAmount,
    realisticRemainingAmount: realisticRemainingAmount ?? remainingAmount - committedAmount,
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

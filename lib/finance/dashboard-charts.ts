import type { BudgetPlanResult } from "@/lib/budgets/types";
import type { CategoryBudgetRow } from "@/lib/budgets/calculations";
import type { FinanceContext, Transaction } from "@/types/finance";

export type MonthlyCashflowPoint = {
  monthKey: string;
  label: string;
  income: number;
  expenses: number;
  savings: number;
};

export type BudgetPiePoint = {
  id: string;
  name: string;
  value: number;
  fill: string;
};

const MAX_PIE_SLICES = 8;
const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "color-mix(in oklch, var(--chart-1), var(--background) 28%)",
  "color-mix(in oklch, var(--chart-2), var(--background) 28%)",
  "color-mix(in oklch, var(--chart-3), var(--background) 28%)",
  "color-mix(in oklch, var(--chart-4), var(--background) 28%)",
  "color-mix(in oklch, var(--chart-5), var(--background) 28%)",
];

export type CategoryRemainingPoint = {
  id: string;
  name: string;
  remaining: number;
  fill: string;
};

const MONTH_FORMATTER = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit", timeZone: "UTC" });

export const addMonths = (date: Date, months: number) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));

const toMonthKey = (date: Date) => `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;

const formatMonthLabel = (date: Date) => MONTH_FORMATTER.format(date).replace(" de ", "/").replace(".", "");

const isSameMonth = (date: Date, month: Date) =>
  date.getUTCFullYear() === month.getUTCFullYear() && date.getUTCMonth() === month.getUTCMonth();

const parseTransactionDate = (transaction: Transaction) => new Date(`${transaction.date}T00:00:00.000Z`);

const isRecurringInMonth = (transaction: Transaction, month: Date) => {
  if (!transaction.recurrence) return false;
  const start = new Date(`${transaction.recurrence.startsAt}T00:00:00.000Z`);
  const end = transaction.recurrence.endsAt ? new Date(`${transaction.recurrence.endsAt}T00:00:00.000Z`) : null;
  if (Number.isNaN(start.getTime()) || start > month || (end && end < month)) return false;

  const interval = transaction.recurrence.interval ?? 1;
  const monthDiff = (month.getUTCFullYear() - start.getUTCFullYear()) * 12 + month.getUTCMonth() - start.getUTCMonth();

  if (transaction.recurrence.frequency === "monthly") return monthDiff % interval === 0;
  if (transaction.recurrence.frequency === "quarterly") return monthDiff % (interval * 3) === 0;
  if (transaction.recurrence.frequency === "yearly") return month.getUTCMonth() === start.getUTCMonth() && monthDiff % (interval * 12) === 0;

  return false;
};

const getActualMonthlyTotals = (transactions: readonly Transaction[], month: Date) =>
  transactions
    .filter((transaction) => isSameMonth(parseTransactionDate(transaction), month))
    .reduce(
      (totals, transaction) => ({
        income: totals.income + (transaction.type === "income" ? transaction.amount : 0),
        expenses: totals.expenses + (transaction.type === "expense" ? transaction.amount : 0),
      }),
      { income: 0, expenses: 0 },
    );

const getProjectedMonthlyTotals = (transactions: readonly Transaction[], month: Date) =>
  transactions
    .filter((transaction) => transaction.type === "expense")
    .filter((transaction) => isRecurringInMonth(transaction, month))
    .reduce((total, transaction) => total + transaction.amount, 0);

export const buildMonthlyCashflowSeries = ({
  transactions,
  context,
  anchorDate,
  pastMonths,
  futureMonths,
  plannedSavings,
}: {
  transactions: readonly Transaction[];
  context: FinanceContext;
  anchorDate: Date;
  pastMonths: number;
  futureMonths: number;
  plannedSavings: number;
}): MonthlyCashflowPoint[] => {
  const contextTransactions = transactions.filter((transaction) => !transaction.context || transaction.context === context);

  return Array.from({ length: pastMonths + futureMonths + 1 }, (_, index) => {
    const offset = index - pastMonths;
    const month = addMonths(anchorDate, offset);
    const actual = getActualMonthlyTotals(contextTransactions, month);
    const expenses = offset > 0 ? getProjectedMonthlyTotals(contextTransactions, month) : actual.expenses;

    return {
      monthKey: toMonthKey(month),
      label: formatMonthLabel(month),
      income: offset > 0 ? 0 : actual.income,
      expenses,
      savings: offset === 0 ? plannedSavings : 0,
    };
  });
};

export const buildBudgetPieData = (plan: BudgetPlanResult): BudgetPiePoint[] => {
  const items = plan.categories
    .map((item, index) => ({
      id: item.category.id,
      name: item.category.name,
      value: item.budget?.plannedAmount ?? item.spentAmount,
      fill: CHART_COLORS[index % CHART_COLORS.length],
    }))
    .filter((item) => item.value > 0)
    .sort((left, right) => right.value - left.value);

  if (items.length <= MAX_PIE_SLICES) return items;

  const visible = items.slice(0, MAX_PIE_SLICES - 1);
  const otherValue = items.slice(MAX_PIE_SLICES - 1).reduce((total, item) => total + item.value, 0);

  return [...visible, { id: "other", name: "Outros", value: otherValue, fill: CHART_COLORS[MAX_PIE_SLICES - 1] }];
};

export const buildCategoryRemainingData = (rows: readonly CategoryBudgetRow[]): CategoryRemainingPoint[] =>
  rows
    .filter((row) => row.plannedAmount > 0 || row.spentAmount > 0)
    .map((row) => ({
      id: row.id,
      name: row.name,
      remaining: row.remainingAmount,
      fill: row.remainingAmount < 0 ? "var(--destructive)" : "var(--chart-remaining-positive)",
    }))
    .sort((left, right) => left.remaining - right.remaining);

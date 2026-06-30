import type { BudgetPlanResult } from "@/lib/budgets/types";
import type { CategoryBudgetRow } from "@/lib/budgets/calculations";
import type { Account, FinanceContext, Transaction, CreditCardBill } from "@/types/finance";

export type MonthlyCashflowPoint = {
  monthKey: string;
  label: string;
  income: number;
  expenses: number;
  savings: number;
};

export type PlannedVsActualPoint = {
  monthKey: string;
  label: string;
  actualIncome: number;
  plannedIncome: number;
  actualExpenses: number;
  plannedExpenses: number;
  budgetedExpenses: number;
  spentWithinBudgetExpenses: number;
  remainingBudgetExpenses: number;
  overBudgetExpenses: number;
  actualSavings: number;
  plannedSavings: number;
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
    .filter((transaction) => isRecurringInMonth(transaction, month))
    .reduce(
      (totals, transaction) => ({
        income: totals.income + (transaction.type === "income" ? transaction.amount : 0),
        expenses: totals.expenses + (transaction.type === "expense" ? transaction.amount : 0),
      }),
      { income: 0, expenses: 0 },
    );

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
    const projected = getProjectedMonthlyTotals(contextTransactions, month);

    return {
      monthKey: toMonthKey(month),
      label: formatMonthLabel(month),
      income: offset > 0 ? projected.income : actual.income,
      expenses: offset > 0 ? projected.expenses : actual.expenses,
      savings: offset === 0 ? plannedSavings : 0,
    };
  });
};

const isDateStrInMonth = (dateStr: string | null | undefined, month: Date) => {
  if (!dateStr) return false;
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return false;

  return (
    date.getUTCFullYear() === month.getUTCFullYear() &&
    date.getUTCMonth() === month.getUTCMonth()
  );
};

const isProjectedTransaction = (transaction: Transaction) =>
  transaction.projectionStatus === "projected";

const isCreditCardTransaction = (transaction: Transaction, creditCardAccountIds: ReadonlySet<string>) =>
  Boolean(transaction.accountId && creditCardAccountIds.has(transaction.accountId));

const shouldUseTransactionDirectly = (transaction: Transaction, creditCardAccountIds: ReadonlySet<string>) =>
  !transaction.creditCardBillId &&
  !isCreditCardTransaction(transaction, creditCardAccountIds) &&
  transaction.projectionStatus !== "canceled";

const getCreditCardAccountIds = (accounts: readonly Account[]) =>
  new Set(accounts.filter((account) => account.type === "credit_card").map((account) => account.id));

const getSavingsForMonth = (budgetPlan: BudgetPlanResult, month: Date) =>
  budgetPlan.savingsContributions
    .filter((contribution) => {
      const contributionDate = new Date(Date.UTC(contribution.year, contribution.month - 1, 1));

      return isSameMonth(contributionDate, month);
    })
    .reduce(
      (totals, contribution) => {
        const actualAmount = contribution.actualAmount ?? 0;

        return {
          actualSavings: totals.actualSavings + actualAmount,
          plannedSavings:
            totals.plannedSavings + Math.max(0, contribution.plannedAmount - actualAmount),
        };
      },
      { actualSavings: 0, plannedSavings: 0 },
    );

const getIncomeForMonth = (
  transactions: readonly Transaction[],
  month: Date,
  creditCardAccountIds: ReadonlySet<string>,
) =>
  transactions
    .filter((transaction) => shouldUseTransactionDirectly(transaction, creditCardAccountIds))
    .filter((transaction) => transaction.type === "income")
    .filter((transaction) => isDateStrInMonth(transaction.date, month))
    .filter((transaction) => !isProjectedTransaction(transaction))
    .reduce((total, transaction) => total + transaction.amount, 0);

const getBudgetedIncomeForMonth = (budgetPlan: BudgetPlanResult, month: Date) =>
  budgetPlan.incomeSources
    .filter((source) => source.budget)
    .filter((source) => {
      const budget = source.budget;
      if (!budget) return false;
      const budgetDate = new Date(Date.UTC(budget.year, budget.month - 1, 1));

      return isSameMonth(budgetDate, month);
    })
    .reduce((total, source) => total + (source.budget?.plannedAmount ?? 0), 0);

const getExpenseImpactForMonth = (
  transactions: readonly Transaction[],
  creditCardBills: readonly CreditCardBill[],
  month: Date,
  creditCardAccountIds: ReadonlySet<string>,
) => {
  const nonCardTotal = transactions
    .filter((t) => shouldUseTransactionDirectly(t, creditCardAccountIds))
    .filter((t) => !isProjectedTransaction(t))
    .filter((t) => t.type === "expense" && isDateStrInMonth(t.date, month))
    .reduce((total, t) => total + t.amount, 0);

  const cardTotal = creditCardBills
    .filter((bill) => ["paid", "open", "closed", "pending"].includes(bill.status))
    .filter((bill) => isDateStrInMonth(bill.paidAt ?? bill.expectedPaymentDate ?? bill.dueDate, month))
    .reduce((total, bill) => total + bill.totalAmount, 0);

  return nonCardTotal + cardTotal;
};

const getBudgetedExpensesForMonth = (budgetPlan: BudgetPlanResult, month: Date) =>
  budgetPlan.categoryBudgets
    .filter((budget) => Boolean(budget.categoryId))
    .filter((budget) => {
      const budgetDate = new Date(Date.UTC(budget.year, budget.month - 1, 1));

      return isSameMonth(budgetDate, month);
    })
    .reduce((total, budget) => total + budget.plannedAmount, 0);

export const buildPlannedVsActualSeries = ({
  transactions,
  creditCardBills,
  accounts = [],
  budgetPlan,
  context,
  anchorDate,
  pastMonths,
  futureMonths,
}: {
  transactions: readonly Transaction[];
  creditCardBills: readonly CreditCardBill[];
  accounts?: readonly Account[];
  budgetPlan: BudgetPlanResult;
  context: FinanceContext;
  anchorDate: Date;
  pastMonths: number;
  futureMonths: number;
}): PlannedVsActualPoint[] => {
  const contextTransactions = transactions.filter(
    (t) => !t.context || t.context === context,
  );
  const creditCardAccountIds = getCreditCardAccountIds(accounts);

  return Array.from({ length: pastMonths + futureMonths + 1 }, (_, index) => {
    const offset = index - pastMonths;
    const month = addMonths(anchorDate, offset);
    const actualIncome = getIncomeForMonth(contextTransactions, month, creditCardAccountIds);
    const budgetedIncome = getBudgetedIncomeForMonth(budgetPlan, month);
    const expenseImpact = getExpenseImpactForMonth(contextTransactions, creditCardBills, month, creditCardAccountIds);
    const budgetedExpenses = getBudgetedExpensesForMonth(budgetPlan, month);
    const savings = getSavingsForMonth(budgetPlan, month);

    return {
      monthKey: toMonthKey(month),
      label: formatMonthLabel(month),
      actualIncome,
      plannedIncome: Math.max(0, budgetedIncome - actualIncome),
      actualExpenses: expenseImpact,
      plannedExpenses: budgetedExpenses,
      budgetedExpenses,
      spentWithinBudgetExpenses: budgetedExpenses > 0 ? Math.min(expenseImpact, budgetedExpenses) : expenseImpact,
      remainingBudgetExpenses: Math.max(0, budgetedExpenses - expenseImpact),
      overBudgetExpenses: budgetedExpenses > 0 ? Math.max(0, expenseImpact - budgetedExpenses) : 0,
      actualSavings: savings.actualSavings,
      plannedSavings: savings.plannedSavings,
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

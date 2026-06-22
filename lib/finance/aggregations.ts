import type {
  Account,
  Category,
  FinancialMetric,
  PortfolioSummary,
  SpendingBreakdownItem,
  Tag,
  Transaction,
  TransactionInsightSummary,
  Trend,
} from "../../types/finance";

export type AggregationOptions = {
  asOf?: string | Date;
  chartMonths?: number;
};

type MonthlyTotals = {
  income: number;
  expenses: number;
  balance: number;
};

const DEFAULT_CHART_MONTHS = 12;
const INVESTMENT_ACCOUNT_TYPE = "investment";
const UNCATEGORIZED_ID = "uncategorized";
const UNTAGGED_ID = "untagged";

const toDate = (value: string | Date): Date | null => {
  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const toMonthKey = (date: Date): string =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;

const addMonths = (date: Date, months: number): Date =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));

const getChartMonthKeys = (asOf: Date, count: number): string[] =>
  Array.from({ length: count }, (_, index) => toMonthKey(addMonths(asOf, index - count + 1)));

const sumAccountBalances = (accounts: readonly Account[], accountType?: Account["type"]): number =>
  accounts
    .filter((account) => account.isActive !== false)
    .filter((account) => !accountType || account.type === accountType)
    .reduce((total, account) => total + account.balance, 0);

const sumTransactions = (
  transactions: readonly Transaction[],
  type?: Transaction["type"],
): number =>
  transactions
    .filter((transaction) => !type || transaction.type === type)
    .reduce((total, transaction) => total + transaction.amount, 0);

const getExpenseTransactions = (transactions: readonly Transaction[]): Transaction[] =>
  transactions.filter((transaction) => transaction.type === "expense");

const toPercent = (amount: number, total: number): number =>
  total === 0 ? 0 : (amount / total) * 100;

const sortByAmountDescending = (items: SpendingBreakdownItem[]): SpendingBreakdownItem[] =>
  [...items].sort((left, right) => right.amount - left.amount);

const buildBreakdownItem = (
  id: string,
  label: string,
  transactions: readonly Transaction[],
  total: number,
): SpendingBreakdownItem => {
  const amount = sumTransactions(transactions, "expense");

  return {
    id,
    label,
    amount,
    transactionCount: transactions.length,
    percentOfTotal: toPercent(amount, total),
  };
};

const getTransactionsForMonth = (
  transactions: readonly Transaction[],
  monthKey: string,
): Transaction[] =>
  transactions.filter((transaction) => {
    const transactionDate = toDate(transaction.date);

    return transactionDate ? toMonthKey(transactionDate) === monthKey : false;
  });

const getMonthlyTotals = (transactions: readonly Transaction[], monthKey: string): MonthlyTotals => {
  const monthlyTransactions = getTransactionsForMonth(transactions, monthKey);
  const income = sumTransactions(monthlyTransactions, "income");
  const expenses = sumTransactions(monthlyTransactions, "expense");

  return {
    income,
    expenses,
    balance: income - expenses,
  };
};

const calculatePercentChange = (current: number, previous: number): number => {
  if (previous === 0) {
    return current === 0 ? 0 : 100;
  }

  return ((current - previous) / Math.abs(previous)) * 100;
};

const getTrend = (value: number): Trend => {
  if (value > 0) {
    return "positive";
  }

  return value < 0 ? "negative" : "neutral";
};

const buildChangeHelperText = (changePercent: number, positiveLabel: string, negativeLabel: string): string => {
  if (changePercent === 0) {
    return "— estável vs. mês anterior";
  }

  const symbol = changePercent > 0 ? "△" : "▽";
  const label = changePercent > 0 ? positiveLabel : negativeLabel;

  return `${symbol} ${Math.abs(changePercent).toFixed(0)}% ${label}`;
};

const getAggregationDate = (transactions: readonly Transaction[], asOf?: string | Date): Date => {
  const explicitDate = asOf ? toDate(asOf) : null;

  if (explicitDate) {
    return explicitDate;
  }

  return transactions
    .map((transaction) => toDate(transaction.date))
    .filter((date): date is Date => Boolean(date))
    .sort((left, right) => right.getTime() - left.getTime())[0] ?? new Date(0);
};

export const calculatePortfolioSummary = (
  transactions: readonly Transaction[],
  accounts: readonly Account[],
  options: AggregationOptions = {},
): PortfolioSummary => {
  const asOf = getAggregationDate(transactions, options.asOf);
  const chartMonths = Math.max(2, options.chartMonths ?? DEFAULT_CHART_MONTHS);
  const currentMonthKey = toMonthKey(asOf);
  const previousMonthKey = toMonthKey(addMonths(asOf, -1));
  const currentMonthBalance = getMonthlyTotals(transactions, currentMonthKey).balance;
  const previousMonthBalance = getMonthlyTotals(transactions, previousMonthKey).balance;
  const chartPoints = getChartMonthKeys(asOf, chartMonths).map(
    (monthKey) => getMonthlyTotals(transactions, monthKey).balance,
  );

  return {
    total: sumAccountBalances(accounts),
    monthlyChange: currentMonthBalance,
    monthlyChangePercent: calculatePercentChange(currentMonthBalance, previousMonthBalance),
    chartPoints,
  };
};

export const calculateFinancialMetrics = (
  transactions: readonly Transaction[],
  accounts: readonly Account[],
  options: AggregationOptions = {},
): FinancialMetric[] => {
  const asOf = getAggregationDate(transactions, options.asOf);
  const currentMonthKey = toMonthKey(asOf);
  const previousMonthKey = toMonthKey(addMonths(asOf, -1));
  const current = getMonthlyTotals(transactions, currentMonthKey);
  const previous = getMonthlyTotals(transactions, previousMonthKey);
  const incomeChange = calculatePercentChange(current.income, previous.income);
  const expenseChange = calculatePercentChange(current.expenses, previous.expenses);
  const investments = sumAccountBalances(accounts, INVESTMENT_ACCOUNT_TYPE);

  return [
    {
      id: "income",
      label: "Entradas",
      value: current.income,
      trend: getTrend(incomeChange),
      helperText: buildChangeHelperText(incomeChange, "vs. mês anterior", "vs. mês anterior"),
    },
    {
      id: "expenses",
      label: "Saídas",
      value: current.expenses,
      trend: expenseChange > 0 ? "negative" : getTrend(-expenseChange),
      helperText: buildChangeHelperText(expenseChange, "em despesas", "em despesas"),
    },
    {
      id: "balance",
      label: "Saldo do mês",
      value: current.balance,
      trend: getTrend(current.balance),
      helperText: current.balance >= 0 ? "△ reserva crescendo" : "▽ caixa pressionado",
    },
    {
      id: "investments",
      label: "Investimentos",
      value: investments,
      trend: investments > 0 ? "positive" : "neutral",
      helperText: investments > 0 ? "△ carteira em alta" : "— sem saldo investido",
    },
  ];
};

export const calculateCategorySpendingBreakdown = (
  transactions: readonly Transaction[],
  categories: readonly Category[] = [],
): SpendingBreakdownItem[] => {
  const expenses = getExpenseTransactions(transactions);
  const total = sumTransactions(expenses, "expense");
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const categoryIds = [...new Set(expenses.map((transaction) => transaction.categoryId ?? UNCATEGORIZED_ID))];

  return sortByAmountDescending(
    categoryIds.map((categoryId) => {
      const categoryTransactions = expenses.filter(
        (transaction) => (transaction.categoryId ?? UNCATEGORIZED_ID) === categoryId,
      );
      const fallbackLabel = categoryTransactions[0]?.category ?? "Sem categoria";

      return buildBreakdownItem(
        categoryId,
        categoryNames.get(categoryId) ?? fallbackLabel,
        categoryTransactions,
        total,
      );
    }),
  );
};

export const calculateTagSpendingBreakdown = (
  transactions: readonly Transaction[],
  tags: readonly Tag[] = [],
): SpendingBreakdownItem[] => {
  const expenses = getExpenseTransactions(transactions);
  const total = sumTransactions(expenses, "expense");
  const tagNames = new Map(tags.map((tag) => [tag.id, tag.name]));
  const tagIds = [
    ...new Set(
      expenses.flatMap((transaction) =>
        transaction.tagIds?.length ? transaction.tagIds : [UNTAGGED_ID],
      ),
    ),
  ];

  return sortByAmountDescending(
    tagIds.map((tagId) => {
      const tagTransactions = expenses.filter((transaction) =>
        (transaction.tagIds?.length ? transaction.tagIds : [UNTAGGED_ID]).includes(tagId),
      );

      return buildBreakdownItem(tagId, tagNames.get(tagId) ?? "Sem tag", tagTransactions, total);
    }),
  );
};

export const calculateTransactionInsightSummary = (
  transactions: readonly Transaction[],
  asOf?: string | Date,
): TransactionInsightSummary => {
  const referenceDate = getAggregationDate(transactions, asOf);
  const recurring = transactions.filter((transaction) => transaction.recurrence);
  const installments = transactions.filter((transaction) => transaction.installment);
  const reimbursements = transactions.filter((transaction) => transaction.reimbursement);

  return {
    recurring: {
      count: recurring.length,
      monthlyExpenseTotal: sumTransactions(recurring, "expense"),
      monthlyIncomeTotal: sumTransactions(recurring, "income"),
    },
    installments: {
      count: installments.length,
      openAmount: sumTransactions(installments, "expense"),
      remainingAmount: installments.reduce((total, transaction) => {
        const remainingInstallments = Math.max(
          (transaction.installment?.total ?? 0) - (transaction.installment?.current ?? 0),
          0,
        );

        return total + transaction.amount * remainingInstallments;
      }, 0),
    },
    reimbursements: {
      pendingAmount: reimbursements.reduce(
        (total, transaction) =>
          total +
          (transaction.reimbursement?.status === "pending"
            ? transaction.reimbursement.expectedAmount ?? transaction.amount
            : 0),
        0,
      ),
      receivedAmount: reimbursements.reduce(
        (total, transaction) => total + (transaction.reimbursement?.receivedAmount ?? 0),
        0,
      ),
      overdueCount: reimbursements.filter((transaction) => {
        const dueDate = transaction.reimbursement?.dueDate ? toDate(transaction.reimbursement.dueDate) : null;

        return transaction.reimbursement?.status === "pending" && Boolean(dueDate && dueDate < referenceDate);
      }).length,
    },
  };
};

export const calculateDashboardAggregations = (
  transactions: readonly Transaction[],
  accounts: readonly Account[],
  options: AggregationOptions = {},
): { portfolioSummary: PortfolioSummary; financialMetrics: FinancialMetric[] } => ({
  portfolioSummary: calculatePortfolioSummary(transactions, accounts, options),
  financialMetrics: calculateFinancialMetrics(transactions, accounts, options),
});

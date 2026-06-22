import type { FinanceContext, Transaction, TransactionType } from "../../types/finance";

export type DateRangeFilter = {
  start?: string | Date;
  end?: string | Date;
};

export type TransactionFilters = {
  period?: DateRangeFilter;
  context?: FinanceContext | readonly FinanceContext[];
  type?: TransactionType | readonly TransactionType[];
};

const toDate = (value: string | Date): Date | null => {
  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const toContextArray = (value: FinanceContext | readonly FinanceContext[] | undefined) => {
  if (value === undefined) {
    return [];
  }

  if (Array.isArray(value)) {
    return value;
  }

  return [value];
};

const toTypeArray = (value: TransactionType | readonly TransactionType[] | undefined) => {
  if (value === undefined) {
    return [];
  }

  if (Array.isArray(value)) {
    return value;
  }

  return [value];
};

const isWithinPeriod = (transaction: Transaction, period?: DateRangeFilter): boolean => {
  if (!period?.start && !period?.end) {
    return true;
  }

  const transactionDate = toDate(transaction.date);

  if (!transactionDate) {
    return false;
  }

  const start = period.start ? toDate(period.start) : null;
  const end = period.end ? toDate(period.end) : null;

  return (!start || transactionDate >= start) && (!end || transactionDate <= end);
};

export const filterTransactionsByPeriod = (
  transactions: readonly Transaction[],
  period?: DateRangeFilter,
): Transaction[] => transactions.filter((transaction) => isWithinPeriod(transaction, period));

export const filterTransactionsByContext = (
  transactions: readonly Transaction[],
  context?: FinanceContext | readonly FinanceContext[],
): Transaction[] => {
  const contexts = toContextArray(context);

  if (contexts.length === 0) {
    return [...transactions];
  }

  return transactions.filter((transaction) =>
    transaction.context ? contexts.includes(transaction.context) : false,
  );
};

export const filterTransactionsByType = (
  transactions: readonly Transaction[],
  type?: TransactionType | readonly TransactionType[],
): Transaction[] => {
  const types = toTypeArray(type);

  if (types.length === 0) {
    return [...transactions];
  }

  return transactions.filter((transaction) => types.includes(transaction.type));
};

export const filterTransactions = (
  transactions: readonly Transaction[],
  filters: TransactionFilters = {},
): Transaction[] =>
  filterTransactionsByType(
    filterTransactionsByContext(
      filterTransactionsByPeriod(transactions, filters.period),
      filters.context,
    ),
    filters.type,
  );

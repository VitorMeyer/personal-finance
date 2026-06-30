import type { Transaction } from "@/types/finance";

export const toDate = (value: string) => new Date(`${value}T00:00:00.000Z`);

export const isInMonth = (transaction: Transaction, year: number, month: number) => {
  const date = toDate(transaction.date);

  return date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month;
};

export const getLatestTransactionDate = (transactions: readonly Transaction[]) =>
  transactions
    .map((transaction) => toDate(transaction.date))
    .filter((date) => !Number.isNaN(date.getTime()))
    .sort((left, right) => right.getTime() - left.getTime())[0] ?? new Date();

export const getCurrentUtcMonth = (date = new Date()) => ({
  year: date.getUTCFullYear(),
  month: date.getUTCMonth() + 1,
});

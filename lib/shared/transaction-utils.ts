import type { Account, Transaction } from "@/types/finance";

export const sumTransactions = (transactions: readonly Transaction[], type?: Transaction["type"]) =>
  transactions
    .filter((transaction) => !type || transaction.type === type)
    .reduce((total, transaction) => total + transaction.amount, 0);

export const sumAccountBalances = (accounts: readonly Account[], type?: Account["type"]) =>
  accounts
    .filter((account) => account.isActive !== false)
    .filter((account) => !type || account.type === type)
    .reduce((total, account) => total + account.balance, 0);

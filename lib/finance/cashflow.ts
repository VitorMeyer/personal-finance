import type { CreditCardBill, Obligation, Transaction } from "@/types/finance";

import { isDateInMonth } from "./dates.ts";

export type CashflowDirection = "inflow" | "outflow";

export type CashflowSource = "obligation" | "credit_card_bill" | "transaction";

export type CashflowItem = {
  id: string;
  source: CashflowSource;
  direction: CashflowDirection;
  amount: number;
  date: string;
  realized: boolean;
  projectionStatus?: Transaction["projectionStatus"];
};

export type CashflowInput = {
  obligations?: Obligation[];
  creditCardBills?: CreditCardBill[];
  transactions?: Transaction[];
};

export type CashflowSummary = {
  items: CashflowItem[];
  inflow: number;
  outflow: number;
  net: number;
};

type ImmediateTransaction = Transaction & {
  status?: "pending" | "paid" | "canceled";
  paidAt?: string;
};

const isInPeriod = (date: string | null | undefined, year: number, month: number) =>
  Boolean(date && isDateInMonth(date, year, month));

const toDirectionFromTransactionType = (type: Transaction["type"]): CashflowDirection =>
  type === "income" ? "inflow" : "outflow";

const toDirectionFromObligationType = (type: Obligation["type"]): CashflowDirection =>
  type === "receivable" ? "inflow" : "outflow";

const isImmediateTransaction = (transaction: ImmediateTransaction) =>
  !transaction.creditCardBillId && transaction.status !== "pending" && transaction.status !== "canceled";

const isActiveCreditCardTransaction = (transaction: ImmediateTransaction) =>
  Boolean(transaction.creditCardBillId) && transaction.status !== "canceled" && transaction.projectionStatus !== "canceled";

const getBillPaymentDate = (bill: Pick<CreditCardBill, "expectedPaymentDate" | "dueDate" | "paidAt">) =>
  bill.paidAt ?? bill.expectedPaymentDate ?? bill.dueDate;

const toProjectedCardTransactionItem = (
  transaction: ImmediateTransaction,
  billById: Map<string, CreditCardBill>,
): CashflowItem | null => {
  if (!transaction.creditCardBillId || transaction.projectionStatus !== "projected") return null;

  const bill = billById.get(transaction.creditCardBillId);
  if (!bill || bill.status === "paid" || bill.status === "canceled") return null;

  return {
    id: transaction.id,
    source: "transaction",
    direction: toDirectionFromTransactionType(transaction.type),
    amount: transaction.amount,
    date: getBillPaymentDate(bill),
    realized: false,
    projectionStatus: transaction.projectionStatus,
  };
};

const summarizeCashflow = (items: CashflowItem[]): CashflowSummary => {
  const inflow = items
    .filter((item) => item.direction === "inflow")
    .reduce((total, item) => total + item.amount, 0);
  const outflow = items
    .filter((item) => item.direction === "outflow")
    .reduce((total, item) => total + item.amount, 0);

  return {
    items,
    inflow,
    outflow,
    net: inflow - outflow,
  };
};

export const getRealizedCashflow = (input: CashflowInput, year: number, month: number): CashflowSummary => {
  const obligationItems = (input.obligations ?? [])
    .filter((obligation) => obligation.status === "paid" && isInPeriod(obligation.paidAt, year, month))
    .map<CashflowItem>((obligation) => ({
      id: obligation.id,
      source: "obligation",
      direction: toDirectionFromObligationType(obligation.type),
      amount: obligation.amount,
      date: obligation.paidAt as string,
      realized: true,
    }));

  const billItems = (input.creditCardBills ?? [])
    .filter((bill) => bill.status === "paid" && isInPeriod(bill.paidAt, year, month))
    .map<CashflowItem>((bill) => ({
      id: bill.id,
      source: "credit_card_bill",
      direction: "outflow",
      amount: bill.totalAmount,
      date: bill.paidAt as string,
      realized: true,
    }));

  const transactionItems = (input.transactions ?? [])
    .filter((transaction): transaction is ImmediateTransaction => isImmediateTransaction(transaction))
    .filter((transaction) => isInPeriod(transaction.paidAt ?? transaction.date, year, month))
    .map<CashflowItem>((transaction) => ({
      id: transaction.id,
      source: "transaction",
      direction: toDirectionFromTransactionType(transaction.type),
      amount: transaction.amount,
      date: transaction.paidAt ?? transaction.date,
      realized: true,
    }));

  return summarizeCashflow([...obligationItems, ...billItems, ...transactionItems]);
};

export const getProjectedCashflow = (input: CashflowInput, year: number, month: number): CashflowSummary => {
  const billById = new Map((input.creditCardBills ?? []).map((bill) => [bill.id, bill]));
  const billIdsWithProjectedTransactions = new Set(
    (input.transactions ?? [])
      .filter(isActiveCreditCardTransaction)
      .filter((transaction) => transaction.projectionStatus === "projected")
      .map((transaction) => transaction.creditCardBillId)
      .filter((billId): billId is string => Boolean(billId)),
  );

  const obligationItems = (input.obligations ?? [])
    .filter((obligation) => obligation.status === "pending" && isInPeriod(obligation.dueDate, year, month))
    .map<CashflowItem>((obligation) => ({
      id: obligation.id,
      source: "obligation",
      direction: toDirectionFromObligationType(obligation.type),
      amount: obligation.amount,
      date: obligation.dueDate,
      realized: false,
    }));

  const billItems = (input.creditCardBills ?? [])
    .filter((bill) => ["open", "closed", "pending"].includes(bill.status))
    .filter((bill) => !billIdsWithProjectedTransactions.has(bill.id))
    .filter((bill) => isInPeriod(bill.expectedPaymentDate ?? bill.dueDate, year, month))
    .map<CashflowItem>((bill) => ({
      id: bill.id,
      source: "credit_card_bill",
      direction: "outflow",
      amount: bill.totalAmount,
      date: bill.expectedPaymentDate ?? bill.dueDate,
      realized: false,
    }));

  const projectedTransactionItems = (input.transactions ?? [])
    .filter(isActiveCreditCardTransaction)
    .map((transaction) => toProjectedCardTransactionItem(transaction, billById))
    .filter((item): item is CashflowItem => Boolean(item))
    .filter((item) => isInPeriod(item.date, year, month));

  return summarizeCashflow([...obligationItems, ...billItems, ...projectedTransactionItems]);
};

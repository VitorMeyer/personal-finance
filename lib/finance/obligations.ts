import type { Obligation, ObligationStatus, ObligationType, Transaction } from "@/types/finance";

import { isPastDue } from "./dates.ts";

export type ObligationDraft = {
  transactionId: string;
  type: ObligationType;
  status: ObligationStatus;
  amount: number;
  dueDate: string;
  paidAt?: string;
};

export type ObligationState = {
  isOverdue: boolean;
  daysPastDue: number;
  displayStatus: ObligationStatus | "overdue";
};

export type ObligationPaymentPatch = {
  id: string;
  status: "paid";
  paidAt: string;
};

export type ObligationCancellationPatch = {
  id: string;
  status: "canceled";
  paidAt: null;
};

type ObligationSourceTransaction = Pick<Transaction, "id" | "type" | "amount" | "date"> & {
  status?: ObligationStatus;
  dueDate?: string;
  paidAt?: string;
  creditCardBillId?: string;
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const getDateKey = (value: string) => new Date(value).toISOString().slice(0, 10);

const getDaysBetween = (fromDate: string, toDate: string) => {
  const fromTime = new Date(getDateKey(fromDate)).getTime();
  const toTime = new Date(getDateKey(toDate)).getTime();

  return Math.max(0, Math.floor((toTime - fromTime) / DAY_IN_MS));
};

export const getObligationTypeForTransaction = (transaction: Pick<Transaction, "type">): ObligationType =>
  transaction.type === "income" ? "receivable" : "payable";

export const createObligationForTransaction = (
  transaction: ObligationSourceTransaction,
): ObligationDraft | null => {
  if (transaction.creditCardBillId) return null;

  const status = transaction.status ?? "paid";
  if (status === "canceled") return null;

  const dueDate = transaction.dueDate ?? transaction.paidAt ?? transaction.date;

  return {
    transactionId: transaction.id,
    type: getObligationTypeForTransaction(transaction),
    status,
    amount: transaction.amount,
    dueDate,
    paidAt: status === "paid" ? transaction.paidAt ?? transaction.date : undefined,
  };
};

export const markObligationPaid = (obligationId: string, paidAt: string): ObligationPaymentPatch => ({
  id: obligationId,
  status: "paid",
  paidAt,
});

export const cancelObligation = (obligationId: string): ObligationCancellationPatch => ({
  id: obligationId,
  status: "canceled",
  paidAt: null,
});

export const deriveObligationState = (
  obligation: Pick<Obligation, "status" | "dueDate">,
  today: string,
): ObligationState => {
  const overdue = isPastDue(obligation.dueDate, today, obligation.status);

  return {
    isOverdue: overdue,
    daysPastDue: overdue ? getDaysBetween(obligation.dueDate, today) : 0,
    displayStatus: overdue ? "overdue" : obligation.status,
  };
};

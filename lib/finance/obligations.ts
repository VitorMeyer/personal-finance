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

/** Signed date difference: positive when `to` is after `from`, negative when before, zero when same day. */
const daysDifference = (from: string, to: string): number => {
  const fromTime = new Date(getDateKey(from)).getTime();
  const toTime = new Date(getDateKey(to)).getTime();

  return Math.floor((toTime - fromTime) / DAY_IN_MS);
};

export type Urgency = "overdue" | "critical" | "warning" | "safe" | "paid" | "canceled";

/**
 * Classify obligation urgency based on persisted status, dueDate, and today.
 * "overdue" is derived — never persisted. Paid/canceled obligations return
 * their own status regardless of date.
 */
export const getUrgency = (
  obligation: Pick<Obligation, "status" | "dueDate">,
  today: string,
): Urgency => {
  if (obligation.status === "paid") return "paid";
  if (obligation.status === "canceled") return "canceled";

  const days = daysDifference(getDateKey(today), getDateKey(obligation.dueDate));

  if (days < 0) return "overdue";
  if (days <= 1) return "critical";
  if (days <= 5) return "warning";
  return "safe";
};

const URGENCY_SORT_ORDER: Record<Urgency, number> = {
  overdue: 0,
  critical: 1,
  warning: 2,
  safe: 3,
  paid: 4,
  canceled: 5,
};

/**
 * Sort obligations by urgency: overdue → today → tomorrow → ≤5 days → future → paid → canceled.
 * Within the same urgency bucket, earlier due dates sort first.
 * Returns a new array; does not mutate the input.
 */
export const sortByUrgency = <T extends Pick<Obligation, "status" | "dueDate">>(
  obligations: T[],
  today: string,
): T[] => {
  return [...obligations].sort((a, b) => {
    const urgencyA = getUrgency(a, today);
    const urgencyB = getUrgency(b, today);
    const orderA = URGENCY_SORT_ORDER[urgencyA];
    const orderB = URGENCY_SORT_ORDER[urgencyB];

    if (orderA !== orderB) return orderA - orderB;

    // Same urgency bucket. Split "critical" into today vs tomorrow.
    if (urgencyA === "critical") {
      const daysA = daysDifference(getDateKey(today), getDateKey(a.dueDate));
      const daysB = daysDifference(getDateKey(today), getDateKey(b.dueDate));
      if (daysA !== daysB) return daysA - daysB;
    }

    // Within same bucket and same day, sort by dueDate ascending.
    const dueA = getDateKey(a.dueDate);
    const dueB = getDateKey(b.dueDate);
    if (dueA < dueB) return -1;
    if (dueA > dueB) return 1;
    return 0;
  });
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

/** Build a transaction title when settling an obligation. */
export const buildObligationSettlementTitle = (title: string, type: Obligation["type"]): string =>
  type === "receivable" ? `Recebimento: ${title}` : `Pagamento: ${title}`;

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

import type { Account, CreditCardBill, Obligation, Transaction } from "@/types/finance";

import { getMonthKey, isDateInMonth } from "./dates.ts";

export type BudgetImpactSource = "transaction" | "obligation" | "credit_card_bill";

export type BudgetImpactDirection = "income" | "expense";

export type BudgetImpactProjectionKind = "real" | "materialized" | "virtual";

export type BudgetImpactMonth = {
  year: number;
  month: number;
  key: string;
};

export type BudgetImpactItem = {
  id: string;
  source: BudgetImpactSource;
  direction: BudgetImpactDirection;
  amount: number;
  impactDate: string;
  budgetMonth: BudgetImpactMonth;
  category?: string;
  categoryId?: string;
  context?: Transaction["context"];
  projectionStatus?: Transaction["projectionStatus"];
  projectionKind?: BudgetImpactProjectionKind;
  sourceObligationId?: string;
};

export type BudgetImpactInput = {
  transactions?: BudgetImpactTransaction[];
  obligations?: BudgetImpactObligation[];
  creditCardBills?: CreditCardBill[];
};

type BudgetImpactTransaction = Transaction & {
  status?: "pending" | "paid" | "canceled";
  dueDate?: string;
  paidAt?: string;
};

type BudgetImpactObligation = Pick<
  Obligation,
  "id" | "type" | "status" | "amount" | "dueDate" | "paidAt" | "categoryId" | "context" | "creditCardBillId"
> & {
  isVirtualProjection?: boolean;
  sourceObligationId?: string;
};

const toBudgetImpactMonth = (date: string): BudgetImpactMonth => {
  const value = new Date(date);

  return {
    year: value.getUTCFullYear(),
    month: value.getUTCMonth() + 1,
    key: getMonthKey(date),
  };
};

const isCanceled = (status: string | undefined) => status === "canceled";

const isInBudgetMonth = (item: BudgetImpactItem, year: number, month: number) =>
  isDateInMonth(item.impactDate, year, month);

const getDirectionForObligation = (type: Obligation["type"]): BudgetImpactDirection =>
  type === "receivable" ? "income" : "expense";

const getProjectionKindForTransaction = (transaction: BudgetImpactTransaction): BudgetImpactProjectionKind =>
  transaction.projectionStatus ? "materialized" : "real";

const getProjectionKindForObligation = (obligation: BudgetImpactObligation): BudgetImpactProjectionKind => {
  if (obligation.isVirtualProjection) return "virtual";
  return obligation.status === "paid" ? "real" : "materialized";
};

const getCreditCardBillImpactDate = (bill: Pick<CreditCardBill, "expectedPaymentDate" | "dueDate" | "paidAt">) =>
  bill.paidAt ?? bill.expectedPaymentDate ?? bill.dueDate;

const isTransactionBudgetVisible = (transaction: BudgetImpactTransaction) =>
  !isCanceled(transaction.status) && transaction.projectionStatus !== "canceled";

const getTransactionImpactDate = (
  transaction: BudgetImpactTransaction,
  billById: Map<string, CreditCardBill>,
) => {
  if (!transaction.creditCardBillId) return transaction.paidAt ?? transaction.dueDate ?? transaction.date;

  const bill = billById.get(transaction.creditCardBillId);

  return bill ? getCreditCardBillImpactDate(bill) : null;
};

const toTransactionImpactItem = (
  transaction: BudgetImpactTransaction,
  billById: Map<string, CreditCardBill>,
): BudgetImpactItem | null => {
  const impactDate = getTransactionImpactDate(transaction, billById);
  if (!impactDate) return null;

  return {
    id: transaction.id,
    source: "transaction",
    direction: transaction.type,
    amount: transaction.amount,
    impactDate,
    budgetMonth: toBudgetImpactMonth(impactDate),
    category: transaction.category,
    categoryId: transaction.categoryId,
    context: transaction.context,
    projectionStatus: transaction.projectionStatus,
    projectionKind: getProjectionKindForTransaction(transaction),
  };
};

export const getBudgetImpactMonthForTransaction = (
  transaction: BudgetImpactTransaction,
  account?: Pick<Account, "type">,
  creditCardBill?: Pick<CreditCardBill, "expectedPaymentDate" | "dueDate" | "paidAt">,
): BudgetImpactMonth | null => {
  if (isCanceled(transaction.status)) return null;

  if (account?.type === "credit_card" || transaction.creditCardBillId) {
    const impactDate = creditCardBill ? getCreditCardBillImpactDate(creditCardBill) : null;

    return impactDate ? toBudgetImpactMonth(impactDate) : null;
  }

  const impactDate = transaction.paidAt ?? transaction.dueDate ?? transaction.date;

  return toBudgetImpactMonth(impactDate);
};

export const getBudgetImpactItems = (input: BudgetImpactInput, year: number, month: number): BudgetImpactItem[] => {
  const billById = new Map((input.creditCardBills ?? []).map((bill) => [bill.id, bill]));
  const billIdsWithTransactions = new Set(
    (input.transactions ?? [])
      .map((transaction) => transaction.creditCardBillId)
      .filter((billId): billId is string => Boolean(billId)),
  );

  const transactionItems = (input.transactions ?? [])
    .filter(isTransactionBudgetVisible)
    .map((transaction) => toTransactionImpactItem(transaction, billById))
    .filter((item): item is BudgetImpactItem => Boolean(item));

  const obligationItems = (input.obligations ?? [])
    .filter((obligation) => !isCanceled(obligation.status))
    .filter((obligation) => !obligation.creditCardBillId)
    .map<BudgetImpactItem>((obligation) => {
      const impactDate = obligation.paidAt ?? obligation.dueDate;

      return {
        id: obligation.id,
        source: "obligation",
        direction: getDirectionForObligation(obligation.type),
        amount: obligation.amount,
        impactDate,
        budgetMonth: toBudgetImpactMonth(impactDate),
        categoryId: obligation.categoryId,
        context: obligation.context,
        projectionKind: getProjectionKindForObligation(obligation),
        sourceObligationId: obligation.sourceObligationId,
      };
    });

  const billItems = (input.creditCardBills ?? [])
    .filter((bill) => !isCanceled(bill.status))
    .filter((bill) => !billIdsWithTransactions.has(bill.id))
    .map<BudgetImpactItem>((bill) => {
      const impactDate = getCreditCardBillImpactDate(bill);

      return {
        id: bill.id,
        source: "credit_card_bill",
        direction: "expense",
        amount: bill.totalAmount,
        impactDate,
        budgetMonth: toBudgetImpactMonth(impactDate),
        projectionKind: bill.status === "paid" ? "real" : "materialized",
      };
    });

  return [...transactionItems, ...obligationItems, ...billItems].filter((item) => isInBudgetMonth(item, year, month));
};

import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { logAuditEvent } from "../audit.ts";
import type { CreditCardBill, Transaction } from "@/types/finance";
import type {
  CreateCreditCardBillInput,
  CreditCardBillFiltersInput,
  UpdateCreditCardBillInput,
} from "@/lib/validations/credit-card-bill";

import { db } from "./client.ts";
import { toCreditCardBill, toTransaction } from "./converters.ts";
import { accounts, creditCardBills, transactionTags, transactions } from "./schema.ts";

const createId = () => `bill-${randomUUID()}`;

const nowIso = () => new Date().toISOString();

export class CreditCardBillOwnershipError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CreditCardBillOwnershipError";
  }
}

type TransactionRow = typeof transactions.$inferSelect;

const groupTransactionTags = (
  rows: { transaction: TransactionRow; tagId: string | null }[],
) => {
  const txnMap = new Map<string, { row: TransactionRow; tagIds: string[] }>();

  for (const { transaction: txn, tagId } of rows) {
    const entry = txnMap.get(txn.id);
    if (entry) {
      if (tagId) entry.tagIds.push(tagId);
    } else {
      txnMap.set(txn.id, { row: txn, tagIds: tagId ? [tagId] : [] });
    }
  }

  return Array.from(txnMap.values()).map(({ row, tagIds }) =>
    toTransaction(row, tagIds),
  );
};

export type CreditCardBillWithTransactions = CreditCardBill & {
  transactions: Transaction[];
};

export async function getCreditCardBills(
  userId: string,
  filters: CreditCardBillFiltersInput = {},
): Promise<CreditCardBill[]> {
  const conditions = [eq(creditCardBills.userId, userId)];

  if (filters.accountId) conditions.push(eq(creditCardBills.accountId, filters.accountId));
  if (filters.status) conditions.push(eq(creditCardBills.status, filters.status));
  if (filters.year) conditions.push(eq(creditCardBills.referenceYear, filters.year));
  if (filters.month) conditions.push(eq(creditCardBills.referenceMonth, filters.month));

  const rows = await db.select().from(creditCardBills).where(and(...conditions));

  return rows.map(toCreditCardBill);
}

export async function getCreditCardBillById(userId: string, id: string): Promise<CreditCardBill | null> {
  const [row] = await db
    .select()
    .from(creditCardBills)
    .where(and(eq(creditCardBills.id, id), eq(creditCardBills.userId, userId)))
    .limit(1);

  return row ? toCreditCardBill(row) : null;
}

export async function getCreditCardBillWithTransactions(
  userId: string,
  id: string,
): Promise<CreditCardBillWithTransactions | null> {
  const bill = await getCreditCardBillById(userId, id);
  if (!bill) return null;

  const transactionRows = await db
    .select({ transaction: transactions, tagId: transactionTags.tagId })
    .from(transactions)
    .leftJoin(transactionTags, eq(transactions.id, transactionTags.transactionId))
    .where(and(eq(transactions.userId, userId), eq(transactions.creditCardBillId, id)));
  const linkedTransactions = groupTransactionTags(transactionRows);

  return {
    ...bill,
    transactions: linkedTransactions,
  };
}

async function assertCreditCardBillLinkOwnership(userId: string, data: {
  accountId?: string;
  paymentTransactionId?: string | null;
}): Promise<void> {
  if (data.accountId) {
    const [account] = await db
      .select({ id: accounts.id })
      .from(accounts)
      .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, userId)))
      .limit(1);

    if (!account) throw new CreditCardBillOwnershipError("Conta não encontrada");
  }

  if (data.paymentTransactionId) {
    const [transaction] = await db
      .select({ id: transactions.id })
      .from(transactions)
      .where(and(eq(transactions.id, data.paymentTransactionId), eq(transactions.userId, userId)))
      .limit(1);

    if (!transaction) throw new CreditCardBillOwnershipError("Transação de pagamento não encontrada");
  }
}

export async function createCreditCardBill(
  userId: string,
  data: CreateCreditCardBillInput,
): Promise<CreditCardBill> {
  await assertCreditCardBillLinkOwnership(userId, data);

  const id = createId();
  const timestamp = nowIso();

  await db.insert(creditCardBills).values({
    id,
    userId,
    accountId: data.accountId,
    referenceYear: data.referenceYear,
    referenceMonth: data.referenceMonth,
    openingDate: data.openingDate,
    closingDate: data.closingDate,
    dueDate: data.dueDate,
    expectedPaymentDate: data.expectedPaymentDate,
    paidAt: data.paidAt ?? null,
    status: data.status,
    totalAmount: data.totalAmount,
    paymentTransactionId: data.paymentTransactionId ?? null,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  await logAuditEvent({ userId, action: "CREATE", resourceType: "credit_card_bill", resourceId: id });

  const bill = await getCreditCardBillById(userId, id);
  if (!bill) throw new Error("Created credit card bill not found");

  return bill;
}

export async function updateCreditCardBill(
  userId: string,
  id: string,
  data: UpdateCreditCardBillInput,
): Promise<CreditCardBill | null> {
  const existing = await getCreditCardBillById(userId, id);
  if (!existing) return null;

  await assertCreditCardBillLinkOwnership(userId, data);

  const updates: Record<string, unknown> = { updatedAt: nowIso() };
  if (data.accountId !== undefined) updates.accountId = data.accountId;
  if (data.referenceYear !== undefined) updates.referenceYear = data.referenceYear;
  if (data.referenceMonth !== undefined) updates.referenceMonth = data.referenceMonth;
  if (data.openingDate !== undefined) updates.openingDate = data.openingDate;
  if (data.closingDate !== undefined) updates.closingDate = data.closingDate;
  if (data.dueDate !== undefined) updates.dueDate = data.dueDate;
  if (data.expectedPaymentDate !== undefined) updates.expectedPaymentDate = data.expectedPaymentDate;
  if (data.paidAt !== undefined) updates.paidAt = data.paidAt;
  if (data.status !== undefined) updates.status = data.status;
  if (data.totalAmount !== undefined) updates.totalAmount = data.totalAmount;
  if (data.paymentTransactionId !== undefined) updates.paymentTransactionId = data.paymentTransactionId;

  await db.update(creditCardBills).set(updates).where(and(eq(creditCardBills.id, id), eq(creditCardBills.userId, userId)));
  await logAuditEvent({ userId, action: "UPDATE", resourceType: "credit_card_bill", resourceId: id });

  return getCreditCardBillById(userId, id);
}

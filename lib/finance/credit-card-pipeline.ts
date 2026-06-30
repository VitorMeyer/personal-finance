import { and, eq, inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { logAuditEvent } from "../audit.ts";
import { db } from "../db/client.ts";
import { toAccount, toCreditCardBill } from "../db/converters.ts";
import { accounts, categories, creditCardBills, installmentPlans, transactions } from "../db/schema.ts";
import type { CreditCardBill, FinanceContext } from "@/types/finance";

import { calculateBillPeriod, getBillReference, recalculateCreditCardBillTotal } from "./credit-card-bills.ts";

export type CardPurchaseInput = {
  userId: string;
  accountId: string;
  categoryId: string;
  description: string;
  amount: number;
  date: string;
  installmentCount: number;
  context: FinanceContext;
};

export type InstallmentPlanResult = {
  plan: typeof installmentPlans.$inferSelect;
  transactions: Array<typeof transactions.$inferSelect>;
};

export type ImportInstallmentInput = CardPurchaseInput & {
  installmentNumber: number;
  importSource: string;
  importGroupId?: string;
  importBatchId?: string;
  creditCardBillId?: string;
};

const createBillId = () => `bill-${randomUUID()}`;

const createPlanId = () => `iplan-${randomUUID()}`;

const createTransactionId = () => `txn-${randomUUID()}`;

const nowIso = () => new Date().toISOString();

const toDateKey = (value: Date) => value.toISOString().slice(0, 10);

const addMonths = (date: string, months: number) => {
  const value = new Date(`${date}T00:00:00.000Z`);
  return toDateKey(new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + months, value.getUTCDate())));
};

export const getInstallmentAmount = (amount: number, installmentCount: number) => Math.trunc(amount / installmentCount);

export const getInstallmentPurchaseDate = (
  purchaseDate: string,
  firstInstallmentNumber: number,
  installmentNumber: number,
) => addMonths(purchaseDate, installmentNumber - firstInstallmentNumber);

export const buildInstallmentPlanRecord = (
  id: string,
  timestamp: string,
  userId: string,
  input: CardPurchaseInput & {
    firstInstallmentNumber?: number;
    importSource?: string;
    importGroupKey?: string;
    status?: "active" | "partial" | "completed" | "canceled";
  },
) => ({
  id,
  userId,
  accountId: input.accountId,
  categoryId: input.categoryId,
  context: input.context,
  description: input.description,
  purchaseDate: input.date,
  totalAmount: input.amount,
  installmentAmount: getInstallmentAmount(input.amount, input.installmentCount),
  installmentCount: input.installmentCount,
  firstInstallmentNumber: input.firstInstallmentNumber ?? 1,
  importSource: input.importSource ?? null,
  importGroupKey: input.importGroupKey ?? null,
  status: input.status ?? "active",
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const buildInstallmentTransactionRecord = (
  id: string,
  plan: typeof installmentPlans.$inferSelect,
  bill: Pick<CreditCardBill, "id" | "expectedPaymentDate">,
  categoryName: string,
  installmentNumber: number,
) => ({
  id,
  userId: plan.userId,
  title: plan.description,
  description: plan.description,
  category: categoryName,
  categoryId: plan.categoryId,
  amount: plan.installmentAmount,
  type: "expense" as const,
  date: bill.expectedPaymentDate,
  context: plan.context,
  accountId: plan.accountId,
  importBatchId: null,
  importSource: plan.importSource,
  creditCardBillId: bill.id,
  installmentPlanId: plan.id,
  installmentNumber,
  installmentCount: plan.installmentCount,
  sourceTransactionId: null,
  projectionStatus: "projected" as const,
  purchaseDate: plan.purchaseDate,
  recurrenceJson: null,
  installmentJson: JSON.stringify({ current: installmentNumber, total: plan.installmentCount, groupId: plan.id }),
  reimbursementJson: null,
});

export const buildImportGroupKey = (input: ImportInstallmentInput) =>
  [input.importSource, input.accountId, input.importGroupId ?? input.description, input.installmentCount].join(":");

export const getPlanStatusAfterInstallmentReconciliation = (
  plan: Pick<typeof installmentPlans.$inferSelect, "status" | "installmentCount">,
  installmentNumber: number,
) => (installmentNumber >= plan.installmentCount ? "completed" : plan.status);

export const buildReconciledInstallmentTransactionPatch = (
  plan: typeof installmentPlans.$inferSelect,
  input: ImportInstallmentInput,
  categoryName: string,
) => ({
  title: input.description,
  description: input.description,
  category: categoryName,
  categoryId: input.categoryId,
  amount: input.amount,
  date: input.date,
  context: input.context,
  accountId: input.accountId,
  importBatchId: input.importBatchId ?? null,
  importSource: input.importSource,
  creditCardBillId: input.creditCardBillId ?? null,
  installmentPlanId: plan.id,
  installmentNumber: input.installmentNumber,
  installmentCount: input.installmentCount,
  projectionStatus: "reconciled" as const,
  purchaseDate: plan.purchaseDate,
  installmentJson: JSON.stringify({ current: input.installmentNumber, total: input.installmentCount, groupId: plan.id }),
});

const getAccountForBill = async (userId: string, accountId: string) => {
  const [account] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)))
    .limit(1);

  if (!account) throw new Error("Credit card account not found");

  return toAccount(account);
};

const getBillByReference = async (
  userId: string,
  accountId: string,
  referenceYear: number,
  referenceMonth: number,
) => {
  const [bill] = await db
    .select()
    .from(creditCardBills)
    .where(
      and(
        eq(creditCardBills.userId, userId),
        eq(creditCardBills.accountId, accountId),
        eq(creditCardBills.referenceYear, referenceYear),
        eq(creditCardBills.referenceMonth, referenceMonth),
      ),
    )
    .limit(1);

  return bill ? toCreditCardBill(bill) : null;
};

const getCategoryName = async (userId: string, categoryId: string) => {
  const [category] = await db
    .select({ name: categories.name })
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
    .limit(1);

  if (!category) throw new Error("Category not found");

  return category.name;
};

export const getOrCreateBillForDate = async (
  userId: string,
  accountId: string,
  date: string,
): Promise<CreditCardBill> => {
  const account = await getAccountForBill(userId, accountId);
  const reference = getBillReference(date, account);
  const existingBill = await getBillByReference(userId, accountId, reference.year, reference.month);

  if (existingBill) return existingBill;

  const id = createBillId();
  const timestamp = nowIso();
  const period = calculateBillPeriod(account, reference.year, reference.month);

  await db.insert(creditCardBills).values({
    id,
    userId,
    accountId,
    referenceYear: reference.year,
    referenceMonth: reference.month,
    openingDate: period.openingDate,
    closingDate: period.closingDate,
    dueDate: period.dueDate,
    expectedPaymentDate: period.expectedPaymentDate,
    paidAt: null,
    status: "open",
    totalAmount: 0,
    paymentTransactionId: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  const createdBill = await getBillByReference(userId, accountId, reference.year, reference.month);
  if (!createdBill) throw new Error("Created credit card bill not found");

  return createdBill;
};

export const generateInstallmentTransactions = async (
  plan: typeof installmentPlans.$inferSelect,
): Promise<Array<typeof transactions.$inferSelect>> => {
  const categoryName = await getCategoryName(plan.userId, plan.categoryId);
  const createdTransactions: Array<typeof transactions.$inferSelect> = [];

  const remainingInstallments = plan.installmentCount - plan.firstInstallmentNumber + 1;

  for (let index = 0; index < remainingInstallments; index += 1) {
    const installmentNumber = plan.firstInstallmentNumber + index;
    const bill = await getOrCreateBillForDate(
      plan.userId,
      plan.accountId,
      getInstallmentPurchaseDate(plan.purchaseDate, plan.firstInstallmentNumber, installmentNumber),
    );
    const id = createTransactionId();

    await db.insert(transactions).values(buildInstallmentTransactionRecord(id, plan, bill, categoryName, installmentNumber));

    await logAuditEvent({ userId: plan.userId, action: "CREATE", resourceType: "transaction", resourceId: id });

    const [transaction] = await db.select().from(transactions).where(eq(transactions.id, id)).limit(1);
    if (!transaction) throw new Error("Created installment transaction not found");

    createdTransactions.push(transaction);
  }

  return createdTransactions;
};

export const createInstallmentPlan = async (
  userId: string,
  input: CardPurchaseInput & {
    firstInstallmentNumber?: number;
    importSource?: string;
    importGroupKey?: string;
    status?: "active" | "partial" | "completed" | "canceled";
  },
): Promise<InstallmentPlanResult> => {
  const id = createPlanId();
  const timestamp = nowIso();

  await db.insert(installmentPlans).values(buildInstallmentPlanRecord(id, timestamp, userId, input));

  await logAuditEvent({ userId, action: "CREATE", resourceType: "installment_plan", resourceId: id });

  const [plan] = await db
    .select()
    .from(installmentPlans)
    .where(and(eq(installmentPlans.id, id), eq(installmentPlans.userId, userId)))
    .limit(1);

  if (!plan) throw new Error("Created installment plan not found");

  return {
    plan,
    transactions: await generateInstallmentTransactions(plan),
  };
};

const findInstallmentPlanByImportKey = async (userId: string, accountId: string, importGroupKey: string) => {
  const [plan] = await db
    .select()
    .from(installmentPlans)
    .where(
      and(
        eq(installmentPlans.userId, userId),
        eq(installmentPlans.accountId, accountId),
        eq(installmentPlans.importGroupKey, importGroupKey),
      ),
    )
    .limit(1);

  return plan ?? null;
};

const getPlanTransaction = async (userId: string, planId: string, installmentNumber: number) => {
  const [transaction] = await db
    .select()
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        eq(transactions.installmentPlanId, planId),
        eq(transactions.installmentNumber, installmentNumber),
      ),
    )
    .limit(1);

  return transaction ?? null;
};

const reconcilePlanTransaction = async (
  plan: typeof installmentPlans.$inferSelect,
  input: ImportInstallmentInput,
  transactionId: string,
) => {
  const categoryName = await getCategoryName(input.userId, input.categoryId);

  await db
    .update(transactions)
    .set(buildReconciledInstallmentTransactionPatch(plan, input, categoryName))
    .where(and(eq(transactions.userId, input.userId), eq(transactions.id, transactionId)));

  await logAuditEvent({ userId: input.userId, action: "UPDATE", resourceType: "transaction", resourceId: transactionId });

  const transaction = await getPlanTransaction(input.userId, plan.id, input.installmentNumber);
  if (!transaction) throw new Error("Reconciled installment transaction not found");

  return transaction;
};

export const reconcileImportedInstallment = async (input: ImportInstallmentInput) => {
  const importGroupKey = buildImportGroupKey(input);
  const existingPlan = await findInstallmentPlanByImportKey(input.userId, input.accountId, importGroupKey);
  const plan =
    existingPlan ??
    (
      await createInstallmentPlan(input.userId, {
        ...input,
        amount: input.amount * input.installmentCount,
        firstInstallmentNumber: input.installmentNumber === 1 ? 1 : input.installmentNumber,
        importGroupKey,
        importSource: input.importSource,
        status: input.installmentNumber === 1 ? "active" : "partial",
      })
    ).plan;
  const existingTransaction = await getPlanTransaction(input.userId, plan.id, input.installmentNumber);

  if (existingTransaction?.projectionStatus === "reconciled") return existingTransaction;
  if (!existingTransaction) throw new Error("Projected installment transaction not found");

  const reconciledTransaction = await reconcilePlanTransaction(plan, input, existingTransaction.id);
  const nextStatus = getPlanStatusAfterInstallmentReconciliation(plan, input.installmentNumber);

  if (nextStatus !== plan.status) {
    await db
      .update(installmentPlans)
      .set({ status: nextStatus, updatedAt: nowIso() })
      .where(and(eq(installmentPlans.userId, input.userId), eq(installmentPlans.id, plan.id)));
    await logAuditEvent({ userId: input.userId, action: "UPDATE", resourceType: "installment_plan", resourceId: plan.id });
  }

  return reconciledTransaction;
};

export const recalculateBillsForTransactions = async (
  userId: string,
  transactionIds: string[],
): Promise<CreditCardBill[]> => {
  if (transactionIds.length === 0) return [];

  const sourceTransactions = await db
    .select({ creditCardBillId: transactions.creditCardBillId })
    .from(transactions)
    .where(and(eq(transactions.userId, userId), inArray(transactions.id, transactionIds)));
  const billIds = Array.from(
    new Set(sourceTransactions.map((transaction) => transaction.creditCardBillId).filter((id): id is string => Boolean(id))),
  );

  if (billIds.length === 0) return [];

  const linkedTransactions = await db
    .select({ amount: transactions.amount, type: transactions.type, creditCardBillId: transactions.creditCardBillId })
    .from(transactions)
    .where(and(eq(transactions.userId, userId), inArray(transactions.creditCardBillId, billIds)));
  const updatedBills: CreditCardBill[] = [];
  const billTotalTransactions = linkedTransactions.map((transaction) => ({
    amount: transaction.amount,
    type: transaction.type,
    creditCardBillId: transaction.creditCardBillId ?? undefined,
  }));

  for (const billId of billIds) {
    const patch = recalculateCreditCardBillTotal(billId, billTotalTransactions);

    await db
      .update(creditCardBills)
      .set({ totalAmount: patch.totalAmount, updatedAt: nowIso() })
      .where(and(eq(creditCardBills.userId, userId), eq(creditCardBills.id, billId)));
    await logAuditEvent({ userId, action: "UPDATE", resourceType: "credit_card_bill", resourceId: billId });

    const [bill] = await db
      .select()
      .from(creditCardBills)
      .where(and(eq(creditCardBills.userId, userId), eq(creditCardBills.id, billId)))
      .limit(1);

    if (bill) updatedBills.push(toCreditCardBill(bill));
  }

  return updatedBills;
};

export const getTransactionIdsForInstallmentPlans = async (
  userId: string,
  planIds: string[],
): Promise<string[]> => {
  const uniquePlanIds = Array.from(new Set(planIds));
  if (uniquePlanIds.length === 0) return [];

  const rows = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(and(eq(transactions.userId, userId), inArray(transactions.installmentPlanId, uniquePlanIds)));

  return rows.map((row) => row.id);
};

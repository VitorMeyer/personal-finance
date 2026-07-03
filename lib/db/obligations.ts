import { and, eq, gte, ilike, lt } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { logAuditEvent } from "../audit.ts";
import { buildObligationSettlementTitle } from "../finance/obligations.ts";
import type { Obligation, ObligationType } from "@/types/finance";
import type { CreateObligationInput, ObligationFiltersInput, UpdateObligationInput } from "@/lib/validations/obligation";

import { db, withDatabaseTransaction } from "./client.ts";
import { toObligation } from "./converters.ts";
import { accounts, categories, creditCardBills, obligations, transactions } from "./schema.ts";

const createId = () => `obl-${randomUUID()}`;

const nowIso = () => new Date().toISOString();

export class ObligationOwnershipError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ObligationOwnershipError";
  }
}

const getMonthRange = (year: number, month: number) => {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));

  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
};

export async function getObligations(userId: string, filters: ObligationFiltersInput = {}): Promise<Obligation[]> {
  const conditions = [eq(obligations.userId, userId)];

  if (filters.type) conditions.push(eq(obligations.type, filters.type));
  if (filters.status) conditions.push(eq(obligations.status, filters.status));
  if (filters.context) conditions.push(eq(obligations.context, filters.context));
  if (filters.source) conditions.push(eq(obligations.source, filters.source));
  if (filters.categoryId) conditions.push(eq(obligations.categoryId, filters.categoryId));
  if (filters.accountId) conditions.push(eq(obligations.accountId, filters.accountId));

  if (filters.search) {
    conditions.push(ilike(obligations.title, `%${filters.search}%`));
  }

  if (filters.year && filters.month) {
    const range = getMonthRange(filters.year, filters.month);
    conditions.push(gte(obligations.dueDate, range.start), lt(obligations.dueDate, range.end));
  }

  const rows = await db.select().from(obligations).where(and(...conditions));

  const results = rows.map(toObligation);

  // Derived overdue filtering: filter after DB query since overdue is computed
  if (filters.overdue) {
    const today = nowIso().slice(0, 10);
    return results.filter(
      (o) => o.status === "pending" && o.dueDate < today,
    );
  }

  return results;
}

export async function getObligationById(userId: string, id: string): Promise<Obligation | null> {
  const [row] = await db
    .select()
    .from(obligations)
    .where(and(eq(obligations.id, id), eq(obligations.userId, userId)))
    .limit(1);

  return row ? toObligation(row) : null;
}

async function assertObligationLinkOwnership(userId: string, data: {
  transactionId?: string | null;
  creditCardBillId?: string | null;
  categoryId?: string | null;
  accountId?: string | null;
}): Promise<void> {
  if (data.transactionId) {
    const [transaction] = await db
      .select({ id: transactions.id })
      .from(transactions)
      .where(and(eq(transactions.id, data.transactionId), eq(transactions.userId, userId)))
      .limit(1);

    if (!transaction) throw new ObligationOwnershipError("Transação não encontrada");
  }

  if (data.creditCardBillId) {
    const [bill] = await db
      .select({ id: creditCardBills.id })
      .from(creditCardBills)
      .where(and(eq(creditCardBills.id, data.creditCardBillId), eq(creditCardBills.userId, userId)))
      .limit(1);

    if (!bill) throw new ObligationOwnershipError("Fatura não encontrada");
  }

  if (data.categoryId) {
    const [category] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.id, data.categoryId), eq(categories.userId, userId)))
      .limit(1);

    if (!category) throw new ObligationOwnershipError("Categoria não encontrada");
  }

  if (data.accountId) {
    const [account] = await db
      .select({ id: accounts.id })
      .from(accounts)
      .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, userId)))
      .limit(1);

    if (!account) throw new ObligationOwnershipError("Conta não encontrada");
  }
}

export async function createObligation(userId: string, data: CreateObligationInput): Promise<Obligation> {
  await assertObligationLinkOwnership(userId, data);

  const id = createId();
  const timestamp = nowIso();

  await db.insert(obligations).values({
    id,
    userId,
    transactionId: data.transactionId ?? null,
    creditCardBillId: data.creditCardBillId ?? null,
    title: data.title,
    description: data.description ?? null,
    categoryId: data.categoryId ?? null,
    accountId: data.accountId ?? null,
    context: data.context,
    type: data.type,
    status: data.status,
    amount: data.amount,
    dueDate: data.dueDate,
    paidAt: data.paidAt ?? null,
    recurrenceJson: data.recurrence ? JSON.stringify(data.recurrence) : (data.recurrenceJson ?? null),
    source: data.source,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  await logAuditEvent({ userId, action: "CREATE", resourceType: "obligation", resourceId: id });

  const obligation = await getObligationById(userId, id);
  if (!obligation) throw new Error("Created obligation not found");

  return obligation;
}

export async function updateObligation(
  userId: string,
  id: string,
  data: UpdateObligationInput,
): Promise<Obligation | null> {
  const existing = await getObligationById(userId, id);
  if (!existing) return null;

  await assertObligationLinkOwnership(userId, data);

  const updates: Record<string, unknown> = { updatedAt: nowIso() };
  if (data.transactionId !== undefined) updates.transactionId = data.transactionId;
  if (data.creditCardBillId !== undefined) updates.creditCardBillId = data.creditCardBillId;
  if (data.title !== undefined) updates.title = data.title;
  if (data.description !== undefined) updates.description = data.description;
  if (data.categoryId !== undefined) updates.categoryId = data.categoryId;
  if (data.accountId !== undefined) updates.accountId = data.accountId;
  if (data.context !== undefined) updates.context = data.context;
  if (data.type !== undefined) updates.type = data.type;
  if (data.status !== undefined) updates.status = data.status;
  if (data.amount !== undefined) updates.amount = data.amount;
  if (data.dueDate !== undefined) updates.dueDate = data.dueDate;
  if (data.paidAt !== undefined) updates.paidAt = data.paidAt;
  if (data.recurrence !== undefined) updates.recurrenceJson = JSON.stringify(data.recurrence);
  if (data.recurrenceJson !== undefined) updates.recurrenceJson = data.recurrenceJson;
  if (data.source !== undefined) updates.source = data.source;

  if (Object.keys(updates).length > 1) {
    await db.update(obligations).set(updates).where(and(eq(obligations.id, id), eq(obligations.userId, userId)));
  }

  await logAuditEvent({ userId, action: "UPDATE", resourceType: "obligation", resourceId: id });

  return getObligationById(userId, id);
}

export type PayObligationResult = {
  obligation: Obligation;
  transactionId: string;
};

export async function payObligation(
  userId: string,
  obligationId: string,
  input: {
    accountId?: string | null;
    finalAmount?: number | null;
    note?: string | null;
    paidAt: string;
  },
): Promise<PayObligationResult> {
  const existing = await getObligationById(userId, obligationId);
  if (!existing) throw new ObligationOwnershipError("Obrigação não encontrada");
  if (existing.status !== "pending") throw new ObligationOwnershipError("Obrigação não está pendente");

  const accountId = input.accountId ?? existing.accountId;
  if (accountId) {
    const [account] = await db
      .select({ id: accounts.id })
      .from(accounts)
      .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)))
      .limit(1);

    if (!account) throw new ObligationOwnershipError("Conta não encontrada");
  }

  const amount = input.finalAmount ?? existing.amount;
  const transactionType = existing.type === "receivable" ? "income" : "expense";
  const transactionTitle = buildObligationSettlementTitle(existing.title, existing.type as ObligationType);
  const transactionDescription = input.note ?? null;

  return withDatabaseTransaction(async () => {
    const transactionId = `txn-${randomUUID()}`;

    await db.insert(transactions).values({
      id: transactionId,
      userId,
      title: transactionTitle,
      description: transactionDescription ?? null,
      category: existing.title,
      categoryId: existing.categoryId ?? null,
      amount,
      type: transactionType,
      date: input.paidAt,
      context: existing.context ?? null,
      accountId: accountId ?? null,
      creditCardBillId: null,
    });

    await db
      .update(obligations)
      .set({
        status: "paid",
        paidAt: input.paidAt,
        transactionId,
        updatedAt: nowIso(),
      })
      .where(and(
        eq(obligations.id, obligationId),
        eq(obligations.userId, userId),
        eq(obligations.status, "pending"),
      ));

    await logAuditEvent({ userId, action: "UPDATE", resourceType: "obligation", resourceId: obligationId });

    const obligation = await getObligationById(userId, obligationId);
    if (!obligation) throw new Error("Paid obligation not found");

    return { obligation, transactionId };
  });
}

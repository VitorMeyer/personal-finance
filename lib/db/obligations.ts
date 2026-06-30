import { and, eq, gte, lt } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { logAuditEvent } from "../audit.ts";
import type { Obligation } from "@/types/finance";
import type { CreateObligationInput, ObligationFiltersInput, UpdateObligationInput } from "@/lib/validations/obligation";

import { db } from "./client.ts";
import { toObligation } from "./converters.ts";
import { obligations } from "./schema.ts";

const createId = () => `obl-${randomUUID()}`;

const nowIso = () => new Date().toISOString();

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
  if (filters.year && filters.month) {
    const range = getMonthRange(filters.year, filters.month);
    conditions.push(gte(obligations.dueDate, range.start), lt(obligations.dueDate, range.end));
  }

  const rows = await db.select().from(obligations).where(and(...conditions));

  return rows.map(toObligation);
}

export async function getObligationById(userId: string, id: string): Promise<Obligation | null> {
  const [row] = await db
    .select()
    .from(obligations)
    .where(and(eq(obligations.id, id), eq(obligations.userId, userId)))
    .limit(1);

  return row ? toObligation(row) : null;
}

export async function createObligation(userId: string, data: CreateObligationInput): Promise<Obligation> {
  const id = createId();
  const timestamp = nowIso();

  await db.insert(obligations).values({
    id,
    userId,
    transactionId: data.transactionId ?? null,
    creditCardBillId: data.creditCardBillId ?? null,
    type: data.type,
    status: data.status,
    amount: data.amount,
    dueDate: data.dueDate,
    paidAt: data.paidAt ?? null,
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

  const updates: Record<string, unknown> = { updatedAt: nowIso() };
  if (data.transactionId !== undefined) updates.transactionId = data.transactionId;
  if (data.creditCardBillId !== undefined) updates.creditCardBillId = data.creditCardBillId;
  if (data.type !== undefined) updates.type = data.type;
  if (data.status !== undefined) updates.status = data.status;
  if (data.amount !== undefined) updates.amount = data.amount;
  if (data.dueDate !== undefined) updates.dueDate = data.dueDate;
  if (data.paidAt !== undefined) updates.paidAt = data.paidAt;

  await db.update(obligations).set(updates).where(and(eq(obligations.id, id), eq(obligations.userId, userId)));
  await logAuditEvent({ userId, action: "UPDATE", resourceType: "obligation", resourceId: id });

  return getObligationById(userId, id);
}

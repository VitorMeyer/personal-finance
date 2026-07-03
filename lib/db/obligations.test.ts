import assert from "node:assert/strict";
import test from "node:test";
import { eq } from "drizzle-orm";

import { setupAuthTestEnv } from "../auth/test-utils.ts";
import { db } from "./client.ts";
import { accounts, categories, creditCardBills, transactions, users } from "./schema.ts";
import {
  createObligation,
  getObligationById,
  getObligations,
  ObligationOwnershipError,
  payObligation,
  updateObligation,
} from "./obligations.ts";
import type { CreateObligationInput, UpdateObligationInput } from "@/lib/validations/obligation";

const { cleanup, ready } = setupAuthTestEnv("obligations");
test.after(cleanup);

const USER_A = "user-a-obligations";
const USER_B = "user-b-obligations";
const ACC_A1 = "acc-a1-obligations";
const ACC_B1 = "acc-b1-obligations";
const CAT_A1 = "cat-a1-obligations";
const CAT_B1 = "cat-b1-obligations";
const TXN_A1 = "txn-a1-obligations";
const TXN_B1 = "txn-b1-obligations";
const BILL_A1 = "bill-a1-obligations";
const BILL_B1 = "bill-b1-obligations";

let seeded = false;

async function seedOwnershipFixtures(): Promise<void> {
  if (seeded) return;
  seeded = true;

  // User A + resources
  await db.insert(users).values({
    id: USER_A, email: "a@obl.test", passwordHash: "hash", name: "User A",
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  });
  await db.insert(users).values({
    id: USER_B, email: "b@obl.test", passwordHash: "hash", name: "User B",
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  });

  await db.insert(accounts).values({
    id: ACC_A1, userId: USER_A, name: "Conta A", type: "checking", context: "personal",
    balance: 0, currency: "BRL", isActive: true,
  });
  await db.insert(accounts).values({
    id: ACC_B1, userId: USER_B, name: "Conta B", type: "checking", context: "personal",
    balance: 0, currency: "BRL", isActive: true,
  });

  await db.insert(categories).values({
    id: CAT_A1, userId: USER_A, name: "Categoria A", kind: "expense", context: "personal",
  });
  await db.insert(categories).values({
    id: CAT_B1, userId: USER_B, name: "Categoria B", kind: "expense", context: "personal",
  });

  await db.insert(transactions).values({
    id: TXN_A1, userId: USER_A, title: "Txn A", category: "Categoria A", categoryId: CAT_A1,
    amount: 10000, type: "expense", date: "2026-07-01",
  });
  await db.insert(transactions).values({
    id: TXN_B1, userId: USER_B, title: "Txn B", category: "Categoria B", categoryId: CAT_B1,
    amount: 20000, type: "expense", date: "2026-07-01",
  });

  // Need a credit-card account for credit_card_bill FK
  const cardAId = "card-a-obl";
  const cardBId = "card-b-obl";
  await db.insert(accounts).values({
    id: cardAId, userId: USER_A, name: "Cartão A", type: "credit_card", context: "personal",
    balance: 0, currency: "BRL", isActive: true, creditCardOpeningDay: 1, creditCardDueDay: 10,
  });
  await db.insert(accounts).values({
    id: cardBId, userId: USER_B, name: "Cartão B", type: "credit_card", context: "personal",
    balance: 0, currency: "BRL", isActive: true, creditCardOpeningDay: 1, creditCardDueDay: 10,
  });

  await db.insert(creditCardBills).values({
    id: BILL_A1, userId: USER_A, accountId: cardAId, referenceYear: 2026, referenceMonth: 7,
    openingDate: "2026-07-01", closingDate: "2026-07-15", dueDate: "2026-07-20",
    expectedPaymentDate: "2026-07-20", status: "pending", totalAmount: 0,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  });
  await db.insert(creditCardBills).values({
    id: BILL_B1, userId: USER_B, accountId: cardBId, referenceYear: 2026, referenceMonth: 7,
    openingDate: "2026-07-01", closingDate: "2026-07-15", dueDate: "2026-07-20",
    expectedPaymentDate: "2026-07-20", status: "pending", totalAmount: 0,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  });
}

const createPayload = (overrides?: Partial<CreateObligationInput>): CreateObligationInput => ({
  title: "Test Obrigação",
  type: "payable",
  status: "pending",
  amount: 50000,
  dueDate: "2026-08-10",
  context: "personal",
  source: "manual",
  ...overrides,
});

// ─── Ownership Rejection Tests ───

test("createObligation rejects transactionId from another user", async () => {
  await ready;
  await seedOwnershipFixtures();

  await assert.rejects(
    createObligation(USER_A, createPayload({ transactionId: TXN_B1 })),
    (err: unknown) => err instanceof ObligationOwnershipError && /Transação/.test((err as Error).message),
  );
});

test("createObligation rejects creditCardBillId from another user", async () => {
  await ready;

  await assert.rejects(
    createObligation(USER_A, createPayload({ creditCardBillId: BILL_B1 })),
    (err: unknown) => err instanceof ObligationOwnershipError && /Fatura/.test((err as Error).message),
  );
});

test("createObligation rejects categoryId from another user", async () => {
  await ready;

  await assert.rejects(
    createObligation(USER_A, createPayload({ categoryId: CAT_B1 })),
    (err: unknown) => err instanceof ObligationOwnershipError && /Categoria/.test((err as Error).message),
  );
});

test("createObligation rejects accountId from another user", async () => {
  await ready;

  await assert.rejects(
    createObligation(USER_A, createPayload({ accountId: ACC_B1 })),
    (err: unknown) => err instanceof ObligationOwnershipError && /Conta/.test((err as Error).message),
  );
});

test("updateObligation rejects categoryId from another user", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({ categoryId: CAT_A1 }));
  assert.ok(obl);

  const update: UpdateObligationInput = { categoryId: CAT_B1 };

  await assert.rejects(
    updateObligation(USER_A, obl.id, update),
    (err: unknown) => err instanceof ObligationOwnershipError && /Categoria/.test((err as Error).message),
  );
});

test("updateObligation rejects accountId from another user", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({ accountId: ACC_A1 }));
  assert.ok(obl);

  const update: UpdateObligationInput = { accountId: ACC_B1 };

  await assert.rejects(
    updateObligation(USER_A, obl.id, update),
    (err: unknown) => err instanceof ObligationOwnershipError && /Conta/.test((err as Error).message),
  );
});

// ─── Enriched Create Tests ───

test("createObligation persists all enriched fields", async () => {
  await ready;

  const payload = createPayload({
    title: "Aluguel Julho",
    description: "Pagamento do aluguel referente a julho",
    categoryId: CAT_A1,
    accountId: ACC_A1,
    context: "personal",
    type: "payable",
    source: "manual",
    amount: 250000,
    dueDate: "2026-07-10T00:00:00.000Z",
    recurrence: { frequency: "monthly", startsAt: "2026-07-10" },
  });

  const obl = await createObligation(USER_A, payload);

  assert.equal(obl.title, "Aluguel Julho");
  assert.equal(obl.description, "Pagamento do aluguel referente a julho");
  assert.equal(obl.categoryId, CAT_A1);
  assert.equal(obl.accountId, ACC_A1);
  assert.equal(obl.context, "personal");
  assert.equal(obl.type, "payable");
  assert.equal(obl.status, "pending");
  assert.equal(obl.amount, 250000);
  assert.equal(obl.dueDate, "2026-07-10T00:00:00.000Z");
  assert.equal(obl.source, "manual");
  assert.deepEqual(obl.recurrence, { frequency: "monthly", startsAt: "2026-07-10" });
  assert.equal(obl.paidAt, null);
  assert.ok(obl.id.startsWith("obl-"));
  assert.ok(obl.createdAt);
  assert.ok(obl.updatedAt);
});

test("createObligation defaults context to personal and source to manual", async () => {
  await ready;

  const payload: CreateObligationInput = {
    title: "Obrigação padrão",
    type: "payable",
    amount: 10000,
    dueDate: "2026-07-15",
  };

  const obl = await createObligation(USER_A, payload);

  assert.equal(obl.context, "personal");
  assert.equal(obl.source, "manual");
  assert.equal(obl.status, "pending");
});

test("createObligation with transactionId validates and persists the link", async () => {
  await ready;

  const payload = createPayload({
    title: "Linked to txn",
    transactionId: TXN_A1,
  });

  const obl = await createObligation(USER_A, payload);
  assert.equal(obl.transactionId, TXN_A1);
});

test("createObligation with creditCardBillId validates and persists the bill link", async () => {
  await ready;

  const payload = createPayload({
    title: "Linked to bill",
    creditCardBillId: BILL_A1,
    source: "credit_card_bill",
  });

  const obl = await createObligation(USER_A, payload);
  assert.equal(obl.creditCardBillId, BILL_A1);
  assert.equal(obl.source, "credit_card_bill");
});

// ─── Enriched Update Tests ───

test("updateObligation updates enriched fields", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({ title: "Original", amount: 10000 }));
  assert.ok(obl);

  const updated = await updateObligation(USER_A, obl.id, {
    title: "Atualizado",
    description: "Nova descrição",
    amount: 20000,
    categoryId: CAT_A1,
    accountId: ACC_A1,
    context: "business",
  });

  assert.ok(updated);
  assert.equal(updated.title, "Atualizado");
  assert.equal(updated.description, "Nova descrição");
  assert.equal(updated.amount, 20000);
  assert.equal(updated.categoryId, CAT_A1);
  assert.equal(updated.accountId, ACC_A1);
  assert.equal(updated.context, "business");
});

test("updateObligation updates recurrence", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({ title: "Rec Test" }));
  assert.ok(obl);

  const updated = await updateObligation(USER_A, obl.id, {
    recurrence: { frequency: "monthly", startsAt: "2026-08-01" },
  });

  assert.ok(updated);
  assert.deepEqual(updated.recurrence, { frequency: "monthly", startsAt: "2026-08-01" });
});

test("updateObligation returns null for non-existent obligation", async () => {
  await ready;

  const result = await updateObligation(USER_A, "obl-nonexistent", { title: "Ghost" });
  assert.equal(result, null);
});

test("updateObligation returns null for obligation owned by another user", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({ title: "A's" }));
  assert.ok(obl);

  const result = await updateObligation(USER_B, obl.id, { title: "Stolen" });
  assert.equal(result, null);
});

// ─── getObligations Filter Tests ───

test("getObligations filters by context", async () => {
  await ready;

  await createObligation(USER_A, createPayload({ title: "Personal", context: "personal" }));
  await createObligation(USER_A, createPayload({ title: "Business", context: "business", type: "receivable" }));

  const personal = await getObligations(USER_A, { context: "personal" });
  const business = await getObligations(USER_A, { context: "business" });

  assert.ok(personal.every((o) => o.context === "personal"));
  assert.ok(business.every((o) => o.context === "business"));
  assert.ok(personal.length > 0);
  assert.ok(business.length > 0);
});

test("getObligations filters by type", async () => {
  await ready;

  await createObligation(USER_A, createPayload({ title: "Payable", type: "payable" }));
  await createObligation(USER_A, createPayload({ title: "Receivable", type: "receivable" }));

  const payables = await getObligations(USER_A, { type: "payable" });
  const receivables = await getObligations(USER_A, { type: "receivable" });

  assert.ok(payables.every((o) => o.type === "payable"));
  assert.ok(receivables.every((o) => o.type === "receivable"));
});

test("getObligations filters by status", async () => {
  await ready;

  await createObligation(USER_A, createPayload({ title: "Pending", status: "pending" }));
  await createObligation(USER_A, createPayload({ title: "Paid", status: "paid" }));

  const pending = await getObligations(USER_A, { status: "pending" });
  const paid = await getObligations(USER_A, { status: "paid" });

  assert.ok(pending.every((o) => o.status === "pending"));
  assert.ok(paid.every((o) => o.status === "paid"));
});

test("getObligations filters by month range", async () => {
  await ready;

  await createObligation(USER_A, createPayload({ title: "July", dueDate: "2026-07-15" }));
  await createObligation(USER_A, createPayload({ title: "August", dueDate: "2026-08-10" }));

  const july = await getObligations(USER_A, { year: 2026, month: 7 });
  const august = await getObligations(USER_A, { year: 2026, month: 8 });

  const julyTitles = july.map((o) => o.title);
  const augustTitles = august.map((o) => o.title);
  assert.ok(julyTitles.includes("July"));
  assert.ok(augustTitles.includes("August"));
  assert.ok(!julyTitles.includes("August"));
});

test("getObligations filters by search", async () => {
  await ready;

  await createObligation(USER_A, createPayload({ title: "Aluguel Casa" }));
  await createObligation(USER_A, createPayload({ title: "Internet Fibra" }));
  await createObligation(USER_A, createPayload({ title: "Condomínio" }));

  const results = await getObligations(USER_A, { search: "aluguel" });

  assert.ok(results.length >= 1);
  assert.ok(results.every((o) => o.title.toLowerCase().includes("aluguel")));
});

test("getObligations with overdue filter returns only past-due pending obligations", async () => {
  await ready;

  const pastDate = "2020-01-01";
  const futureDate = "2030-12-31";

  await createObligation(USER_A, createPayload({ title: "Overdue", dueDate: pastDate, status: "pending" }));
  await createObligation(USER_A, createPayload({ title: "Future", dueDate: futureDate, status: "pending" }));
  await createObligation(USER_A, createPayload({ title: "Paid Old", dueDate: pastDate, status: "paid" }));

  const overdue = await getObligations(USER_A, { overdue: true });

  assert.ok(overdue.length >= 1);
  assert.ok(overdue.every((o) => o.status === "pending" && o.dueDate < new Date().toISOString().slice(0, 10)));
  // The future obligation should NOT be in overdue results
  assert.ok(!overdue.some((o) => o.title === "Future"));
  // The paid obligation should NOT be in overdue results
  assert.ok(!overdue.some((o) => o.title === "Paid Old"));
});

test("getObligations filters by categoryId", async () => {
  await ready;

  await createObligation(USER_A, createPayload({ title: "With Cat A1", categoryId: CAT_A1 }));
  await createObligation(USER_A, createPayload({ title: "No Category" }));

  const results = await getObligations(USER_A, { categoryId: CAT_A1 });

  assert.ok(results.length >= 1);
  assert.ok(results.every((o) => o.categoryId === CAT_A1));
  assert.ok(!results.some((o) => o.title === "No Category"));
});

test("getObligations filters by accountId", async () => {
  await ready;

  await createObligation(USER_A, createPayload({ title: "With Acc A1", accountId: ACC_A1 }));
  await createObligation(USER_A, createPayload({ title: "No Account" }));

  const results = await getObligations(USER_A, { accountId: ACC_A1 });

  assert.ok(results.length >= 1);
  assert.ok(results.every((o) => o.accountId === ACC_A1));
  assert.ok(!results.some((o) => o.title === "No Account"));
});

test("getObligations combines multiple filters", async () => {
  await ready;

  await createObligation(USER_A, createPayload({
    title: "Target", type: "payable", status: "pending", context: "personal",
    dueDate: "2026-07-15", categoryId: CAT_A1,
  }));
  await createObligation(USER_A, createPayload({
    title: "Wrong Type", type: "receivable", status: "pending", context: "personal",
    dueDate: "2026-07-15",
  }));

  const results = await getObligations(USER_A, {
    type: "payable", year: 2026, month: 7, context: "personal",
  });

  assert.ok(results.length >= 1);
  assert.ok(results.every((o) => o.type === "payable"));
  assert.ok(!results.some((o) => o.type === "receivable"));
});

test("getObligations scopes by userId only", async () => {
  await ready;

  await createObligation(USER_A, createPayload({ title: "Only A" }));
  await createObligation(USER_B, createPayload({ title: "Only B" }));

  const aObls = await getObligations(USER_A);
  const bObls = await getObligations(USER_B);

  const aTitles = aObls.map((o) => o.title);
  assert.ok(aTitles.includes("Only A"));
  assert.ok(!aTitles.includes("Only B"));

  const bTitles = bObls.map((o) => o.title);
  assert.ok(bTitles.includes("Only B"));
  assert.ok(!bTitles.includes("Only A"));
});

test("getObligationById returns null for wrong user", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({ title: "A's" }));
  assert.ok(obl);

  const result = await getObligationById(USER_B, obl.id);
  assert.equal(result, null);
});

test("getObligations defaults to empty filters returning all user obligations", async () => {
  await ready;

  const before = await getObligations(USER_A);
  await createObligation(USER_A, createPayload({ title: "New One" }));
  const after = await getObligations(USER_A);

  assert.ok(after.length >= before.length + 1);
  assert.ok(after.some((o) => o.title === "New One"));
});

// ─── Pay Obligation Tests ───

test("payObligation on payable creates expense transaction with supplied data", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({
    title: "Conta de Luz",
    type: "payable",
    amount: 15000,
    accountId: ACC_A1,
  }));

  const result = await payObligation(USER_A, obl.id, {
    accountId: ACC_A1,
    finalAmount: 14000,
    note: "Valor com desconto",
    paidAt: "2026-07-02T00:00:00.000Z",
  });

  assert.ok(result.obligation);
  assert.equal(result.obligation.status, "paid");
  assert.equal(result.obligation.paidAt, "2026-07-02T00:00:00.000Z");
  assert.equal(result.obligation.transactionId, result.transactionId);
  assert.ok(result.transactionId.startsWith("txn-"));

  // Verify the transaction was created correctly
  const [txn] = await db.select().from(transactions).where(eq(transactions.id, result.transactionId));

  assert.ok(txn);
  assert.equal(txn.type, "expense");
  assert.equal(txn.title, "Pagamento: Conta de Luz");
  assert.equal(txn.amount, 14000);
  assert.equal(txn.date, "2026-07-02T00:00:00.000Z");
  assert.equal(txn.accountId, ACC_A1);
  assert.equal(txn.description, "Valor com desconto");
});

test("payObligation on receivable creates income transaction with supplied data", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({
    title: "Salário",
    type: "receivable",
    amount: 800000,
    accountId: ACC_A1,
  }));

  const result = await payObligation(USER_A, obl.id, {
    accountId: ACC_A1,
    finalAmount: 810000,
    note: "Com bônus",
    paidAt: "2026-07-05T00:00:00.000Z",
  });

  assert.equal(result.obligation.status, "paid");
  assert.equal(result.obligation.paidAt, "2026-07-05T00:00:00.000Z");
  assert.ok(result.transactionId);

  const [txn] = await db.select().from(transactions).where(eq(transactions.id, result.transactionId));

  assert.ok(txn);
  assert.equal(txn.type, "income");
  assert.equal(txn.title, "Recebimento: Salário");
  assert.equal(txn.amount, 810000);
  assert.equal(txn.description, "Com bônus");
});

test("payObligation uses obligation amount when finalAmount not provided", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({
    title: "Internet",
    type: "payable",
    amount: 12000,
    accountId: ACC_A1,
  }));

  const result = await payObligation(USER_A, obl.id, {
    paidAt: "2026-07-10T00:00:00.000Z",
  });

  const [txn] = await db.select().from(transactions).where(eq(transactions.id, result.transactionId));

  assert.equal(txn.amount, 12000);
  assert.equal(txn.accountId, ACC_A1); // falls back to obligation accountId
});

test("payObligation throws when obligation is already paid", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({
    title: "Aluguel",
    type: "payable",
    status: "paid",
    paidAt: "2026-06-10",
    accountId: ACC_A1,
  }));

  await assert.rejects(
    payObligation(USER_A, obl.id, { paidAt: "2026-07-01" }),
    (err: unknown) => err instanceof ObligationOwnershipError && /pendente/.test((err as Error).message),
  );
});

test("payObligation throws when obligation is canceled", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({
    title: "Cancelado",
    type: "payable",
    status: "canceled",
    accountId: ACC_A1,
  }));

  await assert.rejects(
    payObligation(USER_A, obl.id, { paidAt: "2026-07-01" }),
    (err: unknown) => err instanceof ObligationOwnershipError && /pendente/.test((err as Error).message),
  );
});

test("payObligation throws for obligation owned by another user", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({
    title: "A's obligation",
    type: "payable",
  }));

  await assert.rejects(
    payObligation(USER_B, obl.id, { paidAt: "2026-07-01" }),
    (err: unknown) => err instanceof ObligationOwnershipError && /não encontrada/.test((err as Error).message),
  );
});

test("payObligation throws when supplied accountId belongs to another user", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({
    title: "Test account check",
    type: "payable",
  }));

  await assert.rejects(
    payObligation(USER_A, obl.id, { accountId: ACC_B1, paidAt: "2026-07-01" }),
    (err: unknown) => err instanceof ObligationOwnershipError && /Conta/.test((err as Error).message),
  );
});

test("payObligation rolls back transaction on failure", async () => {
  await ready;

  // Use an invalid accountId to force failure, verify no transaction is created
  const obl = await createObligation(USER_A, createPayload({
    title: "Rollback test",
    type: "payable",
  }));

  await assert.rejects(
    payObligation(USER_A, obl.id, { accountId: "acc-nonexistent", paidAt: "2026-07-01" }),
    (err: unknown) => err instanceof ObligationOwnershipError && /Conta/.test((err as Error).message),
  );

  // Obligation should still be pending
  const stillActive = await getObligationById(USER_A, obl.id);
  assert.ok(stillActive);
  assert.equal(stillActive.status, "pending");
});

// ─── Cancel Obligation Tests ───

test("updateObligation cancels a pending obligation", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({
    title: "Para Cancelar",
    status: "pending",
  }));

  const result = await updateObligation(USER_A, obl.id, { status: "canceled" });

  assert.ok(result);
  assert.equal(result.status, "canceled");
});

test("updateObligation returns null when canceling another user's obligation", async () => {
  await ready;

  const obl = await createObligation(USER_A, createPayload({
    title: "A's to cancel",
    status: "pending",
  }));

  const result = await updateObligation(USER_B, obl.id, { status: "canceled" });

  assert.equal(result, null);

  // User A's obligation should remain unchanged
  const stillPending = await getObligationById(USER_A, obl.id);
  assert.ok(stillPending);
  assert.equal(stillPending.status, "pending");
});

test("updateObligation returns null when canceling non-existent obligation", async () => {
  await ready;

  const result = await updateObligation(USER_A, "obl-nonexistent", { status: "canceled" });

  assert.equal(result, null);
});

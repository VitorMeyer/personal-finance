import test from "node:test";
import assert from "node:assert/strict";
import { createAccountSchema } from "./account.ts";
import { registerSchema } from "./auth.ts";
import { categoryBudgetSchema, savingsGoalSchema } from "./budget.ts";
import { createCategorySchema } from "./category.ts";
import { createCreditCardBillSchema } from "./credit-card-bill.ts";
import { confirmRequestSchema, parseRequestSchema } from "./import.ts";
import { TEXT_LIMITS } from "./limits.ts";
import { createObligationSchema } from "./obligation.ts";
import { createTagSchema } from "./tag.ts";
import { createTransactionSchema } from "./transaction.ts";

const repeat = (length: number) => "x".repeat(length);

test("core schemas reject over-limit strings", () => {
  assert.equal(registerSchema.safeParse({ email: "a@b.com", password: "senha-segura", name: repeat(121) }).success, false);
  assert.equal(createAccountSchema.safeParse({ name: repeat(121), type: "checking", context: "personal" }).success, false);
  assert.equal(createCategorySchema.safeParse({ name: repeat(121), kind: "expense" }).success, false);
  assert.equal(createTagSchema.safeParse({ name: repeat(121) }).success, false);
  assert.equal(createObligationSchema.safeParse({ transactionId: repeat(101), type: "payable", amount: 100, dueDate: "2026-01-01" }).success, false);
  assert.equal(categoryBudgetSchema.safeParse({ context: "personal", year: 2026, month: 1, categoryId: repeat(101), plannedAmount: 100 }).success, false);
  assert.equal(createCreditCardBillSchema.safeParse({ accountId: repeat(101), referenceYear: 2026, referenceMonth: 1, openingDate: "2026-01-01", closingDate: "2026-01-20", dueDate: "2026-01-28", expectedPaymentDate: "2026-01-28" }).success, false);
});

test("transaction title accepts 300 chars and rejects 301 chars", () => {
  const baseTransaction = {
    amount: 100,
    type: "expense" as const,
    date: "2026-01-01",
    category: "Alimentação",
  };

  assert.equal(createTransactionSchema.safeParse({ ...baseTransaction, title: repeat(300) }).success, true);
  assert.equal(createTransactionSchema.safeParse({ ...baseTransaction, title: repeat(301) }).success, false);
});

test("manual description accepts 2000 chars and rejects 2001 chars", () => {
  const baseTransaction = {
    title: "Compra",
    amount: 100,
    type: "expense" as const,
    date: "2026-01-01",
    category: "Alimentação",
  };

  assert.equal(createTransactionSchema.safeParse({ ...baseTransaction, description: repeat(2_000) }).success, true);
  assert.equal(createTransactionSchema.safeParse({ ...baseTransaction, description: repeat(2_001) }).success, false);
});

test("imported PDF notes accept 10000 chars and reject 10001 chars", () => {
  const baseRow = {
    date: "2026-01-01",
    description: "Compra",
    amount: 100,
    type: "expense" as const,
    source: "nubank-pdf" as const,
    context: "personal" as const,
  };

  assert.equal(confirmRequestSchema.safeParse({ rows: [{ ...baseRow, notes: repeat(10_000) }], source: "nubank-pdf", fileName: "extrato.pdf" }).success, true);
  assert.equal(confirmRequestSchema.safeParse({ rows: [{ ...baseRow, notes: repeat(10_001) }], source: "nubank-pdf", fileName: "extrato.pdf" }).success, false);
});

test("import schema rejects unsafe file fields and oversized CSV text", () => {
  assert.equal(parseRequestSchema.safeParse({ content: "a", context: "personal", fileName: `${repeat(256)}.csv` }).success, false);
  assert.equal(parseRequestSchema.safeParse({ content: "a", context: "personal", fileType: repeat(101) }).success, false);
  assert.equal(parseRequestSchema.safeParse({ content: "a", context: "personal", password: repeat(129), source: "nubank-pdf", fileName: "extrato.pdf", fileType: "application/pdf" }).success, false);
  assert.equal(parseRequestSchema.safeParse({ content: repeat(5 * 1024 * 1024 + 1), context: "personal" }).success, false);
  assert.equal(parseRequestSchema.safeParse({ content: "a", context: "personal", fileName: "malware.exe", fileType: "application/octet-stream" }).success, false);
  assert.equal(parseRequestSchema.safeParse({ content: "a", context: "personal", source: "nubank-pdf", fileType: "application/pdf" }).success, false);
});

test("confirm import rejects unbounded duplicate reason text", () => {
  const row = {
    date: "2026-01-01",
    description: "Compra",
    amount: 100,
    type: "expense" as const,
    source: "nubank-pdf" as const,
    context: "personal" as const,
    duplicateReason: repeat(10_001),
  };

  assert.equal(confirmRequestSchema.safeParse({ rows: [row], source: "nubank-pdf", fileName: "extrato.pdf" }).success, false);
});

test("required text fields trim before validation", () => {
  const account = createAccountSchema.safeParse({ name: "  Conta  ", type: "checking", context: "personal" });

  assert.equal(account.success, true);
  if (account.success) assert.equal(account.data.name, "Conta");
  assert.equal(createAccountSchema.safeParse({ name: "   ", type: "checking", context: "personal" }).success, false);
});

test("savings goal name uses explicit max validation", () => {
  assert.equal(savingsGoalSchema.safeParse({ context: "personal", name: repeat(TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH), targetAmount: 100 }).success, true);
  assert.equal(savingsGoalSchema.safeParse({ context: "personal", name: repeat(TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH + 1), targetAmount: 100 }).success, false);
});

test("category budget accepts monthly recurrence for income only", () => {
  const baseBudget = {
    context: "personal" as const,
    year: 2026,
    month: 6,
    categoryId: "salary",
    plannedAmount: 500_000,
  };
  const recurrence = { frequency: "monthly" as const, interval: 1, startsAt: "2026-06-01" };

  assert.equal(categoryBudgetSchema.safeParse({ ...baseBudget, categoryKind: "income", recurrence }).success, true);
  assert.equal(categoryBudgetSchema.safeParse({ ...baseBudget, categoryKind: "expense", recurrence }).success, false);
  assert.equal(categoryBudgetSchema.safeParse({ ...baseBudget, recurrence }).success, false);
  assert.equal(categoryBudgetSchema.safeParse({ ...baseBudget, categoryKind: "income", recurrence: null }).success, true);
});

test("category budget recurrence rejects unsupported recurrence payloads", () => {
  const baseBudget = {
    context: "personal" as const,
    year: 2026,
    month: 6,
    categoryId: "salary",
    categoryKind: "income" as const,
    plannedAmount: 500_000,
  };

  assert.equal(categoryBudgetSchema.safeParse({ ...baseBudget, recurrence: { frequency: "weekly", interval: 1, startsAt: "2026-06-01" } }).success, false);
  assert.equal(categoryBudgetSchema.safeParse({ ...baseBudget, recurrence: { frequency: "monthly", interval: 0, startsAt: "2026-06-01" } }).success, false);
  assert.equal(categoryBudgetSchema.safeParse({ ...baseBudget, recurrence: { frequency: "monthly", interval: 1, startsAt: "" } }).success, false);
});

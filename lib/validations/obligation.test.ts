import test from "node:test";
import assert from "node:assert/strict";

import {
  createObligationSchema,
  obligationFiltersSchema,
  payObligationSchema,
  updateObligationSchema,
} from "./obligation.ts";

const baseObligation = {
  title: "Aluguel",
  type: "payable" as const,
  amount: 150_000,
  dueDate: "2026-07-10",
};

test("createObligationSchema validates payable with enriched fields", () => {
  const result = createObligationSchema.safeParse({
    ...baseObligation,
    description: "Apartamento",
    categoryId: "cat-housing",
    accountId: "acc-checking",
    context: "personal",
    source: "manual",
  });

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.title, "Aluguel");
    assert.equal(result.data.context, "personal");
    assert.equal(result.data.source, "manual");
  }
});

test("createObligationSchema validates receivable income with monthly recurrence", () => {
  const result = createObligationSchema.safeParse({
    title: "Salário",
    type: "receivable",
    amount: 800_000,
    dueDate: "2026-07-05",
    categoryId: "cat-salary",
    context: "personal",
    source: "recurring",
    recurrence: {
      frequency: "monthly",
      interval: 1,
      startsAt: "2026-07-05",
    },
  });

  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.recurrence?.frequency, "monthly");
});

test("createObligationSchema rejects invalid enriched fields", () => {
  assert.equal(createObligationSchema.safeParse({ ...baseObligation, title: "   " }).success, false);
  assert.equal(createObligationSchema.safeParse({ ...baseObligation, categoryId: "" }).success, false);
  assert.equal(createObligationSchema.safeParse({ ...baseObligation, context: "shared" }).success, false);
  assert.equal(createObligationSchema.safeParse({ ...baseObligation, source: "import" }).success, false);
  assert.equal(createObligationSchema.safeParse({ ...baseObligation, amount: 10.5 }).success, false);
});

test("updateObligationSchema accepts partial enriched fields", () => {
  const result = updateObligationSchema.safeParse({
    title: "Internet",
    accountId: "acc-business",
    paidAt: "2026-07-08",
  });

  assert.equal(result.success, true);
});

test("obligationFiltersSchema supports derived overdue and expanded filters", () => {
  const result = obligationFiltersSchema.safeParse({
    type: "payable",
    status: "pending",
    overdue: "true",
    year: "2026",
    month: "7",
    context: "business",
    source: "manual",
    categoryId: "cat-tax",
    accountId: "acc-business",
    search: "DARF",
  });

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.overdue, true);
    assert.equal(result.data.month, 7);
  }
});

test("payObligationSchema validates payment payload", () => {
  assert.equal(payObligationSchema.safeParse({ accountId: "acc-checking", amount: 150_000, paidAt: "2026-07-10" }).success, true);
  assert.equal(payObligationSchema.safeParse({ amount: 0, paidAt: "2026-07-10" }).success, false);
  assert.equal(payObligationSchema.safeParse({ paidAt: "invalid-date" }).success, false);
});

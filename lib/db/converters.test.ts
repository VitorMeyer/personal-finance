import assert from "node:assert/strict";
import test from "node:test";

import { toObligation } from "./converters.ts";

test("toObligation exposes expanded obligation fields", () => {
  const row = {
    id: "obl-1",
    userId: "user-1",
    transactionId: null,
    creditCardBillId: "bill-1",
    title: "Fatura Nubank",
    description: null,
    categoryId: "cat-1",
    accountId: "acc-1",
    context: "personal",
    type: "payable",
    status: "pending",
    amount: 12000,
    dueDate: "2026-07-10",
    paidAt: null,
    recurrenceJson: JSON.stringify({ frequency: "monthly", startsAt: "2026-07-10" }),
    source: "credit_card_bill",
    createdAt: "2026-07-01T00:00:00.000Z",
    updatedAt: "2026-07-01T00:00:00.000Z",
  };

  const obligation = toObligation(row);

  assert.deepEqual(obligation, {
    id: "obl-1",
    userId: "user-1",
    transactionId: null,
    creditCardBillId: "bill-1",
    title: "Fatura Nubank",
    description: undefined,
    categoryId: "cat-1",
    accountId: "acc-1",
    context: "personal",
    type: "payable",
    status: "pending",
    amount: 12000,
    dueDate: "2026-07-10",
    paidAt: null,
    recurrence: { frequency: "monthly", startsAt: "2026-07-10" },
    source: "credit_card_bill",
    createdAt: "2026-07-01T00:00:00.000Z",
    updatedAt: "2026-07-01T00:00:00.000Z",
  });
});

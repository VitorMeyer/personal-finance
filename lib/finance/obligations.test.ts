import assert from "node:assert/strict";
import test from "node:test";

import {
  cancelObligation,
  createObligationForTransaction,
  deriveObligationState,
  getObligationTypeForTransaction,
  getUrgency,
  markObligationPaid,
  sortByUrgency,
} from "./obligations.ts";

test("getObligationTypeForTransaction maps expenses to payable", () => {
  // Arrange
  const transaction = { type: "expense" as const };

  // Act
  const result = getObligationTypeForTransaction(transaction);

  // Assert
  assert.equal(result, "payable");
});

test("getObligationTypeForTransaction maps income to receivable", () => {
  // Arrange
  const transaction = { type: "income" as const };

  // Act
  const result = getObligationTypeForTransaction(transaction);

  // Assert
  assert.equal(result, "receivable");
});

test("createObligationForTransaction creates payable for pending boleto", () => {
  // Arrange
  const transaction = {
    id: "txn-1",
    type: "expense" as const,
    amount: 12000,
    date: "2026-06-20",
    status: "pending" as const,
    dueDate: "2026-07-05",
  };

  // Act
  const result = createObligationForTransaction(transaction);

  // Assert
  assert.deepEqual(result, {
    transactionId: "txn-1",
    type: "payable",
    status: "pending",
    amount: 12000,
    dueDate: "2026-07-05",
    paidAt: undefined,
  });
});

test("createObligationForTransaction creates receivable for pending income", () => {
  // Arrange
  const transaction = {
    id: "txn-2",
    type: "income" as const,
    amount: 30000,
    date: "2026-06-10",
    status: "pending" as const,
    dueDate: "2026-07-10",
  };

  // Act
  const result = createObligationForTransaction(transaction);

  // Assert
  assert.equal(result?.type, "receivable");
  assert.equal(result?.dueDate, "2026-07-10");
});

test("createObligationForTransaction skips credit card purchases", () => {
  // Arrange
  const transaction = {
    id: "txn-card",
    type: "expense" as const,
    amount: 10000,
    date: "2026-06-23",
    creditCardBillId: "bill-1",
  };

  // Act
  const result = createObligationForTransaction(transaction);

  // Assert
  assert.equal(result, null);
});

test("markObligationPaid returns a pure payment patch", () => {
  // Act
  const result = markObligationPaid("obl-1", "2026-07-08");

  // Assert
  assert.deepEqual(result, {
    id: "obl-1",
    status: "paid",
    paidAt: "2026-07-08",
  });
});

test("cancelObligation returns a pure cancellation patch", () => {
  // Act
  const result = cancelObligation("obl-1");

  // Assert
  assert.deepEqual(result, {
    id: "obl-1",
    status: "canceled",
    paidAt: null,
  });
});

test("deriveObligationState derives overdue without persisting status", () => {
  // Arrange
  const obligation = {
    status: "pending" as const,
    dueDate: "2026-07-05",
  };

  // Act
  const result = deriveObligationState(obligation, "2026-07-08");

  // Assert
  assert.deepEqual(result, {
    isOverdue: true,
    daysPastDue: 3,
    displayStatus: "overdue",
  });
});

test("deriveObligationState does not derive overdue for paid obligations", () => {
  // Arrange
  const obligation = {
    status: "paid" as const,
    dueDate: "2026-07-05",
  };

  // Act
  const result = deriveObligationState(obligation, "2026-07-08");

  // Assert
  assert.deepEqual(result, {
    isOverdue: false,
    daysPastDue: 0,
    displayStatus: "paid",
  });
});

// --- Urgency classification ---

const TODAY = "2026-07-05";

test("getUrgency returns paid for paid obligations regardless of date", () => {
  // Arrange
  const obligation = { status: "paid" as const, dueDate: "2026-01-01" };

  // Act
  const result = getUrgency(obligation, TODAY);

  // Assert
  assert.equal(result, "paid");
});

test("getUrgency returns canceled for canceled obligations regardless of date", () => {
  // Arrange
  const obligation = { status: "canceled" as const, dueDate: "2026-01-01" };

  // Act
  const result = getUrgency(obligation, TODAY);

  // Assert
  assert.equal(result, "canceled");
});

test("getUrgency returns overdue for pending obligations past due", () => {
  // Arrange
  const obligation = { status: "pending" as const, dueDate: "2026-07-04" };

  // Act
  const result = getUrgency(obligation, TODAY);

  // Assert
  assert.equal(result, "overdue");
});

test("getUrgency returns critical for pending obligation due today", () => {
  // Arrange
  const obligation = { status: "pending" as const, dueDate: "2026-07-05" };

  // Act
  const result = getUrgency(obligation, TODAY);

  // Assert
  assert.equal(result, "critical");
});

test("getUrgency returns critical for pending obligation due tomorrow", () => {
  // Arrange
  const obligation = { status: "pending" as const, dueDate: "2026-07-06" };

  // Act
  const result = getUrgency(obligation, TODAY);

  // Assert
  assert.equal(result, "critical");
});

test("getUrgency returns warning for pending obligation due in 2 days", () => {
  // Arrange — lower boundary of warning
  const obligation = { status: "pending" as const, dueDate: "2026-07-07" };

  // Act
  const result = getUrgency(obligation, TODAY);

  // Assert
  assert.equal(result, "warning");
});

test("getUrgency returns warning for pending obligation due in 5 days", () => {
  // Arrange — upper boundary of warning
  const obligation = { status: "pending" as const, dueDate: "2026-07-10" };

  // Act
  const result = getUrgency(obligation, TODAY);

  // Assert
  assert.equal(result, "warning");
});

test("getUrgency returns safe for pending obligation due in 6 days", () => {
  // Arrange — lower boundary of safe
  const obligation = { status: "pending" as const, dueDate: "2026-07-11" };

  // Act
  const result = getUrgency(obligation, TODAY);

  // Assert
  assert.equal(result, "safe");
});

test("getUrgency returns safe for pending obligation due far in the future", () => {
  // Arrange
  const obligation = { status: "pending" as const, dueDate: "2026-12-31" };

  // Act
  const result = getUrgency(obligation, TODAY);

  // Assert
  assert.equal(result, "safe");
});

// --- Sorting ---

test("sortByUrgency returns a new array without mutating input", () => {
  // Arrange
  const obligations = [
    { status: "pending" as const, dueDate: "2026-07-10" },
    { status: "pending" as const, dueDate: "2026-07-04" },
  ];

  // Act
  const sorted = sortByUrgency(obligations, TODAY);

  // Assert — input unchanged
  assert.equal(obligations[0].dueDate, "2026-07-10");
  assert.equal(obligations[1].dueDate, "2026-07-04");
  // Output is a different array
  assert.notEqual(sorted, obligations);
});

test("sortByUrgency orders overdue before everything", () => {
  // Arrange
  const obligations = [
    { status: "pending" as const, dueDate: "2026-07-10" }, // warning
    { status: "pending" as const, dueDate: "2026-07-04" }, // overdue
    { status: "pending" as const, dueDate: "2026-07-05" }, // critical (today)
  ];

  // Act
  const sorted = sortByUrgency(obligations, TODAY);

  // Assert
  assert.equal(sorted[0].dueDate, "2026-07-04"); // overdue first
});

test("sortByUrgency orders today before tomorrow within critical", () => {
  // Arrange
  const obligations = [
    { status: "pending" as const, dueDate: "2026-07-06" }, // tomorrow
    { status: "pending" as const, dueDate: "2026-07-05" }, // today
  ];

  // Act
  const sorted = sortByUrgency(obligations, TODAY);

  // Assert
  assert.equal(sorted[0].dueDate, "2026-07-05"); // today before tomorrow
  assert.equal(sorted[1].dueDate, "2026-07-06");
});

test("sortByUrgency orders warning before safe", () => {
  // Arrange
  const obligations = [
    { status: "pending" as const, dueDate: "2026-07-20" }, // safe
    { status: "pending" as const, dueDate: "2026-07-09" }, // warning
  ];

  // Act
  const sorted = sortByUrgency(obligations, TODAY);

  // Assert
  assert.equal(sorted[0].dueDate, "2026-07-09"); // warning before safe
  assert.equal(sorted[1].dueDate, "2026-07-20");
});

test("sortByUrgency places paid and canceled after all pending", () => {
  // Arrange
  const obligations = [
    { status: "canceled" as const, dueDate: "2026-07-01" },
    { status: "paid" as const, dueDate: "2026-07-01" },
    { status: "pending" as const, dueDate: "2026-07-20" }, // safe
    { status: "pending" as const, dueDate: "2026-07-03" }, // overdue
  ];

  // Act
  const sorted = sortByUrgency(obligations, TODAY);

  // Assert — urgents first, then paid, then canceled
  assert.equal(sorted[0].dueDate, "2026-07-03"); // overdue
  assert.equal(sorted[1].dueDate, "2026-07-20"); // safe
  assert.equal(sorted[2].status, "paid");
  assert.equal(sorted[3].status, "canceled");
});

test("sortByUrgency orders dentro-warning by dueDate ascending", () => {
  // Arrange — two obligations both in warning bucket
  const obligations = [
    { status: "pending" as const, dueDate: "2026-07-10" }, // 5 days out
    { status: "pending" as const, dueDate: "2026-07-07" }, // 2 days out
  ];

  // Act
  const sorted = sortByUrgency(obligations, TODAY);

  // Assert — earlier due date first
  assert.equal(sorted[0].dueDate, "2026-07-07");
  assert.equal(sorted[1].dueDate, "2026-07-10");
});

test("sortByUrgency is deterministic for same-bucket same-date obligations", () => {
  // Arrange
  const a = { status: "pending" as const, dueDate: "2026-07-10" };
  const b = { status: "pending" as const, dueDate: "2026-07-10" };

  // Act — run twice to ensure stable order
  const first = sortByUrgency([a, b], TODAY);
  const second = sortByUrgency([a, b], TODAY);

  // Assert — same result both runs
  assert.equal(first[0].dueDate, second[0].dueDate);
  assert.equal(first[1].dueDate, second[1].dueDate);
});

test("sortByUrgency full ordering respects all buckets", () => {
  // Arrange — one from each bucket, scrambled
  const obligations = [
    { status: "pending" as const, dueDate: "2026-07-12" }, // safe
    { status: "canceled" as const, dueDate: "2026-07-10" }, // canceled
    { status: "pending" as const, dueDate: "2026-07-06" }, // critical (tomorrow)
    { status: "paid" as const, dueDate: "2026-07-10" }, // paid
    { status: "pending" as const, dueDate: "2026-07-05" }, // critical (today)
    { status: "pending" as const, dueDate: "2026-07-04" }, // overdue
    { status: "pending" as const, dueDate: "2026-07-09" }, // warning
  ];

  // Act
  const sorted = sortByUrgency(obligations, TODAY);

  // Assert — expected order: overdue → today → tomorrow → warning → safe → paid → canceled
  const urgencies = sorted.map((o) =>
    getUrgency(o, TODAY),
  );

  assert.deepEqual(urgencies, [
    "overdue",
    "critical", // today
    "critical", // tomorrow
    "warning",
    "safe",
    "paid",
    "canceled",
  ]);
});

test("sortByUrgency empty array returns empty array", () => {
  // Arrange
  const obligations: { status: string; dueDate: string }[] = [];

  // Act
  const sorted = sortByUrgency(obligations, TODAY);

  // Assert
  assert.deepEqual(sorted, []);
});

test("sortByUrgency single obligation returns single-element array", () => {
  // Arrange
  const obligations = [{ status: "pending" as const, dueDate: "2026-07-05" }];

  // Act
  const sorted = sortByUrgency(obligations, TODAY);

  // Assert
  assert.equal(sorted.length, 1);
  assert.equal(sorted[0].dueDate, "2026-07-05");
});

import assert from "node:assert/strict";
import test from "node:test";

import {
  cancelObligation,
  createObligationForTransaction,
  deriveObligationState,
  getObligationTypeForTransaction,
  markObligationPaid,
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

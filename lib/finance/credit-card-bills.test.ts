import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateBillPeriod,
  getBillReference,
  getOrCreateCreditCardBill,
  payCreditCardBill,
  recalculateCreditCardBillTotal,
} from "./credit-card-bills.ts";

const account = {
  id: "acc-card",
  creditCardOpeningDay: 21,
  creditCardDueDay: 28,
  creditCardPaymentDay: 28,
};

test("calculateBillPeriod returns opening, closing, due and expected payment dates", () => {
  // Act
  const result = calculateBillPeriod(account, 2026, 6);

  // Assert
  assert.deepEqual(result, {
    openingDate: "2026-06-21",
    closingDate: "2026-07-20",
    dueDate: "2026-07-28",
    expectedPaymentDate: "2026-07-28",
  });
});

test("getBillReference keeps purchase after opening day in same reference month", () => {
  // Act
  const result = getBillReference("2026-06-23", account);

  // Assert
  assert.deepEqual(result, { year: 2026, month: 6 });
});

test("getBillReference maps purchase before opening day to previous reference month", () => {
  // Act
  const result = getBillReference("2026-07-05", account);

  // Assert
  assert.deepEqual(result, { year: 2026, month: 6 });
});

test("getOrCreateCreditCardBill returns existing bill when present", () => {
  // Arrange
  const existingBill = {
    id: "bill-1",
    userId: "user-1",
    accountId: "acc-card",
    referenceYear: 2026,
    referenceMonth: 6,
    openingDate: "2026-06-21",
    closingDate: "2026-07-20",
    dueDate: "2026-07-28",
    expectedPaymentDate: "2026-07-28",
    paidAt: null,
    status: "open" as const,
    totalAmount: 0,
    paymentTransactionId: null,
    createdAt: "2026-06-21T00:00:00.000Z",
    updatedAt: "2026-06-21T00:00:00.000Z",
  };

  // Act
  const result = getOrCreateCreditCardBill(account, 2026, 6, existingBill);

  // Assert
  assert.equal(result, existingBill);
});

test("getOrCreateCreditCardBill creates draft when no bill exists", () => {
  // Act
  const result = getOrCreateCreditCardBill(account, 2026, 6);

  // Assert
  assert.deepEqual(result, {
    accountId: "acc-card",
    referenceYear: 2026,
    referenceMonth: 6,
    status: "open",
    totalAmount: 0,
    openingDate: "2026-06-21",
    closingDate: "2026-07-20",
    dueDate: "2026-07-28",
    expectedPaymentDate: "2026-07-28",
  });
});

test("recalculateCreditCardBillTotal sums only transactions linked to bill", () => {
  // Arrange
  const transactions = [
    { amount: 10000, creditCardBillId: "bill-1" },
    { amount: 20000, creditCardBillId: "bill-1" },
    { amount: 5000, creditCardBillId: "bill-2" },
  ];

  // Act
  const result = recalculateCreditCardBillTotal("bill-1", transactions);

  // Assert
  assert.deepEqual(result, {
    id: "bill-1",
    totalAmount: 30000,
  });
});

test("payCreditCardBill returns paid patch with optional payment transaction", () => {
  // Act
  const result = payCreditCardBill("bill-1", "2026-07-28", "txn-payment");

  // Assert
  assert.deepEqual(result, {
    id: "bill-1",
    status: "paid",
    paidAt: "2026-07-28",
    paymentTransactionId: "txn-payment",
  });
});

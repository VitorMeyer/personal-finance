import assert from "node:assert/strict";
import test from "node:test";

import { getBillReference, recalculateCreditCardBillTotal } from "./credit-card-bills.ts";
import {
  buildInstallmentPlanRecord,
  buildInstallmentTransactionRecord,
  getInstallmentAmount,
  getInstallmentPurchaseDate,
} from "./credit-card-pipeline.ts";

const account = {
  id: "acc-card",
  creditCardOpeningDay: 21,
  creditCardDueDay: 28,
  creditCardPaymentDay: 28,
};

const planInput = {
  userId: "user-1",
  accountId: "acc-card",
  categoryId: "cat-equipment",
  description: "Notebook",
  amount: 300001,
  date: "2026-06-20",
  installmentCount: 3,
  context: "personal" as const,
};

const plan = {
  id: "iplan-1",
  userId: "user-1",
  accountId: "acc-card",
  categoryId: "cat-equipment",
  context: "personal" as const,
  description: "Notebook",
  purchaseDate: "2026-06-20",
  totalAmount: 300001,
  installmentAmount: 100000,
  installmentCount: 3,
  firstInstallmentNumber: 1,
  importSource: null,
  importGroupKey: null,
  status: "active" as const,
  createdAt: "2026-06-20T00:00:00.000Z",
  updatedAt: "2026-06-20T00:00:00.000Z",
};

test("getBillReference maps purchase on closing day to current reference bill", () => {
  // Act
  const result = getBillReference("2026-07-20", account);

  // Assert
  assert.deepEqual(result, { year: 2026, month: 6 });
});

test("getInstallmentAmount truncates cents evenly from total purchase", () => {
  // Act
  const result = getInstallmentAmount(300001, 3);

  // Assert
  assert.equal(result, 100000);
});

test("buildInstallmentPlanRecord persists plan fields correctly", () => {
  // Act
  const result = buildInstallmentPlanRecord("iplan-1", "2026-06-20T00:00:00.000Z", "user-1", planInput);

  // Assert
  assert.deepEqual(result, plan);
});

test("buildInstallmentPlanRecord supports partial imported plans", () => {
  // Act
  const result = buildInstallmentPlanRecord("iplan-2", "2026-08-01T00:00:00.000Z", "user-1", {
    ...planInput,
    date: "2026-06-20",
    firstInstallmentNumber: 3,
    importSource: "nubank",
    importGroupKey: "nubank:acc-card:Notebook:3",
    status: "partial",
  });

  // Assert
  assert.equal(result.firstInstallmentNumber, 3);
  assert.equal(result.importSource, "nubank");
  assert.equal(result.importGroupKey, "nubank:acc-card:Notebook:3");
  assert.equal(result.status, "partial");
});

test("getInstallmentPurchaseDate advances from first installment date", () => {
  // Act
  const dates = [1, 2, 3].map((installmentNumber) =>
    getInstallmentPurchaseDate("2026-06-20", 1, installmentNumber),
  );

  // Assert
  assert.deepEqual(dates, ["2026-06-20", "2026-07-20", "2026-08-20"]);
});

test("buildInstallmentTransactionRecord creates projected installment transaction", () => {
  // Arrange
  const bill = { id: "bill-july", expectedPaymentDate: "2026-07-28" };

  // Act
  const result = buildInstallmentTransactionRecord("txn-installment-1", plan, bill, "Equipamentos", 1);

  // Assert
  assert.equal(result.creditCardBillId, "bill-july");
  assert.equal(result.installmentPlanId, "iplan-1");
  assert.equal(result.installmentNumber, 1);
  assert.equal(result.installmentCount, 3);
  assert.equal(result.projectionStatus, "projected");
  assert.equal(result.date, "2026-07-28");
  assert.equal(result.amount, 100000);
  assert.equal(result.installmentJson, JSON.stringify({ current: 1, total: 3, groupId: "iplan-1" }));
});

test("installment purchase dates produce correct bill references for each month", () => {
  // Arrange
  const installmentNumbers = [1, 2, 3];

  // Act
  const references = installmentNumbers.map((installmentNumber) =>
    getBillReference(getInstallmentPurchaseDate("2026-06-20", 1, installmentNumber), account),
  );

  // Assert
  assert.deepEqual(references, [
    { year: 2026, month: 5 },
    { year: 2026, month: 6 },
    { year: 2026, month: 7 },
  ]);
});

test("recalculateCreditCardBillTotal updates totals for generated installment transactions", () => {
  // Arrange
  const transactions = [
    buildInstallmentTransactionRecord("txn-1", plan, { id: "bill-july", expectedPaymentDate: "2026-07-28" }, "Equipamentos", 1),
    buildInstallmentTransactionRecord("txn-2", plan, { id: "bill-july", expectedPaymentDate: "2026-07-28" }, "Equipamentos", 2),
    buildInstallmentTransactionRecord("txn-3", plan, { id: "bill-aug", expectedPaymentDate: "2026-08-28" }, "Equipamentos", 3),
  ];

  // Act
  const result = recalculateCreditCardBillTotal("bill-july", transactions);

  // Assert
  assert.deepEqual(result, { id: "bill-july", totalAmount: 200000 });
});

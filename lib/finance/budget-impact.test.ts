import assert from "node:assert/strict";
import test from "node:test";

import { getBudgetImpactItems, getBudgetImpactMonthForTransaction } from "./budget-impact.ts";

const julyBill = {
  id: "bill-july",
  userId: "user-1",
  accountId: "card-1",
  referenceYear: 2026,
  referenceMonth: 6,
  openingDate: "2026-06-21",
  closingDate: "2026-07-20",
  dueDate: "2026-07-28",
  expectedPaymentDate: "2026-07-28",
  paidAt: null,
  status: "pending" as const,
  totalAmount: 30000,
  paymentTransactionId: null,
  createdAt: "2026-06-21T00:00:00.000Z",
  updatedAt: "2026-06-21T00:00:00.000Z",
};

test("getBudgetImpactMonthForTransaction maps credit card purchase to bill payment month", () => {
  // Arrange
  const transaction = {
    id: "txn-card",
    title: "Compra cartão",
    category: "Mercado",
    amount: 10000,
    type: "expense" as const,
    date: "2026-06-23",
    creditCardBillId: "bill-july",
  };

  // Act
  const result = getBudgetImpactMonthForTransaction(transaction, { type: "credit_card" }, julyBill);

  // Assert
  assert.deepEqual(result, { year: 2026, month: 7, key: "2026-07" });
});

test("getBudgetImpactMonthForTransaction maps PIX to paid date or transaction date month", () => {
  // Arrange
  const transaction = {
    id: "txn-pix",
    title: "PIX",
    category: "Mercado",
    amount: 8000,
    type: "expense" as const,
    date: "2026-06-10",
  };

  // Act
  const result = getBudgetImpactMonthForTransaction(transaction, { type: "checking" });

  // Assert
  assert.deepEqual(result, { year: 2026, month: 6, key: "2026-06" });
});

test("getBudgetImpactMonthForTransaction maps pending boleto to dueDate month", () => {
  // Arrange
  const transaction = {
    id: "txn-boleto",
    title: "Boleto",
    category: "Serviços",
    amount: 12000,
    type: "expense" as const,
    date: "2026-06-20",
    status: "pending" as const,
    dueDate: "2026-07-05",
  };

  // Act
  const result = getBudgetImpactMonthForTransaction(transaction, { type: "checking" });

  // Assert
  assert.deepEqual(result, { year: 2026, month: 7, key: "2026-07" });
});

test("getBudgetImpactItems maps credit card purchases to bill payment month", () => {
  // Arrange
  const transactions = [
    {
      id: "txn-card-1",
      title: "Compra cartão",
      category: "Mercado",
      amount: 10000,
      type: "expense" as const,
      date: "2026-06-23",
      creditCardBillId: "bill-july",
    },
    {
      id: "txn-card-2",
      title: "Compra cartão 2",
      category: "Restaurante",
      amount: 20000,
      type: "expense" as const,
      date: "2026-06-28",
      creditCardBillId: "bill-july",
    },
  ];

  // Act
  const result = getBudgetImpactItems({ transactions, creditCardBills: [julyBill] }, 2026, 7);

  // Assert
  assert.equal(result.length, 2);
  assert.deepEqual(
    result.map((item) => [item.id, item.source, item.amount, item.impactDate]),
    [
      ["txn-card-1", "transaction", 10000, "2026-07-28"],
      ["txn-card-2", "transaction", 20000, "2026-07-28"],
    ],
  );
});

test("getBudgetImpactItems includes projected installments in bill month", () => {
  // Arrange
  const transactions = [
    {
      id: "txn-installment-2",
      title: "Notebook 2/3",
      category: "Equipamentos",
      categoryId: "cat-equipment",
      amount: 100000,
      type: "expense" as const,
      date: "2026-07-23",
      purchaseDate: "2026-06-23",
      creditCardBillId: "bill-july",
      installmentPlanId: "plan-1",
      installmentNumber: 2,
      installmentCount: 3,
      projectionStatus: "projected" as const,
    },
  ];

  // Act
  const result = getBudgetImpactItems({ transactions, creditCardBills: [julyBill] }, 2026, 7);

  // Assert
  assert.equal(result.length, 1);
  assert.equal(result[0]?.id, "txn-installment-2");
  assert.equal(result[0]?.impactDate, "2026-07-28");
  assert.equal(result[0]?.categoryId, "cat-equipment");
  assert.equal(result[0]?.projectionStatus, "projected");
});

test("getBudgetImpactItems excludes canceled projected installments", () => {
  // Arrange
  const transactions = [
    {
      id: "txn-installment-canceled",
      title: "Notebook 2/3",
      category: "Equipamentos",
      amount: 100000,
      type: "expense" as const,
      date: "2026-07-23",
      creditCardBillId: "bill-july",
      installmentPlanId: "plan-1",
      installmentNumber: 2,
      installmentCount: 3,
      projectionStatus: "canceled" as const,
    },
  ];

  // Act
  const result = getBudgetImpactItems({ transactions, creditCardBills: [julyBill] }, 2026, 7);

  // Assert
  assert.equal(result.length, 0);
});

test("getBudgetImpactItems keeps orphan credit card bill as aggregate", () => {
  // Act
  const result = getBudgetImpactItems({ creditCardBills: [julyBill] }, 2026, 7);

  // Assert
  assert.equal(result.length, 1);
  assert.equal(result[0]?.source, "credit_card_bill");
  assert.equal(result[0]?.amount, 30000);
});

test("getBudgetImpactItems includes immediate transaction in transaction month", () => {
  // Arrange
  const transactions = [
    {
      id: "txn-pix",
      title: "PIX",
      category: "Mercado",
      amount: 8000,
      type: "expense" as const,
      date: "2026-06-10",
    },
  ];

  // Act
  const result = getBudgetImpactItems({ transactions }, 2026, 6);

  // Assert
  assert.equal(result.length, 1);
  assert.equal(result[0]?.id, "txn-pix");
  assert.equal(result[0]?.impactDate, "2026-06-10");
});

test("getBudgetImpactItems includes pending boleto in due month", () => {
  // Arrange
  const obligations = [
    {
      id: "obl-boleto",
      userId: "user-1",
      transactionId: "txn-boleto",
      creditCardBillId: null,
      type: "payable" as const,
      status: "pending" as const,
      amount: 12000,
      dueDate: "2026-07-05",
      paidAt: null,
      createdAt: "2026-06-20T00:00:00.000Z",
      updatedAt: "2026-06-20T00:00:00.000Z",
    },
  ];

  // Act
  const result = getBudgetImpactItems({ obligations }, 2026, 7);

  // Assert
  assert.equal(result.length, 1);
  assert.equal(result[0]?.source, "obligation");
  assert.equal(result[0]?.impactDate, "2026-07-05");
});

test("getBudgetImpactItems ignores canceled entries", () => {
  // Arrange
  const obligations = [
    {
      id: "obl-canceled",
      userId: "user-1",
      transactionId: "txn-canceled",
      creditCardBillId: null,
      type: "payable" as const,
      status: "canceled" as const,
      amount: 12000,
      dueDate: "2026-07-05",
      paidAt: null,
      createdAt: "2026-06-20T00:00:00.000Z",
      updatedAt: "2026-06-20T00:00:00.000Z",
    },
  ];

  // Act
  const result = getBudgetImpactItems({ obligations }, 2026, 7);

  // Assert
  assert.equal(result.length, 0);
});

import assert from "node:assert/strict";
import test from "node:test";

import { getProjectedCashflow, getRealizedCashflow } from "./cashflow.ts";

const paidBill = {
  id: "bill-july",
  userId: "user-1",
  accountId: "card-1",
  referenceYear: 2026,
  referenceMonth: 6,
  openingDate: "2026-06-21",
  closingDate: "2026-07-20",
  dueDate: "2026-07-28",
  expectedPaymentDate: "2026-07-28",
  paidAt: "2026-07-28",
  status: "paid" as const,
  totalAmount: 30000,
  paymentTransactionId: "txn-bill-payment",
  createdAt: "2026-06-21T00:00:00.000Z",
  updatedAt: "2026-07-28T00:00:00.000Z",
};

test("getRealizedCashflow uses paidAt for paid obligations", () => {
  // Arrange
  const obligations = [
    {
      id: "obl-1",
      userId: "user-1",
      transactionId: "txn-1",
      creditCardBillId: null,
      type: "payable" as const,
      status: "paid" as const,
      amount: 12000,
      dueDate: "2026-07-05",
      paidAt: "2026-07-08",
      createdAt: "2026-06-20T00:00:00.000Z",
      updatedAt: "2026-07-08T00:00:00.000Z",
    },
  ];

  // Act
  const result = getRealizedCashflow({ obligations }, 2026, 7);

  // Assert
  assert.equal(result.outflow, 12000);
  assert.equal(result.net, -12000);
  assert.equal(result.items[0]?.date, "2026-07-08");
});

test("getProjectedCashflow uses dueDate for pending obligations", () => {
  // Arrange
  const obligations = [
    {
      id: "obl-2",
      userId: "user-1",
      transactionId: "txn-2",
      creditCardBillId: null,
      type: "receivable" as const,
      status: "pending" as const,
      amount: 50000,
      dueDate: "2026-08-10",
      paidAt: null,
      createdAt: "2026-07-01T00:00:00.000Z",
      updatedAt: "2026-07-01T00:00:00.000Z",
    },
  ];

  // Act
  const result = getProjectedCashflow({ obligations }, 2026, 8);

  // Assert
  assert.equal(result.inflow, 50000);
  assert.equal(result.net, 50000);
  assert.equal(result.items[0]?.realized, false);
});

test("getRealizedCashflow includes paid credit card bill and excludes individual card purchases", () => {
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
  const result = getRealizedCashflow({ creditCardBills: [paidBill], transactions }, 2026, 7);

  // Assert
  assert.equal(result.outflow, 30000);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0]?.source, "credit_card_bill");
});

test("getRealizedCashflow includes immediate PIX transaction in paid month", () => {
  // Arrange
  const transactions = [
    {
      id: "txn-pix",
      title: "PIX mercado",
      category: "Mercado",
      amount: 8000,
      type: "expense" as const,
      date: "2026-06-10",
    },
  ];

  // Act
  const result = getRealizedCashflow({ transactions }, 2026, 6);

  // Assert
  assert.equal(result.outflow, 8000);
  assert.equal(result.items[0]?.source, "transaction");
});

test("getProjectedCashflow includes open credit card bill by expected payment date", () => {
  // Arrange
  const bill = {
    ...paidBill,
    id: "bill-open",
    status: "open" as const,
    paidAt: null,
    paymentTransactionId: null,
  };

  // Act
  const result = getProjectedCashflow({ creditCardBills: [bill] }, 2026, 7);

  // Assert
  assert.equal(result.outflow, 30000);
  assert.equal(result.items[0]?.date, "2026-07-28");
  assert.equal(result.items[0]?.realized, false);
});

test("getProjectedCashflow includes projected installments in bill expected payment month", () => {
  // Arrange
  const bill = {
    ...paidBill,
    id: "bill-open",
    status: "open" as const,
    paidAt: null,
    paymentTransactionId: null,
    totalAmount: 100000,
  };
  const transactions = [
    {
      id: "txn-installment-2",
      title: "Notebook 2/3",
      category: "Equipamentos",
      amount: 100000,
      type: "expense" as const,
      date: "2026-07-23",
      purchaseDate: "2026-06-23",
      creditCardBillId: "bill-open",
      installmentPlanId: "plan-1",
      installmentNumber: 2,
      installmentCount: 3,
      projectionStatus: "projected" as const,
    },
  ];

  // Act
  const result = getProjectedCashflow({ creditCardBills: [bill], transactions }, 2026, 7);

  // Assert
  assert.equal(result.outflow, 100000);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0]?.id, "txn-installment-2");
  assert.equal(result.items[0]?.source, "transaction");
  assert.equal(result.items[0]?.date, "2026-07-28");
  assert.equal(result.items[0]?.realized, false);
  assert.equal(result.items[0]?.projectionStatus, "projected");
});

test("getProjectedCashflow does not show total installment purchase in purchase month", () => {
  // Arrange
  const bill = {
    ...paidBill,
    id: "bill-july-open",
    status: "open" as const,
    paidAt: null,
    paymentTransactionId: null,
    totalAmount: 100000,
  };
  const transactions = [
    {
      id: "txn-installment-2",
      title: "Notebook 2/3",
      category: "Equipamentos",
      amount: 100000,
      type: "expense" as const,
      date: "2026-07-23",
      purchaseDate: "2026-06-23",
      creditCardBillId: "bill-july-open",
      installmentPlanId: "plan-1",
      installmentNumber: 2,
      installmentCount: 3,
      projectionStatus: "projected" as const,
    },
  ];

  // Act
  const result = getProjectedCashflow({ creditCardBills: [bill], transactions }, 2026, 6);

  // Assert
  assert.equal(result.outflow, 0);
  assert.equal(result.items.length, 0);
});

test("getProjectedCashflow keeps confirmed card bill aggregate separate from projected installments", () => {
  // Arrange
  const billWithConfirmedPurchase = {
    ...paidBill,
    id: "bill-confirmed",
    status: "open" as const,
    paidAt: null,
    paymentTransactionId: null,
    totalAmount: 50000,
  };
  const billWithProjectedInstallment = {
    ...paidBill,
    id: "bill-projected",
    status: "open" as const,
    paidAt: null,
    paymentTransactionId: null,
    totalAmount: 100000,
  };
  const transactions = [
    {
      id: "txn-confirmed-card",
      title: "Mercado",
      category: "Mercado",
      amount: 50000,
      type: "expense" as const,
      date: "2026-07-05",
      creditCardBillId: "bill-confirmed",
      projectionStatus: "confirmed" as const,
    },
    {
      id: "txn-projected-card",
      title: "Notebook 2/3",
      category: "Equipamentos",
      amount: 100000,
      type: "expense" as const,
      date: "2026-07-23",
      creditCardBillId: "bill-projected",
      installmentPlanId: "plan-1",
      installmentNumber: 2,
      installmentCount: 3,
      projectionStatus: "projected" as const,
    },
  ];

  // Act
  const result = getProjectedCashflow(
    { creditCardBills: [billWithConfirmedPurchase, billWithProjectedInstallment], transactions },
    2026,
    7,
  );

  // Assert
  assert.deepEqual(
    result.items.map((item) => [item.id, item.source, item.amount, item.projectionStatus]),
    [
      ["bill-confirmed", "credit_card_bill", 50000, undefined],
      ["txn-projected-card", "transaction", 100000, "projected"],
    ],
  );
});

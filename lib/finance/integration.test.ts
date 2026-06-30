import assert from "node:assert/strict";
import test from "node:test";

import { getBudgetImpactMonthForTransaction } from "./budget-impact.ts";
import { getBudgetImpactItems } from "./budget-impact.ts";
import { getBillReference, calculateBillPeriod } from "./credit-card-bills.ts";
import { recalculateCreditCardBillTotal } from "./credit-card-bills.ts";
import { getRealizedCashflow } from "./cashflow.ts";
import {
  buildImportGroupKey,
  buildInstallmentPlanRecord,
  buildInstallmentTransactionRecord,
  buildReconciledInstallmentTransactionPatch,
  getInstallmentPurchaseDate,
  getPlanStatusAfterInstallmentReconciliation,
} from "./credit-card-pipeline.ts";
import { getMonthKey } from "./dates.ts";
import { createObligationForTransaction, deriveObligationState } from "./obligations.ts";

const creditCardAccount = {
  id: "card-1",
  creditCardOpeningDay: 21,
  creditCardDueDay: 28,
  creditCardPaymentDay: 28,
};

test("CA01: credit card purchase 23/06 with bill payment 28/07", () => {
  // Arrange
  const purchaseDate = "2026-06-23";
  const purchaseTransaction = {
    id: "txn-card",
    title: "Compra cartão",
    category: "Mercado",
    amount: 10000,
    type: "expense" as const,
    date: purchaseDate,
    creditCardBillId: "bill-july",
  };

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
    paidAt: "2026-07-28",
    status: "paid" as const,
    totalAmount: 10000,
    paymentTransactionId: "txn-bill-payment",
    createdAt: "2026-06-21T00:00:00.000Z",
    updatedAt: "2026-07-28T00:00:00.000Z",
  };

  // Act — Consumption: should be June (transaction.date)
  const consumptionMonth = getMonthKey(purchaseDate);

  // Act — Budget impact: should be July (bill payment month)
  const budgetMonth = getBudgetImpactMonthForTransaction(
    purchaseTransaction,
    { type: "credit_card" },
    julyBill,
  );

  // Act — Bill reference: purchase 23/06 falls in the bill that opens 21/06
  const billRef = getBillReference(purchaseDate, creditCardAccount);

  // Act — Cashflow realized: bill paid in July, purchase not included
  const cashflow = getRealizedCashflow(
    {
      creditCardBills: [julyBill],
      transactions: [purchaseTransaction],
    },
    2026,
    7,
  );

  // Assert
  assert.equal(consumptionMonth, "2026-06");
  assert.deepEqual(budgetMonth, { year: 2026, month: 7, key: "2026-07" });
  assert.deepEqual(billRef, { year: 2026, month: 6 });
  assert.equal(cashflow.outflow, 10000);
  assert.equal(cashflow.items.length, 1);
  assert.equal(cashflow.items[0]?.source, "credit_card_bill");
});

test("CA02: PIX 10/06 — consumption = budget = cashflow = June", () => {
  // Arrange
  const transaction = {
    id: "txn-pix",
    title: "PIX mercado",
    category: "Mercado",
    amount: 8000,
    type: "expense" as const,
    date: "2026-06-10",
  };

  // Act
  const consumptionMonth = getMonthKey(transaction.date);
  const budgetMonth = getBudgetImpactMonthForTransaction(
    transaction,
    { type: "checking" },
  );
  const cashflow = getRealizedCashflow({ transactions: [transaction] }, 2026, 6);

  // Assert
  assert.equal(consumptionMonth, "2026-06");
  assert.deepEqual(budgetMonth, { year: 2026, month: 6, key: "2026-06" });
  assert.equal(cashflow.outflow, 8000);
  assert.equal(cashflow.items[0]?.source, "transaction");
});

test("CA03: boleto created 20/06 due 05/07 — consumption June, budget July, cashflow only when paid", () => {
  // Arrange
  const booleanTransaction = {
    id: "txn-boleto",
    type: "expense" as const,
    amount: 12000,
    date: "2026-06-20",
    status: "pending" as const,
    dueDate: "2026-07-05",
  };

  // Act — Consumption month
  const consumptionMonth = getMonthKey(booleanTransaction.date);

  // Act — Obligation should be created
  const obligation = createObligationForTransaction(booleanTransaction);

  // Act — Cashflow should be empty (not paid yet)
  const cashflow = getRealizedCashflow(
    {
      obligations: obligation
        ? [
            {
              id: "obl-boleto",
              userId: "user-1",
              transactionId: booleanTransaction.id,
              creditCardBillId: null,
              type: obligation.type,
              status: "pending",
              amount: obligation.amount,
              dueDate: obligation.dueDate,
              paidAt: null,
              createdAt: "2026-06-20T00:00:00.000Z",
              updatedAt: "2026-06-20T00:00:00.000Z",
            },
          ]
        : [],
    },
    2026,
    7,
  );

  // Assert
  assert.equal(consumptionMonth, "2026-06");
  assert.notEqual(obligation, null);
  assert.equal(obligation?.dueDate, "2026-07-05");
  assert.equal(obligation?.status, "pending");
  assert.equal(cashflow.outflow, 0);
  assert.equal(cashflow.items.length, 0);
});

test("CA04: paid bill creates cashflow and does not duplicate card purchases", () => {
  // Arrange
  const cardTransaction1 = {
    id: "txn-card-a",
    title: "Compra A",
    category: "Mercado",
    amount: 5000,
    type: "expense" as const,
    date: "2026-06-23",
    creditCardBillId: "bill-june",
  };
  const cardTransaction2 = {
    id: "txn-card-b",
    title: "Compra B",
    category: "Restaurante",
    amount: 15000,
    type: "expense" as const,
    date: "2026-06-28",
    creditCardBillId: "bill-june",
  };

  const paidBill = {
    id: "bill-june",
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
    totalAmount: 20000,
    paymentTransactionId: "txn-bill-pay",
    createdAt: "2026-06-21T00:00:00.000Z",
    updatedAt: "2026-07-28T00:00:00.000Z",
  };

  // Act
  const cashflow = getRealizedCashflow(
    {
      creditCardBills: [paidBill],
      transactions: [cardTransaction1, cardTransaction2],
    },
    2026,
    7,
  );

  // Assert — only the bill payment, not individual card transactions
  assert.equal(cashflow.outflow, 20000);
  assert.equal(cashflow.items.length, 1);
  assert.equal(cashflow.items[0]?.source, "credit_card_bill");
  assert.equal(cashflow.items[0]?.amount, 20000);
});

test("CA05: overdue derived from pending + dueDate < today, not persisted", () => {
  // Arrange
  const overdueObligation = {
    status: "pending" as const,
    dueDate: "2026-07-05",
  };

  // Act
  const state = deriveObligationState(overdueObligation, "2026-07-08");

  // Assert
  assert.equal(state.isOverdue, true);
  assert.equal(state.daysPastDue, 3);
  assert.equal(state.displayStatus, "overdue");

  // Overdue is derived, not persisted
  assert.equal(overdueObligation.status, "pending");
});

const installmentPlanInput = {
  userId: "user-1",
  accountId: "card-1",
  categoryId: "cat-equipment",
  description: "Amazonmktplc Novasdnco",
  amount: 300000,
  date: "2026-06-23",
  installmentCount: 3,
  context: "personal" as const,
};

const installmentBills = [
  {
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
    status: "open" as const,
    totalAmount: 100000,
    paymentTransactionId: null,
    createdAt: "2026-06-21T00:00:00.000Z",
    updatedAt: "2026-06-21T00:00:00.000Z",
  },
  {
    id: "bill-august",
    userId: "user-1",
    accountId: "card-1",
    referenceYear: 2026,
    referenceMonth: 7,
    openingDate: "2026-07-21",
    closingDate: "2026-08-20",
    dueDate: "2026-08-28",
    expectedPaymentDate: "2026-08-28",
    paidAt: null,
    status: "open" as const,
    totalAmount: 100000,
    paymentTransactionId: null,
    createdAt: "2026-07-21T00:00:00.000Z",
    updatedAt: "2026-07-21T00:00:00.000Z",
  },
  {
    id: "bill-september",
    userId: "user-1",
    accountId: "card-1",
    referenceYear: 2026,
    referenceMonth: 8,
    openingDate: "2026-08-21",
    closingDate: "2026-09-20",
    dueDate: "2026-09-28",
    expectedPaymentDate: "2026-09-28",
    paidAt: null,
    status: "open" as const,
    totalAmount: 100000,
    paymentTransactionId: null,
    createdAt: "2026-08-21T00:00:00.000Z",
    updatedAt: "2026-08-21T00:00:00.000Z",
  },
];

const toDomainTransaction = <
  T extends {
    creditCardBillId?: string | null;
    importBatchId?: string | null;
    importSource?: string | null;
    sourceTransactionId?: string | null;
  },
>(transaction: T) => ({
  ...transaction,
  creditCardBillId: transaction.creditCardBillId ?? undefined,
  importBatchId: transaction.importBatchId ?? undefined,
  importSource: transaction.importSource ?? undefined,
  sourceTransactionId: transaction.sourceTransactionId ?? undefined,
});

test("CA06: import installment 1/3 creates plan plus three projected transactions across future bills", () => {
  // Arrange
  const plan = buildInstallmentPlanRecord("iplan-amazon", "2026-06-28T00:00:00.000Z", "user-1", installmentPlanInput);

  // Act
  const transactions = installmentBills.map((bill, index) =>
    buildInstallmentTransactionRecord(`txn-amazon-${index + 1}`, plan, bill, "Equipamentos", index + 1),
  );
  const references = transactions.map((transaction) =>
    getBillReference(getInstallmentPurchaseDate(plan.purchaseDate, plan.firstInstallmentNumber, transaction.installmentNumber), creditCardAccount),
  );

  // Assert
  assert.equal(plan.installmentAmount, 100000);
  assert.equal(transactions.length, 3);
  assert.deepEqual(transactions.map((transaction) => transaction.installmentNumber), [1, 2, 3]);
  assert.deepEqual(transactions.map((transaction) => transaction.creditCardBillId), ["bill-july", "bill-august", "bill-september"]);
  assert.deepEqual(references, [
    { year: 2026, month: 6 },
    { year: 2026, month: 7 },
    { year: 2026, month: 8 },
  ]);
});

test("CA07: import installment 2/3 reconciles existing projected transaction without duplication", () => {
  // Arrange
  const plan = buildInstallmentPlanRecord("iplan-amazon", "2026-06-28T00:00:00.000Z", "user-1", installmentPlanInput);
  const projected = buildInstallmentTransactionRecord("txn-amazon-2", plan, installmentBills[1], "Equipamentos", 2);
  const importInput = {
    ...installmentPlanInput,
    amount: 100000,
    date: "2026-07-23",
    installmentNumber: 2,
    importSource: "nubank",
    importGroupId: "amazon-novasdnco",
    importBatchId: "batch-1",
    creditCardBillId: "bill-august",
  };

  // Act
  const patch = buildReconciledInstallmentTransactionPatch(plan, importInput, "Equipamentos");
  const reconciled = { ...projected, ...patch };
  const transactionIds = new Set([projected.id, reconciled.id]);

  // Assert
  assert.equal(reconciled.id, "txn-amazon-2");
  assert.equal(reconciled.projectionStatus, "reconciled");
  assert.equal(reconciled.importBatchId, "batch-1");
  assert.equal(reconciled.creditCardBillId, "bill-august");
  assert.equal(transactionIds.size, 1);
});

test("CA08: import installment 3/3 reconciles final transaction and completes plan", () => {
  // Arrange
  const plan = buildInstallmentPlanRecord("iplan-amazon", "2026-06-28T00:00:00.000Z", "user-1", installmentPlanInput);
  const importInput = {
    ...installmentPlanInput,
    amount: 100000,
    date: "2026-08-23",
    installmentNumber: 3,
    importSource: "nubank",
    importGroupId: "amazon-novasdnco",
    creditCardBillId: "bill-september",
  };

  // Act
  const patch = buildReconciledInstallmentTransactionPatch(plan, importInput, "Equipamentos");
  const status = getPlanStatusAfterInstallmentReconciliation(plan, importInput.installmentNumber);

  // Assert
  assert.equal(patch.projectionStatus, "reconciled");
  assert.equal(patch.installmentNumber, 3);
  assert.equal(status, "completed");
});

test("CA09: import without existing plan for 2/3 creates partial plan from second installment onward", () => {
  // Arrange
  const importInput = {
    ...installmentPlanInput,
    amount: 100000,
    date: "2026-07-23",
    installmentNumber: 2,
    importSource: "nubank",
    importGroupId: "amazon-novasdnco",
  };

  // Act
  const importGroupKey = buildImportGroupKey(importInput);
  const partialPlan = buildInstallmentPlanRecord("iplan-partial", "2026-07-23T00:00:00.000Z", "user-1", {
    ...importInput,
    amount: importInput.amount * importInput.installmentCount,
    firstInstallmentNumber: importInput.installmentNumber,
    importGroupKey,
    status: "partial",
  });
  const generatedInstallmentNumbers = Array.from(
    { length: partialPlan.installmentCount - partialPlan.firstInstallmentNumber + 1 },
    (_, index) => partialPlan.firstInstallmentNumber + index,
  );

  // Assert
  assert.equal(partialPlan.status, "partial");
  assert.equal(partialPlan.importGroupKey, "nubank:card-1:amazon-novasdnco:3");
  assert.deepEqual(generatedInstallmentNumbers, [2, 3]);
});

test("CA10: reconciled installment bill totals and budget impact use installments, not full purchase", () => {
  // Arrange
  const plan = buildInstallmentPlanRecord("iplan-amazon", "2026-06-28T00:00:00.000Z", "user-1", installmentPlanInput);
  const transactions = installmentBills.map((bill, index) =>
    buildInstallmentTransactionRecord(`txn-amazon-${index + 1}`, plan, bill, "Equipamentos", index + 1),
  );
  const reconciledFirstInstallment = {
    ...transactions[0],
    ...buildReconciledInstallmentTransactionPatch(
      plan,
      {
        ...installmentPlanInput,
        amount: 100000,
        date: "2026-06-28",
        installmentNumber: 1,
        importSource: "nubank",
        importGroupId: "amazon-novasdnco",
        creditCardBillId: "bill-july",
      },
      "Equipamentos",
    ),
  };
  const domainTransactions = [reconciledFirstInstallment, ...transactions.slice(1)].map(toDomainTransaction);

  // Act
  const billTotal = recalculateCreditCardBillTotal("bill-july", domainTransactions);
  const julyBudgetImpact = getBudgetImpactItems(
    { transactions: domainTransactions, creditCardBills: installmentBills },
    2026,
    7,
  );

  // Assert
  assert.deepEqual(billTotal, { id: "bill-july", totalAmount: 100000 });
  assert.equal(julyBudgetImpact.length, 1);
  assert.equal(julyBudgetImpact[0]?.id, "txn-amazon-1");
  assert.equal(julyBudgetImpact[0]?.amount, 100000);
});

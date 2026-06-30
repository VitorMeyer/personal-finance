import assert from "node:assert/strict";
import test from "node:test";

import { buildMonthlyCashflowSeries, buildPlannedVsActualSeries } from "./dashboard-charts.ts";
import type { BudgetPlanResult } from "@/lib/budgets/types";
import type { Account, CreditCardBill, Transaction } from "@/types/finance";

const emptyBudgetPlan = (overrides: Partial<BudgetPlanResult> = {}): BudgetPlanResult => ({
  header: null,
  categoryBudgets: [],
  incomeSources: [],
  categories: [],
  savingsContributions: [],
  savingsGoals: [],
  ...overrides,
});

const transaction = (overrides: Partial<Transaction>): Transaction => ({
  id: overrides.id ?? "txn-1",
  title: overrides.title ?? "Transação",
  category: overrides.category ?? "Geral",
  amount: overrides.amount ?? 0,
  type: overrides.type ?? "expense",
  date: overrides.date ?? "2026-06-10",
  context: overrides.context ?? "personal",
  ...overrides,
});

const account = (overrides: Partial<Account>): Account => ({
  id: overrides.id ?? "acc-1",
  name: overrides.name ?? "Conta",
  type: overrides.type ?? "checking",
  context: overrides.context ?? "personal",
  balance: overrides.balance ?? 0,
  currency: overrides.currency ?? "BRL",
  isActive: overrides.isActive ?? true,
  ...overrides,
});

const bill = (overrides: Partial<CreditCardBill>): CreditCardBill => ({
  id: overrides.id ?? "bill-1",
  userId: overrides.userId ?? "user-1",
  accountId: overrides.accountId ?? "acc-1",
  referenceYear: overrides.referenceYear ?? 2026,
  referenceMonth: overrides.referenceMonth ?? 6,
  openingDate: overrides.openingDate ?? "2026-06-01",
  closingDate: overrides.closingDate ?? "2026-06-25",
  dueDate: overrides.dueDate ?? "2026-07-05",
  expectedPaymentDate: overrides.expectedPaymentDate ?? "2026-07-05",
  paidAt: overrides.paidAt ?? null,
  totalAmount: overrides.totalAmount ?? 0,
  status: overrides.status ?? "open",
  paymentTransactionId: overrides.paymentTransactionId ?? null,
  createdAt: overrides.createdAt ?? "2026-06-01T00:00:00.000Z",
  updatedAt: overrides.updatedAt ?? "2026-06-01T00:00:00.000Z",
});

test("buildPlannedVsActualSeries places direct income and expenses in their transaction month", () => {
  const result = buildPlannedVsActualSeries({
    transactions: [
      transaction({ id: "income-1", type: "income", amount: 500_00, date: "2026-06-03" }),
      transaction({ id: "expense-1", type: "expense", amount: 120_00, date: "2026-06-12" }),
    ],
    creditCardBills: [],
    budgetPlan: emptyBudgetPlan(),
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 5, 1)),
    pastMonths: 0,
    futureMonths: 0,
  });

  assert.equal(result[0].actualIncome, 500_00);
  assert.equal(result[0].actualExpenses, 120_00);
});

test("buildMonthlyCashflowSeries projects recurring income into future months", () => {
  const result = buildMonthlyCashflowSeries({
    transactions: [
      transaction({
        id: "salary-1",
        title: "Salário",
        type: "income",
        amount: 5_000_00,
        date: "2026-06-05",
        recurrence: { frequency: "monthly", interval: 1, startsAt: "2026-06-05" },
      }),
    ],
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 5, 1)),
    pastMonths: 0,
    futureMonths: 2,
    plannedSavings: 0,
  });

  assert.equal(result[0].monthKey, "2026-06");
  assert.equal(result[0].income, 5_000_00);
  assert.equal(result[1].monthKey, "2026-07");
  assert.equal(result[1].income, 5_000_00);
  assert.equal(result[2].monthKey, "2026-08");
  assert.equal(result[2].income, 5_000_00);
});

test("buildMonthlyCashflowSeries keeps one-off income out of future projections", () => {
  const result = buildMonthlyCashflowSeries({
    transactions: [
      transaction({
        id: "bonus-1",
        title: "Bônus",
        type: "income",
        amount: 2_000_00,
        date: "2026-06-15",
      }),
    ],
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 5, 1)),
    pastMonths: 0,
    futureMonths: 1,
    plannedSavings: 0,
  });

  assert.equal(result[0].income, 2_000_00);
  assert.equal(result[1].income, 0);
});

test("buildPlannedVsActualSeries uses income budget as planned income", () => {
  const result = buildPlannedVsActualSeries({
    transactions: [
      transaction({ id: "income-1", type: "income", amount: 1_000_00, date: "2026-06-03" }),
    ],
    creditCardBills: [],
    budgetPlan: emptyBudgetPlan({
      incomeSources: [
        {
          category: { id: "income-cat", name: "Salário", kind: "income" },
          receivedAmount: 1_000_00,
          budget: {
            id: "income-budget",
            context: "personal",
            year: 2026,
            month: 6,
            totalBudgetAmount: 5_300_00,
            categoryId: "income-cat",
            plannedAmount: 5_300_00,
            createdAt: "2026-06-01T00:00:00.000Z",
            updatedAt: "2026-06-01T00:00:00.000Z",
          },
        },
      ],
    }),
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 5, 1)),
    pastMonths: 0,
    futureMonths: 0,
  });

  assert.equal(result[0].actualIncome, 1_000_00);
  assert.equal(result[0].plannedIncome, 4_300_00);
});

test("buildPlannedVsActualSeries includes recurring budget income projection in future months", () => {
  const result = buildPlannedVsActualSeries({
    transactions: [],
    creditCardBills: [],
    budgetPlan: emptyBudgetPlan({
      incomeSources: [
        {
          category: { id: "income-cat", name: "Salário", kind: "income" },
          receivedAmount: 0,
          budget: {
            id: "income-budget",
            context: "personal",
            year: 2026,
            month: 7,
            totalBudgetAmount: 0,
            categoryId: "income-cat",
            plannedAmount: 5_000_00,
            recurrence: { frequency: "monthly", interval: 1, startsAt: "2026-06-01" },
            isRecurringProjection: true,
            sourceBudgetId: "income-budget-june",
            createdAt: "2026-06-01T00:00:00.000Z",
            updatedAt: "2026-06-01T00:00:00.000Z",
          },
        },
      ],
    }),
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 5, 1)),
    pastMonths: 0,
    futureMonths: 1,
  });

  assert.equal(result[0].monthKey, "2026-06");
  assert.equal(result[0].plannedIncome, 0);
  assert.equal(result[1].monthKey, "2026-07");
  assert.equal(result[1].plannedIncome, 5_000_00);
});

test("buildPlannedVsActualSeries respects explicit income budget override", () => {
  const result = buildPlannedVsActualSeries({
    transactions: [],
    creditCardBills: [],
    budgetPlan: emptyBudgetPlan({
      incomeSources: [
        {
          category: { id: "income-cat", name: "Salário", kind: "income" },
          receivedAmount: 0,
          budget: {
            id: "income-budget-july",
            context: "personal",
            year: 2026,
            month: 7,
            totalBudgetAmount: 0,
            categoryId: "income-cat",
            plannedAmount: 5_500_00,
            createdAt: "2026-07-01T00:00:00.000Z",
            updatedAt: "2026-07-01T00:00:00.000Z",
          },
        },
      ],
    }),
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 6, 1)),
    pastMonths: 0,
    futureMonths: 0,
  });

  assert.equal(result[0].plannedIncome, 5_500_00);
});

test("buildPlannedVsActualSeries excludes deactivated recurring income from future planned income", () => {
  const result = buildPlannedVsActualSeries({
    transactions: [],
    creditCardBills: [],
    budgetPlan: emptyBudgetPlan({
      incomeSources: [
        {
          category: { id: "income-cat", name: "Salário", kind: "income" },
          receivedAmount: 0,
          budget: {
            id: "income-budget-june",
            context: "personal",
            year: 2026,
            month: 6,
            totalBudgetAmount: 0,
            categoryId: "income-cat",
            plannedAmount: 5_000_00,
            createdAt: "2026-06-01T00:00:00.000Z",
            updatedAt: "2026-06-01T00:00:00.000Z",
          },
        },
      ],
    }),
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 5, 1)),
    pastMonths: 0,
    futureMonths: 1,
  });

  assert.equal(result[0].plannedIncome, 5_000_00);
  assert.equal(result[1].plannedIncome, 0);
});

test("buildPlannedVsActualSeries places credit card spending in bill payment month", () => {
  const result = buildPlannedVsActualSeries({
    transactions: [
      transaction({
        id: "card-purchase-1",
        amount: 300_00,
        date: "2026-06-23",
        creditCardBillId: "bill-july",
      }),
    ],
    creditCardBills: [
      bill({
        id: "bill-july",
        status: "paid",
        totalAmount: 300_00,
        dueDate: "2026-07-28",
        expectedPaymentDate: "2026-07-28",
        paidAt: "2026-07-28",
      }),
    ],
    budgetPlan: emptyBudgetPlan(),
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 6, 1)),
    pastMonths: 1,
    futureMonths: 0,
  });

  assert.equal(result[0].monthKey, "2026-06");
  assert.equal(result[0].actualExpenses, 0);
  assert.equal(result[1].monthKey, "2026-07");
  assert.equal(result[1].actualExpenses, 300_00);
});

test("buildPlannedVsActualSeries ignores unlinked card purchases and uses bill payment month for cash impact", () => {
  const result = buildPlannedVsActualSeries({
    transactions: [
      transaction({
        id: "unlinked-card-purchase",
        accountId: "card-1",
        amount: 300_00,
        date: "2026-05-22",
      }),
    ],
    creditCardBills: [
      bill({
        id: "bill-june",
        accountId: "card-1",
        status: "open",
        totalAmount: 300_00,
        referenceMonth: 5,
        openingDate: "2026-05-21",
        closingDate: "2026-06-20",
        dueDate: "2026-06-28",
        expectedPaymentDate: "2026-06-28",
      }),
    ],
    accounts: [account({ id: "card-1", type: "credit_card" })],
    budgetPlan: emptyBudgetPlan(),
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 4, 1)),
    pastMonths: 0,
    futureMonths: 1,
  });

  assert.equal(result[0].monthKey, "2026-05");
  assert.equal(result[0].actualExpenses, 0);
  assert.equal(result[0].plannedExpenses, 0);
  assert.equal(result[1].monthKey, "2026-06");
  assert.equal(result[1].actualExpenses, 300_00);
  assert.equal(result[1].plannedExpenses, 0);
});

test("buildPlannedVsActualSeries treats open credit card bills as planned payment outflow", () => {
  const result = buildPlannedVsActualSeries({
    transactions: [],
    creditCardBills: [
      bill({
        id: "bill-august",
        status: "open",
        totalAmount: 450_00,
        dueDate: "2026-08-10",
        expectedPaymentDate: "2026-08-08",
      }),
    ],
    budgetPlan: emptyBudgetPlan(),
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 6, 1)),
    pastMonths: 0,
    futureMonths: 1,
  });

  assert.equal(result[1].monthKey, "2026-08");
  assert.equal(result[1].actualExpenses, 450_00);
  assert.equal(result[1].plannedExpenses, 0);
});

test("buildPlannedVsActualSeries splits expense impact between spent, remaining budget, and exceeded budget", () => {
  const result = buildPlannedVsActualSeries({
    transactions: [
      transaction({ id: "expense-1", type: "expense", amount: 120_00, date: "2026-06-12" }),
    ],
    creditCardBills: [
      bill({
        id: "bill-june",
        status: "open",
        totalAmount: 90_00,
        dueDate: "2026-06-28",
        expectedPaymentDate: "2026-06-28",
      }),
    ],
    budgetPlan: emptyBudgetPlan({
      categoryBudgets: [
        {
          id: "budget-1",
          context: "personal",
          year: 2026,
          month: 6,
          totalBudgetAmount: 300_00,
          categoryId: "cat-1",
          plannedAmount: 300_00,
          createdAt: "2026-06-01T00:00:00.000Z",
          updatedAt: "2026-06-01T00:00:00.000Z",
        },
      ],
    }),
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 5, 1)),
    pastMonths: 0,
    futureMonths: 0,
  });

  assert.equal(result[0].actualExpenses, 210_00);
  assert.equal(result[0].budgetedExpenses, 300_00);
  assert.equal(result[0].spentWithinBudgetExpenses, 210_00);
  assert.equal(result[0].remainingBudgetExpenses, 90_00);
  assert.equal(result[0].overBudgetExpenses, 0);
});

test("buildPlannedVsActualSeries marks spending above budget as exceeded", () => {
  const result = buildPlannedVsActualSeries({
    transactions: [
      transaction({ id: "expense-1", type: "expense", amount: 350_00, date: "2026-06-12" }),
    ],
    creditCardBills: [],
    budgetPlan: emptyBudgetPlan({
      categoryBudgets: [
        {
          id: "budget-1",
          context: "personal",
          year: 2026,
          month: 6,
          totalBudgetAmount: 300_00,
          categoryId: "cat-1",
          plannedAmount: 300_00,
          createdAt: "2026-06-01T00:00:00.000Z",
          updatedAt: "2026-06-01T00:00:00.000Z",
        },
      ],
    }),
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 5, 1)),
    pastMonths: 0,
    futureMonths: 0,
  });

  assert.equal(result[0].actualExpenses, 350_00);
  assert.equal(result[0].budgetedExpenses, 300_00);
  assert.equal(result[0].spentWithinBudgetExpenses, 300_00);
  assert.equal(result[0].remainingBudgetExpenses, 0);
  assert.equal(result[0].overBudgetExpenses, 50_00);
});

test("buildPlannedVsActualSeries splits savings into actual and remaining planned amounts", () => {
  const result = buildPlannedVsActualSeries({
    transactions: [],
    creditCardBills: [],
    budgetPlan: emptyBudgetPlan({
      savingsContributions: [
        {
          id: "contrib-1",
          goalId: "goal-1",
          context: "personal",
          year: 2026,
          month: 7,
          plannedAmount: 200_00,
          actualAmount: 80_00,
          createdAt: "2026-07-01T00:00:00.000Z",
          updatedAt: "2026-07-01T00:00:00.000Z",
        },
      ],
    }),
    context: "personal",
    anchorDate: new Date(Date.UTC(2026, 6, 1)),
    pastMonths: 0,
    futureMonths: 0,
  });

  assert.equal(result[0].actualSavings, 80_00);
  assert.equal(result[0].plannedSavings, 120_00);
});

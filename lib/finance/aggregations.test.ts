import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateCategorySpendingBreakdown,
  calculateDashboardAggregations,
  calculateFinancialMetrics,
  calculatePortfolioSummary,
  calculateTagSpendingBreakdown,
  calculateTransactionInsightSummary,
} from "./aggregations.ts";
import type { Account, Category, Tag, Transaction } from "../../types/finance.ts";

const accounts: Account[] = [
  { id: "checking", name: "Checking", type: "checking", context: "personal", balance: 100_000, currency: "BRL" },
  { id: "savings", name: "Savings", type: "savings", context: "personal", balance: 200_000, currency: "BRL" },
  { id: "inactive", name: "Inactive", type: "checking", context: "personal", balance: 999_900, currency: "BRL", isActive: false },
  { id: "investments", name: "Investments", type: "investment", context: "personal", balance: 500_000, currency: "BRL" },
];

const transactions: Transaction[] = [
  { id: "may-income", title: "May salary", category: "Work", amount: 400_000, type: "income", date: "2026-05-10", context: "personal" },
  { id: "may-expense", title: "May rent", category: "Home", amount: 250_000, type: "expense", date: "2026-05-11", context: "personal" },
  { id: "jun-income", title: "June salary", category: "Work", amount: 600_000, type: "income", date: "2026-06-10", context: "personal" },
  { id: "jun-expense", title: "June rent", category: "Home", amount: 200_000, type: "expense", date: "2026-06-11", context: "personal" },
];

const categories: Category[] = [
  { id: "home", name: "Moradia", kind: "expense" },
  { id: "food", name: "Alimentação", kind: "expense" },
];

const tags: Tag[] = [
  { id: "fixed", name: "Fixo" },
  { id: "family", name: "Família" },
];

test("calculatePortfolioSummary totals active account balances and monthly change", () => {
  // Arrange
  const options = { asOf: "2026-06-30", chartMonths: 2 };

  // Act
  const result = calculatePortfolioSummary(transactions, accounts, options);

  // Assert
  assert.equal(result.total, 800_000);
  assert.equal(result.monthlyChange, 400_000);
});

test("calculatePortfolioSummary returns neutral zero change for months without activity", () => {
  // Arrange
  const options = { asOf: "2026-04-30", chartMonths: 2 };

  // Act
  const result = calculatePortfolioSummary(transactions, accounts, options);

  // Assert
  assert.equal(result.monthlyChangePercent, 0);
});

test("calculatePortfolioSummary builds a monthly balance series in chronological order", () => {
  // Arrange
  const options = { asOf: "2026-06-30", chartMonths: 2 };

  // Act
  const result = calculatePortfolioSummary(transactions, accounts, options);

  // Assert
  assert.deepEqual(result.chartPoints, [150_000, 400_000]);
});

test("calculateFinancialMetrics aggregates current-month income, expenses, balance, and investments", () => {
  // Arrange
  const options = { asOf: "2026-06-30" };

  // Act
  const result = calculateFinancialMetrics(transactions, accounts, options);

  // Assert
  assert.deepEqual(result.map((metric) => [metric.id, metric.value]), [
    ["income", 600_000],
    ["expenses", 200_000],
    ["balance", 400_000],
    ["investments", 500_000],
  ]);
});

test("calculateFinancialMetrics marks increasing expenses as a negative trend", () => {
  // Arrange
  const options = { asOf: "2026-06-30" };
  const risingExpenseTransactions = [
    ...transactions.filter((transaction) => transaction.id !== "jun-expense"),
    { id: "jun-expense-high", title: "June rent", category: "Home", amount: 300_000, type: "expense" as const, date: "2026-06-11", context: "personal" as const },
  ];

  // Act
  const result = calculateFinancialMetrics(risingExpenseTransactions, accounts, options);

  // Assert
  assert.equal(result.find((metric) => metric.id === "expenses")?.trend, "negative");
});

test("calculateDashboardAggregations returns summary and metrics together", () => {
  // Arrange
  const options = { asOf: "2026-06-30", chartMonths: 2 };

  // Act
  const result = calculateDashboardAggregations(transactions, accounts, options);

  // Assert
  assert.equal(result.portfolioSummary.total, 800_000);
  assert.equal(result.financialMetrics.length, 4);
});

test("calculateCategorySpendingBreakdown groups expenses by category metadata", () => {
  // Arrange
  const insightTransactions: Transaction[] = [
    { id: "rent", title: "Rent", category: "Home", categoryId: "home", amount: 200_000, type: "expense", date: "2026-06-01" },
    { id: "market", title: "Market", category: "Food", categoryId: "food", amount: 50_000, type: "expense", date: "2026-06-02" },
    { id: "salary", title: "Salary", category: "Work", amount: 600_000, type: "income", date: "2026-06-03" },
  ];

  // Act
  const result = calculateCategorySpendingBreakdown(insightTransactions, categories);

  // Assert
  assert.deepEqual(result.map((item) => [item.id, item.label, item.amount, item.transactionCount]), [
    ["home", "Moradia", 200_000, 1],
    ["food", "Alimentação", 50_000, 1],
  ]);
});

test("calculateCategorySpendingBreakdown keeps uncategorized expenses separate", () => {
  // Arrange
  const insightTransactions: Transaction[] = [
    { id: "cash", title: "Cash expense", category: "Other", amount: 10_000, type: "expense", date: "2026-06-01" },
    { id: "bonus", title: "Bonus", category: "Work", amount: 30_000, type: "income", date: "2026-06-02" },
  ];

  // Act
  const result = calculateCategorySpendingBreakdown(insightTransactions, categories);

  // Assert
  assert.deepEqual(result, [{ id: "uncategorized", label: "Other", amount: 10_000, transactionCount: 1, percentOfTotal: 100 }]);
});

test("calculateTagSpendingBreakdown groups tagged expenses and counts shared tags", () => {
  // Arrange
  const insightTransactions: Transaction[] = [
    { id: "rent", title: "Rent", category: "Home", amount: 200_000, type: "expense", date: "2026-06-01", tagIds: ["fixed", "family"] },
    { id: "school", title: "School", category: "Education", amount: 80_000, type: "expense", date: "2026-06-02", tagIds: ["family"] },
    { id: "salary", title: "Salary", category: "Work", amount: 600_000, type: "income", date: "2026-06-03", tagIds: ["fixed"] },
  ];

  // Act
  const result = calculateTagSpendingBreakdown(insightTransactions, tags);

  // Assert
  assert.deepEqual(result.map((item) => [item.id, item.label, item.amount, item.transactionCount]), [
    ["family", "Família", 280_000, 2],
    ["fixed", "Fixo", 200_000, 1],
  ]);
});

test("calculateTagSpendingBreakdown labels expenses without tags as untagged", () => {
  // Arrange
  const insightTransactions: Transaction[] = [
    { id: "fee", title: "Fee", category: "Bank", amount: 4_000, type: "expense", date: "2026-06-01", tagIds: [] },
    { id: "refund", title: "Refund", category: "Bank", amount: 4_000, type: "income", date: "2026-06-02" },
  ];

  // Act
  const result = calculateTagSpendingBreakdown(insightTransactions, tags);

  // Assert
  assert.deepEqual(result, [{ id: "untagged", label: "Sem tag", amount: 4_000, transactionCount: 1, percentOfTotal: 100 }]);
});

test("calculateTransactionInsightSummary summarizes recurring, installment, and reimbursement totals", () => {
  // Arrange
  const insightTransactions: Transaction[] = [
    { id: "subscription", title: "Subscription", category: "Software", amount: 10_000, type: "expense", date: "2026-06-01", recurrence: { frequency: "monthly", startsAt: "2026-01-01" } },
    { id: "retainer", title: "Retainer", category: "Work", amount: 100_000, type: "income", date: "2026-06-02", recurrence: { frequency: "monthly", startsAt: "2026-01-01" } },
    { id: "laptop", title: "Laptop", category: "Equipment", amount: 50_000, type: "expense", date: "2026-06-03", installment: { current: 2, total: 5 } },
    { id: "client-trip", title: "Client trip", category: "Travel", amount: 30_000, type: "expense", date: "2026-06-04", reimbursement: { status: "pending", expectedAmount: 25_000, dueDate: "2026-06-10" } },
    { id: "paid-refund", title: "Paid refund", category: "Travel", amount: 20_000, type: "expense", date: "2026-06-05", reimbursement: { status: "received", receivedAmount: 20_000 } },
  ];

  // Act
  const result = calculateTransactionInsightSummary(insightTransactions, "2026-06-30");

  // Assert
  assert.deepEqual(result, {
    recurring: { count: 2, monthlyExpenseTotal: 10_000, monthlyIncomeTotal: 100_000 },
    installments: { count: 1, openAmount: 50_000, remainingAmount: 150_000 },
    reimbursements: { pendingAmount: 25_000, receivedAmount: 20_000, overdueCount: 1 },
  });
});

test("calculateTransactionInsightSummary returns zeroed insights when transactions have no metadata", () => {
  // Arrange
  const plainTransactions: Transaction[] = [
    { id: "coffee", title: "Coffee", category: "Food", amount: 2_000, type: "expense", date: "2026-06-01" },
  ];

  // Act
  const result = calculateTransactionInsightSummary(plainTransactions, "2026-06-30");

  // Assert
  assert.deepEqual(result, {
    recurring: { count: 0, monthlyExpenseTotal: 0, monthlyIncomeTotal: 0 },
    installments: { count: 0, openAmount: 0, remainingAmount: 0 },
    reimbursements: { pendingAmount: 0, receivedAmount: 0, overdueCount: 0 },
  });
});

import assert from "node:assert/strict";
import test from "node:test";

import {
  filterTransactions,
  filterTransactionsByContext,
  filterTransactionsByPeriod,
  filterTransactionsByType,
} from "./filters.ts";
import type { Transaction } from "../../types/finance.ts";

const transactions: Transaction[] = [
  { id: "jan-income", title: "Salary", category: "Work", amount: 500_000, type: "income", date: "2026-01-01", context: "personal" },
  { id: "jan-expense", title: "Rent", category: "Home", amount: 180_000, type: "expense", date: "2026-01-31", context: "personal" },
  { id: "feb-income", title: "Invoice", category: "Client", amount: 300_000, type: "income", date: "2026-02-15", context: "business" },
  { id: "invalid-date", title: "Broken", category: "Other", amount: 1_000, type: "expense", date: "not-a-date", context: "business" },
];

test("filterTransactionsByPeriod includes transactions on inclusive start and end dates", () => {
  // Arrange
  const period = { start: "2026-01-01", end: "2026-01-31" };

  // Act
  const result = filterTransactionsByPeriod(transactions, period);

  // Assert
  assert.deepEqual(result.map((transaction) => transaction.id), ["jan-income", "jan-expense"]);
});

test("filterTransactionsByPeriod excludes invalid dates when a period is provided", () => {
  // Arrange
  const period = { start: "2026-01-01" };

  // Act
  const result = filterTransactionsByPeriod(transactions, period);

  // Assert
  assert.equal(result.some((transaction) => transaction.id === "invalid-date"), false);
});

test("filterTransactionsByContext returns matching personal context transactions", () => {
  // Arrange
  const context = "personal";

  // Act
  const result = filterTransactionsByContext(transactions, context);

  // Assert
  assert.deepEqual(result.map((transaction) => transaction.id), ["jan-income", "jan-expense"]);
});

test("filterTransactionsByContext returns an empty list for an unmatched context", () => {
  // Arrange
  const source = [{ ...transactions[0], context: "business" as const }];

  // Act
  const result = filterTransactionsByContext(source, "personal");

  // Assert
  assert.deepEqual(result, []);
});

test("filterTransactionsByType returns only expense transactions", () => {
  // Arrange
  const type = "expense";

  // Act
  const result = filterTransactionsByType(transactions, type);

  // Assert
  assert.deepEqual(result.map((transaction) => transaction.id), ["jan-expense", "invalid-date"]);
});

test("filterTransactionsByType returns an empty list when no transaction has the requested type", () => {
  // Arrange
  const source = transactions.filter((transaction) => transaction.type === "income");

  // Act
  const result = filterTransactionsByType(source, "expense");

  // Assert
  assert.deepEqual(result, []);
});

test("filterTransactions composes period, context, and type filters", () => {
  // Arrange
  const filters = { period: { start: "2026-02-01", end: "2026-02-28" }, context: "business" as const, type: "income" as const };

  // Act
  const result = filterTransactions(transactions, filters);

  // Assert
  assert.deepEqual(result.map((transaction) => transaction.id), ["feb-income"]);
});

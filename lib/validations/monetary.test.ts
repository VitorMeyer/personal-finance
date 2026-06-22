import assert from "node:assert/strict";
import test from "node:test";

import { createAccountSchema } from "./account.ts";
import { enrichRowSchema } from "./import.ts";
import { createTransactionSchema } from "./transaction.ts";

test("createTransactionSchema rejects non-integer monetary amounts", () => {
  // Arrange
  const input = {
    title: "Compra",
    category: "Mercado",
    amount: 800.5,
    type: "expense",
    date: "2026-06-14",
  };

  // Act
  const result = createTransactionSchema.safeParse(input);

  // Assert
  assert.equal(result.success, false);
});

test("createAccountSchema rejects non-integer balances", () => {
  // Arrange
  const input = {
    name: "Conta",
    type: "checking",
    context: "personal",
    balance: 1500.5,
  };

  // Act
  const result = createAccountSchema.safeParse(input);

  // Assert
  assert.equal(result.success, false);
});

test("enrichRowSchema accepts imported rows with integer cents", () => {
  // Arrange
  const input = {
    date: "2026-06-14",
    description: "Pagamento",
    amount: 80000,
    type: "income",
    source: "generic-csv",
    context: "business",
  };

  // Act
  const result = enrichRowSchema.safeParse(input);

  // Assert
  assert.equal(result.success, true);
});

test("enrichRowSchema rejects imported rows with decimal monetary amounts", () => {
  // Arrange
  const input = {
    date: "2026-06-14",
    description: "Pagamento",
    amount: 800.5,
    type: "income",
    source: "generic-csv",
    context: "business",
  };

  // Act
  const result = enrichRowSchema.safeParse(input);

  // Assert
  assert.equal(result.success, false);
});

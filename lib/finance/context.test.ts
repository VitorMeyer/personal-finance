import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_FINANCIAL_CONTEXT,
  FINANCIAL_CONTEXT_CHANGE_EVENT,
  FINANCIAL_CONTEXT_STORAGE_KEY,
  isFinanceContext,
  resolveStoredFinanceContext,
} from "./context.ts";

test("isFinanceContext accepts only supported context values", () => {
  assert.equal(isFinanceContext("business"), true);
  assert.equal(isFinanceContext("personal"), true);
  assert.equal(isFinanceContext("all"), false);
  assert.equal(isFinanceContext(null), false);
});

test("resolveStoredFinanceContext returns stored context when valid", () => {
  assert.equal(resolveStoredFinanceContext("business"), "business");
  assert.equal(resolveStoredFinanceContext("personal"), "personal");
});

test("resolveStoredFinanceContext falls back to personal for invalid storage", () => {
  assert.equal(resolveStoredFinanceContext("company"), DEFAULT_FINANCIAL_CONTEXT);
  assert.equal(resolveStoredFinanceContext(null), DEFAULT_FINANCIAL_CONTEXT);
});

test("financial context storage metadata remains stable", () => {
  assert.equal(FINANCIAL_CONTEXT_STORAGE_KEY, "personal-finance-context");
  assert.equal(FINANCIAL_CONTEXT_CHANGE_EVENT, "personal-finance-context-change");
});
